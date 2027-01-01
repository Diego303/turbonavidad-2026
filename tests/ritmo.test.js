import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALIDAD, PASOS, Ritmo } from '../src/nucleo/ritmo.js';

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
  const r = new Ritmo(6);
  juega(r, 9, 2, 6);
  assert.equal(r.escala, PASOS[6], 'sin una carga por medio no cambia: daría un tirón jugando');
  juega(r, 80, 2, 6);
  assert.equal(r.escala, 1);
});

test('no se pasa la partida cambiando de resolución', () => {
  const r = new Ritmo();
  juega(r, 10, 4, 20);
  assert.ok(juega(r, 300, 4, 20) < 14);
});

test('antes de perder nitidez se quita la sombra de contacto', () => {
  const r = new Ritmo();
  assert.ok(!r.ligera);
  for (let i = 0; i < 40; i++) r.mira(20);
  assert.ok(r.ligera && r.escala === 1);
});

test('cada ajuste de calidad se queda en sus pasos', () => {
  const alta = new Ritmo(4, 'alta'),
    baja = new Ritmo(0, 'baja');
  juega(alta, 20, 4, 40);
  assert.ok(alta.escala === 1 && !alta.ligera, 'la máxima no baja aunque vaya lenta');
  assert.equal(baja.escala, PASOS[CALIDAD.baja[0]]);
  juega(baja, 120, 1, 2);
  assert.equal(baja.escala, PASOS[CALIDAD.baja[0]], 'la ligera no sube por mucho que sobre');
  assert.ok(baja.limita('alta') && baja.escala === 1);
});
