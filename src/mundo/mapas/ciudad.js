/** La ciudad: los pasillos son calles, las celdas son manzanas y en la rotonda hay una vaca de bronce. Un barrio normal en diciembre. */
import * as T from 'three';
import { manta } from '../acabado.js';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { CELDA } from '../celdas.js';
import { cajones, luces } from '../piezas.js';
import { lucM } from '../materiales.js';
import { S } from '../../nucleo/audio.js';
import { TAU, clamp, pick2, rng, v3 } from '../../nucleo/util.js';
import { COPA, SECO } from './flora.js';
import { Obra, alLargo } from './obra.js';
import { CUELLO, vaca } from './vaca.js';

const PI = Math.PI,
  LOSA = ['#d3dae6', '#dce2ec', '#cbd3e1'],
  CEMENTO = '#9da2b2',
  HIERRO = '#3c4150',
  CLARO = '#eceff4',
  NIEVE = '#f3f8ff',
  VIDRIO = '#3a4a68',
  PARED = ['#c96f55', '#ecd8b2', '#93b09f', '#e2a99b', '#d9c08a', '#b9a4b8'],
  CHAPA = ['#d9503f', '#e9b43c', '#53ada2', '#f0f1f3', '#e08a55', '#8fae5a'],
  luz = (c, k) => new T.Color(c).multiplyScalar(k),
  CALIDA = luz('#ffc765', 3.8),
  MANCHA = '#2b2830';
/** Lo que suena la alarma de un coche y hasta dónde se oye. */
const COCHE = { dura: 4, oye: 18, cada: 0.42 };

/** Acera de la manzana en la que cae (x, z), a ras: 5 cm, por debajo de los avisos del suelo. */
function acera(w, x, z, col) {
  const o = new Obra(w, Math.round(x / CELDA) * CELDA, Math.round(z / CELDA) * CELDA),
    L = 10;
  (w.aceras ??= []).push([o.x, o.z, L / 2]);
  o.p('piedra', CAJA(L, 0.12, L, 0), 0, -0.01, 0, col || CEMENTO);
  if (!col)
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 4; k++)
        o.p('piedra', CAJA(L / 4 - 0.1, 0.12, L / 4 - 0.1, 0), (i - 1.5) * (L / 4), 0.005, (k - 1.5) * (L / 4), LOSA[(i * 7 + k * 5) % 3]);
  return o;
}
/** Ventana en la pared que mira a `ry`, con el alféizar nevado. */
function ventana(o, a, h, b, ry, r, L = 1, H = 1.3) {
  const s = Math.sin(ry),
    c = Math.cos(ry),
    on = r() < 0.5;
  o.p('liso', CAJA(L + 0.2, H + 0.2, 0.1, 0), a + s * 0.03, h, b + c * 0.03, CLARO, ry);
  o.p(on ? 'luz' : 'liso', CAJA(L, H, 0.06, 0), a + s * 0.07, h, b + c * 0.07, on ? CALIDA : VIDRIO, ry);
  o.p('liso', CAJA(0.07, H, 0.06, 0), a + s * 0.1, h, b + c * 0.1, CLARO, ry);
  o.p('liso', CAJA(L + 0.3, 0.12, 0.26, 0), a + s * 0.14, h - H / 2 - 0.12, b + c * 0.14, NIEVE, ry);
}
/** Lo que vende, en grande y sobre la puerta: una botella, un cruasán, una taza o un regalo. */
function rotulo(o, a, h, b, k) {
  o.p('liso', CAJA(1.5, 1.1, 0.12, 0.03), a, h, b, ['#3f7f6a', '#b5523e', '#5d4a78', '#c9902e'][k]);
  const z = b + 0.1;
  if (k === 0) {
    o.p('liso', CIL(0.2, 0.2, 0.44, 12), a, h - 0.12, z, '#ffffff', 0, 0, 0, [1, 1, 0.4]);
    o.p('liso', CIL(0.09, 0.2, 0.2, 12), a, h + 0.2, z, '#ffffff', 0, 0, 0, [1, 1, 0.4]);
    o.p('liso', CIL(0.11, 0.11, 0.1, 12), a, h + 0.34, z, '#e2553f', 0, 0, 0, [1, 1, 0.5]);
  } else if (k === 1)
    for (let i = -2; i < 3; i++)
      o.p(
        'liso',
        ESF(0.19 - Math.abs(i) * 0.035, 9, 7),
        a + i * 0.19,
        h - 0.1 + Math.abs(i) * -0.05 + 0.1,
        z,
        i % 2 ? '#e8a84a' : '#f2c06a',
        0,
        0,
        i * -0.35,
        [0.8, 1.2, 0.5],
      );
  else if (k === 2) {
    o.p('liso', CIL(0.26, 0.2, 0.36, 12), a - 0.06, h - 0.08, z, '#ffffff', 0, 0, 0, [1, 1, 0.4]);
    o.p('liso', new T.TorusGeometry(0.13, 0.04, 6, 12), a + 0.24, h - 0.06, z, '#ffffff');
    for (const s of [-0.12, 0.04]) o.palo('liso', [a + s, h + 0.16, z], [a + s + 0.05, h + 0.4, z], 0.03, '#ffffff');
  } else {
    o.p('liso', CAJA(0.56, 0.5, 0.1, 0), a, h - 0.08, z, '#ffffff');
    o.p('liso', CAJA(0.12, 0.52, 0.14, 0), a, h - 0.08, z, '#e2553f');
    for (const s of [-1, 1]) o.p('liso', new T.TorusGeometry(0.1, 0.04, 6, 10), a + s * 0.12, h + 0.26, z, '#e2553f');
  }
}
/** Toldo de rayas sobre un escaparate de `L` metros. */
function toldo(o, a, h, b, L, c) {
  const n = Math.max(3, Math.round(L / 0.45));
  for (let i = 0; i < n; i++) {
    const x = a - L / 2 + ((i + 0.5) * L) / n;
    o.p('tela', CAJA(L / n, 0.06, 1.15, 0), x, h, b + 0.5, i % 2 ? c : '#fbf5e6', 0, 0.36);
    o.p('tela', CAJA(L / n, 0.22, 0.05, 0), x, h - 0.3, b + 1.03, i % 2 ? c : '#fbf5e6');
  }
}
/** Casa de dos plantas con tienda abajo. */
function casa(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    L = 8.4,
    A = 6.8,
    H = 5.4,
    c = pick2(r, PARED),
    k = (r() * 4) | 0,
    t = ['#3f8f72', '#c9503c', '#6a4f96', '#d8992e'][k];
  o.p('piedra', CAJA(L, 2.7, A, 0.04), 0, 1.35, 0, '#a7a3ad');
  o.p('piedra', CAJA(L - 0.1, 2.7, A - 0.1, 0.04), 0, 4, 0, c);
  o.p('piedra', CAJA(L + 0.3, 0.2, A + 0.3, 0.04), 0, 2.72, 0, CLARO);
  o.p('piedra', CAJA(L + 0.4, 0.24, A + 0.4, 0.05), 0, H, 0, CLARO);
  /* azotea con su antepecho */
  o.p('piedra', CAJA(L - 0.3, 0.1, A - 0.3, 0), 0, H + 0.14, 0, '#9298aa');
  for (const s of [-1, 1]) {
    o.p('piedra', CAJA(L + 0.1, 0.5, 0.24, 0), 0, H + 0.36, s * (A / 2 - 0.05), c);
    o.p('piedra', CAJA(0.24, 0.5, A + 0.1, 0), s * (L / 2 - 0.05), H + 0.36, 0, c);
  }
  if (r() < 0.5) {
    /* depósito de agua */
    for (const [a, b] of [
      [-2.6, -1.8],
      [-1.4, -1.8],
      [-2.6, -0.6],
      [-1.4, -0.6],
    ])
      o.palo('metal', [a, H + 0.1, b], [a, H + 0.8, b], 0.06, HIERRO);
    o.p('madera', CIL(0.85, 0.85, 1.1, 14), -2, H + 1.3, -1.2, '#b98a5c');
    o.p('madera', CIL(0.05, 0.98, 0.55, 14), -2, H + 2.1, -1.2, HIERRO);
  } else {
    o.p('piedra', CAJA(0.8, 1.2, 0.8, 0.04), -2.4, H + 0.7, -1.4, '#b5654a');
    o.p('manto', manta(0.95, 0.95, 0.22), -2.4, H + 1.35, -1.4, '#fff');
    const [X, Z] = o.en(-2.4, -1.4);
    w.humos.push([X, o.y + H + 1.6, Z]);
  }
  o.p('metal', CAJA(1.2, 0.7, 0.9, 0.05), 2, H + 0.5, -0.8, CLARO);
  o.p('metal', CIL(0.3, 0.3, 0.06, 12), 2, H + 0.88, -0.8, HIERRO);
  /* piso de arriba */
  for (let i = 0; i < 4; i++) ventana(o, -3 + i * 2, 4.05, A / 2 - 0.05, 0, r);
  for (let i = 0; i < 3; i++) ventana(o, -2.6 + i * 2.6, 4.05, -A / 2 + 0.05, PI, r);
  for (const s of [-1, 1]) for (const b of [-1.7, 1.2]) ventana(o, s * (L / 2 - 0.05), 4.05, b, (s * PI) / 2, r);
  for (const s of [-1, 1]) ventana(o, s * (L / 2), 1.6, -0.4, (s * PI) / 2, r, 1.4, 1.2);
  /* escaparate, puerta y toldo */
  o.p('liso', CAJA(5.2, 1.9, 0.12, 0), -1.1, 1.2, A / 2 + 0.02, t);
  o.p('luz', CAJA(4.8, 1.5, 0.08, 0), -1.1, 1.25, A / 2 + 0.06, luz('#ffd384', 2.4));
  for (let i = 0; i < 4; i++) o.p('liso', CAJA(0.09, 1.6, 0.1, 0), -3.5 + i * 1.6, 1.25, A / 2 + 0.09, t);
  for (let i = 0; i < 6; i++)
    o.p(
      'liso',
      CAJA(0.4, 0.3 + r() * 0.35, 0.1, 0),
      -3.1 + i * 0.8,
      0.72,
      A / 2 + 0.1,
      pick2(r, ['#c9503c', '#3f8f72', '#e9b43c', '#fbf5e6']),
    );
  o.p('liso', CAJA(1.3, 2.2, 0.12, 0), 2.7, 1.1, A / 2 + 0.03, t);
  o.p('luz', CAJA(0.9, 1.2, 0.08, 0), 2.7, 1.45, A / 2 + 0.07, CALIDA);
  toldo(o, -1.1, 2.45, A / 2, 5.4, t);
  rotulo(o, 2.7, 3.02, A / 2 + 0.12, k);
  /* luces de fiesta por la cornisa */
  for (let i = 0; i < 13; i++)
    o.p(
      'luz',
      ESF(0.075, 6, 5),
      -L / 2 + 0.2 + i * ((L - 0.4) / 12),
      H - 0.26 - 0.1 * Math.abs(Math.sin((i / 12) * PI * 3)),
      A / 2 + 0.22,
      luz(['#ff5a4a', '#ffd23a', '#5fe08a', '#6fc8ff'][i % 4], 3),
    );
  o.caja(0, 0, L / 2, A / 2, -1, H + 0.6);
}
/** Bar de una planta con su terraza. */
function bar(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    c = pick2(r, PARED);
  o.p('piedra', CAJA(7.4, 2.9, 3.8, 0.05), 0, 1.45, -2.4, c);
  o.p('piedra', CAJA(7.8, 0.24, 4.2, 0.05), 0, 3, -2.4, CLARO);
  o.p('piedra', CAJA(7.1, 0.1, 3.5, 0), 0, 3.14, -2.4, '#9298aa');
  o.p('metal', CAJA(1.4, 0.8, 1, 0.05), -2, 3.5, -2.8, CLARO);
  o.p('luz', CAJA(4.2, 1.3, 0.08, 0), -1.1, 1.4, -0.46, luz('#ffd384', 2.4));
  for (let i = 0; i < 4; i++) o.p('liso', CAJA(0.1, 1.5, 0.12, 0), -3.2 + i * 1.4, 1.4, -0.44, '#6b4433');
  o.p('madera', CAJA(1.2, 2.2, 0.12, 0), 2.4, 1.1, -0.46, '#6b4433');
  o.p('luz', CAJA(0.8, 0.9, 0.08, 0), 2.4, 1.55, -0.42, CALIDA);
  toldo(o, -1.1, 2.5, -0.5, 4.8, '#c9503c');
  rotulo(o, 2.4, 2.95, -0.34, 2);
  o.caja(0, -2.4, 3.7, 1.9, -1, 3.2);
  /* mesas; una sombrilla sí y otra no */
  for (const [a, b, s] of [
    [-2.8, 2, 1],
    [0.2, 2.8, 0],
    [3, 1.8, 1],
  ]) {
    o.p('metal', CIL(0.55, 0.55, 0.06, 12), a, 0.8, b, CLARO);
    o.palo('metal', [a, 0, b], [a, 0.8, b], 0.05, HIERRO);
    for (let i = 0; i < 3; i++) {
      const g = i * 2.1 + a,
        X = a + Math.sin(g) * 0.95,
        Z = b + Math.cos(g) * 0.95;
      o.p('liso', CAJA(0.42, 0.06, 0.42, 0), X, 0.46, Z, '#d8992e', g);
      o.p('liso', CAJA(0.42, 0.5, 0.06, 0), a + Math.sin(g) * 1.15, 0.74, b + Math.cos(g) * 1.15, '#d8992e', g);
      for (const q of [-1, 1]) o.palo('metal', [X + q * 0.17, 0, Z], [X + q * 0.17, 0.45, Z], 0.025, HIERRO);
    }
    if (s) {
      o.palo('metal', [a, 0.8, b], [a, 2.5, b], 0.04, HIERRO);
      for (let i = 0; i < 8; i++) {
        const g = (i / 8) * TAU;
        o.p('tela', new T.ConeGeometry(1.45, 0.6, 3, 1, false, g, TAU / 8), a, 2.45, b, i % 2 ? '#c9503c' : '#fbf5e6');
      }
    } else o.p('liso', CIL(0.09, 0.07, 0.14, 8), a + 0.15, 0.9, b, '#ffffff');
    o.cil(a, b, 0.6, -1, 0.85);
  }
}
/** Coche aparcado. Un golpe hace saltar la alarma: parpadea y pita, y lo oyen los guardias de alrededor. */
function coche(J, x, z, yaw, r, c = pick2(r, CHAPA)) {
  const w = J.w,
    o = new Obra(w, x, z, yaw);
  o.p('liso', CAJA(3.9, 0.6, 1.66, 0.14), 0, 0.62, 0, c);
  o.p('liso', CAJA(2.1, 0.62, 1.44, 0.16), -0.2, 1.16, 0, c);
  o.p('liso', CAJA(1.72, 0.4, 1.5, 0.04), -0.2, 1.17, 0, VIDRIO);
  o.p('liso', CAJA(2.16, 0.4, 1.18, 0.04), -0.2, 1.17, 0, VIDRIO);
  o.p('liso', CAJA(0.1, 0.5, 1.52, 0), -0.25, 1.16, 0, c);
  o.p('manto', manta(1.7, 1.2, 0.22), -0.2, 1.5, 0, '#fff');
  if (r() < 0.6) o.p('manto', manta(0.8, 1.3, 0.16), 1.3, 0.94, 0, '#fff');
  for (const s of [-1, 1]) {
    o.p('metal', CAJA(0.14, 0.2, 1.7, 0.04), s * 1.95, 0.42, 0, '#c9ced8');
    for (const a of [-1.2, 1.2]) {
      o.p('liso', CIL(0.36, 0.36, 0.22, 13), a, 0.36, s * 0.78, '#26272e', 0, PI / 2);
      o.p('liso', CIL(0.18, 0.18, 0.24, 9), a, 0.36, s * 0.78, '#c9ced8', 0, PI / 2);
    }
    o.p('luz', CAJA(0.06, 0.16, 0.3, 0), 1.95, 0.68, s * 0.6, luz('#fff3c8', 1.5));
    o.p('luz', CAJA(0.06, 0.16, 0.26, 0), -1.95, 0.68, s * 0.62, luz('#ff3a2c', 1.4));
  }
  const L = new Lote();
  for (const s of [-1, 1]) for (const a of [-1.97, 1.97]) L.add(CAJA(0.12, 0.2, 0.44, 0), M4(a, 0.68, s * 0.62), luz('#ffa020', 6));
  const m = new T.Mesh(L.geo(), lucM);
  m.position.set(x, o.y, z);
  m.rotation.y = yaw;
  m.visible = false;
  w.esc.add(m);
  const col = o.caja(0, 0, 1.95, 0.83, -1, 1.5),
    d = { p: v3(x, o.y + 0.8, z), r: 1.75, viva: true, col, t: 0, q: 0 };
  d.golpe = () => {
    if (d.t > 0) return false;
    d.t = COCHE.dura;
    d.q = 0;
    S.chapa();
  };
  d.act = (dt) => {
    if (d.t <= 0) return;
    d.t -= dt;
    if ((d.q -= dt) <= 0) {
      d.q = COCHE.cada;
      d.n = !d.n;
      S.claxon(d.n);
      J.oyen(d.p, COCHE.oye);
      if (d.n) J.ono('¡MEEEC!', v3(x, o.y + 1.2, z), 's');
    }
    m.visible = d.t > 0 && d.q > COCHE.cada * 0.5;
  };
  J.vivos.push(d);
  return d;
}
/** Furgoneta de la lechería: piel de vaca y botella en el techo. */
function furgo(w, x, z, yaw) {
  const o = new Obra(w, x, z, yaw);
  o.p('liso', CAJA(3.2, 1.75, 1.8, 0.14), -0.6, 1.3, 0, '#fbfaf5');
  o.p('liso', CAJA(1.5, 1.05, 1.74, 0.16), 1.5, 0.95, 0, '#fbfaf5');
  o.p('liso', CAJA(0.9, 0.62, 1.6, 0.1), 1.15, 1.7, 0, '#fbfaf5');
  o.p('liso', CAJA(0.1, 0.5, 1.4, 0), 1.6, 1.68, 0, VIDRIO, 0, 0, 0.3);
  for (const s of [-1, 1]) {
    o.p('liso', CAJA(0.6, 0.45, 0.06, 0), 1.2, 1.7, s * 0.8, VIDRIO);
    for (const a of [-1.4, 1.45]) {
      o.p('liso', CIL(0.4, 0.4, 0.24, 13), a, 0.4, s * 0.84, '#26272e', 0, PI / 2);
      o.p('liso', CIL(0.2, 0.2, 0.26, 9), a, 0.4, s * 0.84, '#e2553f', 0, PI / 2);
    }
    o.p('luz', CAJA(0.06, 0.2, 0.3, 0), 2.25, 0.85, s * 0.6, luz('#fff3c8', 1.5));
    for (const [a, h, q] of [
      [-1.6, 1.75, 1],
      [-0.5, 1.2, 1.2],
      [0.3, 1.85, 0.7],
      [-1.5, 0.8, 0.6],
    ])
      o.p('liso', ESF(0.4, 9, 6), a, h, s * 0.9, MANCHA, 0, 0, a, [q, q * 0.8, 0.1]);
  }
  o.p('liso', CIL(0.42, 0.42, 1.1, 14), -0.6, 2.75, 0, '#ffffff');
  o.p('liso', CIL(0.2, 0.42, 0.45, 14), -0.6, 3.52, 0, '#ffffff');
  o.p('liso', CIL(0.24, 0.24, 0.24, 12), -0.6, 3.84, 0, '#e2553f');
  o.p('metal', CAJA(4.4, 0.18, 1.7, 0.03), 0, 0.42, 0, HIERRO);
  o.caja(0, 0, 2.25, 0.92, -1, 2.2);
}
/** Autobús en su parada. */
function bus(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('liso', CAJA(8.6, 1.3, 2.2, 0.16), 0, 1.02, -1.6, '#d9503f');
  o.p('liso', CAJA(8.6, 1.25, 2.16, 0.18), 0, 2.2, -1.6, '#fbf5e6');
  o.p('manto', manta(7.8, 1.8, 0.22), 0, 2.86, -1.6, '#fff');
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      o.p(r() < 0.7 ? 'luz' : 'liso', CAJA(1.1, 0.75, 0.08, 0), -3.3 + i * 1.32, 2.15, -1.6 + s * 1.08, luz('#ffd384', 2.2), 0);
  o.p('liso', CAJA(0.08, 0.95, 1.9, 0), 4.3, 2.1, -1.6, VIDRIO);
  o.p('luz', CAJA(0.08, 0.26, 1.2, 0), 4.33, 2.68, -1.6, luz('#ffb347', 3));
  for (const a of [-1.4, 2.6]) {
    o.p('liso', CAJA(1, 1.9, 0.08, 0), a, 1.35, -0.48, '#8a2f28');
    for (const q of [-0.24, 0.24]) o.p('luz', CAJA(0.38, 1.6, 0.06, 0), a + q, 1.4, -0.44, luz('#ffd384', 1.6));
  }
  for (const a of [-2.7, 2.7])
    for (const s of [-1, 1]) {
      o.p('liso', CIL(0.48, 0.48, 0.26, 14), a, 0.48, -1.6 + s * 1.02, '#26272e', 0, PI / 2);
      o.p('liso', CIL(0.22, 0.22, 0.28, 9), a, 0.48, -1.6 + s * 1.02, '#c9ced8', 0, PI / 2);
    }
  for (const s of [-1, 1]) o.p('luz', CAJA(0.08, 0.22, 0.36, 0), 4.32, 0.9, -1.6 + s * 0.8, luz('#fff3c8', 2));
  o.caja(0, -1.6, 4.3, 1.12, -1, 2.9);
  /* marquesina */
  for (const a of [-2.6, 0.6]) o.palo('metal', [a, 0, 3], [a, 2.4, 3], 0.05, HIERRO);
  o.p('liso', CAJA(3.8, 0.1, 1.4, 0), -1, 2.45, 2.6, '#53ada2');
  o.p('manto', manta(3.6, 1.2, 0.19), -1, 2.54, 2.6, '#fff');
  o.p('madera', CAJA(2.6, 0.1, 0.5, 0), -1, 0.5, 2.8, '#b98a5c');
  o.p('luz', CAJA(0.9, 1.5, 0.08, 0), 0.6, 1.25, 2.9, luz('#fff0cf', 1.6), PI / 2);
  o.caja(-1, 3, 1.8, 0.24, -1, 2.4);
}
/** Parque de barrio: césped, bancos y cacharros. */
function parque(J, x, z, yaw, r) {
  const w = J.w,
    o = new Obra(w, x, z, yaw);
  acera(w, x, z, '#c9e0ae');
  o.p('piedra', CAJA(1.5, 0.13, 9.6, 0), -0.4, 0, 0, '#d8c9a8');
  /* tobogán */
  for (const s of [-1, 1]) {
    o.palo('metal', [2.2, 0, -2.6 + s * 0.4], [2.6, 1.9, -2.6 + s * 0.4], 0.05, '#e2553f');
    o.palo('metal', [2.2 + 2.6, 0.1, -2.6 + s * 0.42], [2.7, 2.1, -2.6 + s * 0.42], 0.05, '#e2553f');
  }
  for (let i = 0; i < 5; i++) o.palo('metal', [2.24 + i * 0.08, 0.3 + i * 0.36, -3], [2.24 + i * 0.08, 0.3 + i * 0.36, -2.2], 0.03, CLARO);
  o.p('liso', CAJA(2.8, 0.06, 0.8, 0), 3.72, 0.98, -2.6, '#e9b43c', 0, 0, -0.74);
  o.caja(3.4, -2.6, 1.3, 0.5, -1, 1.4);
  /* columpios */
  for (const a of [-4.2, -1.8]) for (const s of [-1, 1]) o.palo('metal', [a, 0, -2.8 + s * 0.8], [a, 2.3, -2.8], 0.06, '#53ada2');
  o.palo('metal', [-4.3, 2.3, -2.8], [-1.7, 2.3, -2.8], 0.06, '#53ada2');
  for (const a of [-3.6, -2.4]) {
    for (const s of [-1, 1]) o.palo('metal', [a + s * 0.2, 0.55, -2.8 + (a + 3) * 0.3], [a + s * 0.2, 2.3, -2.8], 0.015, HIERRO, 0.015, 3);
    o.p('madera', CAJA(0.5, 0.06, 0.26, 0), a, 0.55, -2.8 + (a + 3) * 0.3, '#e9b43c');
  }
  for (const a of [-4.2, -1.8]) o.caja(a, -2.8, 0.12, 0.7, -1, 1.6);
  for (const b of [1.4, 3.8]) banco(o, 1.1, b, -PI / 2);
  w.arbol(...o.en(-3.2, 2.6), 0.95);
  w.arbol(...o.en(3.6, 2.4), 0.85);
}
function banco(o, a, b, g) {
  const q = new Obra(o.w, ...o.en(a, b), o.yaw + g);
  for (const s of [-0.18, 0, 0.18]) q.p('madera', CAJA(1.8, 0.07, 0.14, 0), 0, 0.5, s, '#b98a5c');
  for (const h of [0.78, 0.98]) q.p('madera', CAJA(1.8, 0.14, 0.06, 0), 0, h, -0.3, '#b98a5c', 0, -0.14);
  for (const s of [-0.7, 0.7]) q.p('metal', CAJA(0.08, 0.5, 0.5, 0), s, 0.25, 0, HIERRO);
  q.caja(0, 0, 0.9, 0.3, -1, 0.95);
}
/** Obra a medio hacer: andamio, hormigonera, palés de ladrillo y conos. */
function zanja(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('piedra', CAJA(6.4, 2.6, 0.4, 0), -0.6, 1.3, -3.4, '#b5654a');
  o.p('piedra', CAJA(0.4, 1.9, 3.4, 0), -3.7, 0.95, -1.6, '#c07a5c');
  for (let i = 0; i < 8; i++)
    o.p('piedra', CAJA(0.7, 0.4, 0.42, 0), -3.4 + i * 0.8, 2.8 + (i % 3) * 0.2, -3.4, i % 2 ? '#c07a5c' : '#b5654a');
  o.caja(-0.6, -3.4, 3.2, 0.24, -1, 2.8);
  o.caja(-3.7, -1.6, 0.24, 1.7, -1, 1.9);
  for (const a of [-2.6, 0, 2.6])
    for (const b of [-2.9, -1.9]) {
      o.palo('metal', [a, 0, b], [a, 3.6, b], 0.045, '#c9ced8');
      o.p('metal', CAJA(0.24, 0.06, 0.24, 0), a, 0.05, b, HIERRO);
      o.cil(a, b, 0.1, -1, 3);
    }
  for (const h of [1.75, 3.3]) {
    o.p('madera', CAJA(5.6, 0.08, 1.1, 0), 0, h, -2.4, '#d8b072');
    o.palo('metal', [-2.7, h + 0.75, -1.9], [2.7, h + 0.75, -1.9], 0.035, '#c9ced8');
  }
  o.palo('metal', [-2.6, 0.1, -1.9], [0, 1.7, -1.9], 0.035, '#c9ced8');
  o.palo('metal', [0, 1.8, -1.9], [2.6, 3.3, -1.9], 0.035, '#c9ced8');
  /* hormigonera */
  o.p('metal', CIL(0.32, 0.62, 0.9, 12), 3.2, 1.05, 0.8, '#e9b43c', 0.3, 0.7);
  o.p('metal', CIL(0.62, 0.36, 0.4, 12), 3.05, 0.72, 0.42, '#e9b43c', 0.3, 0.7);
  for (const s of [-1, 1]) o.palo('metal', [3.2 + s * 0.6, 0, 0.6], [3.1 + s * 0.1, 1, 0.6], 0.06, HIERRO);
  o.cil(3.15, 0.6, 0.7, -1, 1.5);
  /* palé */
  o.p('madera', CAJA(1.5, 0.14, 1.1, 0), -2.2, 0.08, 2.2, '#d8b072');
  for (let h = 0; h < 4; h++)
    for (let i = 0; i < 4; i++)
      o.p('piedra', CAJA(0.34, 0.19, 0.96, 0), -2.72 + i * 0.36, 0.26 + h * 0.21, 2.2, (h + i) % 2 ? '#c07a5c' : '#b5654a');
  o.caja(-2.2, 2.2, 0.75, 0.52, -1, 1.1);
  for (let i = 0; i < 5; i++) cono(o, 0.2 + i * 0.95, 3.4 + (i % 2) * 0.5);
  return r;
}
function cono(o, a, b) {
  o.p('liso', CAJA(0.42, 0.06, 0.42, 0), a, 0.04, b, '#ef7a34');
  o.p('liso', CIL(0.05, 0.17, 0.56, 9), a, 0.34, b, '#ef7a34');
  o.p('liso', CIL(0.09, 0.125, 0.16, 9), a, 0.36, b, '#ffffff', 0, 0, 0, 1.06);
}
/** Media cancha de baloncesto. */
function cancha(w, x, z, yaw) {
  const o = new Obra(w, Math.round(x / CELDA) * CELDA, Math.round(z / CELDA) * CELDA, yaw);
  acera(w, x, z, '#f0c4a4');
  const raya = (a, b, L, A) => o.p('liso', CAJA(L, 0.12, A, 0), a, 0.012, b, '#ffffff');
  raya(0, -4.6, 9.4, 0.12);
  raya(0, 4.6, 9.4, 0.12);
  for (const s of [-1, 1]) {
    raya(s * 4.7, 0, 0.12, 9.2);
    raya(s * 1.3, -2.9, 0.12, 3.4);
  }
  raya(0, -1.2, 2.6, 0.12);
  o.p('liso', new T.RingGeometry(1.2, 1.32, 26).rotateX(-PI / 2), 0, 0.075, -1.2, '#ffffff');
  o.palo('metal', [0, 0, -4.9], [0, 3, -4.7], 0.1, HIERRO);
  o.palo('metal', [0, 2.8, -4.7], [0, 3, -4], 0.07, HIERRO);
  o.p('liso', CAJA(1.9, 1.2, 0.08, 0), 0, 3.3, -3.95, '#ffffff');
  o.p('liso', CAJA(0.7, 0.5, 0.1, 0), 0, 3.1, -3.93, '#e2553f');
  o.p('liso', CAJA(0.56, 0.38, 0.12, 0), 0, 3.1, -3.93, '#ffffff');
  o.p('liso', new T.TorusGeometry(0.3, 0.035, 6, 14).rotateX(PI / 2), 0, 2.85, -3.58, '#ef7a34');
  for (let i = 0; i < 7; i++) {
    const g = (i / 7) * TAU;
    o.palo(
      'liso',
      [Math.sin(g) * 0.29, 2.85, -3.58 + Math.cos(g) * 0.29],
      [Math.sin(g + 0.4) * 0.17, 2.42, -3.58 + Math.cos(g + 0.4) * 0.17],
      0.014,
      '#ffffff',
      0.014,
      3,
    );
  }
  o.cil(0, -4.8, 0.2, -1, 3);
  o.p('liso', ESF(0.2, 11, 8), 2.6, 0.24, 1.6, '#e8873c');
  banco(o, -3.6, 2.2, PI / 2);
  return o;
}
/** Boca de metro. */
function metro(w, x, z, yaw) {
  const o = new Obra(w, x, z, yaw);
  o.p('luz', CAJA(2, 0.1, 3.6, 0), 0, 0.05, -0.6, luz('#0d0f1c', 1));
  for (let i = 0; i < 5; i++)
    o.p('piedra', CAJA(2, 0.1, 0.36, 0), 0, 0.09 - i * 0.004, 1 - i * 0.62, i > 2 ? '#4a4f64' : i ? '#7b8096' : CEMENTO);
  for (const s of [-1, 1]) {
    o.p('piedra', CAJA(0.26, 1, 4, 0.03), s * 1.18, 0.5, -0.6, '#3f8f72');
    o.p('metal', CAJA(0.3, 0.1, 4.1, 0), s * 1.18, 1.05, -0.6, CLARO);
    o.palo('metal', [s * 1.18, 0, 1.4], [s * 1.18, 2.7, 1.4], 0.07, HIERRO);
    o.caja(s * 1.18, -0.6, 0.15, 2, -1, 1.1);
  }
  o.p('piedra', CAJA(2.6, 1, 0.26, 0.03), 0, 0.5, -2.6, '#3f8f72');
  o.caja(0, -2.6, 1.3, 0.15, -1, 1.1);
  o.caja(0, -0.6, 1.1, 1.9, -1, 0.9);
  o.p('luz', CAJA(2.6, 0.55, 0.14, 0), 0, 2.65, 1.4, luz('#fff0cf', 1.7));
  o.p('liso', new T.TorusGeometry(0.42, 0.13, 7, 18), 0, 3.3, 1.4, '#e2553f');
  o.p('liso', CAJA(1.3, 0.22, 0.2, 0), 0, 3.3, 1.42, '#ffffff');
}
/** Quiosco, cabina, buzón, papelera y boca de riego. */
function quiosco(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('madera', CIL(1.6, 1.6, 2.3, 6), -1.4, 1.15, -1.6, '#3f8f72');
  o.p('liso', CIL(0.2, 2.15, 0.8, 6), -1.4, 2.7, -1.6, '#2f6f58');
  o.p('liso', ESF(0.2, 8, 6), -1.4, 3.2, -1.6, '#e9b43c');
  o.p('piedra', CIL(0.2, 1.7, 0.5, 6), -1.4, 2.92, -1.6, NIEVE);
  o.p('luz', CAJA(1.4, 0.9, 0.08, 0), -1.4, 1.55, -0.2, luz('#ffd384', 2.4));
  o.p('madera', CAJA(1.8, 0.1, 0.7, 0), -1.4, 0.98, 0, '#d8b072');
  for (let i = 0; i < 8; i++)
    o.p(
      'liso',
      CAJA(0.34, 0.05, 0.46, 0),
      -2.05 + (i % 4) * 0.42,
      1.05 + ((i / 4) | 0) * 0.05,
      0.02,
      pick2(r, ['#ffffff', '#e2553f', '#e9b43c', '#53ada2']),
      r() * 0.3,
    );
  o.cil(-1.4, -1.6, 1.6, -1, 2.5);
  /* cabina */
  o.p('liso', CAJA(1.1, 2.4, 1.1, 0.06), 2.6, 1.2, -2.4, '#e2553f');
  o.p('liso', CAJA(1.25, 0.24, 1.25, 0.05), 2.6, 2.48, -2.4, '#c23f30');
  for (let i = 0; i < 4; i++)
    o.p(
      'luz',
      CAJA(0.8, 1.7, 0.05, 0),
      2.6 + Math.sin(i * 1.571) * 0.55,
      1.3,
      -2.4 + Math.cos(i * 1.571) * 0.55,
      luz('#ffe2ac', 1.5),
      i * 1.571,
    );
  o.caja(2.6, -2.4, 0.56, 0.56, -1, 2.5);
  /* buzón y boca de riego */
  o.p('liso', CIL(0.32, 0.32, 1.05, 12), 3.2, 0.55, 1.2, '#e9b43c');
  o.p('liso', ESF(0.33, 12, 7), 3.2, 1.08, 1.2, '#e9b43c', 0, 0, 0, [1, 0.6, 1]);
  o.p('liso', CAJA(0.36, 0.06, 0.05, 0), 3.2, 0.9, 1.51, MANCHA);
  o.cil(3.2, 1.2, 0.34, -1, 1.2);
  o.p('liso', CIL(0.16, 0.19, 0.6, 9), -3.6, 0.3, 2.6, '#e2553f');
  o.p('liso', ESF(0.17, 9, 6), -3.6, 0.62, 2.6, '#e2553f');
  o.p('metal', CIL(0.08, 0.08, 0.52, 7), -3.6, 0.42, 2.6, CLARO, 0, 0, PI / 2);
  o.cil(-3.6, 2.6, 0.22, -1, 0.7);
  banco(o, 0.6, 3.4, PI);
}
/** Farola de brazo. */
function farola(w, x, z, col, i, alto = 3.9) {
  /* el brazo, hacia el centro de la calle más cercana */
  const f = (v) => ((((v / CELDA + 0.5) % 1) + 1) % 1) - 0.5,
    a = f(x),
    b = f(z),
    o = new Obra(w, x, z, Math.abs(a) > Math.abs(b) ? (a > 0 ? 0 : PI) : b > 0 ? -PI / 2 : PI / 2),
    c = '#ffcf7a';
  o.p('metal', CIL(0.13, 0.19, 0.5, 8), 0, 0.25, 0, HIERRO);
  o.palo('metal', [0, 0.3, 0], [0, alto, 0], 0.06, HIERRO);
  o.palo('metal', [0, alto - 0.04, 0], [0.5, alto + 0.24, 0], 0.045, HIERRO);
  o.palo('metal', [0.5, alto + 0.24, 0], [1.1, alto + 0.18, 0], 0.045, HIERRO);
  o.p('metal', CAJA(0.7, 0.14, 0.32, 0.03), 1.25, alto + 0.17, 0, HIERRO);
  o.p('luz', CAJA(0.52, 0.06, 0.24, 0), 1.25, alto + 0.08, 0, luz(c, 6));
  o.p('manto', manta(0.66, 0.3, 0.13), 1.25, alto + 0.27, 0, '#fff');
  const [X, Z] = o.en(1.25, 0);
  if (i) w.luzP(X, o.y + alto - 0.1, Z, c, i, 15);
  w.corona(X, o.y + alto, Z, c, 2.4, 0.4);
  w.cil(x, z, 0.15, o.y - 1, o.y + alto);
  return col;
}
/** La rotonda, con la estatua de quien levantó el barrio. */
function rotonda(w) {
  const o = new Obra(w, 0, 0, PI / 4);
  o.p('piedra', CIL(5.6, 5.6, 0.1, 34), 0, 0, 0, LOSA[1]);
  for (let i = 0; i < 20; i++) {
    if (i % 5 === 0) continue;
    const g = (i / 20) * TAU + PI / 4,
      a = Math.sin(g) * 4.7,
      b = Math.cos(g) * 4.7;
    o.p('liso', CAJA(1.5, 0.75, 0.75, 0.16), a, 0.38, b, i % 2 ? '#6a9660' : '#5c8855', g);
    o.p('manto', manta(1.2, 0.6, 0.19), a, 0.78, b, '#fff', g);
    o.caja(a, b, 0.75, 0.38, -1, 0.8, g);
  }
  o.p('piedra', CAJA(4.2, 0.4, 3.4, 0.06), 0, 0.2, 0, '#e6e2d8');
  o.p('piedra', CAJA(3.3, 1.5, 2.5, 0.06), 0, 1.1, 0, '#f3eee2');
  o.p('piedra', CAJA(3.7, 0.24, 2.9, 0.06), 0, 1.95, 0, '#e6e2d8');
  o.p('metal', CAJA(1.3, 0.7, 0.08, 0.02), 0, 1.15, 1.28, '#f0c878');
  o.p('liso', CIL(0.11, 0.11, 0.26, 10), 0, 1.08, 1.35, '#fff6dc', 0, 0, 0, [1, 1, 0.4]);
  o.p('liso', CIL(0.05, 0.11, 0.12, 10), 0, 1.27, 1.35, '#fff6dc', 0, 0, 0, [1, 1, 0.4]);
  o.caja(0, 0, 2.1, 1.7, -1, 2.1);
  /* de manos, como los generales, y de perfil a la cámara */
  const [cu, ca] = vaca(3, { todo: '#ffd98c' }),
    K = 1.8,
    [x, z] = o.en(0.75, 0),
    M = M4(x, o.y + 2.05, z, -PI / 4 + 0.35, -0.66, 0, K, K, K).multiply(M4(0, 0, 0.6));
  w.lo.liso.add(cu, M, '#fff');
  w.lo.liso.add(ca, M.clone().multiply(M4(...CUELLO, 0, 0.5)), '#fff');
  o.caja(0, 0, 1.4, 0.9, 2, 5.5);
  for (const [a, b] of [
    [-1.8, 1.4],
    [1.8, 1.4],
  ])
    o.p('luz', CIL(0.14, 0.18, 0.16, 9), a, 0.5, b, luz('#ffe2ac', 5));
  const [X, Z] = o.en(0, 3.8);
  w.luzP(X, o.y + 2.6, Z, '#ffd9a0', 9, 9);
}
/** Edificio de fondo: solo se ve por encima del muro. */
function fondo(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    H = 7 + r() * 3.5,
    c = pick2(r, PARED);
  o.p('piedra', CAJA(11.5, H + 2, 6, 0.05), 0, H / 2 - 1, 0, c);
  o.p('piedra', CAJA(12, 0.3, 6.5, 0.06), 0, H, 0, CLARO);
  o.p('manto', manta(11, 5.5, 0.32), 0, H + 0.2, 0, '#fff');
  for (let i = 0; i < 5; i++) for (let h = 2.6; h < H - 1; h += 2.3) ventana(o, -4.4 + i * 2.2, h, 3, 0, r, 1.1, 1.4);
  if (r() < 0.6) {
    o.p('madera', CIL(1, 1, 1.4, 12), 2.4, H + 1.6, -0.6, '#b98a5c');
    o.p('madera', CIL(0.05, 1.15, 0.7, 12), 2.4, H + 2.6, -0.6, HIERRO);
  }
  o.caja(0, 0, 5.9, 3.1, -3, H);
}

const CIUDAD = {
  n: 'La ciudad',
  mez: ['casa', 'casa', 'casa', 'bar', 'aparca', 'aparca', 'bus', 'parque', 'obra', 'cancha', 'quiosco', 'metro'],
  tono: [1, 0.98, 1],
  hito: rotonda,
  nevado: true,
  tinRoca: '#8d92a4',
  /* llana: con cuestas, aceras y rayas se levantarían del suelo */
  alto: (n, x, z, k, b) => b * (1.5 + n.fbm(x * 0.05, z * 0.05, 3) * 3),
  amb: {
    pisa: 'duro',
    luz: {
      alto: '#5f7fd0',
      bajo: '#f3c6a2',
      niebla: '#b3bddb',
      hc: '#93a4e8',
      hs: '#56496e',
      hi: 1.1,
      sol: '#ffe0b4',
      si: 4.3,
      dir: [-0.5, 0.58, 0.52],
      puntos: 0.9,
      halos: 0.4,
      copos: 0.75,
    },
    um: { nieK: 0.5, loma: 0, surco: 0.3 },
    arrimo: [0.26, 0.7, 1],
    dibujo: 'asfalto',
    suelo: ['#5b638e', '#949bb3', '#bbc0d0', '#7d98de', '#dce8fb', '#ffffff'],
    polvo: [0.86, 0.88, 0.94],
    humo: [0.5, 0.5, 0.58],
  },
  /* nieve sucia arrimada a los bordillos y en montones */
  mancha(n, x, z) {
    const f = (v) => Math.abs(((((v / CELDA + 0.5) % 1) + 1) % 1) - 0.5) * CELDA,
      d = Math.max(f(x), f(z));
    return 0.16 + n.fbm(x * 0.07 + 30, z * 0.07, 3) * 0.75 + 0.3 * clamp(1 - Math.abs(d - 5.2) / 0.9, 0, 1);
  },
  flora: (sem) => [
    SECO(sem, { alto: 5.6, grueso: 0.2, col: '#6b5548', punta: '#86705f', encima: '#eef4ff', tuerce: 0.46 }),
    COPA(sem + 1, { alto: 5.4, R: 1.7, col: ['#6f9a68', '#5f8a5c'], encima: '#eef4ff' }),
    COPA(sem + 2, { alto: 4.6, R: 1.4, col: ['#7ba06a', '#6a9060'], encima: '#eef4ff' }),
  ],
  farola,
  cerca(w, x0, z0, x1, z1) {
    const lejos = z0 === z1 ? z0 < 0 : x0 < 0,
      r = rng((x0 * 7 + z1 * 3) | 0);
    if (!lejos)
      /* del lado de la cámara, bajo: que no tape */
      return alLargo(w, x0, z0, x1, z1, 2.6, (o, i, l) => {
        o.p('piedra', CAJA(l - 0.14, 0.4, 0.62, 0.04), 0, 0.2, 0, CLARO);
        o.p('piedra', CAJA(l - 0.14, 0.62, 0.32, 0.04), 0, 0.7, 0, i % 2 ? '#e2553f' : CLARO);
        o.p('manto', manta(l - 0.3, 0.26, 0.13), 0, 1.04, 0, '#fff');
      });
    alLargo(w, x0, z0, x1, z1, 3.5, (o, i, l) => {
      o.p('piedra', CAJA(l, 2.3, 0.36, 0), 0, 1.15, 0, i % 3 ? '#b8705a' : '#c27d64');
      o.p('manto', manta(l, 0.5, 0.22), 0, 2.36, 0, '#fff');
      o.p('piedra', CAJA(0.5, 2.7, 0.5, 0.04), -l / 2, 1.35, 0, '#a7a3ad');
      for (let k = 0; k < 5; k++) o.p('piedra', CAJA(0.5, 0.18, 0.4, 0), -1.2 + r() * 2.4, 0.4 + r() * 1.6, 0, '#a05c48');
    });
    const v = z0 === z1;
    for (let i = 0; i < 8; i++) {
      const q = -46 + i * 13.2 + (r() - 0.5) * 1.4;
      fondo(w, v ? q : x0 - 6.4, v ? z0 - 6.4 : q, v ? 0 : PI / 2, r);
    }
  },
  cuerda: { alto: 4.4, col: HIERRO, f: (w, a, b) => luces(w, a, b, 0.4) },
  celdas: {
    casa(J, r, x, z, y) {
      const o = acera(J.w, x, z);
      casa(J.w, o.x + (r() - 0.5) * 0.8, o.z - 0.5, y, r);
    },
    bar(J, r, x, z, y) {
      const o = acera(J.w, x, z);
      bar(J.w, o.x, o.z, y, r);
      cajones(J, ...new Obra(J.w, o.x, o.z, y).en(-4.3, 4.3), r);
    },
    aparca(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y),
        n = r() < 0.35 ? 1 : -1;
      for (let i = -2; i < 3; i++) o.p('liso', CAJA(0.12, 0.05, 4.6, 0), i * 2.4, 0.005, -1.4, '#ffffff');
      for (let i = 0; i < 4; i++) {
        const a = -3.6 + i * 2.4;
        if (i === n) furgo(J.w, ...o.en(a, -1.3), y + PI / 2);
        else if (r() < 0.72) coche(J, ...o.en(a, -1.4 + (r() - 0.5) * 0.5), y + (r() < 0.5 ? 1 : -1) * (PI / 2) + (r() - 0.5) * 0.1, r);
      }
      cajones(J, ...o.en(-2.6, 3.6), r);
      if (r() < 0.6) for (let i = 0; i < 3; i++) cono(o, 1 + i * 0.9, 3.4 + (i % 2) * 0.4);
    },
    bus(J, r, x, z, y) {
      const o = acera(J.w, x, z);
      bus(J.w, o.x, o.z, y, r);
      cajones(J, ...new Obra(J.w, o.x, o.z, y).en(3, 2.6), r);
    },
    parque(J, r, x, z, y) {
      parque(J, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(-0.4, -0.6), r);
    },
    obra(J, r, x, z, y) {
      zanja(J.w, x, z, y, r);
      cajones(J, ...new Obra(J.w, x, z, y).en(0.6, 1), r);
    },
    cancha(J, r, x, z, y) {
      const o = cancha(J.w, x, z, y);
      cajones(J, ...o.en(3.4, 3.4), r);
      coche(J, ...o.en(-7.25 + 1.2, -1), y + PI / 2, r);
    },
    quiosco(J, r, x, z, y) {
      const o = acera(J.w, x, z);
      quiosco(J.w, o.x, o.z, y, r);
      cajones(J, ...new Obra(J.w, o.x, o.z, y).en(-1.4, 1.8), r);
    },
    metro(J, r, x, z, y) {
      const o = acera(J.w, x, z);
      metro(J.w, o.x, o.z - 0.6, y);
      const q = new Obra(J.w, o.x, o.z, y);
      J.w.arbol(...q.en(3.6, -2.6), 0.9);
      banco(q, -3.6, 0, PI / 2);
      cajones(J, ...q.en(3, 2.8), r);
    },
  },
  /** Rayas de las calles, aceras de las celdas vacías y semáforos. */
  remata(J, r, cel, cruces) {
    const w = J.w,
      o = new Obra(w, 0, 0);
    for (const c of cel) if (c.u && (c.i !== 3 || c.k !== 3)) acera(w, c.x, c.z);
    for (let i = 0; i < 6; i++) {
      const k = (i - 2.5) * CELDA;
      for (let s = -50; s <= 50; s += 2.9) {
        const f = Math.abs(((((s / CELDA) % 1) + 1) % 1) - 0.5) * CELDA;
        if (f < 3.4) continue;
        o.p('liso', CAJA(0.14, 0.04, 1.3, 0), k, 0.005, s, '#f4f6fb');
        o.p('liso', CAJA(1.3, 0.04, 0.14, 0), s, 0.005, k, '#f4f6fb');
      }
    }
    /* los que se ponen en verde a la vez son una sola malla: tres para toda la ciudad */
    const F = [new Lote(), new Lote(), new Lote()];
    let n = 0;
    for (const [x, z] of cruces) {
      if (r() < 0.45) {
        const v = r() < 0.5,
          e = r() < 0.5 ? -3.1 : 3.1;
        for (let i = 0; i < 6; i++) {
          const q = -1.75 + i * 0.7;
          o.p('liso', CAJA(v ? 0.4 : 1.7, 0.04, v ? 1.7 : 0.4, 0), x + (v ? q : e), 0.007, z + (v ? e : q), '#f4f6fb');
        }
      }
      if (n >= 14 || r() < 0.4 || !w.libre(x - 2.9, z - 2.9, 0.5)) continue;
      n++;
      const s = new Obra(w, x - 2.9, z - 2.9, PI / 4),
        fa = n % 2;
      s.palo('metal', [0, 0, 0], [0, 3.1, 0], 0.06, HIERRO);
      s.p('liso', CAJA(0.42, 1.1, 0.34, 0.05), 0, 3.3, 0, '#2c2f3a');
      s.p('piedra', CAJA(0.44, 0.08, 0.36, 0), 0, 3.9, 0, NIEVE);
      s.cil(0, 0, 0.14, -1, 3);
      ['#ff4030', '#ffb020', '#46e07c'].forEach((c, i) => {
        const [X, Z] = s.en(0, 0.18);
        s.p('liso', CIL(0.115, 0.115, 0.05, 10), 0, 3.64 - i * 0.33, 0.16, '#4a4f60', 0, PI / 2);
        const m = M4(X, s.y + 3.64 - i * 0.33, Z, PI / 4, PI / 2);
        if (i === 1) F[2].add(CIL(0.12, 0.12, 0.08, 10), m, luz(c, 4));
        else F[(i ? 1 : 0) ^ fa].add(CIL(0.12, 0.12, 0.08, 10), m, luz(c, 4));
      });
    }
    if (!n) return;
    const M = F.map((L) => {
      const m = new T.Mesh(L.geo(), lucM);
      w.esc.add(m);
      return m;
    });
    w.vivo.push((t) => {
      const q = t % 12;
      M[0].visible = q < 5;
      M[1].visible = q >= 6 && q < 11;
      M[2].visible = !M[0].visible && !M[1].visible;
    });
  },
};

export { CIUDAD, COCHE, coche };
