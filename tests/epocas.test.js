import test from 'node:test';
import assert from 'node:assert/strict';
import { monta } from './ayuda.js';
import { EPOCAS, edicion, epocaDe, epocaHoy } from '../src/juego/epocas.js';
import { PLAZAS, genera } from '../src/mundo/generador.js';
import { nivel } from '../src/juego/niveles.js';
import { Partida } from '../src/juego/partida.js';

const dia = (a, m, d, h = 12) => new Date(a, m - 1, d, h);

test('la Navidad va del 1 de diciembre al 6 de enero, con el año en que empezó', () => {
  for (const [f, sale] of [
    [dia(2026, 11, 30, 23), ''],
    [dia(2026, 12, 1, 0), 'Edición Navidad 2026'],
    [dia(2026, 12, 31, 23), 'Edición Navidad 2026'],
    [dia(2027, 1, 1, 0), 'Edición Navidad 2026'],
    [dia(2027, 1, 6, 23), 'Edición Navidad 2026'],
    [dia(2027, 1, 7, 0), ''],
    [dia(2027, 7, 15), ''],
    [dia(2027, 12, 25), 'Edición Navidad 2027'],
  ])
    assert.equal(edicion(epocaDe(f)), sale, f.toString());
});

test('con ?epoca se ve cualquiera sin esperar a su fecha', () => {
  const julio = dia(2027, 7, 15),
    enero = dia(2027, 1, 3);
  assert.equal(edicion(epocaHoy('?epoca=navidad', julio)), 'Edición Navidad 2027');
  assert.equal(edicion(epocaHoy('?prueba&epoca=navidad', enero)), 'Edición Navidad 2026');
  assert.equal(epocaHoy('?epoca=normal', enero), null);
  /* una que no existe no cambia nada */
  for (const k of ['pascua', 'toString', '']) assert.equal(epocaHoy(`?epoca=${k}`, enero).k, 'navidad');
});

test('cada época tiene su plaza', () => {
  for (const k in EPOCAS) assert.ok(PLAZAS[EPOCAS[k].plaza], k);
});

test('la plaza normal no lleva adornos y los niveles siguen siendo de Navidad', () => {
  const con = (plaza) => {
    const j = new Partida({ ...nivel(1, 41), plaza }, { niv: 1, mej: {}, sem: 41 });
    genera(j, j.def);
    return j;
  };
  const cols = (j) => j.w.cols.map((c) => [c.x, c.z, c.r]),
    fuentes = (j) => j.w.cols.filter((c) => c.r === 2.45).map((c) => [c.x, c.z]);
  const n = con('normal'),
    v = con('navidad'),
    s = monta(1, 41);
  assert.deepEqual(fuentes(n), [[0, 0]]);
  assert.ok(n.w.sobria && n.w.noche);
  assert.deepEqual(cols(v), cols(s));
  assert.ok(!s.w.sobria && !s.w.noche);
  assert.notDeepEqual(fuentes(s), [[0, 0]]);
});
