import test from 'node:test';
import assert from 'node:assert/strict';

const datos = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)) },
});
const { borra, guarda, recupera } = await import('../src/juego/guardado.js');
const { ofrece } = await import('../src/juego/mejoras.js');
const { mem, rng } = await import('../src/nucleo/util.js');

test('la partida guardada vuelve igual, con las mejoras por elegir', () => {
  assert.equal(recupera(), null);
  const run = { niv: 4, sem: 123, mej: { vida: 1, bast: 2 }, objetos: ['bola'] };
  guarda(run);
  assert.deepEqual(recupera(), { run, pend: 0 });
  guarda(run, 2);
  assert.equal(recupera().pend, 2);
  borra();
  assert.equal(recupera(), null);
});

test('una partida guardada estropeada no rompe el juego', () => {
  for (const q of ['hola', 7, [], { v: 1 }, { v: 1, niv: 99, sem: 1 }, { v: 1, niv: 2.5, sem: 1 }, { v: 2, niv: 2, sem: 1 }]) {
    mem.set('curso', q);
    assert.equal(recupera(), null, JSON.stringify(q));
  }
  mem.set('curso', { v: 1, niv: 15, sem: 1, mej: { vida: 50, nada: 1, per: -1 }, objetos: ['bola', 'toString', 3], pend: 1 });
  assert.deepEqual(recupera(), { run: { niv: 15, sem: 1, mej: { vida: 2 }, objetos: ['bola'] }, pend: 0 });
});

test('al continuar salen las mismas mejoras que al cerrar', () => {
  const a = ofrece({ vida: 2 }, 3, rng(5));
  assert.deepEqual(a, ofrece({ vida: 2 }, 3, rng(5)));
  assert.equal(new Set(a).size, 3);
  assert.ok(!a.includes('vida'));
});
