/** Señales de Riesgo de Nieve en la escena: barras de vida. Solo dibuja; lo que pasa y cuándo lo decide `Riesgo`. */
import * as T from 'three';
import { Tanda, _a, _k, _m, _x, _y, pinta } from '../actores/rig.js';
import { brilla } from './materiales.js';
import { cam } from '../nucleo/render.js';
import { clamp } from '../nucleo/util.js';

let _cuadro;
class Senales {
  constructor(rie) {
    this.rie = rie;
    const w = rie.J.w,
      barra = (orden) => {
        const t = new Tanda(
          w,
          (_cuadro ??= pinta(new T.PlaneGeometry(1, 1), () => '#fff')),
          brilla('#fff', { vertexColors: true, depthTest: false }),
          44,
          false,
        );
        t.m.renderOrder = orden;
        return t;
      };
    this.marco = barra(10);
    this.lleno = barra(11);
  }
  dibuja() {
    const Q = cam.quaternion;
    this.marco.z();
    this.lleno.z();
    for (const m of this.rie.J.malos) {
      if (m.ko || m.jefe || !(m.barra > 0)) continue;
      const k = clamp(m.vida / m.vidaM, 0, 1),
        W = 1.1,
        p = _a.set(m.c.p.x, m.c.p.y + 2.25 * m.c.esc, m.c.p.z);
      this.marco.put(_m.compose(p, Q, _x.set(W + 0.12, 0.24, 1)), '#14101f');
      p.addScaledVector(_y.set(1, 0, 0).applyQuaternion(Q), (-W * (1 - k)) / 2);
      this.lleno.put(_m.compose(p, Q, _x.set(Math.max(0.01, W * k), 0.13, 1)), _k.set('#e2323a').multiplyScalar(2.3));
    }
    this.marco.f();
    this.lleno.f();
  }
}

export { Senales };
