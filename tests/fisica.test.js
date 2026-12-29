import test from 'node:test';
import assert from 'node:assert/strict';
import { monta, montaRiesgo } from './ayuda.js';
import { rayo } from '../src/mundo/fisica.js';
import { rng, v3 } from '../src/nucleo/util.js';

test('el rayo por la rejilla da lo mismo que mirando todos los obstáculos', () => {
  const r = rng(7);
  let dan = 0;
  for (const j of [monta(1, 41), monta(8, 41), monta(13, 41), montaRiesgo(3, 5)]) {
    const { w } = j,
      M = w.tam / 2 - 4,
      /* el mismo mundo, pero con todo en cada casilla. Los dos marcan los mismos obstáculos: cada uno con su cuenta */
      todo = { h: (x, z) => w.h(x, z), sello: 1e9, rej: { get: () => w.cols } };
    w.cols[3].no = true;
    for (let i = 0; i < 2500; i++) {
      const x = (r() * 2 - 1) * M,
        z = (r() * 2 - 1) * M,
        o = v3(x, w.h(x, z) + r() * 7, z),
        a = r() * 6.283,
        d = v3(Math.sin(a), i % 3 ? 0 : r() * 2 - 1, Math.cos(a));
      /* también de frente a los ejes, en vertical y desde el borde de una casilla */
      if (i % 11 === 0) d.x = 0;
      if (i % 13 === 0) d.z = 0;
      if (i % 17 === 0) o.x = Math.round(o.x / 4) * 4;
      if (d.length() < 0.01) d.y = -1;
      d.normalize();
      const L = [0.3, 2, 13, 30, 60][i % 5],
        ig = i % 7 ? null : w.cols[(r() * w.cols.length) | 0],
        p = rayo(w, o, d, L, ig),
        q = rayo(todo, o, d, L, ig);
      if (q?.c) dan++;
      assert.equal(p?.c, q?.c, `rayo ${i}`);
      assert.equal(p?.d, q?.d, `rayo ${i}`);
      assert.deepEqual(p?.n, q?.n, `rayo ${i}`);
    }
  }
  assert.ok(dan > 2000, `solo ${dan} dan en algo`);
});

test('poner y quitar obstáculos deja la rejilla de rutas como si se hiciera entera', () => {
  const r = rng(3);
  for (const { w } of [monta(8, 41), montaRiesgo(1, 5)]) {
    w.rejilla();
    for (let i = 0; i < 60; i++) {
      if (i % 3) w.saca(w.cols[(r() * w.cols.length) | 0]);
      else {
        const x = r() * 80 - 40,
          z = r() * 80 - 40,
          y = w.h(x, z);
        w.rehaz(i % 2 ? w.cil(x, z, 1 + r(), y - 1, y + 2) : w.caja(x, z, 1 + r() * 3, 0.4, r() * 6, y - 1, y + 2));
      }
      if (i % 10 === 9) {
        const a = w.cg;
        w.rejilla();
        assert.deepEqual(a, w.cg, `cambio ${i}`);
      }
    }
  }
});
