import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { ARMAS, CABEZAS, FORMAS, TORSOS, TRAJE } from '../src/actores/trajes.js';
import { JUEGO, JUEGOS, PARTES } from '../src/actores/miembros.js';
import { HEROES } from '../src/actores/trajes-heroes.js';
import { cam } from '../src/nucleo/render.js';

test('cada personaje tiene traje, proporciones y arma, y ninguna pieza sale negra', () => {
  const vistos = new Set();
  for (const n of [1, 8, 14, 15])
    for (const m of monta(n, 41).malos) {
      vistos.add(m.tipo);
      assert.ok(TORSOS[TRAJE[m.tipo]] && CABEZAS[TRAJE[m.tipo]] && FORMAS[m.tipo], m.tipo);
      assert.ok(ARMAS[m.c.arma] || ['escudo', 'perro'].includes(m.tipo), `${m.tipo} lleva ${m.c.arma}`);
    }
  assert.deepEqual([...vistos].sort(), ['bruto', 'cencerro', 'escudo', 'krampus', 'mortero', 'pala', 'perro', 'tira', 'vigia']);
  for (const [k, f] of Object.entries({ ...TORSOS, ...ARMAS })) {
    const c = f().attributes.color.array;
    assert.ok(c.every(Number.isFinite) && Math.max(...c.slice(0, 3000)) > 0.02, k);
  }
});

test('el cambio de arma del mortero no cambia las reglas: al caer sigue soltando un lanzabrasas', () => {
  const j = monta(8, 41);
  j.vivo = true;
  for (const [tipo, n] of [
    ['mortero', 1],
    ['tira', 1],
    ['pala', 0],
  ]) {
    j.sueltas = [];
    j.malos.find((m) => m.tipo === tipo).cae(new Vector3(0, 0, 1));
    assert.equal(j.sueltas.length, n, tipo);
  }
});

test('todos tienen brazos, piernas, manos y botas, con color y sin pasarse de triángulos', () => {
  const g = Object.fromEntries(Object.entries(JUEGOS).map(([k, f]) => [k, f()]));
  for (const k of PARTES) assert.ok(g.guardia[k], `al juego de guardia le falta ${k}`);
  for (const t in TRAJE) assert.ok(!JUEGO[t] || g[JUEGO[t]], t);
  for (const k in g)
    for (const p in g[k]) {
      const { position, color } = g[k][p].attributes;
      assert.ok(position.array.every(Number.isFinite) && color.array.every(Number.isFinite), `${k} ${p}`);
      assert.ok(Math.max(...color.array) > 0.02, `${k} ${p} sale negro`);
      /* de los de un personaje solo hay uno en pantalla */
      assert.ok(g[k][p].index.count / 3 < (HEROES.has(k) ? 1500 : 900), `${k} ${p} tiene demasiados triángulos`);
    }
});

test('a quien no se ve no se le dibuja; a quien se ve, siempre', () => {
  const j = monta(1, 41),
    c = j.jug.c,
    t = j.tropa;
  c.p.copy(j.jug.b.p);
  c.posa(0.016, j.w);
  cam.position.set(c.p.x + 10, c.p.y + 14, c.p.z + 10);
  cam.lookAt(c.p);
  cam.updateMatrixWorld();
  t.z();
  t.dibuja(c);
  assert.equal(t.t.torsoJ.n, 1);
  cam.position.x += 200;
  t.z();
  t.dibuja(c);
  assert.equal(t.t.torsoJ.n, 0);
});

test('cada nivel moldea solo a quien sale; quien aparece después se trae al dibujarlo', () => {
  const j = monta(1, 41),
    t = j.tropa;
  for (const m of j.malos) assert.ok(t.mi[m.tipo], m.tipo);
  assert.ok(!t.mi.krampus && !t.t['torso-krampus']);
  const c = new j.jug.c.constructor({ tipo: 'krampus' });
  c.p.copy(j.jug.b.p);
  c.posa(0.016, j.w);
  cam.position.set(c.p.x + 10, c.p.y + 14, c.p.z + 10);
  cam.lookAt(c.p);
  t.z();
  t.dibuja(c);
  t.f();
  assert.equal(t.t['torso-krampus'].n, 1);
});
