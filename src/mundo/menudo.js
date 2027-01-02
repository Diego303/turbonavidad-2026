/**
 * Lo menudo: lo que hay por el suelo cuando por un sitio ha pasado gente. Ramas, conchas, casquillos, huellas viejas y, en cada mapa, dos o tres
 * escenas que cuentan algo.
 *
 * Solo dibujo. No choca con nada, no se coge y no gasta azar del nivel. Por eso todo es bajo, de color apagado y sin brillo: lo que llama la
 * atención en el suelo son las galletas, los bastones y los avisos.
 */
import * as T from 'three';
import { TAU, hyp } from '../nucleo/util.js';
import { suerte } from './acabado.js';
import { CAJA, CIL, ESF, M4, ROCA as TALLA } from './geo.js';

const PI = Math.PI,
  /** Cada cuántos metros se mira si cabe algo. */
  PASO = 6.2,
  /** Cuánto sitio libre necesita cada cosa. */
  SITIO = 1.15,
  SITIO_GRANDE = 2.9,
  /** A su tamaño, desde la cámara solo se ve la tinta que las rodea: todo va más grande de lo que es. */
  GRANDE = 1.55,
  ESCENA = 1.35,
  /** Cuántas escenas caben en un mapa de Riesgo; en uno pequeño salen menos porque no hay sitio. */
  ESCENAS = 7;
/** Seis piedras de un metro: lo demás es tamaño y giro. */
const ROCA = (s, k) => (ROCA[k] ??= TALLA(s, k));
const CONO = (r, h, n = 6) => (CONO[`${r},${h},${n}`] ??= new T.ConeGeometry(r, h, n));
const ARO = (r, g, n = 14) => (ARO[`${r},${g},${n}`] ??= new T.TorusGeometry(r, g, 5, n));
const DISCO = (r, n = 14) => CIL(r, r * 1.04, 0.03, n);

/**
 * Cada cosa recibe `p(lote, pieza, x, y, z, color, giro, vuelco, lado, tamaño…)`, que la pone respecto a su sitio, y `r`, su azar.
 * En `suelto`, delante va cuánto sale respecto a lo demás; detrás, un 1 si no puede caer en una acera.
 */
/** Montón redondo, del color del suelo: entre los dos no hay línea. */
const monton = (p, x, z, a, b, h, ry = 0) => p('manto', ESF(1, 16, 10), x, -h * 0.25, z, '#000', ry, 0, 0, a, h * 1.25, b);
const madero = (p, x, z, l, g, col, ry, y = 0.06) => p('madera', CIL(g, g * 1.25, l, 7), x, y, z, col, ry, PI / 2);
const ramaja = (col) => (p, r) => {
  madero(p, 0, 0, 1.1, 0.035, col, 0);
  for (let i = 0; i < 3; i++) {
    const a = (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.5),
      l = 0.3 + r() * 0.25;
    p(
      'madera',
      CIL(0.016, 0.026, l, 5),
      Math.sin(a) * l * 0.45,
      0.07 + r() * 0.05,
      -0.3 + i * 0.3 + Math.cos(a) * l * 0.45,
      col,
      a,
      PI / 2 - 0.2,
    );
  }
};
const chinas =
  (col, n = 4, g = 0.13) =>
  (p, r) => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = 0.12 + r() * 0.42,
        s = g * (0.55 + r() * 0.8);
      p('piedra', ROCA(1, 1 + ((r() * 6) | 0)), Math.cos(a) * d, s * 0.25, Math.sin(a) * d, col, r() * TAU, 0, 0, s, s * 0.75);
    }
  };
const pinas = (p, r) => {
  for (let i = 0; i < 3; i++) {
    const a = r() * TAU,
      d = i * 0.19,
      g = r() * TAU;
    for (let k = 0; k < 3; k++)
      p(
        'madera',
        CONO(0.085 - k * 0.018, 0.09, 7),
        Math.cos(a) * d + Math.sin(g) * k * 0.05,
        0.065,
        Math.sin(a) * d + Math.cos(g) * k * 0.05,
        k % 2 ? '#6b4630' : '#8a5d3c',
        g,
        PI / 2,
      );
  }
};
/** Lo que queda de una lumbre: corro de piedras, tizones y ceniza. */
const lumbre = (p, r, piedra, tizon) => {
  p('liso', DISCO(0.42), 0, 0.01, 0, '#4a4650');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + r() * 0.3,
      s = 0.13 + r() * 0.05;
    p('piedra', ROCA(1, 1 + (i % 6)), Math.cos(a) * 0.52, 0.05, Math.sin(a) * 0.52, piedra, a, 0, 0, s, s * 0.8);
  }
  for (let i = 0; i < 4; i++) p('madera', CIL(0.035, 0.045, 0.62, 6), 0, 0.09 + i * 0.02, 0, tizon, i * 0.8 + r() * 0.3, PI / 2 - 0.14);
};
const botella = (p, x, z, ry, col) => {
  p('liso', CIL(0.05, 0.05, 0.2, 8), x, 0.055, z, col, ry, PI / 2);
  p('liso', CIL(0.018, 0.03, 0.1, 6), x + Math.sin(ry) * 0.145, 0.055, z + Math.cos(ry) * 0.145, col, ry, PI / 2);
};
const hojas = (cols) => (p, r) => {
  for (let i = 0; i < 7; i++)
    p(
      'liso',
      CAJA(0.13, 0.012, 0.09, 0.03),
      (r() - 0.5) * 1.2,
      0.03 + r() * 0.02,
      (r() - 0.5) * 1.2,
      cols[(r() * cols.length) | 0],
      r() * TAU,
      r() * 0.5 - 0.25,
      r() * 0.5 - 0.25,
    );
};
const hueso = (p, x, z, ry, l = 0.42) => {
  p('liso', CIL(0.028, 0.028, l, 6), x, 0.05, z, '#d9d2b6', ry, PI / 2);
  for (const k of [-1, 1])
    for (const q of [-1, 1])
      p(
        'liso',
        ESF(0.042, 6, 4),
        x + Math.sin(ry) * k * l * 0.5 + Math.cos(ry) * q * 0.03,
        0.055,
        z + Math.cos(ry) * k * l * 0.5 - Math.sin(ry) * q * 0.03,
        '#d9d2b6',
      );
};
const soga = (p) => {
  for (let i = 0; i < 3; i++) p('liso', ARO(0.24 - i * 0.03, 0.03), 0, 0.04 + i * 0.05, 0, i % 2 ? '#a5814c' : '#bd975c', i, PI / 2);
  /* el cabo suelto, haciendo eses: recto parecía el mango de una sartén */
  let x = 0.2,
    z = 0.14;
  for (const a of [0.5, 1.2, 1.9, 2.3, 1.5, 0.7]) {
    p('liso', CIL(0.028, 0.028, 0.19, 5), x + Math.sin(a) * 0.08, 0.03, z + Math.cos(a) * 0.08, '#a5814c', a, PI / 2);
    x += Math.sin(a) * 0.16;
    z += Math.cos(a) * 0.16;
  }
};
const papeles = (p, r) => {
  for (let i = 0; i < 3; i++)
    p(
      'liso',
      CAJA(0.3, 0.012, 0.22, 0.004),
      (r() - 0.5) * 0.9,
      0.03 + i * 0.008,
      (r() - 0.5) * 0.9,
      i % 2 ? '#c9c6bd' : '#dedbd0',
      r() * TAU,
      r() * 0.16,
    );
};

/* ── nieve ── */
const nieve = {
  suelto: [
    [1, ramaja('#5d4331')],
    [2, pinas],
    [1, chinas('#6f7a90')],
  ],
  escena: [
    /* el muñeco que no aguantó: charco de nieve, chistera caída, zanahoria y dos ojos */
    (p) => {
      monton(p, 0, 0, 1, 0.8, 0.24);
      monton(p, 0.55, 0.3, 0.6, 0.5, 0.16);
      monton(p, -0.6, -0.25, 0.55, 0.45, 0.14);
      /* la chistera, volcada del todo */
      p('liso', CIL(0.18, 0.21, 0.27, 12), 0.66, 0.26, 0.42, '#3a3744', 0.7, PI / 2 - 0.12);
      p('liso', CIL(0.215, 0.215, 0.06, 12), 0.6, 0.25, 0.35, '#8f4a4a', 0.7, PI / 2 - 0.12);
      p('liso', CIL(0.31, 0.31, 0.03, 14), 0.57, 0.25, 0.31, '#3a3744', 0.7, PI / 2 - 0.12);
      p('liso', CONO(0.05, 0.34, 7), -0.15, 0.33, 0.35, '#d98a3c', 0.5, PI / 2 + 0.15);
      for (const x of [-0.34, -0.12]) p('liso', ESF(0.05, 7, 5), x, 0.33, 0.08, '#2c2a34');
      p('madera', CIL(0.018, 0.026, 0.8, 5), -0.95, 0.1, -0.2, '#5d4331', 0.8, PI / 2 - 0.1);
      /* la bufanda, a rayas y siguiendo la curva del charco: de una pieza parecía un tablón */
      let x = -0.75,
        z = -0.15,
        a = 2.3;
      for (let i = 0; i < 11; i++) {
        a += i < 5 ? -0.16 : 0.2;
        x += Math.sin(a) * 0.115;
        z += Math.cos(a) * 0.115;
        const y = 0.3 * Math.sqrt(Math.max(0.02, 1 - x * x - (z / 0.8) ** 2)) * 0.8;
        p('tela', CAJA(0.2, 0.05, 0.135, 0.01), x, Math.max(0.03, y), z, i % 2 ? '#3f7f86' : '#e4e0d0', a, 0, i % 3 ? 0.06 : -0.08);
      }
    },
    /* aquí se ha pasado la noche alguien: lumbre apagada, dos troncos para sentarse y las botellas */
    (p, r) => {
      lumbre(p, r, '#7a8498', '#38323a');
      madero(p, -1.15, 0.1, 1.2, 0.15, '#6a4a34', 0.15, 0.14);
      madero(p, 0.5, 1.15, 1.1, 0.14, '#6a4a34', 1.35, 0.13);
      botella(p, -0.8, 0.75, 0.9, '#4f7a5d');
      botella(p, -0.65, 0.95, 2.6, '#4f7a5d');
      botella(p, 1.05, 0.6, 2, '#7a6a48');
    },
    /* guerra de bolas: dos parapetos de bloques, uno a medio caer, y la munición que sobró */
    (p, r) => {
      for (const k of [-1, 1]) {
        for (const [y, n] of [
          [0.12, 5],
          [0.36, k > 0 ? 4 : 2],
        ])
          for (let i = 0; i < n; i++) {
            const a = (i - (n - 1) / 2) * 0.3;
            p('nieve', CAJA(0.44, 0.23, 0.27, 0.05), Math.sin(a) * 1.6, y, k * (0.2 + Math.cos(a) * 1.45), '#e9f1fd', k * a + r() * 0.08);
          }
        for (let i = 0; i < 3; i++) p('nieve', ESF(0.13, 9, 6), -0.3 + i * 0.26, 0.1, k * 2.02, '#f3f7ff');
        p('nieve', ESF(0.13, 9, 6), -0.17, 0.3, k * 2.02, '#f3f7ff');
      }
      p('nieve', CAJA(0.44, 0.23, 0.27, 0.05), 0.75, 0.11, -0.95, '#e9f1fd', 1.1, 0.2);
    },
    /* un ángel en la nieve: solo la marca */
    (p) => {
      p.marca(0, -0.1, 0.42, 0.8);
      p.marca(0, 0.52, 0.34, 0.34);
      for (const k of [-1, 1]) {
        for (let a = 0.9; a < 2; a += 0.17) p.marca(k * Math.sin(a) * 0.48, 0.16 + Math.cos(a) * 0.48, 0.17, 0.66, k * a);
        for (let a = 2.55; a < 3.2; a += 0.17) p.marca(k * Math.sin(a) * 0.62, -0.25 + Math.cos(a) * 0.5, 0.17, 0.6, k * a);
      }
    },
    /* alguien que cayó de cabeza desde muy arriba */
    (p) => {
      monton(p, 0, 0, 0.72, 0.62, 0.26);
      monton(p, 0.5, 0.35, 0.4, 0.32, 0.14);
      for (const k of [-1, 1]) {
        p('tela', CIL(0.105, 0.09, 0.3, 9), k * 0.13, 0.3, 0, '#4f6b5c', 0, k * 0.12, k * -0.22);
        p('liso', CIL(0.095, 0.1, 0.14, 9), k * 0.17, 0.48, k * 0.03, '#4b3a30', 0, k * 0.12, k * -0.22);
        p('liso', CAJA(0.17, 0.11, 0.33, 0.04), k * 0.19, 0.57, k * 0.03 + 0.07, '#4b3a30', k * 0.4, k * 0.12);
      }
      for (const [x, z] of [
        [-0.95, 0.3],
        [0.85, -0.55],
        [-0.5, -0.85],
      ])
        p('nieve', ESF(0.08, 7, 5), x, 0.05, z, '#f3f7ff');
    },
    /* pesca en el hielo: el agujero, la caña, la caja para sentarse y dos peces */
    (p) => {
      /* el borde es del propio suelo, sin línea: con ella parecía un plato */
      monton(p, 0, 0, 0.72, 0.64, 0.05);
      p('liso', CIL(0.5, 0.42, 0.07, 9), 0, 0.015, 0, '#3d6488', 0.3, 0, 0, 1, 1, 0.86);
      p('liso', CAJA(0.3, 0.012, 0.035, 0), -0.14, 0.056, 0.14, '#9fc4dc', 0.3);
      p('liso', CAJA(0.17, 0.012, 0.03, 0), 0.12, 0.056, -0.12, '#9fc4dc', 0.3);
      p('madera', CAJA(0.5, 0.34, 0.38, 0.02), 0, 0.17, -1.15, '#7d573b', 0.15);
      p('poste', CIL(0.012, 0.022, 1.15, 5), 0.22, 0.4, -0.5, '#5d4331', -0.18, 1.2);
      p('poste', CIL(0.005, 0.005, 0.56, 3), 0.11, 0.3, 0.02, '#e8eef6');
      for (const [x, z, a] of [
        [0.85, -0.5, 0.5],
        [0.95, -0.25, 0.9],
      ]) {
        p('liso', ESF(0.12, 10, 6), x, 0.06, z, '#8fb0c4', a, 0, 0, 0.8, 0.5, 2);
        for (const k of [-1, 1])
          p(
            'liso',
            CONO(0.06, 0.2, 4),
            x - Math.sin(a + k * 0.5) * 0.3,
            0.05,
            z - Math.cos(a + k * 0.5) * 0.3,
            '#5f8199',
            a + k * 0.5,
            PI / 2,
            0,
            1,
            1,
            0.4,
          );
        p('liso', ESF(0.022, 5, 4), x + Math.sin(a) * 0.17, 0.115, z + Math.cos(a) * 0.17, '#2c2a34');
      }
      p('metal', CIL(0.17, 0.13, 0.26, 10), -0.75, 0.13, -0.8, '#9aa2b4');
    },
  ],
  huellas: { gente: 6, trineo: 2, pajaro: 5, liebre: 4 },
};
/* ── arena ── */
const concha = (p, x, z, ry, col, s = 1) => {
  for (let i = -2; i <= 2; i++)
    p(
      'liso',
      CONO(0.05, 0.2, 5),
      x + Math.sin(ry + i * 0.34) * 0.08 * s,
      0.045,
      z + Math.cos(ry + i * 0.34) * 0.08 * s,
      col,
      ry + i * 0.34,
      -PI / 2,
      0,
      s,
    );
};
const arena = {
  suelto: [
    [3, (p, r) => concha(p, 0, 0, r() * TAU, r() < 0.5 ? '#f3dcc8' : '#e0a99a', 1.2)],
    [1, chinas('#a8927c')],
    [1, ramaja('#a58d72')],
    [
      2,
      /* algas que ha dejado la marea */
      (p, r) => {
        for (let i = 0; i < 6; i++)
          p(
            'liso',
            CAJA(0.055, 0.02, 0.7 + r() * 0.5, 0.008),
            (r() - 0.5) * 0.5,
            0.03 + i * 0.006,
            (r() - 0.5) * 0.3,
            i % 2 ? '#5d7a4a' : '#4a6442',
            1.2 + r() * 0.7,
          );
      },
    ],
    [
      1,
      (p) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU;
          p('liso', CONO(0.07, 0.3, 5), Math.sin(a) * 0.13, 0.05, Math.cos(a) * 0.13, '#cf7f5a', a, PI / 2, 0, 1, 1, 0.6);
        }
      },
    ],
    [1, soga],
  ],
  escena: [
    /* un castillo de arena a medio hacer, con su cubo */
    (p) => {
      for (const [x, z, h] of [
        [-0.45, -0.4, 0.42],
        [0.45, -0.4, 0.36],
        [-0.45, 0.4, 0.36],
        [0.45, 0.4, 0.18],
      ]) {
        p('liso', CIL(0.17, 0.23, h, 9), x, h / 2, z, '#ddb984');
        if (h > 0.3) p('liso', CONO(0.19, 0.2, 9), x, h + 0.09, z, '#ecd0a0');
      }
      for (const [x, z, a] of [
        [0, -0.4, PI / 2],
        [-0.45, 0, 0],
        [0.45, 0, 0],
      ])
        p('liso', CAJA(0.13, 0.24, 0.6, 0.03), x, 0.12, z, '#ddb984', a);
      p('liso', CIL(0.19, 0.14, 0.28, 10), 1.15, 0.15, 0.3, '#4a8f9c', 0.7, PI / 2 - 0.25);
      p('madera', CIL(0.02, 0.02, 0.6, 5), 0.15, 0.06, 0.95, '#8a6a48', 1.1, PI / 2);
      p('liso', CAJA(0.17, 0.025, 0.2, 0.01), 0.45, 0.05, 1.1, '#4a8f9c', 1.1);
    },
    /* un mensaje en una botella que nadie ha abierto, entre restos de la marea */
    (p, r) => {
      p('liso', CIL(0.1, 0.1, 0.42, 9), 0, 0.1, 0, '#7fb0a0', 0.8, PI / 2);
      p('liso', CIL(0.035, 0.07, 0.17, 7), 0.2, 0.1, 0.2, '#7fb0a0', 0.8, PI / 2);
      p('liso', CIL(0.042, 0.042, 0.06, 6), 0.27, 0.1, 0.275, '#a5814c', 0.8, PI / 2);
      concha(p, -0.5, 0.3, 1, '#f3dcc8');
      concha(p, 0.6, -0.4, 4, '#e0a99a', 1.3);
      for (let i = 0; i < 4; i++) p('liso', CAJA(0.05, 0.02, 0.9, 0.008), -0.2 + i * 0.1, 0.03, -0.5, '#5d7a4a', 1.3 + r() * 0.4);
    },
    /* alguien enterrado en la arena, con el sombrero por la cara */
    (p) => {
      monton(p, 0, 0, 0.5, 1.05, 0.34);
      monton(p, 0, 0.5, 0.58, 0.45, 0.28);
      p('liso', CIL(0.36, 0.38, 0.03, 14), 0, 0.27, 1.12, '#d8b878', 0, 0.28);
      p('liso', CIL(0.15, 0.21, 0.16, 11), 0, 0.35, 1.1, '#e3c78c', 0, 0.28);
      p('liso', CIL(0.212, 0.216, 0.05, 11), 0, 0.3, 1.11, '#7a5a8c', 0, 0.28);
      for (const k of [-1, 1]) {
        p('liso', CIL(0.09, 0.1, 0.2, 9), k * 0.17, 0.12, -1, '#4b3a30', k * 0.25);
        p('liso', CAJA(0.16, 0.3, 0.1, 0.04), k * 0.19, 0.22, -1.1, '#4b3a30', k * 0.25, -0.2);
      }
      botella(p, 0.85, 0.5, 0.7, '#5d7f6c');
      concha(p, -0.8, -0.3, 2, '#f3dcc8');
    },
  ],
  huellas: { gente: 5, pajaro: 8, trineo: 1 },
};
/* ── hierba ── */
const flores = (p, r) => {
  const col = ['#f2efe4', '#e6c65a', '#a98fd0'][(r() * 3) | 0];
  for (let i = 0; i < 6; i++) {
    const a = r() * TAU,
      d = 0.08 + r() * 0.42,
      h = 0.13 + r() * 0.13,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    p('liso', CIL(0.012, 0.016, h, 4), x, h / 2, z, '#5c8f3e');
    p('liso', DISCO(0.062, 7), x, h, z, col, a, 0.2);
    p('liso', ESF(0.026, 5, 4), x, h + 0.02, z, col === '#e6c65a' ? '#9a6a34' : '#dba53c');
  }
};
const hierba = {
  suelto: [
    [5, flores],
    [1, chinas('#8d938c')],
    [
      2,
      /* boñigas: es una vaquería */
      (p, r) => {
        const s = 0.8 + r() * 0.5;
        p('liso', CIL(0.2, 0.25, 0.07, 11), 0, 0.03, 0, '#6a4d34', 0, 0, 0, s, 1, s);
        p('liso', CIL(0.1, 0.17, 0.06, 9), 0.02, 0.09, 0.01, '#7a5a3c', 0, 0, 0, s, 1, s);
      },
    ],
    [
      1,
      (p, r) => {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.2 + r(),
            h = 0.1 + r() * 0.07;
          p('liso', CIL(0.03, 0.04, h, 6), Math.cos(a) * 0.15, h / 2, Math.sin(a) * 0.15, '#e9dfc6');
          p('liso', CONO(0.095, 0.085, 9), Math.cos(a) * 0.15, h + 0.03, Math.sin(a) * 0.15, '#b0714a');
        }
      },
    ],
  ],
  escena: [
    /* la lechera que se tropezó */
    (p) => {
      p('liso', CIL(0.62, 0.66, 0.025, 16), 0.5, 0.012, 0.1, '#f4f1e8', 0, 0, 0, 1, 1, 0.72);
      p('liso', CIL(0.3, 0.32, 0.025, 12), 1.05, 0.012, -0.2, '#f4f1e8');
      p('liso', CIL(0.2, 0.22, 0.42, 11), -0.25, 0.21, 0, '#9aa0a8', PI / 2, PI / 2);
      p('liso', CIL(0.13, 0.19, 0.13, 11), 0.02, 0.21, 0, '#9aa0a8', PI / 2, PI / 2);
      p('liso', CIL(0.15, 0.15, 0.05, 11), 0.35, 0.05, 0.75, '#868c95', 0, 0.15);
    },
    /* merienda en la hierba que se acabó deprisa */
    (p) => {
      p('tela', CAJA(1.5, 0.02, 1.2, 0.005), 0, 0.025, 0, '#d9d2c0', 0.2);
      for (const k of [-0.45, 0, 0.45]) p('tela', CAJA(0.13, 0.024, 1.2, 0.005), k, 0.028, k * -0.2, '#7f93b8', 0.2);
      p('madera', CAJA(0.5, 0.24, 0.34, 0.03), 0.42, 0.15, -0.25, '#a57b4a', 0.5);
      p('liso', DISCO(0.15, 12), -0.3, 0.05, 0.2, '#eceae2');
      p('liso', DISCO(0.15, 12), -0.1, 0.05, -0.3, '#eceae2');
      p('liso', CIL(0.11, 0.11, 0.07, 10), -0.3, 0.09, 0.2, '#e0b85c');
      botella(p, 0.15, 0.4, 0.6, '#eceae2');
    },
    (p, r) => {
      lumbre(p, r, '#868c88', '#3b3530');
      madero(p, -1.1, 0.1, 1.2, 0.15, '#77573c', 0.1, 0.14);
      madero(p, 0.3, -1.15, 1.1, 0.14, '#77573c', 1.4, 0.13);
      botella(p, -0.6, 0.85, 0.4, '#eceae2');
    },
  ],
  huellas: { trineo: 3, vaca: 5, pajaro: 2 },
};
/* ── polvo lunar ── */
const luna = {
  suelto: [
    [2, chinas('#8b8c9e', 5, 0.15)],
    [
      1,
      /* tuercas y una llave */
      (p) => {
        p('metal', CAJA(0.07, 0.03, 0.5, 0.01), 0, 0.03, 0, '#9aa2b4', 0.4);
        p('metal', CIL(0.09, 0.09, 0.035, 6), 0.1, 0.03, 0.25, '#9aa2b4');
        p('metal', CIL(0.055, 0.055, 0.05, 6), -0.3, 0.035, 0.1, '#b8a067');
        p('metal', CIL(0.055, 0.055, 0.05, 6), -0.2, 0.035, -0.2, '#b8a067');
      },
    ],
    [
      1,
      (p) => {
        for (const [x, z, a] of [
          [0, 0, 0.5],
          [0.3, 0.16, 2],
          [-0.2, 0.28, 1.2],
        ])
          p('metal', CIL(0.065, 0.065, 0.17, 9), x, 0.07, z, '#aab0c0', a, PI / 2);
      },
    ],
  ],
  escena: [
    /* hoyo de golf: el banderín, la bola al borde */
    (p) => {
      p('liso', CIL(0.13, 0.13, 0.03, 12), 0, 0.005, 0, '#3c3d52');
      p('poste', CIL(0.016, 0.016, 1.3, 5), 0, 0.65, 0, '#c9ccd8');
      p('tela', CAJA(0.36, 0.22, 0.02, 0.005), 0.19, 1.16, 0, '#c9a24c');
      p('liso', ESF(0.055, 8, 6), 0.3, 0.05, 0.12, '#f2f1ec');
      p('metal', CIL(0.014, 0.014, 0.95, 5), -0.85, 0.04, 0.4, '#aab0c0', 0.9, PI / 2);
      p('metal', CAJA(0.07, 0.05, 0.17, 0.01), -1.24, 0.05, 0.1, '#9aa2b4', 0.4);
    },
    /* un cráter recién hecho, con lo que lo hizo dentro */
    (p, r) => {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU,
          s = 0.16 + r() * 0.12;
        p('piedra', ROCA(1, 1 + (i % 6)), Math.cos(a) * 1.05, 0.03, Math.sin(a) * 1.05, '#8b8c9e', a, 0, 0, s, s * 0.7);
      }
      p('liso', DISCO(0.86, 18), 0, 0.005, 0, '#6c6d86');
      p('piedra', ROCA(1, 4), 0.1, 0.1, -0.05, '#4a4458', 0.5, 0, 0, 0.34);
    },
    /* alguien recogía muestras: cada una con su banderita, y el martillo */
    (p) => {
      for (const [x, z, t] of [
        [-0.6, 0.2, 0.2],
        [0.15, 0.65, 0.26],
        [0.7, -0.1, 0.17],
      ]) {
        p('piedra', ROCA(1, 2 + ((t * 30) | 0)), x, t * 0.4, z, '#8b8c9e', x * 3, 0, 0, t);
        p('liso', CIL(0.022, 0.022, 0.5, 5), x + 0.3, 0.25, z, '#c9ccd8');
        p('liso', CAJA(0.25, 0.17, 0.02, 0), x + 0.43, 0.41, z, '#b9a0d8');
      }
      p('metal', CAJA(0.62, 0.05, 0.42, 0.01), -0.15, 0.03, -0.6, '#9aa2b4', 0.3);
      for (const k of [-1, 0, 1]) p('piedra', ROCA(1, 4 + k), -0.15 + k * 0.17, 0.1, -0.6 - k * 0.05, '#75768c', k, 0, 0, 0.08);
      p('madera', CIL(0.022, 0.022, 0.5, 6), 0.5, 0.04, -0.65, '#8a6a48', 0.9, PI / 2);
      p('metal', CAJA(0.24, 0.07, 0.08, 0.01), 0.7, 0.05, -0.49, '#7d839a', 0.9);
    },
  ],
  huellas: { gente: 6, rueda: 2 },
};
/* ── barro ── */
const barro = {
  suelto: [
    [
      3,
      /* casquillos */
      (p, r) => {
        for (let i = 0; i < 7; i++)
          p(
            'metal',
            CIL(0.028, 0.028, 0.15, 7),
            (r() - 0.5) * 0.9,
            0.035,
            (r() - 0.5) * 0.9,
            i % 3 ? '#b08d4a' : '#8f733f',
            r() * TAU,
            PI / 2,
          );
      },
    ],
    [1, chinas('#8a7c70', 5)],
    [1, papeles],
    [
      1,
      /* un casco boca arriba, con agua */
      (p) => {
        p('metal', ESF(0.24, 12, 7), 0, 0.15, 0, '#6b7358', 0, PI, 0, 1, 0.8);
        p('metal', CIL(0.26, 0.24, 0.04, 14), 0, 0.17, 0, '#7b8466');
        p('liso', DISCO(0.2), 0, 0.18, 0, '#8fa9b8');
      },
    ],
  ],
  escena: [
    /* la partida de cartas que no se terminó */
    (p, r) => {
      p('madera', CAJA(0.72, 0.3, 0.52, 0.02), 0, 0.15, 0, '#7a5f45', 0.2);
      for (let i = 0; i < 7; i++)
        p('liso', CAJA(0.085, 0.008, 0.12, 0.003), (r() - 0.5) * 0.5, 0.31 + i * 0.003, (r() - 0.5) * 0.3, '#e4dfd2', r() * TAU);
      for (const [x, z] of [
        [-0.95, 0.1],
        [0.9, 0.25],
        [0.1, -0.95],
      ])
        p('madera', CIL(0.19, 0.21, 0.26, 9), x, 0.13, z, '#6a5542');
      p('metal', CIL(0.05, 0.045, 0.1, 8), 0.24, 0.36, 0.1, '#8b93a0');
      botella(p, 0.6, -0.5, 0.7, '#4f6a4c');
    },
    /* unas botas puestas a secar junto a la lumbre */
    (p, r) => {
      lumbre(p, r, '#8a7c70', '#332d2d');
      for (const k of [0, 1]) {
        p('liso', CIL(0.085, 0.095, 0.27, 9), 0.8 + k * 0.24, 0.2, 0.25, '#4b3a30');
        p('liso', CAJA(0.17, 0.12, 0.32, 0.04), 0.8 + k * 0.24, 0.06, 0.33, '#4b3a30');
      }
      madero(p, -1.05, 0.2, 1.1, 0.14, '#6a5542', 0.1, 0.13);
    },
    /* el plan de ataque: un mapa sujeto con piedras y tres tanques de juguete */
    (p, r) => {
      p('tela', CAJA(1.6, 0.015, 1.1, 0), 0, 0.02, 0, '#d9d0b4');
      for (const [x, z] of [
        [-0.74, -0.48],
        [0.74, -0.46],
        [-0.72, 0.48],
        [0.75, 0.5],
      ])
        p('piedra', ROCA(1, 1 + ((r() * 6) | 0)), x, 0.05, z, '#8a7c70', r() * TAU, 0, 0, 0.11);
      for (const [x, z, a, c] of [
        [-0.35, -0.15, 1.2, '#6b7358'],
        [-0.3, 0.2, 1.5, '#6b7358'],
        [0.42, 0.05, -1.6, '#7c5a4c'],
      ]) {
        p('liso', CAJA(0.15, 0.08, 0.22, 0.015), x, 0.07, z, c, a);
        p('liso', CIL(0.05, 0.06, 0.06, 7), x, 0.14, z, c);
        p('liso', CIL(0.014, 0.014, 0.17, 5), x + Math.sin(a) * 0.12, 0.14, z + Math.cos(a) * 0.12, c, a, PI / 2);
      }
      for (let i = 0; i < 4; i++)
        p('liso', CAJA(0.035, 0.006, 0.09, 0), -0.16 + i * 0.13, 0.031, 0.02 + Math.sin(i) * 0.05, '#a3524a', 1.5);
    },
  ],
  huellas: { gente: 4, oruga: 3 },
};
/* ── asfalto ── */
const asfalto = {
  suelto: [
    [3, papeles],
    [3, hojas(['#a8824c', '#8d6a42', '#b59a5c'])],
    [
      2,
      /* tapa de alcantarilla */
      (p) => {
        p('metal', CIL(0.44, 0.44, 0.03, 18), 0, 0.012, 0, '#6f7488');
        p('metal', CIL(0.36, 0.36, 0.036, 18), 0, 0.014, 0, '#596076');
        for (const k of [-0.2, -0.07, 0.07, 0.2]) p('metal', CAJA(0.045, 0.02, 0.5 - Math.abs(k), 0.004), k, 0.03, 0, '#7d839a');
      },
      1,
    ],
    [1, chinas('#878c9e', 4, 0.1)],
    [
      1,
      /* café para llevar que no llegó */
      (p) => {
        p('liso', CIL(0.26, 0.28, 0.02, 12), 0.25, 0.01, 0.05, '#7d6552', 0, 0, 0, 1, 1, 0.7);
        p('liso', CIL(0.075, 0.055, 0.19, 9), -0.05, 0.075, 0, '#e4dfd2', PI / 2, PI / 2);
        p('liso', CIL(0.071, 0.064, 0.08, 9), -0.05, 0.075, 0, '#8a6a4c', PI / 2, PI / 2, 0, 1.06);
      },
    ],
  ],
  escena: [
    /* obra sin acabar: conos caídos, tierra y la pala */
    (p, r) => {
      p('liso', DISCO(0.6, 16), 0, 0.005, 0, '#565b72');
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU,
          s = 0.1 + r() * 0.1;
        p(
          'piedra',
          ROCA(1, 1 + (i % 6)),
          Math.cos(a) * (0.5 + r() * 0.4),
          0.03,
          Math.sin(a) * (0.5 + r() * 0.4),
          '#7d8296',
          a,
          0,
          0,
          s,
          s * 0.7,
        );
      }
      const cono = (x, z, ry, rx) => {
        p('liso', CONO(0.15, 0.46, 10), x, rx ? 0.15 : 0.25, z, '#cf7a42', ry, rx);
        p(
          'liso',
          CAJA(0.34, 0.035, 0.34, 0.01),
          x - (rx ? Math.sin(ry) * 0.24 : 0),
          rx ? 0.16 : 0.02,
          z - (rx ? Math.cos(ry) * 0.24 : 0),
          '#b5683a',
          ry,
          rx,
        );
      };
      cono(-1, 0.3, 0, 0);
      cono(0.9, 0.7, 0.6, PI / 2 - 0.15);
      p('madera', CIL(0.022, 0.022, 1.05, 6), 0.6, 0.06, -0.65, '#8a6a48', 1.3, PI / 2);
      p('metal', CAJA(0.24, 0.03, 0.3, 0.01), 1.22, 0.06, -0.48, '#8b93a8', 1.3);
    },
    /* rayuela pintada con tiza, y la piedra en el cuatro. Con el material del suelo, que no lleva tinta: con línea parecía una reja */
    (p) => {
      const c = (x, z) => {
        for (const [a, b, l, g] of [
          [0, 0.24, 0.5, PI / 2],
          [0, -0.24, 0.5, PI / 2],
          [0.24, 0, 0.5, 0],
          [-0.24, 0, 0.5, 0],
        ])
          p('manto', CAJA(0.05, 0.012, l + 0.05, 0), x + a, 0.006, z + b, '#fff', g);
      };
      [-1.25, -0.75, 0.25, 1.25].forEach((z) => c(0, z));
      for (const z of [-0.25, 0.75]) [-0.25, 0.25].forEach((x) => c(x, z));
      p('piedra', ROCA(1, 3), 0.06, 0.05, 0.3, '#878c9e', 0.4, 0, 0, 0.11);
    },
    /* una mudanza a la que se le cayó una caja */
    (p) => {
      p('liso', CAJA(0.62, 0.42, 0.5, 0.01), 0, 0.22, 0, '#b08c64', 0.2);
      p('liso', CAJA(0.54, 0.02, 0.42, 0), 0, 0.435, 0, '#6a5240', 0.2);
      for (const k of [-1, 1]) p('liso', CAJA(0.6, 0.02, 0.24, 0), k * 0.06, 0.38, k * 0.33, '#c19c72', 0.2, k * 0.7);
      ['#5f7f8f', '#8f6a5a', '#7a8a62', '#8a7aa0'].forEach((c, i) => {
        p('liso', CAJA(0.24, 0.05, 0.32, 0.008), 0.62 + (i % 2) * 0.05, 0.03 + i * 0.055, 0.25, c, i * 0.5);
        p('liso', CAJA(0.22, 0.035, 0.33, 0), 0.62 + (i % 2) * 0.05, 0.03 + i * 0.055, 0.255, '#e4dfd2', i * 0.5);
      });
      p('liso', CIL(0.1, 0.22, 0.24, 11), -0.75, 0.17, 0.35, '#d8c9a4', 2, PI / 2 - 0.25);
      p('poste', CIL(0.022, 0.022, 0.5, 6), -0.45, 0.07, 0.21, '#596076', 2, PI / 2);
      p('metal', CIL(0.13, 0.15, 0.05, 11), -0.2, 0.09, 0.1, '#596076', 2, PI / 2);
    },
  ],
  huellas: { gente: 4, rueda: 3 },
};
/* ── losas ── */
const craneo = (p, x, z, ry) => {
  p('liso', ESF(0.15, 10, 7), x, 0.14, z, '#ded7bb', ry, 0, 0, 1, 0.95, 1.1);
  p('liso', CAJA(0.15, 0.09, 0.13, 0.03), x + Math.sin(ry) * 0.1, 0.07, z + Math.cos(ry) * 0.1, '#cfc7a8', ry);
  for (const k of [-1, 1])
    p(
      'liso',
      ESF(0.042, 6, 5),
      x + Math.sin(ry) * 0.135 + Math.cos(ry) * k * 0.055,
      0.155,
      z + Math.cos(ry) * 0.135 - Math.sin(ry) * k * 0.055,
      '#3a3444',
    );
};
const vela = (p, x, z, h) => {
  p('liso', CIL(0.1, 0.13, 0.03, 9), x, 0.015, z, '#d8d0b8');
  p('liso', CIL(0.045, 0.06, h, 8), x, h / 2, z, '#e6dfc8');
  p('liso', CIL(0.007, 0.007, 0.05, 4), x, h + 0.02, z, '#3a3444');
};
const losas = {
  suelto: [
    [1, hojas(['#8c6a86', '#6f5a7c', '#9a8a62'])],
    [1, chinas('#85907f', 5)],
    [
      2,
      (p, r) => {
        hueso(p, 0, 0, r() * TAU);
        if (r() < 0.5) hueso(p, 0.25, 0.3, r() * TAU, 0.28);
      },
    ],
    [1, (p) => (vela(p, 0, 0, 0.17), vela(p, 0.24, 0.1, 0.1), vela(p, -0.04, 0.26, 0.24))],
    [
      1,
      /* un tramo de cadena */
      (p) => {
        for (let i = 0; i < 7; i++)
          p(
            'metal',
            ARO(0.075, 0.018, 8),
            i * 0.11 - 0.3,
            0.04,
            Math.sin(i) * 0.06,
            '#7d8290',
            PI / 2 + Math.cos(i) * 0.3,
            i % 2 ? PI / 2 : 0.5,
          );
      },
    ],
  ],
  escena: [
    /* uno que llegó hasta aquí y se sentó a esperar */
    (p) => {
      craneo(p, 0, 0.55, 0.4);
      for (let i = 0; i < 4; i++) p('liso', ARO(0.19 - i * 0.015, 0.018, 10), 0, 0.09, 0.2 - i * 0.13, '#d9d2b6', 0, 0.25, 0, 1, 0.62);
      p('liso', CIL(0.025, 0.025, 0.62, 5), 0, 0.05, 0, '#cfc7a8', 0, PI / 2);
      hueso(p, -0.35, 0.1, 0.5);
      hueso(p, 0.36, -0.02, -0.7);
      hueso(p, -0.16, -0.65, 0.15, 0.5);
      hueso(p, 0.17, -0.65, -0.2, 0.5);
      p('metal', CAJA(0.06, 0.02, 0.85, 0.006), 0.75, 0.04, 0.05, '#8d93a2', 0.3);
      p('metal', CAJA(0.28, 0.035, 0.05, 0.01), 0.63, 0.045, -0.33, '#a08a55', 0.3);
    },
    /* un corro de velas alrededor de una calavera */
    (p, r) => {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        vela(p, Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.1 + r() * 0.18);
        /* cada vela, unida con la tercera: una estrella de siete puntas */
        const m = a + (3 * PI) / 7;
        p('manto', CAJA(0.06, 0.01, 1.85, 0), Math.cos(m) * 0.21, 0.006, Math.sin(m) * 0.21, '#fff', -m);
      }
      craneo(p, 0, 0, 0.7);
    },
    /* una tumba abierta: la losa corrida, la tierra al lado y la pala */
    (p) => {
      p('liso', CAJA(1.02, 0.06, 1.95, 0), 0, 0.01, 0, '#8f8a98');
      p('liso', CAJA(0.8, 0.065, 1.72, 0), 0, 0.012, 0, '#342d48');
      p('piedra', CAJA(0.95, 0.13, 1.8, 0.03), 0.78, 0.13, 0.12, '#9a98a6', 0.32, 0, -0.14);
      monton(p, -0.95, 0.1, 0.42, 0.85, 0.3);
      monton(p, -0.9, -0.7, 0.32, 0.36, 0.18);
      p('madera', CIL(0.022, 0.022, 0.95, 6), -0.35, 0.08, 1.3, '#7a5f4c', 1.2, PI / 2);
      p('metal', CAJA(0.24, 0.03, 0.3, 0.01), 0.22, 0.07, 1.52, '#8d93a2', 1.2);
      hueso(p, 0.3, -1.25, 1.1);
    },
  ],
  huellas: { gente: 3, vaca: 2 },
};
const MENUDO = { nieve, arena, hierba, luna, barro, asfalto, losas };

/**
 * Rastros que ya estaban: `paso`, metros entre dos marcas; `par`, lo que se separan del centro; `m`, largo y ancho de la marca; `largo`, los
 * metros del recorrido; `f`, cuánto se hunden.
 */
const RASTROS = {
  gente: { paso: 0.66, par: 0.13, alterna: 1, m: [0.3, 0.46], largo: [9, 30], f: 0.75, curva: 0.16 },
  trineo: { paso: 0.42, par: 0.36, m: [0.13, 0.62], largo: [24, 60], f: 0.8, curva: 0.045 },
  rueda: { paso: 0.5, par: 0.62, m: [0.26, 0.66], largo: [24, 50], f: 0.5, curva: 0.04 },
  oruga: { paso: 0.34, par: 0.95, m: [0.52, 0.2], largo: [22, 50], f: 0.75, curva: 0.03 },
  pajaro: { paso: 0.15, par: 0.045, alterna: 1, m: [0.13, 0.17], largo: [2.5, 7], f: 0.9, curva: 0.3 },
  liebre: { paso: 0.95, par: 0.09, m: [0.15, 0.3], largo: [8, 20], f: 0.85, curva: 0.2, dos: 0.36 },
  vaca: { paso: 0.5, par: 0.16, alterna: 1, m: [0.2, 0.25], largo: [7, 20], f: 0.9, curva: 0.14 },
};
/** Un paseo que se curva solo, esquiva lo que encuentra y se acaba si no puede seguir. */
function rastrea(w, r, { paso, par, alterna, m, largo, f, curva, dos }, R) {
  let x, z;
  for (let i = 0; i < 12; i++) {
    x = (r() * 2 - 1) * R;
    z = (r() * 2 - 1) * R;
    if (w.libre(x, z, 0.5)) break;
    if (i === 11) return 0;
  }
  const hu = Math.max(0.3, par + 0.15),
    fin = largo[0] + r() * (largo[1] - largo[0]),
    va = [];
  let a = r() * TAU,
    gira = 0;
  for (let d = 0; d < fin; d += paso) {
    gira = gira * 0.86 + (r() - 0.5) * curva * 0.6;
    a += gira;
    let g = 0;
    while (g < 7 && !w.libre(x + Math.sin(a) * (hu + 0.5), z + Math.cos(a) * (hu + 0.5), hu)) a += (++g % 2 ? 1 : -1) * g * 0.28;
    if (g >= 7) break;
    x += Math.sin(a) * paso;
    z += Math.cos(a) * paso;
    if (Math.abs(x) > R || Math.abs(z) > R) break;
    va.push([x, z, a]);
  }
  const n = va.length;
  va.forEach(([x, z, a], i) => {
    /* la nieve las va tapando: cortadas en seco parecían una vía */
    const q = f * Math.min(1, 0.3 + (Math.min(i, n - 1 - i) * paso) / 4);
    for (const k of alterna ? [i % 2 ? 1 : -1] : [-1, 1]) {
      w.ras.pon(x + Math.cos(a) * k * par, z - Math.sin(a) * k * par, m[0], m[1], a, q);
      /* las liebres caen con las de delante detrás */
      if (dos)
        w.ras.pon(
          x + Math.cos(a) * k * par * 0.5 - Math.sin(a) * dos,
          z - Math.sin(a) * k * par * 0.5 - Math.cos(a) * dos,
          0.11,
          0.15,
          a,
          q,
        );
    }
  });
  return n;
}

/** Reparte por el mapa `w` lo que le toca a su suelo. Devuelve qué ha puesto y dónde, para las pruebas. */
function menudo(w) {
  const D = MENUDO[w.amb?.dibujo || 'nieve'],
    h = w.hs || w.h,
    sem = w.o.sem || 1,
    /* la orilla de los mapas es valla o bosque: de ahí para fuera no se pasea */
    R = Math.min(w.tam / 2 - 4, w.o.menudo ?? 51),
    r0 = suerte(sem % 7919, (sem / 7919) | 0, 11),
    cuenta = { suelto: 0, escenas: [], marcas: 0, sitios: [] };
  if (!D || w.o.menudo === 0) return cuenta;
  const llano = (x, z, s) => {
    if (!w.libre(x, z, s)) return false;
    const y = h(x, z);
    /* ni en cuesta ni debajo de una tarima */
    return (
      [0, 1, 2, 3].every((i) => Math.abs(h(x + Math.cos(i * 1.571) * s, z + Math.sin(i * 1.571) * s) - y) < 0.16) && w.piso(x, z) < y + 0.1
    );
  };
  /* las aceras no chocan con nada, así que `h` no sabe de ellas */
  const acera = (x, z) => (w.aceras || []).find((q) => Math.max(Math.abs(q[0] - x), Math.abs(q[1] - z)) < q[2] + 0.9);
  const coloca = (cosa, x, z, r, s) => {
    const g = r() * TAU,
      B = M4(x, h(x, z) + (acera(x, z) ? 0.06 : 0), z, g, 0, 0, s),
      p = (lo, g, a, b, c, col, ...giro) => w.lo[lo === 'nieve' ? 'tela' : lo].add(g, B.clone().multiply(M4(a, b, c, ...giro)), col);
    /* lo que solo deja marca: ancho, largo y hacia dónde */
    p.marca = (a, c, an, la, q = 0) =>
      w.ras.pon(x + (a * Math.cos(g) + c * Math.sin(g)) * s, z + (c * Math.cos(g) - a * Math.sin(g)) * s, an * s, la * s, g + q, 1);
    cosa(p, r);
    cuenta.sitios.push([x, z]);
  };
  /* primero las escenas, que piden sitio, y lejos unas de otras */
  const puestas = [],
    de = (r0() * D.escena.length) | 0;
  /* la misma, dos veces como mucho: con más se nota que se repite */
  for (let n = 0; n < Math.min(ESCENAS, D.escena.length * 2); n++)
    for (let i = 0; i < 40; i++) {
      const x = (r0() * 2 - 1) * (R - 4),
        z = (r0() * 2 - 1) * (R - 4);
      if (puestas.some((q) => hyp(q[0] - x, q[1] - z) < 19) || !llano(x, z, SITIO_GRANDE)) continue;
      puestas.push([x, z]);
      coloca(D.escena[(de + n) % D.escena.length], x, z, r0, ESCENA);
      cuenta.escenas.push([x, z]);
      break;
    }
  const total = D.suelto.reduce((s, q) => s + q[0], 0);
  for (let i = Math.ceil(-R / PASO); i * PASO < R; i++)
    for (let j = Math.ceil(-R / PASO); j * PASO < R; j++) {
      const r = suerte(i * PASO + (sem % 613), j * PASO + (sem % 997), 12);
      if (r() > 0.34) continue;
      const x = (i + r() * 0.8 - 0.4) * PASO,
        z = (j + r() * 0.8 - 0.4) * PASO;
      if (!llano(x, z, SITIO) || puestas.some((q) => hyp(q[0] - x, q[1] - z) < 3.4)) continue;
      let k = r() * total,
        c = 0;
      while ((k -= D.suelto[c][0]) > 0) c++;
      const [, cosa, calle] = D.suelto[c];
      if (calle && acera(x, z)) continue;
      coloca(cosa, x, z, r, GRANDE);
      cuenta.suelto++;
    }
  for (const q in D.huellas) for (let i = 0; i < D.huellas[q]; i++) cuenta.marcas += rastrea(w, r0, RASTROS[q], R);
  return cuenta;
}

export { MENUDO, menudo };
