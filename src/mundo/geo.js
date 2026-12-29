/** Geometría procedural: piezas básicas, rocas, pinos y el lote que las junta en una sola malla. */
import * as T from 'three';
import { TAU, lerp, rng, ruido, v3 } from '../nucleo/util.js';

class Lote {
  /* junta piezas en una sola malla */
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = new T.Color();
  }
  add(g, m, col, sy) {
    if (g.index) g = g.toNonIndexed();
    const P = g.attributes.position,
      N = g.attributes.normal,
      C = g.attributes.color,
      a = v3(),
      nm = new T.Matrix3().getNormalMatrix(m);
    this.k.set(col || '#fff');
    for (let i = 0; i < P.count; i++) {
      a.fromBufferAttribute(P, i).applyMatrix4(m);
      this.p.push(a.x, a.y, a.z);
      a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      this.n.push(a.x, a.y, a.z);
      if (C) this.c.push(C.getX(i) * this.k.r, C.getY(i) * this.k.g, C.getZ(i) * this.k.b);
      else this.c.push(this.k.r, this.k.g, this.k.b);
    }
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    return g;
  }
  /** La misma geometría repartida en baldosas de `l` metros según dónde cae cada triángulo. */
  trozos(l) {
    const { p, n, c } = this,
      m = new Map();
    for (let i = 0; i < p.length; i += 9) {
      const k = Math.floor((p[i] + p[i + 3] + p[i + 6]) / (3 * l)) * 1000 + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / (3 * l));
      let t = m.get(k);
      if (!t) m.set(k, (t = new Lote()));
      for (let j = i; j < i + 9; j++) {
        t.p.push(p[j]);
        t.n.push(n[j]);
        t.c.push(c[j]);
      }
    }
    return [...m.values()].map((t) => t.geo());
  }
}
const M4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, sy = s, sz = s) =>
  new T.Matrix4().compose(v3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), v3(s, sy, sz));
const CAJA = (w, h, d, b = 0.03) => {
  /* caja con cantos biselados para que cojan luz */ const g = new T.BoxGeometry(w, h, d, 1, 1, 1);
  if (Math.min(w, h, d) < b * 3) return g;
  const s = new T.Shape(),
    x = w / 2 - b,
    y = h / 2 - b;
  s.moveTo(-x, -y);
  s.lineTo(x, -y);
  s.lineTo(x, y);
  s.lineTo(-x, y);
  s.closePath();
  const e = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, steps: 1 });
  e.translate(0, 0, -(d - b * 2) / 2);
  return e;
};
const CIL = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n, 1),
  ESF = (r, a = 12, b = 8) => new T.SphereGeometry(r, a, b),
  CAPS = (r, l, n = 8) => new T.CapsuleGeometry(r, l, 3, n);
function ROCA(s, sem) {
  const g = new T.IcosahedronGeometry(1, 2),
    n = ruido(sem),
    P = g.attributes.position,
    a = v3();
  for (let i = 0; i < P.count; i++) {
    a.fromBufferAttribute(P, i);
    const k = 1 + n.fbm(a.x * 1.7 + 9, a.y * 1.7 + a.z * 2.1, 3) * 0.62;
    a.multiplyScalar(k * s);
    a.y *= 0.74;
    P.setXYZ(i, a.x, a.y, a.z);
  }
  g.computeVertexNormals();
  return g;
}
/* pino: faldas dentadas con nieve encima y oscuras por debajo */
function PINO(sem, alto, ancho, pisos, tronco) {
  const r = rng(sem),
    p = [],
    c = [],
    tri = (a, b, d, k1, k2, k3) => {
      p.push(...a, ...b, ...d);
      c.push(...k1, ...k2, ...k3);
    };
  const N = 27;
  const ver = [0.018, 0.052, 0.043],
    vos = [0.007, 0.022, 0.021],
    nie = [0.78, 0.86, 0.98];
  for (let i = 0; i < pisos; i++) {
    const f = i / (pisos - 1),
      y = tronco + (alto - tronco) * Math.pow(f, 0.92) * 0.93,
      R0 = ancho * Math.pow(1 - f, 0.82) * (0.92 + r() * 0.16) + 0.12,
      h = (alto / pisos) * 1.5,
      gi = r() * TAU;
    const pu = [];
    for (let j = 0; j < N; j++) {
      const a = gi + (j / N) * TAU,
        k = j % 2 ? 0.74 : 1 + (r() - 0.5) * 0.26,
        rr = R0 * k;
      pu.push([Math.cos(a) * rr, y - (j % 2 ? 0 : R0 * 0.26) - r() * 0.1 * R0, Math.sin(a) * rr]);
    }
    const top = [(r() - 0.5) * 0.05, y + h, (r() - 0.5) * 0.05],
      mid = pu.map((q) => [q[0] * 0.55, lerp(y + h, q[1], 0.5) + R0 * 0.05, q[2] * 0.55]);
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N,
        n1 = r() < 0.66 ? nie : ver,
        n2 = n1 === nie && r() < 0.7 ? nie : ver;
      tri(top, mid[k], mid[j], ver, n2, n1);
      tri(mid[j], mid[k], pu[j], n1, n2, j % 2 ? ver : n1);
      tri(mid[k], pu[k], pu[j], n2, k % 2 ? ver : n2, j % 2 ? ver : n1);
      tri(pu[j], pu[k], [0, y + R0 * 0.12, 0], vos, vos, vos);
    }
  }
  const t = CIL(0.05 * alto * 0.2 + 0.05, 0.09 * alto * 0.22 + 0.1, tronco + alto * 0.4, 8).toNonIndexed(),
    q = t.attributes.position;
  for (let i = 0; i < q.count; i++) {
    p.push(q.getX(i), q.getY(i) + (tronco + alto * 0.4) / 2 - 0.3, q.getZ(i));
    c.push(0.07, 0.045, 0.035);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

export { CAJA, CAPS, CIL, ESF, Lote, M4, PINO, ROCA };
