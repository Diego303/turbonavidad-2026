import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { mueve, rayo, seVen } from '../src/mundo/fisica.js';
import { JUG } from '../src/actores/jugador.js';
import { rng } from '../src/nucleo/util.js';

const DT = 1 / 120;
const anda = (j, s) => {
  for (let i = 0; i < s / DT; i++) j.paso(DT);
};
/** Deja solo al enemigo dado, quieto, delante del jugador. */
function duelo(d = 6) {
  const j = monta(1, 41),
    m = j.malos[0],
    p = j.jug.b.p;
  for (const e of j.malos)
    if (e !== m) {
      e.ko = true;
      e.c.suelta(new Vector3(0, 0, 1), 1);
    }
  j.vivo = true;
  m.ruta = null;
  m.b.p.set(p.x, j.w.h(p.x, p.z - d), p.z - d);
  m.yaw = Math.PI;
  j.mir.copy(m.b.p);
  return { j, m, p };
}

test('nadie atraviesa una pared, ni con la finta', () => {
  const j = monta(1, 41),
    w = j.w,
    c = w.caja(500, 500, 0.15, 3, 0, -9, 9);
  w.tam = 2000;
  w.h = () => 0;
  for (const v of [8, 22, 60]) {
    const b = { p: new Vector3(498, w.h(498, 500), 500), v: new Vector3(v, 0, 0), r: 0.34, h: 1.5, suelo: true };
    for (let i = 0; i < 60; i++) {
      b.v.x = v;
      mueve(w, b, DT * JUG.lentoJug);
    }
    assert.ok(b.p.x < 500 - 0.15, `a ${v} m/s acaba en ${b.p.x}`);
  }
  const o = new Vector3(495, 1, 500),
    q = new Vector3(505, 1, 500);
  assert.equal(seVen(w, o, q), false);
  assert.ok(Math.abs(rayo(w, o, new Vector3(1, 0, 0), 20).d - 4.85) < 1e-6);
  w.saca(c);
  assert.equal(seVen(w, o, q), true);
});

test('un bastón tumba a un guardia y se puede recuperar', () => {
  const { j, m, p } = duelo();
  assert.ok(j.ataca(new Vector3(p.x, p.y + 1, p.z), new Vector3(0, 0, -1)));
  assert.equal(j.bast, 2);
  anda(j, 0.5);
  assert.ok(m.ko);
  assert.equal(j.bajas, 1);
  assert.equal(j.clav.length, 1);
});

test('la patada devuelve una brasa a quien la disparó', () => {
  const { j, m, p } = duelo();
  j.bala('brasa', new Vector3(p.x, p.y + 1, p.z - 1.6), new Vector3(0, 0, 1), m);
  j.patea();
  j.pataHaz(new Vector3(0, 0, -1));
  anda(j, 0.6);
  assert.ok(m.ko);
  assert.equal(j.fin, undefined);
});

test('la finta atraviesa los disparos; quieto, un golpe es el final', () => {
  for (const finta of [true, false]) {
    const { j, m, p } = duelo(20);
    m.ko = true;
    m.c.suelta(new Vector3(0, 0, 1), 1);
    j.bala('brasa', new Vector3(p.x, p.y + 1, p.z - 0.6), new Vector3(0, 0, 21), m);
    if (finta) j.jug.finta(0, -1, new Vector3(0, 0, -1));
    anda(j, 0.1);
    assert.equal(j.fin, finta ? undefined : 'mal');
  }
});

test('el tiempo lento dura 3 s, se corta, se recarga y acelera con las bajas', () => {
  const { j } = duelo(),
    g = j.jug,
    r = (s) => {
      for (let i = 0; i < s * 60; i++) g.reloj(1 / 60);
    };
  g.alterna();
  assert.ok(g.lento);
  r(2.9);
  assert.ok(g.lento);
  r(0.2);
  assert.equal(g.lento, false);
  g.alterna();
  assert.equal(g.lento, false, 'vacío no arranca');
  r(JUG.lentoR / 2);
  assert.ok(Math.abs(g.lt - 1.5) < 0.05);
  const a = g.lt;
  j.malos[0].cae(new Vector3(0, 0, -1));
  assert.ok(g.lt > a + 0.5);
  r(JUG.lentoR);
  assert.equal(g.lt, 3);
  g.alterna();
  r(1);
  g.alterna();
  assert.equal(g.lento, false);
  assert.ok(g.lt > 1.9);
});

test('en tiempo lento Cardo anda a más de la mitad de su velocidad', () => {
  const k = JUG.lentoMundo * JUG.lentoJug;
  assert.ok(k > 0.5 && k < 0.8);
});

test('una caja de petardos pateada explota contra el primero que pilla', () => {
  const { j, m, p } = duelo(8),
    s = j.sueltos.find((q) => q.tipo === 'petardo');
  s.p.set(p.x, j.w.h(p.x, p.z - 1), p.z - 1);
  j.lanzaPetardo(s, new Vector3(0, 0, -1), 16);
  anda(j, 1.2);
  assert.ok(s.no);
  assert.ok(m.ko);
  assert.equal(j.fin, undefined, 'a distancia no hace daño');
});

test('azar con semilla estable', () => {
  const r = rng(7),
    q = rng(7);
  for (let i = 0; i < 50; i++) assert.equal(r(), q());
});

/* ── gancho y objetos ── */
const F = new Vector3(0, 0, -1);
const engancha = (j) => {
  const p = j.jug.b.p;
  assert.ok(j.gancho.lanza(new Vector3(p.x, p.y + 1, p.z), F));
};
/** Quita del pasillo todo lo que no sea el enemigo, para que el gancho solo pueda elegirlo a él. */
function pasillo(d, tipo) {
  const r = duelo(d);
  r.j.sueltos.forEach((s) => (s.no = true));
  r.j.carta = null;
  r.j.w.cols.forEach((c) => (c.no = true));
  if (tipo) {
    r.m.tipo = tipo;
    r.m.hp = 2;
  }
  r.m.det = -99;
  return r;
}

test('gancho: el ligero viene y queda aturdido; el pesado te lleva a él', () => {
  const a = pasillo(9),
    z = a.p.z;
  engancha(a.j);
  anda(a.j, 0.75);
  assert.ok(!a.m.ko);
  assert.ok(a.m.b.p.distanceTo(a.p) < 2.6, `queda a ${a.m.b.p.distanceTo(a.p)}`);
  assert.ok(Math.abs(a.p.z - z) < 0.3, 'Cardo no se mueve');
  assert.ok(a.m.atur > 0);
  const b = pasillo(9, 'bruto'),
    zm = b.m.b.p.z;
  engancha(b.j);
  anda(b.j, 0.55);
  assert.ok(b.p.distanceTo(b.m.b.p) < 2.6, `queda a ${b.p.distanceTo(b.m.b.p)}`);
  assert.ok(Math.abs(b.m.b.p.z - zm) < 1.5, 'el bruto no viene');
  b.j.jug.vuelo = 0.3;
  b.j.patea(F);
  b.j.pataHaz(new Vector3(b.m.b.p.x - b.p.x, 0, b.m.b.p.z - b.p.z).normalize());
  assert.ok(b.m.ko, 'patada al llegar rompe el blindaje');
});

test('con el cinturón de plomo el bruto también viene', () => {
  const { j, m, p } = pasillo(9, 'bruto'),
    z = p.z;
  j.m.plomo = 1;
  engancha(j);
  anda(j, 0.75);
  assert.ok(m.b.p.distanceTo(p) < 2.6);
  assert.ok(Math.abs(p.z - z) < 0.3);
});

test('gancho a una pared: vas tú, y no la atraviesas', () => {
  const { j, m, p } = pasillo(30);
  m.ko = true;
  m.c.suelta(F, 1);
  const c = j.w.caja(p.x, p.z - 9, 3, 0.2, 0, -5, 5),
    z = p.z;
  engancha(j);
  anda(j, 0.8);
  assert.ok(p.z < z - 7 && p.z > c.z + 0.2, `acaba a ${p.z - c.z} de la pared`);
  assert.equal(j.gancho.est, 'libre');
});

test('gancho a un vigía: abajo', () => {
  const { j, m, p } = pasillo(8);
  m.tipo = 'vigia';
  m.base = [m.b.p.x, m.b.p.z, m.b.p.y + 4];
  m.foco = new Vector3(m.b.p.x, 0, m.b.p.z + 9);
  m.fa = 0;
  m.fv = 0;
  m.b.p.y += 4;
  void p;
  engancha(j);
  anda(j, 0.4);
  assert.ok(m.ko);
});

test('el gancho trae bastones y siempre vuelve si falla', () => {
  const { j, m, p } = pasillo(30);
  m.ko = true;
  m.c.suelta(F, 1);
  j.bast = 1;
  j.clav = [0, 1].map((i) => ({ p: new Vector3(p.x, p.y + 1, p.z - 9 - i), d: F.clone(), t: 0 }));
  engancha(j);
  anda(j, 0.6);
  assert.equal(j.bast, 3);
  anda(j, 1);
  engancha(j);
  anda(j, 1.2);
  assert.equal(j.gancho.est, 'libre');
});

test('objetos: el turrón para un golpe y solo uno', () => {
  const { j, m } = pasillo(30);
  void m;
  j.objs.l = ['turron'];
  j.objs.usa(F);
  j.pupa(1, new Vector3());
  assert.equal(j.fin, undefined);
  anda(j, 1);
  j.pupa(1, new Vector3());
  assert.equal(j.fin, 'mal');
});

test('objetos: la bola arrolla y rompe blindajes', () => {
  const { j, m } = pasillo(7, 'bruto');
  j.objs.l = ['bola'];
  j.objs.usa(F);
  anda(j, 1.2);
  assert.ok(m.ko);
  assert.ok(!j.fin);
});

test('objetos: el cascabel atrae a quien no te ha visto', () => {
  const { j, m, p } = pasillo(26);
  m.yaw = 0;
  m.ruta = [[m.b.p.x, m.b.p.z]];
  const d0 = new Vector3(p.x, 0, p.z - 14);
  m.yaw = Math.PI;
  m.b.p.z = p.z - 24;
  j.mir.copy(d0);
  j.objs.l = ['cascabel'];
  j.objs.usa(F);
  anda(j, 1.5);
  assert.equal(m.est, 'sospecha');
});

test('objetos: la caja sorpresa salta sola', () => {
  const { j, m, p } = pasillo(7);
  j.objs.l = ['sorpresa'];
  j.objs.usa(F);
  anda(j, 0.6);
  m.b.p.set(p.x, p.y, p.z - 1.6);
  anda(j, 0.1);
  assert.ok(m.ko);
});

test('esquivar en el último instante devuelve un segundo', () => {
  const { j, m, p } = pasillo(20);
  m.ko = true;
  m.c.suelta(F, 1);
  j.jug.lt = 1;
  j.bala('brasa', new Vector3(p.x, p.y + 1, p.z - 0.6), new Vector3(0, 0, 21), m);
  j.jug.finta(0, -1, F);
  anda(j, 0.1);
  assert.equal(j.jug.lt, 2);
});

test('un bruto empujado contra la pared cae', () => {
  const { j, m, p } = pasillo(2, 'bruto');
  j.w.caja(p.x, p.z - 3.2, 3, 0.2, 0, -5, 5);
  j.jug.dash = 0;
  m.cae(F.clone(), 11, 4, 'patada', 0);
  assert.ok(!m.ko);
  anda(j, 0.3);
  assert.ok(m.ko);
});
