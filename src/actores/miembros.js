/**
 * Brazos, piernas, manos y botas. Se modelan a lo largo del hueso (0 arriba, 1 en la articulación de abajo) con el grosor en metros.
 * Colgando, +z es la espalda y −z, el frente. Pasan un poco de los dos extremos: así el codo y la rodilla no hacen escalón al doblarse.
 * Los guardias comparten un juego en blanco que cada uno tiñe; los que salen de uno en uno llevan el suyo ya pintado.
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { junta, masa, par, pelo, rosco } from './modelo.js';

const PI = Math.PI;
/* ── perfiles ── */
/** Brazo desnudo: hombro redondo, bíceps por delante y codo estrecho. */
const BRAZO = [
  [-0.36, 0.03, 0.03],
  [-0.3, 0.08, 0.08],
  [-0.1, 0.122, 0.122],
  [0.14, 0.118, 0.12],
  [0.4, 0.106, 0.112],
  [0.62, 0.098, 0.102],
  [0.84, 0.078, 0.082],
  [0.96, 0.078, 0.084, 0, 0.006],
  [1.07, 0.078, 0.082],
  [1.16, 0.04, 0.04],
];
/** Encima del brazo: el hombro en gota, el bíceps delante y el tríceps detrás. Van sueltos para que la tinta los separe. */
const HOMBRO = [
  [-0.38, 0.03, 0.03],
  [-0.31, 0.092, 0.094],
  [-0.14, 0.144, 0.142],
  [0.06, 0.15, 0.144],
  [0.24, 0.128, 0.122],
  [0.37, 0.09, 0.08],
  [0.44, 0.03, 0.03],
];
const BICEPS = [
  [0.14, 0.03, 0.03, 0, -0.03],
  [0.26, 0.072, 0.062, 0, -0.05],
  [0.46, 0.09, 0.08, 0, -0.058],
  [0.64, 0.078, 0.066, 0, -0.046],
  [0.8, 0.04, 0.035, 0, -0.03],
  [0.84, 0.02, 0.02, 0, -0.028],
];
const TRICEPS = [
  [0.1, 0.03, 0.03, 0, 0.03],
  [0.24, 0.076, 0.06, 0, 0.046],
  [0.44, 0.088, 0.066, 0, 0.05],
  [0.62, 0.068, 0.05, 0, 0.044],
  [0.72, 0.03, 0.025, 0, 0.04],
];
const ANTE = [
  [-0.17, 0.03, 0.03],
  [-0.1, 0.074, 0.076],
  [0.06, 0.102, 0.098],
  [0.22, 0.124, 0.112],
  [0.38, 0.116, 0.106],
  [0.58, 0.09, 0.084],
  [0.78, 0.07, 0.066],
  [1, 0.064, 0.06],
];
/** El músculo que va del codo a la muñeca por fuera. */
const SUPINADOR = [
  [-0.14, 0.03, 0.02, 0, -0.03],
  [0.0, 0.076, 0.05, 0, -0.052],
  [0.2, 0.092, 0.058, 0, -0.064],
  [0.42, 0.07, 0.044, 0, -0.056],
  [0.62, 0.036, 0.026, 0, -0.05],
  [0.7, 0.015, 0.015, 0, -0.046],
];
const MANGA = [
  [-0.36, 0.03, 0.03],
  [-0.28, 0.07, 0.07],
  [-0.1, 0.108, 0.108],
  [0.14, 0.112, 0.114],
  [0.45, 0.096, 0.098],
  [0.78, 0.09, 0.092],
  [0.98, 0.094, 0.1],
  [1.1, 0.078, 0.084],
  [1.18, 0.03, 0.03],
];
const PUÑO = [
  [-0.17, 0.03, 0.03],
  [-0.1, 0.078, 0.082],
  [0.08, 0.092, 0.094],
  [0.35, 0.092, 0.092],
  [0.66, 0.088, 0.088],
  [0.7, 0.05, 0.05],
];
const MUSLO = [
  [-0.16, 0.05, 0.05],
  [-0.1, 0.11, 0.115],
  [0.06, 0.136, 0.142],
  [0.32, 0.124, 0.13],
  [0.62, 0.104, 0.108],
  [0.86, 0.098, 0.102],
  [1.0, 0.1, 0.106, 0, -0.008],
  [1.1, 0.084, 0.09],
  [1.17, 0.03, 0.03],
];
/** Pernera metida en la caña de la bota: arriba tela, abajo cuero. */
const PERNERA = [
  [-0.12, 0.04, 0.04],
  [-0.05, 0.09, 0.096],
  [0.1, 0.1, 0.106],
  [0.26, 0.108, 0.114, 0, 0.008],
  [0.4, 0.106, 0.11, 0, 0.006],
  [0.46, 0.08, 0.08],
];
const CAÑA = [
  [0.38, 0.09, 0.092, 0, 0.004],
  [0.4, 0.114, 0.118, 0, 0.004],
  [0.47, 0.118, 0.122, 0, 0.004],
  [0.5, 0.106, 0.11, 0, 0.004],
  [0.7, 0.098, 0.106, 0, 0.006],
  [0.9, 0.086, 0.096],
  [1.02, 0.09, 0.1],
  [1.12, 0.06, 0.07],
];
/** Pliegues de tela: más cerca de la articulación `y0`. */
const arruga =
  (y0, k = 0.045) =>
  (a, y) =>
    1 + k * Math.sin(y * 34 + Math.sin(a) * 2.2) * Math.exp(-(((y - y0) / 0.24) ** 2));
const anillo = (y, r, rz, alto, col) => [
  masa(
    [
      [y - alto, r * 0.94, rz * 0.94],
      [y - alto * 0.7, r, rz],
      [y + alto * 0.7, r, rz],
      [y + alto, r * 0.94, rz * 0.94],
    ],
    { n: 12, sub: 1, col },
  ),
];

/* ── manos y pies: en metros, desde la muñeca o el tobillo ── */
/** Puño cerrado. `d`: color de los dedos; `som`: el de los huecos entre ellos. */
const puño = (g, d, som) =>
  junta([
    [
      masa(
        [
          [-0.08, 0.05, 0.05],
          [-0.035, 0.07, 0.076],
          [0.02, 0.079, 0.089],
          [0.052, 0.074, 0.086],
          [0.09, 0.07, 0.082],
          [0.112, 0.04, 0.06],
        ],
        { n: 10, sub: 1, e: 2.7, col: (a, y) => (y > 0.05 ? som : g) },
      ),
    ],
    ...[-0.063, -0.021, 0.021, 0.063].map((z) => [ESF(0.026, 6, 4), M4(0, 0.082, z, 0, 0, 0, 3.05, 1.4, 0.94), d]),
    /* el pulgar, doblado sobre los dedos */
    [ESF(0.026, 6, 4), M4(0, 0.022, -0.083, 0.35, 0, 0, 1.2, 1.7, 0.95), d],
    [ESF(0.024, 6, 4), M4(0, 0.068, -0.098, -0.2, 0, 0, 1.15, 1.35, 0.8), d],
  ]);
/** Pie de lado a lado: se modela del talón a la punta y se tumba. */
const tumba = (s, o) => masa(s, o).rotateX(PI / 2);
/** Los tacos, algo más claros que la suela. */
const dibujo = (c) => '#' + new T.Color(c).lerp(CLARO, 0.22).getHexString();
const CLARO = new T.Color('#8a7f78');
const pie = (cuero, punta, suela) =>
  junta([
    [
      tumba(
        [
          [-0.14, 0.04, 0.035, 0, 0.012],
          [-0.12, 0.074, 0.07, 0, 0.002],
          [-0.02, 0.083, 0.088, 0, -0.008],
          [0.08, 0.084, 0.074, 0, 0.006],
          [0.17, 0.096, 0.064, 0, 0.016],
          [0.235, 0.083, 0.052, 0, 0.02],
          [0.28, 0.045, 0.03, 0, 0.022],
        ],
        { n: 12, sub: 1, e: 2.9, col: (a, y) => (y > 0.12 ? punta : cuero) },
      ),
    ],
    [
      tumba(
        [
          [-0.144, 0.04, 0.012, 0, 0.072],
          [-0.126, 0.076, 0.018, 0, 0.074],
          [-0.02, 0.074, 0.016, 0, 0.072],
          [0.07, 0.078, 0.016, 0, 0.072],
          [0.17, 0.097, 0.018, 0, 0.074],
          [0.24, 0.083, 0.018, 0, 0.066],
          [0.286, 0.042, 0.014, 0, 0.052],
        ],
        { n: 10, sub: 1, e: 4, col: suela },
      ),
    ],
    /* tacón y dibujo de la suela: en la patada es lo que se ve */
    [CAJA(0.136, 0.022, 0.085, 0.006), M4(0, -0.094, -0.086), suela],
    ...[0.075, 0.118, 0.161, 0.204].map((z, i) => [
      CAJA([0.12, 0.15, 0.158, 0.136][i], 0.016, 0.02, 0.004),
      M4(0, -0.09, z),
      dibujo(suela),
    ]),
    [ESF(0.09, 8, 5), M4(0, 0.03, -0.012), cuero],
  ]);

/* ── juegos completos ── */
const V = {
  piel: '#6f8f45',
  pielO: '#5b7a38',
  guante: '#3d2c24',
  guanteO: '#241a17',
  tela: '#2b2a34',
  bota: '#5a3c28',
  botaO: '#3d2a1f',
  suela: '#1f1814',
};
const JUEGOS = {
  /** Cardo: brazos al aire, mitones y pantalón metido en la bota. */
  cardo: () => ({
    brazo: junta([
      [masa(BRAZO, { n: 12, sub: 1, col: (a, y) => (y > 0.8 && Math.cos(a) < -0.5 ? V.pielO : V.piel) })],
      [masa(HOMBRO, { n: 12, sub: 1, col: V.piel })],
      [masa(BICEPS, { n: 10, sub: 1, col: V.piel })],
      [masa(TRICEPS, { n: 10, sub: 1, col: V.piel })],
    ]),
    ante: junta([
      [masa(ANTE, { n: 12, sub: 1, col: V.piel })],
      [masa(SUPINADOR, { n: 10, sub: 1, col: V.piel })],
      [
        masa(
          [
            [0.7, 0.084, 0.08],
            [0.73, 0.098, 0.092],
            [0.9, 0.092, 0.086],
            [1.05, 0.074, 0.074],
          ],
          { n: 12, col: V.guante },
        ),
      ],
      anillo(0.82, 0.1, 0.094, 0.03, V.guanteO),
    ]),
    muslo: junta([[masa(MUSLO, { n: 14, f: arruga(0.92), col: V.tela })]]),
    espi: junta([
      [masa(PERNERA, { n: 12, f: arruga(0.3, 0.06), col: V.tela })],
      [masa(CAÑA, { n: 12, col: (a, y) => (y < 0.5 ? V.botaO : V.bota) })],
      anillo(0.66, 0.108, 0.116, 0.03, V.botaO),
      anillo(0.86, 0.098, 0.108, 0.03, V.botaO),
      [CAJA(0.03, 0.09, 0.05, 0.008), M4(0.105, 0.66, 0), '#c79a55'],
      [CAJA(0.03, 0.09, 0.05, 0.008), M4(-0.105, 0.66, 0), '#c79a55'],
    ]),
    mano: puño(V.guante, V.piel, V.guanteO),
    bota: pie(V.bota, V.botaO, V.suela),
  }),
  /** Guardias: abrigo, guantes y botas altas, en grises para que cada uno ponga su color. */
  guardia: () => ({
    brazo: junta([[masa(MANGA, { n: 12, sub: 1, f: arruga(0.86, 0.05), col: '#fff' })]]),
    ante: junta([
      [masa(PUÑO, { n: 12, sub: 1, f: arruga(0.05, 0.05), col: '#fff' })],
      [
        masa(
          [
            [0.6, 0.086, 0.086],
            [0.63, 0.106, 0.106],
            [0.88, 0.11, 0.11],
            [0.92, 0.09, 0.09],
            [0.93, 0.04, 0.04],
          ],
          { n: 12, sub: 1, col: '#c4c4c4' },
        ),
      ],
      [CIL(0.056, 0.056, 0.4, 8), M4(0, 0.9, 0), '#6a6a6a'],
    ]),
    muslo: junta([
      [masa(MUSLO, { n: 12, sub: 1, f: arruga(0.9), col: '#fff' })],
      [ESF(0.07, 8, 6), M4(0, 0.98, -0.07, 0, 0, 0, 1.05, 1.9, 0.75), '#b8b8b8'],
    ]),
    espi: junta([
      [
        masa(
          [
            [-0.08, 0.05, 0.05],
            [0.02, 0.092, 0.098],
            [0.06, 0.11, 0.116],
            [0.12, 0.112, 0.118],
            [0.15, 0.1, 0.106, 0, 0.004],
            [0.36, 0.098, 0.108, 0, 0.012],
            [0.62, 0.084, 0.092, 0, 0.004],
            [0.88, 0.078, 0.088],
            [1.02, 0.084, 0.094],
            [1.12, 0.06, 0.07],
          ],
          { n: 12, sub: 1, col: (a, y) => (y < 0.13 ? '#c4c4c4' : '#fff') },
        ),
      ],
      anillo(0.36, 0.105, 0.116, 0.028, '#8e8e8e'),
      anillo(0.6, 0.092, 0.1, 0.028, '#8e8e8e'),
      anillo(0.82, 0.086, 0.096, 0.028, '#8e8e8e'),
    ]),
    mano: puño('#fff', '#e2e2e2', '#7a7a7a'),
    bota: pie('#fff', '#bdbdbd', '#4a4a4a'),
  }),
  /** Placas de hierro para brazos y piernas. Lo que falta, del juego de guardia. */
  chapa: () => ({
    ante: junta([
      [masa(PUÑO, { n: 12, sub: 1, col: '#6b6b6b' })],
      [
        masa(
          [
            [-0.06, 0.09, 0.09],
            [-0.02, 0.116, 0.116],
            [0.3, 0.118, 0.114],
            [0.62, 0.1, 0.098],
            [0.82, 0.11, 0.108],
            [0.85, 0.09, 0.09],
          ],
          { n: 12, sub: 1, col: (a, y) => (y < 0.02 || y > 0.72 ? '#c9c9c9' : '#fff') },
        ),
      ],
      anillo(0.24, 0.121, 0.118, 0.035, '#5e5650'),
      anillo(0.6, 0.106, 0.104, 0.035, '#5e5650'),
      ...[0.12, 0.42].flatMap((y) =>
        [0.7, 2.44, 3.84, 5.58].map((a) => [ESF(0.013, 6, 4), M4(Math.sin(a) * 0.118, y, Math.cos(a) * 0.115), '#fff']),
      ),
      [CIL(0.056, 0.056, 0.4, 8), M4(0, 0.9, 0), '#5a5a5a'],
    ]),
    espi: junta([
      [
        masa(
          [
            [-0.08, 0.05, 0.05],
            [0.04, 0.1, 0.106],
            [0.14, 0.116, 0.122],
            [0.34, 0.11, 0.12, 0, 0.008],
            [0.64, 0.094, 0.102],
            [0.88, 0.1, 0.11],
            [0.98, 0.09, 0.1],
            [1.12, 0.06, 0.07],
          ],
          { n: 12, sub: 1, col: (a, y) => (Math.cos(a) > 0.45 ? '#6a6058' : y > 0.8 ? '#c9c9c9' : '#fff') },
        ),
      ],
      /* rodillera de dos placas */
      [ESF(0.1, 10, 7), M4(0, 0.0, -0.05, 0, 0, 0, 1.05, 2.5, 0.85), '#d8d8d8'],
      [ESF(0.03, 7, 5), M4(0, 0.0, -0.132, 0, 0, 0, 1, 2.4, 0.8), '#fff'],
      anillo(0.34, 0.115, 0.124, 0.032, '#5e5650'),
      anillo(0.66, 0.1, 0.108, 0.032, '#5e5650'),
      ...[0.22, 0.5, 0.78].flatMap((y) =>
        [2.5, 3.78].map((a) => [ESF(0.013, 6, 4), M4(Math.sin(a) * 0.112, y, Math.cos(a) * 0.118), '#fff']),
      ),
    ]),
  }),
  /** Papá Noel: mangas con vuelta de borrego. */
  noel: () => {
    const rojo = '#a8242c',
      bor = '#e4dcc6';
    return {
      brazo: junta([[masa(MANGA, { n: 12, sub: 1, f: arruga(0.86, 0.05), col: rojo })]]),
      ante: junta([
        [masa(PUÑO, { n: 12, sub: 1, f: arruga(0.05, 0.05), col: rojo })],
        [rosco(0.088, 0.044, 14, 7), M4(0, 0.78, 0, 0, PI / 2, 0, 1, 1, 2.6), bor],
        [CIL(0.056, 0.056, 0.4, 8), M4(0, 0.9, 0), V.guanteO],
      ]),
      muslo: junta([
        [masa(MUSLO, { n: 12, sub: 1, f: arruga(0.9), col: '#3a3b40' })],
        [ESF(0.075, 8, 6), M4(0, 0.98, -0.07, 0, 0, 0, 1.05, 1.9, 0.75), '#26272c'],
      ]),
      espi: junta([
        [masa(PERNERA, { n: 12, f: arruga(0.3, 0.06), col: '#3a3b40' })],
        [masa(CAÑA, { n: 12, col: (a, y) => (y < 0.5 ? V.botaO : V.bota) })],
        anillo(0.7, 0.106, 0.114, 0.03, V.botaO),
      ]),
      mano: puño(V.guante, V.guante, V.guanteO),
      bota: pie(V.bota, V.botaO, V.suela),
    };
  },
  /** Krampus: pelo a mechones, manos con garras y pezuñas. */
  krampus: () => {
    const pel = '#463a40',
      pel2 = '#65535a',
      piel = '#8a4a46',
      uña = '#e0d4b0';
    return {
      brazo: junta([
        [masa(BRAZO, { n: 12, col: pel })],
        ...pelo(8, 0.12, 0.12, 0.3, pel, pel2, { z: 1, cae: 0.35 }),
        ...pelo(7, 0.1, 0.55, 0.3, pel2, pel, { z: 1, cae: 0.3, a0: 0.4 }),
        ...pelo(6, 0.075, 0.92, 0.26, pel, pel2, { z: 1, cae: 0.3 }),
      ]),
      ante: junta([
        [masa(ANTE, { n: 12, col: piel })],
        [rosco(0.088, 0.036, 14, 7), M4(0, 0.6, 0, 0, PI / 2, 0, 1, 1, 1.8), '#cbbd98'],
        [
          masa(
            [
              [0.64, 0.094, 0.09],
              [0.67, 0.106, 0.1],
              [0.9, 0.098, 0.092],
              [0.93, 0.08, 0.076],
            ],
            { n: 12, sub: 1, col: '#5a3a26' },
          ),
        ],
      ]),
      muslo: junta([
        [masa(MUSLO, { n: 12, sub: 1, col: pel })],
        ...pelo(8, 0.12, 0.42, 0.3, pel2, pel, { z: 1, cae: 0.28, gor: 0.08 }),
        ...pelo(8, 0.095, 0.84, 0.28, pel, pel2, { z: 1, cae: 0.28, a0: 0.3, gor: 0.075 }),
      ]),
      espi: junta([
        [
          masa(
            [
              [-0.12, 0.04, 0.04],
              [-0.04, 0.09, 0.096],
              [0.18, 0.1, 0.112, 0, 0.014],
              [0.5, 0.078, 0.084],
              [0.84, 0.066, 0.07],
              [1.05, 0.07, 0.074],
            ],
            { n: 10, col: pel },
          ),
        ],
        ...pelo(7, 0.085, 0.36, 0.28, pel2, pel, { z: 1, cae: 0.3 }),
        ...pelo(9, 0.066, 0.86, 0.26, pel, pel2, { z: 1, cae: 0.45, a0: 0.3 }),
      ]),
      mano: junta([
        [
          masa(
            [
              [-0.07, 0.045, 0.045],
              [-0.01, 0.06, 0.074],
              [0.06, 0.056, 0.084],
              [0.09, 0.03, 0.06],
            ],
            { n: 10, e: 2.6, col: piel },
          ),
        ],
        ...[-0.06, -0.02, 0.02, 0.06].flatMap((z) => [
          [CIL(0.017, 0.02, 0.1, 6), M4(0, 0.115, z * 1.15, 0, z * 3), piel],
          [new T.ConeGeometry(0.018, 0.08, 5), M4(0, 0.2, z * 1.4, 0, z * 3), uña],
        ]),
        [CIL(0.018, 0.024, 0.09, 6), M4(0, 0.05, -0.1, 0, -0.9), piel],
        [new T.ConeGeometry(0.018, 0.07, 5), M4(0, 0.1, -0.155, 0, -0.7), uña],
      ]),
      /* pezuña partida */
      bota: junta(
        par((s) => [
          [
            tumba(
              [
                [-0.09, 0.02, 0.03, s * 0.035, 0.01],
                [-0.06, 0.04, 0.062, s * 0.036, 0.022],
                [0.05, 0.046, 0.062, s * 0.042, 0.028],
                [0.14, 0.04, 0.042, s * 0.05, 0.044],
                [0.19, 0.012, 0.014, s * 0.05, 0.064],
              ],
              { n: 8, e: 2.6, col: (a, y) => (y > 0.09 ? '#4b3f3c' : '#241d1c') },
            ),
          ],
        ]),
      ),
    };
  },
  /** Perro de nieve: patas finas con escarcha y zarpas. */
  perro: () => {
    const pata = (gor) =>
        junta([
          [
            masa(
              [
                [-0.2, 0.03, 0.03],
                [-0.1, 0.085 * gor, 0.1 * gor],
                [0.2, 0.085 * gor, 0.105 * gor],
                [0.7, 0.056, 0.064],
                [1.06, 0.05, 0.056],
                [1.14, 0.02, 0.02],
              ],
              { n: 10, col: '#a9c4d8' },
            ),
          ],
          ...pelo(5, 0.07 * gor, 0.35, 0.3, '#eef4ff', '#c8dcec', { z: 1, cae: 0.3, gor: 0.05 }),
        ]),
      caña = junta([
        [
          masa(
            [
              [-0.12, 0.03, 0.03],
              [0, 0.054, 0.06],
              [0.5, 0.04, 0.044],
              [1, 0.044, 0.046],
              [1.08, 0.03, 0.03],
            ],
            { n: 9, col: '#eef4ff' },
          ),
        ],
      ]),
      zarpa = (giro) =>
        junta([
          [
            ESF(0.06, 9, 6),
            M4(0, giro ? 0.02 : -0.015, giro ? -0.03 : 0.03, 0, 0, 0, 1.05, giro ? 1.2 : 0.75, giro ? 0.8 : 1.3),
            '#eef4ff',
          ],
          ...[-0.032, 0, 0.032].map((x) => [ESF(0.022, 6, 5), giro ? M4(x, 0.045, -0.075) : M4(x, -0.03, 0.095), '#c8dcec']),
        ]);
    return { brazo: pata(0.95), ante: caña, muslo: pata(1.25), espi: caña, mano: zarpa(1), bota: zarpa(0) };
  },
};
/** Quién lleva juego propio. Los demás, el de guardia. */
const JUEGO = { cardo: 'cardo', noel: 'noel', krampus: 'krampus', perro: 'perro', bruto: 'chapa', escudo: 'chapa' };
const PARTES = ['brazo', 'ante', 'muslo', 'espi', 'mano', 'bota'];

export { JUEGO, JUEGOS, PARTES };
