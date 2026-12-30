/** Cadenas de objetos, quién ha hecho el daño y altar de la montaña. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { anda, calma, cerca, conAzar, da, patea, saco } from './ayuda.js';
import { BOTIN } from '../src/juego/botin.js';
import { FUENTE, deGolpe, reparto } from '../src/juego/cuenta.js';
import { EFE } from '../src/juego/efectos.js';
import { RIE, defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { v3 } from '../src/nucleo/util.js';

const DE = v3(0, 0, 1),
  golpea = (m, como = 'puño') => m.cae(DE, 1, 1, como, 0),
  suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** Deja solo a los de la lista. */
const solos = (j, l) => {
  for (const q of j.malos) if (!l.includes(q)) q.ko = true;
};

test('un objeto activa otro: el villancico prende a los que alcanza', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 2, 0),
    v = saco(j, 4, 0);
  solos(j, [m, v]);
  r.R.inv = { villancico: 1, cerilla: 1 };
  /* 0,07 vale para la cerilla a la primera (15 %) y también tras un salto (7,5 %) */
  conAzar(0.07, () => golpea(m));
  assert.ok(m.que && v.que);
  v.que = null;
  /* 0,1 vale para el primer golpe, pero no para el salto */
  conAzar(0.1, () => golpea(m));
  assert.ok(m.que);
  assert.equal(v.que, null, 'cada salto tiene la mitad de suerte');
});

test('las cadenas acaban siempre, aunque salga todo: ningún objeto se repite y no pasan de tres saltos', () => {
  const j = calma(),
    r = j.rie,
    l = Array.from({ length: 12 }, (_, i) => saco(j, 2 + (i % 4), (i / 4) | 0, 'bruto', 1e9));
  solos(j, l);
  for (const k in BOTIN) if (k !== 'becario' && k !== 'rosco') da(j, k, 3);
  let hondo = 0,
    n = 0;
  const d0 = r.ef.directo.bind(r.ef);
  r.ef.directo = (m, c, como, cad) => {
    n++;
    hondo = Math.max(hondo, cad.n);
    assert.equal(new Set(cad.ya).size, cad.ya.length, cad.ya.join());
    d0(m, c, como, cad);
  };
  conAzar(0, () => {
    golpea(l[0], 'patada');
    anda(j, 9);
  });
  assert.equal(hondo, EFE.cadena.saltos - 1, 'el último salto pega, pero no sigue');
  assert.ok(n > 20, `${n} golpes`);
  assert.equal(r.ef.cola.length + r.ef.co.length + r.ef.ast.length, 0, 'no queda nada en marcha');
  const v = r.R.dano;
  conAzar(0, () => anda(j, 5));
  assert.equal(r.R.dano, v);
});

test('el fuego no encadena, y los rebotes se reparten entre pasos sin perder daño', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 2, 0);
  solos(j, [m]);
  r.R.inv = { cerilla: 1, cohete: 5 };
  m.que = { t: 3, s: 0.1, d: 5 };
  conAzar(0, () => anda(j, 1));
  assert.equal(r.ef.co.length, 0);
  m.que = null;
  const v = m.vida,
    N = 40;
  r.R.inv = {};
  r.ef.reb = 0;
  for (let i = 0; i < N; i++) r.sec(m, 3, 'traca');
  cerca(v - m.vida, 3 * EFE.cadena.paso);
  assert.equal(r.ef.cola.length, N - EFE.cadena.paso);
  j.paso(1 / 120, 1 / 120);
  cerca(v - m.vida, 6 * EFE.cadena.paso);
  anda(j, 0.1);
  cerca(v - m.vida, 3 * N);
  /* ni con la cola llena se pierde un golpe */
  const w = m.vida;
  for (let i = 0; i < 400; i++) r.sec(m, 1, 'traca');
  assert.ok(r.ef.cola.length <= EFE.cadena.cola);
  anda(j, 0.3);
  cerca(w - m.vida, 400);
});

test('el daño se apunta a quien lo ha hecho, y las partes suman el total', () => {
  const j = calma(),
    r = j.rie,
    R = r.R,
    m = saco(j, 2, 0),
    v = saco(j, 4, 0);
  solos(j, [m, v]);
  r.R.inv = { villancico: 1, traca: 1 };
  conAzar(0.2, () => {
    golpea(m, 'patada');
    golpea(m, 'baston');
    golpea(m, 'boom');
    anda(j, 1);
  });
  assert.deepEqual(Object.keys(R.por).sort(), ['palo', 'pata', 'petardo', 'traca', 'villancico']);
  cerca(suma(R.por), R.dano, 1e-6);
  const l = reparto(R.por, 3);
  assert.equal(l.length, 4);
  assert.equal(l[0].p, 1);
  assert.equal(l[3].n, 'Lo demás');
  cerca(
    l.reduce((s, q) => s + q.d, 0),
    R.dano,
  );
  for (let i = 1; i < 3; i++) assert.ok(l[i].d <= l[i - 1].d);
});

test('todo golpe tiene dueño con nombre e icono', () => {
  const j = calma(),
    m = saco(j, 2, 0);
  for (const como of [...Object.keys(RIE.golpe), 'torre', 'brasa', 'caida', 'loquesea']) {
    const k = deGolpe(j, m, como);
    assert.ok(FUENTE[k] || BOTIN[k], `${como} → ${k}`);
    assert.match(reparto({ [k]: 5 })[0].i, /<svg/);
  }
  m.por = { k: 'bola' };
  assert.equal(deGolpe(j, m, 'cabeza'), 'lanza');
  j.gancho.est = 'trae';
  assert.equal(deGolpe(j, m, 'domino'), 'gancho');
  assert.deepEqual(reparto({}), []);
});

test('altar de la montaña: dos jefes distintos, el doble de premio y el trineo no baja hasta que caen los dos', () => {
  for (const [e, sem] of [
    [1, 5],
    [3, 77],
    [5, 9],
  ]) {
    const j = calma(e, sem),
      r = j.rie,
      [c] = r.cosas.de('montana'),
      [b] = r.cosas.de('baliza');
    assert.ok(c, 'hay uno en cada etapa');
    assert.ok(patea(j, c.p, 1.8) > 0);
    assert.ok(!c.viva && r.mont);
    assert.match(j.obj[0].t, /Vendrán dos/);
    patea(j, b.p, 2.8);
    const tipos = new Set(r.jefes.map((m) => m.jefe));
    assert.equal(tipos.size, 2);
    assert.ok(tipos.has(j.def.jefe) && tipos.has(j.def.jefe2));
    r.cen = null;
    b.car = 1;
    const l = [...r.jefes];
    l.forEach((m, i) => {
      assert.equal(r.fase, 'carga');
      m.vida = 1;
      m.cae(DE, 9, 3, 'patada', 0);
      assert.equal(r.cosas.orbes.length, i < l.length - 1 ? 0 : 2 * r.premio[0].length);
    });
    assert.equal(r.fase, 'listo');
  }
});

test('el altar de la montaña solo vale antes de llamar al jefe, y sin él viene uno', () => {
  const j = calma(1, 5),
    r = j.rie,
    [c] = r.cosas.de('montana'),
    [b] = r.cosas.de('baliza');
  patea(j, b.p, 2.8);
  assert.equal(new Set(r.jefes.map((m) => m.jefe)).size, 1);
  assert.equal(patea(j, c.p, 1.8), 0);
  assert.ok(!r.mont && c.viva);
  assert.equal(c.D.ve(r), false);
  for (const m of [...r.jefes]) {
    m.vida = 1;
    m.cae(DE, 9, 3, 'patada', 0);
  }
  assert.equal(r.cosas.orbes.length, 1);
});

test('cada etapa tiene su gente: los dos de siempre y cuatro más, y el mismo segundo jefe con la misma semilla', () => {
  const vistos = new Set();
  for (let sem = 0; sem < 40; sem++)
    for (let etapa = 1; etapa < 6; etapa++) {
      const R = { ...nuevaRiesgo('media', sem), etapa },
        d = defRiesgo(R);
      assert.deepEqual(d.gente.slice(0, 2), ['tira', 'pala']);
      assert.equal(new Set(d.gente).size, 6);
      assert.ok(d.gente.includes('mortero') || d.gente.includes('perro'));
      assert.notEqual(d.jefe, d.jefe2);
      assert.deepEqual(d, defRiesgo(R));
      d.gente.forEach((k) => vistos.add(k));
    }
  assert.deepEqual([...vistos].sort(), Object.keys(RIE.coste).sort());
});
