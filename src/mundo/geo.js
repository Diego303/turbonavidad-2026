/** Geometría procedural: piezas básicas, rocas, pinos y el lote que las junta en una sola malla. */
import * as T from 'three';
import { TAU, lerp, rng, ruido, v3 } from '../nucleo/util.js';

/** Junta piezas en una sola malla. Escribe en tablas que crecen solas: es lo que más pesa al cargar un nivel. */
class Lote {
  constructor(cabe = 900) {
    this.i = 0; // números escritos en cada tabla
    this.p = new Float32Array(cabe);
    this.n = new Float32Array(cabe);
    this.c = new Float32Array(cabe);
    this.k = new T.Color();
  }
  hueco(n) {
    if (this.i + n <= this.p.length) return;
    const N = Math.max(this.i + n, this.p.length * 2);
    for (const q of ['p', 'n', 'c']) {
      const a = new Float32Array(N);
      a.set(this[q].subarray(0, this.i));
      this[q] = a;
    }
  }
  add(g, m, col) {
    if (g.index) g = SUELTA.get(g) || (SUELTA.set(g, g.toNonIndexed()), SUELTA.get(g));
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      C = g.attributes.color?.array,
      l = P.length,
      e = m.elements,
      q = _n.getNormalMatrix(m).elements,
      k = this.k.set(col || '#fff');
    this.hueco(l);
    const { p, n, c } = this;
    let i = this.i;
    for (let j = 0; j < l; j += 3, i += 3) {
      let x = P[j],
        y = P[j + 1],
        z = P[j + 2];
      p[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
      p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      x = N[j];
      y = N[j + 1];
      z = N[j + 2];
      const a = q[0] * x + q[3] * y + q[6] * z,
        b = q[1] * x + q[4] * y + q[7] * z,
        d = q[2] * x + q[5] * y + q[8] * z,
        h = 1 / (Math.sqrt(a * a + b * b + d * d) || 1);
      n[i] = a * h;
      n[i + 1] = b * h;
      n[i + 2] = d * h;
      c[i] = C ? C[j] * k.r : k.r;
      c[i + 1] = C ? C[j + 1] * k.g : k.g;
      c[i + 2] = C ? C[j + 2] * k.b : k.b;
    }
    this.i = i;
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(this.p.slice(0, this.i), 3));
    g.setAttribute('normal', new T.BufferAttribute(this.n.slice(0, this.i), 3));
    g.setAttribute('color', new T.BufferAttribute(this.c.slice(0, this.i), 3));
    return g;
  }
  /** La misma geometría repartida en baldosas de `l` metros según dónde cae cada triángulo. */
  trozos(l) {
    const { p, n, c } = this,
      m = new Map();
    for (let i = 0; i < this.i; i += 9) {
      const k = Math.floor((p[i] + p[i + 3] + p[i + 6]) / (3 * l)) * 1000 + Math.floor((p[i + 2] + p[i + 5] + p[i + 8]) / (3 * l));
      let t = m.get(k);
      if (!t) m.set(k, (t = new Lote()));
      t.hueco(9);
      for (let j = i; j < i + 9; j++, t.i++) {
        t.p[t.i] = p[j];
        t.n[t.i] = n[j];
        t.c[t.i] = c[j];
      }
    }
    return [...m.values()].map((t) => t.geo());
  }
}
const _n = new T.Matrix3();
/** Las piezas con índice, ya desplegadas. */
const SUELTA = new WeakMap();
/** Una pieza de cada medida, compartida por todo el que la pida: no se modifica nunca, se hace `.clone()`. */
const MOLDES = new Map();
const molde =
  (t, f) =>
  (...a) => {
    const k = t + a.join();
    let g = MOLDES.get(k);
    if (!g) {
      if (MOLDES.size > 3000) MOLDES.clear(); // las de medida al azar no se acumulan partida tras partida
      MOLDES.set(k, (g = f(...a)));
      g.userData.molde = true;
    }
    return g;
  };
const M4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, sy = s, sz = s) =>
  new T.Matrix4().compose(v3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), v3(s, sy, sz));
/** Caja con cantos biselados para que cojan luz. */
const CAJA = molde('caja', (w, h, d, b = 0.03) => {
  const g = new T.BoxGeometry(w, h, d, 1, 1, 1);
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
});
const CIL = molde('cil', (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n, 1)),
  ESF = molde('esf', (r, a = 12, b = 8) => new T.SphereGeometry(r, a, b)),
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

export { CAJA, CAPS, CIL, ESF, Lote, M4, MOLDES, PINO, ROCA };
