/** La capa de dibujo de los cuerpos: se dobla, respira y vuelve, pero no toca las articulaciones que leen las reglas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cuerpo } from '../src/actores/cuerpo.js';
import { GOLPE, pesa } from '../src/actores/peso.js';
import { TI } from '../src/nucleo/util.js';

const listo = () => {
  const c = new Cuerpo({ tipo: 'tira' });
  c.posa(1 / 60, null);
  pesa(c);
  return c;
};
const pasa = (c, s) => {
  let q;
  for (let i = 0; i < s * 60; i++) ((TI.value += 1 / 60), (q = pesa(c)));
  return q;
};

test('encajar un golpe dobla el cuerpo hacia donde va y luego lo devuelve a su sitio', () => {
  const c = listo(),
    antes = c.j.map((p) => p.clone());
  c.encaja(1, 0, 1);
  const q = pasa(c, 0.06);
  assert.ok(q[2].x - c.j[2].x > 0.05, 'la cabeza se va con el golpe');
  assert.equal(q[11].distanceTo(c.j[11]), 0, 'los pies no se mueven');
  pasa(c, 2);
  assert.ok(Math.hypot(c.peso.x, c.peso.z) < 1e-3, 'vuelve');
  c.j.forEach((p, i) => assert.equal(p.distanceTo(antes[i]), 0, 'las reglas siguen viendo lo mismo'));
});

test('veinte golpes seguidos ni lo descoyuntan ni lo dejan parpadeando', () => {
  const c = listo();
  let blanco = 0,
    n = 0;
  for (let i = 0; i < 60; i++) {
    c.encaja(1, 0, 1.5);
    TI.value += 1 / 60;
    pesa(c);
    assert.ok(Math.hypot(c.peso.x, c.peso.z) <= GOLPE.tope + 1e-9);
    blanco += c.blanco;
    n++;
  }
  assert.ok(blanco < n * 0.5, `en blanco ${blanco} de ${n} fotogramas`);
});
