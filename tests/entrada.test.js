import test from 'node:test';
import assert from 'node:assert/strict';
import { E, alterna, mando, olvida, toma } from '../src/nucleo/entrada.js';
import { JUG } from '../src/actores/jugador.js';
import { monta } from './ayuda.js';

/** Mando de mentira: `pon(botones, ejes)` cambia lo que se lee en el siguiente fotograma. */
function pad() {
  const p = { connected: true, axes: [0, 0, 0, 0], buttons: [] };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [p] });
  return (b = [], ejes = [0, 0, 0, 0]) => {
    p.buttons = Array.from({ length: 16 }, (_, i) => ({ pressed: b.includes(i) }));
    p.axes = ejes;
  };
}

test('agacharse con el botón táctil se queda puesto, frena a Cardo y se quita al olvidar', () => {
  const j = monta(1, 41);
  j.vivo = true;
  alterna('agacha');
  for (let i = 0; i < 60; i++) j.jug.paso(1 / 120, 0, -1);
  assert.equal(j.jug.agachado, true);
  const v = Math.hypot(j.jug.b.v.x, j.jug.b.v.z);
  assert.ok(v > 1 && v < JUG.vel * 0.45, `va a ${v} m/s`);
  alterna('agacha');
  j.jug.paso(1 / 120, 0, -1);
  assert.equal(j.jug.agachado, false);
  alterna('agacha');
  olvida();
  assert.ok(!E.k.agacha);
});

test('mando: Start pausa una sola vez por pulsación y los botones del menú no llegan al juego', () => {
  const pon = pad();
  let n = 0,
    menu = null;
  const on = { pausa: () => n++, menu: () => menu };
  pon([9]);
  mando(on);
  mando(on);
  assert.equal(n, 1);
  pon([]);
  mando(on);
  pon([9]);
  mando(on);
  assert.equal(n, 2);
  /* con un diálogo delante, A avanza el diálogo y no hace una finta */
  let clic = 0;
  menu = { id: 'cine', click: () => clic++ };
  pon([0]);
  mando(on);
  assert.equal(clic, 1);
  menu = null;
  mando(on);
  assert.equal(toma('finta', 1e4), false);
  pon([]);
  mando(on);
  pon([0], [1, 0, 0, 0]);
  mando(on);
  assert.equal(toma('finta', 1e4), true);
  assert.equal(E.jx, 1);
  olvida();
});
