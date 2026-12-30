/** Los efectos de sonido cuando se amontonan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { A, S, ton } from '../src/nucleo/audio.js';

/** Un equipo de sonido de mentira que cuenta lo que se crea. */
const finge = () => {
  let n = 0;
  const P = () => ({
      value: 0,
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
      setTargetAtTime() {},
      cancelScheduledValues() {},
    }),
    nodo = () => ({ gain: P(), frequency: P(), Q: P(), playbackRate: P(), connect: (q) => q, start: () => n++, stop() {} });
  A.ctx = { currentTime: 0, createOscillator: nodo, createGain: nodo, createBufferSource: nodo, createBiquadFilter: nodo };
  A.mus = nodo();
  A.on = true;
  A.mudo = false;
  return () => {
    const q = n;
    n = 0;
    return q;
  };
};

test('sonido: de un mismo efecto suenan dos a la vez como mucho; uno más fuerte se oye siempre', () => {
  const van = finge();
  S.golpe();
  const uno = van();
  assert.ok(uno > 0);
  for (let i = 0; i < 30; i++) S.golpe();
  assert.equal(van(), uno, 'solo cabe otro');
  S.patada();
  assert.ok(van() > 0, 'cada efecto lleva su cuenta');
  A.ctx.currentTime = 0.05;
  S.golpe();
  assert.equal(van(), uno, 'y enseguida vuelve a sonar');
  for (let i = 0; i < 9; i++) S.boom(0.2);
  van();
  S.boom(1);
  assert.ok(van() > 0, 'el golpe gordo no se pierde entre los pequeños');
  for (let i = 0; i < 40; i++) S.petardo();
  assert.equal(van(), 18);
  A.on = false;
  A.ctx = A.mus = null;
  S.golpe();
  assert.equal(van(), 0);
});

test('sonido: hay un tope de voces por segundo, y ni los golpes fuertes ni los avisos se quedan fuera', () => {
  const van = finge();
  let n = 0;
  /* cuatro segundos pidiendo mil notas por segundo */
  for (let i = 0; i < 400; i++) {
    A.ctx.currentTime = 1 + i * 0.01;
    for (let k = 0; k < 10; k++) ton(900, 0.1, 0.05);
    n += van();
  }
  assert.ok(n > 700 && n < 900, `${n} voces`);
  for (let k = 0; k < 60; k++) ton(900, 0.1, 0.05);
  van();
  ton(900, 0.1, 0.05);
  assert.equal(van(), 0, 'no cabe otra floja');
  ton(110, 0.2, 0.36);
  assert.equal(van(), 1, 'una fuerte, sí');
  S.alerta();
  assert.equal(van(), 2, 'y el aviso entero');
  for (let k = 0; k < 60; k++) ton(900, 0.1, 0.05);
  van();
  S.meta();
  assert.equal(van(), 4, 'y las cuatro notas de la meta');
  A.on = false;
  A.ctx = A.mus = null;
});
