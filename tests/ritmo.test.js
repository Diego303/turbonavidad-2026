import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PASOS, Ritmo } from '../src/nucleo/ritmo.js';

/** Juega `s` segundos en un equipo que tarda `fijo + pixel × escala²` ms por fotograma en una pantalla de `hz`. */
const juega = (r, s, fijo, pixel, hz = 60) => {
  let cambios = 0,
    carga = 0;
  for (let t = 0; t < s * 1000;) {
    const v = 1000 / hz,
      ms = Math.ceil((fijo + pixel * r.escala ** 2) / v - 1e-6) * v;
    t += ms;
    if (r.mira(ms)) cambios++;
    /* una carga cada diez segundos */
    if (t > carga + 1e4 && (carga = t) && r.sube()) cambios++;
  }
  return cambios;
};

test('un equipo lento baja la resolución hasta que va fluido, en pocos segundos', () => {
  const r = new Ritmo();
  juega(r, 5, 4, 30);
  assert.ok(4 + 30 * r.escala ** 2 <= 16.7, `se queda en ${r.escala}`);
  assert.ok(r.escala > PASOS.at(-1), 'no baja más de lo que hace falta');
});

test('los tirones de una carga no bajan la resolución', () => {
  const r = new Ritmo();
  for (let i = 0; i < 400; i++) r.mira(i % 40 < 3 ? 180 : 16.7);
  r.mira(4000);
  assert.equal(r.escala, 1);
});

test('si sobra equipo, vuelve a subir también en una pantalla de 60 Hz', () => {
  const r = new Ritmo(5);
  juega(r, 9, 2, 6);
  assert.equal(r.escala, PASOS[5], 'sin una carga por medio no cambia: daría un tirón jugando');
  juega(r, 80, 2, 6);
  assert.equal(r.escala, 1);
});

test('no se pasa la partida cambiando de resolución', () => {
  const r = new Ritmo();
  juega(r, 10, 4, 20);
  assert.ok(juega(r, 300, 4, 20) < 14);
});
