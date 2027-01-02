import test from 'node:test';
import assert from 'node:assert/strict';
import { CAJA, CIL, ESF, Lote, M4, MOLDES } from '../src/mundo/geo.js';
import { OTROS } from '../src/mundo/mapaRiesgo.js';
import { monta, montaRiesgo } from './ayuda.js';

/** Suma con peso de los números de una pieza: cambia si se mueve, gira o estira. */
const firma = (g) => Object.keys(g.attributes).map((k) => k + g.attributes[k].array.reduce((s, v, i) => s + v * ((i % 97) + 1), 0));

test('las piezas compartidas salen intactas de montar los mapas', () => {
  MOLDES.clear();
  const g = new Map();
  for (const f of [
    () => monta(3),
    () => monta(13),
    () => montaRiesgo(2, 5),
    ...OTROS.map((t) => () => montaRiesgo(1, 5, 'media', { mapa: t.n })),
  ]) {
    f().cierra();
    for (const [k, q] of MOLDES) g.set(k, q);
  }
  assert.ok(g.size > 100);
  MOLDES.clear();
  for (const [k, q] of g) {
    const f = { caj: CAJA, cil: CIL, esf: ESF }[k.slice(0, 3)],
      n = f(
        ...k
          .replace(/^[a-z]+/, '')
          .split(',')
          .map(Number),
      );
    assert.notEqual(n, q);
    assert.deepEqual(firma(n), firma(q), k);
  }
});

test('un lote junta las piezas donde toca y no arrastra hueco sin usar', () => {
  const L = new Lote();
  for (let i = 0; i < 40; i++) L.add(CAJA(1, 1, 1, 0.5), M4(i * 10, 0, 0), '#fff');
  const g = L.geo(),
    p = g.attributes.position;
  assert.equal(g.index.count, 40 * 36);
  assert.equal(p.count, 40 * 24); // los vértices iguales se comparten
  let a = 1e9,
    b = -1e9;
  for (let i = 0; i < p.count; i++) {
    a = Math.min(a, p.getX(i));
    b = Math.max(b, p.getX(i));
  }
  assert.deepEqual([a, b], [-0.5, 390.5]);
  const t = L.trozos(100);
  assert.equal(t.length, 4); // cada pieza va entera a la baldosa donde está su centro
  const suma = (f) => t.reduce((s, g) => s + f(g), 0);
  assert.equal(
    suma((g) => g.attributes.position.count),
    p.count,
  );
  assert.equal(
    suma((g) => g.index.count),
    g.index.count,
  );
  /* ningún índice se sale de su trozo */
  for (const g of t) assert.ok(Math.max(...g.index.array) < g.attributes.position.count);
});
