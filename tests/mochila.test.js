/** Los 15 objetos que se añaden, uno a uno. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { anda, calma, cerca, conAzar, da, patea, saco } from './ayuda.js';
import { ALI } from '../src/actores/aliados.js';
import { EFE } from '../src/juego/efectos.js';
import { RIE } from '../src/juego/riesgo.js';
import { v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0),
  golpea = (m, como = 'puño') => m.cae(DE, 1, 1, como, 0);
/** Etapa sin nadie más que los que se piden: cada uno, [x, z, tipo, vida]. */
const con = (l, inv = {}) => {
  const j = calma(),
    r = j.rie;
  for (const m of j.malos) m.b.p.y = -99;
  j.malos.length = 0;
  j.sueltos.length = 0;
  /* sin críticos: cada objeto que se coge los vuelve a calcular */
  Object.defineProperty(r, 'crit', { get: () => 0, set() {} });
  const m = l.map((q) => saco(j, ...q));
  r.R.inv = inv;
  return { j, r, m, d: r.dano };
};

test('nuez: explota al momento y pilla a los de al lado', () => {
  const { j, r, m, d } = con(
    [
      [3, 0],
      [4, 0.5],
    ],
    { nuez: 1 },
  );
  conAzar(0.07, () => golpea(m[0]));
  anda(j, 0.1);
  cerca(m[1].vidaM - m[1].vida, d * EFE.nuez.d);
  assert.ok(r.R.por.nuez > 0);
  const v = m[1].vida;
  conAzar(0.09, () => golpea(m[0]));
  anda(j, 0.1);
  assert.equal(m[1].vida, v);
});

test('acebo: cada herida suma, y se cierran todas a la vez', () => {
  const { j, r, m, d } = con([[3, 0]], { acebo: 1 });
  conAzar(0.05, () => golpea(m[0]));
  assert.equal(m[0].san.n, 1);
  let v = m[0].vida;
  anda(j, 3.4);
  cerca(v - m[0].vida, d * EFE.sangra.d * 6, d * EFE.sangra.d + 1e-6);
  assert.equal(m[0].san, null);
  r.R.inv.acebo = 10;
  for (let i = 0; i < 40; i++) golpea(m[0]);
  assert.equal(m[0].san.n, EFE.sangra.tope, 'con tope');
});

test('aguardiente: el que cae prende a los de al lado, no a los de lejos', () => {
  const { r, m } = con(
    [
      [3, 0, 'tira', 1],
      [5, 0],
      [11, 0],
    ],
    { aguardiente: 1 },
  );
  golpea(m[0]);
  assert.ok(m[0].ko && m[1].que && !m[2].que);
  assert.equal(m[1].que.de, 'aguardiente');
  /* el fuego más fuerte manda */
  const q = m[1].que.d;
  r.ef.prende(m[1], 3, 'cerilla');
  cerca(m[1].que.d, q * 3);
  r.ef.prende(m[1], 1, 'aguardiente');
  cerca(m[1].que.d, q * 3);
});

test('bengalas: seis cohetes al abrir, y sin nadie cerca se van solos', () => {
  const { j, r } = con([], { bengalas: 1 });
  const [c] = r.cosas.de('cofre');
  r.oro = 99;
  patea(j, c.p);
  anda(j, 0.6);
  assert.ok(r.ef.co.length > 0);
  anda(j, 2);
  assert.equal(r.ef.co.length, 0);
  const p = j.jug.b.p.clone(),
    m = saco(j, 5, 0),
    [q] = r.cosas.de('cofre').filter((k) => k.viva);
  q.p.set(p.x + 3, p.y, p.z);
  r.ef.abre(q);
  anda(j, 4);
  cerca(m.vidaM - m.vida, 6 * r.dano * EFE.bengala.d, 0.01);
});

test('botas con clavos: más daño y más lejos', () => {
  const { j, r, m, d } = con([[1.5, 0]]);
  da(j, 'clavos', 2);
  j.pataH = new Set();
  const v = m[0].vida;
  j.pataHaz(DE);
  cerca(v - m[0].vida, d * RIE.golpe.patada * 1.6);
  cerca(j.kLejos, 1.4);
  assert.ok(m[0].b.v.x > 11.5 * 1.3 * 0.55);
  assert.ok(r.R.por.pata > 0);
});

test('peladilla: solo a quien está casi entero', () => {
  const { m, d } = con([[3, 0]], { peladilla: 1 });
  const v = m[0].vida;
  golpea(m[0]);
  cerca(v - m[0].vida, d * RIE.golpe['puño'] * 1.5);
  m[0].vida = m[0].vidaM * 0.8;
  const w = m[0].vida;
  golpea(m[0]);
  cerca(w - m[0].vida, d * RIE.golpe['puño']);
});

test('mazapán: la miga cae, viene si estás cerca y cura', () => {
  const { j, r, m } = con([[3, 0, 'tira', 1]], { mazapan: 2 });
  r.vida = 20;
  golpea(m[0]);
  assert.equal(r.ef.mig.length, 1);
  anda(j, 2);
  assert.equal(r.ef.mig.length, 0);
  assert.ok(r.vida > 20 + 2 * EFE.miga.cura);
  for (let i = 0; i < 40; i++) r.ef.cae(saco(j, 30, 0));
  assert.equal(r.ef.mig.length, EFE.miga.tope);
  anda(j, EFE.miga.dura + 0.2);
  assert.equal(r.ef.mig.length, 0, 'las que se dejan, se pierden');
});

test('cuco: más daño hasta que se rompe', () => {
  const { j, r, m, d } = con([[3, 0]]);
  da(j, 'cuco', 2);
  cerca(r.dano, d * 1.4);
  r.vida = r.vidaM * 0.5;
  conAzar(0.99, () => r.pupa(m[0], m[0].b.p));
  assert.equal(r.n('cuco'), r.vida < r.vidaM * 0.25 ? 0 : 2);
  r.vida = r.vidaM * 0.25 + 5;
  r.pupa(m[0], m[0].b.p);
  assert.equal(r.n('cuco'), 0);
  assert.ok(!r.R.orden.includes('cuco'));
  cerca(r.dano, d);
});

test('caramelo duro: el bastón salta de uno a otro tantas veces como copias', () => {
  const { j, r, m, d } = con(
    [
      [3, 0],
      [6, 1],
      [9, 0],
      [12, 1],
    ],
    { caramelo: 2 },
  );
  const o = v3(j.jug.b.p.x, j.jug.b.p.y + 1.2, j.jug.b.p.z);
  j.bala('baston', o, m[0].ojo(v3()).setY(o.y).sub(o).normalize().multiplyScalar(46), j);
  anda(j, 1);
  assert.ok(m[0].vida < m[0].vidaM);
  const l = m.slice(1).filter((q) => q.vida < q.vidaM);
  assert.equal(l.length + (m[0].vidaM - m[0].vida > d * 2 ? 1 : 0), 2);
  cerca(r.R.por.caramelo, 2 * d * RIE.golpe.rebote);
  assert.equal(j.clav.length, 1, 'los rebotes no dejan bastones de más');
});

test('carámbano: congela, y la patada lo hace estallar; a los jefes no', () => {
  const { j, r, m, d } = con(
    [
      [1.5, 0],
      [3, 1],
    ],
    { carambano: 1 },
  );
  conAzar(0.05, () => golpea(m[0]));
  assert.ok(m[0].hiel && m[0].atur >= EFE.hielo.t && m[0].c.antes);
  j.pataH = new Set();
  conAzar(0.99, () => j.pataHaz(DE));
  assert.ok(!m[0].hiel && !m[0].c.antes);
  const v = m[1].vida;
  anda(j, 0.1);
  assert.ok(m[1].vidaM - m[1].vida >= d * 4 - 1e-6 && m[1].vida <= v);
  assert.ok(r.R.por.carambano >= 8 * d - 1e-6);
  /* se pasa solo y deja el traje como estaba */
  const f = m[1].c.f;
  conAzar(0.05, () => golpea(m[1]));
  assert.notEqual(m[1].c.f, f);
  anda(j, EFE.hielo.t + 0.1);
  assert.equal(m[1].c.f, f);
  assert.ok(!m[1].hiel);
});

test('imán de nevera: los de alrededor vienen detrás, los que pesan no', () => {
  const { j, r, m } = con(
    [
      [9, 0, 'pala'],
      [10, 2, 'pala'],
      [10, -2, 'bruto'],
      [22, 0, 'pala'],
    ],
    { iman: 1 },
  );
  j.gancho.q = { t: 'malo', o: m[0], pesa: false, p: () => m[0].ojo(v3()) };
  j.gancho.tp.copy(m[0].b.p);
  const p = j.jug.b.p,
    x = m.map((q) => q.b.p.distanceTo(p));
  j.mis.engancha(j, m[0]);
  assert.deepEqual(
    r.ef.arr.map((a) => a.m),
    [m[1]],
  );
  for (const q of m) delete q.piensa;
  anda(j, 0.3, () => (j.inv = 1));
  assert.ok(m[1].b.p.distanceTo(p) < x[1] - 3);
  anda(j, 0.6, () => (j.inv = 1));
  assert.equal(r.ef.arr.length, 0);
  assert.ok(m[1].atur > 0 || m[1].tirado <= 0);
});

test('bola de nieve: cada tercera patada, aunque no acierte, y nunca más de cuatro', () => {
  const { j, r } = con([], { nevada: 1 });
  const f = j.w.free;
  assert.equal(f, undefined);
  const da1 = () => {
    j.pataH = new Set();
    for (let i = 0; i < 5; i++) j.pataHaz(DE); // la patada dura varios pasos
  };
  da1();
  da1();
  assert.equal(j.objs.a.length, 0);
  da1();
  assert.equal(j.objs.a.length, 1);
  assert.equal(j.objs.a[0].como, 'nevada');
  for (let i = 0; i < 30; i++) da1();
  assert.equal(j.objs.a.length, EFE.bola.tope);
  const m = saco(j, 0, 0),
    b = j.objs.a[0].b.p;
  m.b.p.copy(b);
  anda(j, 0.1);
  assert.ok(r.R.por.nevada >= r.dano * 2 - 1e-6);
  anda(j, 6);
  assert.equal(j.objs.a.length, 0);
});

test('décimo premiado: la suerte se tira dos veces', () => {
  const { r } = con([]);
  const tira = (n) => {
    r.R.inv = { decimo: n };
    let i = 0;
    const a = Math.random;
    Math.random = () => [0.9, 0.1, 0.1][i++];
    const q = r.ef.suerte(0.5);
    Math.random = a;
    return [q, i];
  };
  assert.deepEqual(tira(0), [false, 1]);
  assert.deepEqual(tira(1), [true, 2]);
});

test('medianoche: los golpes esperan al final del tiempo lento y pegan más', () => {
  const { j, r, m, d } = con([
    [3, 0],
    [4, 1, 'tira', 5],
  ]);
  da(j, 'medianoche');
  j.jug.alterna();
  assert.ok(j.jug.lento);
  golpea(m[0]);
  golpea(m[0]);
  golpea(m[1]);
  assert.equal(m[0].vida, m[0].vidaM);
  assert.ok(!m[1].ko, 'nadie cae hasta la campanada');
  assert.equal(r.R.dano, 0);
  j.paso(1 / 120, 1 / 120);
  j.jug.alterna();
  anda(j, 0.05);
  cerca(m[0].vidaM - m[0].vida, 2 * d * RIE.golpe['puño'] * 1.5);
  assert.ok(m[1].ko);
  assert.equal(r.ef.gua.size, 0);
  cerca(r.R.por['puño'], r.R.dano);
});

test('máscara de Krampus: se levantan, pegan, no pasan del tope y se deshacen', () => {
  const { j, r, m } = con(
    [
      [3, 0, 'pala', 1],
      [5, 0],
    ],
    { mascara: 1 },
  );
  conAzar(0.2, () => golpea(m[0]));
  anda(j, 1);
  assert.equal(r.ef.ali.l.length, 1);
  assert.ok(!j.malos.includes(m[0]), 'el cuerpo es el mismo: no quedan dos');
  assert.equal(j.extras.length, 1);
  anda(j, 3);
  assert.ok(m[1].vida < m[1].vidaM && r.R.por.mascara > 0);
  conAzar(0, () => {
    for (let i = 0; i < 8; i++) {
      const q = saco(j, 4, (i % 3) - 1, 'tira', 1);
      golpea(q);
    }
    anda(j, 1);
  });
  assert.equal(r.ef.ali.l.length, 2);
  r.R.inv.mascara = 20;
  conAzar(0, () => {
    for (let i = 0; i < 12; i++) golpea(saco(j, 4, (i % 3) - 1, 'tira', 1));
    anda(j, 1);
  });
  assert.ok(r.ef.ali.l.length <= ALI.tope);
  anda(j, ALI.dura + 0.5);
  assert.equal(r.ef.ali.l.length, 0);
  assert.equal(j.extras.length, 0);
});
