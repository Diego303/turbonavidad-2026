/**
 * Modelado de personajes: cuerpos por secciones, tubos, correas y pelo. Todo sale ya coloreado y se junta en una sola malla.
 * Ángulo 0 es el frente (+z) y +x, la derecha del personaje.
 */
import * as T from 'three';
import { CAJA, ESF, Lote, M4 } from '../mundo/geo.js';
import { TAU, v3 } from '../nucleo/util.js';

/** Da color a cada vértice según su posición. Sin esto la geometría sale negra. */
const pinta = (g, f) => {
  g = g.index ? g.toNonIndexed() : g.userData.molde ? g.clone() : g;
  const P = g.attributes.position,
    c = [],
    k = new T.Color();
  for (let i = 0; i < P.count; i++) {
    k.set(f(P.getX(i), P.getY(i), P.getZ(i)));
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
/**
 * Une los vértices iguales: la gráfica calcula cada uno una vez en vez de seis. Con una tabla de números y no de textos,
 * que son sesenta mil vértices al abrir el juego.
 */
function suelda(g) {
  const A = [g.attributes.position.array, g.attributes.normal.array, g.attributes.color.array],
    n = A[0].length / 3,
    N = 2 ** Math.ceil(Math.log2(n * 2)),
    tabla = new Int32Array(N).fill(-1),
    red = new Int32Array(n * 9), // cada vértice, redondeado
    o = A.map(() => new Float32Array(n * 3)),
    ix = new Uint16Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    let h = 17;
    const r = m * 9;
    for (let q = 0; q < 3; q++)
      for (let d = 0; d < 3; d++) h = Math.imul(h ^ (red[r + q * 3 + d] = Math.round(A[q][i * 3 + d] * (q ? 60 : 5000))), 16777619);
    h = (h ^ (h >>> 15)) & (N - 1);
    for (; ; h = (h + 1) & (N - 1)) {
      const v = tabla[h];
      if (v < 0) {
        tabla[h] = ix[i] = m;
        for (let q = 0; q < 3; q++) for (let d = 0; d < 3; d++) o[q][m * 3 + d] = A[q][i * 3 + d];
        m++;
        break;
      }
      let k = 0;
      while (k < 9 && red[v * 9 + k] === red[r + k]) k++;
      if (k === 9) {
        ix[i] = v;
        break;
      }
    }
  }
  if (m > 65535) return g;
  const s = new T.BufferGeometry();
  ['position', 'normal', 'color'].forEach((k, q) => s.setAttribute(k, new T.BufferAttribute(o[q].slice(0, m * 3), 3)));
  s.setIndex(new T.BufferAttribute(ix, 1));
  return s;
}
/** Una malla con todas las piezas: [geometría, sitio, color]. */
const junta = (l) => {
  const L = new Lote();
  for (const [g, m, c] of l) L.add(g, m || M4(), c || '#fff');
  return suelda(L.geo());
};
const par = (f) => [f(-1), f(1)].flat();
/** Valor de una lista a la altura `t`, de 0 a 1. */
const curva = (l, t) => {
  const k = t * (l.length - 1),
    j = Math.min(l.length - 2, Math.floor(k));
  return l[j] + (l[j + 1] - l[j]) * (k - j);
};
const suave4 = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const pot = (x, e) => Math.sign(x) * Math.pow(Math.abs(x), 2 / e);
/**
 * Cuerpo por secciones de abajo arriba: [altura, medio ancho, medio fondo, x, z]. Entre una y otra la curva es suave.
 * `n` lados · `sub` anillos entre secciones · `e` 2 es redondo; más, cuadrado · `abre(y)` ángulo sin tela a cada lado del frente
 * `gr` grosor de la tela donde está abierta · `f(a, y)` abulta: pliegues, mechones · `col`: color o (a, y) => color
 */
function masa(s, { n = 12, sub = 2, e = 2, abre, gr = 0, f, col = '#fff' } = {}) {
  const F = [],
    m = s.length - 1,
    q = (i, k) => s[Math.max(0, Math.min(m, i))][k] || 0;
  for (let i = 0; i < m; i++)
    for (let t = 0; t < sub; t++) F.push([0, 1, 2, 3, 4].map((k) => suave4(q(i - 1, k), q(i, k), q(i + 1, k), q(i + 2, k), t / sub)));
  F.push([0, 1, 2, 3, 4].map((k) => q(m, k)));
  /* las puntas estrechas se cierran; las anchas son bajos y mangas, y van abiertas */
  if (!abre && !gr)
    for (const [i, add] of [
      [0, 'unshift'],
      [F.length - 1, 'push'],
    ]) {
      const [y, rx, , x, z] = F[i];
      if (rx > 0.001 && rx < 0.075) F[add]([y, 0, 0, x, z]);
    }
  const N = abre ? n + 1 : n,
    P = [],
    ang = (i, y) => {
      if (!abre) return (i / n) * TAU;
      const a = abre(y);
      return a + (i / n) * (TAU - 2 * a);
    },
    pon = (k) => {
      for (const [y, rx, rz, x, z] of F)
        for (let i = 0; i < N; i++) {
          const a = ang(i, y),
            r = Math.max(0, k * (f ? f(a, y) : 1));
          P.push(x + pot(Math.sin(a), e) * Math.max(0, rx) * r, y, z + pot(Math.cos(a), e) * Math.max(0, rz) * r);
        }
    };
  pon(1);
  if (gr) pon(1 - gr);
  const ix = [],
    cs = [],
    M = F.length * N,
    cara = (a, b, c, d, k) => {
      ix.push(a, b, d, a, d, c);
      cs.push(k);
    };
  for (let j = 0; j < F.length - 1; j++) {
    const y = (F[j][0] + F[j + 1][0]) / 2;
    for (let i = 0; i < n; i++) {
      const a = j * N + i,
        b = j * N + ((i + 1) % N),
        k = typeof col === 'function' ? col((ang(i, y) + ang(i + 1, y)) / 2, y) : col;
      cara(a, b, a + N, b + N, k);
      if (gr && !i) cara(M + a, a, M + a + N, a + N, k);
      if (gr && i === n - 1) cara(b, M + b, b + N, M + b + N, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  /* cada cara, de un color: con el color en los vértices compartidos los bordes salían difuminados */
  const h = g.toNonIndexed(),
    c = new Float32Array(ix.length * 3),
    K = new T.Color();
  cs.forEach((k, i) => {
    K.set(k);
    for (let v = 0; v < 6; v++) c.set([K.r, K.g, K.b], (i * 6 + v) * 3);
  });
  h.setAttribute('color', new T.BufferAttribute(c, 3));
  return h;
}
/** Tubo que cambia de grueso: cuernos, mangueras, cejas, la punta del gorro. `r`: radios a lo largo, una función o el primero, y `r1` el último. */
const tubo = (pts, r, r1, n = 7, lados = 7) => {
  const R = Array.isArray(r) ? r : [r, r1],
    ra = typeof r === 'function' ? r : (t) => curva(R, t),
    c = new T.CatmullRomCurve3(pts.map((q) => v3(...q))),
    g = new T.TubeGeometry(c, n, 1, lados),
    P = g.attributes.position,
    o = v3(),
    q = v3();
  for (let i = 0; i < P.count; i++) {
    const t = Math.floor(i / (lados + 1)) / n;
    c.getPointAt(t, o);
    q.fromBufferAttribute(P, i).sub(o).multiplyScalar(ra(t)).add(o);
    P.setXYZ(i, q.x, q.y, q.z);
  }
  if (typeof r !== 'number') g.computeVertexNormals();
  return g;
};
/** Correa plana que sigue unos puntos pegada al cuerpo: [x, y, z]. `w`: ancho, o anchos a lo largo. `z`: fondo del cuerpo respecto al ancho. */
function cinta(pts, w = 0.06, gr = 0.022, z = 0.72) {
  const W = (i) => (Array.isArray(w) ? w[Math.min(i, w.length - 1)] : w) / 2,
    P = [],
    t = v3(),
    n = v3(),
    b = v3(),
    p = v3(),
    A = pts.map((q) => v3(...q)),
    R = A.map((a, i) => {
      t.subVectors(A[Math.min(i + 1, A.length - 1)], A[Math.max(i - 1, 0)]).normalize();
      n.set(a.x, 0, a.z / (z * z));
      if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
      n.addScaledVector(t, -n.dot(t)).normalize();
      b.crossVectors(t, n);
      return [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([u, v]) =>
        p
          .copy(a)
          .addScaledVector(b, u * W(i))
          .addScaledVector(n, (v * gr) / 2)
          .toArray(),
      );
    }),
    cara = (a, b2, c, d) => P.push(...a, ...b2, ...c, ...a, ...c, ...d);
  for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < 4; k++) cara(R[i][k], R[i][(k + 1) % 4], R[i + 1][(k + 1) % 4], R[i + 1][k]);
  cara(R[0][3], R[0][2], R[0][1], R[0][0]);
  cara(...R.at(-1));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
/** Rosco de borrego o de pelo: un toro con bultos. */
const rosco = (r, gr, n = 18, k = 9, m = 7) => {
  const g = new T.TorusGeometry(r, gr, m, n),
    P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const a = Math.atan2(P.getY(i), P.getX(i)),
      x = Math.cos(a) * r,
      y = Math.sin(a) * r,
      b = 1 + 0.16 * Math.cos(a * k) + 0.07 * Math.cos(a * (k * 2 - 3) + 1);
    P.setXYZ(i, x + (P.getX(i) - x) * b, y + (P.getY(i) - y) * b, P.getZ(i) * b);
  }
  g.computeVertexNormals();
  return g;
};
/** Bajo hecho jirones: picos hacia abajo repartidos entre dos ángulos (0 = frente). */
const jirones = (n, r, y, alto, col, a0 = 0, a1 = TAU, z = 0.72) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n,
      h = alto * [1, 0.62, 0.85, 0.7][i % 4];
    return [new T.ConeGeometry(0.115, h, 4), M4(Math.sin(a) * r, y - h / 2, Math.cos(a) * r * z, a, Math.PI, 0, 1, 1, 0.4), col];
  });
/** Mechones de pelo: puntas caídas alrededor de un anillo, de dos colores. */
const pelo = (n, r, y, l, col, col2 = col, { z = 0.8, a0 = 0, gor = 0.07, cae = 2.6, x = 0, zz = 0 } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * TAU;
    return [
      new T.ConeGeometry(gor, l * (i % 3 ? 1 : 0.75), 4),
      M4(x + Math.sin(a) * r, y, zz + Math.cos(a) * r * z, a, cae, 0, 1, 1, 0.6),
      i % 2 ? col : col2,
    ];
  });
/** Remaches o botones: bolitas aplastadas en los puntos dados. */
const remaches = (l, col, r = 0.016) => l.map(([x, y, z]) => [ESF(r, 6, 4), M4(x, y, z), col]);
/** Cinturón con hebilla. `s`: medio ancho y medio fondo. */
const cinturon = (rx, rz, y, col, heb, alto = 0.075, z = 0) => [
  [
    masa(
      [
        [y - alto, rx * 0.985, rz * 0.985, 0, z],
        [y - alto * 0.8, rx * 1.03, rz * 1.03, 0, z],
        [y + alto * 0.8, rx * 1.03, rz * 1.03, 0, z],
        [y + alto, rx * 0.985, rz * 0.985, 0, z],
      ],
      { n: 18, sub: 1, col },
    ),
  ],
  [CAJA(0.105, alto * 2.3, 0.035, 0.01), M4(0, y, z + rz * 1.03 + 0.008), heb],
  [CAJA(0.055, alto * 1.2, 0.045, 0.01), M4(0, y, z + rz * 1.03 + 0.008), col],
];
/** Bolsa de cuero con tapa. `a`: ángulo alrededor del cuerpo. */
const bolsa = (a, rx, rz, y, col, tapa, k = 1) => {
  const x = Math.sin(a) * rx,
    z = Math.cos(a) * rz;
  return [
    [CAJA(0.115 * k, 0.24 * k, 0.075 * k, 0.018), M4(x, y - 0.02, z, a), col],
    [CAJA(0.125 * k, 0.1 * k, 0.088 * k, 0.018), M4(x, y + 0.075 * k, z, a), tapa],
  ];
};

/** Punto sobre un cuerpo por secciones, a la altura `y` y el ángulo `a`. `k` lo separa de la tela. */
const sobre = (s, y, a, k = 1.04) => {
  let i = 0;
  while (i < s.length - 2 && s[i + 1][0] < y) i++;
  const t = Math.min(1, Math.max(0, (y - s[i][0]) / (s[i + 1][0] - s[i][0] || 1))),
    q = (n) => (s[i][n] || 0) + ((s[i + 1][n] || 0) - (s[i][n] || 0)) * t;
  return [q(3) + Math.sin(a) * q(1) * k, y, q(4) + Math.cos(a) * q(2) * k];
};
/** Cuerno: oscuro en la raíz y claro en la punta. `anillos`: cuántos lleva, como los de carnero. */
const cuerno = (pts, r, n = 10, base = '#8d7648', punta = '#efe3bd', anillos = 0) => {
  const g = tubo(pts, anillos ? (t) => curva(r, t) * (1 + (t < 0.8 ? 0.09 * Math.cos(t * anillos * TAU) : 0)) : r, 0, n, 8),
    a = new T.Color(base),
    b = new T.Color(punta),
    k = new T.Color(),
    c = [];
  for (let i = 0; i < g.attributes.position.count; i++) {
    const t = Math.floor(i / 9) / n;
    k.lerpColors(a, b, t ** 1.2);
    if (anillos && t < 0.8 && Math.cos(t * anillos * TAU) < -0.3) k.multiplyScalar(0.6);
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return [g];
};

export { bolsa, cinta, cinturon, cuerno, jirones, junta, masa, par, pelo, pinta, remaches, rosco, sobre, suelda, tubo };
