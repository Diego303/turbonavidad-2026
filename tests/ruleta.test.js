import test from 'node:test';
import assert from 'node:assert/strict';
import { monta } from './ayuda.js';
import { E, olvida } from '../src/nucleo/entrada.js';
import { GANCHO } from '../src/juego/gancho.js';
import { LAB, defLab } from '../src/juego/laboratorio.js';
import { LOCAS, RULETA } from '../src/juego/ruleta.js';
import { LOCURAS } from '../src/juego/locuras.js';
import { NIVELES, nivel } from '../src/juego/niveles.js';
import { Partida } from '../src/juego/partida.js';

const con = (n, sem, x = {}) => {
  const j = new Partida({ ...nivel(n, sem), ...x }, { niv: n, mej: {}, sem });
  j.monta();
  olvida();
  j.vivo = true;
  return j;
};
/** Orden en el que salen `n` habilidades, sin jugar. */
const orden = (j, n) => {
  const l = [];
  while (l.length < n) {
    const a = j.rul.est;
    j.rul.paso(0.1);
    if (a === 'pausa' && j.rul.est === 'activa') l.push(j.locId);
  }
  return l;
};

test('10 segundos con habilidad y 5 sin ella; la primera, a los 3', () => {
  const j = con(1, 9),
    tramos = [];
  let est = j.rul.est,
    t = 0;
  j.pupa = () => {};
  for (let i = 0; i < 80 * 120; i++) {
    j.paso(1 / 120);
    t += 1 / 120;
    assert.equal(!!j.loc, j.rul.est === 'activa');
    if (j.rul.est !== est) {
      tramos.push([est, t]);
      est = j.rul.est;
      t = 0;
    }
  }
  assert.deepEqual([RULETA.activa, RULETA.pausa, RULETA.primera], [10, 5, 3]);
  assert.ok(Math.abs(tramos[0][1] - 3) < 0.02);
  for (const [e, s] of tramos.slice(1)) assert.ok(Math.abs(s - RULETA[e]) < 0.02, `${e}: ${s}`);
  assert.ok(tramos.length >= 9);
});

test('salen las ocho antes de repetir, y nunca dos veces seguidas la misma', () => {
  for (const sem of [1, 9, 41, 777]) {
    const l = orden(con(1, sem), 32);
    for (let i = 0; i < 32; i += 8) assert.deepEqual([...new Set(l.slice(i, i + 8))].sort(), [...LOCAS].sort());
    assert.ok(l.every((k, i) => k !== l[i - 1]));
  }
});

test('misma semilla, mismo orden; en cada intento cambia', () => {
  const a = orden(con(4, 20261224), 16);
  assert.deepEqual(orden(con(4, 20261224), 16), a);
  assert.notDeepEqual(orden(con(4, 20261224, { giro: 1 }), 16), a);
  /* la primera partida de alguien empieza por las que se entienden solas */
  assert.deepEqual(orden(con(1, 41), 3), ['grito', 'estampida', 'trineo']);
});

test('la ruleta no cambia el mapa', () => {
  const pos = (j) => j.malos.map((m) => [m.tipo, m.b.p.x, m.b.p.z]);
  assert.deepEqual(pos(con(3, 5)), pos(con(3, 5, { giro: 6 })));
});

test('está en los 15 niveles y no en el laboratorio', () => {
  for (let n = 1; n <= NIVELES.length; n++) assert.ok(monta(n, 41).rul, `nivel ${n}`);
  const j = new Partida(defLab('conga'), { niv: 3, mej: {}, sem: 77, lab: 'conga' });
  j.monta();
  assert.equal(j.rul, null);
  assert.ok(LAB.conga);
});

test('al acabar el tiempo se corta lo que esté en marcha', () => {
  const j = con(1, 9);
  j.pupa = () => {};
  while (j.locId !== 'trineo') j.rul.paso(0.1);
  E.b.loco = performance.now();
  j.paso(1 / 120);
  assert.ok(j.loc.activa());
  j.rul.t = 0.05;
  for (let i = 0; i < 12; i++) j.paso(1 / 120);
  assert.equal(j.loc, null);
  assert.ok(!j.jug.c.sentado && j.kZoom === 1);
});

test('recargas de la tabla: cortas en historia, largas en Riesgo; y el gancho, a 0,65 s', () => {
  assert.deepEqual(
    LOCAS.map((k) => [k, LOCURAS[k].cd, LOCURAS[k].cdR, LOCURAS[k].dur]),
    [
      ['cerveza', 0.8, 14, 0],
      ['libro', 0.4, 16, 8],
      ['conga', 0.6, 22, 9],
      ['marioneta', 0.4, 20, 10],
      ['gravedad', 0.8, 24, 0],
      ['estampida', 1.4, 16, 0],
      ['grito', 0.7, 7, 0],
      ['trineo', 0.3, 18, 9],
    ],
  );
  assert.equal(GANCHO.recarga, 0.65);
});
