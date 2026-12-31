/** Señales de los personajes: aros y discos en el suelo y gotas sobre la cabeza de cada enemigo. En cada fotograma: `z`, lo que haga falta y `f`. */
import * as T from 'three';
import { Tanda, _a, _k, _m, _q, _x, _y, pinta } from '../../actores/rig.js';
import { brilla } from '../../mundo/materiales.js';
import { cam } from '../../nucleo/render.js';
import { TI, clamp } from '../../nucleo/util.js';

const ARRIBA = new T.Vector3(0, 1, 0),
  _p = new T.Vector3(),
  _o = new T.Vector3(),
  _z = new T.Vector3();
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
  F.tira = b(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  F.disco = b(new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2));
  F.hilo = b(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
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
      tira: t('tira', 340, 3, { side: T.DoubleSide }),
      disco: t('disco', 12, 2),
      hilo: t('hilo', 14, 2),
      gota: t('gota', 260, 12, { depthTest: false }),
    };
  }
  z() {
    for (const k in this.t) this.t[k].z();
  }
  f() {
    for (const k in this.t) this.t[k].f();
  }
  /** `q`: aro o disco, hasta unos 2 m; se inclina con el suelo. `k`: brillo; 2,3 es el color tal cual. */
  suelo(q, x, y, z, r, c, k = 2.3) {
    const w = this.J.w;
    _m.makeScale(r, 1, r).setPosition(x, y + 0.16, z);
    if (r > 0.7 && Math.abs(y - w.h(x, z)) < 0.4) {
      _m.elements[1] = (w.h(x + r, z) - w.h(x - r, z)) / 2;
      _m.elements[9] = (w.h(x, z + r) - w.h(x, z - r)) / 2;
    }
    this.t[q].put(_m, _k.set(c).multiplyScalar(k));
  }
  /** Aro grande, a tramos: sigue el terreno en vez de hundirse donde sube. */
  aro(x, z, r, c, k = 2.3, gr = 0.07 * r) {
    const w = this.J.w,
      n = clamp(Math.ceil(r * 7), 18, 56),
      en = (i, o) => {
        const a = (i / n) * Math.PI * 2,
          X = x + Math.sin(a) * r,
          Z = z + Math.cos(a) * r;
        return o.set(X, w.h(X, Z) + 0.18, Z);
      };
    en(0, _p);
    for (let i = 1; i <= n; i++) {
      /* lo justo de más para que por fuera no queden muescas */
      this.tira(_p, en(i, _o), gr, c, k, ARRIBA, 1.02 + (0.6 * gr) / r);
      _p.copy(_o);
    }
  }
  /** Cinta de `a` a `b` que da la cara hacia `mira`. */
  tira(a, b, gr, c, k = 2.3, mira = ARRIBA, solapa = 1.03) {
    _z.subVectors(b, a).multiplyScalar(solapa);
    _x.crossVectors(mira, _z).normalize();
    _y.crossVectors(_z, _x).normalize();
    _m.makeBasis(_x.multiplyScalar(gr), _y, _z).setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    this.t.tira.put(_m, _k.set(c).multiplyScalar(k));
  }
  /** Hilo recto entre dos puntos. */
  hilo(x, y, z, x1, y1, z1, c, k = 1.9, gr = 0.045) {
    _y.set(x1 - x, y1 - y, z1 - z);
    const l = _y.length() || 0.01;
    _q.setFromUnitVectors(ARRIBA, _y.multiplyScalar(1 / l));
    this.t.hilo.put(_m.compose(_a.set(x, y, z), _q, _x.set(gr, l, gr)), _k.set(c).multiplyScalar(k));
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
