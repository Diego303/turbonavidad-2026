import test from 'node:test';
import assert from 'node:assert/strict';
import { NIVELES } from '../src/juego/niveles.js';
import { dura } from '../src/juego/cine.js';

const FRASES = NIVELES.flatMap((n) => [...n.voz, ...(n.vozFin || [])]).map((q) => q[1]);

test('todas las frases de las cinemáticas dan tiempo a leerse', () => {
  assert.ok(FRASES.length > 40);
  for (const s of FRASES) {
    const n = s.split(' ').length,
      t = dura(s);
    /* leer sin prisa son unas 170 palabras por minuto; encima, un segundo para mirar quién habla */
    assert.ok(t > 1 + n / 2.8, `«${s}» solo dura ${t.toFixed(1)} s`);
    assert.ok(t < 14, `«${s}» se eterniza: ${t.toFixed(1)} s`);
  }
});
