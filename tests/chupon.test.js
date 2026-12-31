/** Lord Chupón: la sangre, los cortes, el arpón, el mordisco, el Marcapasos y el Banquete. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHUPON } from '../src/juego/heroes/chupon.js';
import { v3 } from '../src/nucleo/util.js';
import { anda, calma, cerca, conAzar, da, saco } from './ayuda.js';

/** Etapa vacía con él en un claro y un saco en cada `[x, z, tipo]`, en metros. */
const mesa = (sacos = [], vida, sem = 5) => {
  const j = calma(1, sem, 'media', { per: 'chupon' });
  j.malos.length = 0;
  const m = sacos.map(([x, z, tipo]) => {
    const q = saco(j, x, z, tipo, vida);
    q.b.p.set(j.jug.b.p.x + x, j.jug.b.p.y, j.jug.b.p.z + z);
    q.b.v.set(0, 0, 0);
    q.est = 'caza';
    return q;
  });
  j.rie.crit = 0;
  return { j, h: j.per, r: j.rie, m, p: j.jug.b.p };
};
const X = v3(1, 0, 0),
  muerde = (j, f = X) => {
    j.per.cdP = 0;
    j.mir.copy(j.jug.b.p).addScaledVector(f, 5);
    j.patea(f.clone());
    anda(j, 0.05);
  },
  /** Vida que quita `f`, en múltiplos del base. */
  quita = (j, m, f) => {
    const v = m.vida;
    f();
    return (v - m.vida) / j.rie.dano;
  };

test('no se cura solo', () => {
  const { j, r } = mesa();
  assert.equal(r.vidaM, 130);
  r.vida = 50;
  anda(j, 5);
  assert.equal(r.vida, 50);
});

test('beber cura primero y lo que sobra llena el depósito; los objetos no lo llenan', () => {
  const { h, r } = mesa();
  r.vida = r.vidaM - 10 * CHUPON.sangre.cura * r.vidaM;
  h.bebe(6);
  assert.equal(h.dep, 0);
  h.bebe(10);
  cerca(r.vida, r.vidaM);
  cerca(h.dep, 6);
  r.cura(50);
  cerca(h.dep, 6);
  h.bebe(500);
  assert.equal(h.dep, CHUPON.sangre.tope);
});

test('agujas: medio golpe y un corte cada una, a 12 m como mucho', () => {
  const { j, h, m, p } = mesa([
    [6, 0],
    [0, 14],
  ]);
  const tira = (f) => {
    j.cdA = 0;
    assert.ok(h.dispara(v3(p.x, p.y + 1.05, p.z), f));
    anda(j, 0.4);
  };
  conAzar(0.99, () => {
    cerca(
      quita(j, m[0], () => tira(X)),
      CHUPON.aguja.d,
      0.01,
    );
    assert.equal(h.de(m[0]), 1);
    for (let i = 0; i < 6; i++) tira(X);
    assert.equal(h.de(m[0]), CHUPON.corte.tope);
    tira(v3(0, 0, 1));
  });
  assert.equal(m[1].vida, 5000, 'el de 14 m queda lejos');
  assert.ok(!j.balas.length);
});

test('cortes: 0,15 × base por segundo cada uno y seis segundos', () => {
  const { j, h, m } = mesa([[12, 0]]);
  h.corta(m[0], 3);
  const d = quita(j, m[0], () => anda(j, 7));
  assert.equal(h.de(m[0]), 0);
  const s = d / (3 * CHUPON.corte.d);
  assert.ok(s > 5 && s <= 6.01, `${s} s`);
});

test('mordisco: cuantos más cortes, más pega y más da de beber; los gasta', () => {
  const M = CHUPON.mordisco,
    { j, h, r, m } = mesa([[1.6, 0]]);
  r.vida = 1;
  j.inv = 99;
  cerca(
    quita(j, m[0], () => muerde(j)),
    M.d,
    0.01,
  );
  cerca(r.vida, 1 + M.san * CHUPON.sangre.cura * r.vidaM);
  m[0].b.p.set(j.jug.b.p.x + 1.6, j.jug.b.p.y, j.jug.b.p.z);
  m[0].b.v.set(0, 0, 0);
  h.corta(m[0], 4);
  r.vida = 1;
  cerca(
    quita(j, m[0], () => muerde(j)),
    M.d + 4 * M.mas,
    0.01,
  );
  cerca(r.vida, 1 + (M.san + 4 * M.sanC) * CHUPON.sangre.cura * r.vidaM);
  assert.equal(h.de(m[0]), 0);
});

test('mordisco: muerde solo al de más cerca y a los demás los empuja', () => {
  const { j, h, m } = mesa([
    [2.3, 0.7],
    [1.3, -0.3],
  ]);
  h.corta(m[0], 2);
  h.corta(m[1], 1);
  const v = m.map((q) => q.vida);
  muerde(j);
  assert.equal(h.presa, m[1]);
  assert.equal(h.de(m[1]), 0);
  assert.equal(h.de(m[0]), 2, 'el otro conserva los suyos');
  cerca((v[0] - m[0].vida) / j.rie.dano, CHUPON.mordisco.roza, 0.01);
  cerca(h.dep, CHUPON.mordisco.san + CHUPON.mordisco.sanC, 0.01);
});

test('los jefes dan la mitad de sangre', () => {
  const { j, h, m } = mesa([[1.5, 0]]);
  m[0].jefe = true;
  muerde(j);
  cerca(h.dep, CHUPON.mordisco.san * CHUPON.sangre.jefe);
});

test('arpón: desgarra, recarga según a qué se engancha, y morder al que llega vale dos cortes más', () => {
  const { j, h, r, m, p } = mesa([[7, 0, 'tira']]),
    A = CHUPON.arpon,
    o = () => v3(p.x, p.y + 1.05, p.z);
  h.corta(m[0], 3);
  const v = m[0].vida;
  h.movil(o(), X);
  anda(j, 0.17);
  assert.ok(v - m[0].vida >= 3 * CHUPON.desgarro * r.dano - 0.01, 'los cortes se abren al tirar');
  m[0].tirado = 0.1;
  assert.equal(h.hondo(m[0]), 3 + CHUPON.mordisco.vuelo);
  j.gancho.est = 'trae';
  j.gancho.suelta();
  cerca(j.gancho.cd, A.malo);
  /* al aire vuelve enseguida */
  j.gancho.cd = 0;
  m[0].b.p.x += 40;
  j.gancho.est = 'vuelve';
  j.gancho.q = null;
  j.gancho.suelta(0.25);
  cerca(j.gancho.cd, A.nada);
  j.gancho.cd = 0;
  j.gancho.est = 'lleva';
  j.gancho.q = { t: 'pared' };
  j.gancho.suelta();
  cerca(j.gancho.cd, A.pared);
});

test('matar de un mordisco deja el arpón listo', () => {
  const { j, m } = mesa([[1.5, 0, 'tira']], 10);
  j.gancho.cd = 4;
  muerde(j);
  assert.ok(m[0].ko);
  assert.ok(j.gancho.cd <= 0);
});

test('tras morder no le da nada un cuarto de segundo', () => {
  const { j, h } = mesa([[1.5, 0]]);
  j.patea(X.clone());
  assert.ok(h.aSalvo);
  anda(j, CHUPON.mordisco.libre + 0.02);
  assert.ok(!h.aSalvo);
});

test('Marcapasos: con 50 de sangre, un golpe mortal lo vacía; una vez cada 45 s', () => {
  const { j, h, r } = mesa(),
    M = CHUPON.marca,
    golpe = () => {
      r.vida = 1;
      j.inv = 0;
      r.pupa({ tipo: 'bruto' }, v3());
    };
  h.dep = 49;
  assert.equal(h.aguanta(), false);
  h.dep = 80;
  golpe();
  assert.ok(!j.fin);
  assert.equal(h.dep, 0);
  cerca(r.vida, r.vidaM * M.vida);
  assert.ok(j.inv > 1);
  h.dep = 100;
  j.t += M.cada - 1;
  golpe();
  assert.ok(j.fin, 'antes de los 45 s, no');
});

test('Marcapasos: va antes que el roscón', () => {
  const { j, h, r } = mesa();
  da(j, 'rosco');
  h.dep = 60;
  r.vida = 1;
  r.pupa({ tipo: 'bruto' }, v3());
  assert.equal(r.n('rosco'), 1);
});

test('Banquete: pide 50, gasta 10 por segundo, corta a todos y no cura', () => {
  const B = CHUPON.banquete,
    { j, h, r, m } = mesa([
      [2, 0],
      [-3, 0.5],
      [0, 6],
    ]);
  h.dep = B.pide - 1;
  h.especial();
  assert.ok(!h.ban, 'le falta sangre');
  h.dep = 60;
  h.especial();
  assert.ok(h.ban && h.aSalvo);
  for (const [i, [x, z]] of [
    [2, 0],
    [-3, 0.5],
    [0, 6],
  ].entries()) {
    m[i].b.p.set(j.jug.b.p.x + x, j.jug.b.p.y, j.jug.b.p.z + z);
    m[i].b.v.set(0, 0, 0);
    m[i].vida = 5000;
  }
  j.cdA = 0;
  conAzar(0.99, () => h.dispara(null, X));
  cerca((5000 - m[0].vida) / r.dano, B.d, 0.01);
  cerca((5000 - m[1].vida) / r.dano, B.d, 0.01);
  assert.equal(m[2].vida, 5000, 'a seis metros no llega');
  assert.equal(h.de(m[0]), 1);
  cerca(h.vel, B.corre);
  anda(j, 1);
  cerca(h.dep, 60 - B.gasta, 0.2);
  /* morder lo alarga y no cura */
  r.vida = 40;
  const d = h.dep;
  m[0].b.p.set(j.jug.b.p.x + 1.5, j.jug.b.p.y, j.jug.b.p.z);
  m[0].b.v.set(0, 0, 0);
  muerde(j);
  assert.equal(r.vida, 40);
  assert.ok(h.dep > d + B.da - 1);
  /* otra Q lo corta y se queda lo que haya */
  h.especial();
  assert.ok(!h.ban && h.dep > 40);
});

test('Banquete: nunca pasa de 14 s, por mucho que muerda, y se apaga sin sangre', () => {
  const B = CHUPON.banquete,
    { j, h } = mesa();
  h.dep = 100;
  h.especial();
  let s = 0;
  anda(j, 20, () => {
    if (!h.ban) return;
    s += 1 / 120;
    h.dep = 90;
  });
  cerca(s, B.max, 0.05);
  h.dep = B.pide;
  h.especial();
  anda(j, B.pide / B.gasta + 0.1);
  assert.ok(!h.ban && h.dep === 0);
});

test('Banquete: el Reloj de arena lo alarga y la sangre pasa de una etapa a otra', () => {
  const { j, h, r } = mesa();
  da(j, 'arena', 3);
  h.dep = 100;
  h.especial();
  anda(j, 2);
  assert.ok(h.dep > 100 - 2 * CHUPON.banquete.gasta * 0.75);
  assert.equal(h.dep, r.R.sangre);
});

test('el sangrado activa objetos solo de cerca, y poco', () => {
  const { j, h, m } = mesa([
    [3, 0],
    [12, 0],
  ]);
  const l = new Map(),
    v = j.rie.sec;
  j.rie.sec = function (e, x, de, cad) {
    if (de === 'sangre') l.set(e, cad?.a);
    return v.call(this, e, x, de, cad);
  };
  h.corta(m[0]);
  h.corta(m[1]);
  anda(j, 0.6);
  assert.equal(l.get(m[0]), CHUPON.activa.a);
  assert.equal(l.get(m[1]), undefined);
  assert.ok(l.has(m[1]));
});

test('el caramelo hace rebotar la aguja y el repuesto saca otra', () => {
  const { j, h, m, p } = mesa([
    [5, 0],
    [8, 2],
  ]);
  da(j, 'caramelo', 8);
  conAzar(0, () => {
    h.dispara(v3(p.x, p.y + 1.05, p.z), X);
    anda(j, 0.6);
  });
  assert.ok(m[1].vida < 5000);
  j.balas.length = 0;
  h.repite(X);
  assert.equal(j.balas.length, 1);
});

test('la tercera pata: detrás, en el suelo y sin estirarse, ande, vuele o se caiga', () => {
  const { j } = mesa(),
    c = j.jug.c,
    q = () => c.chu.tri,
    largo = () => [q().h.distanceTo(q().r), q().r.distanceTo(q().t), q().t.distanceTo(q().pie)].map((l) => l / c.esc),
    entera = (cuando) => {
      const [a, b, d] = largo();
      assert.ok(a > 0.4 && a < 0.46 && b > 0.24 && b < 0.29 && d > 0.32 && d < 0.36, `${cuando}: ${[a, b, d].map((l) => l.toFixed(2))}`);
    },
    /* lo atrasado que va el pie respecto a él, en metros */
    atras = () => -((q().pie.x - c.p.x) * Math.sin(c.yaw) + (q().pie.z - c.p.z) * Math.cos(c.yaw)) / c.esc;
  c.p.set(0, 0, 0);
  c.vel.set(0, 0, 0);
  c.aire = 0;
  for (let i = 0; i < 40; i++) c.posa(1 / 60, null);
  entera('parado');
  assert.ok(atras() > 0.4, 'se planta detrás');
  cerca(q().pie.y / c.esc, 0.09, 0.03);
  /* andando, los tres pies se turnan: el de atrás no va a la vez que ninguno */
  c.vel.set(Math.sin(c.yaw) * 5, 0, Math.cos(c.yaw) * 5);
  let sube = 0;
  for (let i = 0; i < 120; i++) {
    c.posa(1 / 60, null);
    entera('andando');
    sube = Math.max(sube, q().pie.y / c.esc);
  }
  assert.ok(sube > 0.2 && sube < 0.7, `levanta el pie: ${sube.toFixed(2)}`);
  c.aire = 1;
  c.posa(1 / 60, null);
  entera('en el aire');
});
