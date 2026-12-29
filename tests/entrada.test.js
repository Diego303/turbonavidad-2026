import test from 'node:test';
import assert from 'node:assert/strict';
import {
  E,
  SERIE,
  ZURDA,
  asigna,
  alterna,
  clic,
  guardaTeclas,
  mano,
  ponTeclas,
  tecla,
  mando,
  olvida,
  toma,
} from '../src/nucleo/entrada.js';
import { OP } from '../src/nucleo/util.js';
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

test('teclas: se cambian, se intercambian si chocan, y las de la interfaz no valen', () => {
  assert.equal(tecla('finta'), 'Espacio');
  assert.equal(asigna('gancho', 'Escape'), null);
  const q = asigna('gancho', 'KeyQ');
  assert.deepEqual([q.gancho, q.lento], ['KeyQ', 'KeyE']);
  assert.equal(tecla('gancho'), 'Q');
  ponTeclas({ gancho: 'KeyF', pata: 'KeyF' });
  assert.equal(tecla('gancho'), 'E', 'dos en la misma: vuelven las de serie');
  ponTeclas({ gancho: 7, otra: 'KeyP' });
  assert.equal(new Set(Object.keys(SERIE).map(tecla)).size, Object.keys(SERIE).length);
  ponTeclas();
});

test('los carteles enseñan los controles en los tres primeros niveles y no quedan encima de nada', () => {
  for (const [n, k] of [
    [1, 4],
    [2, 2],
    [3, 1],
    [4, 0],
  ]) {
    const j = monta(n, 41);
    assert.equal(j.letreros.length, k);
    for (const [x, z] of j.letreros) assert.ok(j.w.libre(x, z, 0.9), `nivel ${n}: cartel encima de algo`);
  }
});

test('zurdo: las mismas acciones en espejo, sin chocar, y cada mano guarda las suyas', () => {
  assert.equal(OP.zurdo, false, 'de serie, diestro');
  assert.deepEqual(Object.keys(ZURDA), Object.keys(SERIE));
  assert.equal(new Set(Object.values(ZURDA)).size, Object.keys(ZURDA).length);
  /* las que se usan jugando quedan bajo la otra mano: ninguna se repite salvo el espacio, que es del pulgar */
  assert.deepEqual(
    Object.keys(SERIE).filter((k) => Object.values(ZURDA).includes(SERIE[k])),
    ['finta'],
  );
  mano(true);
  assert.deepEqual(['ad', 'iz', 'at', 'de'].map(tecla), ['I', 'J', 'K', 'L']);
  guardaTeclas(asigna('gancho', 'KeyG'));
  assert.equal(tecla('gancho'), 'G');
  mano(false);
  assert.equal(tecla('gancho'), 'E');
  mano(true);
  assert.equal(tecla('gancho'), 'G');
  guardaTeclas();
  assert.equal(tecla('gancho'), 'U');
  mano(false);
});

test('los botones del ratón al revés cambian lo que dicen los textos', () => {
  assert.deepEqual([clic(0), clic(2)], ['Clic', 'Clic derecho']);
  OP.reves = true;
  assert.deepEqual([clic(0), clic(2)], ['Clic derecho', 'Clic']);
  OP.reves = false;
});
