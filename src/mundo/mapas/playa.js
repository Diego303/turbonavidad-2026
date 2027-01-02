/** La playa del naufragio: una isla de arena con el mar alrededor, un barco que no llegó a puerto y sombrillas de quien sí. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { cajones } from '../piezas.js';
import { MAT } from '../materiales.js';
import { TAU, clamp, lerp, pick2, rng, suave, v3 } from '../../nucleo/util.js';
import { Obra, alLargo, cable, doble, entre } from './obra.js';
import { vaca } from './vaca.js';

const PI = Math.PI,
  MADERA = '#a8764c',
  TABLA = ['#b5835a', '#a4734b', '#c0906a', '#97683f'],
  CANA = '#dcbf7a',
  PAJA = ['#e2d3ae', '#d2bf94', '#ecdfc0'],
  CUERDA = '#d8c49a',
  HIERRO = '#4a4c58',
  HUESO = '#f7efdc',
  PIEDRA = ['#b8b0a2', '#a8a092', '#c6bfb2'],
  ARENA = ['#ecdcc0', '#dfcdac'],
  ROJO = '#e0533f',
  CLARO = '#fdf8ea',
  MANCHA = '#2b2830',
  /** Dónde acaba la arena, desde el centro, y a qué altura queda el agua. */
  ORILLA = 56.5,
  AGUA = -1.05,
  luz = (c, k) => new T.Color(c).multiplyScalar(k),
  LLAMA = luz('#ffb040', 6);

/** La orilla no es recta. */
const orilla = (n, x, z) => ORILLA + n.fbm(x * 0.05 + 70, z * 0.05, 3) * 5;
/** Casco de barco con la proa hacia +a, a tablas. `L`, eslora; `A`, media manga; `H`, puntal. Hueco: se ve por dentro. */
function casco(L, A, H, filas = 6, cols = TABLA, rota = 0, r = Math.random) {
  const N = 12,
    p = [],
    c = [],
    k = new T.Color(),
    P = (i, j) => {
      const t = i / N,
        W = A * (1 - t ** 2.8 * 0.97) * (0.82 + 0.18 * Math.min(1, t * 3)),
        q = (j / filas) * (PI / 2);
      return [
        -L / 2 + t * L + (t > 0.7 ? (t - 0.7) * (j / filas) * L * 0.22 : 0),
        t ** 4 * H * 0.7 + (1 - Math.cos(q)) * H * (1 + 0.3 * t * t),
        W * Math.sin(q) ** 0.75,
      ];
    };
  for (const s of [-1, 1])
    for (let j = 0; j < filas; j++)
      for (let i = 0; i < N; i++) {
        /* por la popa faltan tablas */
        if (rota && i < rota * (0.5 + r()) && j > 0) continue;
        const [a, b, d, e] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)].map(([x, y, z]) => [x, y, z * s]);
        p.push(...a, ...(s > 0 ? [...b, ...d] : [...d, ...b]), ...a, ...(s > 0 ? [...d, ...e] : [...e, ...d]));
        k.set(cols[(j + (i > 5 ? 1 : 0)) % cols.length]);
        for (let q = 0; q < 6; q++) c.push(k.r, k.g, k.b);
      }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return doble(g);
}
/** Barril de pie o tumbado. */
function barril(o, a, b, tum, g = 0) {
  const q = new Obra(o.w, ...o.en(a, b), o.yaw + g),
    f = tum ? [0, 0.42, 0, 0, PI / 2] : [0, 0.5, 0, 0, 0],
    en = (h) => (tum ? [0, 0.42, h] : [0, 0.5 + h, 0]);
  q.p('madera', CIL(0.42, 0.42, 0.5, 14), f[0], f[1], f[2], TABLA[0], f[3], f[4]);
  for (const s of [-1, 1]) {
    const [x, y, z] = en(s * 0.36);
    q.p('madera', s > 0 ? CIL(0.33, 0.42, 0.24, 14) : CIL(0.42, 0.33, 0.24, 14), x, y, z, TABLA[1], 0, f[4]);
    const [x1, y1, z1] = en(s * 0.26);
    q.p('metal', CIL(0.435, 0.435, 0.07, 14), x1, y1, z1, HIERRO, 0, f[4]);
  }
  q.cil(0, 0, 0.44, -1, tum ? 0.85 : 1);
}
/** Sombrilla clavada en la arena, un poco torcida. */
function sombrilla(o, a, b, c, r, h = 2.35) {
  const u = (r() - 0.5) * 0.5,
    v = (r() - 0.5) * 0.5;
  o.palo('madera', [a, -0.1, b], [a + u, h, b + v], 0.045, CLARO);
  for (let i = 0; i < 8; i++) {
    const g = (i / 8) * TAU;
    o.p('tela', new T.ConeGeometry(1.6, 0.62, 3, 1, false, g, TAU / 8), a + u, h - 0.12, b + v, i % 2 ? c : CLARO, 0, v * 0.3, -u * 0.3);
  }
  o.p('liso', ESF(0.07, 7, 5), a + u, h + 0.24, b + v, c);
  o.cil(a, b, 0.12, -1, h - 0.3);
}
const toalla = (o, a, b, g, c) => {
  for (let i = 0; i < 6; i++) {
    const t = (i - 2.5) * 0.32;
    o.p('tela', CAJA(0.95, 0.05, 0.325, 0), a + Math.sin(g) * t, 0.04, b + Math.cos(g) * t, i % 2 ? c : CLARO, g);
  }
};
function tumbona(o, a, b, g, c) {
  const q = new Obra(o.w, ...o.en(a, b), o.yaw + g);
  q.p('tela', CAJA(0.72, 0.07, 1.25, 0), 0, 0.4, 0.3, c);
  q.p('tela', CAJA(0.72, 0.07, 0.8, 0), 0, 0.66, -0.6, c, 0, 0.72);
  for (const s of [-1, 1]) {
    q.palo('madera', [s * 0.38, 0.36, 0.95], [s * 0.38, 0.36, -0.4], 0.035, CLARO);
    q.palo('madera', [s * 0.38, 0.36, -0.35], [s * 0.38, 0.98, -0.9], 0.035, CLARO);
    for (const e of [0.8, -0.3]) q.palo('madera', [s * 0.38, 0, e], [s * 0.38, 0.38, e], 0.035, CLARO);
  }
  q.caja(0, 0.1, 0.4, 0.9, -1, 0.7);
}
/** Paravientos de lona a rayas: lo que aquí se usa para cubrirse. */
function paraviento(o, a0, b0, a1, b1, c) {
  const l = Math.hypot(a1 - a0, b1 - b0),
    n = Math.round(l / 0.42),
    g = Math.atan2(-(b1 - b0), a1 - a0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    o.p('tela', CAJA(l / n, 1.05, 0.05, 0), lerp(a0, a1, t), 0.72, lerp(b0, b1, t), i % 2 ? c : CLARO, g);
  }
  for (let i = 0; i <= 3; i++)
    o.palo('madera', [lerp(a0, a1, i / 3), 0, lerp(b0, b1, i / 3)], [lerp(a0, a1, i / 3), 1.45, lerp(b0, b1, i / 3)], 0.045, MADERA);
  o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, 0.13, -1, 1.25, g);
}
/** Chiringuito de caña con techo de paja. */
function chiringuito(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    R = 2.05;
  for (let i = 0; i < 6; i++) {
    const g = (i / 6) * TAU + PI / 6;
    o.palo('madera', [Math.sin(g) * R, 0, Math.cos(g) * R], [Math.sin(g) * R, 2.9, Math.cos(g) * R], 0.09, CANA);
    if (i === 3) continue;
    const g1 = g + PI / 6,
      d = R * Math.cos(PI / 6);
    for (let k = 0; k < 6; k++) {
      const u = (k - 2.5) * 0.34;
      o.p(
        'madera',
        CIL(0.15, 0.15, 1.05, 7),
        Math.sin(g1) * d + Math.cos(g1) * u,
        0.52,
        Math.cos(g1) * d - Math.sin(g1) * u,
        k % 2 ? CANA : '#cdae68',
      );
    }
    o.p('madera', CAJA(2.2, 0.1, 0.55, 0.02), Math.sin(g1) * (d + 0.08), 1.1, Math.cos(g1) * (d + 0.08), TABLA[2], g1);
  }
  o.cil(0, 0, R + 0.15, -1, 1.2);
  /* techo, a capas */
  for (const [R0, R1, h, k] of [
    [2, 3, 2.95, 0.75],
    [1.1, 2.2, 3.5, 0.75],
    [0.1, 1.3, 4.05, 0.8],
  ]) {
    o.p('tela', CIL(R0, R1, k, 13), 0, h, 0, PAJA[0]);
    /* flecos: sin ellos parece una sombrilla */
    const n = Math.round(R1 * 9);
    for (let i = 0; i < n; i++) {
      const g = (i / n) * TAU,
        l = 0.42 + r() * 0.26;
      o.p(
        'tela',
        CAJA(0.62 / 2 + 0.02, l, 0.07, 0),
        Math.sin(g) * (R1 - 0.12),
        h - k / 2 + 0.06 - l * 0.24,
        Math.cos(g) * (R1 - 0.12),
        PAJA[i % 3],
        g,
        0.55,
        (r() - 0.5) * 0.24,
      );
    }
  }
  o.p('liso', ESF(0.16, 8, 6), 0, 4.5, 0, ROJO);
  /* lo que se sirve: leche con lo que uno quiera */
  for (const [g, c] of [
    [0.7, '#ffffff'],
    [0.95, '#f7b0c4'],
    [1.25, '#ffffff'],
    [-0.2, '#c9956a'],
  ]) {
    const a = Math.sin(g) * 1.95,
      b = Math.cos(g) * 1.95;
    o.p('liso', CIL(0.1, 0.08, 0.3, 9), a, 1.3, b, c);
    o.palo('liso', [a, 1.35, b], [a + 0.09, 1.68, b], 0.015, ROJO, 0.015, 3);
    o.p('liso', CAJA(0.2, 0.015, 0.2, 0), a - 0.05, 1.52, b, '#ffd23a', g, 0.4);
  }
  for (const g of [0.1, 0.8, 1.5]) {
    const a = Math.sin(g) * 2.9,
      b = Math.cos(g) * 2.9;
    o.p('madera', CIL(0.26, 0.26, 0.09, 10), a, 0.72, b, ROJO);
    o.palo('madera', [a, 0, b], [a, 0.7, b], 0.06, CANA);
    o.cil(a, b, 0.27, -1, 0.8);
  }
  /* tablas de surf */
  [
    [-2.9, 0.4, '#53b8b0', 0.2],
    [-2.6, 1.2, '#f0a03c', 0.6],
  ].forEach(([a, b, c, g]) => {
    o.p('liso', ESF(0.5, 12, 8), a, 1.15, b, c, g, -0.16, 0, [0.62, 2.4, 0.12]);
    o.p('liso', CAJA(0.07, 2.1, 0.03, 0), a + Math.sin(g) * 0.06, 1.15, b + Math.cos(g) * 0.06, CLARO, g, -0.16);
    o.cil(a, b, 0.3, -1, 2);
  });
  return r;
}
/** Castillo de arena de alguien con mucho tiempo. */
function arenal(w, x, z, yaw) {
  const o = new Obra(w, x, z, yaw),
    [A, B] = ARENA,
    torre = (a, b, R, H, ban) => {
      o.p('piedra', CIL(R * 0.86, R, H, 12), a, H / 2, b, A);
      o.p('piedra', CIL(R * 1.08, R * 1.02, 0.22, 12), a, H + 0.05, b, B);
      for (let i = 0; i < 6; i++)
        o.p(
          'piedra',
          CAJA(R * 0.42, 0.26, R * 0.3, 0.03),
          a + Math.sin(i * 1.047) * R * 0.86,
          H + 0.28,
          b + Math.cos(i * 1.047) * R * 0.86,
          A,
          i * 1.047,
        );
      o.cil(a, b, R + 0.05, -1, H + 0.3);
      if (!ban) return;
      o.palo('madera', [a, H, b], [a, H + 1.1, b], 0.025, MADERA);
      o.p('tela', CAJA(0.55, 0.34, 0.03, 0), a + 0.3, H + 0.9, b, ban);
    };
  o.p('piedra', CIL(3.7, 4.2, 0.24, 22), 0, 0.06, 0, B);
  torre(-2.3, -2.3, 0.8, 1.7);
  torre(2.3, -2.3, 0.8, 1.7, '#ffd23a');
  torre(-2.3, 2.3, 0.8, 1.5, '#53b8b0');
  torre(2.3, 2.3, 0.8, 1.5);
  torre(0, -0.5, 1.15, 2.7, ROJO);
  const muro = (a, b, l, g) => {
    o.p('piedra', CAJA(l, 1.05, 0.42, 0.05), a, 0.52, b, A, g);
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * (l / 4);
      o.p('piedra', CAJA(0.4, 0.24, 0.44, 0.03), a + Math.cos(g) * u, 1.15, b - Math.sin(g) * u, B, g);
    }
    o.caja(a, b, l / 2, 0.22, -1, 1.15, g);
  };
  muro(0, -2.4, 3.2, 0);
  muro(-2.4, 0, 3.2, PI / 2);
  muro(2.4, 0, 3.2, PI / 2);
  /* conchas en la puerta, cubo y pala */
  for (const a of [-1.3, 1.3]) o.p('liso', CIL(0.3, 0.04, 0.12, 9), a, 0.5, 2.5, '#f7b0a4', 0, PI / 2);
  o.p('liso', CIL(0.46, 0.34, 0.72, 13), 3.9, 0.36, 3.2, '#4fa8d8');
  o.p('liso', CIL(0.48, 0.48, 0.09, 13), 3.9, 0.72, 3.2, '#ffd23a');
  o.p('liso', new T.TorusGeometry(0.42, 0.03, 5, 14, PI), 3.9, 0.74, 3.2, CLARO, 0.6, -0.5);
  o.cil(3.9, 3.2, 0.46, -1, 0.8);
  o.palo('liso', [3, 0.1, 4], [3.3, 1.1, 4.2], 0.05, ROJO);
  o.p('liso', CAJA(0.42, 0.5, 0.06, 0.02), 2.94, 0.06, 3.96, ROJO, 0.3, 0.1, -0.28);
  return o;
}
/** Dos barcas, redes y nasas. */
function barcas(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    poner = (a, h, b, g, rx, cols) => {
      const [X, Z] = o.en(a, b);
      w.lo.madera.add(casco(3.8, 0.85, 0.8, 4, cols), M4(X, o.y + h, Z, yaw + g, rx), '#fff');
      return new Obra(w, X, Z, yaw + g);
    },
    p = poner(-1.8, -0.02, -2, 0.3, 0.06, [CLARO, '#4fa8a0', CLARO, '#4fa8a0']);
  for (const a of [-1, 0.1]) p.p('madera', CAJA(0.34, 0.08, 1.4, 0), a, 0.55, 0, TABLA[2]);
  p.p('madera', CAJA(0.1, 0.75, 1.5, 0), -1.86, 0.45, 0, TABLA[1]);
  for (const s of [-1, 1]) p.palo('madera', [-1.4, 0.75, s * 0.4], [1.4, 0.95, s * 0.9], 0.04, CANA);
  p.caja(0.1, 0, 1.95, 0.8, -1, 0.95);
  const q = poner(2, 0.92, 1.4, 1.2, PI, [ROJO, CLARO, ROJO, CLARO]);
  q.caja(0.1, 0, 1.95, 0.8, -1, 0.95);
  /* red tendida entre palos */
  for (const a of [-4.2, -2.4, -0.6]) {
    o.palo('madera', [a, 0, 3], [a, 1.9, 3], 0.06, MADERA);
    o.cil(a, 3, 0.1, -1, 1.8);
  }
  for (let i = 0; i < 10; i++) {
    const a = -4.2 + i * 0.4;
    o.palo('liso', [a, 1.75, 3], [a + 0.1, 0.35 + 0.2 * Math.sin(i), 3.05], 0.016, CUERDA, 0.016, 3);
  }
  for (let i = 0; i < 5; i++) o.palo('liso', [-4.2, 1.7 - i * 0.3, 3], [-0.6, 1.65 - i * 0.3, 3], 0.016, CUERDA, 0.016, 3);
  for (let i = 0; i < 5; i++) o.p('liso', ESF(0.13, 8, 6), -4 + i * 0.8, 1.72, 3.03, i % 2 ? ROJO : '#ffd23a');
  o.caja(-2.4, 3, 1.8, 0.1, -1, 1.7);
  /* nasas */
  for (const [a, b] of [
    [4, -1.6],
    [3.2, -2.3],
  ]) {
    o.p('madera', CAJA(0.9, 0.1, 0.6, 0), a, 0.06, b, MADERA, 0.4);
    for (const s of [-0.36, 0, 0.36])
      o.p('madera', new T.TorusGeometry(0.3, 0.03, 4, 10, PI), a + Math.cos(0.4) * s, 0.1, b - Math.sin(0.4) * s, CANA, 0.4 + PI / 2);
    for (const g of [0.5, 1.57, 2.6])
      o.palo(
        'madera',
        [a - 0.42, 0.1 + Math.sin(g) * 0.3, b + 0.17 + Math.cos(g) * 0.3],
        [a + 0.42, 0.1 + Math.sin(g) * 0.3, b - 0.17 + Math.cos(g) * 0.3],
        0.02,
        CANA,
        0.02,
        3,
      );
    o.cil(a, b, 0.42, -1, 0.5);
  }
  return r;
}
/** Esqueleto de ballena. Se pasa por dentro, que el costillar es la mejor trinchera de la isla. */
function ballena(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  for (let i = 0; i < 13; i++) {
    const t = i / 12,
      a = -4.6 + t * 6.4,
      h = 0.25 + Math.sin(clamp(t * 1.15, 0, 1) * PI * 0.72) * 2,
      k = 0.17 + 0.13 * Math.sin(t * PI);
    o.p('liso', ESF(k, 8, 6), a, h, 0, HUESO, 0, 0, 0, [1.3, 1, 1]);
    if (i % 2) o.p('liso', CAJA(0.1, k * 2.2, 0.09, 0), a - 0.05, h + k * 1.2, 0, HUESO, 0, 0, 0.3);
    if (i < 4 || i > 11) continue;
    const R = h + 0.12;
    for (const s of [-1, 1])
      for (let q = 0; q < 5; q++) {
        const f = (v) => [
          a + 0.12 * v,
          Math.max(-0.1, Math.cos((v * PI) / 2) * R),
          s * Math.sin((v * PI) / 2 + 0.06) * (0.9 + 0.75 * Math.sin(t * PI)),
        ];
        o.palo('liso', f(q / 5), f((q + 1) / 5), 0.1 - q * 0.008, HUESO, 0.092 - q * 0.008, 6);
      }
  }
  for (const s of [-1, 1]) o.caja(-0.1, s * 1.62, 1.7, 0.16, -1, 1.1);
  /* calavera */
  o.p('liso', ESF(0.85, 14, 9), 2.6, 1.05, 0, HUESO, 0, 0, 0, [1.05, 0.95, 1.15]);
  o.p('liso', CIL(0.2, 0.72, 2.5, 9), 4, 0.72, 0, HUESO, 0, 0, -PI / 2 - 0.16, [1, 1, 0.9]);
  for (const s of [-1, 1]) {
    o.p('liso', ESF(0.24, 9, 7), 3, 1.15, s * 0.82, MANCHA, 0, 0, 0, [1, 0.8, 0.4]);
    o.palo('liso', [2.3, 0.2, s * 0.9], [4.2, 0.12, s * 0.75], 0.11, HUESO, 0.09);
    o.palo('liso', [4.2, 0.12, s * 0.75], [5, 0.14, s * 0.1], 0.09, HUESO, 0.05);
  }
  o.caja(3.4, 0, 1.6, 0.95, -1, 1.7);
  return r;
}
/** Un ídolo con cuernos. Nadie sabe quién lo puso, pero alguien le deja leche. */
function idolo(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    [A, B, C] = PIEDRA;
  o.p('piedra', CAJA(4, 0.4, 3.6, 0.08), 0, 0.12, 0, B);
  o.p('piedra', CAJA(3, 0.5, 2.7, 0.08), 0, 0.5, -0.1, A);
  o.p('piedra', CAJA(2.2, 1.3, 1.9, 0.14), 0, 1.3, -0.1, B);
  o.p('piedra', CAJA(2.3, 1.9, 2, 0.2), 0, 2.8, -0.05, A);
  o.p('piedra', CAJA(2.6, 0.4, 2.2, 0.08), 0, 3.55, 0.05, C);
  o.p('piedra', CAJA(1.7, 0.95, 0.7, 0.16), 0, 2.3, 1.05, C);
  o.p('piedra', CAJA(1.2, 0.12, 0.1, 0), 0, 2.02, 1.4, '#6f685c');
  for (const s of [-1, 1]) {
    o.p('liso', ESF(0.13, 8, 6), s * 0.38, 2.5, 1.4, '#6f685c', 0, 0, 0, [1, 1.2, 0.4]);
    o.p('liso', CAJA(0.62, 0.44, 0.12, 0.03), s * 0.62, 3.1, 0.96, '#6f685c');
    o.p('luz', CIL(0.15, 0.15, 0.08, 10), s * 0.6, 3.08, 1.02, luz('#7dffd0', 2.2), 0, PI / 2);
    o.p('piedra', CIL(0.03, 0.3, 1.3, 8), s * 1.35, 4.15, 0, HUESO, 0, 0, s * -0.55);
    o.p('piedra', CAJA(0.75, 0.4, 0.3, 0.08), s * 1.45, 3.05, 0.1, B, 0, 0, s * -0.3);
    antorcha(w, ...o.en(s * 2.6, 1.8), '', 0, 1.9);
  }
  /* musgo y ofrendas */
  for (let i = 0; i < 9; i++)
    o.p('liso', ESF(0.34, 7, 5), -1 + r() * 2, 3.72, -0.9 + r() * 1.7, i % 2 ? '#7fb06a' : '#95c07c', r() * 3, 0, 0, [1.3, 0.35, 1.2]);
  for (const [a, b] of [
    [-0.7, 2.3],
    [0.1, 2.5],
    [0.8, 2.2],
  ]) {
    o.p('liso', CIL(0.13, 0.15, 0.4, 10), a, 0.22, b, '#ffffff');
    o.p('liso', CIL(0.06, 0.13, 0.16, 10), a, 0.5, b, '#ffffff');
    o.p('liso', CIL(0.08, 0.08, 0.07, 8), a, 0.6, b, ROJO);
  }
  o.caja(0, 0, 1.75, 1.5, -1, 3.9);
}
/** Restos: un mástil partido, vela, cañón y barriles. */
function restos(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.palo('madera', [-4.4, 0.3, -2.4], [2.4, 0.6, -3.2], 0.26, TABLA[1], 0.2, 10);
  o.palo('madera', [-2.6, 0.5, -4.4], [-1.6, 0.6, -0.8], 0.11, TABLA[0]);
  for (let i = 0; i < 5; i++)
    o.p(
      'tela',
      CAJA(1, 0.06, 2.4, 0),
      -1.4 + i * 0.95,
      0.3 + 0.16 * Math.sin(i * 1.9),
      -1.6 + 0.2 * (i % 2),
      i % 2 ? '#f1e6cc' : CLARO,
      0.12,
      0.1 * Math.sin(i * 2.1),
      0.16 * Math.cos(i * 1.7),
    );
  o.caja(-1, -2.8, 3.4, 0.35, -1, 0.75, 0.117);
  barril(o, 3.4, -1.4);
  barril(o, 3.9, -0.4, false);
  barril(o, 2.6, 0.2, true, 0.7);
  /* cañón en su cureña */
  const q = new Obra(w, ...o.en(-2.4, 2), yaw + 0.5);
  q.p('madera', CAJA(1.7, 0.4, 0.8, 0.04), 0, 0.42, 0, ROJO);
  q.p('madera', CAJA(0.9, 0.3, 0.84, 0.04), -0.35, 0.72, 0, ROJO);
  for (const a of [-0.6, 0.6]) for (const s of [-1, 1]) q.p('madera', CIL(0.24, 0.24, 0.14, 11), a, 0.22, s * 0.46, TABLA[3], 0, PI / 2);
  q.palo('metal', [-0.95, 0.88, 0], [1.4, 1.12, 0], 0.27, HIERRO, 0.19, 12);
  q.p('metal', CIL(0.25, 0.25, 0.14, 12), 1.36, 1.11, 0, HIERRO, 0, 0, -PI / 2 + 0.1);
  q.p('metal', ESF(0.12, 8, 6), -1.08, 0.87, 0, HIERRO);
  q.caja(0.1, 0, 1.15, 0.5, -1, 1.2);
  for (let i = 0; i < 4; i++)
    o.p('metal', ESF(0.17, 9, 7), -0.6 + (i % 3) * 0.34, i > 2 ? 0.42 : 0.15, 2.9 + (i > 2 ? 0.05 : (i % 2) * 0.3), HIERRO);
  /* timón y ancla */
  const t = new Obra(w, ...o.en(1.6, 3), yaw + 0.3);
  t.p('madera', new T.TorusGeometry(0.62, 0.07, 6, 18), 0, 0.72, 0, TABLA[1], 0, -0.25);
  for (let i = 0; i < 4; i++) t.p('madera', CAJA(1.75, 0.08, 0.08, 0), 0, 0.72, 0, TABLA[2], 0, -0.25, (i / 4) * PI);
  t.cil(0, 0, 0.5, -1, 1.2);
}
/** Antorcha de caña: la farola de aquí. */
function antorcha(w, x, z, col, i, alto = 2.5) {
  const o = new Obra(w, x, z, 0.5);
  o.palo('madera', [0.12, -0.1, 0.05], [0, alto, 0], 0.07, CANA);
  for (const h of [0.35, 0.65]) o.p('madera', CIL(0.085, 0.085, 0.05, 7), 0.12 * (1 - h), alto * h, 0, '#b5945a');
  o.p('madera', CIL(0.2, 0.11, 0.36, 9), 0, alto + 0.12, 0, '#8a5f3a');
  o.p('luz', new T.ConeGeometry(0.17, 0.52, 7), 0, alto + 0.52, 0, LLAMA);
  o.p('luz', new T.ConeGeometry(0.09, 0.3, 6), 0.06, alto + 0.44, 0.05, luz('#fff0a0', 7));
  if (i) w.luzP(x, o.y + alto + 0.5, z, '#ffa552', i, 14);
  w.corona(x, o.y + alto + 0.45, z, '#ff9a3c', 2.2, 0.4);
  w.cil(x, z, 0.13, o.y - 1, o.y + alto);
  return col;
}
/** Hoguera con su corro de piedras. */
function hoguera(w, x, z, viva = true) {
  const o = new Obra(w, x, z, 0.4);
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * TAU;
    o.p('piedra', ESF(0.19, 6, 5), Math.sin(g) * 0.68, 0.06, Math.cos(g) * 0.68, PIEDRA[i % 3], g, 0, 0, [1.2, 0.8, 1]);
  }
  for (let i = 0; i < 5; i++) {
    const g = (i / 5) * TAU;
    o.palo(
      'madera',
      [Math.sin(g) * 0.5, 0, Math.cos(g) * 0.5],
      [Math.sin(g) * -0.1, 0.72, Math.cos(g) * -0.1],
      0.075,
      i % 2 ? '#6b4630' : '#4e3324',
    );
  }
  o.p('luz', new T.ConeGeometry(0.32, 1, 8), 0, 0.6, 0, LLAMA);
  if (viva) w.luzP(x, o.y + 1, z, '#ff9a4a', 9, 11);
  w.corona(x, o.y + 0.7, z, '#ff8a3c', 2.6, 0.4);
  w.fuegos.push([x, o.y + 0.5, z]);
  w.cil(x, z, 0.55, o.y - 1, o.y + 0.7);
}
/** El barco: media quilla clavada en el centro de la isla, con la proa en alto y la vela hecha jirones. */
function barco(w, r) {
  /* de costado a la cámara y al sol: de otra forma se vería en sombra */
  const o = new Obra(w, 0, 0, -0.12),
    M = M4(0, o.y - 0.55, 0, o.yaw, 0.2, 0.1),
    E = M.elements,
    Y = o.yaw,
    /* lo de a bordo va con la inclinación del casco */
    p = (lo, g, a, h, b, col, ry = 0, rx = 0, rz = 0) => w.lo[lo].add(g, M.clone().multiply(M4(a, h, b, ry, rx, rz)), col),
    en = (a, h, b) =>
      v3(E[0] * a + E[4] * h + E[8] * b + E[12], E[1] * a + E[5] * h + E[9] * b + E[13], E[2] * a + E[6] * h + E[10] * b + E[14]),
    palo = (a, b, R, R1, col) => {
      const A = en(...a),
        B = en(...b);
      w.lo.madera.add(CIL(R1, R, 1, 9), entre(A, B, A.distanceTo(B)), col);
    };
  w.lo.madera.add(casco(10.4, 2.3, 3.2, 7, ['#8f5f3e', '#a8744c', '#9a6843', '#b5835a', '#a8744c', '#e8dcc0', ROJO], 3, r), M, '#fff');
  /* cubierta, que tapa el hueco menos por la popa rota */
  for (let i = 0; i < 11; i++) {
    const a = -2.7 + i * 0.62,
      t = (a + 5.2) / 10.4,
      W = 2.3 * (1 - t ** 2.8 * 0.97) * 0.93;
    p('madera', CAJA(0.58, 0.12, W * 2, 0), a, 2.35 + t * t * 0.5, 0, TABLA[i % 4]);
  }
  /* cuadernas a la vista donde faltan tablas */
  for (const a of [-4.8, -4, -3.2])
    for (const s of [-1, 1])
      for (let q = 0; q < 4; q++) {
        const f = (v) => [a, (1 - Math.cos((v * PI) / 2)) * 3.1, s * 1.95 * Math.sin((v * PI) / 2) ** 0.75];
        palo(f(q / 4 + 0.02), f((q + 1) / 4), 0.1, 0.09, '#7a5034');
      }
  /* borda, mástil partido, verga y vela */
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const a = -2.4 + i * 1,
        t = (a + 5.2) / 10.4,
        W = 2.3 * (1 - t ** 2.8 * 0.97);
      p('madera', CAJA(0.12, 0.6, 0.12, 0), a, 3.2 + t * t * 0.9, s * W, TABLA[1]);
    }
  palo([0.4, 2.2, 0], [0.4, 7.4, 0], 0.24, 0.17, TABLA[0]);
  palo([-2.1, 5.8, -0.8], [2.7, 6.4, 0.75], 0.1, 0.08, TABLA[1]);
  for (let i = 0; i < 6; i++) {
    const u = -1.75 + i * 0.76,
      h = [2.5, 1.7, 2.9, 2.2, 1.2, 2.4][i];
    p(
      'tela',
      CAJA(0.78, h, 0.05, 0),
      0.3 + u,
      6.02 + u * 0.125 - h / 2,
      u * 0.32 + 0.12 * Math.sin(i * 1.3),
      i % 2 ? '#f1e6cc' : CLARO,
      -0.31,
      0,
      0.12,
    );
  }
  /* su bandera: una botella y dos huesos */
  p('tela', CAJA(1.5, 0.95, 0.05, 0), 1.2, 6.95, 0, MANCHA);
  for (const s of [-1, 1]) {
    p('liso', CAJA(0.95, 0.09, 0.03, 0), 1.2, 6.9, s * 0.03, CLARO, 0, 0, 0.55);
    p('liso', CAJA(0.95, 0.09, 0.03, 0), 1.2, 6.9, s * 0.03, CLARO, 0, 0, -0.55);
    p('liso', CIL(0.13, 0.13, 0.36, 9), 1.2, 6.88, s * 0.03, '#ffffff', 0, 0, 0);
    p('liso', CIL(0.06, 0.13, 0.16, 9), 1.2, 7.13, s * 0.03, '#ffffff', 0, 0, 0);
  }
  /* bauprés y mascarón */
  palo([4.6, 3.8, 0], [7.4, 5.2, 0], 0.17, 0.09, TABLA[0]);
  w.lo.liso.add(vaca(5, { todo: '#ffd98c' })[1], M.clone().multiply(M4(5.7, 3.35, 0, PI / 2, -0.1, 0, 1.7, 1.7, 1.7)), '#fff');
  /* ojos de buey y ancla */
  for (const a of [-0.8, 0.7, 2.2])
    for (const s of [-1, 1]) {
      const t = (a + 5.2) / 10.4,
        W = 2.3 * (1 - t ** 2.8 * 0.97) * 0.965;
      p('metal', new T.TorusGeometry(0.26, 0.07, 6, 14), a, 1.95 + t * t * 0.4, s * W, '#e0ac4e', 0, s * 0.42);
      p('luz', CIL(0.23, 0.23, 0.06, 12), a, 1.95 + t * t * 0.4, s * W, luz('#ffd070', 2.2), 0, PI / 2 + s * 0.42);
    }
  /* se rodea; por la popa rota se entra a cubierto */
  const n = new Obra(w, 0, 0, Y);
  n.caja(-0.6, 0, 2.6, 2.1, -1, 3.4);
  n.caja(3, 0, 1.2, 1.5, -1, 3.8);
  n.caja(4.7, 0, 0.9, 0.7, -1, 4.2);
  for (const s of [-1, 1]) n.caja(-4.1, s * 1.75, 1.1, 0.2, -1, 2);
  barril(n, -4.4, 3.4);
  barril(n, -3.4, 3.9, true, 0.9);
  /* arena amontonada contra el casco */
  for (let i = 0; i < 10; i++)
    n.p(
      'piedra',
      ESF(0.9, 8, 5),
      -3.6 + i * 0.85,
      -0.12,
      (i % 2 ? 1 : -1) * (1.9 - (i > 6 ? (i - 6) * 0.4 : 0)),
      ARENA[i % 2],
      i,
      0,
      0,
      [1.4, 0.5, 0.9],
    );
}
/** Palmeras y arbusto. El tronco se vence hacia un lado; las hojas, en ruedo. */
function palmeral(sem) {
  const hoja = (l, sube, col, col1) => {
      const N = 6,
        p = [],
        c = [],
        k = new T.Color(),
        P = (i) => {
          const t = i / N;
          return [
            l * (t - 0.14 * t * t),
            sube * Math.sin(t * 1.5) * l * 0.5 - t * t * l * 0.62,
            l * 0.19 * Math.sin(PI * Math.min(1, t * 0.86 + 0.1)) * (i % 2 ? 1 : 0.8),
          ];
        };
      for (let i = 0; i < N; i++) {
        const [z0, y0, w0] = P(i),
          [z1, y1, w1] = P(i + 1);
        for (const s of [-1, 1]) {
          const a = [0, y0, z0],
            b = [0, y1, z1],
            d = [s * w1, y1 - w1 * 0.5, z1 - 0.1],
            e = [s * w0, y0 - w0 * 0.5, z0 - 0.1];
          p.push(...(s > 0 ? [...a, ...b, ...d, ...a, ...d, ...e] : [...a, ...d, ...b, ...a, ...e, ...d]));
          k.set(s > 0 ? col : col1);
          for (let q = 0; q < 6; q++) c.push(k.r, k.g, k.b);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      g.computeVertexNormals();
      return doble(g);
    },
    palmera = (sem, alto, vence, n) => {
      const r = rng(sem),
        L = new Lote(),
        c = r() * TAU;
      let q = v3(0, -0.3, 0);
      for (let i = 1; i <= 8; i++) {
        const t = i / 8,
          e = v3(Math.cos(c) * vence * t * t, alto * t, Math.sin(c) * vence * t * t);
        L.add(
          CIL(+(0.2 - t * 0.07).toFixed(3), +(0.16 - t * 0.06 + 0.06).toFixed(3), 1, 7),
          entre(q, e, q.distanceTo(e) * 1.02),
          i % 2 ? '#b08a5e' : '#a27c52',
        );
        q = e;
      }
      const h = hoja(3, 0.9, '#7cc25a', '#63a94a'),
        h1 = hoja(2.4, 1.5, '#93d468', '#7cc25a');
      for (let i = 0; i < n; i++) L.add(i % 3 ? h : h1, M4(q.x, q.y, q.z, (i / n) * TAU + r() * 0.3, 0, 0, 1, 1, 0.9 + r() * 0.25), '#fff');
      for (let i = 0; i < 4; i++)
        L.add(ESF(0.2, 8, 6), M4(q.x + Math.sin(i * 1.6) * 0.24, q.y - 0.2, q.z + Math.cos(i * 1.6) * 0.24), '#7a5236');
      return L.geo();
    },
    mata = new Lote(),
    r = rng(sem),
    f = hoja(1.9, 1.7, '#86c964', '#6bb052');
  for (let i = 0; i < 11; i++) mata.add(f, M4(0, 0, 0, (i / 11) * TAU + r() * 0.3, 0, 0, 1, 1, 0.75 + r() * 0.4), '#fff');
  for (let i = 0; i < 5; i++)
    mata.add(ESF(0.16, 8, 6), M4(Math.sin(i * 1.3) * 0.7, 0.85 + (i % 2) * 0.2, Math.cos(i * 1.3) * 0.7), i % 2 ? '#f58ab0' : '#ffd23a');
  return [palmera(sem + 1, 5.6, 1.3, 10), palmera(sem + 2, 4.6, 2, 9), mata.geo()];
}
/** Farolillos de papel entre postes. */
const farolillos = (w, a, b) =>
  cable(w, a, b, 0.5, CUERDA, 0.025, (p, i, n) => {
    if (i === n || i % 2) return;
    const c = ['#ff7a5a', '#ffd23a', '#7be0c0', '#f7a0c8'][((i / 2) % 4) | 0];
    w.lo.luz.add(ESF(0.2, 9, 6), M4(p.x, p.y - 0.24, p.z, 0, 0, 0, 1, 1.15, 1), luz(c, 1.7));
    w.lo.liso.add(CIL(0.09, 0.09, 0.05, 7), M4(p.x, p.y - 0.02, p.z), MANCHA);
  });
let _can, _gav;
const cangrejo = () => {
    if (_can) return _can;
    const L = new Lote();
    L.add(ESF(0.2, 10, 7), M4(0, 0.17, 0, 0, 0, 0, 1.25, 0.6, 1), '#ef5a3c');
    for (const s of [-1, 1]) {
      L.add(ESF(0.045, 6, 5), M4(s * 0.08, 0.34, 0.12), '#ffffff')
        .add(ESF(0.025, 5, 4), M4(s * 0.08, 0.345, 0.155), MANCHA)
        .add(CIL(0.012, 0.012, 0.12, 4), M4(s * 0.08, 0.28, 0.11), '#ef5a3c')
        .add(ESF(0.1, 8, 6), M4(s * 0.3, 0.2, 0.2, 0, 0, 0, 1, 0.7, 1.3), '#ff7a54');
      for (let i = 0; i < 3; i++) L.add(CIL(0.015, 0.025, 0.26, 4), M4(s * 0.29, 0.09, -0.1 + i * 0.1, 0, 0, s * 0.9), '#d8482e');
    }
    return (_can = L.geo());
  },
  gaviota = () => {
    if (_gav) return _gav;
    const L = new Lote();
    L.add(ESF(0.16, 9, 6), M4(0, 0, 0, 0, 0, 0, 0.8, 0.7, 2), '#ffffff')
      .add(ESF(0.1, 8, 6), M4(0, 0.06, 0.34), '#ffffff')
      .add(CIL(0.01, 0.035, 0.14, 5), M4(0, 0.04, 0.47, 0, PI / 2), '#f0a03c');
    for (const s of [-1, 1])
      L.add(CAJA(0.55, 0.03, 0.26, 0), M4(s * 0.34, 0.08, 0.02, s * 0.2, 0, s * 0.3), '#ffffff').add(
        CAJA(0.5, 0.03, 0.2, 0),
        M4(s * 0.8, 0.13, -0.1, s * 0.5, 0, s * -0.12),
        '#8f97a8',
      );
    return (_gav = L.geo());
  };

const PLAYA = {
  n: 'La playa del naufragio',
  mez: ['palmas', 'palmas', 'sombrillas', 'sombrillas', 'chiringuito', 'arenal', 'barcas', 'ballena', 'idolo', 'restos', 'restos'],
  tono: [1.02, 1, 0.98],
  hito: barco,
  sobria: true,
  tinRoca: '#b3a994',
  /* pasada la cerca, el mar */
  fuera: 0,
  /* pozas que deja la marea */
  crater: { n: 7, r: [2.6, 4], hondo: 0.17, borde: 0.12 },
  /* dunas por dentro y, pasada la orilla, el agua: llana y más baja */
  alto(n, x, z, k) {
    const m = Math.max(Math.abs(x), Math.abs(z)),
      d = suave(orilla(n, x, z) - 3.4, orilla(n, x, z) + 1.4, m);
    return lerp((n.fbm(x * 0.03, z * 0.03, 3) * 1.9 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 1.4) * k * (1 - suave(40, 54, m)), AGUA, d);
  },
  amb: {
    pisa: 'blando',
    luz: {
      alto: '#2b9ae0',
      bajo: '#cdf5f1',
      niebla: '#a9e6e8',
      dens: 0.002,
      hc: '#a9d2ff',
      hs: '#94704a',
      hi: 1.2,
      sol: '#fff1c8',
      si: 4.6,
      dir: [-0.3, 0.8, 0.48],
      puntos: 0.6,
      halos: 0.3,
      copos: 0,
    },
    um: { nieK: 0, loma: 0.6, surco: 1.5, bomb: 0.5 },
    arrimo: [0.3, 0.95],
    dibujo: 'arena',
    suelo: ['#b58c86', '#f0d3a2', '#fdebc6', '#3a9cb4', '#62d2d4', '#a8f2e8'],
    polvo: [0.92, 0.8, 0.56],
    humo: [0.5, 0.46, 0.46],
    cajon: ['#b5835a', '#7a5236', '#efe3cc', '#94663f'],
  },
  mancha(n, x, z, hoyo) {
    if (Math.max(Math.abs(x), Math.abs(z)) > orilla(n, x, z)) return 1;
    for (const [a, b, R] of hoyo.l) if (Math.hypot(x - a, z - b) < R * 0.74) return 1;
    return 0;
  },
  flora: palmeral,
  farola: antorcha,
  lumbre: hoguera,
  cerca: (w, a, b, c, d) =>
    alLargo(w, a, b, c, d, 3.4, (o, i, l) => {
      o.palo('madera', [-l / 2, -0.4, 0], [-l / 2 + 0.06, 1.35, 0.05], 0.13, TABLA[i % 4], 0.11, 8);
      o.p('madera', CIL(0.15, 0.15, 0.12, 8), -l / 2 + 0.04, 1.05, 0.03, CUERDA);
      for (const h of [1.05, 0.55])
        for (let k = 0; k < 4; k++) {
          const f = (t) => [-l / 2 + l * t, h - Math.sin(t * PI) * 0.22, 0];
          o.palo('liso', f(k / 4), f((k + 1) / 4), 0.035, CUERDA, 0.035, 4);
        }
      if (i % 4 === 2) {
        o.p('liso', new T.TorusGeometry(0.34, 0.11, 7, 16), 0, 0.72, 0.1, CLARO);
        for (let k = 0; k < 4; k++) o.p('liso', new T.TorusGeometry(0.34, 0.118, 7, 4, 0.7), 0, 0.72, 0.1, ROJO, 0, 0, k * 1.571);
      }
    }),
  cuerda: { alto: 3.7, col: CANA, f: farolillos },
  celdas: {
    palmas(J, r, x, z, y) {
      const w = J.w,
        o = new Obra(w, x, z, y);
      w.arbol(...o.en(-2.8, -2), 1, 0);
      w.arbol(...o.en(1.8, -2.4), 0.95, 1);
      w.arbol(...o.en(3.4, 2.4), 0.9, (r() * 2) | 0);
      w.arbol(...o.en(-3.8, 2.8), 0.9, 2);
      /* hamaca entre las dos primeras */
      const f = (t) => [-2.6 + t * 4.2, 1.5 - Math.sin(t * PI) * 0.75, -2 - t * 0.4];
      for (let i = 0; i < 8; i++) {
        const a = f(i / 8),
          b = f((i + 1) / 8),
          g = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (i > 0 && i < 7)
          o.p(
            'tela',
            CAJA(0.6, 0.05, 0.95 * Math.sin(((i + 0.5) / 8) * PI) + 0.2, 0),
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            (a[2] + b[2]) / 2,
            i % 2 ? '#4fb0a8' : CLARO,
            0.09,
            0,
            g,
          );
        else o.palo('liso', a, b, 0.03, CUERDA);
      }
      o.caja(-0.4, -2.2, 1.5, 0.35, -1, 1.1, 0.09);
      w.roca(...o.en(0.6, 3.2), 0.9);
      for (let i = 0; i < 4; i++) o.p('liso', ESF(0.17, 8, 6), -1 + r() * 3, 0.13, -0.6 + r() * 2, '#7a5236');
      cajones(J, ...o.en(-1, 1.2), r);
    },
    sombrillas(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y),
        C = [ROJO, '#4fb0a8', '#f0a03c', '#e87aa8'];
      sombrilla(o, -2.6, -1.8, pick2(r, C), r);
      sombrilla(o, 1.8, -2.4, pick2(r, C), r);
      sombrilla(o, 3.2, 1.8, pick2(r, C), r);
      toalla(o, -1.4, -1.2, 0.3, pick2(r, C));
      tumbona(o, 2.8, -1.6, 0.2, '#4fb0a8');
      tumbona(o, 0.8, -1.4, -0.1, '#f0a03c');
      toalla(o, 2, 2.4, 1.2, pick2(r, C));
      paraviento(o, -4.6, -3.8, 0, -4.4, pick2(r, C));
      if (r() < 0.6) paraviento(o, -4.7, 0.6, -4.3, 3.8, pick2(r, C));
      /* nevera y pelota */
      o.p('liso', CAJA(0.8, 0.5, 0.5, 0.06), -3.6, 0.26, -0.8, '#4f9ad8');
      o.p('liso', CAJA(0.84, 0.16, 0.54, 0.05), -3.6, 0.56, -0.8, CLARO);
      o.cil(-3.6, -0.8, 0.42, -1, 0.65);
      for (let i = 0; i < 6; i++)
        o.p(
          'liso',
          new T.SphereGeometry(0.36, 4, 8, (i / 6) * TAU, TAU / 6),
          0.6,
          0.34,
          1.2,
          [ROJO, CLARO, '#ffd23a', CLARO, '#4f9ad8', CLARO][i],
          0.4,
          0.5,
        );
      cajones(J, ...o.en(-2, 3), r);
    },
    chiringuito(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      chiringuito(J.w, x - 0.5, z - 0.5, y, r);
      cajones(J, ...o.en(-3.6, 3.4), r);
      barril(o, 3.4, -3.4);
      barril(o, 2.6, -3.8);
    },
    arenal(J, r, x, z, y) {
      const o = arenal(J.w, x, z - 0.4, y);
      cajones(J, ...o.en(-3.8, 4.4), r);
    },
    barcas(J, r, x, z, y) {
      barcas(J.w, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(1.8, 4), r);
    },
    ballena(J, r, x, z, y) {
      ballena(J.w, x, z - 0.8, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(-2.6, 3.4), r);
    },
    idolo(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      idolo(J.w, x, z - 0.6, y, r);
      J.w.arbol(...o.en(-3.8, -3.2), 0.9, 2);
      J.w.arbol(...o.en(3.8, -3), 0.95, 0);
      cajones(J, ...o.en(3.2, 3.8), r);
    },
    restos(J, r, x, z, y) {
      restos(J.w, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(3.6, 2.8), r);
    },
  },
  /** Espuma, conchas, cangrejos que se apartan y gaviotas. */
  remata(J, r, cel) {
    const w = J.w;
    /* la orilla se busca bajando desde el borde: donde el suelo toca el agua */
    const F = [new Lote(), new Lote()];
    for (let s = 0; s < 4; s++) {
      const P = (u) => {
        for (let m = 53; m < 66; m += 0.35) {
          const [x, z] = [
            [u, -m],
            [m, u],
            [u, m],
            [-m, u],
          ][s];
          if (w.h(x, z) < AGUA + 0.14) return [x, z];
        }
        return null;
      };
      let a = P(-60);
      for (let u = -58.4; u <= 60; u += 1.6) {
        const b = P(u);
        if (a && b) {
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            g = Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
            x = (a[0] + b[0]) / 2,
            z = (a[1] + b[1]) / 2;
          F[0].add(CAJA(1, 0.05, 1, 0), M4(x, AGUA + 0.1, z, g, 0, 0, l + 0.12, 1, 0.6 + r() * 0.5), '#ffffff');
          if (r() < 0.6) F[1].add(CAJA(1, 0.05, 1, 0), M4(x * 1.055, AGUA + 0.06, z * 1.055, g, 0, 0, l * 0.8, 1, 0.34), '#ffffff');
        }
        a = b;
      }
    }
    F.forEach((L, i) => {
      if (!L.i) return;
      /* nieve en el pase: blanco y sin contorno contra el suelo */
      const m = new T.Mesh(L.geo(), MAT.nieve);
      w.esc.add(m);
      w.vivo.push((t) => m.scale.set(1 + 0.006 * Math.sin(t * 0.9 + i), 1, 1 + 0.006 * Math.sin(t * 0.9 + i)));
    });
    /* escollos, y alguno con su palmera */
    for (let i = 0; i < 26; i++) {
      const s = (r() * 4) | 0,
        m = ORILLA + 5 + r() * 9,
        u = (r() - 0.5) * 118,
        [x, z] = [
          [u, -m],
          [m, u],
          [u, m],
          [-m, u],
        ][s];
      w.roca(x, z, 0.8 + r() * 1.6);
      if (i % 4 === 0) {
        new Obra(w, x + 3, z).p('piedra', ESF(2.4, 14, 7), 0, -0.1, 0, ARENA[0], 0, 0, 0, [1.3, 0.34, 1]);
        w.arbol(x + 3, z, 0.9, (r() * 2) | 0);
      }
    }
    for (let i = 0; i < 60; i++) {
      const x = (r() - 0.5) * 100,
        z = (r() - 0.5) * 100,
        q = new Obra(w, x, z, r() * TAU, 0.7 + r() * 0.5);
      if (i % 3 === 0) {
        for (let k = 0; k < 5; k++)
          q.p('liso', CAJA(0.12, 0.07, 0.3, 0.02), Math.sin(k * 1.257) * 0.17, 0.05, Math.cos(k * 1.257) * 0.17, '#f58a5a', k * 1.257);
      } else q.p('liso', CIL(0.18, 0.03, 0.1, 7), 0, 0.06, 0, i % 3 === 1 ? '#fbd7cc' : CLARO, 0, 0.5);
    }
    for (let i = 0; i < 12; i++) {
      const c = pick2(r, cel),
        m = new T.Mesh(cangrejo(), MAT.objeto),
        x0 = c.x + (r() - 0.5) * 11,
        z0 = c.z + (r() - 0.5) * 11,
        f = r() * 9,
        p = { x: x0, z: z0, g: r() * TAU, t: null };
      m.userData.comun = m.castShadow = true;
      w.esc.add(m);
      w.vivo.push((t) => {
        const dt = p.t === null ? 0 : clamp(t - p.t, 0, 0.1),
          j = J.jug?.b.p,
          d = j ? Math.hypot(j.x - p.x, j.z - p.z) : 99;
        p.t = t;
        /* de lado, como todos; si se acerca Cardo, deprisa y hacia el otro lado */
        const huye = d < 3.6,
          v = huye ? 4.2 : Math.max(0, Math.sin(t * 0.8 + f)) * 0.9;
        if (huye) p.g = Math.atan2(p.x - j.x, p.z - j.z);
        else if (Math.hypot(p.x - x0, p.z - z0) > 4) p.g = Math.atan2(x0 - p.x, z0 - p.z);
        const x = p.x + Math.sin(p.g) * v * dt,
          z = p.z + Math.cos(p.g) * v * dt;
        if (w.libre(x, z, 0.3)) {
          p.x = x;
          p.z = z;
        } else p.g += 1.7;
        m.position.set(p.x, w.h(p.x, p.z) + Math.abs(Math.sin(t * 26 + f)) * 0.05 * Math.min(1, v), p.z);
        m.rotation.y = p.g + PI / 2;
      });
    }
    for (let i = 0; i < 5; i++) {
      const c = pick2(r, cel),
        m = new T.Mesh(gaviota(), MAT.objeto),
        R = 6 + r() * 9,
        v = 0.3 + r() * 0.15,
        f = r() * TAU,
        h = 6 + r() * 2;
      m.userData.comun = m.castShadow = true;
      w.esc.add(m);
      w.vivo.push((t) => {
        const a = f + t * v;
        m.position.set(c.x + Math.cos(a) * R, h + Math.sin(t * 0.6 + f) * 0.6, c.z + Math.sin(a) * R);
        m.rotation.set(0, -a, -0.35 + 0.12 * Math.sin(t * 5 + f), 'YXZ');
      });
    }
  },
};

export { AGUA, PLAYA };
