/**
 * Lord Chupón: robot de placas blancas con tres patas de ave, un cañón por brazo derecho y sangre a la vista en el pecho, los hombros y la
 * espalda. La tercera pata va detrás, en el centro: no está entre las 15 articulaciones, la calcula `trasera` y usa las piezas de las otras.
 * El pecho son dos puertas: al abrirse salen los brazos de las sierras. Lo que le pasa por dentro llega en `c.chu`, que rellena quien lo maneja:
 *   dep        de 0 a 1: lo lleno que va el depósito
 *   apu / ret  apuntando con el cañón y lo que recula al disparar, de 0 a 1
 *   ban        de 0 a 1: el pecho abierto y las sierras fuera
 *   bar        de 0 a 1: por dónde va el barrido; -1, sin barrer
 *   muerde     de 0 a 1: por dónde va el mordisco; -1, sin morder
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { G, TAU, TI, amor, clamp, ik, lerp, suave, v3 } from '../nucleo/util.js';
import { cinta, junta, masa, par, sobre, tubo } from './modelo.js';
import { frac, pisada } from './poses.js';

const PI = Math.PI,
  K = {
    hueso: '#ddd6c4',
    huesoO: '#a49c8b',
    musc: '#33343d',
    muscO: '#1c1d24',
    gris: '#5b5f69',
    grisO: '#3e414a',
    acero: '#8b8f98',
    rojo: '#c3222b',
    rojoO: '#7c151d',
    vidrio: '#3b1218',
    laton: '#b98a42',
    latonO: '#7a5626',
    cuero: '#74512f',
    cueroO: '#4c331f',
    visor: '#16181f',
    visorC: '#353b4b',
    esfera: '#efe8d2',
  },
  /** Largo de cada hueso, en metros: se modela en metros y luego se encoge a lo largo. */
  L = { tor: 0.49, bra: 0.325, ant: 0.313, mus: 0.44, esp: 0.27, can: 0.313 },
  /** De la corva al tobillo. */
  CAÑA = 0.34;
const aLo = (l, k) => {
  const e = new T.Matrix4().makeScale(1, 1 / k, 1);
  return junta(l.map(([g, m, c]) => [g, e.clone().multiply(m || M4()), c]));
};
/** Lo mismo que otra pieza, en otro sitio. */
const lleva = (m, l) => l.map(([g, q, c]) => [g, m.clone().multiply(q || M4()), c]);
/** Articulación a la vista: un disco oscuro con su tapa, de lado a lado. */
const eje = (r, w, y = 0, z = 0) => [
  [CIL(r, r, w, 12), M4(0, y, z, 0, 0, PI / 2), K.grisO],
  [CIL(r * 0.62, r * 0.62, w * 1.12, 10), M4(0, y, z, 0, 0, PI / 2), K.acero],
  [CIL(r * 0.3, r * 0.3, w * 1.18, 8), M4(0, y, z, 0, 0, PI / 2), K.latonO],
];
/** Manómetro que mira a +z. */
const reloj = (r) => [
  [CIL(r, r, 0.022, 14), M4(0, 0, 0, 0, PI / 2), K.laton],
  [CIL(r * 0.78, r * 0.78, 0.028, 12), M4(0, 0, 0, 0, PI / 2), K.esfera],
  [CAJA(r * 0.14, r * 0.75, 0.006, 0.001), M4(r * 0.12, r * 0.2, 0.015, 0, 0, -0.5), K.muscO],
];
/** Bolsa de cuero con tapa, pegada al cuerpo en el ángulo `a`. */
const saco = (a, rx, rz, y, k = 1) => {
  const x = Math.sin(a) * rx,
    z = Math.cos(a) * rz;
  return [
    [CAJA(0.088 * k, 0.105 * k, 0.056 * k, 0.012), M4(x, y - 0.012, z, a), K.cuero],
    [CAJA(0.096 * k, 0.042 * k, 0.066 * k, 0.01), M4(x, y + 0.03 * k, z, a), K.cueroO],
    [CAJA(0.02 * k, 0.03 * k, 0.074 * k, 0.004), M4(x, y + 0.008 * k, z, a), K.laton],
  ];
};
/** Correa alrededor del cuerpo, con hebilla. */
const correa = (rx, rz, y, al) => [
  [
    masa(
      [
        [y - al, rx * 0.97, rz * 0.97],
        [y - al * 0.7, rx * 1.03, rz * 1.03],
        [y + al * 0.7, rx * 1.03, rz * 1.03],
        [y + al, rx * 0.97, rz * 0.97],
      ],
      { n: 16, sub: 1, col: K.cueroO },
    ),
  ],
  [CAJA(0.085, al * 2.5, 0.03, 0.006), M4(0, y, rz * 1.04), K.acero],
  [CAJA(0.03, al * 1.7, 0.036, 0.004), M4(0, y, rz * 1.04), K.grisO],
];
/** Cable rojo. */
const cable = (pts, r = 0.011, col = K.rojo) => [tubo(pts, r, r, 7, 5), null, col];

/* ── tronco: 0 en la cadera, en metros ── */
const TOR = [
  [-0.2, 0.085, 0.085],
  [-0.14, 0.15, 0.125],
  [-0.05, 0.172, 0.14],
  [0.05, 0.142, 0.118],
  [0.15, 0.146, 0.118],
  [0.26, 0.19, 0.142],
  [0.38, 0.232, 0.158],
  [0.46, 0.215, 0.142],
  [0.52, 0.13, 0.11],
  [0.57, 0.078, 0.08],
  [0.66, 0.068, 0.072, 0, 0.012],
];
const torso = () =>
  aLo(
    [
      [masa(TOR, { n: 20, col: (a, y) => (Math.cos(a * 10 + y * 7) > 0.62 && y > -0.08 ? K.muscO : K.musc) })],
      /* faja de chapa y vientre */
      [
        masa(
          [
            [-0.215, 0.06, 0.07],
            [-0.17, 0.115, 0.118],
            [-0.09, 0.165, 0.148],
            [-0.05, 0.15, 0.13],
          ],
          { n: 14, sub: 1, col: (a) => (Math.cos(a) > 0.5 ? K.gris : K.grisO) },
        ),
      ],
      ...par((s) =>
        [0.085, 0.145, 0.205].map((y, i) => [
          ESF(0.045, 8, 6),
          M4(s * 0.045, y, 0.1 + 0.012 * i, s * 0.25, -0.1, 0, 0.98, 0.72, 0.62),
          K.gris,
        ]),
      ),
      /* hueco del pecho: lo que se ve con las puertas abiertas */
      [CAJA(0.3, 0.2, 0.05, 0.02), M4(0, 0.345, 0.135), K.rojoO],
      [CAJA(0.25, 0.15, 0.05, 0.015), M4(0, 0.345, 0.142), '#1a0609'],
      ...[-0.09, -0.03, 0.03, 0.09].flatMap((x, i) => [
        [new T.ConeGeometry(0.016, 0.055, 5), M4(x, 0.4, 0.165, 0, PI), K.esfera],
        [new T.ConeGeometry(0.016, 0.05, 5), M4(x + 0.015, 0.29, 0.165, 0, 0), i % 2 ? K.esfera : K.acero],
      ]),
      /* costillas de cables */
      ...par((s) => [
        cable([
          [s * 0.1, -0.02, 0.13],
          [s * 0.145, 0.07, 0.1],
          [s * 0.135, 0.16, 0.105],
          [s * 0.17, 0.25, 0.12],
        ]),
        cable(
          [
            [s * 0.07, 0.62, 0.02],
            [s * 0.13, 0.555, 0.06],
            [s * 0.2, 0.47, 0.07],
          ],
          0.013,
        ),
        /* mangueras del cuello */
        [
          tubo(
            [
              [s * 0.055, 0.69, -0.02],
              [s * 0.085, 0.6, 0.03],
              [s * 0.06, 0.52, 0.1],
            ],
            (t) => 0.018 + 0.004 * Math.cos(t * 50),
            0,
            16,
            6,
          ),
          null,
          K.grisO,
        ],
      ]),
      /* clavícula de hueso */
      [
        cinta(
          [
            [-0.23, 0.475, 0.055],
            [-0.15, 0.49, 0.125],
            [-0.06, 0.463, 0.165],
            [0, 0.44, 0.176],
            [0.06, 0.463, 0.165],
            [0.15, 0.49, 0.125],
            [0.23, 0.475, 0.055],
          ],
          [0.03, 0.05, 0.042, 0.06, 0.042, 0.05, 0.03],
          0.035,
          0.8,
        ),
        null,
        K.hueso,
      ],
      /* correas de los hombros, hasta la mochila */
      ...par((s) => [
        [
          cinta(
            [
              [s * 0.15, 0.22, 0.13],
              [s * 0.165, 0.34, 0.185],
              [s * 0.15, 0.46, 0.165],
              [s * 0.14, 0.535, 0.05],
              [s * 0.14, 0.52, -0.07],
              [s * 0.13, 0.42, -0.17],
              [s * 0.12, 0.2, -0.14],
            ],
            0.06,
            0.024,
            0.8,
          ),
          null,
          K.cuero,
        ],
        [CAJA(0.07, 0.05, 0.03, 0.006), M4(s * 0.156, 0.425, 0.185, 0, -0.35), K.acero],
        [CAJA(0.05, 0.06, 0.028, 0.006), M4(s * 0.143, 0.52, 0.1, 0, -1.05), K.rojo],
      ]),
      ...correa(0.165, 0.13, 0.225, 0.024),
      ...correa(0.172, 0.142, -0.015, 0.027),
      ...saco(0.62, 0.17, 0.15, 0.222),
      ...saco(1.12, 0.185, 0.15, 0.222),
      ...saco(-0.85, 0.18, 0.15, 0.222),
      ...saco(0.75, 0.185, 0.165, -0.03, 1.12),
      ...saco(1.32, 0.2, 0.17, -0.03, 1.12),
      ...saco(-0.95, 0.195, 0.165, -0.03, 1.05),
      ...saco(-1.75, 0.2, 0.17, -0.03, 1.05),
      /* mochila: caldera de latón con ventana */
      [CAJA(0.24, 0.3, 0.09, 0.02), M4(0, 0.3, -0.175), K.grisO],
      [
        masa(
          [
            [0.12, 0.05, 0.05],
            [0.13, 0.1, 0.1],
            [0.18, 0.112, 0.112],
            [0.38, 0.112, 0.112],
            [0.45, 0.095, 0.095],
            [0.5, 0.05, 0.05],
            [0.52, 0.034, 0.034],
          ],
          { n: 16, sub: 1, col: (a, y) => (y < 0.16 || (y > 0.37 && y < 0.4) ? K.latonO : K.laton) },
        ),
        M4(0, 0, -0.27),
      ],
      [CIL(0.038, 0.038, 0.07, 10), M4(0, 0.545, -0.27), K.latonO],
      [CIL(0.028, 0.028, 0.074, 8), M4(0, 0.547, -0.27), K.muscO],
      [CAJA(0.115, 0.2, 0.03, 0.02), M4(0, 0.28, -0.378), K.latonO],
      [CAJA(0.088, 0.168, 0.034, 0.014), M4(0, 0.28, -0.38), K.vidrio],
      ...par((s) => [
        cable(
          [
            [s * 0.08, 0.2, -0.33],
            [s * 0.2, 0.17, -0.3],
            [s * 0.235, 0.26, -0.2],
            [s * 0.2, 0.36, -0.13],
          ],
          0.02,
        ),
        [CIL(0.028, 0.028, 0.03, 8), M4(s * 0.09, 0.2, -0.335, s * 0.8, PI / 2), K.acero],
      ]),
    ],
    L.tor,
  );
/** Puerta del pecho: 0 en la bisagra, y se abre hacia fuera. `s`: 1, la derecha, de chapa; -1, la izquierda, el depósito. */
const puerta = (s) => {
  const marco = (g, z, c, k = 1) => [CAJA(0.162 * k, 0.172 * k, g, 0.03 * k), M4(-s * 0.082, 0, z), c],
    dentro = M4(-s * 0.082, 0, 0);
  return junta(
    s > 0
      ? [
          marco(0.035, 0, K.grisO),
          marco(0.03, 0.012, K.gris, 0.88),
          /* galones rojos */
          ...[-0.045, 0.0, 0.045].flatMap((y) =>
            [-1, 1].map((k) => [CAJA(0.07, 0.016, 0.012, 0.002), M4(-0.082 + k * 0.026, y, 0.031, 0, 0, -k * 0.6), K.rojo]),
          ),
        ]
      : [
          marco(0.036, 0, K.hueso),
          marco(0.03, 0.012, K.vidrio, 0.82),
          ...lleva(dentro.clone().multiply(M4(-0.028, 0.034, 0.05)), reloj(0.026)),
          [CAJA(0.012, 0.05, 0.008, 0.003), M4(0.13, 0.02, 0.05, 0, 0, -0.35), '#ffd9d6'],
        ],
  );
};

/* ── cabeza ── */
const CASCO = [
  [-0.165, 0.05, 0.06, 0, 0.05],
  [-0.13, 0.092, 0.105, 0, 0.035],
  [-0.06, 0.138, 0.152, 0, 0.012],
  [0.03, 0.158, 0.174, 0, 0],
  [0.105, 0.15, 0.166, 0, -0.008],
  [0.165, 0.112, 0.124, 0, -0.014],
  [0.2, 0.045, 0.05, 0, -0.018],
];
const cabeza = () => {
  /** Media abertura del visor a cada altura: estrecha en la frente, ancha en los ojos y cerrada en la barbilla. */
  const abre = (y) => (y > 0.115 ? 0.01 : y > 0.06 ? 0.78 : y > -0.03 ? 1.12 : y > -0.09 ? 0.92 : 0.62);
  return junta([
    [masa(CASCO, { n: 20, col: (a, y) => (Math.cos(a) > 0.2 && y > 0.045 && Math.sin(a) < 0 ? K.visorC : K.visor) })],
    [
      masa(
        CASCO.map(([y, a, b, x, z]) => [y, a + 0.012, b + 0.012, x, z]),
        { n: 24, abre, gr: 0.07, col: (a, y) => (y < -0.1 ? K.huesoO : K.hueso) },
      ),
    ],
    /* ceja en pico y junta del casco */
    ...par((s) => [
      [CAJA(0.105, 0.036, 0.03, 0.008), M4(s * 0.052, 0.098, 0.15, s * 0.42, -0.32, s * 0.22), K.hueso],
      [CAJA(0.012, 0.008, 0.2, 0.002), M4(s * 0.07, 0.183, 0, 0, 0.12, -s * 0.5), K.huesoO],
      /* oreja: disco, tornillo y aleta */
      [CIL(0.066, 0.072, 0.045, 14), M4(s * 0.168, 0.0, -0.012, 0, 0, PI / 2), K.hueso],
      [CIL(0.048, 0.048, 0.054, 12), M4(s * 0.17, 0.0, -0.012, 0, 0, PI / 2), K.grisO],
      [CAJA(0.06, 0.014, 0.06, 0.003), M4(s * 0.17, 0.0, -0.012, 0, 0.6), K.acero],
      [
        masa(
          [
            [-0.02, 0.018, 0.05],
            [0.04, 0.019, 0.056],
            [0.13, 0.013, 0.036, 0, -0.012],
            [0.235, 0.003, 0.006, 0, -0.034],
          ],
          { n: 6, sub: 1, e: 3, col: (a, y) => (y < 0.04 ? K.huesoO : K.hueso) },
        ),
        M4(s * 0.186, 0.042, -0.03, 0, -0.5, -s * 0.16),
      ],
      /* filtros de latón */
      [CIL(0.034, 0.038, 0.035, 10), M4(s * 0.108, -0.092, 0.108, s * 0.75, PI / 2), K.laton],
      [CIL(0.02, 0.02, 0.042, 8), M4(s * 0.111, -0.092, 0.111, s * 0.75, PI / 2), K.latonO],
      /* colmillos: solo se ven al abrir la mandíbula */
      [new T.ConeGeometry(0.014, 0.075, 5), M4(s * 0.03, -0.118, 0.142, 0, PI), K.esfera],
      [new T.ConeGeometry(0.01, 0.045, 5), M4(s * 0.058, -0.105, 0.13, 0, PI), K.esfera],
    ]),
    [CAJA(0.12, 0.05, 0.05, 0.01), M4(0, -0.115, 0.1), '#2a070b'],
  ]);
};
/** Barbilla blanca con los colmillos de abajo. 0 en la charnela, junto a las orejas. */
const mandibula = () =>
  junta([
    [CAJA(0.115, 0.055, 0.06, 0.018), M4(0, -0.035, 0.155, 0, 0.12), K.hueso],
    [CAJA(0.05, 0.03, 0.064, 0.008), M4(0, -0.03, 0.158, 0, 0.12), K.huesoO],
    ...par((s) => [
      [CAJA(0.02, 0.032, 0.14, 0.006), M4(s * 0.075, -0.012, 0.085, s * 0.12, 0.2), K.huesoO],
      [new T.ConeGeometry(0.012, 0.055, 5), M4(s * 0.022, 0.012, 0.142), K.esfera],
      [new T.ConeGeometry(0.009, 0.036, 5), M4(s * 0.046, 0.006, 0.136), K.esfera],
    ]),
  ]);
/** La raya del visor. */
const raya = () =>
  junta([
    [
      cinta(
        [-0.98, -0.66, -0.33, 0, 0.33, 0.66, 0.98].map((a) => sobre(CASCO, 0.022 - 0.012 * Math.cos(a), a, 1.03)),
        [0.012, 0.024, 0.028, 0.03, 0.028, 0.024, 0.012],
        0.012,
        1,
      ),
    ],
  ]);

/* ── brazos y piernas. Colgando, −z es el frente ── */
/** Dedo de dos falanges; `m`, desde la palma. */
const dedo = (m, l, w) =>
  lleva(m, [
    [CAJA(w, l * 0.52, w, 0.004), M4(0, l * 0.26, 0), K.hueso],
    [ESF(w * 0.55, 6, 4), M4(0, l * 0.54, 0), K.grisO],
    ...lleva(M4(0, l * 0.54, 0, 0, 0.55), [[CAJA(w * 0.86, l * 0.5, w * 0.86, 0.004), M4(0, l * 0.25, 0), K.huesoO]]),
  ]);
const garfio = (m, l, w) =>
  lleva(m, [
    [CAJA(w, 0.05, l * 0.55, 0.008), M4(0, 0, l * 0.27), K.gris],
    [ESF(0.03, 7, 5), M4(0, 0.004, l * 0.55), K.grisO],
    [new T.ConeGeometry(w * 0.72, l * 0.62, 4), M4(0, -0.012, l * 0.82, 0, PI / 2 + 0.22, 0, 0.8, 1, 0.9), K.acero],
  ]);
const miembros = () => ({
  brazo: aLo(
    [
      [
        masa(
          [
            [-0.09, 0.05, 0.05],
            [-0.04, 0.088, 0.088],
            [0.05, 0.094, 0.096],
            [0.15, 0.084, 0.09],
            [0.26, 0.064, 0.066],
            [0.35, 0.05, 0.05],
          ],
          { n: 14, sub: 1, col: (a) => (Math.cos(a * 7) > 0.55 ? K.muscO : K.musc) },
        ),
      ],
      cable([
        [0.05, 0.02, -0.09],
        [0.075, 0.12, -0.075],
        [0.05, 0.23, -0.07],
        [0.06, 0.33, -0.03],
      ]),
      cable([
        [-0.05, 0.02, -0.09],
        [-0.078, 0.12, -0.07],
        [-0.055, 0.24, -0.06],
        [-0.06, 0.33, -0.02],
      ]),
      ...eje(0.056, 0.13, 0.325),
    ],
    L.bra,
  ),
  ante: aLo(
    [
      [
        masa(
          [
            [-0.02, 0.045, 0.045],
            [0.04, 0.056, 0.056],
            [0.2, 0.05, 0.05],
            [0.31, 0.042, 0.042],
          ],
          { n: 10, sub: 1, col: K.musc },
        ),
      ],
      [
        masa(
          [
            [0.0, 0.05, 0.062, 0, 0.006],
            [0.03, 0.078, 0.086, 0, 0.006],
            [0.13, 0.082, 0.086],
            [0.24, 0.064, 0.064],
            [0.285, 0.066, 0.064],
            [0.3, 0.05, 0.05],
          ],
          {
            n: 12,
            sub: 1,
            e: 3,
            abre: (y) => (y > 0.05 && y < 0.23 ? 0.42 : 0.06),
            gr: 0.12,
            col: (a, y) => (y > 0.25 ? K.huesoO : K.hueso),
          },
        ),
        M4(0, 0, 0, PI),
      ],
      [CAJA(0.05, 0.12, 0.03, 0.008), M4(0, -0.02, 0.075, 0, 0.12), K.hueso],
    ],
    L.ant,
  ),
  muslo: aLo(
    [
      [
        masa(
          [
            [-0.07, 0.07, 0.075],
            [-0.02, 0.112, 0.118],
            [0.12, 0.11, 0.118],
            [0.3, 0.084, 0.09],
            [0.42, 0.06, 0.066],
          ],
          { n: 14, sub: 1, col: (a) => (Math.cos(a * 8) > 0.55 ? K.muscO : K.musc) },
        ),
      ],
      /* coraza por delante y por fuera */
      [
        masa(
          [
            [0.015, 0.1, 0.11],
            [0.05, 0.132, 0.14],
            [0.16, 0.128, 0.138],
            [0.3, 0.104, 0.112],
            [0.37, 0.1, 0.106],
            [0.385, 0.078, 0.084],
          ],
          { n: 14, sub: 1, e: 2.6, abre: () => 0.95, gr: 0.1, col: (a, y) => (y > 0.33 ? K.huesoO : K.hueso) },
        ),
      ],
      ...par((s) => [
        [CIL(0.042, 0.042, 0.02, 12), M4(s * 0.128, 0.09, -0.02, 0, 0, PI / 2), K.laton],
        [CIL(0.026, 0.026, 0.026, 10), M4(s * 0.129, 0.09, -0.02, 0, 0, PI / 2), K.latonO],
      ]),
      cable([
        [0.03, -0.04, 0.12],
        [0.05, 0.08, 0.13],
        [0.02, 0.22, 0.115],
        [0.03, 0.36, 0.08],
      ]),
      /* rodilla */
      ...eje(0.06, 0.16, 0.44),
      [CAJA(0.135, 0.17, 0.07, 0.022), M4(0, 0.44, -0.075, 0, -0.12), K.hueso],
      [CAJA(0.1, 0.05, 0.03, 0.01), M4(0, 0.385, -0.104, 0, -0.2), K.huesoO],
    ],
    L.mus,
  ),
  espi: aLo(
    [
      [
        masa(
          [
            [-0.02, 0.045, 0.05],
            [0.06, 0.06, 0.07],
            [0.18, 0.05, 0.058],
            [0.28, 0.042, 0.046],
          ],
          { n: 12, sub: 1, col: K.musc },
        ),
      ],
      [CAJA(0.115, 0.14, 0.06, 0.018), M4(0, 0.14, -0.045, 0, 0.06), K.hueso],
      ...eje(0.056, 0.14, 0.27),
      /* espolón de la corva */
      [CAJA(0.05, 0.13, 0.03, 0.008), M4(0, 0.3, 0.055, 0, 0.25), K.hueso],
    ],
    L.esp,
  ),
  /* mano izquierda: la derecha es el cañón */
  mano: junta([
    [CAJA(0.095, 0.1, 0.05, 0.014), M4(0, 0.03, 0), K.hueso],
    [CAJA(0.07, 0.05, 0.056, 0.008), M4(0, 0.045, 0), K.huesoO],
    [CIL(0.036, 0.04, 0.05, 9), M4(0, -0.02, 0), K.grisO],
    ...[-0.036, -0.012, 0.012, 0.036].flatMap((x, i) => dedo(M4(x, 0.078, 0, 0, 0.18, -x * 4), [0.085, 0.1, 0.098, 0.08][i], 0.021)),
    ...dedo(M4(0.045, 0.03, 0.012, 0, 0.4, -0.8), 0.08, 0.023),
    ...dedo(M4(-0.045, 0.03, 0.012, 0, 0.4, 0.8), 0.05, 0.018),
  ]),
  /* de la corva al tobillo: 0 arriba, y baja */
  bota: junta([
    [
      masa(
        [
          [-CAÑA + 0.03, 0.036, 0.04],
          [-CAÑA + 0.06, 0.062, 0.066, 0, 0.004],
          [-0.2, 0.052, 0.062, 0, 0.002],
          [-0.1, 0.068, 0.08, 0, 0.004],
          [-0.03, 0.074, 0.084, 0, 0.004],
          [0.0, 0.05, 0.056],
        ],
        { n: 12, sub: 1, e: 2.8, col: (a, y) => (y < -0.27 ? K.huesoO : K.hueso) },
      ),
    ],
    [CIL(0.014, 0.014, 0.2, 7), M4(0, -0.18, -0.078, 0, -0.08), K.acero],
    [CIL(0.022, 0.022, 0.11, 8), M4(0, -0.12, -0.086, 0, -0.08), K.latonO],
    ...lleva(M4(0, -CAÑA, 0), eje(0.044, 0.12)),
  ]),
});
/** Pie de ave, desde el tobillo: tres garras delante y una detrás. */
const garra = () =>
  junta([
    [CAJA(0.115, 0.07, 0.12, 0.018), M4(0, 0.01, 0.025, 0, 0.2), K.hueso],
    [CAJA(0.09, 0.05, 0.1, 0.012), M4(0, -0.032, 0.01), K.grisO],
    ...garfio(M4(0, -0.045, 0.06), 0.2, 0.05),
    ...garfio(M4(0.04, -0.045, 0.045, 0.62), 0.18, 0.045),
    ...garfio(M4(-0.04, -0.045, 0.045, -0.62), 0.18, 0.045),
    ...garfio(M4(0, -0.045, -0.03, PI), 0.12, 0.042),
  ]);
/** El cañón: del codo a la boca. −z queda arriba al apuntar. */
const canon = () =>
  aLo(
    [
      ...eje(0.062, 0.15, 0),
      [
        masa(
          [
            [0.0, 0.045, 0.05],
            [0.03, 0.078, 0.09],
            [0.2, 0.084, 0.098],
            [0.26, 0.07, 0.085, 0, -0.01],
            [0.6, 0.06, 0.07, 0, -0.016],
            [0.63, 0.045, 0.05, 0, -0.012],
          ],
          { n: 14, sub: 1, e: 4, col: (a, y) => (Math.cos(a) > 0.35 && y > 0.22 ? K.grisO : y > 0.2 && y < 0.25 ? K.huesoO : K.hueso) },
        ),
      ],
      /* costillas de abajo */
      ...[0.3, 0.35, 0.4, 0.45, 0.5].map((y) => [CAJA(0.1, 0.022, 0.05, 0.006), M4(0, y, 0.048), K.muscO]),
      [CAJA(0.128, 0.16, 0.04, 0.01), M4(0, 0.14, 0.09), K.huesoO],
      [CAJA(0.05, 0.09, 0.03, 0.006), M4(0, 0.36, -0.09), K.grisO],
      [CAJA(0.03, 0.05, 0.03, 0.006), M4(0, 0.55, -0.088), K.huesoO],
      /* boca */
      [CIL(0.036, 0.04, 0.09, 12), M4(0, 0.66, -0.012), K.grisO],
      [CIL(0.042, 0.042, 0.025, 12), M4(0, 0.705, -0.012), K.muscO],
      [CIL(0.024, 0.024, 0.03, 10), M4(0, 0.706, -0.012), K.rojoO],
      cable(
        [
          [0.05, 0.12, -0.1],
          [0.11, 0.06, -0.13],
          [0.12, -0.06, -0.09],
          [0.07, -0.14, -0.02],
        ],
        0.015,
      ),
    ],
    L.can,
  );
/** Las dos luces del cañón. */
const piloto = () =>
  aLo(
    par((s) => [[CAJA(0.012, 0.09, 0.022, 0.003), M4(s * 0.083, 0.14, -0.02), '#fff']]),
    L.can,
  );
/** Hombrera de cristal: brilla según la sangre que lleva. */
const hombro = () =>
  junta([
    [new T.SphereGeometry(0.128, 16, 9, 0, TAU, 0, PI * 0.56), M4(0, 0, 0, 0, 0, 0, 1, 1.02, 1.1), '#fff'],
    [new T.SphereGeometry(0.03, 7, 5), M4(-0.045, 0.108, 0.05, 0, 0, 0, 1, 0.45, 1), '#ffe9e6'],
  ]);
const aro = () =>
  junta([
    [new T.TorusGeometry(0.131, 0.014, 6, 20), M4(0, -0.02, 0, 0, PI / 2, 0, 1, 1.1, 1), K.hueso],
    [CAJA(0.03, 0.02, 0.27, 0.006), M4(0, 0.118, 0, 0, 0, 0, 1, 1, 0.6), K.hueso],
    ...lleva(M4(0, 0.045, 0.125, 0, -0.35), reloj(0.036)),
  ]);
/** Lo que hay dentro de las dos ventanas: 0 abajo y 1 arriba. */
const sangre = () => junta([[CAJA(1, 1, 1, 0.02), M4(0, 0.5, 0), '#fff']]);
/** Tramo de los brazos de las sierras: 0 en una punta y 1 en la otra. */
const tramo = () =>
  junta([
    [
      masa(
        [
          [-0.04, 0.03, 0.03],
          [0.0, 0.05, 0.05],
          [0.12, 0.036, 0.036],
          [0.8, 0.028, 0.028],
          [1, 0.04, 0.04],
          [1.04, 0.02, 0.02],
        ],
        { n: 8, sub: 1, col: (a, y) => (y < 0.1 || y > 0.88 ? K.grisO : K.hueso) },
      ),
    ],
    [CIL(0.014, 0.014, 0.6, 6), M4(0.045, 0.5, 0), K.rojo],
  ]);
/** Sierra circular en el plano xz. */
const sierra = () =>
  junta([
    [CIL(0.2, 0.2, 0.018, 20), null, K.acero],
    [CIL(0.13, 0.13, 0.026, 16), null, '#c7ccd4'],
    [CIL(0.05, 0.05, 0.06, 10), null, K.rojo],
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU;
      return [
        new T.ConeGeometry(0.032, 0.075, 4),
        M4(Math.sin(a) * 0.215, 0, Math.cos(a) * 0.215, a + 0.5, PI / 2, 0, 0.9, 1, 0.35),
        '#dfe4ea',
      ];
    }),
  ]);
/** Aguja que dispara: punta en +y. */
const aguja = () =>
  junta([
    [CIL(0.03, 0.03, 0.44, 6), null, '#ffffff'],
    [new T.ConeGeometry(0.06, 0.28, 6), M4(0, 0.34, 0), '#ffffff'],
    [CIL(0.066, 0.066, 0.14, 7), M4(0, -0.24, 0), K.rojo],
  ]);
/** Punta del arpón: punta en +y, como el bastón. */
const arpon = () =>
  junta([
    [CIL(0.018, 0.018, 0.34, 7), M4(0, -0.05, 0), K.acero],
    [new T.ConeGeometry(0.05, 0.2, 5), M4(0, -0.3, 0, 0, PI), '#dfe4ea'],
    ...[0, 1, 2].map((i) => [
      new T.ConeGeometry(0.02, 0.15, 4),
      M4(Math.sin((i * TAU) / 3) * 0.045, -0.19, Math.cos((i * TAU) / 3) * 0.045, (i * TAU) / 3, -0.55),
      K.rojo,
    ]),
  ]);
/** Los dientes que se cierran sobre la presa. */
const colmillo = () => junta([[new T.ConeGeometry(0.13, 0.52, 5).translate(0, 0.26, 0), null, '#fffaf0']]);

/* ── postura ── */
const nuevo = () => ({
  dep: 0,
  apu: 0,
  ret: 0,
  ban: 0,
  bar: -1,
  lado: 1,
  muerde: -1,
  /* amortiguado y sitios que se calculan al posar */
  a: 0,
  b: 0,
  m: 0,
  pie: [v3(), v3()],
  pd: [0, 0],
  codo: [v3(), v3()],
  mano: [v3(), v3()],
  /* pata de atrás: cadera, rodilla, corva, pie, hacia dónde va la caña y cuánto cuelga la garra */
  tri: { h: v3(), r: v3(), t: v3(), pie: v3(), d: v3(), pd: 0 },
});
const _p = v3(),
  _q = v3(),
  _d = v3(),
  _e = v3(),
  _f = v3();
/** De la corva al pie: endereza la caña y deja el pie en su sitio. `z`: lo adelantado que va el pie; `up`, lo levantado que está. */
function caña(z, up, sy, cy, o) {
  const a = clamp(0.15 + 0.22 * z + 0.12 * up, -0.05, 0.3);
  return o.set(-sy * a, Math.sqrt(CAÑA * CAÑA - a * a), -cy * a);
}
/** La pata de atrás. Da el paso entre los de las otras dos, y parada se planta como un trípode. */
function trasera(c, S, w, ik, cad = c.j[0], an = null) {
  const q = S.tri,
    s = c.esc,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    sp = Math.hypot(c.vel.x, c.vel.z),
    mv = clamp(sp / 2.5, 0, 1) * (1 - c.aire),
    zan = clamp(sp * 0.105, 0, 0.62) * 0.82,
    f = c.fase + PI / 2,
    /* hacia dónde anda, visto desde él */
    dx = sp > 0.3 ? (c.vel.x * cy - c.vel.z * sy) / sp : 0,
    dz = sp > 0.3 ? (c.vel.x * sy + c.vel.z * cy) / sp : 1,
    /* al dibujarla pisa como las otras dos, a medio paso entre ellas */
    o = an && pisada(frac(an.uL + 0.25), an.S, an.lar / s, an.r, 0.6),
    av = (o ? o.z : Math.sin(f) * zan) * mv,
    x = lerp(dx * av, 0.02, c.aire),
    y = lerp(0.09 + (o ? o.y - 0.09 : Math.max(0, Math.cos(f)) * (0.1 + zan * 0.42)) * mv, 0.3, c.aire),
    z = c.desl ? -0.62 : lerp(lerp(-0.5, -0.3, mv) + dz * av, -0.52, c.aire);
  q.h.copy(cad).addScaledVector(_d.set(sy, 0, cy), -0.1 * s);
  q.h.y -= 0.05 * s;
  q.pie.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
  if (w && !c.aire && mv < 0.5) {
    const g = w.h(q.pie.x, q.pie.z) + 0.09 * s;
    if (Math.abs(g - c.p.y) < 0.35) q.pie.y = Math.max(q.pie.y, g);
  }
  const up = clamp((q.pie.y - c.p.y - 0.09 * s) / (0.3 * s), 0, 1);
  caña(clamp(z + 0.3, -0.6, 0.6), up, sy, cy, _e);
  q.t.copy(q.pie).addScaledVector(_e, s);
  ik(q.h, q.t, L.mus * s, L.esp * s, _q.set(sy, 0.12, cy), q.r);
  q.pie.copy(q.t).addScaledVector(_e, -s);
  q.d.copy(_e).normalize();
  q.pd = up * 0.95;
}
/** Las tres patas al dibujarse: con los pies donde los pone el andar de todos, corva atrás y garra plana. */
function patas(c, Q, an) {
  const S = c.chu,
    s = c.esc,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw);
  if (!S) return; // recién creado: aún no tiene postura
  for (const [h, r, t, k] of [
    [9, 10, 11, -1],
    [12, 13, 14, 1],
  ]) {
    const i = k > 0 ? 1 : 0,
      F = S.pie[i].copy(Q[t]),
      z = clamp(((F.x - c.p.x) * sy + (F.z - c.p.z) * cy) / s, -0.6, 0.6),
      up = clamp((F.y - c.p.y - 0.09 * s) / (0.3 * s), 0, 1);
    caña(z, up, sy, cy, _e);
    Q[t].copy(F).addScaledVector(_e, s);
    ik(Q[h], Q[t], L.mus * s, L.esp * s, _q.set(sy + cy * k * 0.22, 0.12, cy - sy * k * 0.22), Q[r]);
    F.copy(Q[t]).addScaledVector(_e, -s);
    c.dp[i].copy(_e).normalize();
    S.pd[i] = up * 0.95;
  }
  trasera(c, S, c.mu, ik, Q[0], an);
}
/** Caído, la de atrás cuelga de la cadera entre las otras dos, sin hundirse más que ellas. */
function arrastra(c, S, j) {
  const q = S.tri,
    s = c.esc,
    /* hacia atrás: perpendicular al tronco y a los hombros */
    a = _d.subVectors(j[1], j[0]).normalize(),
    b = _p.crossVectors(_q.subVectors(j[6], j[3]), a).normalize(),
    en = (o, i, k, t) => {
      o.addVectors(j[i], j[k])
        .multiplyScalar(0.5)
        .addScaledVector(b, -t * s);
      o.y = Math.max(o.y, Math.min(j[i].y, j[k].y));
    };
  q.h.copy(j[0]).addScaledVector(b, -0.1 * s);
  en(q.r, 10, 13, 0.06);
  en(q.t, 11, 14, 0.26);
  /* cada hueso, con su largo */
  for (const [m, n, l] of [
    [q.h, q.r, L.mus],
    [q.r, q.t, L.esp],
  ]) {
    _q.subVectors(n, m);
    n.copy(m).addScaledVector(_q, (l * s) / Math.max(0.01, _q.length()));
  }
  q.d.subVectors(q.r, q.t).normalize();
  q.pie.copy(q.t).addScaledVector(q.d, -CAÑA * s);
}
function posa(c, dt, w, ik) {
  const s = c.esc,
    j = c.j,
    S = (c.chu ??= nuevo()),
    { pata, at } = c;
  /* ni cocea ni lanza: de la postura de siempre se quedan el andar y el peso */
  c.pata = c.at = 0;
  c.constructor.prototype.posa.call(c, dt, w);
  c.pata = pata;
  c.at = at;
  const yaw = c.yaw,
    sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    P = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
  S.a = amor(S.a, Math.max(S.apu, S.ban * 0.6), 20, dt);
  S.b = amor(S.b, S.ban, 11, dt);
  /* mordisco: se echa encima, abre la boca y la cierra de golpe */
  const mu = S.muerde >= 0 ? Math.sin(clamp(S.muerde * 1.15, 0, 1) * PI) : 0;
  if (mu > 0) {
    j[0].addScaledVector(_d.set(sy, 0, cy), 0.12 * mu * s);
    j[0].y -= 0.1 * mu * s;
    for (const i of [1, 3, 4, 5, 6, 7, 8]) {
      j[i].addScaledVector(_d, 0.4 * mu * s);
      j[i].y -= 0.2 * mu * s;
    }
    j[2].addScaledVector(_d, 0.62 * mu * s);
    j[2].y -= 0.24 * mu * s;
  }
  /* el Banquete lo pone derecho, con el pecho por delante */
  if (S.b > 0.01) {
    _d.set(sy, 0, cy);
    j[1].addScaledVector(_d, 0.05 * S.b * s);
    j[2].addScaledVector(_d, -0.06 * S.b * s);
    j[2].y += 0.03 * S.b * s;
  }
  /* patas de ave: rodilla delante, corva detrás y el pie en su sitio */
  c.dp ??= [v3(), v3()];
  for (const [h, r, t, k] of [
    [9, 10, 11, -1],
    [12, 13, 14, 1],
  ]) {
    const i = k > 0 ? 1 : 0,
      F = S.pie[i].copy(j[t]),
      z = clamp(((F.x - c.p.x) * sy + (F.z - c.p.z) * cy) / s, -0.6, 0.6),
      up = clamp((F.y - c.p.y - 0.09 * s) / (0.3 * s), 0, 1);
    if (mu > 0) j[h].addScaledVector(_d.set(sy, 0, cy), 0.12 * mu * s);
    caña(z, up, sy, cy, _e);
    j[t].copy(F).addScaledVector(_e, s);
    ik(j[h], j[t], L.mus * s, L.esp * s, _q.set(sy + cy * k * 0.22, 0.12, cy - sy * k * 0.22), j[r]);
    F.copy(j[t]).addScaledVector(_e, -s);
    c.dp[i].copy(_e).normalize();
    S.pd[i] = up * 0.95;
  }
  trasera(c, S, w, ik);
  /* cañón: colgando, en diagonal; al apuntar, recto y pegado al costado */
  const hd = j[6],
    a = S.a;
  P(0.36, 1.06 - 0.26 * c.agacha, -0.06, _p);
  P(0.42, 0.88 - 0.26 * c.agacha, 0.26, _q);
  P(0.33, 1.08 - 0.3 * c.agacha, 0.04 - 0.12 * S.ret, _e);
  P(0.27, 1.1 - 0.3 * c.agacha + 0.06 * S.ret, 0.36 - 0.12 * S.ret, _f);
  _p.lerp(_e, a);
  _q.lerp(_f, a);
  /* corriendo, el brazo acompaña */
  const mv = clamp(Math.hypot(c.vel.x, c.vel.z) / 5, 0, 1) * (1 - a);
  _q.addScaledVector(_d.set(sy, 0, cy), Math.sin(c.fase) * 0.16 * mv * s);
  _p.addScaledVector(_d, Math.sin(c.fase) * 0.08 * mv * s);
  if (mu > 0) {
    _p.addScaledVector(_d, 0.2 * mu * s);
    _q.addScaledVector(_d, 0.1 * mu * s);
    _q.y -= 0.2 * mu * s;
  }
  /* el codo no se separa del hombro más que su hueso */
  _e.subVectors(_p, hd);
  _p.copy(hd).addScaledVector(_e, (L.bra * s) / Math.max(0.01, _e.length()));
  _f.subVectors(_q, _p).normalize();
  if (!(c.kM > 0.5)) {
    j[7].copy(_p);
    j[8].copy(_p).addScaledVector(_f, L.can * s);
  }
  /* la izquierda agarra al morder */
  if (mu > 0) {
    P(-0.16 + 0.1 * mu, 1.05 - 0.15 * mu, 0.5 + 0.35 * mu, _q);
    j[5].lerp(_q, mu);
    ik(j[3], j[5], L.bra * s, L.ant * s, _q.set(-cy, -0.5, sy), j[4]);
  }
  c.giraC = 0;
  c.alza = -0.3 * mu;
  S.m = S.muerde >= 0 ? (S.muerde < 0.38 ? suave(0, 0.18, S.muerde) : 1 - suave(0.38, 0.5, S.muerde)) : amor(S.m, 0, 18, dt);
  /* brazos de las sierras: salen del pecho, esperan en alto y barren de lado a lado */
  if (S.b > 0.02) {
    const b = S.b,
      q = S.bar >= 0 ? S.bar : -1;
    for (const k of [-1, 1]) {
      const i = k > 0 ? 1 : 0,
        /* en el barrido, las dos dan una vuelta entera a su alrededor */
        g = q >= 0 ? k * 0.85 + S.lado * TAU * suave(0, 1, q) : k * (0.62 + 0.08 * Math.sin(TI.value * 5 + k)),
        r = q >= 0 ? 1.25 + 1.65 * Math.sin(q * PI) : 0.95,
        y = q >= 0 ? 0.95 : 1.35 + 0.05 * Math.sin(TI.value * 6 + k * 1.3);
      P(Math.sin(g) * r * 0.62 * b, lerp(1.1, y + 0.45, b), 0.1 + Math.cos(g) * r * 0.5 * b, S.codo[i]);
      P(Math.sin(g) * r * b, lerp(1.1, y, b), 0.1 + Math.cos(g) * r * b, S.mano[i]);
    }
  }
}

/* ── lo que va suelto, en cada fotograma ── */
const _m = new T.Matrix4(),
  _n = new T.Matrix4(),
  _E = new T.Euler(),
  _s = new T.Vector3(),
  _k = new T.Color(),
  UNO = new T.Color('#fff');
const en = (b, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
  _n.makeRotationFromEuler(_E.set(rx, ry, rz, 'YXZ'))
    .scale(_s.set(sx, sy, sz))
    .setPosition(x, y, z);
  return _m.multiplyMatrices(b, _n);
};
const APAGADO = new T.Color('#4a1016'),
  VIVO = new T.Color('#ff1f2a');
function pon(t, c, tor, cab, rx, entre) {
  const S = (c.chu ??= nuevo()),
    col = c.tinte || UNO,
    s = c.esc,
    P = (k, m, q = col) => t['chupon-' + k].put(m, q),
    d = S.dep,
    /* con el Banquete a punto, late */
    la = d >= 0.5 ? 0.5 + 0.5 * Math.max(0, Math.sin(TI.value * 7)) ** 3 : 0,
    b = S.b,
    X = 1 / L.tor; // el tronco se estira a lo largo: sus piezas sueltas van en esa medida
  /* puertas del pecho */
  P('petoI', en(tor, -0.166, 0.345 * X, 0.155, -0.2 - b * 1.9, 0, 0, 1, X, 1));
  if (d > 0.01) {
    _n.copy(_m);
    /* la sangre, pegada a su puerta */
    _m.multiplyMatrices(_n.clone(), M4(0.082, -0.066, 0.03, 0, 0, 0, 0.124, 0.132 * d, 0.012));
    P('sangre', _m, _k.copy(VIVO).multiplyScalar(1.25 + 0.9 * la));
    P('sangre', en(tor, 0, 0.198 * X, -0.397, 0, 0, 0, 0.08, 0.164 * d * X, 0.012), _k);
  }
  P('petoD', en(tor, 0.166, 0.345 * X, 0.155, 0.2 + b * 1.9, 0, 0, 1, X, 1));
  /* hombreras */
  _k.copy(APAGADO).lerp(VIVO, d * 0.8 + la * 0.2);
  if (c.tinte) _k.copy(c.tinte);
  else _k.multiplyScalar(1 + 0.5 * la);
  for (const [i, k] of [
    [3, -1],
    [6, 1],
  ]) {
    /* siguen al hombro y se abren con el brazo */
    _d.subVectors(c.jd[i + 1], c.jd[i])
      .normalize()
      .negate();
    _p.copy(rx).multiplyScalar(k * 0.55);
    _d.add(_p).normalize();
    _p.copy(c.jd[i]).addScaledVector(rx, k * 0.02 * s);
    _q.copy(_p).addScaledVector(_d, s);
    _n.copy(entre(_p, _q, rx, s, s));
    P('hombro', _n, _k);
    P('aro', _n);
  }
  /* cara */
  P('mandi', en(cab, 0, -0.075, -0.005, 0, S.m * 0.75));
  if (!c.tinte) P('raya', en(cab, 0, 0, 0), _k.copy(VIVO).multiplyScalar(2.2 + S.m * 1.5 + b));
  /* cañón */
  _n.copy(entre(c.jd[7], c.jd[8], rx, s, s));
  P('canon', _n);
  if (!c.tinte) P('piloto', _n, _k.copy(VIVO).multiplyScalar(1.6 + 3 * S.ret));
  /* pata de atrás, con las piezas de las otras dos */
  const q3 = S.tri,
    co = c.f.col,
    gk = s * (G.estilo?.gordo || 1);
  if (c.rag) arrastra(c, S, c.jd);
  t['muslo-chupon'].put(entre(q3.h, q3.r, rx, gk, gk), co[2]);
  t['espi-chupon'].put(entre(q3.r, q3.t, rx, gk, gk), co[3]);
  _q.copy(q3.t).addScaledVector(q3.d, s);
  t['bota-chupon'].put(entre(q3.t, _q, rx, s, s), co[5]);
  if (c.rag) P('garra', entre(q3.pie, _q.copy(q3.pie).addScaledVector(q3.d, s), rx, s, s));
  else {
    _m.makeRotationFromEuler(_E.set(q3.pd, c.yaw, 0, 'YXZ'))
      .scale(_s.setScalar(s))
      .setPosition(q3.pie);
    P('garra', _m);
  }
  /* pies: planos en el suelo, colgando en el aire */
  for (const i of [0, 1]) {
    const k = i ? 1 : -1;
    if (c.rag) {
      _d.subVectors(c.jd[i ? 13 : 10], c.jd[i ? 14 : 11]).normalize();
      S.pie[i].copy(c.jd[i ? 14 : 11]).addScaledVector(_d, -CAÑA * s);
      _q.copy(S.pie[i]).addScaledVector(_d, s);
      P('garra', entre(S.pie[i], _q, rx, s, s));
      continue;
    }
    _m.makeRotationFromEuler(_E.set(S.pd[i], c.yaw + k * 0.16, 0, 'YXZ'))
      .scale(_s.setScalar(s))
      .setPosition(S.pie[i]);
    P('garra', _m);
  }
  if (b > 0.02 && !c.rag)
    for (const i of [0, 1]) {
      const k = i ? 1 : -1;
      _p.set(k * 0.07, 0.36 * X, 0.14).applyMatrix4(tor);
      P('tramo', entre(_p, S.codo[i], rx, s, s));
      P('tramo', entre(S.codo[i], S.mano[i], rx, s * 0.85, s * 0.85));
      _m.makeRotationFromEuler(_E.set(0.5 * Math.min(1, 1 + S.bar), c.yaw + TI.value * 34 * k, 0, 'YXZ'))
        .scale(_s.setScalar(s * lerp(0.3, 1.25, b)))
        .setPosition(S.mano[i]);
      P('sierra', _m);
    }
}
const piezas = () => ({
  petoI: puerta(-1),
  petoD: puerta(1),
  sangre: sangre(),
  hombro: hombro(),
  aro: aro(),
  mandi: mandibula(),
  raya: raya(),
  canon: canon(),
  piloto: piloto(),
  garra: garra(),
  tramo: tramo(),
  sierra: sierra(),
  aguja: aguja(),
  arpon: arpon(),
  colmillo: colmillo(),
});

const CHUPON = {
  juego: miembros,
  torso,
  cabeza,
  forma: {
    hom: 1.42,
    cad: 1.25,
    alto: 1.05,
    bra: 1.12,
    enc: 0.05,
    cab: 1,
    pie: 0.09,
    g: [1, 1, 1, 1, 1.05, 1],
    /** El brazo derecho acaba en el cañón: ni antebrazo ni mano. */
    manco: true,
    col: ['#fff', '#fff', '#fff', '#fff', '#fff', '#fff'],
  },
  posa,
  medio: 0.7,
  patas,
  extra: {
    piezas,
    n: { sangre: 2, hombro: 2, aro: 2, garra: 3, tramo: 4, sierra: 2, aguja: 12, colmillo: 2 },
    luz: ['sangre', 'raya', 'piloto', 'aguja'],
    pon,
  },
};

export { CHUPON };
