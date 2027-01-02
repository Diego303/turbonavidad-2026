/** Que nadie se atraviese a sí mismo al dibujarse: manos y codos fuera del tronco, sin tocar las reglas y sin saltos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { Cuerpo } from '../src/actores/cuerpo.js';
import { radio } from '../src/actores/roce.js';
import { cam } from '../src/nucleo/render.js';
import { TAU, TI } from '../src/nucleo/util.js';

const H = 1 / 60,
  j = monta(1, 41),
  t = j.tropa,
  ARMA = { tira: 'lanza', pala: 'pala', mortero: 'tubo', bruto: 'maza' },
  TIPOS = ['cardo', 'tira', 'pala', 'mortero', 'bruto', 'noel', 'escudo', 'falso'];
for (const k of TIPOS) t.trae(k);
const nuevo = (tipo) => {
  const c = new Cuerpo({ tipo, arma: ARMA[tipo], jug: tipo === 'cardo' });
  c.p.copy(j.jug.b.p);
  cam.position.set(c.p.x + 8, c.p.y + 9, c.p.z + 8);
  cam.lookAt(c.p);
  return c;
};
/** Anda, corre o se queda quieto, y se dibuja si `pinta`. */
const sigue = (c, v, pinta = true) => {
  TI.value += H;
  c.vel.set(Math.sin(c.yaw) * v, 0, Math.cos(c.yaw) * v);
  c.posa(H, null);
  if (!pinta) return;
  t.z();
  t.dibuja(c);
};
/** Metros que se ha metido `p` en el tronco, contando solo lo que abulta. */
const hundido = (c, p) => {
  const Q = c.jd,
    y = new Vector3().subVectors(Q[1], Q[0]).normalize(),
    x = new Vector3().subVectors(Q[6], Q[3]);
  x.addScaledVector(y, -x.dot(y)).normalize();
  const z = new Vector3().crossVectors(x, y),
    d = new Vector3().subVectors(p, Q[0]),
    a = d.dot(x),
    b = d.dot(z);
  return radio(c.per, Math.atan2(a, b) / TAU, d.dot(y) / c.esc) - Math.hypot(a, b) / c.esc;
};

test('quieto, andando y corriendo, las manos no se meten en el cuerpo', () => {
  for (const k of TIPOS)
    for (const v of [0, 1.9, 6.2]) {
      const c = nuevo(k);
      let m = 0;
      for (let i = 0; i < 90; i++) {
        sigue(c, v);
        if (i > 30) m = Math.max(m, hundido(c, c.jd[5]), hundido(c, c.jd[8]));
      }
      assert.ok(m < 0.06, `${k} a ${v} m/s: una mano ${(m * 100).toFixed(1)} cm adentro`);
    }
});

test('apartarse es solo dibujo: las reglas leen la misma postura', () => {
  for (const k of TIPOS) {
    const c = nuevo(k);
    for (let i = 0; i < 40; i++) {
      sigue(c, 4, false);
      const a = c.j.map((p) => p.clone());
      t.z();
      t.dibuja(c);
      a.forEach((p, n) => assert.ok(p.equals(c.j[n]), `${k}: articulación ${n}`));
    }
  }
});

test('se aparta sin saltos, y quien está quieto no tiembla', () => {
  for (const k of TIPOS)
    for (const [v, tope] of [
      [0, 0.02],
      [1.9, 0.09],
      [6.2, 0.16],
    ]) {
      const c = nuevo(k),
        an = [new Vector3(), new Vector3(), new Vector3(), new Vector3()],
        I = [4, 5, 7, 8];
      for (let i = 0; i < 120; i++) {
        sigue(c, v);
        if (i > 40)
          I.forEach((q, n) => {
            const d = c.jd[q].distanceTo(an[n]) / c.esc;
            assert.ok(d < tope, `${k} a ${v} m/s: ${q} salta ${(d * 100).toFixed(1)} cm en un fotograma`);
          });
        I.forEach((q, n) => an[n].copy(c.jd[q]));
      }
    }
});
