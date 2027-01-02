/** Lo que hay por el suelo: es solo dibujo, no estorba y sale siempre igual con la misma semilla. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { TEMAS } from '../src/mundo/mapaRiesgo.js';
import { menudo } from '../src/mundo/menudo.js';
import { hyp } from '../src/nucleo/util.js';
import { monta, montaRiesgo } from './ayuda.js';

/** Vuelve a repartir en un mapa ya montado, con unos lotes que solo apuntan qué les ponen. */
function reparte(w) {
  const puesto = [],
    caja = new T.Box3();
  w.lo = new Proxy(
    {},
    {
      get: (_, lote) => ({
        add(g, m, col) {
          g.boundingBox || g.computeBoundingBox();
          caja.copy(g.boundingBox).applyMatrix4(m);
          puesto.push({ lote, col, x: m.elements[12], z: m.elements[14], alto: caja.max.y - w.h(m.elements[12], m.elements[14]) });
          return this;
        },
      }),
    },
  );
  return { ...menudo(w), puesto };
}

for (const { n: mapa } of TEMAS)
  test(`${mapa}: lo menudo es bajo, no brilla y no cae encima de nada`, () => {
    const j = montaRiesgo(1, 21, 'media', { mapa }),
      { w } = j,
      antes = [w.cols.length, w.plats.length, w.luces.length, w.vivo.length],
      { puesto, sitios, escenas, suelto, marcas } = reparte(w);
    assert.deepEqual([w.cols.length, w.plats.length, w.luces.length, w.vivo.length], antes, 'no choca, no se pisa y no da luz');
    assert.ok(escenas.length >= 2, `${escenas.length} escenas`);
    assert.ok(suelto > 25, `${suelto} cosas sueltas`);
    assert.ok(marcas > 100, `${marcas} huellas`);
    for (const q of puesto) {
      assert.ok(q.lote !== 'luz' && q.lote !== 'farol', 'solo brilla lo que importa');
      /* el banderín del hoyo es lo único que pasa de la rodilla */
      const golf = mapa === 'La Luna' && (q.lote === 'poste' || q.lote === 'tela');
      assert.ok(q.alto < (golf ? 2.4 : 0.92), `${q.lote} ${q.col} llega a ${q.alto.toFixed(2)} m`);
    }
    for (const [x, z] of sitios) assert.ok(w.libre(x, z, 1), `hay algo en ${x.toFixed(1)}, ${z.toFixed(1)}`);
    for (const c of j.rie.cosas.l || [])
      for (const [x, z] of escenas) assert.ok(hyp(c.p.x - x, c.p.z - z) > 1.5, `${c.k} encima de una escena`);
  });

test('con la misma semilla sale lo mismo, y con otra no', () => {
  const de = (sem) => reparte(montaRiesgo(1, sem, 'media', { mapa: 'pueblo' }).w).puesto;
  const a = de(21);
  assert.deepEqual(de(21), a);
  assert.notDeepEqual(de(22), a);
});

test('no gasta azar del nivel', () => {
  const j = monta(3, 41),
    k = monta(3, 41);
  reparte(j.w);
  assert.equal(j.r(), k.r());
  assert.equal(j.w.r(), k.w.r());
});

test('la tienda y el laboratorio se quedan limpios', () => {
  const { w } = monta(3, 41);
  w.o.menudo = 0;
  const q = reparte(w);
  assert.equal(q.puesto.length + q.marcas, 0);
});
