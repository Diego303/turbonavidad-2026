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
  const quieto = pasa(c, 1).map((p) => p.clone());
  c.encaja(1, 0, 1);
  const q = pasa(c, 0.06);
  assert.ok(q[2].x - quieto[2].x > 0.05, 'la cabeza se va con el golpe');
  assert.ok(q[11].distanceTo(quieto[11]) < 1e-6, 'los pies no se mueven');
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

test('la patada es de cuerpo entero, y las reglas no se enteran', () => {
  const c = new Cuerpo({ jug: 1 });
  c.posa(1 / 60, null);
  pesa(c);
  const quieto = pesa(c).map((p) => p.clone());
  c.pata = 0.8;
  c.posa(1 / 60, null);
  const antes = c.j.map((p) => p.clone()),
    q = pesa(c);
  c.j.forEach((p, i) => assert.equal(p.distanceTo(antes[i]), 0, 'las articulaciones de verdad no se tocan'));
  assert.ok(q[14].z > 0.9, 'la bota llega lejos');
  assert.ok(q[1].z < quieto[1].z - 0.1 && q[0].z > quieto[0].z + 0.05, 'tronco atrás y cadera delante');
  assert.ok(q[8].distanceTo(quieto[8]) > 0.3 && q[5].distanceTo(quieto[5]) > 0.2, 'los brazos hacen de contrapeso');
  assert.ok(q[11].distanceTo(quieto[11]) < 0.05, 'el pie de apoyo no patina');
  for (const [a, b] of [
    [12, 13],
    [13, 14],
    [9, 10],
    [10, 11],
  ])
    assert.ok(q[a].distanceTo(q[b]) < 0.45 * c.f.alto * 1.2, 'ninguna pierna se descoyunta');
  const lejos = q[14].z;
  c.pata = 0.5;
  c.posa(1 / 60, null);
  assert.ok(pesa(c)[14].z < lejos - 0.15, 'a la mitad ya recoge: no se queda en una foto');
  c.pata = 0;
  assert.ok(pasa(c, 0.5)[14].distanceTo(quieto[14]) < 0.05, 'y vuelve');
});
