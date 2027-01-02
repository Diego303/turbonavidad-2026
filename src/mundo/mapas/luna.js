/** La Luna: la base de una lechera que llegó antes que nadie. Polvo claro, mares oscuros, plantas que no deberían estar y vacas a la deriva. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { cajones } from '../piezas.js';
import { MAT } from '../materiales.js';
import { TAU, pick2, rng, v3 } from '../../nucleo/util.js';
import { Obra, alLargo, cable, doble, entre } from './obra.js';
import { CUELLO, vaca } from './vaca.js';

const PI = Math.PI,
  BLANCO = '#eef0f4',
  GRIS = '#aab0be',
  HIERRO = '#5c6274',
  ORO = '#e6b04a',
  NARANJA = '#ef8b3a',
  PANEL = '#4d74b4',
  QUESO = '#f4cd55',
  AGUJERO = '#c4912c',
  CIAN = '#6fe9ff',
  AMBAR = '#ffc24a',
  luz = (c, k) => new T.Color(c).multiplyScalar(k),
  /** Casquete hueco para antenas: el fondo en el cero y la boca hacia abajo; con `rx` = PI + a mira `a` por debajo del cenit. */
  PLATO = (r) => doble(new T.SphereGeometry(r, 16, 4, 0, TAU, 0, 0.95).translate(0, -r, 0));

/** Aro de luz de un ventanuco redondo que mira a `ry`. */
const ojo = (o, a, h, b, ry, R = 0.32) => {
  o.p('liso', new T.TorusGeometry(R, 0.07, 6, 16), a, h, b, HIERRO, ry);
  o.p('luz', CIL(R, R, 0.03, 14), a, h, b, luz(AMBAR, 3.2), ry, PI / 2);
};
/** Módulo de aterrizaje: panza de oro, cuatro patas y una bandera con una mancha de vaca. */
function modulo(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('metal', CIL(1.55, 1.55, 1.15, 8), 0, 1.6, 0, ORO, PI / 8);
  for (let i = 0; i < 14; i++) {
    const g = r() * TAU;
    o.p(
      'metal',
      CAJA(0.6, 0.5, 0.06, 0.02),
      Math.sin(g) * 1.46,
      1.3 + r() * 0.6,
      Math.cos(g) * 1.46,
      i % 2 ? '#f3c768' : '#cf9636',
      g,
      0.1,
      r() * 3,
    );
  }
  o.p('metal', CIL(0.34, 0.66, 0.55, 14), 0, 0.78, 0, HIERRO);
  for (const [s, q] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    o.palo('metal', [s * 1.05, 1.9, q * 1.05], [s * 2.15, 0.14, q * 2.15], 0.08, GRIS);
    o.palo('metal', [s * 0.8, 1.15, q * 1.2], [s * 1.75, 0.75, q * 1.75], 0.05, GRIS);
    o.palo('metal', [s * 1.2, 1.15, q * 0.8], [s * 1.75, 0.75, q * 1.75], 0.05, GRIS);
    o.p('metal', CIL(0.36, 0.48, 0.14, 12), s * 2.2, 0.08, q * 2.2, ORO);
    o.cil(s * 1.9, q * 1.9, 0.42, -1, 1);
  }
  /* cabina */
  o.p('liso', CIL(1.05, 1.32, 1.35, 8), 0, 2.85, 0, BLANCO, PI / 8);
  o.p('liso', CIL(0.6, 1.02, 0.36, 8), 0, 3.7, 0, GRIS, PI / 8);
  o.p('liso', CAJA(1.25, 1, 0.7, 0.1), 0, 2.85, 1, BLANCO);
  for (const s of [-1, 1]) {
    o.p('luz', new T.CircleGeometry(0.3, 3), s * 0.32, 3.02, 1.36, luz(AMBAR, 3), 0, 0, s > 0 ? PI : 0);
    o.p('metal', CAJA(0.3, 0.3, 0.3, 0.04), s * 1.32, 3, 0, HIERRO);
    for (const q of [-1, 1]) o.p('metal', CIL(0.05, 0.12, 0.2, 7), s * 1.32, 3 + q * 0.24, 0, GRIS, 0, q > 0 ? PI : 0);
  }
  o.p('luz', CAJA(0.7, 0.9, 0.05, 0.02), 0, 2.35, 1.36, luz('#171a2a', 1));
  for (const s of [-1, 1]) o.palo('metal', [s * 0.24, 1.9, 1.5], [s * 0.24, 0.05, 2.35], 0.035, GRIS);
  for (let i = 0; i < 5; i++)
    o.palo('metal', [-0.24, 0.3 + i * 0.36, 2.24 - i * 0.165], [0.24, 0.3 + i * 0.36, 2.24 - i * 0.165], 0.03, GRIS);
  o.palo('metal', [-0.6, 3.6, -0.4], [-0.75, 4.4, -0.5], 0.04, HIERRO);
  o.p('liso', PLATO(0.75), -0.75, 4.55, -0.5, BLANCO, 0.6, PI + 0.7);
  o.cil(0, 0, 1.65, -1, 3.8);
  /* bandera */
  o.palo('metal', [3.5, 0, 0.6], [3.5, 2.5, 0.6], 0.04, GRIS);
  o.p('tela', CAJA(1.35, 0.85, 0.04, 0.01), 4.15, 2.05, 0.6, BLANCO, 0, 0, 0.03);
  for (const [a, h, s] of [
    [3.85, 2.2, 0.8],
    [4.4, 1.9, 1.1],
    [4.62, 2.32, 0.6],
  ])
    o.p('tela', CIL(0.2, 0.2, 0.06, 9), a, h, 0.6, '#2b2830', 0, PI / 2, 0, [s * 1.2, 1, s]);
}
/** Cúpula de gajos con luz dentro y esclusa delante. */
function cupula(o, a, b, R, r) {
  const ico = new T.IcosahedronGeometry(R, 1),
    P = ico.attributes.position,
    V = [0, 1, 2].map(() => v3()),
    visto = new Set(),
    k = o.k;
  o.p('liso', ico, a, 0, b, BLANCO);
  const lit = [];
  for (let i = 0; i < P.count; i += 3) {
    V.forEach((v, j) => v.fromBufferAttribute(P, i + j));
    const c = (V[0].y + V[1].y + V[2].y) / 3;
    if (c < 0.1) continue;
    for (let j = 0; j < 3; j++) {
      const p = V[j],
        q = V[(j + 1) % 3],
        id = [p, q]
          .map((v) =>
            v
              .toArray()
              .map((n) => n.toFixed(1))
              .join(),
          )
          .sort()
          .join('|');
      if (visto.has(id) || Math.max(p.y, q.y) < 0.2) continue;
      visto.add(id);
      o.palo('metal', [a + p.x, p.y, b + p.z], [a + q.x, q.y, b + q.z], 0.055, GRIS, 0.055, 4);
    }
    if (c > R * 0.2 && c < R * 0.8 && r() < 0.34) {
      const m = v3().add(V[0]).add(V[1]).add(V[2]).divideScalar(3);
      for (const v of V) lit.push(...v.clone().lerp(m, 0.16).multiplyScalar(1.02).toArray());
    }
  }
  if (lit.length) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(lit, 3));
    g.computeVertexNormals();
    o.p('luz', g, a, 0, b, luz(AMBAR, 3.2));
  }
  o.p('metal', CIL(R * 1.02, R * 1.06, 0.4, 20), a, 0.1, b, HIERRO);
  /* esclusa */
  o.p('liso', CIL(0.95, 0.95, 1.5, 14), a, 0.75, b + R + 0.15, BLANCO, 0, PI / 2);
  o.p('metal', new T.TorusGeometry(0.95, 0.12, 7, 18), a, 0.75, b + R + 0.9, NARANJA);
  o.p('luz', CIL(0.72, 0.72, 0.05, 16), a, 0.75, b + R + 0.88, luz('#8dffc0', 2), 0, PI / 2);
  for (const q of [0, PI / 2]) o.p('metal', CAJA(1.4, 0.08, 0.08, 0.01), a, 0.75, b + R + 0.93, HIERRO, 0, 0, q);
  o.cil(a, b, R, -1, R * 0.92);
  o.caja(a, b + R + 0.2, 0.95, 0.75, -1, 1.6);
  return k;
}
/** Filas de placas inclinadas hacia el sol. */
function placas(o, a, b, n) {
  for (let i = 0; i < n; i++) {
    const x = a + i * 2.5;
    o.palo('metal', [x, 0, b], [x, 1.3, b], 0.07, GRIS);
    o.p('metal', CAJA(0.7, 0.1, 0.7, 0.03), x, 0.05, b, HIERRO);
    o.p('metal', CAJA(2.3, 0.1, 1.7, 0.03), x, 1.35, b, BLANCO, 0, 0.62);
    for (let u = 0; u < 3; u++)
      for (let v = 0; v < 2; v++) {
        const q = -0.4 + v * 0.8;
        o.p(
          'liso',
          CAJA(0.68, 0.05, 0.72, 0.01),
          x - 0.73 + u * 0.73,
          1.35 + 0.05 * Math.cos(0.62) - q * Math.sin(0.62),
          b + q * Math.cos(0.62) + 0.04,
          (u + v) % 2 ? PANEL : '#5c86c6',
          0,
          0.62,
        );
      }
    o.caja(x, b, 1.15, 0.6, -1, 1.7);
  }
}
/** Coche lunar aparcado, con la compra detrás. */
function coche(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('metal', CAJA(3.2, 0.16, 1.5, 0.05), 0, 0.72, 0, GRIS);
  for (const a of [-1.15, 1.15])
    for (const s of [-1, 1]) {
      o.p('metal', new T.TorusGeometry(0.44, 0.13, 7, 16), a, 0.5, s * 1.05, HIERRO);
      o.p('metal', CIL(0.32, 0.32, 0.16, 12), a, 0.5, s * 1.05, ORO, 0, PI / 2);
      o.p('liso', CAJA(1.1, 0.06, 0.46, 0.02), a, 1.02, s * 1.05, NARANJA);
      o.palo('metal', [a, 0.5, s * 1.05], [a, 0.7, 0], 0.05, HIERRO);
    }
  for (const s of [-0.4, 0.4]) {
    o.p('tela', CAJA(0.6, 0.14, 0.6, 0.05), 0, 0.95, s, '#f4f0e4');
    o.p('tela', CAJA(0.14, 0.75, 0.6, 0.05), -0.36, 1.3, s, '#f4f0e4', 0, 0, 0.2);
  }
  o.palo('metal', [0.7, 0.8, 0], [0.55, 1.35, 0], 0.04, HIERRO);
  o.p('metal', CAJA(0.12, 0.3, 0.5, 0.03), 0.58, 1.4, 0, BLANCO, 0, 0, 0.4);
  o.palo('metal', [1.45, 0.75, 0], [1.45, 2.3, 0], 0.035, GRIS);
  o.p('liso', PLATO(0.65), 1.45, 2.5, 0, ORO, 0.4, PI + 0.6);
  for (const s of [-0.45, 0.45]) o.p('luz', CIL(0.12, 0.12, 0.05, 10), 1.64, 0.82, s, luz(AMBAR, 3), 0, 0, PI / 2);
  /* bidones de leche */
  for (const s of [-0.42, 0.42]) {
    o.p('liso', CIL(0.26, 0.28, 0.6, 12), -1.15, 1.12, s, BLANCO);
    o.p('liso', CIL(0.15, 0.25, 0.2, 12), -1.15, 1.5, s, BLANCO);
    o.p('liso', CIL(0.17, 0.17, 0.1, 12), -1.15, 1.64, s, '#e2553f');
  }
  o.caja(0, 0, 1.7, 1.25, -1, 1.5);
  return r;
}
/** Matojo de cristales. El de dentro es el que da luz. */
function cristal(o, a, b, k, r, c) {
  const n = 5 + ((r() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const g = (i / n) * TAU + r(),
      t = i ? 0.35 + r() * 0.35 : 0.05,
      h = (i ? 0.7 + r() * 0.8 : 1.9) * k,
      R = (i ? 0.16 + r() * 0.1 : 0.3) * k,
      d = i ? 0.3 * k : 0,
      A = [a + Math.cos(g) * d, -0.15, b + Math.sin(g) * d],
      f = [Math.cos(g) * Math.sin(t), Math.cos(t), Math.sin(g) * Math.sin(t)],
      B = A.map((v, j) => v + f[j] * h);
    o.palo(i === 1 ? 'luz' : 'liso', A, B, R, i === 1 ? luz(c, 1.5) : i % 2 ? c : '#f3fbff', R * 0.82, 6);
    o.palo(
      i === 1 ? 'luz' : 'liso',
      B,
      B.map((v, j) => v + f[j] * R * 1.7),
      R * 0.82,
      i === 1 ? luz(c, 1.9) : i % 2 ? '#f3fbff' : c,
      0.001,
      6,
    );
  }
  const [x, z] = o.en(a, b);
  o.w.corona(x, o.y + 0.9 * k, z, c, 2.6 * k, 0.32);
  o.cil(a, b, 0.55 * k, -1, 1.5 * k);
}
/** Dos depósitos de leche unidos por tuberías. */
function depositos(w, x, z, yaw) {
  const o = new Obra(w, x, z, yaw);
  for (const [a, b, R] of [
    [-2, -1, 1.5],
    [1.9, -1.4, 1.15],
  ]) {
    o.p('liso', ESF(R, 20, 14), a, R + 0.45, b, BLANCO);
    o.p('metal', CIL(R * 1.02, R * 1.02, 0.22, 22), a, R + 0.45, b, NARANJA);
    for (let i = 0; i < 4; i++) {
      const g = (i / 4) * TAU + 0.78;
      o.palo(
        'metal',
        [a + Math.cos(g) * R * 1.05, 0, b + Math.sin(g) * R * 1.05],
        [a + Math.cos(g) * R * 0.9, R + 0.4, b + Math.sin(g) * R * 0.9],
        0.08,
        GRIS,
      );
    }
    o.p('metal', CIL(0.22, 0.3, 0.3, 10), a, R * 2 + 0.5, b, HIERRO);
    /* mancha de vaca */
    for (const [g, h, s] of [
      [0.2, 0.3, 0.62],
      [1.15, 0.55, 0.45],
      [-0.6, 0.7, 0.4],
    ])
      o.p(
        'liso',
        ESF(0.5, 9, 6),
        a + Math.sin(g) * Math.cos(h) * R * 0.98,
        R + 0.45 + Math.sin(h) * R * 0.98,
        b + Math.cos(g) * Math.cos(h) * R * 0.98,
        '#2b2830',
        g,
        -h,
        0,
        [s * R * 1.3, s * R, 0.3 * R],
      );
    o.cil(a, b, R, -1, R * 2);
  }
  /* tuberías y llave de paso */
  const T1 = [
    [-2, 0.3, 0.7],
    [-2, 0.3, 2.6],
    [1.9, 0.3, 2.6],
    [1.9, 0.3, -0.2],
  ];
  for (let i = 0; i < 3; i++) o.palo('metal', T1[i], T1[i + 1], 0.13, GRIS, 0.13, 8);
  for (const p of T1) o.p('metal', ESF(0.17, 8, 6), ...p, HIERRO);
  o.palo('metal', [0, 0.3, 2.6], [0, 0.95, 2.6], 0.05, HIERRO);
  o.p('liso', new T.TorusGeometry(0.3, 0.05, 6, 14), 0, 0.98, 2.6, '#e2553f', 0, PI / 2);
  for (const q of [0, PI / 2]) o.p('liso', CAJA(0.56, 0.04, 0.05, 0.01), 0, 0.98, 2.6, '#e2553f', q);
  o.caja(0, 2.6, 2, 0.2, -1, 0.5);
}
/** Satélite estrellado, con el surco que dejó. */
function satelite(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  for (let i = 0; i < 9; i++)
    for (const s of [-1, 1])
      o.p('piedra', ESF(0.5, 7, 5), -4.4 + i * 0.75, 0, s * (0.95 + r() * 0.2), '#b4b6c4', r() - 0.5, 0, 0, [2, 0.5 + i * 0.05, 1.1]);
  o.p('metal', CAJA(2.2, 1.5, 1.5, 0.08), 0.6, 0.85, 0, ORO, 0.1, 0, -0.42);
  for (let i = 0; i < 8; i++)
    o.p('metal', CAJA(0.5, 0.5, 0.05, 0.02), 0 + r() * 1.2, 0.6 + r() * 0.8, 0.77, i % 2 ? '#f3c768' : '#cf9636', 0.1, 0, r() * 3);
  o.p('metal', CIL(0.3, 0.5, 0.5, 12), -0.6, 1.4, 0, HIERRO, 0, 0, 0.42 + PI / 2);
  /* un ala en pie y la otra por el suelo */
  for (const [a, h, b, ry, rx, rz] of [
    [1, 2.2, -1.9, 0.1, 1.05, -0.2],
    [0.4, 0.12, 2.8, 0.7, 0.03, 0.06],
  ]) {
    o.p('metal', CAJA(1.5, 0.08, 2.7, 0.02), a, h, b, BLANCO, ry, rx, rz);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) {
        const v = v3(s * 0.36, 0.05, -0.88 + i * 0.88).applyMatrix4(m);
        o.p('liso', CAJA(0.66, 0.04, 0.8, 0.01), a + v.x, h + v.y, b + v.z, (i + s) % 2 ? PANEL : '#5c86c6', ry, rx, rz);
      }
  }
  o.p('liso', PLATO(0.8), 2.5, 1.15, 0.4, BLANCO, 0.9, PI + 1);
  o.palo('metal', [1.4, 1, 0.1], [2.5, 1, 0.4], 0.05, HIERRO);
  o.p('luz', ESF(0.09, 7, 5), 0.3, 1.78, 0.2, luz('#ff5a3c', 4));
  o.caja(0.6, 0, 1.25, 0.85, -1, 1.7);
  o.caja(1, -1.6, 0.7, 0.5, -1, 2.6);
}
/** Los que decían que era de queso llevaban razón. */
function cantera(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    hoyos = (a, b, L, H, A, g = 0) => {
      const q = new Obra(w, ...o.en(a, b), yaw + g);
      for (let i = 0; i < 6; i++) {
        const R = 0.13 + r() * 0.2,
          u = (r() - 0.5) * (L - 0.7),
          h = 0.3 + r() * (H - 0.6);
        i % 2
          ? q.p('liso', ESF(R, 9, 6), u, h, A / 2 - 0.02, AGUJERO, 0, 0, 0, [1, 1, 0.35])
          : q.p('liso', ESF(R, 9, 6), L / 2 - 0.02, h, u * (A / L), AGUJERO, 0, 0, 0, [0.35, 1, 1]);
        if (i < 3) q.p('liso', ESF(R, 9, 6), (r() - 0.5) * (L - 0.8), H - 0.02, (r() - 0.5) * (A - 0.8), AGUJERO, 0, 0, 0, [1, 0.3, 1]);
      }
    };
  for (const [a, b, L, H, A, g] of [
    [-1.9, -2.2, 3.2, 2.3, 2.2, 0.1],
    [1.3, -2.8, 2.6, 1.4, 1.8, -0.15],
    [-3.4, 0.6, 1.7, 1.2, 1.8, 0.3],
  ]) {
    o.p('liso', CAJA(L, H, A, 0.16), a, H / 2 - 0.05, b, QUESO, g);
    hoyos(a, b, L, H, A, g);
    o.caja(a, b, L / 2, A / 2, -1, H, g);
  }
  /* una cuña ya cortada */
  const s = new T.Shape();
  s.moveTo(0, 0);
  s.lineTo(2.1, 0.55);
  s.lineTo(2.1, -0.55);
  s.closePath();
  o.p('liso', new T.ExtrudeGeometry(s, { depth: 0.85, bevelEnabled: false }).rotateX(-PI / 2), 1.2, 0, 1, '#ffe08e', 0.4);
  const q = new Obra(w, ...o.en(1.2, 1), yaw + 0.4);
  for (const [u, h] of [
    [0.8, 0.5],
    [1.4, 0.3],
    [1.7, 0.62],
  ])
    q.p('liso', ESF(0.14, 9, 6), u, h, u * 0.262, AGUJERO, -0.26, 0, 0, [1, 1, 0.3]);
  q.caja(1.4, 0, 0.75, 0.4, -1, 0.85);
  /* vagoneta */
  const v = new Obra(w, ...o.en(3.3, -0.6), yaw + 0.3);
  v.p('metal', CAJA(1.5, 0.7, 1, 0.08), 0, 0.75, 0, HIERRO);
  for (let i = 0; i < 6; i++)
    v.p(
      'liso',
      CAJA(0.5, 0.42, 0.46, 0.07),
      (r() - 0.5) * 0.9,
      1.15 + r() * 0.12,
      (r() - 0.5) * 0.5,
      i % 2 ? QUESO : '#ffe08e',
      r() * 3,
      r(),
      r(),
    );
  for (const a of [-0.45, 0.45]) for (const e of [-1, 1]) v.p('metal', CIL(0.24, 0.24, 0.1, 11), a, 0.26, e * 0.48, GRIS, 0, PI / 2);
  v.caja(0, 0, 0.8, 0.55, -1, 1.2);
  /* y quien vive de esto */
  const m = new Obra(w, ...o.en(1.3, -2.6), yaw + 0.5, 0.9);
  m.y += 1.52;
  m.p('liso', ESF(0.2, 10, 7), 0, 0, 0, '#b9b4c4', 0, 0, 0, [1, 0.9, 1.4]);
  m.p('liso', ESF(0.15, 9, 7), 0, 0.12, 0.28, '#b9b4c4', 0, 0, 0, [1, 1, 1.25]);
  m.p('liso', ESF(0.035, 6, 5), 0, 0.12, 0.47, '#f0869a');
  for (const e of [-1, 1]) {
    m.p('liso', CIL(0.11, 0.11, 0.03, 10), e * 0.12, 0.28, 0.22, '#f0b4bc', 0, PI / 2);
    m.p('liso', ESF(0.028, 6, 5), e * 0.07, 0.17, 0.42, '#15121c');
  }
  m.palo('liso', [0, -0.05, -0.25], [0.2, 0.1, -0.7], 0.02, '#f0b4bc');
}
/** Radar que no deja de dar vueltas: el plato es suelto y lo mueve `Mundo.vivo`. */
function radar(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    H = 3;
  for (let i = 0; i < 3; i++) {
    const g = (i / 3) * TAU,
      g1 = ((i + 1) / 3) * TAU,
      P = (n, h) => [Math.sin(n) * (0.95 - h * 0.2), h, Math.cos(n) * (0.95 - h * 0.2)];
    o.palo('metal', P(g, 0), P(g, H), 0.08, BLANCO);
    for (const h of [0, 1.5]) o.palo('metal', P(g, h), P(g1, h + 1.5), 0.04, GRIS);
    o.palo('metal', P(g, 1.5), P(g1, 1.5), 0.04, GRIS);
  }
  o.p('metal', CIL(0.5, 0.6, 0.3, 12), 0, H + 0.1, 0, HIERRO);
  o.p('liso', CAJA(1.9, 1.4, 1.5, 0.12), 2.6, 0.65, -1.4, BLANCO);
  o.p('liso', CAJA(2, 0.16, 1.6, 0.05), 2.6, 1.4, -1.4, NARANJA);
  ojo(o, 2.6, 0.75, -0.63, 0, 0.26);
  o.palo('metal', [1.7, 0.1, -1], [0.4, 0.1, -0.2], 0.06, HIERRO);
  o.cil(0, 0, 0.85, -1, 3);
  o.caja(2.6, -1.4, 1, 0.8, -1, 1.5);
  const L = new Lote()
      .add(PLATO(1.9), M4(0, 0.55, 0.5, 0, PI + 1.05), BLANCO)
      .add(new T.TorusGeometry(1.55, 0.06, 5, 22), M4(0, 0.95, 1.19, 0, -0.52), NARANJA)
      .add(CIL(0.04, 0.04, 1.5, 5), M4(0, 0.92, 1.15, 0, 1.05), HIERRO)
      .add(ESF(0.14, 8, 6), M4(0, 1.3, 1.8), '#e2553f')
      .add(CAJA(0.5, 0.8, 0.5, 0.08), M4(0, 0.3, 0), HIERRO),
    m = new T.Mesh(L.geo(), MAT.objeto),
    f = r() * TAU;
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, o.y + H + 0.2, z);
  w.esc.add(m);
  w.vivo.push((t) => (m.rotation.y = f + t * 0.35));
}
/** Baliza: la farola de aquí. Una de cada tres es ámbar. */
function baliza(w, x, z, col, i, alto = 2.9) {
  const o = new Obra(w, x, z, 0.4),
    c = (Math.abs(x * 5 + z * 11) | 0) % 3 ? CIAN : AMBAR;
  for (let k = 0; k < 3; k++) o.palo('metal', [Math.sin(k * 2.1) * 0.45, 0, Math.cos(k * 2.1) * 0.45], [0, 0.6, 0], 0.05, GRIS);
  o.palo('metal', [0, 0.4, 0], [0, alto, 0], 0.06, BLANCO);
  o.p('liso', CIL(0.09, 0.09, 0.3, 8), 0, 1.5, 0, NARANJA);
  o.p('luz', CIL(0.15, 0.15, 0.36, 10), 0, alto + 0.15, 0, luz(c, 3));
  for (const h of [-0.06, 0.36]) o.p('metal', CIL(0.23, 0.23, 0.08, 10), 0, alto + h, 0, HIERRO);
  if (i) w.luzP(x, o.y + alto + 0.1, z, c, i, 15);
  w.corona(x, o.y + alto + 0.15, z, c, 2.4, 0.4);
  w.cil(x, z, 0.16, o.y - 1, o.y + alto);
}
/** Pila de la base: lo que aquí hace de hoguera. */
function pila(w, x, z, viva = true) {
  const o = new Obra(w, x, z, 0.5);
  o.p('metal', CIL(0.4, 0.46, 0.26, 12), 0, 0.13, 0, HIERRO);
  o.p('luz', CIL(0.19, 0.19, 0.6, 10), 0, 0.55, 0, luz('#8dffb8', 2.6));
  o.p('metal', CIL(0.4, 0.36, 0.16, 12), 0, 0.93, 0, HIERRO);
  for (let i = 0; i < 4; i++)
    o.palo(
      'metal',
      [Math.sin(i * 1.57) * 0.34, 0.2, Math.cos(i * 1.57) * 0.34],
      [Math.sin(i * 1.57) * 0.34, 0.9, Math.cos(i * 1.57) * 0.34],
      0.03,
      GRIS,
    );
  if (viva) w.luzP(x, o.y + 1.3, z, '#8dffb8', 9, 11);
  w.corona(x, o.y + 0.7, z, '#8dffb8', 2.4, 0.4);
  w.cil(x, z, 0.44, o.y - 1, o.y + 1);
}
/** La Lechera: el cohete en el que llegaron. Es una botella de leche con aletas. */
function lechera(w, r) {
  const o = new Obra(w, 0, 0, PI / 4),
    torno = (l) =>
      new T.LatheGeometry(
        l.map(([a, b]) => new T.Vector2(a, b)),
        22,
      );
  o.p('piedra', CIL(3.3, 3.4, 0.06, 26), 0, 0.03, 0, '#9496aa');
  o.p('metal', CIL(0.6, 1.05, 0.8, 16), 0, 0.85, 0, HIERRO);
  o.p('metal', CIL(1.5, 1.3, 0.35, 22), 0, 1.35, 0, '#e2553f');
  o.p(
    'liso',
    torno([
      [1.5, 1.45],
      [1.62, 1.7],
      [1.62, 4.75],
      [1.56, 5.1],
      [1.38, 5.5],
    ]),
    0,
    0,
    0,
    '#fdfbf4',
  );
  /* hasta aquí, leche; de aquí arriba, vidrio */
  o.p(
    'liso',
    torno([
      [1.385, 5.5],
      [1.1, 6],
      [0.86, 6.45],
      [0.8, 6.8],
      [0.8, 7.35],
      [0.92, 7.42],
      [0.92, 7.62],
      [0.8, 7.68],
    ]),
    0,
    0,
    0,
    '#b9dcea',
  );
  o.p('liso', CIL(0.86, 0.95, 0.42, 20), 0, 7.86, 0, '#e2553f');
  o.p('luz', ESF(0.12, 8, 6), 0, 8.2, 0, luz('#ff5a3c', 4));
  /* piel de vaca */
  for (const [g, h, a, b] of [
    [0.75, 2.5, 1.1, 0.8],
    [-0.7, 3.1, 0.8, 1.1],
    [2.1, 3.6, 1.1, 0.7],
    [3.4, 2.4, 0.9, 0.9],
    [4.5, 4, 1, 0.7],
    [-0.15, 4.6, 0.8, 0.5],
    [1.3, 4.3, 0.6, 0.6],
  ])
    o.p('liso', ESF(0.6, 10, 7), Math.sin(g) * 1.6, h, Math.cos(g) * 1.6, '#2b2830', g, 0, 0, [a, b, 0.2]);
  for (const h of [3.2, 4.2]) ojo(o, 0, h, 1.64, 0, 0.3);
  /* aletas */
  const s = new T.Shape();
  s.moveTo(1.4, 3.1);
  s.lineTo(1.4, 1.3);
  s.lineTo(2.5, 0.05);
  s.lineTo(3, 0.05);
  s.lineTo(2.8, 1.5);
  s.closePath();
  const f = new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }).translate(0, 0, -0.12);
  for (let i = 0; i < 4; i++) {
    const g = (i / 4) * TAU + PI / 4;
    o.p('liso', f, 0, 0, 0, i % 2 ? '#e2553f' : '#f06a4e', g);
    o.p('metal', CIL(0.3, 0.38, 0.14, 11), Math.cos(g) * 2.75, 0.08, -Math.sin(g) * 2.75, GRIS);
    o.caja(Math.cos(g) * 2.1, -Math.sin(g) * 2.1, 0.8, 0.2, -1, 2, g);
  }
  /* escotilla y escalerilla */
  o.p('metal', CAJA(0.95, 1.5, 0.12, 0.05), 0, 2.1, 1.6, GRIS);
  o.p('luz', CAJA(0.7, 1.2, 0.05, 0.02), 0, 2.08, 1.66, luz(AMBAR, 2.8));
  for (const e of [-1, 1]) o.palo('metal', [e * 0.3, 1.4, 1.75], [e * 0.3, 0.05, 2.7], 0.04, HIERRO);
  for (let i = 0; i < 5; i++)
    o.palo('metal', [-0.3, 0.25 + i * 0.26, 2.56 - i * 0.183], [0.3, 0.25 + i * 0.26, 2.56 - i * 0.183], 0.03, HIERRO);
  o.cil(0, 0, 1.65, -1, 8);
  return r;
}
/** Plantas de la Luna: seta, racimo y farolillo. Se mecen como los pinos. */
function plantas(sem) {
  const r = rng(sem ^ 0x2f1b),
    tallo = (L, n, alto, g, tu, col) => {
      let p = v3(0, -0.3, 0),
        a = (r() - 0.5) * 0.3;
      const c = r() * TAU,
        l = [];
      for (let i = 0; i < n; i++) {
        const q = p.clone().add(v3(Math.cos(c) * Math.sin(a), Math.cos(a), Math.sin(c) * Math.sin(a)).multiplyScalar(alto / n)),
          k = g * (1 - (i / n) * 0.45);
        L.add(CIL(+(k * 0.9).toFixed(3), +k.toFixed(3), 1, 8), entre(p, q, p.distanceTo(q) * 1.04), col);
        l.push(q);
        p = q;
        a += tu * (0.6 + r() * 0.8);
      }
      return l;
    },
    seta = (L, alto, R, col, abajo) => {
      const p = tallo(L, 4, alto, R * 0.2, 0.07, '#efe2ee').pop();
      L.add(ESF(R, 15, 9), M4(p.x, p.y, p.z, 0, 0.08, 0.06, 1, 0.55, 1), col).add(
        CIL(R * 0.93, R * 0.5, 0.16, 14),
        M4(p.x, p.y - R * 0.1, p.z, 0, 0.08, 0.06),
        abajo,
      );
      for (let i = 0; i < 6; i++) {
        const g = (i / 6) * TAU,
          h = i % 2 ? 0.5 : 0.95;
        L.add(
          ESF(R * 0.16, 7, 5),
          M4(p.x + Math.cos(g) * Math.cos(h) * R, p.y + Math.sin(h) * R * 0.54, p.z + Math.sin(g) * Math.cos(h) * R, 0, 0, 0, 1, 0.6, 1),
          '#fff3f7',
        );
      }
    },
    A = new Lote(),
    B = new Lote(),
    C = new Lote();
  seta(A, 4.4, 1.7, '#f3a8c6', '#c986b4');
  for (const [x, z, k] of [
    [0.9, 0.5, 0.36],
    [-0.7, 0.8, 0.28],
  ]) {
    const q = new Lote();
    seta(q, 4, 1.7, '#f7bcd2', '#c986b4');
    A.add(q.geo(), M4(x, 0, z, 0, 0, 0, k, k, k), '#fff');
  }
  /* racimo: ramas gordas con una bola en cada punta */
  for (let i = 0; i < 6; i++) {
    const g = (i / 6) * TAU + r() * 0.5,
      t = i ? 0.3 + r() * 0.35 : 0,
      h = i ? 2 + r() * 1.7 : 4.6,
      p = v3(Math.cos(g) * 0.15, -0.3, Math.sin(g) * 0.15),
      q = v3(Math.cos(g) * Math.sin(t) * h, Math.cos(t) * h, Math.sin(g) * Math.sin(t) * h);
    B.add(CIL(0.12, 0.24, 1, 7), entre(p, q, p.distanceTo(q)), '#8fd9cd');
    for (let k = 1; k < 4; k++) {
      const m = p.clone().lerp(q, k / 4 + 0.1);
      B.add(ESF(0.17, 7, 5), M4(m.x + (r() - 0.5) * 0.3, m.y, m.z + (r() - 0.5) * 0.3), '#b7ece2');
    }
    B.add(ESF(i ? 0.36 : 0.5, 10, 7), M4(q.x, q.y, q.z), i % 2 ? '#fff0b0' : '#ffe07a');
  }
  /* farolillo: un tallo que se vence con tres campanas */
  const l = tallo(C, 7, 6, 0.24, 0.24, '#b9a4ec');
  for (const [i, k] of [
    [3, 0.7],
    [5, 0.9],
    [6, 1.1],
  ]) {
    const p = l[i],
      y = p.y - 0.75 * k;
    C.add(CIL(0.03, 0.03, 0.6 * k, 4), M4(p.x, p.y - 0.3 * k, p.z), '#9a86d0')
      .add(ESF(0.4 * k, 11, 8), M4(p.x, y, p.z, 0, 0, 0, 1, 1.15, 1), '#ffd98a')
      .add(CIL(0.12 * k, 0.4 * k, 0.24 * k, 9), M4(p.x, y + 0.4 * k, p.z), '#a690e2');
  }
  for (let i = 0; i < 5; i++)
    C.add(ESF(0.4, 7, 5), M4(Math.cos(i * 1.3) * 0.5, 0.1, Math.sin(i * 1.3) * 0.5, i, 0, 0, 1.2, 0.7, 0.5), '#8f7bc8');
  return [A.geo(), B.geo(), C.geo()];
}
let _va;
const deriva = () =>
  (_va ??= [vaca(7, { casco: true }), vaca(21, { v: 1, casco: true })].map(([a, b]) =>
    new Lote()
      .add(a, M4(0, -1, 0), '#fff')
      .add(b, M4(CUELLO[0], CUELLO[1] - 1, CUELLO[2], 0, -0.25), '#fff')
      .geo(),
  ));

const LUNA = {
  n: 'La Luna',
  mez: ['cupula', 'cupula', 'modulo', 'placas', 'coche', 'cristales', 'cristales', 'depositos', 'satelite', 'cantera', 'radar'],
  tono: [1, 0.99, 1.03],
  hito: lechera,
  sobria: true,
  tinRoca: '#a5a7b6',
  /* lo que cae, cae despacio: los que salen volando llegan más lejos */
  peso: 0.5,
  crater: { n: 18, r: [2.8, 5.2], hondo: 0.2, borde: 0.46 },
  amb: {
    pisa: 'blando',
    luz: {
      alto: '#05060f',
      bajo: '#1c1f3c',
      niebla: '#22254a',
      dens: 0.004,
      hc: '#a9b2e4',
      hs: '#4e4c66',
      hi: 0.95,
      sol: '#fff8ea',
      si: 4.6,
      dir: [-0.62, 0.44, 0.5],
      estr: 1,
      puntos: 0.7,
      halos: 0.55,
      copo: '#ffffff',
      copos: 0,
    },
    /* polvo fino encima de todo */
    um: { nie: '#c9cbd6', nieK: 0.3, loma: 0.25, surco: 1.7, bomb: 0.8 },
    arrimo: [0.3, 0.9],
    dibujo: 'luna',
    suelo: ['#5b5d84', '#b9bbc9', '#eceae6', '#54567c', '#8f92aa', '#b6b8c8'],
    polvo: [0.8, 0.8, 0.84],
    humo: [0.6, 0.6, 0.68],
    cajon: ['#c9ced9', '#ef8b3a', '#dcdde3', '#8d94a8'],
  },
  /* los mares: lava vieja, más oscura */
  mancha: (n, x, z) => 0.24 + n.fbm(x * 0.032 + 17, z * 0.032 - 8, 3) * 1.05,
  flora: plantas,
  farola: baliza,
  lumbre: pila,
  cerca: (w, a, b, c, d) =>
    alLargo(w, a, b, c, d, 3.8, (o, i, l) => {
      o.p('liso', CAJA(0.34, 1.9, 0.34, 0.05), 0, 0.85, 0, BLANCO);
      o.p('liso', CAJA(0.38, 0.22, 0.38, 0.04), 0, 1.45, 0, NARANJA);
      o.p('metal', CAJA(0.5, 0.24, 0.5, 0.04), 0, 0.1, 0, HIERRO);
      for (const h of [0.45, 0.95, 1.65]) o.p('luz', CIL(0.055, 0.055, 1, 5), l / 2, h, 0, luz(CIAN, 3), 0, 0, PI / 2, [1, l, 1]);
    }),
  cuerda: {
    alto: 4,
    col: '#c9cedb',
    f: (w, a, b) =>
      cable(w, a, b, 0.45, HIERRO, 0.03, (p, i, n) => {
        if (i < n && i % 2) w.lo.luz.add(ESF(0.09, 7, 5), M4(p.x, p.y - 0.1, p.z), luz(i % 4 === 1 ? CIAN : AMBAR, 2.6));
      }),
  },
  celdas: {
    modulo(J, r, x, z, y) {
      modulo(J.w, x - 0.4, z - 0.4, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(-3.6, 3.4), r);
    },
    cupula(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      cupula(o, -0.9, -1.4, 2.9, r);
      if (r() < 0.6) cristal(o, 3.6, -3.2, 0.9, r, r() < 0.5 ? '#86e8ee' : '#f39ad6');
      cajones(J, ...o.en(3.4, 2.4), r);
    },
    placas(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, PI / 4);
      placas(o, -2.5, -2.4, 3);
      placas(o, -2.5, 1.2, 2);
      cajones(J, ...o.en(3, 1.6), r);
      return y;
    },
    coche(J, r, x, z, y) {
      coche(J.w, x, z, y + (r() - 0.5) * 0.8, r);
      J.w.roca(x - 3.6, z - 3.2, 1.1);
      J.w.arbol(x + 3.8, z - 3.6, 0.85);
      cajones(J, x - 2.8, z + 3.4, r);
    },
    cristales(J, r, x, z) {
      const o = new Obra(J.w, x, z, r() * TAU),
        c = r() < 0.5 ? ['#86e8ee', '#f39ad6'] : ['#f39ad6', '#86e8ee'];
      cristal(o, -2.2, -1.8, 1.7, r, c[0]);
      cristal(o, 1.6, -3, 1.1, r, c[1]);
      cristal(o, 3, 1.4, 1.35, r, c[0]);
      cristal(o, -3, 2.4, 0.9, r, c[1]);
      J.w.arbol(...o.en(0.4, 3.4), 0.95);
      cajones(J, ...o.en(-0.2, 0.4), r);
    },
    depositos(J, r, x, z, y) {
      depositos(J.w, x, z, y);
      cajones(J, ...new Obra(J.w, x, z, y).en(0, 0.9), r);
    },
    satelite(J, r, x, z, y) {
      satelite(J.w, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(-3, 3.4), r);
    },
    cantera(J, r, x, z, y) {
      cantera(J.w, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(-1.4, 3.4), r);
    },
    radar(J, r, x, z, y) {
      radar(J.w, x - 1, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(2.4, 3), r);
    },
  },
  /** Vacas con escafandra y piedras, flotando por encima de las cabezas. */
  remata(J, r, cel) {
    const w = J.w;
    for (let i = 0; i < 12; i++) {
      const c = pick2(r, cel),
        va = i < 5,
        m = new T.Mesh(va ? deriva()[i % 2] : ESF(0.34, 6, 4), va ? MAT.objeto : MAT.piedra),
        f = r() * TAU,
        v = 0.1 + r() * 0.12,
        R = 2 + r() * 4,
        s = va ? 0.8 : 0.5 + r();
      if (!va) {
        m.geometry = new Lote().add(m.geometry, M4(0, 0, 0, 0, 0, 0, 1.3, 0.8, 1), '#b4b6c4').geo();
      } else m.userData.comun = true;
      m.castShadow = true;
      m.scale.setScalar(s);
      w.esc.add(m);
      w.vivo.push((t) => {
        const a = f + t * v * 0.4,
          x = c.x + Math.cos(a) * R,
          z = c.z + Math.sin(a) * R;
        m.position.set(x, w.h(x, z) + (va ? 4.4 : 3.6) + Math.sin(t * 0.7 + f) * 0.4, z);
        m.rotation.set(Math.sin(t * v * 2 + f) * 0.7, f + t * v, Math.cos(t * v * 1.6 + f) * 0.6);
      });
    }
  },
};

export { LUNA };
