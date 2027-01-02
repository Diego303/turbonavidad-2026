/**
 * El cabr*n de las ocas: boina, zamarra de borrego, palillo y garrota al hombro, con la otra mano en el bolsillo. Y sus ocas, cada una con su
 * cara, que se dibujan con él. Solo es dibujo; lo que pasa llega en `c.oca`, que rellena quien lo maneja:
 *   gol        de 0 a 1: por dónde va el garrotazo; -1, sin dar
 *   lan / sop  de 1 a 0: el brazo que las manda y el soplido al silbato
 *   vue, n     volando en brazos de sus ocas, y cuántas tiran de él
 *   l          las ocas: { p, yaw, jefa, enf, modo, pk, k }. `pk`: por dónde va el picotazo; `k`: la que hace en la fila
 *              modo: anda · vuela · pica · lleva (tira de él) · susto · culo (La Jefa, cayendo)
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU, TI, amor, clamp, lerp, suave, v3 } from '../nucleo/util.js';
import { bolsa, cinta, cinturon, junta, masa, par, sobre, tubo } from './modelo.js';

const PI = Math.PI,
  K = {
    piel: '#c98f68',
    pielO: '#9c6547',
    barba: '#aa8f7b',
    barbaO: '#957d6b',
    canas: '#c3beb3',
    ceja: '#1f1b20',
    boina: '#27262f',
    boinaO: '#17161d',
    zama: '#6c5341',
    zamaO: '#4c392c',
    lana: '#ddcfae',
    lanaO: '#bba883',
    cami: '#6b6b55',
    camiO: '#53543f',
    pant: '#474139',
    pantO: '#363129',
    parche: '#76583c',
    cuero: '#6a4526',
    cueroO: '#452c19',
    bota: '#5c3c25',
    botaO: '#402818',
    suela: '#2a1f19',
    laton: '#d8a83c',
    latonO: '#8f6a1e',
    palo: '#7d5533',
    paloO: '#5d3c22',
    blanco: '#eeece4',
    sombra: '#c6c2b6',
    pico: '#ef8420',
    picoO: '#b9560f',
    rojo: '#c9252c',
    rojoO: '#8f161d',
  };
const lleva = (m, l) => l.map(([g, q, c]) => [g, m.clone().multiply(q || M4()), c]);
const pliegue =
  (y0, k = 0.05) =>
  (a, y) =>
    1 + k * Math.sin(y * 32 + Math.sin(a) * 2.4) * Math.exp(-(((y - y0) / 0.26) ** 2));
/** Borrego: un rollo de lana y, encima, bolitas revueltas. Más altas que anchas: el tronco las ensancha. */
const azar = (i) => (Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1) - 0.5,
  lana = (pts, r = 0.034) => [
    [tubo(pts, r * 1.05, 0, pts.length, 6), null, K.lana],
    ...pts.map(([x, y, z], i) => {
      const a = azar(i + 1),
        b = azar(i + 31),
        k = 1.05 + 0.5 * azar(i + 67);
      return [ESF(r, 6, 4), M4(x + a * 0.04, y + b * 0.024, z + 0.02 * b, 0, 0, i, k * 0.86, k * 1.4, k), i % 5 ? K.lana : K.lanaO];
    }),
  ];
const reparte = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1), i));
const pana = (a) => (Math.cos(a * 15) > 0.45 ? K.pantO : K.pant);

/* ── brazos y piernas. Colgando, −z es el frente ── */
const miembros = () => ({
  brazo: junta([
    [
      masa(
        [
          [-0.32, 0.03, 0.03],
          [-0.24, 0.09, 0.09],
          [-0.06, 0.12, 0.122],
          [0.2, 0.118, 0.122],
          [0.55, 0.106, 0.11],
          [0.9, 0.108, 0.112],
          [1.08, 0.09, 0.094],
          [1.16, 0.03, 0.03],
        ],
        { n: 14, f: pliegue(0.8, 0.07), col: (a) => (Math.abs(Math.sin(a)) > 0.94 ? K.camiO : K.cami) },
      ),
    ],
  ]),
  ante: junta([
    [
      masa(
        [
          [-0.14, 0.04, 0.04],
          [-0.06, 0.096, 0.098],
          [0.08, 0.108, 0.11],
        ],
        { n: 14, sub: 1, col: K.cami },
      ),
    ],
    /* la manga remangada, en dos vueltas */
    ...[0.04, 0.13].map((y, i) => [
      masa(
        [
          [y - 0.05, 0.09, 0.09],
          [y - 0.04, 0.12 - i * 0.004, 0.122 - i * 0.004],
          [y + 0.05, 0.12 - i * 0.004, 0.122 - i * 0.004],
          [y + 0.065, 0.086, 0.086],
        ],
        { n: 14, sub: 1, col: i ? K.camiO : K.cami },
      ),
    ]),
    [
      masa(
        [
          [0.12, 0.07, 0.07],
          [0.24, 0.098, 0.096],
          [0.42, 0.1, 0.096],
          [0.7, 0.078, 0.074],
          [0.95, 0.06, 0.056],
          [1.06, 0.056, 0.054],
        ],
        { n: 14, sub: 3, col: K.piel },
      ),
    ],
  ]),
  muslo: junta([
    [
      masa(
        [
          [-0.16, 0.05, 0.05],
          [-0.1, 0.116, 0.122],
          [0.06, 0.142, 0.15],
          [0.35, 0.128, 0.134],
          [0.7, 0.108, 0.112],
          [0.96, 0.108, 0.114],
          [1.1, 0.09, 0.096],
          [1.17, 0.03, 0.03],
        ],
        { n: 20, f: pliegue(0.9, 0.07), col: pana },
      ),
    ],
    [CAJA(0.15, 0.2, 0.03, 0.008), M4(0.01, 0.92, -0.112, 0, 0.05, 0.06), K.parche],
    ...[-1, 1].flatMap((x) => [-0.05, 0.05].map((y) => [CAJA(0.03, 0.008, 0.012, 0.002), M4(0.01 + x * 0.075, 0.92 + y, -0.124), K.lanaO])),
  ]),
  espi: junta([
    [
      masa(
        [
          [-0.12, 0.04, 0.04],
          [-0.05, 0.1, 0.106],
          [0.14, 0.11, 0.118],
          [0.34, 0.112, 0.118],
          [0.42, 0.118, 0.124],
          [0.46, 0.07, 0.07],
        ],
        { n: 20, f: pliegue(0.32, 0.1), col: pana },
      ),
    ],
    /* caña de la bota */
    [
      masa(
        [
          [0.4, 0.07, 0.07],
          [0.42, 0.112, 0.118],
          [0.46, 0.114, 0.12],
          [0.62, 0.1, 0.106],
          [0.86, 0.084, 0.09],
          [1.06, 0.08, 0.088],
        ],
        { n: 14, sub: 2, f: pliegue(0.8, 0.04), col: (a, y) => (y < 0.47 ? K.botaO : K.bota) },
      ),
    ],
    [CAJA(0.07, 0.44, 0.03, 0.01), M4(0, 0.76, -0.092, 0, 0.07), K.botaO],
    ...[0.6, 0.7, 0.8, 0.9].map((y, i) => [
      CAJA(0.09, 0.014, 0.014, 0.003),
      M4(0, y, -0.116 + (y - 0.6) * 0.06, 0, 0, i % 2 ? 0.2 : -0.2),
      K.lanaO,
    ]),
  ]),
  mano: junta([
    [
      masa(
        [
          [-0.07, 0.048, 0.044],
          [-0.02, 0.056, 0.052],
          [0.03, 0.064, 0.062],
          [0.075, 0.062, 0.06],
          [0.085, 0.04, 0.04],
        ],
        { n: 10, sub: 1, e: 2.8, col: K.piel },
      ),
    ],
    ...[-0.042, -0.014, 0.014, 0.042].flatMap((x, i) => [
      [ESF(0.0165, 7, 5), M4(x, 0.083, -0.012, 0, 0, 0, 1, 1.5, 1.15), i % 2 ? K.piel : K.pielO],
      [CIL(0.014, 0.013, 0.05, 6), M4(x, 0.112, 0.004, 0, 0.5), K.piel],
      [ESF(0.014, 6, 5), M4(x, 0.128, 0.022, 0, 0.9, 0, 1, 1.7, 1), i % 2 ? K.piel : K.pielO],
    ]),
    [ESF(0.018, 7, 5), M4(0.052, 0.045, 0.034, 0, 0.5, -0.5, 1, 2.1, 1), K.piel],
  ]),
  bota: junta([
    [
      masa(
        [
          [-0.145, 0.04, 0.03, 0, 0.018],
          [-0.12, 0.072, 0.054, 0, 0.012],
          [-0.02, 0.08, 0.066, 0, 0.008],
          [0.09, 0.084, 0.056, 0, 0.02],
          [0.18, 0.092, 0.05, 0, 0.026],
          [0.245, 0.078, 0.042, 0, 0.034],
          [0.28, 0.034, 0.022, 0, 0.044],
        ],
        { n: 12, sub: 1, e: 2.5, col: (a, y) => (y > 0.17 ? K.botaO : K.bota) },
      ).rotateX(PI / 2),
    ],
    [
      masa(
        [
          [-0.155, 0.05, 0.018, 0, 0.074],
          [-0.13, 0.084, 0.026, 0, 0.072],
          [0.0, 0.086, 0.026, 0, 0.072],
          [0.18, 0.104, 0.026, 0, 0.072],
          [0.265, 0.086, 0.026, 0, 0.068],
          [0.305, 0.036, 0.016, 0, 0.064],
        ],
        { n: 10, sub: 1, e: 4, col: K.suela },
      ).rotateX(PI / 2),
    ],
    [
      masa(
        [
          [-0.05, 0.07, 0.092, 0, 0.002],
          [0.03, 0.078, 0.088, 0, -0.01],
          [0.11, 0.088, 0.094, 0, -0.014],
          [0.16, 0.074, 0.08, 0, -0.014],
        ],
        { n: 12, sub: 1, e: 2.6, col: K.bota },
      ),
    ],
    [CAJA(0.066, 0.13, 0.05, 0.012), M4(0, 0.1, 0.068, 0, -0.3), K.botaO],
    ...[0, 1, 2, 3].map((i) => [
      CAJA(0.1, 0.015, 0.02, 0.004),
      M4(0, 0.095 - i * 0.038, 0.084 + i * 0.026, 0, -0.75, i % 2 ? 0.16 : -0.16),
      K.lanaO,
    ]),
  ]),
});

/* ── tronco: 0 en la cadera y 1 en el cuello ── */
const CAMISA = [
    [-0.1, 0.205, 0.17],
    [0.15, 0.226, 0.196],
    [0.4, 0.244, 0.208],
    [0.7, 0.268, 0.2],
    [0.92, 0.24, 0.172],
    [1.02, 0.16, 0.14],
    [1.1, 0.11, 0.108],
  ],
  ZAMA = [
    [-0.02, 0.262, 0.228],
    [0.12, 0.278, 0.242],
    [0.4, 0.292, 0.248],
    [0.7, 0.322, 0.24],
    [0.88, 0.318, 0.222],
    [1.0, 0.24, 0.184],
    [1.07, 0.15, 0.142],
  ],
  abreZ = (y) => 0.4 + 0.14 * clamp((y - 0.45) / 0.45, 0, 1);
const torso = () =>
  junta([
    /* pantalón */
    [
      masa(
        [
          [-0.42, 0.05, 0.05],
          [-0.34, 0.15, 0.13],
          [-0.18, 0.212, 0.168],
          [0.04, 0.214, 0.172],
        ],
        { n: 20, col: pana },
      ),
    ],
    [CAJA(0.03, 0.34, 0.02, 0.004), M4(0, -0.16, 0.168), K.pantO],
    [masa(CAMISA, { n: 18, f: (a, y) => 1 + 0.02 * Math.sin(y * 19 + a * 4), col: K.cami })],
    [CAJA(0.034, 0.7, 0.014, 0.004), M4(0, 0.45, 0.212, 0, -0.02), K.camiO],
    ...[0.18, 0.36, 0.54].map((y) => [ESF(0.012, 6, 4), M4(0, y, 0.224), K.lanaO]),
    /* cuello, escote y solapas de la camisa */
    [
      masa(
        [
          [0.9, 0.12, 0.12, 0, 0.02],
          [1.05, 0.096, 0.094, 0, 0.018],
          [1.36, 0.08, 0.084, 0, 0.03],
        ],
        { n: 12, col: K.piel },
      ),
    ],
    [new T.ConeGeometry(0.055, 0.2, 4), M4(0, 0.93, 0.15, 0, PI - 0.3, 0, 1, 1, 0.5), K.pielO],
    ...par((s) => [
      [
        cinta(
          [
            [s * 0.112, 1.13, 0.02],
            [s * 0.1, 1.09, 0.1],
            [s * 0.045, 0.99, 0.172],
            [s * 0.07, 0.88, 0.198],
          ],
          [0.05, 0.07, 0.085, 0.01],
          0.02,
        ),
        null,
        K.camiO,
      ],
    ]),
    /* zamarra: cuero por fuera */
    [
      masa(ZAMA, {
        n: 24,
        abre: abreZ,
        gr: 0.07,
        f: (a, y) => 1 + 0.015 * Math.sin(y * 17 + a * 3),
        col: (a, y) => (y < 0.02 ? K.zamaO : K.zama),
      }),
    ],
    ...par((s) => [
      /* canesú, bolsillo y botones */
      [
        cinta(
          [0.62, 0.95, 1.35].map((a, i) => sobre(ZAMA, 0.62 - 0.03 * i, s * a, 1.025)),
          0.016,
          0.02,
        ),
        null,
        K.zamaO,
      ],
      [
        cinta(
          [
            [0.24, 0.72],
            [0.36, 0.95],
          ].map(([y, a]) => sobre(ZAMA, y, s * a, 1.03)),
          0.03,
          0.022,
        ),
        null,
        K.zamaO,
      ],
      ...[0.14, 0.34].map((y) => {
        const [x, , z] = sobre(ZAMA, y, s * 0.54, 1.03);
        return [ESF(0.02, 7, 5), M4(x, y, z, 0, 0, 0, 1, 1, 0.6), K.zamaO];
      }),
      /* borrego: cantos, solapas y sisas */
      ...lana(
        reparte(11, (t) => sobre(ZAMA, lerp(-0.02, 0.62, t), s * (abreZ(lerp(-0.02, 0.62, t)) + 0.03), 1.04)),
        0.036,
      ),
      [
        cinta(
          [
            [s * 0.13, 1.12, -0.02],
            [s * 0.17, 1.04, 0.1],
            [s * 0.165, 0.9, 0.2],
            [s * 0.17, 0.76, 0.236],
            [s * 0.135, 0.6, 0.24],
          ],
          [0.1, 0.13, 0.15, 0.13, 0.03],
          0.05,
        ),
        null,
        K.lana,
      ],
      ...lana(
        reparte(8, (t) => [s * lerp(0.215, 0.2, t), lerp(1.06, 0.62, t), lerp(0.08, 0.24, suave(0, 0.8, t))]),
        0.036,
      ),
      ...lana(
        reparte(11, (t) => {
          const a = t * TAU * 0.91;
          return [s * (0.318 - 0.03 * Math.cos(a)), 0.84 + 0.13 * Math.cos(a), 0.012 + 0.135 * Math.sin(a)];
        }),
        0.04,
      ),
    ]),
    ...lana(
      reparte(17, (t) => sobre(ZAMA, -0.02, lerp(abreZ(0) + 0.05, TAU - abreZ(0) - 0.05, t), 1.02)),
      0.042,
    ),
    /* cuello de borrego por detrás */
    ...lana(
      reparte(9, (t) => {
        const a = lerp(1.15, TAU - 1.15, t);
        return [Math.sin(a) * 0.162, 1.08, Math.cos(a) * 0.15];
      }),
      0.046,
    ),
    /* silbato con su cordón */
    ...par((s) => [
      [
        cinta(
          [
            [s * 0.09, 1.05, 0.12],
            [s * 0.07, 0.86, 0.222],
            [s * 0.012, 0.64, 0.25],
          ],
          0.016,
          0.014,
        ),
        null,
        K.cuero,
      ],
    ]),
    ...lleva(M4(0, 0.585, 0.258, 0, -0.1), [
      [CIL(0.032, 0.032, 0.04, 12), M4(0, 0.01, 0, 0, 0, PI / 2), K.laton],
      [CIL(0.016, 0.016, 0.046, 8), M4(0, 0.01, 0, 0, 0, PI / 2), K.latonO],
      [CAJA(0.036, 0.085, 0.03, 0.006), M4(0, -0.05, 0.012), K.laton],
      [CAJA(0.024, 0.016, 0.036, 0.002), M4(0, -0.03, 0.013), K.latonO],
      [ESF(0.01, 6, 4), M4(0, 0.05, 0), K.latonO],
    ]),
    /* cinturón, canana cruzada y cartuchera a la derecha */
    ...cinturon(0.218, 0.178, 0.03, K.cuero, K.laton, 0.05),
    [
      cinta(
        reparte(7, (t) => {
          const a = lerp(0.9, -1.5, t);
          return [Math.sin(a) * 0.248, lerp(0.07, -0.1, t), Math.cos(a) * 0.212];
        }),
        0.07,
        0.026,
      ),
      null,
      K.cueroO,
    ],
    ...reparte(5, (t) => {
      const a = lerp(-0.35, -0.95, t);
      return [CIL(0.014, 0.014, 0.075, 7), M4(Math.sin(a) * 0.262, lerp(-0.01, -0.055, t), Math.cos(a) * 0.226), K.laton];
    }),
    ...bolsa(-1.45, 0.262, 0.2, -0.16, K.cuero, K.cueroO, 1.15),
  ]);

/* ── cabeza ── */
const BOINA = [
  [0.085, 0.138, 0.146, 0, -0.008],
  [0.115, 0.146, 0.154, 0, -0.008],
  [0.128, 0.2, 0.2, -0.024, -0.004],
  [0.165, 0.226, 0.22, -0.034, -0.006],
  [0.205, 0.19, 0.19, -0.03, -0.012],
  [0.236, 0.1, 0.105, -0.02, -0.014],
  [0.245, 0.02, 0.02, -0.018, -0.014],
];
const cabeza = () =>
  junta([
    /* cara ancha, con barba de tres días */
    [
      masa(
        [
          [-0.186, 0.04, 0.034, 0, 0.05],
          [-0.168, 0.082, 0.064, 0, 0.044],
          [-0.11, 0.118, 0.108, 0, 0.026],
          [-0.03, 0.126, 0.13, 0, 0.01],
          [0.05, 0.13, 0.138, 0, 0],
          [0.12, 0.124, 0.132, 0, -0.008],
          [0.17, 0.07, 0.08, 0, -0.012],
        ],
        {
          n: 20,
          sub: 3,
          col: (a, y) =>
            y < -0.088 || (y < 0.0 && Math.abs(Math.sin(a)) > 0.66) || (y < -0.052 && Math.cos(a) > 0.9)
              ? Math.sin(a * 23 + y * 90) > 0.5
                ? K.barbaO
                : K.barba
              : K.piel,
        },
      ),
    ],
    /* nariz de boxeador */
    [
      tubo(
        [
          [0, 0.05, 0.126],
          [0.003, 0.012, 0.154],
          [0, -0.026, 0.174],
          [0, -0.042, 0.142],
        ],
        [0.016, 0.022, 0.032, 0.018],
        0,
        6,
        7,
      ),
      null,
      K.piel,
    ],
    ...par((s) => [
      [ESF(0.017, 7, 5), M4(s * 0.023, -0.03, 0.15), K.pielO],
      /* orejas */
      [ESF(0.034, 8, 6), M4(s * 0.132, 0.0, 0.0, s * 0.3, 0, s * -0.12, 0.45, 1.25, 0.85), K.piel],
      [ESF(0.018, 6, 5), M4(s * 0.142, 0.0, 0.006, s * 0.3, 0, 0, 0.4, 1.2, 0.8), K.pielO],
      /* ojos entornados, con bolsas */
      [ESF(0.025, 9, 7), M4(s * 0.052, 0.018, 0.12, s * 0.25, 0, 0, 1.2, 0.55, 0.7), '#efe9dc'],
      [ESF(0.012, 7, 6), M4(s * 0.05, 0.016, 0.1365), '#231c1c'],
      [ESF(0.029, 9, 6), M4(s * 0.052, 0.034, 0.118, s * 0.25, 0.12, s * -0.12, 1.3, 0.46, 0.85), K.piel],
      [ESF(0.026, 9, 6), M4(s * 0.052, -0.002, 0.117, s * 0.25, 0, 0, 1.2, 0.32, 0.8), K.pielO],
      /* cejas: gordas y hacia dentro */
      [
        tubo(
          [
            [s * 0.01, 0.036, 0.15],
            [s * 0.045, 0.056, 0.147],
            [s * 0.098, 0.058, 0.112],
          ],
          [0.014, 0.018, 0.007],
          0,
          6,
          6,
        ),
        null,
        K.ceja,
      ],
      /* arruga de la mejilla */
      [
        tubo(
          [
            [s * 0.034, -0.03, 0.146],
            [s * 0.058, -0.06, 0.133],
            [s * 0.06, -0.09, 0.12],
          ],
          [0.003, 0.006, 0.003],
          0,
          5,
          4,
        ),
        null,
        K.pielO,
      ],
      /* canas por las sienes */
      ...[0, 1, 2, 3].map((i) => [
        CAJA(0.026, 0.07 - 0.008 * i, 0.034, 0.008),
        M4(s * (0.127 + 0.004 * (i % 2)), 0.066 - 0.008 * i, 0.055 - i * 0.042, s * 0.12, 0.12),
        i % 2 ? '#a7a297' : K.canas,
      ]),
    ]),
    [
      masa(
        [
          [-0.08, 0.09, 0.05, 0, -0.07],
          [0.0, 0.122, 0.075, 0, -0.066],
          [0.1, 0.128, 0.078, 0, -0.062],
        ],
        { n: 12, sub: 1, col: (a) => (Math.sin(a * 11) > 0 ? K.canas : '#a7a297') },
      ),
    ],
    /* entrecejo y boca torcida hacia abajo */
    [CAJA(0.008, 0.03, 0.01, 0.002), M4(0.007, 0.046, 0.148, 0, 0, 0.15), K.pielO],
    [
      tubo(
        [
          [-0.05, -0.108, 0.124],
          [-0.015, -0.092, 0.14],
          [0.02, -0.092, 0.14],
          [0.052, -0.106, 0.124],
        ],
        [0.005, 0.0085, 0.0085, 0.005],
        0,
        7,
        5,
      ),
      null,
      '#5c3226',
    ],
    /* el palillo */
    [CIL(0.0052, 0.0052, 0.15, 5), M4(-0.062, -0.112, 0.2, -0.62, PI / 2 + 0.22), '#e2cd9a'],
    /* boina, caída hacia su derecha */
    ...lleva(M4(0, 0, 0, 0, -0.06, 0.13), [
      [masa(BOINA, { n: 24, sub: 2, f: (a) => 1 + 0.018 * Math.sin(a * 5 + 1), col: (a, y) => (y < 0.12 ? K.boinaO : K.boina) })],
      [CIL(0.011, 0.014, 0.05, 6), M4(-0.018, 0.262, -0.014, 0, 0, -0.2), K.boinaO],
    ]),
  ]);

/* ── la garrota: de 0, el pomo de abajo, a 1, la cabeza ── */
const garrota = () =>
  junta([
    [
      tubo(
        [
          [0, 0, 0],
          [0.012, 0.25, 0.006],
          [-0.012, 0.5, 0],
          [0.01, 0.75, -0.008],
          [0, 1, 0],
        ],
        [0.03, 0.033, 0.036, 0.034, 0.05, 0.072, 0.066, 0.04],
        0,
        18,
        9,
      ),
      null,
      K.palo,
    ],
    [CIL(0.03, 0.03, 0.02, 9), M4(0, 0.002, 0), K.paloO],
    ...[
      [0.036, 0.42, 0.012, 0.022],
      [-0.03, 0.62, 0.022, 0.024],
      [0.05, 0.78, 0.022, 0.03],
      [-0.052, 0.88, -0.012, 0.028],
      [0.012, 0.99, 0.02, 0.04],
    ].map(([x, y, z, r]) => [ESF(r, 7, 5), M4(x, y, z, 0, 0, 0, 1, 0.6, 1), K.paloO]),
  ]);

/* ── las ocas: de pie en el origen, mirando a +z, en metros ── */
/** Lo tumba: de abajo arriba pasa a ser de cola a pecho. */
const tumba = (g) => g.rotateX(PI / 2);
const cuerpoOca = () =>
  junta([
    [
      tumba(
        masa(
          [
            [-0.43, 0.02, 0.012, 0, -0.2],
            [-0.36, 0.07, 0.03, 0, -0.16],
            [-0.24, 0.14, 0.1, 0, -0.07],
            [-0.06, 0.188, 0.165, 0, 0],
            [0.1, 0.182, 0.175, 0, 0.004],
            [0.22, 0.135, 0.145, 0, -0.03],
            [0.29, 0.06, 0.07, 0, -0.07],
          ],
          { n: 16, sub: 2, col: (a, y) => (Math.cos(a) > 0.72 && y > -0.3 ? K.sombra : K.blanco) },
        ),
      ).translate(0, 0.36, 0),
    ],
    /* cola */
    ...[-1, 0, 1].map((i) => [
      CAJA(0.075, 0.018, 0.17, 0.006),
      M4(i * 0.045, 0.555 - Math.abs(i) * 0.014, -0.42, i * -0.3, 0.5),
      i ? K.sombra : K.blanco,
    ]),
    /* plumón del pecho */
    ...par((s) =>
      [0, 1].map((i) => [ESF(0.05, 7, 5), M4(s * (0.06 + 0.05 * i), 0.3 + 0.05 * i, 0.2 - 0.05 * i, 0, 0, 0, 1, 0.8, 0.8), K.blanco]),
    ),
    /* de donde sale el cuello */
    [ESF(0.1, 10, 7), M4(0, 0.45, 0.16, 0, 0.3), K.blanco],
  ]);
const cuello = () =>
  junta([
    [
      masa(
        [
          [-0.24, 0.02, 0.02],
          [-0.16, 0.046, 0.046],
          [0, 0.062, 0.064],
          [1, 0.057, 0.059],
          [1.14, 0.044, 0.044],
          [1.22, 0.018, 0.018],
        ],
        { n: 12, sub: 1, col: K.blanco },
      ),
    ],
  ]);
/** Ala abierta hacia +x, con el borde de ataque en +z. Plana: la izquierda es la misma, dada la vuelta. */
const ala = () => {
  /* una pluma tumbada hacia -z, con la punta redonda */
  const pluma = (l, w, col) =>
      masa(
        [
          [0, w * 0.34, 0.01],
          [l * 0.35, w * 0.52, 0.013],
          [l * 0.78, w * 0.5, 0.01],
          [l * 0.95, w * 0.3, 0.007],
          [l, w * 0.06, 0.003],
        ],
        { n: 6, sub: 1, col },
      ).rotateX(-PI / 2),
    /* arqueada: sube en el codo y cae en la punta */
    arco = (x) => 0.05 * Math.sin(Math.min(1, x / 0.45) * PI * 0.5) - 0.34 * Math.max(0, x - 0.3) ** 1.6;
  return junta([
    [
      tubo(
        [
          [-0.02, 0, 0.02],
          [0.2, arco(0.2), 0.05],
          [0.42, arco(0.42), 0.02],
          [0.66, arco(0.66), -0.07],
        ],
        0.05,
        0.02,
        10,
        7,
      ),
      M4(),
      K.blanco,
    ],
    /* largas, abiertas como los dedos de una mano */
    ...reparte(9, (t, i) => {
      const x = lerp(0.03, 0.64, t),
        l = lerp(0.24, 0.42, suave(0.1, 0.9, t)),
        a = lerp(-0.1, 1.2, t ** 1.7);
      return [pluma(l, 0.1, i % 2 ? K.sombra : K.blanco), M4(x, arco(x) - 0.012 - 0.003 * i, -0.02, -a, 0.1)];
    }),
    /* y las cortas, encima */
    ...reparte(6, (t, i) => {
      const x = lerp(0.05, 0.56, t);
      return [pluma(0.17, 0.11, i % 2 ? K.blanco : K.sombra), M4(x, arco(x) + 0.016, 0, -0.5 * t ** 1.5, 0.12)];
    }),
  ]);
};
const pata = () =>
  junta([
    [CIL(0.018, 0.02, 0.2, 7), M4(0, -0.1, 0), K.pico],
    [ESF(0.026, 7, 5), M4(0, -0.02, 0), K.picoO],
    [CAJA(0.1, 0.018, 0.09, 0.006), M4(0, -0.196, 0.05), K.pico],
    ...[-1, 0, 1].map((i) => [CAJA(0.022, 0.024, 0.13, 0.006), M4(i * 0.042, -0.194, 0.07, i * 0.42), K.picoO]),
  ]);
/** Pico de abajo: se abre desde la raíz. */
const pico = () =>
  junta([
    [
      tumba(
        masa(
          [
            [0, 0.034, 0.014],
            [0.06, 0.03, 0.014],
            [0.12, 0.022, 0.01],
            [0.145, 0.006, 0.004],
          ],
          { n: 8, sub: 1, col: K.picoO },
        ),
      ),
    ],
    [CAJA(0.026, 0.008, 0.09, 0.003), M4(0, 0.013, 0.055), '#d8606a'],
  ]);
/** Cabeza en el origen, sin el pico de abajo. `mas`: lo que la hace distinta. `ojos`: false, si trae los suyos. */
const cabezaOca = (mas, ojos = true) =>
  junta([
    [ESF(0.078, 12, 9), M4(0, 0.01, 0, 0, 0, 0, 0.92, 1, 1.12), K.blanco],
    [
      tumba(
        masa(
          [
            [0.03, 0.05, 0.036],
            [0.07, 0.046, 0.036, 0, 0.006],
            [0.13, 0.036, 0.022, 0, 0.014],
            [0.19, 0.028, 0.014, 0, 0.016],
            [0.215, 0.008, 0.006, 0, 0.016],
          ],
          { n: 10, sub: 1, col: (a, y) => (y > 0.18 ? K.picoO : K.pico) },
        ),
      ).translate(0, 0.002, 0),
    ],
    [ESF(0.024, 8, 6), M4(0, 0.038, 0.076, 0, 0, 0, 1.1, 0.8, 1), K.pico],
    ...par((s) => [
      [ESF(0.006, 5, 4), M4(s * 0.014, 0.012, 0.13), K.picoO],
      ...(ojos
        ? [
            [ESF(0.024, 9, 7), M4(s * 0.058, 0.03, 0.045, s * 0.7, 0, 0, 1, 1, 0.6), '#fffdf4'],
            [ESF(0.012, 7, 5), M4(s * 0.066, 0.028, 0.06), '#17141c'],
          ]
        : []),
    ]),
    ...mas,
  ]);
const ceño = (alto = 0.056, gr = 0.012) =>
  par((s) => [
    [
      tubo(
        [
          [s * 0.02, alto - 0.018, 0.082],
          [s * 0.05, alto, 0.068],
          [s * 0.078, alto + 0.012, 0.036],
        ],
        [gr, gr * 0.9, gr * 0.4],
        0,
        5,
        5,
      ),
      null,
      '#17141c',
    ],
  ]);
const gorra = (c, o) =>
  lleva(M4(0, 0.052, -0.004, 0, 0.1), [
    [
      masa(
        [
          [0, 0.086, 0.094],
          [0.026, 0.1, 0.108, 0, 0.004],
          [0.05, 0.08, 0.086, 0, -0.004],
          [0.062, 0.02, 0.02, 0, -0.006],
        ],
        { n: 14, sub: 1, col: (a, y) => (y < 0.012 ? o : c) },
      ),
    ],
    [CAJA(0.11, 0.014, 0.07, 0.006), M4(0, 0.006, 0.116, 0, 0.16), o],
    [ESF(0.012, 6, 4), M4(0, 0.064, -0.006), o],
  ]);
const CARAS = [
  /* La Jefa: mirada de furia */
  () =>
    cabezaOca([
      ...ceño(0.062, 0.016),
      ...[-1, 0, 1].map((i) => [new T.ConeGeometry(0.014, 0.07, 4), M4(i * 0.018, 0.105, -0.01, 0, -0.35, -i * 0.35), K.blanco]),
    ]),
  /* Paqui: gorra, gafas de sol y una espiga en el pico */
  () =>
    cabezaOca(
      [
        ...gorra('#5c6069', '#43464e'),
        [CAJA(0.15, 0.014, 0.02, 0.004), M4(0, 0.042, 0.07), '#17141c'],
        ...par((s) => [
          [CAJA(0.062, 0.042, 0.02, 0.01), M4(s * 0.042, 0.03, 0.074, s * 0.35), '#17141c'],
          [CAJA(0.02, 0.008, 0.022, 0.003), M4(s * 0.034, 0.04, 0.0755, s * 0.35, 0, 0.5), '#8f97a8'],
          [CAJA(0.01, 0.012, 0.1, 0.003), M4(s * 0.076, 0.038, 0.02), '#17141c'],
        ]),
        [CIL(0.004, 0.004, 0.13, 5), M4(0.045, -0.02, 0.2, 0.7, PI / 2 + 0.3), '#c9a24a'],
        ...[0, 1, 2, 3].map((i) => [
          ESF(0.011, 6, 4),
          M4(0.084 + i * 0.011, -0.038 - i * 0.006, 0.242 + i * 0.014, 0.7, 0.4, 0, 0.8, 0.8, 1.5),
          '#e0bd62',
        ]),
      ],
      false,
    ),
  /* Loli: bizca, con los ojos fuera, la lengua colgando y los pelos de punta */
  () =>
    cabezaOca(
      [
        ...par((s) => [
          [ESF(0.04, 10, 8), M4(s * 0.05, 0.056, 0.044), '#fffdf4'],
          [ESF(0.013, 7, 5), M4(s * (s > 0 ? 0.036 : 0.05), 0.064 - s * 0.014, 0.082), '#17141c'],
        ]),
        [
          cinta(
            [
              [0.012, -0.012, 0.1],
              [0.02, -0.024, 0.16],
              [0.03, -0.075, 0.18],
              [0.03, -0.11, 0.172],
            ],
            [0.03, 0.036, 0.036, 0.022],
            0.014,
          ),
          null,
          '#dc5a68',
        ],
        ...[-2, -1, 0, 1, 2].map((i) => [
          new T.ConeGeometry(0.011, 0.085, 4),
          M4(i * 0.016, 0.115, -0.014, 0, -0.2, -i * 0.38),
          i % 2 ? K.sombra : K.blanco,
        ]),
      ],
      false,
    ),
  /* Puri: se parte de risa */
  () =>
    cabezaOca(
      par((s) => [
        [
          tubo(
            [
              [s * 0.036, 0.022, 0.082],
              [s * 0.056, 0.046, 0.07],
              [s * 0.076, 0.022, 0.046],
            ],
            [0.006, 0.009, 0.006],
            0,
            7,
            5,
          ),
          null,
          '#17141c',
        ],
        [ESF(0.016, 7, 5), M4(s * 0.066, -0.006, 0.054, s * 0.7, 0, 0, 1, 0.7, 0.4), '#f2a9a0'],
      ]),
      false,
    ),
  /* Mari: gorra calada y cara de pocos amigos */
  () => cabezaOca([...gorra('#75593c', '#533c26'), ...ceño(0.05, 0.012)]),
];
/** Pañuelo y cadena con medalla, sobre el pecho de La Jefa. */
const adorno = () =>
  junta([
    [
      masa(
        [
          [0.42, 0.13, 0.13, 0, 0.13],
          [0.47, 0.122, 0.124, 0, 0.14],
          [0.54, 0.092, 0.094, 0, 0.158],
          [0.57, 0.066, 0.068, 0, 0.165],
        ],
        { n: 14, sub: 1, f: (a, y) => 1 + 0.05 * Math.sin(a * 6 + y * 30), col: (a) => (Math.sin(a * 6) > 0.6 ? K.rojoO : K.rojo) },
      ),
    ],
    [
      cinta(
        [
          [0, 0.5, 0.272],
          [0, 0.43, 0.306],
          [0, 0.36, 0.3],
          [0, 0.315, 0.284],
        ],
        [0.2, 0.15, 0.07, 0.008],
        0.02,
      ),
      null,
      K.rojo,
    ],
    [ESF(0.032, 8, 6), M4(-0.1, 0.52, 0.1), K.rojoO],
    [CAJA(0.055, 0.02, 0.15, 0.006), M4(-0.17, 0.56, 0.06, -0.9, -0.3), K.rojo],
    [CAJA(0.05, 0.02, 0.13, 0.006), M4(-0.16, 0.5, 0.05, -1.2, 0.25), K.rojoO],
    ...reparte(13, (t, i) => {
      const x = 2 * t - 1;
      return [ESF(0.015, 6, 4), M4(0.142 * Math.sin(x * 1.35), 0.262 + 0.23 * x * x, 0.276 - 0.1 * x * x), i % 2 ? K.laton : K.latonO];
    }),
    [CIL(0.042, 0.042, 0.018, 14), M4(0, 0.235, 0.268, 0, PI / 2 + 0.75), K.laton],
    [CIL(0.028, 0.028, 0.024, 12), M4(0, 0.235, 0.269, 0, PI / 2 + 0.75), K.latonO],
  ]);
const piezas = () => ({
  garrota: garrota(),
  cuerpo: cuerpoOca(),
  cuello: cuello(),
  ala: ala(),
  pata: pata(),
  pico: pico(),
  adorno: adorno(),
  huevo: junta([[ESF(0.11, 12, 9), M4(0, 0, 0, 0, 0, 0, 0.85, 1.2, 0.85), '#f0e2c6']]),
  ...Object.fromEntries(CARAS.map((f, i) => ['c' + i, f()])),
});

/* ── él ── */
const nuevo = () => ({ gol: -1, lan: 0, sop: 0, vue: 0, n: 0, l: [], v: 0, L: 0, s: 0, a: v3(), b: v3(), t0: 0, an: [] });
const _p = v3(),
  _q = v3(),
  _d = v3(),
  _r = v3(),
  _h = v3();
function posa(c, dt, w, ik) {
  const s = c.esc,
    j = c.j,
    S = (c.oca ??= nuevo()),
    { pata: pt, at } = c;
  /* no patea ni lanza bastones: de la postura de siempre se quedan las piernas y el peso */
  c.pata = c.at = 0;
  c.constructor.prototype.posa.call(c, dt, w);
  c.pata = pt;
  c.at = at;
  const yaw = c.yaw,
    sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    ag = 0.32 * c.agacha,
    /* desde él: +x, hacia la mano de la garrota, que es la derecha (en el mundo, su −x) */
    P = (x, y, z, o) => o.set(c.p.x + (z * sy - x * cy) * s, c.p.y + (y - ag) * s, c.p.z + (z * cy + x * sy) * s),
    codo = (x, y, z) => _r.set(z * sy - x * cy, y, z * cy + x * sy),
    mv = clamp(Math.hypot(c.vel.x, c.vel.z) / 4, 0, 1);
  S.v = amor(S.v, S.vue, 18, dt);
  S.L = amor(S.L, S.lan > 0.05 ? 1 : 0, S.lan > 0.05 ? 34 : 9, dt);
  S.s = amor(S.s, S.sop > 0.05 ? 1 : 0, S.sop > 0.05 ? 30 : 10, dt);
  /* va sin prisa: el tronco, recto aunque corra */
  const e = 1 - S.v;
  for (const i of [1, 2]) {
    j[i].x = lerp(j[i].x, j[0].x + sy * 0.02 * i * s, 0.6 * e);
    j[i].z = lerp(j[i].z, j[0].z + cy * 0.02 * i * s, 0.6 * e);
  }
  for (const [i, k] of [
    [3, -1],
    [6, 1],
  ])
    j[i].set(
      lerp(j[i].x, j[1].x + cy * 0.2 * c.f.hom * k * s, 0.6 * e),
      j[i].y,
      lerp(j[i].z, j[1].z - sy * 0.2 * c.f.hom * k * s, 0.6 * e),
    );
  const g = S.gol;
  let tw = 0;
  /* garrotazo: gira de cintura con el palo */
  if (g >= 0) tw = lerp(-0.7, 0.75, suave(0.04, 0.34, g)) * (1 - suave(0.6, 1, g));
  else if (S.L > 0.01) tw = -0.45 * S.L;
  if (tw) {
    const ct = Math.cos(tw),
      st = Math.sin(tw);
    for (const i of [2, 3, 6]) {
      const x = j[i].x - j[0].x,
        z = j[i].z - j[0].z;
      j[i].x = j[0].x + x * ct + z * st;
      j[i].z = j[0].z - x * st + z * ct;
    }
  }
  if (c.kM > 0.5) return;
  /* la izquierda, en el bolsillo; sale para mandarlas y para el silbato */
  P(-0.235, 0.93, 0.07 + 0.03 * Math.sin(c.fase) * mv, _p);
  P(-0.1, 1.42, 0.62, _q);
  _p.lerp(_q, S.L);
  _q.copy(j[2]).addScaledVector(_d.set(sy, 0, cy), 0.17 * s);
  _q.y -= 0.1 * s;
  _p.lerp(_q, S.s * (1 - S.L));
  P(-0.3, 1.98, 0.04, _q);
  j[8].copy(_p.lerp(_q, S.v));
  ik(j[6], j[8], 0.305 * s, 0.296 * s, codo(-0.9, -0.2, -0.8), j[7]);
  /* la derecha sujeta la garrota por abajo, cruzada por detrás del cuello */
  const m = Math.sin(c.fase * 2) * 0.014 * mv,
    A = S.a,
    B = S.b; // hacia dónde apunta el palo, visto desde él
  P(0.4, 1.23 + m, 0.27, _p);
  A.set(-0.76, 0.42, -0.5);
  if (g >= 0) {
    const al = suave(0, 0.07, g) * (1 - suave(0.62, 1, g)),
      go = suave(0.06, 0.32, g);
    P(lerp(0.36, -0.12, go), lerp(1.78, 0.86, go), lerp(-0.12, 0.62, suave(0, 0.8, go)), _q);
    _p.lerp(_q, al);
    /* de detrás de la cabeza al suelo, por encima */
    const a = lerp(-0.7, 1.95, go);
    A.lerp(B.set(lerp(0.12, -0.3, go), Math.cos(a), Math.sin(a)), al);
  }
  P(0.3, 1.98, 0.04, _q);
  j[5].copy(_p.lerp(_q, S.v));
  ik(j[3], j[5], 0.305 * s, 0.296 * s, codo(0.9, -0.55, -0.5), j[4]);
  A.normalize();
}

/* ── lo que se dibuja con él ── */
const _B = new T.Matrix4(),
  _M = new T.Matrix4(),
  _N = new T.Matrix4(),
  _E = new T.Euler(),
  _s = v3(),
  _hb = v3(),
  _hc = v3(),
  _hm = v3(),
  _kO = new T.Color(),
  UNO = new T.Color('#fff'),
  FURIA = new T.Color('#ff4a2c'),
  /** La izquierda es la derecha dada la vuelta. */
  VUELTA = new T.Matrix4().makeRotationZ(PI),
  /** Dónde tira de él cada una: a los lados, a ancho y alto. La primera, del cuello de la zamarra. */
  TIRO = [
    [0, 1.86, -0.26],
    [0.3, 2.0, 0.05],
    [-0.3, 2.0, 0.05],
    [0.92, 2.15, 0.42],
    [-0.92, 2.15, 0.42],
    [0.55, 2.4, 0.9],
    [-0.55, 2.4, 0.9],
    [0, 2.6, 0.5],
  ];
/** Postura de la cabeza en cada modo: alto, adelantada, y cuánto agacha la mirada. */
const CUELLO = {
  anda: [0.86, 0.24, 0],
  vuela: [0.64, 0.56, 0],
  pica: [0.86, 0.26, 0.2],
  lleva: [0.76, 0.44, -0.1],
  susto: [0.96, 0.16, -0.35],
  culo: [0.94, 0.3, 0.2],
};
const pn = (o, x, y, z, a, b, c) => o.makeRotationFromEuler(_E.set(a, b, c, 'YXZ')).setPosition(x, y, z);
function pintaOca(t, q, A, i, dt, entre) {
  const modo = q.modo,
    ti = TI.value,
    k = q.jefa ? 1.32 : 1,
    aire = modo !== 'anda' && modo !== 'pica',
    C = CUELLO[modo];
  if (!A.p) Object.assign(A, { p: q.p.clone(), f: i, v: 0, al: 0, y: C[0], z: C[1], m: C[2], bo: 0, ca: 0 });
  /* lo deprisa que va, para las patas */
  const d = dt > 0 ? Math.hypot(q.p.x - A.p.x, q.p.z - A.p.z) / dt : A.v;
  A.p.copy(q.p);
  A.v = amor(A.v, Math.min(d, 14), 12, dt);
  A.f += dt * (3 + A.v * 3.1);
  const mv = aire ? 0 : clamp(A.v / 1.4, 0, 1),
    /* de vez en cuando mira a otro lado o se sacude */
    raro = modo === 'anda' && mv < 0.2 ? Math.sin(ti * 0.7 + i * 2.1) : 0,
    late = Math.max(0, Math.sin(ti * 0.9 + i * 1.9) - 0.93) * 14;
  A.al = amor(A.al, aire ? 1 : modo === 'pica' ? 0.8 : A.v > 5 ? 0.5 : late > 0 ? 0.7 : 0, 13, dt);
  const pk = modo === 'pica' ? Math.max(0, 1 - q.pk * 3.2) : 0,
    gr = 1 - Math.exp(-16 * dt);
  A.y += (C[0] - 0.3 * pk - A.y) * (pk ? Math.min(1, gr * 3) : gr);
  A.z += (C[1] + 0.36 * pk - A.z) * (pk ? Math.min(1, gr * 3) : gr);
  A.m += (C[2] - A.m) * gr;
  A.bo = amor(
    A.bo,
    modo === 'susto'
      ? 1
      : modo === 'pica'
        ? 0.75 - 0.6 * q.pk
        : q.enf > 1 || (q.jefa && modo !== 'anda')
          ? 0.6
          : i === 3
            ? 0.55
            : late > 0
              ? 0.7
              : 0.08,
    18,
    dt,
  );
  const cab = modo === 'vuela' ? -0.12 : modo === 'culo' ? -0.95 : modo === 'lleva' ? -0.3 : 0.05 * mv,
    bal = Math.sin(A.f) * 0.12 * mv,
    bote = Math.abs(Math.cos(A.f)) * 0.035 * mv + (aire ? 0.05 * Math.sin(ti * 21 + i) : 0);
  pn(_B, q.p.x, q.p.y + bote * k, q.p.z, cab, q.yaw, bal);
  _B.scale(_s.setScalar(k));
  /* se van poniendo rojas de rabia */
  const col = q.enf ? _kO.lerpColors(UNO, FURIA, (q.enf / 3) * (0.72 + 0.16 * Math.sin(ti * (6 + 3 * q.enf)))) : UNO;
  t['ocas-cuerpo'].put(_B, col);
  if (q.jefa) t['ocas-adorno'].put(_B, UNO);
  /* cuello en ese y cabeza */
  _hb.set(0, 0.46, 0.17).applyMatrix4(_B);
  _hc.set(raro * 0.03, A.y + 0.012 * Math.sin(ti * 2.4 + i), A.z).applyMatrix4(_B);
  _hm.set(0, lerp(0.46, A.y, 0.55), lerp(0.17, A.z, 0.5) - 0.06 * clamp((A.y - A.z) * 2, -0.5, 1)).applyMatrix4(_B);
  _r.set(Math.cos(q.yaw), 0, -Math.sin(q.yaw));
  t['ocas-cuello'].put(entre(_hb, _hm, _r, k, k), col);
  t['ocas-cuello'].put(entre(_hm, _hc, _r, k * 0.98, k * 0.98), col);
  pn(
    _M,
    _hc.x,
    _hc.y + 0.025 * k,
    _hc.z,
    A.m + 0.7 * pk + 0.1 * raro,
    q.yaw + 0.55 * raro + (modo === 'susto' ? 0.7 * Math.sin(ti * 17) : 0),
    0,
  );
  _M.scale(_s.setScalar(k * 1.16));
  t['ocas-c' + (i ? 1 + ((i - 1) % 4) : 0)].put(_M, col);
  _M.multiply(pn(_N, 0, -0.018, 0.045, 0.1 + 0.62 * A.bo, 0, 0));
  t['ocas-pico'].put(_M, UNO);
  /* alas: plegadas contra el costado o batiendo */
  const ve = modo === 'susto' ? 34 : modo === 'pica' ? 22 : modo === 'culo' ? 0 : modo === 'lleva' ? 19 : 24,
    a = A.al,
    pl = 1 - a,
    ba = modo === 'culo' ? 0.9 : Math.sin(ti * ve + i * 1.3) * (modo === 'pica' ? 0.45 : 0.75) + 0.22;
  for (const e of [1, -1]) {
    /* plegadas, el borde de delante queda abajo y las plumas suben por el lomo */
    pn(_M, e * lerp(0.19, 0.12, a), lerp(0.37, 0.5, a), lerp(0.17, 0.08, a), 0, 0, e * ba * a);
    _M.multiply(_N.makeRotationY(e * 1.68 * pl)).multiply(_N.makeRotationX(1.05 * pl));
    if (e < 0) _M.multiply(VUELTA);
    _M.scale(_s.set(1 - 0.36 * pl, 1, 1 - 0.5 * pl));
    t['ocas-ala'].put(_N.multiplyMatrices(_B, _M), col);
    /* patas: el paso, recogidas al volar o estiradas hasta su mano */
    const pa = modo === 'lleva' ? 0.15 : modo === 'culo' ? -1.2 : aire ? 1.25 : Math.sin(A.f + (e > 0 ? 0 : PI)) * 0.62 * mv;
    pn(_M, e * 0.085, 0.2, aire ? -0.06 : 0, pa, e * 0.16, 0);
    t['ocas-pata'].put(_N.multiplyMatrices(_B, _M), UNO);
  }
}
/** La garrota y las ocas. En cada fotograma. */
function pon(t, c, tor, cab, rx, entre) {
  const S = (c.oca ??= nuevo()),
    s = c.esc,
    j = c.jd,
    dt = clamp(TI.value - S.t0, 0, 1 / 30),
    cy = Math.cos(c.yaw),
    sy = Math.sin(c.yaw),
    L = 1.2 * s;
  S.t0 = TI.value;
  if (c.rag) {
    /* caído, cuelga de la mano */
    _d.subVectors(j[5], j[4]).normalize();
    _p.copy(j[5]).addScaledVector(_d, -0.25 * L);
    _q.copy(_p).addScaledVector(_d, L);
  } else {
    const v = S.v;
    _d.set(S.a.z * sy - S.a.x * cy, S.a.y, S.a.z * cy + S.a.x * sy);
    _p.copy(j[5]).addScaledVector(_d, -0.24 * L);
    _q.copy(_p).addScaledVector(_d, L);
    if (v > 0.01) {
      /* en volandas, cruzada a la espalda */
      _p.lerp(_h.set(-0.3, -0.1, -0.27).applyMatrix4(tor), v);
      _q.lerp(_h.set(0.34, 1.5, -0.3).applyMatrix4(tor), v);
    }
  }
  t['ocas-garrota'].put(entre(_p, _q, rx, s * 1.1, s * 1.1), c.tinte || UNO);
  for (let i = 0; i < S.l.length; i++) {
    const q = S.l[i];
    if (q.modo === 'lleva' && !c.rag) {
      /* si solo va una, tira de las dos manos */
      const [x, y, z] = S.n === 1 ? [0, 2, 0.05] : TIRO[q.k % TIRO.length];
      _p.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
      q.p.lerp(_p, S.v);
      q.yaw = c.yaw;
    }
    pintaOca(t, q, (S.an[i] ??= {}), i, dt, entre);
  }
}

const OCAS = {
  juego: miembros,
  torso,
  cabeza,
  forma: {
    hom: 1.42,
    cad: 1.18,
    alto: 1.05,
    bra: 1.05,
    enc: 0.01,
    cab: 1.06,
    pie: 0.07,
    g: [1.12, 1.08, 1.06, 1.04, 1.24, 1.14],
    col: Array(6).fill('#fff'),
  },
  posa,
  medio: 0.5,
  extra: { piezas, n: { cuerpo: 8, cuello: 16, ala: 16, pata: 16, pico: 8, huevo: 10, c1: 2, c2: 2, c3: 2, c4: 2 }, pon },
};

export { OCAS };
