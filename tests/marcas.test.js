import test from 'node:test';
import assert from 'node:assert/strict';

/* antes de cargar nada: el guardado mira si hay localStorage */
const caja = new Map();
globalThis.localStorage = {
  getItem: (k) => caja.get(k) ?? null,
  setItem: (k, v) => caja.set(k, String(v)),
  removeItem: (k) => caja.delete(k),
};
const { apuntaMarca, eligeDif, marcas, mejorMarca } = await import('../src/juego/marcas.js');
const { mem } = await import('../src/nucleo/util.js');

test('marcas de Riesgo: manda la etapa, luego el tiempo, y cada dificultad lleva la suya', () => {
  mem.set('riesgo', null);
  assert.equal(mejorMarca(), null);
  assert.equal(eligeDif('dura'), null);
  apuntaMarca({ dif: 'dura', etapa: 2, t: 300 });
  /* un cuarto de hora largo en la etapa 1 no gana a llegar a la 2 */
  apuntaMarca({ dif: 'dura', etapa: 1, t: 2400 });
  assert.deepEqual(marcas(), { dif: 'dura', m: { dura: { etapa: 2, t: 300 } } });
  apuntaMarca({ dif: 'dura', etapa: 2, t: 310 });
  apuntaMarca({ dif: 'suave', etapa: 4, t: 900 });
  assert.deepEqual(eligeDif('dura'), { etapa: 2, t: 310 });
  assert.deepEqual(mejorMarca(), { etapa: 4, t: 900 });
});

test('marcas de Riesgo: lo que no se entiende se tira', () => {
  for (const q of [
    'x',
    7,
    { dif: 'toString', m: 3 },
    { dif: 'nada', m: { media: { etapa: '9', t: 1 }, suave: { etapa: 2 }, otra: { etapa: 1, t: 1 } } },
  ]) {
    mem.set('riesgo', q);
    assert.deepEqual(marcas(), { dif: 'media', m: {} });
  }
});
