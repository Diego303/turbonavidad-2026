/** Señales de los personajes: aros y discos en el suelo y gotas sobre la cabeza de cada enemigo. En cada fotograma: `z`, lo que haga falta y `f`. */
import * as T from 'three';
import { Tanda, _a, _k, _m, _x, _y, pinta } from '../../actores/rig.js';
import { brilla } from '../../mundo/materiales.js';
import { cam } from '../../nucleo/render.js';
import { TI } from '../../nucleo/util.js';

/* las formas se guardan de una etapa a otra */
const F = {};
const formas = () => {
  if (F.aro) return F;
  const g = new T.Shape();
  g.moveTo(0, 0.16);
  g.bezierCurveTo(0.02, 0.09, 0.095, 0.03, 0.095, -0.03);
  g.bezierCurveTo(0.095, -0.085, 0.05, -0.12, 0, -0.12);
  g.bezierCurveTo(-0.05, -0.12, -0.095, -0.085, -0.095, -0.03);
  g.bezierCurveTo(-0.095, 0.03, -0.02, 0.09, 0, 0.16);
  const b = (q) => pinta(q, () => '#fff');
  F.aro = b(new T.RingGeometry(0.93, 1, 44).rotateX(-Math.PI / 2));
  F.fino = b(new T.RingGeometry(0.965, 1, 64).rotateX(-Math.PI / 2));
  F.disco = b(new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2));
  F.gota = b(new T.ShapeGeometry(g, 5));
  return F;
};
class Pinceles {
  constructor(J) {
    const g = formas(),
      t = (k, n, orden, e) => {
        const q = new Tanda(J.w, g[k], brilla('#fff', { vertexColors: true, ...e }), n, false);
        q.m.renderOrder = orden;
        return q;
      };
    this.J = J;
    this.t = {
      aro: t('aro', 24, 3),
      fino: t('fino', 12, 3),
      disco: t('disco', 12, 2),
      gota: t('gota', 260, 12, { depthTest: false }),
    };
  }
  z() {
    for (const k in this.t) this.t[k].z();
  }
  f() {
    for (const k in this.t) this.t[k].f();
  }
  /** `q`: aro, fino o disco. `k`: brillo; 2,3 es el color tal cual. */
  suelo(q, x, y, z, r, c, k = 2.3) {
    this.t[q].put(_m.makeScale(r, 1, r).setPosition(x, y + 0.16, z), _k.set(c).multiplyScalar(k));
  }
  /** `n` gotas en fila sobre un enemigo. `late`: parpadean. */
  gotas(m, n, c, late) {
    const e = m.c.esc,
      p = m.ojo(_a),
      s = late ? 1.12 + 0.2 * Math.sin(TI.value * 16) : 1;
    /* por encima de la barra de vida, si se ve */
    p.y += 0.62 * e + (m.barra > 0 || m.el ? 0.42 : 0.12);
    _x.set(1, 0, 0).applyQuaternion(cam.quaternion);
    p.addScaledVector(_x, -0.125 * (n - 1));
    for (let i = 0; i < n; i++) {
      this.t.gota.put(_m.compose(p, cam.quaternion, _y.setScalar(1.42 * s)), '#14101f');
      this.t.gota.put(
        _m.compose(p, cam.quaternion, _y.setScalar(s)),
        _k.set(late && Math.sin(TI.value * 16) > 0 ? '#ffffff' : c).multiplyScalar(2.3),
      );
      p.addScaledVector(_x, 0.25);
    }
  }
}

export { Pinceles };
