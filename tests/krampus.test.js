/** El jefe: cada fase tiene su manera de hacerle daño y siempre hay con qué. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { Partida } from '../src/juego/partida.js';
import { nivel } from '../src/juego/niveles.js';

const DT = 1 / 120;
const F = new Vector3(0, 0, -1);
const anda = (j, s, f) => {
  j.vivo = true;
  for (let i = 0; i < s / DT && !j.fin; i++) {
    j.inv = 9;
    if (f?.()) return true;
    j.paso(DT);
  }
};
/** Cara a cara, a 7 m y sin nada en medio. */
const cara = () => {
  const j = monta(15, 41),
    k = j.jefe;
  for (const m of j.malos)
    if (m !== k) {
      m.hp = 1;
      m.cae(F.clone(), 5, 2, 'boom');
    }
  j.w.cols.forEach((c) => (c.no = true));
  j.jug.b.p.set(0, j.w.h(0, 20), 20);
  k.b.p.set(0, j.w.h(0, 13), 13);
  return { j, k };
};

test('fase 1: solo le duele su propio carbón, devuelto de una patada', () => {
  const { j, k } = cara();
  k.cae(F.clone(), 9, 3, 'baston');
  k.cae(F.clone(), 9, 3, 'boom');
  assert.equal(k.vida, 3);
  let dev = 0;
  anda(j, 40, () => {
    j.jug.b.p.set(0, j.w.h(0, 20), 20);
    for (const b of j.balas)
      if (b.carbon && b.d === k && b.p.distanceTo(j.jug.b.p) < 2.4) {
        j.pataH = new Set();
        j.pataHaz(new Vector3().subVectors(k.b.p, j.jug.b.p).setY(0).normalize());
        dev++;
      }
    return k.fase === 2;
  });
  assert.equal(k.fase, 2, `devueltos ${dev}, vida ${k.vida}`);
});

test('fase 2: el bastón no le hace nada, los petardos sí, y nunca faltan', () => {
  const { j, k } = cara();
  k.cambia(2);
  j.sueltos.forEach((s) => (s.no = true));
  anda(j, 9);
  const l = j.sueltos.filter((s) => s.tipo === 'petardo' && !s.no);
  assert.ok(l.length >= 2, `quedan ${l.length}`);
  /* en la espera puede haber pisado alguno que encendieran sus brasas */
  k.vida = 3;
  k.inm = 0;
  k.cae(F.clone(), 9, 3, 'baston');
  assert.equal(k.vida, 3);
  k.inm = 0;
  j.explota({ p: k.b.p.clone() });
  anda(j, 0.2);
  assert.equal(k.vida, 2);
});

test('fase 3: sin tiempo lento hasta esquivar por los pelos, y solo cae mientras dura', () => {
  const { j, k } = cara();
  k.cambia(3);
  anda(j, 3);
  assert.equal(j.jug.lt, 0, 'no se recarga solo');
  k.inm = 0;
  k.cae(F.clone(), 9, 3, 'patada');
  assert.equal(k.vida, 3);
  /* sus ataques dan ocasión de esquivar */
  anda(j, 20, () => {
    j.jug.dash = 0.1;
    j.jug.esq = false;
    return j.jug.lt > 0.9;
  });
  assert.ok(j.jug.lt > 0.9, 'ningún ataque suyo se puede esquivar');
  j.jug.dash = 0;
  j.jug.alterna();
  assert.ok(j.jug.lento);
  for (let i = 0; i < 3; i++) {
    k.inm = 0;
    k.cae(F.clone(), 9, 3, 'patada');
  }
  assert.ok(k.ko);
  assert.equal(j.fin, 'bien');
  assert.ok(j.noel && j.def.vozFin.length);
});

test('cada fase se empieza entero, y al repetir se sigue por la fase a la que se llegó', () => {
  const { j, k } = cara();
  j.hpM = 3;
  j.hp = 1;
  k.cambia(2);
  assert.equal(j.hp, 3);
  assert.equal(j.run.fase, 2);
  const o = new Partida(nivel(15, 41), j.run);
  o.monta();
  anda(o, 1.2);
  assert.equal(o.jefe.fase, 2);
  assert.equal(o.barra.v, 6);
});

test('si se queda encajado o pierde de vista a Cardo, salta a su lado', () => {
  const j = monta(15, 41),
    k = j.jefe;
  j.malos.forEach((m) => m !== k && (m.ko = true));
  k.b.p.set(-30, j.w.h(-30, -30), -30);
  j.jug.b.p.set(0, j.w.h(0, 20), 20);
  k.piensa = ((f) => (dt) => (f(dt), k.arco || k.b.v.set(0, 0, 0)))(k.piensa.bind(k));
  let salto = false;
  anda(j, 8, () => {
    salto ||= !!k.arco;
    return salto && !k.arco;
  });
  assert.ok(salto, 'no salta');
  const d = k.b.p.distanceTo(j.jug.b.p);
  assert.ok(d > 3 && d < 9, `cae a ${d}`);
  assert.ok(j.w.libre(k.b.p.x, k.b.p.z, 0.8));
});
