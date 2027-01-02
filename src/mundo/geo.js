/** Geometría procedural: piezas básicas, rocas, pinos y el lote que las junta en una sola malla. */
import * as T from 'three';
import { TAU, lerp, rng, ruido, v3 } from '../nucleo/util.js';

/**
 * Junta piezas en una sola malla. Escribe en tablas que crecen solas: es lo que más pesa al cargar un nivel. Cada pieza conserva sus vértices
 * compartidos: la gráfica calcula la mitad, al dibujar y en la sombra.
 */
class Lote {
  constructor(cabe = 900) {
    this.p = new Float32Array(cabe);
    this.n = new Float32Array(cabe);
    this.c = new Float32Array(cabe);
    this.ix = new Uint32Array(cabe);
    this.k = new T.Color();
    this.vacia();
  }
  vacia() {
    this.i = 0; // números escritos en cada tabla
    this.t = 0; // y en la de índices
    this.pz = []; // dónde empieza cada pieza: [números, índices, x, z]
    return this;
  }
  /** Sitio para `n` números más y `t` índices. */
  hueco(n, t) {
    if (this.i + n > this.p.length) {
      const N = Math.max(this.i + n, this.p.length * 2);
      for (const q of ['p', 'n', 'c']) {
        const a = new Float32Array(N);
        a.set(this[q].subarray(0, this.i));
        this[q] = a;
      }
    }
    if (this.t + t > this.ix.length) {
      const a = new Uint32Array(Math.max(this.t + t, this.ix.length * 2));
      a.set(this.ix.subarray(0, this.t));
      this.ix = a;
    }
  }
  add(g, m, col) {
    g = comparte(g);
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      C = g.attributes.color?.array,
      I = g.index.array,
      l = P.length,
      e = m.elements,
      q = _n.getNormalMatrix(m).elements,
      k = this.k.set(col || '#fff');
    this.hueco(l, I.length);
    const { p, n, c, ix } = this;
    let i = this.i;
    this.pz.push(i, this.t, e[12], e[14]);
    for (let j = 0, v = i / 3, t = this.t; j < I.length; j++) ix[t++] = I[j] + v;
    this.t += I.length;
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
  /** `suyo`: la malla se queda con las tablas, que ya tienen la medida justa. */
  geo(suyo) {
    const g = new T.BufferGeometry(),
      da = (a) => new T.BufferAttribute(suyo ? a : a.slice(0, this.i), 3);
    g.setAttribute('position', da(this.p));
    g.setAttribute('normal', da(this.n));
    g.setAttribute('color', da(this.c));
    g.setIndex(new T.BufferAttribute(this.i < 196608 ? Uint16Array.from(this.ix.subarray(0, this.t)) : this.ix.slice(0, this.t), 1));
    return g;
  }
  /** La misma geometría repartida en baldosas de `l` metros, según dónde está cada pieza. Una muy larga no se parte. */
  trozos(l) {
    const { pz } = this,
      m = new Map(),
      N = pz.length;
    for (let k = 0; k < N; k += 4) {
      const i = pz[k],
        t = pz[k + 1],
        ni = (k + 4 < N ? pz[k + 4] : this.i) - i,
        nt = (k + 4 < N ? pz[k + 5] : this.t) - t;
      /* lo que viene ya en su sitio, con la matriz sin mover, se coloca por su primer punto */
      const suelta = !pz[k + 2] && !pz[k + 3],
        x = suelta ? this.p[i] : pz[k + 2],
        z = suelta ? this.p[i + 2] : pz[k + 3],
        b = Math.floor(x / l) * 1000 + Math.floor(z / l);
      let o = m.get(b);
      if (!o) m.set(b, (o = { i: 0, t: 0, l: [] }));
      o.i += ni;
      o.t += nt;
      o.l.push(i, ni, t, nt);
    }
    return [...m].map(([b, o]) => {
      const L = new Lote(0);
      L.p = new Float32Array(o.i);
      L.n = new Float32Array(o.i);
      L.c = new Float32Array(o.i);
      L.ix = new Uint32Array(o.t);
      for (let k = 0; k < o.l.length; k += 4) {
        const [i, ni, t, nt] = o.l.slice(k, k + 4),
          d = (L.i - i) / 3;
        for (const q of ['p', 'n', 'c']) L[q].set(this[q].subarray(i, i + ni), L.i);
        for (let j = 0; j < nt; j++) L.ix[L.t + j] = this.ix[t + j] + d;
        L.i += ni;
        L.t += nt;
      }
      const g = L.geo(true);
      g.userData.b = b; // en qué baldosa está
      return g;
    });
  }
}
/** La pieza con los vértices iguales en uno. Se hace una vez por pieza. */
const COMUN = new WeakMap();
function comparte(g) {
  if (g.index) return g;
  let q = COMUN.get(g);
  if (!q) COMUN.set(g, (q = suelda(g)));
  return q;
}
/**
 * Une los vértices iguales: la gráfica calcula cada uno una vez en vez de seis. Con una tabla de números y no de textos,
 * que son sesenta mil vértices al abrir el juego.
 */
function suelda(g) {
  if (g.index) g = g.toNonIndexed();
  const K = ['position', 'normal', 'color'].filter((k) => g.attributes[k]),
    A = K.map((k) => g.attributes[k].array),
    Q = A.length,
    R = Q * 3,
    n = A[0].length / 3,
    N = 2 ** Math.ceil(Math.log2(n * 2)),
    tabla = new Int32Array(N).fill(-1),
    red = new Int32Array(n * R), // cada vértice, redondeado
    o = A.map(() => new Float32Array(n * 3)),
    ix = new Uint32Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 17;
    const r = m * R;
    for (let q = 0; q < Q; q++)
      for (let d = 0; d < 3; d++) h = Math.imul(h ^ (red[r + q * 3 + d] = Math.round(A[q][i * 3 + d] * (q ? 60 : 5000))), 16777619);
    h = (h ^ (h >>> 15)) & (N - 1);
    for (; ; h = (h + 1) & (N - 1)) {
      const v = tabla[h];
      if (v < 0) {
        tabla[h] = ix[i] = m;
        for (let q = 0; q < Q; q++) for (let d = 0; d < 3; d++) o[q][m * 3 + d] = A[q][i * 3 + d];
        m++;
        break;
      }
      let k = 0;
      while (k < R && red[v * R + k] === red[r + k]) k++;
      if (k === R) {
        ix[i] = v;
        break;
      }
    }
  }
  const s = new T.BufferGeometry();
  K.forEach((k, q) => s.setAttribute(k, new T.BufferAttribute(o[q].slice(0, m * 3), 3)));
  s.setIndex(new T.BufferAttribute(m > 65535 ? ix : Uint16Array.from(ix), 1));
  return s;
}
const _n = new T.Matrix3();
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
/** Roca de pocos planos, grandes y de tamaños distintos: lo que queda de una bola al cortarla por aquí y por allá. */
function ROCA(s, sem) {
  const r = rng(sem + 7),
    /* hacia dónde mira cada plano y a qué distancia del centro: uno arriba, tres coronas y la base */
    L = [[v3(r() * 0.3 - 0.15, 1, r() * 0.3 - 0.15).normalize(), 0.8 + r() * 0.16]];
  for (const [n, y] of [
    [4, 0.85],
    [6, 0.12],
    [4, -0.6],
  ]) {
    const g = r() * TAU;
    for (let i = 0; i < n; i++) {
      const a = g + ((i + (r() - 0.5) * 0.7) / n) * TAU;
      L.push([v3(Math.sin(a), y + (r() - 0.5) * 0.3, Math.cos(a)).normalize(), 0.78 + r() * 0.3]);
    }
  }
  L.push([v3(0, -1, 0), 0.7]);
  const P = [],
    u = v3(),
    w = v3();
  for (const [n, d] of L) {
    /* un cuadrado enorme en el plano, recortado por todos los demás */
    u.set(n.y, n.z, n.x).cross(n).normalize();
    w.crossVectors(n, u);
    let q = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ].map(([a, b]) =>
      n
        .clone()
        .multiplyScalar(d)
        .addScaledVector(u, a * 4)
        .addScaledVector(w, b * 4),
    );
    for (const [m, e] of L) {
      if (m === n) continue;
      const s = [];
      q.forEach((p, i) => {
        const o = q[(i + 1) % q.length],
          a = p.dot(m) - e,
          b = o.dot(m) - e;
        if (a <= 0) s.push(p);
        if (a * b < 0) s.push(p.clone().lerp(o, a / (a - b)));
      });
      q = s;
    }
    for (let i = 1; i < q.length - 1; i++) for (const p of [q[0], q[i], q[i + 1]]) P.push(p.x * s, p.y * s * 0.78, p.z * s);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
/**
 * Pino: faldas de puntas caídas y, encima de cada una, la nieve como una capa aparte con su borde a mordiscos. Las normales no son las de cada
 * triángulo: miran hacia fuera del tronco, y así la sombra lo parte en dos de una vez en lugar de salpicarlo.
 */
function PINO(sem, alto, ancho, pisos, tronco) {
  const r = rng(sem),
    p = [],
    n = [],
    c = [],
    ix = [],
    N = 18,
    pon = (a, rr, y, sube, k) => {
      const s = Math.cos(a),
        t = Math.sin(a),
        l = Math.sqrt(1 - sube * sube);
      p.push(s * rr, y, t * rr);
      n.push(s * l, sube, t * l);
      c.push(...k);
      return p.length / 3 - 1;
    },
    hondo = [0.012, 0.036, 0.034],
    verde = [0.022, 0.07, 0.054],
    punta = [0.045, 0.125, 0.082],
    nieve = [0.8, 0.87, 0.98];
  pisos = Math.round(pisos * 0.74);
  for (let i = 0; i < pisos; i++) {
    const f = i / (pisos - 1),
      y = tronco + (alto - tronco) * Math.pow(f, 0.92) * 0.92,
      R = ancho * Math.pow(1 - f, 0.8) * (0.94 + r() * 0.14) + 0.13,
      h = (alto / pisos) * 1.45,
      g = r() * TAU,
      u = r() * TAU,
      M = [],
      P = [],
      B = [];
    const pico = pon(0, 0, y + h, 0.9, verde),
      cima = pon(0, 0, y + h + 0.05, 0.98, nieve);
    for (let j = 0; j < N; j++) {
      const a = g + (j / N) * TAU,
        sale = j % 2 ? 0.76 : 1 + (r() - 0.5) * 0.24,
        cae = (j % 2 ? 0.02 : 0.27) * R + r() * 0.08 * R;
      M.push(pon(a, R * 0.5 * (0.9 + sale * 0.1), lerp(y + h, y - cae, 0.5) + R * 0.05, 0.55, hondo));
      P.push(pon(a, R * sale, y - cae, 0.22, j % 2 ? verde : punta));
      /* hasta dónde baja la nieve: casi hasta las puntas por un lado y poco por el otro */
      const q = 0.77 + 0.14 * Math.sin(a + u) + (j % 2 ? -0.07 : 0.08) + r() * 0.08;
      B.push(pon(a, R * sale * q, lerp(y + h, y - cae, q) + R * 0.1 + 0.04, 0.8, nieve));
    }
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N,
        pela = Math.sin(g + (j / N) * TAU + u) < -0.55 && r() < 0.8;
      ix.push(...(pela ? [pico, M[k], M[j]] : [cima, B[k], B[j]]), M[j], M[k], P[j], M[k], P[k], P[j]);
    }
  }
  const g = new T.BufferGeometry(),
    t = CIL(0.05 * alto * 0.2 + 0.05, 0.09 * alto * 0.22 + 0.1, tronco + alto * 0.4, 8),
    q = t.attributes.position,
    b = p.length / 3;
  for (let i = 0; i < q.count; i++) {
    p.push(q.getX(i), q.getY(i) + (tronco + alto * 0.4) / 2 - 0.3, q.getZ(i));
    n.push(t.attributes.normal.getX(i), t.attributes.normal.getY(i), t.attributes.normal.getZ(i));
    c.push(0.07, 0.045, 0.035);
  }
  for (const i of t.index.array) ix.push(i + b);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  return g;
}

export { CAJA, CAPS, CIL, ESF, Lote, M4, MOLDES, PINO, ROCA, suelda };
