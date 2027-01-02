/** El campo de tanques: barro, cráteres, trincheras y chatarra de una guerra vieja. */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../geo.js';
import { bidon, cajones, tienda, torre } from '../piezas.js';
import { TAU, pick2, rng, v3 } from '../../nucleo/util.js';
import { SECO } from './flora.js';
import { Obra, alLargo, cable } from './obra.js';

const OLIVA = ['#93a45a', '#a79a5c', '#7f9b78', '#b09a72'],
  HIERRO = '#2f2d30',
  OXIDO = '#b0673a',
  MADERA = '#5a4230',
  SACO = ['#b3a893', '#a39a88', '#bdb3a0'],
  HORMI = '#8f8c86',
  PI = Math.PI;
/** Casco visto de lado, con el morro en cuña. */
const casco = (() => {
  let g;
  return () => {
    if (g) return g;
    const s = new T.Shape();
    for (const [i, [x, y]] of [
      [-2.95, 0.62],
      [-2.7, 1.42],
      [1.75, 1.42],
      [3.05, 0.86],
      [2.7, 0.42],
      [-2.6, 0.42],
    ].entries())
      i ? s.lineTo(x, y) : s.moveTo(x, y);
    g = new T.ExtrudeGeometry(s, { depth: 2.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 });
    return g.translate(0, 0, -1.05);
  };
})();
/**
 * Tanque. `roto`: 0, parado sin más; 1, con la torreta ladeada y una oruga suelta; 2, volada y en el suelo.
 * Se cruza por detrás o por delante, nunca por encima: tapa los disparos hasta la torreta.
 */
function tanque(w, x, z, yaw, r, { roto = (r() * 3) | 0, col = pick2(r, OLIVA), k = 1 } = {}) {
  const o = new Obra(w, x, z, yaw, k),
    osc = '#1d1b20';
  for (const s of [-1, 1]) {
    const falta = roto && s === (r() < 0.5 ? 1 : -1);
    o.p('metal', CAJA(5.3, 0.62, 0.5, 0.1), 0, 0.5, s * 1.36, osc);
    for (let i = 0; i < 6; i++) {
      if (falta && i === 1 + ((r() * 4) | 0)) continue;
      o.p('metal', CIL(0.37, 0.37, 0.16, 12), -2.15 + i * 0.86, 0.4, s * 1.62, '#4b4844', 0, PI / 2);
      o.p('metal', CIL(0.15, 0.15, 0.2, 8), -2.15 + i * 0.86, 0.4, s * 1.64, OXIDO, 0, PI / 2);
    }
    for (const a of [-2.75, 2.75]) o.p('metal', CIL(0.3, 0.3, 0.2, 10), a, 0.66, s * 1.6, '#4b4844', 0, PI / 2);
    /* oruga: por abajo, por arriba y en las puntas. La rota, tirada al lado */
    const n = 17;
    for (let i = 0; i < n; i++) {
      const a = -2.7 + (i / (n - 1)) * 5.4;
      o.p('metal', CAJA(0.25, 0.07, 0.68, 0.01), a, 0.05, s * 1.42, HIERRO);
      if (!falta) o.p('metal', CAJA(0.25, 0.07, 0.68, 0.01), a, 0.98 - 0.03 * Math.sin(i * 1.3), s * 1.42, HIERRO);
      else
        o.p(
          'metal',
          CAJA(0.25, 0.07, 0.68, 0.01),
          a * 0.7 + 1.2,
          0.06 + 0.03 * (i % 2),
          s * (2.35 + 0.12 * Math.sin(i * 0.8)),
          HIERRO,
          0.12 * i,
        );
    }
    if (!falta)
      for (const e of [-1, 1])
        for (const [q, h, g] of [
          [0.12, 0.26, 1.1],
          [0.25, 0.52, 1.5],
          [0.14, 0.8, 2.1],
        ])
          o.p('metal', CAJA(0.25, 0.07, 0.68, 0.01), e * (2.88 + q), h, s * 1.42, HIERRO, 0, 0, e * g);
    o.p('metal', CAJA(5.7, 0.06, 0.74, 0.01), -0.05, 1.08, s * 1.4, col);
    o.p('metal', CAJA(0.9, 0.3, 0.5, 0.05), -1.7, 1.26, s * 1.42, col);
    if (r() < 0.7) o.p('madera', CIL(0.05, 0.05, 1.7, 6), 0.4, 1.17, s * 1.5, MADERA, 0, 0, PI / 2);
  }
  o.p('metal', casco(), 0, 0, 0, col);
  /* faro, escotillas, rejilla del motor y ruedas de repuesto en el morro */
  o.p('metal', CIL(0.14, 0.11, 0.16, 9), 2.35, 1.22, 0.72, HIERRO, 0, 0, -PI / 2);
  o.p('metal', CIL(0.3, 0.3, 0.07, 12), 1.3, 1.5, -0.55, col);
  for (let i = 0; i < 5; i++) o.p('metal', CAJA(0.08, 0.05, 1.5, 0.01), -2.35 + i * 0.22, 1.5, 0, HIERRO);
  o.p('metal', CIL(0.32, 0.32, 0.14, 12), 2.42, 1.1, -0.3, '#4b4844', 0, 0, -1.12);
  o.caja(0, 0, 2.85, 1.72, -1, 1.45);
  /* torreta */
  const dy = roto === 2 ? 0 : 1.48,
    [ta, tb, tr] = roto === 2 ? [-1.3, 3.1, 0.42] : roto ? [-0.35, 0.18, 0.16] : [-0.2, 0, 0],
    gi = roto === 2 ? r() * TAU : (r() - 0.5) * (roto ? 2 : 0.8),
    [tx, tz] = o.en(ta, tb),
    t = new Obra(w, tx, tz, yaw + gi, k);
  t.y = o.y + dy * k;
  t.p('metal', CIL(0.98, 1.22, 0.74, 9), 0, 0.36, 0, col, 0.3, 0, tr);
  t.p('metal', CAJA(0.9, 0.5, 1.1, 0.08), -0.95, 0.42, 0, col, 0, 0, tr);
  t.p('metal', CAJA(0.42, 0.52, 0.8, 0.08), 1, 0.36 + tr, 0, col, 0, 0, tr);
  t.p('metal', CIL(0.34, 0.38, 0.24, 11), -0.35, 0.84, 0.36, col, 0, 0, tr);
  t.p('metal', CIL(0.3, 0.3, 0.06, 11), -0.68, 1.05, 0.36, HIERRO, 0, 0, tr + 1.1);
  const caida = roto ? 0.1 + r() * 0.12 : -0.08;
  t.palo('metal', [1.1, 0.38 + tr, 0], [3.3, 0.38 + tr - caida * 2.2, 0], 0.13, col, 0.1, 9);
  t.palo('metal', [3.2, 0.38 + tr - caida * 2.1, 0], [3.62, 0.38 + tr - caida * 2.5, 0], 0.17, HIERRO, 0.17, 9);
  t.palo('liso', [-1.2, 0.7, -0.4], [-1.35, 2, -0.5], 0.012, '#111');
  /* una raya blanca y un número: el mismo ejército de ninguna parte */
  t.p('liso', CAJA(0.5, 0.09, 1.13, 0.01), -0.95, 0.5, 0, '#d8d2c0', 0, 0, tr);
  if (roto === 2) {
    o.p('luz', CIL(0.92, 0.92, 0.04, 14), -0.2, 1.48, 0, new T.Color(0.012, 0.01, 0.02));
    t.cil(0, 0, 1.1, -1, 0.95);
    w.humos.push([...o.en(-0.2, 0).flatMap((q, i) => (i ? [o.y + 1.8 * k, q] : [q]))]);
  } else o.cil(-0.2, 0, 1.1, -1, 2.25);
  return o;
}
/** Muro de sacos: tapa a la altura del pecho y deja tirar por encima. */
function sacos(o, a0, b0, a1, b1, r, filas = 3) {
  const l = Math.hypot(a1 - a0, b1 - b0),
    n = Math.max(2, Math.round(l / 0.62)),
    g = Math.atan2(-(b1 - b0), a1 - a0);
  for (let f = 0; f < filas; f++)
    for (let i = 0; i < n - (f % 2); i++) {
      const t = (i + 0.5 + (f % 2) * 0.5) / n;
      o.p(
        'tela',
        SACA(),
        a0 + (a1 - a0) * t,
        0.15 + f * 0.27,
        b0 + (b1 - b0) * t,
        pick2(r, SACO),
        g + (r() - 0.5) * 0.16,
        0,
        (r() - 0.5) * 0.08,
      );
    }
  o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, 0.26, -1, filas * 0.27 + 0.05, g);
}
let _sa;
const SACA = () => (_sa ??= new T.SphereGeometry(0.5, 7, 4).rotateZ(PI / 2).scale(0.72, 0.33, 0.47));
/** Erizo contra tanques: tres vigas cruzadas. */
function erizo(w, x, z, r) {
  const o = new Obra(w, x, z, r() * TAU);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU,
      c = Math.cos(a) * 0.72,
      s = Math.sin(a) * 0.72;
    for (const k of [-0.06, 0.06]) {
      o.palo('metal', [c + k, -0.05, s], [-c + k, 1.35, -s], 0.085, i ? OXIDO : '#6d4a34', 0.085, 4);
    }
  }
  o.cil(0, 0, 0.55, -1, 1.2);
}
/** Alambre de espino entre estacas. */
function espino(o, a0, b0, a1, b1) {
  const l = Math.hypot(a1 - a0, b1 - b0),
    n = Math.max(1, Math.round(l / 1.7)),
    g = Math.atan2(-(b1 - b0), a1 - a0),
    A = (t) => [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t];
  for (let i = 0; i <= n; i++) {
    const [a, b] = A(i / n);
    o.palo('madera', [a - 0.35, 0, b - 0.35], [a + 0.3, 1.25, b + 0.3], 0.05, MADERA);
    o.palo('madera', [a + 0.35, 0, b - 0.35], [a - 0.3, 1.25, b + 0.3], 0.05, MADERA);
  }
  const m = Math.round(l / 0.55);
  for (let i = 0; i < m; i++) {
    const [a, b] = A((i + 0.5) / m);
    o.p('metal', ARO(), a, 0.62 + 0.05 * Math.sin(i * 2.1), b, i % 3 ? '#56504c' : OXIDO, g + 0.5 * (i % 2 ? 1 : -1));
  }
  o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, 0.36, -1, 1, g);
}
let _ar;
const ARO = () => (_ar ??= new T.TorusGeometry(0.44, 0.017, 3, 9).rotateY(PI / 2));
/** Búnker medio enterrado, con la luz encendida en la tronera. */
function bunker(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw);
  o.p('piedra', CAJA(6.4, 2.1, 5, 0.25), 0, 0.95, 0, HORMI);
  o.p('piedra', CAJA(7, 0.5, 5.6, 0.18), 0, 2.15, 0, '#9d9a92');
  o.p('piedra', CAJA(3.4, 0.4, 2.6, 0.15), -0.6, 2.55, -0.4, HORMI);
  /* tronera al frente y puerta al lado */
  o.p('luz', CAJA(3.4, 0.3, 0.06, 0.01), 0, 1.35, 2.5, new T.Color(2.6, 1.3, 0.35));
  o.p('piedra', CAJA(3.9, 0.22, 0.5, 0.05), 0, 1.65, 2.6, '#7d7a75');
  o.p('piedra', CAJA(3.9, 0.22, 0.5, 0.05), 0, 1.05, 2.6, '#7d7a75');
  o.p('metal', CAJA(0.08, 1.7, 1.1, 0.02), 3.22, 0.85, -0.9, OXIDO);
  for (const h of [0.4, 0.85, 1.3]) o.p('metal', CAJA(0.12, 0.09, 1.12, 0.01), 3.25, h, -0.9, HIERRO);
  o.palo('metal', [-2.2, 2.4, -1.6], [-2.2, 3.5, -1.6], 0.1, HIERRO);
  o.p('metal', CIL(0.2, 0.2, 0.16, 8), -2.2, 3.55, -1.6, HIERRO);
  w.humos.push([...o.en(-2.2, -1.6).flatMap((q, i) => (i ? [o.y + 3.8, q] : [q]))]);
  for (let i = 0; i < 5; i++) o.p('liso', CAJA(0.03, 0.5 + r() * 0.9, 0.02, 0), -2.6 + r() * 5.2, 1.4, 2.515, '#5e5a57');
  o.caja(0, 0, 3.4, 2.65, -1, 2.4);
  sacos(o, -3.4, 3.9, -0.7, 4.3, r);
  sacos(o, 0.9, 4.3, 3.5, 3.8, r);
}
/** Lo que queda de una granja: dos paredes de ladrillo a medio caer, una viga y escombro. */
function ruina(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    LAD = ['#9a5c46', '#8a5240', '#a96a50'],
    muro = (a0, b0, a1, b1, alto, vent) => {
      const l = Math.hypot(a1 - a0, b1 - b0),
        n = Math.round(l / 0.62),
        g = Math.atan2(-(b1 - b0), a1 - a0);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          H = Math.max(0.6, alto(t) + (r() - 0.5) * 0.45);
        for (let h = 0; h < H; h += 0.42) {
          if (vent && Math.abs(t - vent) < 0.12 && h > 0.8 && h < 2) continue;
          o.p(
            'piedra',
            CAJA(0.64, 0.4, 0.34, 0.03),
            a0 + (a1 - a0) * t,
            h + 0.21,
            b0 + (b1 - b0) * t,
            pick2(r, LAD),
            g,
            0,
            h > H - 0.4 ? (r() - 0.5) * 0.3 : 0,
          );
        }
      }
      o.caja((a0 + a1) / 2, (b0 + b1) / 2, l / 2, 0.2, -1, 2.2, g);
    };
  o.p('piedra', CAJA(7.4, 0.16, 5.8, 0.04), 0, 0.02, 0, '#7f7872');
  muro(-3.5, -2.7, 3.5, -2.7, (t) => 3.4 - t * 2.2, 0.42);
  muro(-3.5, -2.7, -3.5, 2.6, (t) => 3.4 - t * 1.5, 0.55);
  o.palo('madera', [-3.4, 3, -2.2], [1.4, 0.2, 1.4], 0.13, MADERA);
  o.palo('madera', [-3.2, 2.2, 1], [0.2, 0.15, 2.8], 0.11, '#4a3426');
  for (let i = 0; i < 16; i++) {
    const q = 0.22 + r() * 0.4;
    o.p('piedra', CAJA(q * 1.5, q, q, 0.04), -2.4 + r() * 5, q * 0.35, -2 + r() * 3.6, pick2(r, LAD), r() * 3, r() * 0.8, r() * 0.8);
  }
  o.cil(-1.6, -1.2, 0.8, -1, 0.7);
}
/** Cañón de campaña, detrás de su parapeto. */
function canon(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    c = pick2(r, OLIVA);
  for (const s of [-1, 1]) {
    o.p('metal', new T.TorusGeometry(0.52, 0.09, 6, 16), 0, 0.6, s * 0.95, HIERRO);
    for (let i = 0; i < 4; i++) o.p('madera', CAJA(1, 0.07, 0.07, 0.01), 0, 0.6, s * 0.95, MADERA, 0, 0, (i / 4) * PI);
    o.palo('metal', [-0.1, 0.62, s * 0.35], [-3, 0.1, s * 1.1], 0.09, c);
  }
  o.palo('metal', [0, 0.6, -1], [0, 0.6, 1], 0.07, HIERRO);
  o.p('metal', CAJA(0.08, 1.3, 2.1, 0.02), 0.45, 1.05, 0, c, 0, 0, 0.18);
  o.palo('metal', [-1, 0.95, 0], [3, 1.5, 0], 0.16, c, 0.1, 9);
  o.palo('metal', [-1.2, 0.93, 0], [-0.6, 1.0, 0], 0.22, HIERRO, 0.22, 9);
  o.p('metal', CIL(0.15, 0.15, 0.34, 9), 3.05, 1.5, 0, HIERRO, 0, 0, -PI / 2 + 0.14);
  o.caja(0.1, 0, 0.75, 1.1, -1, 1.6);
  o.caja(-1.6, 0, 1.2, 0.5, -1, 0.75);
  for (let i = 0; i < 6; i++)
    o.p('metal', CIL(0.07, 0.07, 0.5, 8), -1.9 + (i % 3) * 0.2, 0.1 + ((i / 3) | 0) * 0.16, 1.9, '#c79a3e', 0, PI / 2);
  sacos(o, 1.9, -2.2, 2.3, -0.5, r);
  sacos(o, 2.3, 0.5, 1.9, 2.2, r);
}
/** Camión quemado, con la lona en los huesos. */
function camion(w, x, z, yaw, r) {
  const o = new Obra(w, x, z, yaw),
    c = pick2(r, ['#a88f68', '#93a45a', '#b0673a']);
  o.p('metal', CAJA(5.6, 0.22, 1.7, 0.04), 0, 0.72, 0, HIERRO);
  for (const [a, b] of [
    [1.9, 1],
    [1.9, -1],
    [-1, 1],
    [-1, -1],
    [-2, 1],
  ])
    o.p('metal', CIL(0.45, 0.45, 0.28, 12), a, 0.44, b, '#232126', 0, PI / 2);
  o.p('metal', CAJA(1.5, 0.75, 1.7, 0.12), 2.2, 1.16, 0, c);
  for (let i = 0; i < 5; i++) o.p('metal', CAJA(0.04, 0.55, 0.12, 0.01), 2.97, 1.12, -0.6 + i * 0.3, HIERRO);
  o.p('metal', CAJA(1.2, 1.35, 1.9, 0.08), 0.85, 1.5, 0, c);
  o.p('luz', CAJA(0.04, 0.55, 1.5, 0.01), 1.47, 1.8, 0, new T.Color(0.02, 0.02, 0.04));
  for (const s of [-1, 1]) o.p('luz', CAJA(0.7, 0.5, 0.04, 0.01), 0.85, 1.8, s * 0.96, new T.Color(0.02, 0.02, 0.04));
  o.p('madera', CAJA(3.1, 0.12, 2, 0.02), -1.35, 0.95, 0, MADERA);
  for (const s of [-1, 1]) o.p('madera', CAJA(3.1, 0.5, 0.08, 0.02), -1.35, 1.25, s, '#6a4c36');
  for (let i = 0; i < 4; i++) o.p('metal', ARCO(), -2.7 + i * 0.9, 1.4, 0, OXIDO, PI / 2);
  o.p('tela', CAJA(1.5, 0.05, 1.5, 0.01), -2.1, 2.36, 0.16, '#77704e', 0, 0.22);
  o.caja(0, 0, 2.9, 1, -1, 2.1);
}
let _ac;
const ARCO = () => (_ac ??= new T.TorusGeometry(0.98, 0.035, 5, 14, PI));
/** Foco de campaña en un trípode. */
function foco(w, x, z, col, i, alto = 3) {
  const o = new Obra(w, x, z, 0.7);
  for (let k = 0; k < 3; k++) o.palo('metal', [Math.sin(k * 2.1) * 0.55, 0, Math.cos(k * 2.1) * 0.55], [0, alto, 0], 0.045, HIERRO);
  o.p('metal', CIL(0.34, 0.2, 0.4, 12), 0, alto + 0.1, 0.05, '#4a5038', 0, 2.2);
  o.p('luz', CIL(0.28, 0.28, 0.04, 12), 0, alto - 0.02, 0.2, new T.Color(col).multiplyScalar(6), 0, 2.2);
  if (i) w.luzP(...(([a, b]) => [a, o.y + alto - 0.1, b])(o.en(0, 0.3)), col, i, 14);
  w.corona(x, o.y + alto, z, col, 2.4, 0.4);
  w.cil(x, z, 0.3, o.y - 1, o.y + alto);
}
/** El Abuelo: el tanque más grande que se hizo, clavado en el centro desde entonces. */
function abuelo(w, r) {
  const o = tanque(w, 0, 0, 0.5, r, { roto: 1, col: '#a3a35e', k: 1.62 });
  for (const [a, b] of [
    [-3.6, 2.6],
    [3.4, -2.8],
  ])
    erizo(w, ...o.en(a, b), r);
  bidon(w, ...o.en(0.6, 3.1));
  /* se le ha posado una familia de cuervos en el cañón */
  for (let i = 0; i < 3; i++)
    o.p('tela', ESF(0.12, 7, 5), 1.6 + i * 0.5, 2.18 - i * 0.05, 0.75 + i * 0.32, '#15131a', 0.6, 0, 0.3, [1.5, 1, 0.9]);
}

const TANQUES = {
  n: 'El campo de tanques',
  mez: ['tanque', 'tanque', 'trinchera', 'bunker', 'ruina', 'canon', 'camion', 'erizos', 'torre'],
  tono: [1.03, 0.97, 0.9],
  hito: abuelo,
  crater: { n: 14, r: [2.8, 4.4], hondo: 0.36, borde: 0.62 },
  nevado: true,
  sobria: true,
  tinRoca: '#7b7268',
  amb: {
    pisa: 'blando',
    luz: {
      alto: '#59607c',
      bajo: '#f0b878',
      niebla: '#c9b394',
      hc: '#8f97c4',
      hs: '#5a4438',
      sol: '#ffe6bd',
      dir: [-0.54, 0.5, 0.52],
      copo: '#5d544e',
      copos: 0.75,
      copoG: 1.1,
    },
    um: { nieK: 0.62, loma: 0.4, surco: 1.5 },
    arrimo: [0.28, 0.85],
    dibujo: 'barro',
    suelo: ['#7a6170', '#c7a981', '#e6cda2', '#8b95c2', '#dfe4ee', '#fdfcf8'],
    polvo: [0.62, 0.5, 0.36],
    humo: [0.2, 0.18, 0.2],
  },
  /* nieve que aún aguanta, a manchas */
  mancha: (n, x, z) => 0.27 + n.fbm(x * 0.045 + 40, z * 0.045, 3) * 0.95,
  flora: (sem) =>
    [0, 1, 2].map((i) =>
      SECO(sem + i, { alto: [6.5, 5, 7.5][i], col: '#3b302c', punta: '#4c3d36', encima: i === 1 ? null : '#e6ebf4', tuerce: 0.42 }),
    ),
  farola: foco,
  cerca: (w, a, b, c, d) =>
    alLargo(w, a, b, c, d, 3.4, (o, i, l) => {
      const r = rng((o.x * 31 + o.z * 17) | 0);
      if (i % 6 === 1) sacos(o, -l / 2, 0, l / 2, 0, r);
      else espino(o, -l / 2, 0, l / 2, 0);
      if (i % 3 === 0) erizo(w, ...o.en(r() - 0.5, 1.6), r);
    }),
  /* postes de teléfono con el cable caído */
  cuerda: { alto: 4.6, col: '#57422f', f: (w, a, b) => cable(w, a, b, 0.7) },
  celdas: {
    tanque(J, r, x, z, y) {
      tanque(J.w, x, z, y + (r() - 0.5) * 0.7, r);
      if (r() < 0.5) erizo(J.w, x + 4.6, z + 4.2, r);
      cajones(J, x - 4.2, z + 4, r);
    },
    trinchera(J, r, x, z, y) {
      const o = new Obra(J.w, x, z, y);
      sacos(o, -4.4, -2.2, -0.8, -3, r);
      sacos(o, 0.9, -3, 4.4, -2.4, r);
      sacos(o, -3.8, 2.6, 0.2, 2, r);
      espino(o, -4.6, -4.7, 4.6, -4.9);
      o.p('madera', CAJA(3.6, 0.1, 1.3, 0.02), 0.6, 0.02, -0.6, MADERA, 0.2);
      cajones(J, ...o.en(3.2, 2.2), r);
      if (r() < 0.4) bidon(J.w, ...o.en(-2.2, -0.8), false);
    },
    bunker(J, r, x, z, y) {
      bunker(J.w, x, z - 0.6, y, r);
      cajones(J, ...new Obra(J.w, x, z - 0.6, y).en(4.9, 1.4), r);
    },
    ruina(J, r, x, z, y) {
      ruina(J.w, x, z, y, r);
      const o = new Obra(J.w, x, z, y);
      J.w.arbol(...o.en(3.4, 3.4), 0.8);
      cajones(J, ...o.en(1.6, -0.6), r);
    },
    canon(J, r, x, z, y) {
      canon(J.w, x, z, y, r);
      tienda(J.w, ...new Obra(J.w, x, z, y).en(-1.4, -4.6), y, '#6a6b48');
    },
    camion(J, r, x, z, y) {
      camion(J.w, x, z, y + (r() - 0.5) * 0.5, r);
      cajones(J, x + 3.6, z + 3.6, r);
    },
    erizos(J, r, x, z) {
      for (const [a, b] of [
        [-3.4, -2.6],
        [0.4, -3.4],
        [3.6, -1.6],
        [-1.6, 2.4],
        [2.8, 3],
      ])
        erizo(J.w, x + a + r() - 0.5, z + b + r() - 0.5, r);
      J.w.arbol(x - 4, z + 3.4, 1);
    },
    torre(J, r, x, z) {
      J.torres.push([x, z, torre(J.w, x, z, 4.4)]);
      const o = new Obra(J.w, x, z, 0);
      sacos(o, -3.4, 3.4, -0.4, 3.8, r);
    },
  },
};

export { TANQUES, erizo, sacos };
