/** El castillo embrujado: murallas a medio caer, lápidas, calabazas y fantasmas que van a lo suyo. Siempre es de noche. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { cajones } from '../piezas.js';
import { lucM } from '../materiales.js';
import { TAU, clamp, pick2, rng } from '../../nucleo/util.js';
import { lamina } from '../acabado.js';
import { SECO } from './flora.js';
import { Obra, alLargo, cable } from './obra.js';

const PI = Math.PI,
  PIEDRA = ['#b5a98c', '#a59a80', '#c2b699', '#9b917a'],
  OSCURA = '#8b8069',
  HIERRO = '#2a2733',
  MADERA = '#5b4238',
  MUSGO = '#6f8a5c',
  /** Luz de las velas y luz de lo que no debería estar encendido. */
  VELA = '#ffb347',
  ESPIRITU = '#7dffb0',
  luz = (c, k) => new T.Color(c).multiplyScalar(k);

/** Muralla de sillares con almenas, rota donde diga `alto(t)`. */
function muralla(o, a0, b0, a1, b1, r, alto, gr = 0.8) {
  const l = Math.hypot(a1 - a0, b1 - b0),
    n = Math.max(1, Math.round(l / 1.15)),
    g = Math.atan2(-(b1 - b0), a1 - a0);
  let max = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      H = Math.max(0.5, alto(t) + (r() - 0.5) * 0.5),
      a = a0 + (a1 - a0) * t,
      b = b0 + (b1 - b0) * t;
    max = Math.max(max, H);
    for (let h = 0, f = 0; h < H; h += 0.62, f++) {
      const q = Math.min(0.62, H - h);
      o.p(
        'piedra',
        CAJA(1.15, 0.6, gr, 0.05),
        a + (f % 2 ? 0.02 : -0.02),
        h + q / 2,
        b,
        pick2(r, PIEDRA),
        g,
        0,
        h + 0.62 >= H ? (r() - 0.5) * 0.12 : 0,
        [l / n / 1.15, q / 0.62, 1 + (f % 2) * 0.05],
      );
    }
    /* almena sí, almena no, donde queda entera */
    if (H > 2.7 && i % 2) o.p('piedra', CAJA(0.8, 0.6, gr * 1.1, 0.05), a, H + 0.3, b, pick2(r, PIEDRA), g);
  }
  o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, gr / 2, -1, max, g);
}
/** Escombro al pie de lo que se ha caído. */
function escombro(o, a, b, r, n = 7, R = 1.4) {
  for (let i = 0; i < n; i++) {
    const q = 0.25 + r() * 0.45,
      k = r() * TAU,
      d = R * Math.sqrt(r());
    o.p(
      'piedra',
      CAJA(0.8, 0.6, 0.6, 0.05),
      a + Math.cos(k) * d,
      q * 0.3,
      b + Math.sin(k) * d,
      pick2(r, PIEDRA),
      r() * 3,
      r(),
      r(),
      q * 1.5,
    );
  }
}
/** Arco apuntado de dos pilares. Se pasa por debajo. */
function arco(o, a, b, g, r) {
  const c = Math.cos(g),
    s = Math.sin(g),
    P = (u, h, k = 0) => [a + u * c + k * s, h, b - u * s + k * c];
  for (const k of [-1, 1]) {
    for (let h = 0; h < 4; h++) {
      const [x, y, z] = P(k * 1.75, 0.35 + h * 0.62);
      o.p('piedra', CAJA(0.8, 0.6, 0.9, 0.05), x, y, z, pick2(r, PIEDRA), g);
    }
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5,
        [x, y, z] = P(k * 1.75 * Math.cos((t * PI) / 2.05), 2.75 + 1.75 * Math.sin((t * PI) / 2.2));
      o.p('piedra', CAJA(0.62, 0.66, 0.86, 0.05), x, y, z, pick2(r, PIEDRA), g, 0, k * (t * 1.25));
    }
    const [x, , z] = P(k * 1.75, 0);
    o.caja(x, z, 0.42, 0.46, -1, 3, g);
  }
  o.p('piedra', CAJA(0.5, 0.9, 1, 0.05), ...P(0, 4.6), OSCURA, g);
}
/** Lápidas en filas, cada una a su manera, con alguna vela y una fosa abierta. */
function tumbas(J, x, z, y, r) {
  const o = new Obra(J.w, x, z, y);
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 3; k++) {
      if (i === 1 && k === 1) continue;
      const a = -3.6 + i * 3.4 + (r() - 0.5) * 0.7,
        b = -3.4 + k * 3 + (r() - 0.5) * 0.6,
        q = r(),
        c = pick2(r, PIEDRA),
        la = (r() - 0.5) * 0.24;
      o.p('piedra', CAJA(1.2, 0.18, 1.9, 0.05), a, 0.06, b + 0.8, OSCURA, 0, 0.02);
      if (q < 0.55) {
        o.p('piedra', CAJA(0.92, 1, 0.24, 0.04), a, 0.5, b, c, 0, la, la);
        o.p('piedra', CIL(0.46, 0.46, 0.24, 14), a - la * 0.9, 1, b + la * 0.9, c, 0, PI / 2 + la, la);
      } else if (q < 0.85) {
        o.p('piedra', CAJA(0.26, 1.7, 0.24, 0.04), a, 0.85, b, c, 0, la, la);
        o.p('piedra', CAJA(1, 0.26, 0.24, 0.04), a - la, 1.2, b, c, 0, la, la);
      } else {
        o.p('piedra', CAJA(0.7, 0.5, 0.7, 0.05), a, 0.25, b, c);
        o.p('piedra', CIL(0.12, 0.3, 1.5, 4), a, 1.2, b, c, PI / 4);
      }
      o.cil(a, b, 0.46, -1, 1.25);
      if (r() < 0.3) vela(o, a + 0.5, b + 0.5, r);
    }
  o.p('luz', CAJA(1.1, 0.04, 2, 0.01), -0.2, 0.04, -0.2, luz('#0b0814', 0.6));
  for (const [a, b, l, g] of [
    [-0.85, -0.2, 2.2, PI / 2],
    [0.45, -0.2, 2.2, PI / 2],
    [-0.2, -1.3, 1.4, 0],
    [-0.2, 0.9, 1.4, 0],
  ])
    o.p('piedra', CAJA(l, 0.22, 0.24, 0.05), a, 0.08, b, MUSGO, g);
  o.palo('madera', [1.15, 0, 0.5], [1.5, 1.5, 0.35], 0.035, MADERA);
}
/** Vela gorda con su charco de cera. */
function vela(o, a, b, r) {
  const h = 0.18 + r() * 0.22;
  o.p('liso', CIL(0.07, 0.09, h, 7), a, h / 2, b, '#efe3c4');
  o.p('luz', CIL(0.012, 0.045, 0.16, 5), a, h + 0.08, b, luz(VELA, 6));
}
/** Calabaza con cara. `k`: tamaño. */
function calabaza(o, a, b, k, r, g = PI / 4) {
  const [x, z] = o.en(a, b),
    q = new Obra(o.w, x, z, g + (r() - 0.5) * 0.7, k);
  for (let i = 0; i < 7; i++) {
    const n = (i / 7) * TAU;
    q.p('liso', ESF(0.3, 7, 6), Math.sin(n) * 0.2, 0.33, Math.cos(n) * 0.2, i % 2 ? '#f0862a' : '#de7420', n, 0, 0, [0.82, 1.08, 1]);
  }
  q.palo('liso', [0, 0.6, 0], [0.09, 0.84, -0.03], 0.055, '#5c7a3a', 0.035);
  for (const s of [-1, 1])
    q.p('luz', new T.ConeGeometry(0.085, 0.13, 3), s * 0.15, 0.44, 0.475, luz('#ffd23a', 4.5), 0, 0.1, 0, [1, 1, 0.3]);
  for (let i = -2; i < 3; i++)
    q.p(
      'luz',
      CAJA(0.075, 0.07, 0.03, 0),
      i * 0.085,
      0.22 + Math.abs(i) * 0.03 + (i % 2 ? 0.02 : 0),
      0.488 - Math.abs(i) * 0.014,
      luz('#ffd23a', 4.5),
    );
  if (k > 0.8) q.cil(0, 0, 0.44, -1, 0.75);
}
/** Torreón redondo, abierto por arriba. */
function torreon(w, x, z, yaw, r, R = 2.9, H = 5) {
  const o = new Obra(w, x, z, yaw),
    n = Math.round((R * TAU) / 1.2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      h0 = H * (0.62 + 0.38 * clamp(0.5 + Math.sin(a + 0.6) * 0.75 + (r() - 0.5) * 0.2, 0, 1));
    for (let h = 0, f = 0; h < h0; h += 0.66, f++) {
      const g = a + (f % 2 ? PI / n : 0);
      o.p('piedra', CAJA(1.24, 0.64, 0.62, 0.05), Math.sin(g) * R, h + 0.32, Math.cos(g) * R, pick2(r, PIEDRA), g);
    }
  }
  /* saeteras encendidas y puerta */
  for (const [g, h] of [
    [0.75, 2.9],
    [-0.5, 3.4],
    [2.4, 2.7],
    [3.9, 3.2],
  ]) {
    o.p('luz', CAJA(0.22, 0.95, 0.06, 0.01), Math.sin(g) * (R + 0.33), h, Math.cos(g) * (R + 0.33), luz(ESPIRITU, 2.2), g);
    o.p('piedra', CAJA(0.5, 0.18, 0.24, 0.03), Math.sin(g) * (R + 0.32), h - 0.6, Math.cos(g) * (R + 0.32), OSCURA, g);
  }
  o.p('madera', CAJA(1.3, 2, 0.14, 0.03), Math.sin(0.2) * (R + 0.3), 1, Math.cos(0.2) * (R + 0.3), MADERA, 0.2);
  for (const h of [0.5, 1.5])
    o.p('metal', CAJA(1.34, 0.12, 0.18, 0.02), Math.sin(0.2) * (R + 0.3), h, Math.cos(0.2) * (R + 0.3), HIERRO, 0.2);
  /* hiedra */
  for (let i = 0; i < 16; i++) {
    const g = -1.6 + r() * 1.3,
      h = r() * H * 0.62;
    o.p('liso', ESF(0.3, 6, 4), Math.sin(g) * (R + 0.3), h, Math.cos(g) * (R + 0.3), i % 2 ? MUSGO : '#577048', g, 0, 0, [1.3, 1, 0.4]);
  }
  o.cil(0, 0, R + 0.32, -1, H * 0.8);
  escombro(o, -R - 0.8, R * 0.6, r, 6, 0.9);
  return o;
}
/** Mausoleo con columnas y algo encendido dentro. */
function mausoleo(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('piedra', CAJA(5.4, 0.36, 6, 0.06), 0, 0.12, 0, OSCURA);
  o.p('piedra', CAJA(4.2, 2.7, 4.2, 0.06), 0, 1.6, -0.5, PIEDRA[0]);
  for (const a of [-1.75, -0.75, 0.75, 1.75]) {
    o.p('piedra', CIL(0.2, 0.24, 2.6, 10), a, 1.55, 2.25, PIEDRA[2]);
    for (const h of [0.35, 2.75]) o.p('piedra', CAJA(0.6, 0.2, 0.6, 0.04), a, h, 2.25, PIEDRA[1]);
  }
  o.p('piedra', CAJA(4.9, 0.35, 5.6, 0.06), 0, 3, 0, PIEDRA[1]);
  const s = new T.Shape();
  s.moveTo(-2.6, 0);
  s.lineTo(2.6, 0);
  s.lineTo(0, 1.35);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: 5.7, bevelEnabled: false }).translate(0, 0, -2.85);
  o.p('piedra', g, 0, 3.15, 0, PIEDRA[3]);
  o.p('luz', CAJA(1.2, 2.1, 0.06, 0.01), 0, 1.3, 1.62, luz(ESPIRITU, 1.3));
  for (let i = 0; i < 4; i++) o.palo('metal', [-0.45 + i * 0.3, 0.3, 1.7], [-0.45 + i * 0.3, 2.35, 1.7], 0.03, HIERRO);
  o.p('luz', ESF(0.24, 9, 7), 0, 3.75, 2.88, luz(ESPIRITU, 2), 0, 0, 0, [1, 1, 0.3]);
  w.corona(...(([a, b]) => [a, o.y + 1.6, b])(o.en(0, 2)), ESPIRITU, 3, 0.4);
  o.caja(0, -0.5, 2.15, 2.15, -1, 4);
  for (const a of [-1.75, -0.75, 0.75, 1.75]) o.cil(a, 2.25, 0.26, -1, 3);
  vela(o, -1.25, 2.5, r);
  vela(o, 1.3, 2.6, r);
}
/** Candelabro de hierro: la farola de aquí. Uno de cada tres arde en verde. */
function candelabro(w, x, z, col, i, alto = 2.7) {
  const o = new Obra(w, x, z, 0.78),
    c = (Math.abs(x * 7 + z * 13) | 0) % 3 === 0 ? ESPIRITU : VELA;
  for (let k = 0; k < 3; k++) o.palo('metal', [Math.sin(k * 2.1) * 0.4, 0, Math.cos(k * 2.1) * 0.4], [0, 0.45, 0], 0.045, HIERRO);
  o.palo('metal', [0, 0.35, 0], [0, alto, 0], 0.05, HIERRO);
  o.palo('metal', [-0.55, alto - 0.35, 0], [0.55, alto - 0.35, 0], 0.04, HIERRO);
  for (const [a, h] of [
    [-0.55, -0.32],
    [0, 0.02],
    [0.55, -0.32],
  ]) {
    o.p('metal', CIL(0.12, 0.06, 0.09, 8), a, alto + h, 0, HIERRO);
    o.p('liso', CIL(0.06, 0.07, 0.24, 7), a, alto + h + 0.15, 0, '#efe3c4');
    o.p('luz', CIL(0.015, 0.075, 0.26, 6), a, alto + h + 0.4, 0, luz(c, 6));
  }
  if (i) w.luzP(x, o.y + alto + 0.4, z, c, i, 15);
  w.corona(x, o.y + alto + 0.35, z, c, 2.8, 0.45);
  w.cil(x, z, 0.14, o.y - 1, o.y + alto);
}
let _fa;
/** Sábana con ojos: se mece por encima de las tumbas. Va marcado como luz y sin sombra: no se confunde con un guardia. */
const fantasma = () => {
  if (_fa) return _fa;
  const L = new Lote(),
    c = luz('#d4ffe6', 3.5);
  L.add(ESF(0.42, 12, 8), M4(0, 0.5, 0, 0, 0, 0, 1, 1.1, 1), c);
  L.add(CIL(0.42, 0.56, 0.9, 12), M4(0, 0.02, 0), c);
  for (let i = 0; i < 6; i++)
    L.add(new T.ConeGeometry(0.2, 0.42, 6), M4(Math.sin((i / 6) * TAU) * 0.38, -0.58, Math.cos((i / 6) * TAU) * 0.38, 0, PI), c);
  for (const s of [-1, 1]) {
    L.add(ESF(0.085, 8, 6), M4(s * 0.15, 0.55, 0.38, 0, 0, 0, 1, 1.5, 0.5), luz('#0a0712', 1));
    L.add(ESF(0.13, 7, 5), M4(s * 0.5, 0.12, 0.2, 0, 0, s * 0.6, 1, 1.8, 1), c);
  }
  L.add(ESF(0.08, 8, 6), M4(0, 0.3, 0.42, 0, 0, 0, 1, 1.4, 0.5), luz('#0a0712', 1));
  _fa = L.geo();
  return _fa;
};
/**
 * Paño colgado, con sus pliegues y el bajo en pico. `pico`: lo que baja de más el centro; negativo, sube. `z`, `y`, `x`: dónde va cosido sobre
 * otro paño, para que siga los mismos pliegues.
 */
const pendon = (an, al, pico, z = 0, y = 0, x = 0) =>
  lamina(10, 7, (u, v) => {
    const X = x + (u - 0.5) * an,
      Y = y + v * al + (1 - Math.abs(u * 2 - 1)) * pico * (pico < 0 ? 1 - v : v);
    return [X, -Y, z + Math.sin(X * 11 + 0.6) * 0.045 * Math.min(1, 0.25 + Y * 0.4) + 0.05 * Math.sin(Y * 1.1)];
  });
/** El torreón del homenaje: lo más alto que queda en pie, con el trono al pie y nadie sentado. */
function homenaje(w, r) {
  const o = torreon(w, 0, 0, 0, r, 3.9, 7.4);
  for (const g of [0.79, 0.45, 1.13]) {
    const centro = g === 0.79,
      en = (r) => [Math.sin(g) * r, 5.7, Math.cos(g) * r],
      [a, h, b] = en(4.45);
    o.p('tela', pendon(1.05, 3.1, 0.75), a, h, b, centro ? '#b0407c' : '#7d6aa8', g);
    o.p('tela', pendon(0.66, 0.16, 0, 0.03, 2.5), a, h, b, '#d9b45a', g);
    o.p('tela', pendon(0.66, 0.1, 0, 0.03, 0.4), a, h, b, '#d9b45a', g);
    /* la cara de la casa: dos cuernos y un pico */
    o.p('tela', pendon(0.5, 0.05, 0.5, 0.035, 1.2), a, h, b, '#2a1f33', g);
    for (const s of [-1, 1]) o.p('tela', pendon(0.13, 0.02, -0.42, 0.035, 1.2, s * 0.22), a, h, b, '#2a1f33', g);
    const [c, d, e] = en(4.5);
    o.p('madera', CIL(0.05, 0.05, 1.35, 7), c, d + 0.02, e, '#3b2a22', g, 0, PI / 2);
  }
  const t = new Obra(w, 4.1, 4.1, PI / 4);
  t.p('piedra', CAJA(3, 0.24, 2.4, 0.05), 0, 0.12, 0, OSCURA);
  t.p('piedra', CAJA(1.3, 0.6, 1.1, 0.05), 0, 0.5, 0, PIEDRA[1]);
  t.p('piedra', CAJA(1.4, 2.4, 0.3, 0.05), 0, 1.4, -0.5, PIEDRA[0]);
  for (const s of [-1, 1]) {
    t.p('piedra', CAJA(0.26, 0.6, 1.1, 0.05), s * 0.62, 1, 0, PIEDRA[2]);
    t.p('piedra', CIL(0.03, 0.18, 0.7, 5), s * 0.58, 2.9, -0.5, PIEDRA[2]);
    calabaza(t, s * 1.9, 0.4, 1.15, r);
  }
  t.p('tela', CAJA(1, 0.14, 0.8, 0.05), 0, 0.85, 0.05, '#b0407c');
  t.caja(0, -0.1, 0.75, 0.75, -1, 2.5);
}
/** Pilar con gárgola: de uno a otro cuelgan los trapos. */
const trapos = (w, a, b) => {
  const r = rng(((a.x * 13 + b.z * 7) | 0) + 5);
  cable(w, a, b, 0.6, HIERRO, 0.03, (p, i, n) => {
    if (i === n || i % 2) return;
    const h = 0.5 + r() * 0.5;
    w.lo.tela.add(
      CAJA(0.5, 1, 0.03, 0),
      M4(p.x, p.y - h / 2, p.z, Math.atan2(-(b.z - a.z), b.x - a.x), 0, (r() - 0.5) * 0.2, 1, h, 1),
      pick2(r, ['#b0407c', '#7d6aa8', '#8b8069']),
    );
  });
};

const CASTILLO = {
  n: 'El castillo embrujado',
  mez: ['muros', 'muros', 'tumbas', 'tumbas', 'torreon', 'mausoleo', 'calabazas', 'patio', 'secos'],
  tono: [0.98, 0.95, 1.06],
  hito: homenaje,
  sobria: true,
  tinRoca: '#77748f',
  amb: {
    pisa: 'blando',
    luz: {
      alto: '#120a33',
      bajo: '#4a2f86',
      niebla: '#3a3070',
      dens: 0.005,
      hc: '#b4b0e6',
      hs: '#4a3a62',
      hi: 1.1,
      sol: '#e8f2ff',
      si: 4.1,
      dir: [-0.4, 0.62, 0.58],
      estr: 1,
      puntos: 1.5,
      halos: 0.9,
      copo: '#9dffc4',
      copos: 0.5,
      copoG: 1.5,
    },
    /* musgo en vez de nieve encima de las cosas */
    um: { nie: '#93b878', nieK: 0.42, loma: 0, surco: 1.1, bomb: 0.7 },
    arrimo: [0.2, 0.55],
    dibujo: 'losas',
    suelo: ['#5a5698', '#9db3a6', '#cfe0bd', '#5f5796', '#bfb4cf', '#e6def0'],
    polvo: [0.5, 0.48, 0.66],
    humo: [0.4, 0.36, 0.6],
    cajon: ['#6b4a3c', '#4a3230', '#9dbb7e', '#573c34'],
  },
  /* las calles, empedradas */
  mancha(n, x, z) {
    const f = (v) => Math.abs(((((v / 14.5 + 0.5) % 1) + 1) % 1) - 0.5) * 14.5,
      d = Math.min(7.25 - f(x), 7.25 - f(z));
    return clamp(0.95 - d * 0.34, 0, 1) * (0.62 + n.fbm(x * 0.06, z * 0.06 + 9, 3) * 0.9);
  },
  flora: (sem) =>
    [0, 1, 2].map((i) =>
      SECO(sem + i, {
        alto: [6, 7.4, 5][i],
        grueso: 0.32,
        col: '#3a3046',
        punta: '#4c405a',
        tuerce: 0.72,
        encima: i === 2 ? '#7c9a63' : null,
      }),
    ),
  farola: candelabro,
  cerca: (w, a, b, c, d) =>
    alLargo(w, a, b, c, d, 10.6, (o, i, l) => {
      const r = rng((o.x * 31 + o.z * 17) | 0),
        k = r() * TAU;
      muralla(o, -l / 2, 0, l / 2, 0, r, (t) => 2.5 + 0.9 * Math.sin(t * 5 + k), 0.9);
    }),
  cuerda: { alto: 4.4, col: OSCURA, f: trapos },
  celdas: {
    muros(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      muralla(o, -4.6, -3.2, -1.9, -3.2, r, (t) => 3.6 - t * 0.6);
      arco(o, 0.3, -3.2, 0, r);
      muralla(o, 2.5, -3.2, 4.8, -3.2, r, (t) => 3.2 - t * 2);
      muralla(o, -4.6, -2.6, -4.6, 3.4, r, (t) => 3.4 - t * 2.3);
      escombro(o, 4.6, -1.4, r);
      escombro(o, -3.4, 3.9, r, 5, 1);
      cajones(J, ...o.en(-2.2, 0.4), r);
      if (r() < 0.6) calabaza(o, 2.6, 2.6, 1, r);
    },
    tumbas(J, r, x, z, y) {
      tumbas(J, x, z, y, r);
      if (r() < 0.5) cajones(J, x + 5, z + 4.6, r);
    },
    torreon(J, r, x, z, y) {
      const o = torreon(J.w, x - 0.6, z - 0.6, y, r);
      cajones(J, ...o.en(0.2, 5.4), r);
    },
    mausoleo(J, r, x, z, y) {
      mausoleo(J.w, x, z - 0.6, y, r);
      J.w.arbol(...new Obra(J.w, x, z, y).en(4.6, -3), 0.9);
    },
    calabazas(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      /* carro volcado con la cosecha por el suelo */
      o.p('madera', CAJA(2.8, 0.14, 1.7, 0.03), -1.6, 0.75, -1.4, MADERA, 0.4, 0, 0.42);
      for (const s of [-1, 1])
        o.p(
          'madera',
          CAJA(2.8, 0.5, 0.1, 0.02),
          ...((q) => [q[0], 0.98, q[1]])([-1.6 + s * 0.33, -1.4 + s * 0.78]),
          '#6b4e40',
          0.4,
          0,
          0.42,
        );
      o.p('madera', new T.TorusGeometry(0.62, 0.08, 6, 14), -2.3, 0.62, -0.2, MADERA, 0.4);
      for (let i = 0; i < 3; i++) o.p('madera', CAJA(1.2, 0.08, 0.06, 0.01), -2.3, 0.62, -0.2, MADERA, 0.4, 0, (i / 3) * PI);
      o.caja(-1.6, -1.4, 1.4, 0.95, -1, 1.3, 0.4);
      for (const [a, b, k] of [
        [0.6, 0.4, 1.3],
        [1.7, -0.5, 0.95],
        [1.4, 1.7, 1.05],
        [-0.4, 1.9, 0.75],
        [2.9, 0.7, 1.5],
        [3.4, -1.4, 0.7],
        [0.2, -3.3, 1.1],
      ])
        calabaza(o, a + (r() - 0.5) * 0.4, b + (r() - 0.5) * 0.4, k, r);
      cajones(J, ...o.en(-3, 3.2), r);
      /* espantapájaros */
      o.palo('madera', [3.6, 0, 3.4], [3.6, 2.2, 3.4], 0.06, MADERA);
      o.palo('madera', [2.7, 1.55, 3.4], [4.5, 1.65, 3.4], 0.05, MADERA);
      o.p('tela', CAJA(0.7, 0.9, 0.3, 0.08), 3.6, 1.3, 3.4, '#6b3f6a');
      for (const s of [-1, 1]) o.p('tela', CAJA(0.6, 0.24, 0.26, 0.05), 3.6 + s * 0.6, 1.58, 3.4, '#6b3f6a', 0, 0, s * -0.1);
      const q = new Obra(J.w, ...o.en(3.6, 3.4), PI / 4, 0.75);
      q.y += 1.75;
      for (let i = 0; i < 7; i++)
        q.p(
          'liso',
          ESF(0.3, 7, 6),
          Math.sin((i / 7) * TAU) * 0.2,
          0.33,
          Math.cos((i / 7) * TAU) * 0.2,
          i % 2 ? '#f0862a' : '#de7420',
          (i / 7) * TAU,
          0,
          0,
          [0.82, 1.08, 1],
        );
      q.p('tela', new T.ConeGeometry(0.42, 0.7, 8), 0, 0.95, 0, HIERRO, 0, -0.12);
      q.p('tela', CIL(0.72, 0.76, 0.06, 12), 0, 0.64, 0, HIERRO, 0, -0.12);
      for (const s of [-1, 1])
        q.p('luz', new T.ConeGeometry(0.085, 0.13, 3), s * 0.15, 0.4, 0.48, luz('#ffd23a', 4.5), 0, 0, 0, [1, 1, 0.3]);
      o.cil(3.6, 3.4, 0.3, -1, 2.4);
    },
    patio(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      /* pozo */
      for (let i = 0; i < 12; i++)
        for (const h of [0.2, 0.55])
          o.p(
            'piedra',
            CAJA(0.62, 0.36, 0.4, 0.04),
            Math.sin((i / 12) * TAU + h) * 1.1,
            h,
            Math.cos((i / 12) * TAU + h) * 1.1,
            pick2(r, PIEDRA),
            (i / 12) * TAU + h,
          );
      o.p('luz', CIL(0.95, 0.95, 0.04, 14), 0, 0.5, 0, luz(ESPIRITU, 1.1));
      for (const s of [-1, 1]) o.palo('madera', [s * 1.15, 0.5, 0], [s * 1.05, 2.5, 0], 0.08, MADERA);
      o.palo('madera', [-1.3, 2.4, 0], [1.3, 2.4, 0], 0.07, MADERA);
      for (const s of [-1, 1]) o.p('madera', CAJA(3, 0.1, 1.2, 0.02), 0, 2.75, s * 0.48, '#6b4e40', 0, s * 0.7);
      o.cil(0, 0, 1.35, -1, 0.8);
      muralla(o, -4.8, 3.9, -1.4, 3.9, r, () => 1.1, 0.6);
      muralla(o, 1.6, -4.4, 4.8, -4.4, r, (t) => 2.6 * t + 0.6);
      cajones(J, ...o.en(3.4, 1.4), r);
      cajones(J, ...o.en(-3.6, -2.4), r);
      vela(o, 1.5, 1.3, r);
    },
    secos(J, r, x, z) {
      const w = J.w;
      w.arbol(x - 2.4, z - 0.8, 1.15);
      w.arbol(x + 2.8, z - 2.6, 1);
      w.arbol(x + 1, z + 3.4, 0.85);
      w.roca(x + 3, z + 1.8, 0.9);
      const o = new Obra(w, x, z);
      for (let i = 0; i < 5; i++) o.p('liso', ESF(0.24, 8, 5), -3.6 + r() * 2, 0.26, 2 + r() * 2.4, '#c23a5a', 0, 0, 0, [1.2, 0.6, 1.2]);
      cajones(J, x - 0.6, z - 4.2, r);
    },
  },
  /** Fantasmas: flotan de tumba en tumba por encima de las cabezas. Ni pegan ni reciben. */
  remata(J, r, cel) {
    const w = J.w;
    for (let i = 0; i < 9; i++) {
      const c = pick2(r, cel),
        m = new T.Mesh(fantasma(), lucM),
        R = 3 + r() * 5,
        v = (0.12 + r() * 0.14) * (r() < 0.5 ? 1 : -1),
        f = r() * TAU,
        s = 0.75 + r() * 0.5;
      m.userData.comun = true;
      m.scale.setScalar(s);
      w.esc.add(m);
      w.vivo.push((t) => {
        const a = f + t * v,
          x = c.x + Math.cos(a) * R,
          z = c.z + Math.sin(a) * R;
        m.position.set(x, w.h(x, z) + 3.5 + Math.sin(t * 1.3 + f) * 0.35, z);
        /* de cara a la cámara, que está arriba y en la esquina */
        m.rotation.set(-0.45 + 0.12 * Math.sin(t * 0.9 + f), PI / 4 + 0.4 * Math.sin(a * 2), 0.16 * Math.sin(t * 1.1 + f), 'YXZ');
      });
    }
  },
};

export { CASTILLO };
