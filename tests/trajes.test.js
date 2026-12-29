import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { ARMAS, CABEZAS, FORMAS, TORSOS, TRAJE } from '../src/actores/trajes.js';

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
