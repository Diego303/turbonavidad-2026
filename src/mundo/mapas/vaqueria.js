/** La vaquería: prados, vallas blancas, un granero rojo y las vacas de las que sale todo. De día y sin un copo. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { CELDA } from '../celdas.js';
import { cajones } from '../piezas.js';
import { MAT } from '../materiales.js';
import { S } from '../../nucleo/audio.js';
import { TI, TAU, clamp, pick2, rng, v3 } from '../../nucleo/util.js';
import { COPA } from './flora.js';
import { Obra, alLargo, doble } from './obra.js';
import { CUELLO, vaca } from './vaca.js';

const PI = Math.PI,
  ROJO = '#d6493a',
  ROJO2 = '#c23c30',
  CREMA = '#fbf5e6',
  MADERA = '#b98a5c',
  TABLA = '#d3a974',
  HIERRO = '#565b6b',
  CHAPA = '#dfe3ea',
  PAJA = ['#ecd292', '#e2c582', '#f3dfa6'],
  MANCHA = '#2b2830',
  luz = (c, k) => new T.Color(c).multiplyScalar(k);
/** Lo que hace una vaca cuando le dan: muge y la oyen. No se rompe ni cuenta como golpe. */
const VACA = { r: 1.05, oye: 12, cada: 1.6 };

let _vacas;
const vacas = () => (_vacas ??= [vaca(3), vaca(14, { v: 1 }), vaca(27, { v: 2 })]);
/** Vaca suelta: pasta, mira a Cardo si lo tiene cerca y muge si la tocan. */
function res(J, x, z, yaw, r) {
  const w = J.w,
    y = w.h(x, z),
    v = (r() * 3) | 0,
    g = new T.Group(),
    [cu, ca] = vacas()[v].map((q) => {
      const m = new T.Mesh(q, MAT.objeto);
      m.userData.comun = m.castShadow = m.receiveShadow = true;
      return m;
    }),
    f = r() * TAU;
  ca.position.set(...CUELLO);
  g.add(cu, ca);
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  w.esc.add(g);
  const o = new Obra(w, x, z, yaw),
    d = { p: v3(x, y + 0.9, z), r: VACA.r, viva: true, col: o.caja(0, 0, 0.42, 0.95, -1, 1.5), t: 0, s: 0 };
  d.golpe = () => {
    if (d.t <= 0) {
      d.t = VACA.cada;
      d.s = 0.5;
      S.muu(v);
      J.ono('¡MUUU!', v3(x, y + 1.3, z));
      J.oyen(d.p, VACA.oye);
    }
    return false;
  };
  d.act = (dt) => (d.t -= dt);
  J.vivos.push(d);
  /* pasta a ratos; el resto, levanta la cabeza y mira a quien pase */
  let b = 0.5,
    gi = 0,
    ta = TI.value;
  w.vivo.push((t) => {
    const dt = clamp(t - ta, 0, 0.1),
      j = J.jug?.b.p,
      cerca = j && Math.hypot(j.x - x, j.z - z) < 9,
      come = !cerca && Math.sin(t * 0.23 + f) > -0.2,
      a = cerca ? Math.atan2(j.x - x, j.z - z) - yaw : Math.sin(t * 0.4 + f) * 0.5,
      k = Math.min(1, dt * 4);
    ta = t;
    d.s = Math.max(0, d.s - dt);
    b += ((come ? 1.05 : -0.05) - b) * k;
    gi += (clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1) - gi) * k;
    ca.rotation.set(b + (come ? Math.sin(t * 5 + f) * 0.05 : 0) - d.s * 0.9, gi, Math.sin(t * 34) * d.s * 0.3, 'YXZ');
    g.scale.set(1 + d.s * 0.1, 1 - d.s * 0.16, 1 + d.s * 0.1);
  });
  return d;
}
/** Tejado a dos aguas quebrado, de granero. `L`, largo en b; `A`, media anchura. */
function mansarda(o, H, A, L, c) {
  const P = [
    [A + 0.35, H - 0.25],
    [A * 0.68, H + 1.25],
    [0, H + 2.05],
  ];
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const [a0, h0] = P[i],
        [a1, h1] = P[i + 1],
        l = Math.hypot(a1 - a0, h1 - h0),
        g = Math.atan2(h1 - h0, a0 - a1);
      o.p('madera', CAJA(l + 0.12, 0.16, L + 0.8, 0.03), (s * (a0 + a1)) / 2, (h0 + h1) / 2, 0, i ? '#7d8496' : '#6e7588', 0, 0, -s * g);
      for (let k = 0; k < 4; k++)
        o.p(
          'madera',
          CAJA(l, 0.1, 0.08, 0),
          (s * (a0 + a1)) / 2,
          (h0 + h1) / 2 + 0.11,
          -L / 2 + ((k + 0.5) * L) / 4,
          '#8f96a8',
          0,
          0,
          -s * g,
        );
    }
  /* los dos hastiales */
  const s = new T.Shape();
  s.moveTo(-A, H - 0.1);
  s.lineTo(A, H - 0.1);
  s.lineTo(A * 0.66, H + 1.18);
  s.lineTo(0, H + 1.95);
  s.lineTo(-A * 0.66, H + 1.18);
  s.closePath();
  for (const b of [-L / 2 + 0.05, L / 2 - 0.25]) o.p('madera', new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }), 0, 0, b, c);
}
/** Granero rojo de portón blanco. */
function granero(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    A = 3.5,
    L = 7.4,
    H = 3;
  o.p('piedra', CAJA(A * 2 + 0.3, 0.5, L + 0.3, 0.05), 0, 0.15, 0, '#b9b2a6');
  o.p('madera', CAJA(A * 2, H, L, 0.03), 0, H / 2, 0, ROJO);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) o.p('madera', CAJA(0.06, H - 0.4, 0.08, 0), s * (A + 0.02), H / 2 + 0.1, -L / 2 + 0.6 + i * 0.78, ROJO2);
    for (const b of [-L / 2, L / 2]) o.p('madera', CAJA(0.22, H, 0.22, 0), s * A, H / 2, b, CREMA);
    for (const b of [-1.8, 1.8]) {
      o.p('madera', CAJA(0.1, 1.1, 1.2, 0), s * (A + 0.05), 1.75, b, CREMA);
      o.p('liso', CAJA(0.1, 0.85, 0.95, 0), s * (A + 0.08), 1.75, b, '#4b5a72');
      o.p('madera', CAJA(0.12, 0.08, 0.95, 0), s * (A + 0.1), 1.75, b, CREMA);
      o.p('madera', CAJA(0.12, 0.85, 0.08, 0), s * (A + 0.1), 1.75, b, CREMA);
    }
  }
  mansarda(o, H, A, L, ROJO);
  /* portón de aspas y ventanuco del pajar */
  const B = L / 2 + 0.06;
  o.p('madera', CAJA(3.5, 2.6, 0.12, 0), 0, 1.35, B, ROJO2);
  for (const s of [-1, 1]) {
    for (const [a, h, l, c] of [
      [s * 0.86, 0.16, 1.7, 0],
      [s * 0.86, 2.54, 1.7, 0],
      [s * 0.08, 1.35, 2.5, PI / 2],
      [s * 1.66, 1.35, 2.5, PI / 2],
      [s * 0.87, 1.35, 2.8, s * 0.98],
      [s * 0.87, 1.35, 2.8, s * -0.98],
    ])
      o.p('madera', CAJA(l, 0.17, 0.1, 0), a, h, B + 0.08, CREMA, 0, 0, c);
  }
  o.p('madera', CAJA(1.3, 1.2, 0.12, 0), 0, 3.75, B - 0.02, CREMA);
  o.p('liso', CAJA(1, 0.9, 0.12, 0), 0, 3.75, B + 0.02, '#4a3226');
  for (let i = 0; i < 5; i++)
    o.p('madera', CAJA(0.5, 0.34, 0.3, 0.05), -0.3 + r() * 0.6, 3.45 + r() * 0.2, B + 0.1, pick2(r, PAJA), r(), r(), r());
  o.palo('madera', [0, 4.75, L / 2 - 0.2], [0, 4.75, L / 2 + 0.9], 0.07, MADERA);
  o.palo('madera', [0, 4.7, L / 2 + 0.8], [0, 4.1, L / 2 + 0.8], 0.02, CREMA);
  /* veleta: una vaca, claro */
  o.palo('metal', [0, H + 2, -1.6], [0, H + 3.1, -1.6], 0.035, HIERRO);
  o.p('metal', CAJA(0.7, 0.32, 0.05, 0), 0, H + 3.2, -1.6, '#e0ac4e', 0.7);
  o.caja(0, 0, A + 0.1, L / 2 + 0.1, -1, H + 1.4);
}
/** Dos silos de chapa con su escalera. */
function silos(w, x, z, yaw) {
  const o = new Obra(w, x, z, yaw);
  for (const [a, b, R, H] of [
    [-1.7, -1.4, 1.7, 5],
    [2, -1.8, 1.35, 3.9],
  ]) {
    o.p('piedra', CIL(R + 0.2, R + 0.25, 0.4, 20), a, 0.1, b, '#b9b2a6');
    o.p('metal', CIL(R, R, H, 20), a, H / 2, b, CHAPA);
    for (let h = 0.7; h < H; h += 0.72) o.p('metal', CIL(R + 0.04, R + 0.04, 0.09, 20), a, h, b, '#b4bac8');
    o.p('liso', ESF(R * 1.02, 18, 8), a, H, b, ROJO, 0, 0, 0, [1, 0.62, 1]);
    o.p('liso', CIL(0.2, 0.26, 0.3, 9), a, H + R * 0.66, b, CREMA);
    const g = 0.5;
    for (const s of [-0.2, 0.2]) {
      const q = g + s / R,
        A = [a + Math.sin(q) * (R + 0.14), 0.2, b + Math.cos(q) * (R + 0.14)];
      o.palo('metal', A, [A[0], H, A[2]], 0.03, HIERRO, 0.03, 4);
    }
    for (let h = 0.5; h < H; h += 0.42)
      o.palo(
        'metal',
        [a + Math.sin(g - 0.2 / R) * (R + 0.14), h, b + Math.cos(g - 0.2 / R) * (R + 0.14)],
        [a + Math.sin(g + 0.2 / R) * (R + 0.14), h, b + Math.cos(g + 0.2 / R) * (R + 0.14)],
        0.02,
        HIERRO,
        0.02,
        3,
      );
    o.cil(a, b, R + 0.05, -1, H);
  }
  o.palo('metal', [-0.4, 4.5, -1.4], [1.2, 3.7, -1.8], 0.13, HIERRO);
}
/** Paca redonda (`tum`: tumbada) y paca cuadrada. */
let _pr;
const PACA = () => (_pr ??= new T.TorusGeometry(0.36, 0.035, 4, 16));
function redonda(o, a, b, g, k = 1) {
  const q = new Obra(o.w, ...o.en(a, b), o.yaw + g, k);
  q.p('liso', CIL(0.78, 0.78, 1.25, 16), 0, 0.76, 0, PAJA[0], 0, 0, PI / 2);
  for (const s of [-1, 1]) {
    q.p('liso', CIL(0.7, 0.7, 0.03, 16), s * 0.63, 0.76, 0, PAJA[2], 0, 0, PI / 2);
    for (const R of [1, 0.5]) q.p('liso', PACA(), s * 0.65, 0.76, 0, '#cfa243', PI / 2, 0, 0, R);
  }
  for (const a1 of [-0.3, 0.3]) q.p('liso', CIL(0.79, 0.79, 0.05, 16), a1, 0.76, 0, '#cfa243', 0, 0, PI / 2);
  q.caja(0, 0, 0.62, 0.72, -1, 1.5);
}
const paca = (o, a, h, b, g, c) => {
  o.p('liso', CAJA(1.3, 0.62, 0.72, 0.05), a, h + 0.31, b, c, g);
  for (const s of [-0.34, 0.34]) o.p('liso', CAJA(0.05, 0.64, 0.74, 0), a + Math.cos(g) * s, h + 0.31, b - Math.sin(g) * s, '#c4544a', g);
};
/** Tractor. */
function tractor(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    c = pick2(r, ['#4fa06a', ROJO, '#e9a83c']);
  const rueda = (a, R, g, s) => {
    o.p('liso', CIL(R, R, g, 18), a, R, s, '#2b2c33', 0, PI / 2);
    o.p('liso', CIL(R * 0.56, R * 0.56, g + 0.05, 14), a, R, s, '#f4d23f', 0, PI / 2);
    o.p('liso', CIL(R * 0.16, R * 0.16, g + 0.12, 8), a, R, s, HIERRO, 0, PI / 2);
    for (let i = 0; i < 12; i++) {
      const q = (i / 12) * TAU;
      o.p('liso', CAJA(0.14, 0.12, g + 0.02, 0), a + Math.cos(q) * R, R + Math.sin(q) * R, s, '#3a3b43', 0, 0, q + PI / 2);
    }
  };
  for (const s of [-1, 1]) {
    rueda(-0.9, 0.9, 0.46, s * 0.95);
    rueda(1.35, 0.5, 0.32, s * 0.75);
    o.p('liso', CAJA(1.5, 0.12, 0.6, 0.03), -0.9, 1.9, s * 0.95, c);
    for (const a of [-1.45, -0.1]) o.palo('metal', [a, 1.5, s * 0.6], [a * 0.95, 2.7, s * 0.55], 0.05, HIERRO);
  }
  o.p('liso', CAJA(2.1, 0.8, 0.86, 0.1), 0.95, 1.15, 0, c);
  o.p('liso', CAJA(1.5, 0.7, 1.2, 0.06), -0.85, 1.1, 0, c);
  o.p('liso', CAJA(0.08, 0.6, 0.7, 0), 2.02, 1.15, 0, HIERRO);
  for (const s of [-0.26, 0.26]) o.p('luz', CIL(0.11, 0.11, 0.06, 10), 2.05, 1.36, s, luz('#fff3c8', 1.6), 0, 0, PI / 2);
  o.p('liso', CAJA(1.9, 0.12, 1.5, 0.04), -0.75, 2.75, 0, CREMA);
  o.p('tela', CAJA(0.5, 0.12, 0.55, 0.04), -0.95, 1.55, 0, MANCHA);
  o.p('tela', CAJA(0.12, 0.5, 0.55, 0.04), -1.2, 1.8, 0, MANCHA);
  o.palo('metal', [-0.1, 1.4, 0], [-0.4, 1.85, 0], 0.03, HIERRO);
  o.p('metal', new T.TorusGeometry(0.22, 0.03, 5, 14), -0.42, 1.88, 0, HIERRO, PI / 2, 0.6);
  o.palo('metal', [1.3, 1.5, 0.28], [1.3, 2.4, 0.28], 0.06, HIERRO);
  o.caja(0.2, 0, 1.85, 1.15, -1, 2.1);
  const [X, Z] = o.en(1.3, 0.28);
  w.humos.push([X, o.y + 2.6, Z]);
  return o;
}
/** Molino de viento de los de sacar agua, con el rodete suelto para que gire. */
function molino(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    H = 4.6;
  for (let i = 0; i < 4; i++) {
    const g = (i / 4) * TAU + PI / 4,
      g1 = g + PI / 2,
      P = (n, h) => [Math.sin(n) * (1.2 - h * 0.2), h, Math.cos(n) * (1.2 - h * 0.2)];
    o.palo('madera', P(g, 0), P(g, H), 0.08, CREMA);
    for (const h of [0.3, 1.9]) {
      o.palo('madera', P(g, h), P(g1, h + 1.5), 0.035, CREMA);
      o.palo('madera', P(g1, h), P(g, h + 1.5), 0.035, CREMA);
      o.palo('madera', P(g, h + 1.55), P(g1, h + 1.55), 0.045, CREMA);
    }
  }
  o.cil(0, 0, 0.95, -1, H);
  /* pilón al pie */
  o.p('piedra', CAJA(2.4, 0.7, 1.2, 0.08), 2.6, 0.32, 0.6, '#b9b2a6');
  o.p('liso', CAJA(2, 0.06, 0.8, 0), 2.6, 0.66, 0.6, '#8fd8e6');
  o.palo('metal', [0.5, 0.95, 0.2], [1.8, 0.95, 0.5], 0.06, HIERRO);
  o.caja(2.6, 0.6, 1.2, 0.6, -1, 0.75);
  const L = new Lote();
  L.add(CIL(0.16, 0.16, 0.3, 10), M4(0, 0, 0, 0, PI / 2), HIERRO).add(new T.TorusGeometry(1.32, 0.035, 4, 26), M4(0, 0, 0), HIERRO);
  for (let i = 0; i < 12; i++) {
    const g = (i / 12) * TAU,
      m = M4(0, 0, 0, 0, 0, g).multiply(M4(0, 1, 0, 0.5));
    L.add(CAJA(0.4, 1.15, 0.05, 0), m, i % 2 ? CREMA : ROJO);
  }
  const q = new T.Mesh(L.geo(), MAT.objeto),
    /* siempre de cara a la cámara, y la cola detrás */
    [X, Z] = [x + 0.35, z + 0.35],
    f = r() * 9;
  q.castShadow = true;
  q.position.set(X, o.y + H + 0.35, Z);
  w.esc.add(q);
  w.vivo.push((t) => q.rotation.set(0, PI / 4, -f - t * 1.1, 'YXZ'));
  const c = new Obra(w, x, z, PI / 4);
  c.palo('metal', [0, H + 0.35, 0.4], [0, H + 0.35, -1.5], 0.05, HIERRO);
  c.p('liso', CAJA(0.06, 0.85, 1, 0), 0, H + 0.4, -1.7, ROJO);
  return o;
}
/** Lechera grande de metal; tres juntas hacen de hito menor y de bidón de aquí. */
function lechera(o, a, b, k = 1, tapa = ROJO) {
  const q = new Obra(o.w, ...o.en(a, b), o.yaw, k);
  q.p('metal', CIL(0.34, 0.36, 0.86, 14), 0, 0.43, 0, CHAPA);
  q.p('metal', CIL(0.2, 0.34, 0.24, 14), 0, 0.98, 0, CHAPA);
  q.p('metal', CIL(0.22, 0.2, 0.2, 14), 0, 1.18, 0, '#b4bac8');
  q.p('liso', CIL(0.25, 0.25, 0.09, 14), 0, 1.31, 0, tapa);
  q.p('metal', CIL(0.37, 0.37, 0.06, 14), 0, 0.2, 0, '#b4bac8');
  for (const s of [-1, 1]) q.p('metal', new T.TorusGeometry(0.11, 0.025, 5, 10), s * 0.33, 0.93, 0, HIERRO);
}
/** Lo que aquí hace de bidón: dos lecheras y una caja de botellas. */
function lecheras(w, x, z) {
  const o = new Obra(w, x, z, 0.6);
  lechera(o, -0.35, 0);
  lechera(o, 0.42, -0.2, 0.86, '#4f86c8');
  o.p('madera', CAJA(0.7, 0.3, 0.5, 0), 0.25, 0.16, 0.62, TABLA);
  for (let i = 0; i < 6; i++) o.p('liso', CIL(0.05, 0.08, 0.34, 7), 0.02 + (i % 3) * 0.23, 0.36, 0.5 + ((i / 3) | 0) * 0.24, '#ffffff');
  w.cil(x, z, 0.8, o.y - 1, o.y + 1.2);
}
/** Valla blanca de dos travesaños entre dos puntos de la obra. */
function valla(o, a0, b0, a1, b1, col = CREMA) {
  const l = Math.hypot(a1 - a0, b1 - b0),
    n = Math.max(1, Math.round(l / 1.7)),
    g = Math.atan2(-(b1 - b0), a1 - a0);
  for (let i = 0; i <= n; i++)
    o.p('madera', CAJA(0.17, 1.25, 0.17, 0.03), a0 + ((a1 - a0) * i) / n, 0.52, b0 + ((b1 - b0) * i) / n, col, g);
  for (const h of [0.45, 0.92]) o.p('madera', CAJA(l, 0.16, 0.07, 0), (a0 + a1) / 2, h, (b0 + b1) / 2, col, g);
  o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, 0.12, -1, 1.15, g);
}
/** Huerto con surcos, coles, calabazas y su espantapájaros. */
function huerto(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  for (let i = 0; i < 5; i++) {
    const b = -3.4 + i * 1.5,
      q = i % 3;
    o.p('piedra', CAJA(7.4, 0.3, 0.8, 0.12), -0.4, 0.02, b, '#a5764e');
    for (let k = 0; k < 8; k++) {
      const a = -3.7 + k * 0.94 + (r() - 0.5) * 0.15;
      if (q === 0) {
        o.p('liso', ESF(0.26, 8, 6), a, 0.32, b, '#a9d27a');
        for (let j = 0; j < 4; j++)
          o.p(
            'liso',
            ESF(0.24, 5, 3),
            a + Math.sin(j * 1.57 + k) * 0.22,
            0.24,
            b + Math.cos(j * 1.57 + k) * 0.22,
            '#83b65a',
            j * 1.57 + k,
            0.5,
            0,
            [1, 0.4, 1],
          );
      } else if (q === 1) {
        o.p('liso', ESF(0.3, 9, 7), a, 0.3, b, k % 2 ? '#f0862a' : '#e6963c', 0, 0, 0, [1.1, 0.8, 1.1]);
        o.p('liso', CIL(0.03, 0.05, 0.16, 5), a, 0.58, b, '#5c7a3a');
      } else {
        for (let j = 0; j < 3; j++)
          o.p('liso', new T.ConeGeometry(0.09, 0.62, 5), a + (j - 1) * 0.14, 0.42, b, '#6fae4a', 0, 0, (j - 1) * -0.35);
      }
    }
  }
  /* espantapájaros vestido de guardia, que para algo se jubilan */
  const e = new Obra(w, ...o.en(4, 0.6), yaw + 0.5);
  e.palo('madera', [0, 0, 0], [0, 2.3, 0], 0.06, MADERA);
  e.palo('madera', [-1, 1.6, 0], [1, 1.6, 0], 0.05, MADERA);
  e.p('tela', CAJA(0.7, 0.95, 0.34, 0.1), 0, 1.3, 0, '#e0a040');
  for (const s of [-1, 1]) {
    e.p('tela', CAJA(0.62, 0.26, 0.28, 0.06), s * 0.62, 1.58, 0, '#e0a040', 0, 0, s * -0.08);
    for (let i = 0; i < 3; i++)
      e.p('liso', CIL(0.01, 0.035, 0.34, 4), s * (1 + i * 0.03), 1.5 + (i - 1) * 0.08, (i - 1) * 0.06, PAJA[0], 0, 0, s * (1.4 + i * 0.2));
  }
  e.p('tela', ESF(0.29, 11, 8), 0, 2.12, 0, '#f0dcae');
  for (const s of [-0.1, 0.1]) e.p('liso', ESF(0.04, 6, 5), s, 2.17, 0.26, MANCHA);
  e.p('liso', CAJA(0.2, 0.03, 0.03, 0), 0, 2.03, 0.27, MANCHA);
  e.p('tela', CIL(0.55, 0.58, 0.05, 14), 0, 2.32, 0, '#c99a4a');
  e.p('tela', CIL(0.24, 0.32, 0.32, 12), 0, 2.48, 0, '#c99a4a');
  e.p('tela', CIL(0.325, 0.325, 0.08, 12), 0, 2.38, 0, ROJO);
  e.cil(0, 0, 0.3, -1, 2.3);
  return o;
}
/** Casa de la familia: encalada, tejado rojo y porche con la colada fuera. */
function casa(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    A = 3.6,
    L = 5.4,
    H = 2.7;
  o.p('piedra', CAJA(A * 2 + 0.2, 0.4, L + 0.2, 0.05), 0, 0.12, 0, '#b9b2a6');
  o.p('piedra', CAJA(A * 2, H, L, 0.05), 0, H / 2, 0, CREMA);
  const s = new T.Shape();
  s.moveTo(-L / 2, 0);
  s.lineTo(L / 2, 0);
  s.lineTo(0, 1.9);
  s.closePath();
  o.p('piedra', new T.ExtrudeGeometry(s, { depth: A * 2 - 0.1, bevelEnabled: false }).rotateY(PI / 2), -A + 0.05, H, 0, CREMA);
  const l = Math.hypot(L / 2 + 0.4, 2.15),
    g = Math.atan2(2.05, L / 2 + 0.4);
  for (const k of [-1, 1]) {
    o.p('madera', CAJA(A * 2 + 0.8, 0.18, l, 0.04), 0, H + 0.93, k * (L / 4 + 0.16), '#cf5a44', 0, k * g);
    for (let i = 0; i < 4; i++)
      o.p('madera', CAJA(A * 2 + 0.84, 0.08, 0.12, 0), 0, H + 0.3 + i * 0.5, k * (L / 2 + 0.02 - i * 0.66), '#b54a38', 0, k * g);
  }
  o.p('piedra', CAJA(0.7, 1.7, 0.7, 0.04), 2, H + 1.7, -0.9, '#c98a6a');
  const [X, Z] = o.en(2, -0.9);
  w.humos.push([X, o.y + H + 2.8, Z]);
  o.p('madera', CAJA(1.1, 2, 0.1, 0), 0, 1.1, L / 2 + 0.03, '#4f86a8');
  for (const a of [-2.1, 2.1]) {
    o.p('madera', CAJA(1.3, 1.2, 0.1, 0), a, 1.55, L / 2 + 0.02, '#ffffff');
    o.p('luz', CAJA(1.05, 0.95, 0.08, 0), a, 1.55, L / 2 + 0.05, luz('#ffe0a0', 1.6));
    o.p('madera', CAJA(0.07, 0.95, 0.1, 0), a, 1.55, L / 2 + 0.07, '#ffffff');
    for (const q of [-1, 1]) o.p('madera', CAJA(0.42, 1.25, 0.08, 0), a + q * 0.88, 1.55, L / 2 + 0.04, '#4f86a8');
    o.p('madera', CAJA(1.4, 0.26, 0.34, 0), a, 0.82, L / 2 + 0.18, MADERA);
    for (let i = 0; i < 6; i++)
      o.p('liso', ESF(0.12, 6, 5), a - 0.55 + i * 0.22, 1.02, L / 2 + 0.18, ['#f0708a', '#ffd23a', '#ffffff'][i % 3]);
  }
  o.caja(0, 0, A + 0.05, L / 2 + 0.05, -1, H + 1);
  /* la colada */
  for (const a of [-3.4, 3.2]) {
    o.palo('madera', [a, 0, 4.5], [a, 2, 4.5], 0.05, MADERA);
    o.cil(a, 4.5, 0.12, -1, 2);
  }
  o.palo('liso', [-3.4, 1.9, 4.5], [3.2, 1.9, 4.5], 0.015, '#ffffff', 0.015, 3);
  for (let i = 0; i < 5; i++) {
    const h = 0.55 + r() * 0.5;
    o.p(
      'tela',
      CAJA(0.72, h, 0.04, 0),
      -2.7 + i * 1.3,
      1.88 - h / 2,
      4.5,
      ['#ffffff', '#f0a0b0', '#ffe08a', '#a8d8c0', '#ffffff'][i],
      0,
      (r() - 0.5) * 0.24,
    );
  }
}
/** La cisterna: la leche de todo el valle, con pasarela, grifo y charco. */
function cisterna(w) {
  const o = new Obra(w, 0, 0, PI / 4),
    R = 1.95,
    L = 6.6,
    H = 2.5;
  for (const a of [-2.2, 2.2]) {
    o.p('piedra', CAJA(0.9, 1.3, 3, 0.06), a, 0.6, 0, '#cfc8ba');
    o.p('piedra', CAJA(1, 0.5, 3.6, 0.06), a, 1.1, 0, '#b9b2a6');
  }
  o.p('liso', CIL(R, R, L, 24), 0, H + 0.2, 0, '#fffdf6', 0, 0, PI / 2);
  for (const s of [-1, 1]) {
    o.p('liso', ESF(R, 22, 14), (s * L) / 2, H + 0.2, 0, '#fffdf6', 0, 0, 0, [0.42, 1, 1]);
    o.p('metal', CIL(R + 0.05, R + 0.05, 0.2, 24), s * 2.2, H + 0.2, 0, ROJO, 0, 0, PI / 2);
  }
  /* piel de vaca */
  for (const [a, g, s, t] of [
    [-1.2, 0.9, 1, 0.8],
    [0.4, 0.35, 1.2, 0.7],
    [1.3, 1.25, 0.8, 0.9],
    [-0.4, 1.55, 0.7, 0.6],
    [-3, 0.6, 0.6, 0.6],
    [3, 0.8, 0.6, 0.8],
  ])
    o.p('liso', ESF(0.62, 11, 7), a, H + 0.2 + Math.sin(g) * R * 0.985, Math.cos(g) * R * 0.985, MANCHA, 0, -g, 0, [s, t, 0.17]);
  /* boca de arriba, pasarela y escalera */
  o.p('metal', CIL(0.5, 0.6, 0.4, 14), 0, H + 0.2 + R + 0.1, 0, CHAPA);
  o.p('liso', CIL(0.55, 0.55, 0.12, 14), 0, H + R + 0.55, 0, ROJO);
  for (const s of [-1, 1]) o.palo('metal', [3.1 + s * 0.24, 0, 1.6], [3.1 + s * 0.24, H + R + 0.2, 0.5], 0.04, HIERRO);
  for (let i = 0; i < 9; i++)
    o.palo('metal', [2.86, 0.4 + i * 0.48, 1.5 - i * 0.117], [3.34, 0.4 + i * 0.48, 1.5 - i * 0.117], 0.03, HIERRO);
  /* grifo y charco */
  o.palo('metal', [0, 1, 1.4], [0, 1, 2.4], 0.14, HIERRO, 0.14, 9);
  o.palo('metal', [0, 1.05, 2.35], [0, 0.6, 2.35], 0.13, HIERRO, 0.13, 9);
  o.p('liso', new T.TorusGeometry(0.26, 0.05, 6, 14), 0, 1.35, 1.95, ROJO, 0, PI / 2);
  o.p('liso', CIL(0.07, 0.09, 0.6, 8), 0, 0.3, 2.35, '#ffffff');
  o.p('liso', CIL(1.05, 1.1, 0.06, 20), 0.1, 0.03, 2.7, '#ffffff', 0, 0, 0, [1.2, 1, 0.8]);
  o.p('liso', CIL(0.4, 0.42, 0.06, 12), 1.35, 0.03, 3.1, '#ffffff');
  for (const [a, b, k] of [
    [-1.6, 2.9, 1],
    [-2.3, 2.6, 0.85],
  ]) {
    lechera(o, a, b, k);
    o.cil(a, b, 0.36 * k, -1, 1.2);
  }
  o.caja(0, 0, L / 2 + 0.6, R - 0.35, -1, H + R);
}
/** Farol de poste, de madera. De día solo adorna: apenas alumbra. */
function farol(w, x, z, col, i, alto = 2.7) {
  const o = new Obra(w, x, z, PI / 4);
  o.palo('madera', [0, 0, 0], [0, alto, 0], 0.09, MADERA);
  o.palo('madera', [0, alto - 0.15, 0], [0.7, alto - 0.15, 0], 0.05, MADERA);
  o.palo('madera', [0, alto - 0.7, 0], [0.45, alto - 0.15, 0], 0.04, MADERA);
  o.p('metal', CIL(0.05, 0.2, 0.14, 8), 0.62, alto - 0.32, 0, ROJO);
  o.p('luz', CIL(0.11, 0.11, 0.24, 8), 0.62, alto - 0.5, 0, luz('#ffd27a', 3));
  o.p('metal', CIL(0.17, 0.17, 0.06, 8), 0.62, alto - 0.64, 0, ROJO);
  w.cil(x, z, 0.15, o.y - 1, o.y + alto);
  return [col, i];
}
/** Guirnalda de banderines: hoy hay feria. */
let _tri;
const banderines = (w, a, b) => {
  _tri ??= doble(
    new T.BufferGeometry()
      .setAttribute(
        'position',
        new T.Float32BufferAttribute(
          [-0.2, 0, 0, 0.2, 0, 0, 0, -0.42, 0].map((v) => v),
          3,
        ),
      )
      .setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)),
  );
  const n = Math.max(6, Math.round(a.distanceTo(b) / 0.55)),
    g = Math.atan2(-(b.z - a.z), b.x - a.x);
  let p = a;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      q = a.clone().lerp(b, t);
    q.y -= Math.sin(t * PI) * 0.55;
    const l = p.distanceTo(q);
    w.lo.liso.add(
      CIL(0.018, 0.018, 1, 3),
      new T.Matrix4().compose(
        p.clone().lerp(q, 0.5),
        new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), q.clone().sub(p).normalize()),
        v3(1, l, 1),
      ),
      '#ffffff',
    );
    if (i < n) w.lo.tela.add(_tri, M4(q.x, q.y, q.z, g), [ROJO, '#ffd23a', '#ffffff', '#4fa06a'][i % 4]);
    p = q;
  }
};

const VAQUERIA = {
  n: 'La vaquería',
  mez: ['prado', 'prado', 'prado', 'granero', 'granero', 'silos', 'pacas', 'pacas', 'tractor', 'molino', 'huerto', 'casa', 'frutales'],
  tono: [1.02, 1.02, 0.98],
  hito: cisterna,
  sobria: true,
  tinRoca: '#a8a498',
  /* lomas suaves */
  alto: (n, x, z, k, b) =>
    (n.fbm(x * 0.024, z * 0.024, 3) * 1.8 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 1.8) * k + b * (3.5 + n.fbm(x * 0.04, z * 0.04, 3) * 8),
  amb: {
    pisa: 'blando',
    luz: {
      alto: '#4f9be6',
      bajo: '#d9efff',
      niebla: '#cfe6f4',
      dens: 0.0025,
      hc: '#a8c4ff',
      hs: '#5c6a3c',
      hi: 1.2,
      sol: '#fff3d0',
      si: 4.4,
      dir: [-0.3, 0.7, 0.56],
      puntos: 0.5,
      halos: 0.2,
      /* pelusa de diente de león */
      copo: '#ffffff',
      copos: 0.35,
      copoG: 1,
    },
    um: { nieK: 0, loma: 0, surco: 0.55, bomb: 0.5 },
    arrimo: { matas: ['#5c9a3c', '#86c04e'] },
    dibujo: 'hierba',
    suelo: ['#5f9468', '#a5d06c', '#cbe88a', '#8f7364', '#d9b483', '#f0d6a6'],
    polvo: [0.78, 0.68, 0.46],
    humo: [0.9, 0.9, 0.94],
    cajon: ['#c9995e', '#96683c', '#ecd292', '#a8784a'],
  },
  /* caminos de tierra por los pasillos y calvas aquí y allá */
  mancha(n, x, z) {
    const f = (v) => (0.5 - Math.abs(((((v / CELDA + 0.5) % 1) + 1) % 1) - 0.5)) * CELDA,
      d = Math.min(f(x), f(z));
    return clamp(0.86 - d * 0.3, 0, 1) * (0.62 + n.fbm(x * 0.05, z * 0.05 + 3, 3) * 0.75) + n.fbm(x * 0.09 + 50, z * 0.09, 2) * 0.24;
  },
  flora: (sem) => [
    COPA(sem, { alto: 5.6, R: 1.9 }),
    COPA(sem + 1, { alto: 4.8, R: 1.6, col: ['#9fce62', '#86b850'], fruta: '#e8483c' }),
    COPA(sem + 2, { alto: 6.4, R: 1.6, col: ['#7fb855', '#6da648'] }),
  ],
  farola: farol,
  lumbre: lecheras,
  cerca: (w, a, b, c, d) => alLargo(w, a, b, c, d, 5.2, (o, i, l) => valla(o, -l / 2, 0, l / 2, 0)),
  cuerda: { alto: 4, col: MADERA, f: banderines },
  celdas: {
    prado(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      valla(o, -4.6, -4.4, 4.6, -4.4);
      valla(o, -4.6, -4.4, -4.6, 1.6);
      if (r() < 0.5) valla(o, 4.6, -4.4, 4.6, -0.6);
      for (const [a, b] of [
        [-1.8, -1.8],
        [2, -0.6],
        [-0.6, 2.8],
      ])
        if (r() < 0.8) res(J, ...o.en(a + r() - 0.5, b + r() - 0.5), r() * TAU, r);
      /* abrevadero */
      o.p('madera', CAJA(2.2, 0.55, 0.8, 0), 2.6, 0.32, -3.4, MADERA);
      o.p('liso', CAJA(1.9, 0.06, 0.55, 0), 2.6, 0.58, -3.4, '#8fd8e6');
      o.caja(2.6, -3.4, 1.1, 0.4, -1, 0.7);
      flores(o, r, 7);
      cajones(J, ...o.en(3.4, 3.6), r);
    },
    granero(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      granero(J.w, ...o.en(0, -0.6), y, r);
      paca(o, -2.6, -0.05, 4.4, 0.2, PAJA[0]);
      paca(o, -2.4, 0.57, 4.4, -0.15, PAJA[2]);
      o.caja(-2.5, 4.4, 0.7, 0.42, -1, 1.2);
      cajones(J, ...o.en(2.8, 4.7), r);
    },
    silos(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      silos(J.w, x, z, y);
      for (const [a, b] of [
        [-3.4, 2.4],
        [-2.6, 2.7],
        [-3.1, 3.2],
      ]) {
        lechera(o, a, b, 0.9 + r() * 0.2, r() < 0.5 ? ROJO : '#4f86c8');
        o.cil(a, b, 0.36, -1, 1.2);
      }
      cajones(J, ...o.en(1, 2.8), r);
    },
    pacas(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      redonda(o, -3.2, -2.8, 0.2, 1.1);
      redonda(o, -1.2, -3.4, -0.1, 1.1);
      redonda(o, 3.4, -1.6, 1.3, 1.1);
      redonda(o, -3.4, 1.8, 1.7);
      /* pila cuadrada: a la altura justa para cubrirse */
      for (let h = 0; h < 2; h++)
        for (let i = 0; i < 3 - h; i++) paca(o, -0.2 + i * 1.36 + h * 0.68, h * 0.62 - 0.05, 0.2, 0, PAJA[(i + h) % 3]);
      o.caja(1.15, 0.2, 2, 0.4, -1, 1.22);
      o.palo('madera', [3.2, 0, 2.2], [3.6, 1.6, 1.4], 0.035, MADERA);
      for (const s of [-0.12, 0, 0.12]) o.palo('metal', [3.6 + s, 1.6, 1.4], [3.72 + s, 2, 1.2], 0.02, HIERRO);
      flores(o, r, 4);
      cajones(J, ...o.en(-0.6, 3.4), r);
    },
    tractor(J, r, x, z, y) {
      const o = tractor(J.w, x, z - 0.6, y + (r() - 0.5) * 0.6, r);
      /* remolque con la hierba cortada */
      o.p('madera', CAJA(2.4, 0.14, 1.7, 0), -3.4, 0.75, 0, MADERA);
      for (const s of [-1, 1]) {
        o.p('madera', CAJA(2.4, 0.45, 0.1, 0), -3.4, 1, s * 0.85, TABLA);
        o.p('liso', CIL(0.42, 0.42, 0.2, 14), -3.5, 0.42, s * 0.98, '#2b2c33', 0, PI / 2);
      }
      for (let i = 0; i < 7; i++)
        o.p(
          'liso',
          ESF(0.6, 7, 5),
          -4.2 + (i % 4) * 0.55,
          1.15 + (i > 3 ? 0.35 : 0),
          (i % 2 ? 0.3 : -0.3) * (i > 3 ? 0.5 : 1),
          pick2(r, PAJA),
          r() * 3,
          0,
          0,
          [1, 0.6, 1],
        );
      o.palo('metal', [-2.2, 0.7, 0], [-1.4, 0.7, 0], 0.06, HIERRO);
      o.caja(-3.4, 0, 1.25, 0.95, -1, 1.6);
      cajones(J, x + 3.6, z + 3.8, r);
    },
    molino(J, r, x, z, y) {
      const o = molino(J.w, x - 1.2, z - 1.2, y, r);
      if (r() < 0.7) res(J, ...o.en(2.4, 3.2), y + PI, r);
      flores(o, r, 5);
      cajones(J, ...o.en(-2.6, 3.4), r);
    },
    huerto(J, r, x, z, y) {
      const o = huerto(J.w, x, z, y, r);
      cajones(J, ...o.en(3.4, 3.8), r);
      valla(o, -4.7, -4.7, 4.4, -4.7);
    },
    casa(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      casa(J.w, ...o.en(0, -1), y, r);
      cajones(J, ...o.en(4.7, 1.8), r);
    },
    frutales(J, r, x, z) {
      const w = J.w,
        o = new Obra(w, x, z);
      for (const [a, b] of [
        [-3, -3],
        [2.8, -3],
        [-3, 2.6],
      ])
        w.arbol(x + a, z + b, 0.95, 1);
      o.palo('madera', [2, 0, -1.9], [2.7, 3, -2.7], 0.05, TABLA);
      o.palo('madera', [2.5, 0, -1.7], [3.1, 3, -2.6], 0.05, TABLA);
      for (let i = 0; i < 6; i++)
        o.palo('madera', [2.06 + i * 0.12, 0.4 + i * 0.46, -2 - i * 0.12], [2.54 + i * 0.1, 0.4 + i * 0.46, -1.8 - i * 0.14], 0.03, TABLA);
      for (const [a, b] of [
        [0, -2.4],
        [-0.8, -1.5],
      ]) {
        o.p('madera', CIL(0.42, 0.34, 0.5, 12), a, 0.24, b, TABLA);
        for (let i = 0; i < 8; i++)
          o.p(
            'liso',
            ESF(0.13, 7, 5),
            a + Math.sin(i * 2.4) * 0.24 * (i % 2 ? 1 : 0.5),
            0.52,
            b + Math.cos(i * 2.4) * 0.24 * (i % 2 ? 1 : 0.5),
            i % 3 ? '#e8483c' : '#f0a03c',
          );
        o.cil(a, b, 0.4, -1, 0.6);
      }
      if (r() < 0.6) res(J, x + 2.4, z + 1, r() * TAU, r);
      flores(o, r, 6);
      cajones(J, x + 1.2, z + 3.6, r);
    },
  },
};
/** Matas de flores: de adorno, se pasa por encima. */
function flores(o, r, n) {
  for (let i = 0; i < n; i++) {
    const a = (r() - 0.5) * 9.4,
      b = (r() - 0.5) * 9.4,
      c = pick2(r, ['#ffffff', '#ffd23a', '#f58ab0', '#b98af0']);
    for (let k = 0; k < 4; k++) {
      const x = a + (r() - 0.5) * 0.8,
        z = b + (r() - 0.5) * 0.8,
        h = 0.22 + r() * 0.2;
      o.p('liso', CIL(0.02, 0.02, h, 3), x, h / 2, z, '#5f9a48');
      o.p('liso', CIL(0.12, 0.05, 0.06, 5), x, h, z, c);
      o.p('liso', ESF(0.05, 4, 3), x, h + 0.04, z, c === '#ffd23a' ? '#e8873c' : '#ffd23a');
    }
  }
}

export { VACA, VAQUERIA, res };
