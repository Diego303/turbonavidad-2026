/**
 * Tragaperras: un tipo con capucha, capa hecha jirones, cazadora y zapatillas, con una riñonera llena de monedas que usa de maza.
 * Las tiras de la capa son cadenas que cuelgan y se retrasan al moverse; la riñonera, un péndulo. Solo es dibujo.
 * Lo que le pasa llega en `c.tra`, que rellena quien lo maneja:
 *   bol        de 0 a 1: lo llena que va la riñonera
 *   apu / ret  tirando monedas y por dónde va el papirotazo, de 0 a 1
 *   gol        de 0 a 1: por dónde va el riñonazo; -1, sin dar
 *   vue        de 0 a 1: saliendo disparado
 *   juega      echa una moneda al aire y la recoge
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU, TI, amor, clamp, lerp, suave, v3 } from '../nucleo/util.js';
import { cinta, junta, masa, par, pinta, sobre, tubo } from './modelo.js';

const PI = Math.PI,
  K = {
    piel: '#d39a70',
    pielO: '#a56f4c',
    barba: '#9b7053',
    pelo: '#17151b',
    capa: '#4a4744',
    capaO: '#34313a',
    dentro: '#28232f',
    cuero: '#6a4526',
    cueroO: '#452c19',
    oro: '#f4b92e',
    oroC: '#ffdf6c',
    oroO: '#b8791a',
    caza: '#26303a',
    cazaO: '#1b222a',
    puño: '#4b3f58',
    puñoO: '#342c3f',
    verde: '#2f9c94',
    morado: '#9a3f86',
    camisa: '#4a382e',
    camisaO: '#392b24',
    pant: '#45434a',
    pantO: '#333138',
    venda: '#38343b',
    vendaO: '#262329',
    zapa: '#e9e2d2',
    zapaO: '#b9b0a0',
    suela: '#8d8478',
    cremallera: '#a9adb5',
  };
const lleva = (m, l) => l.map(([g, q, c]) => [g, m.clone().multiply(q || M4()), c]);
const pliegue =
  (y0, k = 0.05) =>
  (a, y) =>
    1 + k * Math.sin(y * 32 + Math.sin(a) * 2.4) * Math.exp(-(((y - y0) / 0.26) ** 2));

/* ── brazos y piernas. Colgando, −z es el frente ── */
const miembros = () => ({
  brazo: junta([
    [
      masa(
        [
          [-0.32, 0.03, 0.03],
          [-0.24, 0.08, 0.08],
          [-0.06, 0.106, 0.108],
          [0.2, 0.106, 0.11],
          [0.55, 0.096, 0.1],
          [0.9, 0.1, 0.104],
          [1.08, 0.088, 0.09],
          [1.16, 0.03, 0.03],
        ],
        { n: 14, f: pliegue(0.86, 0.07), col: (a) => (Math.abs(Math.sin(a)) > 0.93 ? K.cazaO : K.caza) },
      ),
    ],
  ]),
  ante: junta([
    [
      masa(
        [
          [-0.14, 0.04, 0.04],
          [-0.06, 0.092, 0.094],
          [0.1, 0.106, 0.106],
          [0.26, 0.1, 0.1],
          [0.33, 0.082, 0.082],
        ],
        { n: 14, sub: 1, f: pliegue(0.08, 0.07), col: K.caza },
      ),
    ],
    /* puño de punto */
    [
      masa(
        [
          [0.31, 0.074, 0.074],
          [0.34, 0.086, 0.086],
          [0.47, 0.082, 0.082],
          [0.5, 0.06, 0.06],
        ],
        { n: 20, sub: 1, col: (a) => (Math.cos(a * 10) > 0 ? K.puño : K.puñoO) },
      ),
    ],
    [
      masa(
        [
          [0.42, 0.05, 0.05],
          [0.52, 0.066, 0.062],
          [0.7, 0.06, 0.056],
          [0.84, 0.05, 0.048],
        ],
        { n: 12, sub: 1, col: K.piel },
      ),
    ],
    /* vendas hasta la muñeca */
    [
      masa(
        [
          [0.72, 0.05, 0.048],
          [0.75, 0.064, 0.06],
          [0.96, 0.058, 0.055],
          [1.06, 0.056, 0.054],
        ],
        { n: 12, sub: 4, col: (a, y) => ((((y * 11 + a / TAU) % 1) + 1) % 1 < 0.3 ? K.vendaO : K.venda) },
      ),
    ],
  ]),
  muslo: junta([
    [
      masa(
        [
          [-0.16, 0.05, 0.05],
          [-0.1, 0.106, 0.112],
          [0.06, 0.13, 0.136],
          [0.35, 0.118, 0.124],
          [0.7, 0.1, 0.104],
          [0.96, 0.1, 0.106],
          [1.1, 0.084, 0.09],
          [1.17, 0.03, 0.03],
        ],
        { n: 14, f: pliegue(0.92, 0.07), col: (a) => (Math.abs(Math.sin(a)) > 0.95 ? K.pantO : K.pant) },
      ),
    ],
    [CAJA(0.02, 0.2, 0.09, 0.006), M4(0.118, 0.55, 0), K.pantO],
    [CAJA(0.02, 0.2, 0.09, 0.006), M4(-0.118, 0.55, 0), K.pantO],
  ]),
  espi: junta([
    [
      masa(
        [
          [-0.12, 0.04, 0.04],
          [-0.05, 0.094, 0.1],
          [0.14, 0.104, 0.112],
          [0.34, 0.094, 0.1],
          [0.5, 0.092, 0.096],
          [0.6, 0.098, 0.102],
          [0.66, 0.066, 0.07],
        ],
        { n: 14, f: pliegue(0.5, 0.09), col: K.pant },
      ),
    ],
    [
      masa(
        [
          [0.62, 0.06, 0.062],
          [0.65, 0.074, 0.078],
          [0.75, 0.07, 0.074],
          [0.78, 0.055, 0.056],
        ],
        { n: 18, sub: 1, col: (a) => (Math.cos(a * 9) > 0 ? K.puño : K.puñoO) },
      ),
    ],
    [CIL(0.054, 0.056, 0.32, 9), M4(0, 0.9, 0), '#cfc8ba'],
  ]),
  /* guante sin dedos */
  mano: junta([
    [
      masa(
        [
          [-0.07, 0.048, 0.044],
          [-0.02, 0.054, 0.05],
          [0.03, 0.062, 0.06],
          [0.075, 0.06, 0.058],
          [0.085, 0.04, 0.04],
        ],
        { n: 10, sub: 1, e: 2.8, col: (a, y) => (y < 0 ? K.venda : K.vendaO) },
      ),
    ],
    ...[-0.042, -0.014, 0.014, 0.042].flatMap((x, i) => [
      [ESF(0.0155, 7, 5), M4(x, 0.083, -0.012, 0, 0, 0, 1, 1.5, 1.15), K.vendaO],
      [CIL(0.0125, 0.0115, 0.05, 6), M4(x, 0.112, 0.004, 0, 0.5), K.piel],
      [ESF(0.0125, 6, 5), M4(x, 0.128, 0.022, 0, 0.9, 0, 1, 1.7, 1), i % 2 ? K.piel : K.pielO],
    ]),
    [ESF(0.017, 7, 5), M4(0.052, 0.045, 0.034, 0, 0.5, -0.5, 1, 2.1, 1), K.piel],
    [ESF(0.017, 7, 5), M4(-0.052, 0.045, 0.034, 0, 0.5, 0.5, 1, 1.3, 1), K.vendaO],
  ]),
  /* zapatilla alta, con cordones y la puntera sucia */
  bota: junta([
    [
      masa(
        [
          [-0.145, 0.04, 0.03, 0, 0.018],
          [-0.12, 0.07, 0.05, 0, 0.012],
          [-0.02, 0.078, 0.062, 0, 0.008],
          [0.09, 0.08, 0.05, 0, 0.022],
          [0.18, 0.088, 0.04, 0, 0.034],
          [0.245, 0.07, 0.032, 0, 0.042],
          [0.275, 0.03, 0.018, 0, 0.048],
        ],
        { n: 12, sub: 1, e: 2.6, col: (a, y) => (y > 0.2 ? K.zapaO : y < -0.08 ? K.zapaO : K.zapa) },
      ).rotateX(PI / 2),
    ],
    [
      masa(
        [
          [-0.155, 0.05, 0.014, 0, 0.076],
          [-0.13, 0.08, 0.022, 0, 0.074],
          [0.0, 0.084, 0.022, 0, 0.074],
          [0.18, 0.1, 0.022, 0, 0.074],
          [0.265, 0.082, 0.022, 0, 0.07],
          [0.3, 0.034, 0.014, 0, 0.066],
        ],
        { n: 10, sub: 1, e: 4, col: (a) => (Math.cos(a) > 0.3 ? K.suela : '#f6f1e6') },
      ).rotateX(PI / 2),
    ],
    /* caña alta */
    [
      masa(
        [
          [-0.05, 0.066, 0.09, 0, 0.002],
          [0.03, 0.07, 0.084, 0, -0.01],
          [0.11, 0.08, 0.088, 0, -0.016],
          [0.15, 0.08, 0.086, 0, -0.016],
          [0.155, 0.055, 0.062, 0, -0.016],
        ],
        { n: 12, sub: 1, e: 2.6, col: (a, y) => (y > 0.1 || (y > 0.02 && Math.cos(a) < -0.6) ? K.zapaO : K.zapa) },
      ),
    ],
    [CAJA(0.062, 0.13, 0.05, 0.012), M4(0, 0.1, 0.068, 0, -0.3), '#fffaf0'],
    ...[0, 1, 2, 3, 4].map((i) => [
      CAJA(0.098, 0.015, 0.02, 0.004),
      M4(0, 0.095 - i * 0.034, 0.082 + i * 0.024, 0, -0.75, i % 2 ? 0.16 : -0.16),
      K.suela,
    ]),
    ...par((s) => [[CAJA(0.012, 0.035, 0.1, 0.004), M4(s * 0.08, -0.02, 0.0), K.zapaO]]),
  ]),
});

/* ── tronco: 0 en la cadera y 1 en el cuello ── */
const CAMISA = [
    [-0.1, 0.19, 0.15],
    [0.2, 0.186, 0.146],
    [0.5, 0.21, 0.156],
    [0.8, 0.236, 0.165],
    [0.98, 0.2, 0.14],
    [1.08, 0.12, 0.11],
  ],
  CAZA = [
    [-0.12, 0.214, 0.176],
    [-0.02, 0.232, 0.19],
    [0.1, 0.25, 0.2],
    [0.4, 0.262, 0.198],
    [0.7, 0.29, 0.206],
    [0.92, 0.28, 0.19],
    [1.06, 0.18, 0.15],
  ],
  MANTO = [
    [0.54, 0.435, 0.3, 0, -0.01],
    [0.72, 0.43, 0.295, 0, -0.01],
    [0.88, 0.425, 0.285, 0, -0.01],
    [1.0, 0.36, 0.262, 0, -0.012],
    [1.1, 0.2, 0.175, 0, -0.012],
    [1.2, 0.165, 0.155, 0, -0.012],
  ],
  abreC = (y) => 0.5 - 0.16 * clamp((y - 0.5) / 0.5, 0, 1),
  abreM = (y) => lerp(0.62, 0.1, clamp((y - 0.56) / 0.42, 0, 1));
/** Moneda: canto en y. */
const moneda = (r = 0.19) => [
  [CIL(r, r, 0.05, 18), null, K.oro],
  [CIL(r * 0.78, r * 0.78, 0.062, 16), null, K.oroC],
  [CAJA(r * 0.26, 0.072, r * 0.92, 0.004), null, K.oroO],
];
const torso = () =>
  junta([
    /* pantalón */
    [
      masa(
        [
          [-0.42, 0.05, 0.05],
          [-0.34, 0.14, 0.12],
          [-0.18, 0.196, 0.152],
          [0.02, 0.196, 0.152],
        ],
        { n: 14, col: K.pant },
      ),
    ],
    [CAJA(0.03, 0.4, 0.02, 0.004), M4(0, -0.17, 0.15), K.pantO],
    [masa(CAMISA, { n: 16, f: (a, y) => 1 + 0.02 * Math.sin(y * 20 + a * 4), col: K.camisa })],
    /* cuello y escote */
    [
      masa(
        [
          [0.9, 0.12, 0.12, 0, 0.02],
          [1.05, 0.088, 0.086, 0, 0.018],
          [1.36, 0.07, 0.074, 0, 0.03],
        ],
        { n: 10, col: K.piel },
      ),
    ],
    [new T.ConeGeometry(0.05, 0.16, 4), M4(0, 0.96, 0.128, 0, PI - 0.24, 0, 1, 1.6, 0.5), K.pielO],
    /* cazadora */
    [
      masa(CAZA, {
        n: 22,
        abre: abreC,
        gr: 0.08,
        f: (a, y) => 1 + 0.03 * Math.sin(y * 22 + a * 3),
        col: (a, y) => (y < 0.04 ? (Math.cos(a * 22) > 0 ? K.puño : K.puñoO) : K.caza),
      }),
    ],
    ...par((s) => [
      [
        cinta(
          [-0.1, 0.1, 0.35, 0.6, 0.85, 1.0].map((y) => sobre(CAZA, y, s * (abreC(y) + 0.02), 1.03)),
          0.036,
          0.024,
        ),
        null,
        K.verde,
      ],
      [
        cinta(
          [-0.1, 0.1, 0.35, 0.6, 0.85, 1.0].map((y) => sobre(CAZA, y, s * (abreC(y) - 0.05), 1.035)),
          0.016,
          0.03,
        ),
        null,
        K.cremallera,
      ],
      /* ribete del pecho y bolsillo */
      [
        cinta(
          [0.62, 0.86, 1.15].map((a, i) => sobre(CAZA, 0.62 + i * 0.05, s * a, 1.04)),
          0.02,
          0.02,
        ),
        null,
        K.morado,
      ],
      [
        cinta(
          [
            [0.14, 0.72],
            [0.3, 0.88],
          ].map(([y, a]) => sobre(CAZA, y, s * a, 1.04)),
          0.026,
          0.022,
        ),
        null,
        K.verde,
      ],
    ]),
    /* bandolera: del hombro a la cadera contraria, con un cartucho de monedas y dos bolsas */
    [
      cinta(
        [
          [-0.17, 0.92, 0.13],
          [-0.1, 0.72, 0.21],
          [0.0, 0.48, 0.235],
          [0.1, 0.24, 0.225],
          [0.19, 0.06, 0.17],
        ],
        0.062,
        0.028,
        0.8,
      ),
      null,
      K.cuero,
    ],
    ...lleva(M4(-0.07, 0.66, 0.245, 0, 0, 0.9, 1, 1.9, 1), [
      [CIL(0.034, 0.034, 0.12, 9), null, K.cueroO],
      ...[-0.046, -0.028, 0.028, 0.046].map((y) => [CIL(0.041, 0.041, 0.012, 11), M4(0, y, 0), y < 0 ? K.oro : K.oroC]),
    ]),
    ...[
      [0.02, 0.42, 0.262],
      [0.095, 0.24, 0.252],
    ].flatMap(([x, y, z]) =>
      lleva(M4(x, y, z, x * 2, 0, 0.42), [
        [CAJA(0.08, 0.17, 0.05, 0.01), null, K.cuero],
        [CAJA(0.088, 0.07, 0.058, 0.01), M4(0, 0.055, 0), K.cueroO],
        [ESF(0.011, 6, 4), M4(0, 0.03, 0.032), K.oro],
      ]),
    ),
    /* lo que la capa cubre de los hombros */
    [
      masa(MANTO, {
        n: 26,
        abre: abreM,
        gr: 0.07,
        f: (a, y) => 1 + (0.05 + 0.05 * (1.1 - y)) * Math.cos(a * 9),
        col: (a) => (Math.cos(a * 9) < -0.75 ? K.capaO : K.capa),
      }),
    ],
    /* broche */
    [CAJA(0.17, 0.085, 0.03, 0.008), M4(0, 1.0, 0.222, 0, -0.35), K.cuero],
    ...par((s) => [
      [CAJA(0.03, 0.12, 0.042, 0.006), M4(s * 0.078, 1.0, 0.22, 0, -0.35), K.oroO],
      [ESF(0.012, 6, 4), M4(s * 0.03, 1.0, 0.245), K.oro],
    ]),
  ]);

/* ── cabeza ── */
const CAPU = [
    [-0.24, 0.17, 0.17, 0, -0.012],
    [-0.15, 0.186, 0.196, 0, -0.024],
    [0, 0.196, 0.214, 0, -0.026],
    [0.1, 0.19, 0.212, 0, -0.026],
    [0.19, 0.15, 0.176, 0, -0.028],
    [0.25, 0.09, 0.116, 0, -0.042],
    [0.285, 0.03, 0.045, 0, -0.07],
  ],
  abreH = (y) => (y > 0.17 ? 0.04 : y > 0.1 ? 0.56 : y > -0.1 ? 0.86 : 0.6);
const cabeza = () =>
  junta([
    /* cara: sombra de barba de la boca para abajo */
    [
      masa(
        [
          [-0.172, 0.03, 0.028, 0, 0.056],
          [-0.156, 0.062, 0.05, 0, 0.05],
          [-0.1, 0.096, 0.094, 0, 0.032],
          [-0.03, 0.118, 0.124, 0, 0.012],
          [0.05, 0.13, 0.138, 0, 0],
          [0.12, 0.12, 0.13, 0, -0.008],
          [0.17, 0.07, 0.08, 0, -0.012],
        ],
        { n: 18, col: (a, y) => (y < -0.085 || (y < -0.03 && Math.abs(Math.sin(a)) > 0.72) ? K.barba : K.piel) },
      ),
    ],
    /* nariz */
    [
      tubo(
        [
          [0, 0.045, 0.128],
          [0, 0.01, 0.15],
          [0, -0.022, 0.168],
          [0, -0.034, 0.142],
        ],
        [0.012, 0.017, 0.024, 0.014],
        0,
        6,
        6,
      ),
      null,
      K.piel,
    ],
    ...par((s) => [
      [ESF(0.012, 6, 4), M4(s * 0.017, -0.026, 0.148), K.pielO],
      /* ojos entornados y cejas de pillo: una más alta que la otra */
      [ESF(0.026, 9, 7), M4(s * 0.05, 0.022, 0.12, s * 0.25, 0, 0, 1.2, 0.62, 0.7), '#f6f2e6'],
      [ESF(0.012, 7, 6), M4(s * 0.05 + 0.006, 0.02, 0.1365), '#22384a'],
      [ESF(0.029, 9, 6), M4(s * 0.05, 0.036, 0.117, s * 0.25, 0.1, s * 0.2, 1.3, 0.42, 0.85), K.piel],
      [ESF(0.025, 9, 6), M4(s * 0.05, 0.006, 0.118, s * 0.25, 0, 0, 1.2, 0.3, 0.8), K.pielO],
      [
        tubo(
          [
            [s * 0.012, 0.046 + (s > 0 ? 0.012 : 0), 0.146],
            [s * 0.05, 0.064 + (s > 0 ? 0.018 : 0), 0.143],
            [s * 0.09, 0.05 + (s > 0 ? 0.01 : 0), 0.118],
          ],
          [0.009, 0.013, 0.004],
          0,
          6,
          5,
        ),
        null,
        K.pelo,
      ],
      /* bigote */
      [
        tubo(
          [
            [s * 0.003, -0.05, 0.151],
            [s * 0.03, -0.056, 0.15],
            [s * 0.062, -0.073, 0.132],
          ],
          [0.0095, 0.0125, 0.003],
          0,
          6,
          6,
        ),
        null,
        K.pelo,
      ],
      /* pelo que asoma por los lados */
      ...[0, 1, 2].map((i) => [
        cinta(
          [
            [s * (0.095 - i * 0.01), 0.12, 0.105],
            [s * (0.122 + i * 0.004), 0.04, 0.09 - i * 0.02],
            [s * (0.118 + i * 0.012), -0.08, 0.085 - i * 0.025],
            [s * (0.105 + i * 0.016), -0.17 - i * 0.02, 0.09 - i * 0.02],
          ],
          [0.05, 0.045, 0.035, 0.008],
          0.018,
          1,
        ),
        null,
        i % 2 ? '#25222b' : K.pelo,
      ]),
    ]),
    /* media sonrisa */
    [
      tubo(
        [
          [-0.03, -0.09, 0.128],
          [0.005, -0.094, 0.132],
          [0.045, -0.078, 0.118],
        ],
        [0.005, 0.0085, 0.004],
        0,
        6,
        5,
      ),
      null,
      '#5f3324',
    ],
    /* flequillo */
    ...[
      [-0.07, 0.03, 0.02],
      [-0.03, 0.055, -0.03],
      [0.015, 0.062, 0.035],
      [0.055, 0.045, 0.05],
      [0.09, 0.02, 0.03],
    ].map(([x, l, d], i) => [
      cinta(
        [
          [x * 0.9, 0.155, 0.1],
          [x, 0.12, 0.142],
          [x + d, 0.12 - l * 1.25, 0.146 - Math.abs(x) * 0.22],
        ],
        [0.05, 0.042, 0.004],
        0.016,
        1,
      ),
      null,
      i % 2 ? '#25222b' : K.pelo,
    ]),
    /* capucha */
    [
      masa(CAPU, {
        n: 22,
        sub: 3,
        abre: abreH,
        gr: 0.1,
        f: (a, y) => 1 + 0.025 * Math.cos(a * 5) * clamp(1 - y * 3, 0, 1),
        col: (a, y) => (y < -0.19 ? K.capaO : K.capa),
      }),
    ],
    [
      masa(
        CAPU.map(([y, a, b, x, z]) => [y, a * 0.86, b * 0.86, x, z - 0.012]),
        { n: 14, sub: 1, abre: (y) => abreH(y) + 0.5, gr: 0.02, col: K.dentro },
      ),
    ],
    /* el borde, que se vuelve hacia fuera */
    ...par((s) => [
      [
        cinta(
          [-0.23, -0.15, -0.05, 0.05, 0.12, 0.165, 0.19].map((y) => {
            const a = y > 0.1 ? lerp(0.74, 0.02, clamp((y - 0.1) / 0.09, 0, 1)) : y > -0.1 ? 0.86 : 0.66;
            return sobre(CAPU, y, s * a, 1.05);
          }),
          0.045,
          0.04,
          1,
        ),
        null,
        K.capaO,
      ],
    ]),
  ]);

/* ── piezas sueltas ── */
/** Trozo de tela: de 0 a 1 a lo largo. Por fuera, gris; por dentro, morado oscuro. */
const tela = () =>
  pinta(new T.BoxGeometry(1, 1.08, 1).toNonIndexed().translate(0, 0.5, 0), (x, y, z) =>
    z > 0.49 ? K.dentro : z < -0.49 ? K.capa : K.capaO,
  );
/** El último trozo, roto. */
const jiron = () => {
  const s = new T.Shape();
  [
    [-0.5, -0.05],
    [-0.5, 0.5],
    [-0.36, 1],
    [-0.2, 0.55],
    [-0.04, 0.8],
    [0.12, 0.42],
    [0.3, 1.12],
    [0.5, 0.36],
    [0.5, -0.05],
  ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  return pinta(g.index ? g.toNonIndexed() : g, (x, y, z) => (z > 0.49 ? K.dentro : z < -0.49 ? K.capa : K.capaO));
};
/** La riñonera, colgando de su asa: 0 en el centro. */
const rinonera = () =>
  junta([
    [
      masa(
        [
          [-0.13, 0.05, 0.035],
          [-0.11, 0.11, 0.07],
          [-0.03, 0.165, 0.092],
          [0.05, 0.16, 0.086],
          [0.1, 0.12, 0.06],
          [0.115, 0.07, 0.03],
        ],
        { n: 16, e: 2.5, f: (a, y) => 1 + 0.04 * Math.sin(a * 5 + y * 30), col: (a, y) => (y < -0.04 ? '#3a3230' : '#4d4440') },
      ),
    ],
    /* cremallera abierta y monedas asomando */
    [
      tubo(
        [
          [-0.13, 0.06, 0.07],
          [-0.05, 0.02, 0.1],
          [0.05, 0.02, 0.1],
          [0.13, 0.06, 0.07],
        ],
        0.009,
        0.009,
        8,
        5,
      ),
      null,
      K.cremallera,
    ],
    ...[-0.075, -0.025, 0.028, 0.08].flatMap((x, i) => lleva(M4(x, 0.075 - Math.abs(x) * 0.2, 0.072, i * 0.5, 1.1, 0.3), moneda(0.036))),
    [CAJA(0.2, 0.012, 0.02, 0.004), M4(0, -0.045, 0.092), K.cremallera],
    ...lleva(M4(0.09, -0.02, 0.096, 0, PI / 2), moneda(0.024)),
    ...par((s) => [[CAJA(0.05, 0.06, 0.035, 0.008), M4(s * 0.15, 0.08, 0, 0, 0, s * 0.7), K.cueroO]]),
  ]);
const asa = () => pinta(new T.BoxGeometry(1, 1, 1).toNonIndexed().translate(0, 0.5, 0), () => K.cuero);
const piezas = () => ({ tela: tela(), jiron: jiron(), rinonera: rinonera(), asa: asa(), moneda: junta(moneda()) });

/* ── postura ── */
/** Cada tira de la capa: ángulo alrededor del cuerpo (0 es el frente), ancho, largo, tono. Las estrechas vuelan más. */
const TIRAS = [
    [0.62, 0.2, 1.02, 1],
    [0.76, 0.21, 1.1, 0.86],
    [0.89, 0.21, 1.16, 1],
    [1.0, 0.22, 1.12, 0.9],
    [1.11, 0.21, 1.18, 1],
    [1.24, 0.21, 1.08, 0.86],
    [1.38, 0.2, 1.0, 1],
    [0.5, 0.105, 1.12, 1.15],
    [0.7, 0.1, 1.34, 1.3],
    [0.95, 0.095, 1.42, 1.3],
    [1.3, 0.1, 1.36, 1.3],
    [1.5, 0.105, 1.14, 1.15],
    [0.27, 0.085, 0.78, 1.15],
    [1.73, 0.085, 0.74, 1.15],
  ].map(([a, w, l, k]) => ({ a: a * PI, w, l, c: new T.Color(k, k, k) })),
  TRAMOS = 7;
const nuevo = () => ({ bol: 1, apu: 0, ret: 0, gol: -1, vue: 0, juega: false, a: 0, v: 0, t0: 0, ti: null, bp: v3(), bv: v3(), ya: false });
const _p = v3(),
  _q = v3(),
  _d = v3(),
  _e = v3(),
  _r = v3();
function posa(c, dt, w, ik) {
  const s = c.esc,
    j = c.j,
    S = (c.tra ??= nuevo()),
    { pata, at } = c;
  /* no patea ni lanza bastones: de la postura de siempre se quedan el andar y el peso */
  c.pata = c.at = 0;
  c.constructor.prototype.posa.call(c, dt, w);
  c.pata = pata;
  c.at = at;
  const yaw = c.yaw,
    sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    ag = 0.32 * c.agacha,
    P = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + (y - ag) * s, c.p.z + (-x * sy + z * cy) * s),
    mv = clamp(Math.hypot(c.vel.x, c.vel.z) / 4, 0, 1);
  S.a = amor(S.a, S.apu, 22, dt);
  S.v = amor(S.v, S.vue, 26, dt);
  /* disparado: el cuerpo se tumba hacia donde va y los brazos quedan atrás */
  if (S.v > 0.01) {
    const l = Math.hypot(c.vel.x, c.vel.z) || 1;
    _d.set(c.vel.x / l, 0, c.vel.z / l);
    for (const [i, k] of [
      [1, 0.26],
      [2, 0.42],
      [3, 0.24],
      [6, 0.24],
    ]) {
      j[i].addScaledVector(_d, k * S.v * s);
      j[i].y -= 0.1 * S.v * s;
    }
  }
  const g = S.gol;
  /* riñonazo: el tronco gira con la maza */
  if (g >= 0) {
    const tw = lerp(-0.75, 0.85, suave(0.08, 0.6, g)) * Math.sin(clamp(g * 1.05, 0, 1) * PI) ** 0.4,
      ct = Math.cos(tw),
      st = Math.sin(tw);
    for (const i of [2, 3, 6]) {
      const x = j[i].x - j[0].x,
        z = j[i].z - j[0].z;
      j[i].x = j[0].x + x * ct + z * st;
      j[i].z = j[0].z - x * st + z * ct;
    }
  }
  if (!(c.kM > 0.5)) {
    /* la izquierda lleva la riñonera: colgando, o en redondo */
    if (g >= 0) {
      const a = lerp(-2.5, 1.9, suave(0.05, 0.62, g));
      P(Math.sin(a) * 0.62 - 0.06, 1.18 - 0.12 * suave(0.2, 0.6, g), Math.cos(a) * 0.6, j[5]);
    } else {
      P(-0.36, 0.86, 0.1 + 0.16 * Math.sin(c.fase + PI) * mv, _p);
      P(-0.5, 1.2, -0.34, _q);
      j[5].copy(_p.lerp(_q, S.v));
    }
    ik(j[3], j[5], 0.296 * s, 0.286 * s, _r.set(-cy * 0.6 - sy, -0.3, sy * 0.6 - cy), j[4]);
    /* la derecha: el papirotazo, o jugando con una moneda */
    P(0.36, 0.9 + 0.12 * mv, 0.12 + 0.3 * Math.sin(c.fase) * mv, _p);
    if (S.juega && mv < 0.3) P(0.32, 1.12, 0.3, _p);
    P(lerp(0.12, 0.3, S.ret), lerp(1.3, 1.24, S.ret), lerp(0.62, 0.3, S.ret), _q);
    _p.lerp(_q, S.a);
    P(0.5, 1.2, -0.34, _q);
    j[8].copy(_p.lerp(_q, S.v));
    ik(j[6], j[8], 0.296 * s, 0.286 * s, _r.set(cy * 0.6 - sy, -0.35, -sy * 0.6 - cy), j[7]);
  }
}

const _m = new T.Matrix4(),
  _E = new T.Euler(),
  _k = new T.Color(),
  UNO = new T.Color('#fff');
/** Las tiras cuelgan de la capa y van detrás; la riñonera, de la mano. En cada fotograma. */
function pon(t, c, tor, cab, rx, entre) {
  const S = (c.tra ??= nuevo()),
    s = c.esc,
    col = c.tinte,
    dt = clamp(TI.value - S.t0, 0, 1 / 30),
    cy = Math.cos(c.yaw),
    sy = Math.sin(c.yaw),
    j = c.jd,
    eje = j[0];
  S.t0 = TI.value;
  S.ti ??= TIRAS.map(() => Array.from({ length: TRAMOS + 1 }, () => [v3(0, -999, 0), v3()]));
  TIRAS.forEach((q, k) => {
    const l = S.ti[k],
      L = (q.l / TRAMOS) * s,
      sa = Math.sin(q.a),
      ca = Math.cos(q.a);
    _p.set(0.385 * sa, 0.62, 0.262 * ca - 0.01).applyMatrix4(tor);
    if (_p.distanceToSquared(l[0][0]) > 2.5) l.forEach(([a, b], i) => b.copy(a.set(_p.x, _p.y - L * i, _p.z)));
    l[0][0].copy(_p);
    for (let i = 1; i <= TRAMOS; i++) {
      const [a, b] = l[i],
        fino = q.w < 0.12 ? 1.7 : 1,
        x = a.x,
        y = a.y,
        z = a.z,
        o = TI.value * 1.9 + k * 1.7 + i * 0.75;
      a.x += (x - b.x) * 0.9 + (Math.sin(o) * 2.6 - 1.4) * fino * dt * dt;
      a.y += (y - b.y) * 0.9 - (15 / fino) * dt * dt;
      a.z += (z - b.z) * 0.9 + (Math.cos(o * 0.8) * 2.4 - 1.1) * fino * dt * dt;
      b.set(x, y, z);
      /* no se mete en el cuerpo ni en el suelo */
      const dx = a.x - eje.x,
        dz = a.z - eje.z,
        r = Math.hypot(dx, dz) || 0.01,
        R = (0.2 + 0.035 * i) * s;
      if (r < R && !c.rag) {
        a.x = eje.x + (dx / r) * R;
        a.z = eje.z + (dz / r) * R;
      }
      _d.subVectors(a, l[i - 1][0]);
      a.copy(l[i - 1][0]).addScaledVector(_d, L / (_d.length() || 1));
      if (a.y < c.p.y + 0.05) a.y = c.p.y + 0.05;
    }
    /* de cara hacia fuera */
    _r.set(ca * cy - sa * sy, 0, -ca * sy - sa * cy);
    const tin = col || q.c;
    for (let i = 0; i < TRAMOS; i++) {
      const w = q.w * s * (q.w > 0.12 ? 1 + 0.065 * i : 1 - 0.05 * i);
      t[i < TRAMOS - 1 ? 'tragaperras-tela' : 'tragaperras-jiron'].put(entre(l[i][0], l[i + 1][0], _r, w, 0.014 * s), tin);
    }
  });
  /* riñonera */
  const h = j[5],
    L = 0.36 * s,
    g = S.gol;
  if (_p.subVectors(S.bp, h).lengthSq() > 2) S.bv.copy(S.bp.set(h.x, h.y - L, h.z));
  if (g >= 0 && !c.rag) {
    const a = c.yaw + lerp(-2.9, 2.1, suave(0.04, 0.64, g));
    S.bv.copy(S.bp);
    S.bp.set(h.x + Math.sin(a) * L * 1.5, h.y - 0.05 * s, h.z + Math.cos(a) * L * 1.5);
  } else {
    _q.copy(S.bp);
    S.bp.addScaledVector(_d.subVectors(S.bp, S.bv), 0.95);
    S.bp.y -= 20 * dt * dt;
    S.bv.copy(_q);
    _d.subVectors(S.bp, h);
    S.bp.copy(h).addScaledVector(_d, L / (_d.length() || 1));
    if (S.bp.y < c.p.y + 0.12 * s) S.bp.y = c.p.y + 0.12 * s;
  }
  const k = lerp(0.85, 1.4, S.bol) * s,
    ko = col || UNO;
  _d.subVectors(h, S.bp).normalize();
  _q.copy(S.bp).add(_d);
  _r.set(cy, 0, -sy);
  const b = entre(S.bp, _q, _r, k, k * lerp(0.62, 1.15, S.bol));
  /* a lo alto crece igual: `entre` solo escala lo ancho y lo hondo */
  _m.copy(b).multiply(_n.makeScale(1, k, 1));
  t['tragaperras-rinonera'].put(_m, ko);
  for (const e of [-1, 1]) {
    _p.set(e * 0.15, 0.09, 0).applyMatrix4(_m);
    t['tragaperras-asa'].put(entre(_p, h, _r, 0.035 * s, 0.018 * s), ko);
  }
  /* la moneda con la que juega: sube, gira y cae en la mano */
  if (S.juega && !c.rag && S.a < 0.2 && S.bol > 0) {
    const f = (TI.value * 0.95) % 1.35,
      u = clamp(f, 0, 1),
      y = 0.1 + 1.9 * u * (1 - u);
    _m.makeRotationFromEuler(_E.set(f < 1 ? u * 22 : PI / 2.3, c.yaw, 0, 'YXZ'))
      .scale(_p.setScalar(0.42 * s))
      .setPosition(j[8].x, j[8].y + y * s, j[8].z);
    t['tragaperras-moneda'].put(_m, _k.set('#fff'));
  }
}
const _n = new T.Matrix4();

const TRAGAPERRAS = {
  juego: miembros,
  torso,
  cabeza,
  forma: {
    hom: 1.12,
    cad: 1,
    alto: 1.05,
    bra: 1.02,
    enc: 0.02,
    cab: 1.02,
    pie: 0.05,
    g: [1, 1, 0.98, 0.98, 1.15, 1.06],
    col: Array(6).fill('#fff'),
  },
  posa,
  medio: 1,
  extra: { piezas, n: { tela: TIRAS.length * (TRAMOS - 1), jiron: TIRAS.length, asa: 2, moneda: 6 }, pon },
};

export { TRAGAPERRAS };
