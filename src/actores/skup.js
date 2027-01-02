/**
 * Skup, el sapo: cuerpo, cara y forma de moverse. Va en cuclillas y corre a cuatro patas. Ojos, párpados, cejas, quijada, papada y lengua son
 * piezas aparte: con ellas pone las caras. Lo que le pasa por dentro llega en `c.sap`, que rellena quien lo maneja:
 *   abre / buche / leng   de 0 a 1: boca, papada y lengua
 *   hin                   de 0 a 1: lo hinchado que está antes de croar
 *   zarpa                 con qué mano pega: 1, la derecha
 *   vuelo                 de 0 a 1: por dónde va del salto; -1, en el suelo
 *   rueda                 lo que lleva girado de voltereta
 *   cerca                 de 0 a 1: cuánto se acerca el dibujo a la cámara
 *   cara                  cuál de las `CARAS`
 *   atq                   segundos que le quedan mirando a donde ataca
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU, TI, amor, ang, clamp, hyp, lerp, suave, v3 } from '../nucleo/util.js';
import { cam } from '../nucleo/render.js';
import { bolsa, cinta, junta, masa, par, sobre, tubo } from './modelo.js';
import { frac } from './poses.js';

const PI = Math.PI,
  K = {
    piel: '#454c86',
    pielO: '#2a2a52',
    pielC: '#6a7eb4',
    lima: '#b9e02e',
    limaC: '#e6ff8a',
    limaO: '#6f9a1c',
    panza: '#d6d888',
    panzaO: '#a3aa58',
    hierro: '#6a5650',
    hierroO: '#463833',
    hierroC: '#9b8a80',
    laton: '#c08a3e',
    latonO: '#7d5526',
    cuero: '#6b4329',
    cueroO: '#452a1a',
    venda: '#b09a74',
    vendaO: '#87734f',
    una: '#2b2430',
    ambar: '#ffae2b',
    lengua: '#eba3a8',
    lenguaO: '#c06a78',
    diente: '#efe6c4',
    boca: '#3c1226',
  },
  /** Largo de cada hueso, en metros. Las piezas se modelan en metros y luego se encogen a lo largo. */
  L = { tor: 0.55, bra: 0.38, ant: 0.4, mus: 0.4, esp: 0.42 };
const aLo = (l, k) => {
  const e = new T.Matrix4().makeScale(1, 1 / k, 1);
  return junta(l.map(([g, m, c]) => [g, e.clone().multiply(m || M4()), c]));
};
/** Ampolla: cerco oscuro, bulto y brillo. `d`: hacia dónde mira. */
const ampolla = ([x, y, z], r, d = [0, 1, 0]) => {
  const m = hyp(d[0], d[1], d[2]) || 1,
    [a, b, c] = d.map((q) => q / m);
  /* las pequeñas, sin cerco ni brillo: a esa distancia no se ven */
  if (r < 0.03) return [[ESF(r, 7, 4), M4(x, y, z), K.lima]];
  return [
    [ESF(r * 1.18, 8, 5), M4(x - a * r * 0.32, y - b * r * 0.32, z - c * r * 0.32), K.pielO],
    [ESF(r, 9, 6), M4(x, y, z), K.lima],
    [ESF(r * 0.3, 5, 3), M4(x + a * r * 0.72 - r * 0.2, y + b * r * 0.72 + r * 0.34, z + c * r * 0.72), K.limaC],
  ];
};
/** Franja pintada sobre una forma: puntos [ángulo, altura] y anchos. */
const franja = (s, l, w, col = K.lima, z = 0.9) => [
  cinta(
    l.map(([a, y]) => sobre(s, y, a, s === TOR ? 1.05 : 1.012)),
    w,
    0.012,
    z,
  ),
  null,
  col,
];
/** Membrana entre dos dedos: un triángulo con las dos caras. */
const membrana = (a, b, c, col) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
  g.computeVertexNormals();
  return [g, M4(), col];
};
/** Rueda de una válvula con su tubo, a lo largo de +y. */
const valvula = (m, k = 1) =>
  [
    [CIL(0.032, 0.04, 0.1, 8), M4(0, 0.03, 0), K.laton],
    [CIL(0.052, 0.052, 0.03, 8), M4(0, 0.01, 0), K.latonO],
    [CIL(0.014, 0.014, 0.12, 6), M4(0, 0.11, 0), K.latonO],
    [new T.TorusGeometry(0.066, 0.015, 6, 14), M4(0, 0.16, 0, 0, PI / 2), K.laton],
    ...[0, 1, 2].map((i) => [CAJA(0.12, 0.016, 0.018, 0.004), M4(0, 0.16, 0, (i * PI) / 3), K.latonO]),
  ].map(([g, q, c]) => [
    g,
    m
      .clone()
      .multiply(new T.Matrix4().makeScale(k, k, k))
      .multiply(q),
    c,
  ]);

/* ── tronco: 0 en la cadera, +z la panza ── */
const TOR = [
  [-0.17, 0.12, 0.12],
  [-0.11, 0.24, 0.22],
  [0, 0.285, 0.265, 0, 0.01],
  [0.16, 0.33, 0.33, 0, 0.045],
  [0.33, 0.37, 0.35, 0, 0.015],
  [0.5, 0.42, 0.37, 0, -0.05],
  [0.63, 0.41, 0.34, 0, -0.06],
  [0.77, 0.32, 0.27, 0, 0.02],
  [0.88, 0.2, 0.18, 0, 0.09],
];
function torso() {
  const lomo = [
      [PI - 0.42, 0.62, 0.115],
      [PI + 0.6, 0.66, 0.125],
      [PI + 0.08, 0.44, 0.085],
      [PI - 0.95, 0.46, 0.07],
      [PI + 1.0, 0.36, 0.075],
      [PI + 0.12, 0.79, 0.06],
      [PI - 1.35, 0.6, 0.062],
      [PI + 1.42, 0.58, 0.06],
      [PI - 0.4, 0.26, 0.05],
      [PI + 0.55, 0.2, 0.045],
      [PI + 0.3, 0.6, 0.038],
      [PI - 0.1, 0.27, 0.032],
      [PI - 0.75, 0.74, 0.036],
      [PI + 1.0, 0.76, 0.036],
      [PI - 0.15, 0.68, 0.034],
      [PI - 0.7, 0.36, 0.03],
      [PI + 0.6, 0.48, 0.034],
      [PI - 1.5, 0.4, 0.034],
      [PI + 1.6, 0.42, 0.03],
    ],
    /* bandolera: del costado derecho al pecho izquierdo */
    band = [
      [0.34, 0.09, 0.05],
      [0.28, 0.11, 0.26],
      [0.14, 0.16, 0.37],
      [-0.03, 0.22, 0.4],
      [-0.2, 0.31, 0.34],
      [-0.33, 0.41, 0.2],
      [-0.4, 0.49, 0.02],
    ],
    frasco = (p, giro, jugo) => [
      [CIL(0.026, 0.026, 0.13, 8), M4(...p, giro, 0, 0.12), jugo],
      [CIL(0.031, 0.031, 0.03, 8), M4(p[0], p[1] + 0.01, p[2], giro, 0, 0.12), K.cueroO],
      [CIL(0.029, 0.029, 0.014, 8), M4(p[0] - 0.007, p[1] + 0.062, p[2], giro, 0, 0.12), K.hierroC],
      [CIL(0.019, 0.022, 0.035, 7), M4(p[0] - 0.01, p[1] + 0.085, p[2], giro, 0, 0.12), '#a8703c'],
    ],
    eslabon = (i) => {
      const y = 0.66 - i * 0.075,
        [x, , z] = sobre(TOR, y, -0.2, 1.05);
      return [
        new T.TorusGeometry(0.026, 0.0095, 5, 9),
        M4(x, y, z + 0.012, i % 2 ? PI / 2 : 0, 0, 0, 1, 1.45, 1),
        i % 2 ? K.hierroO : K.hierroC,
      ];
    };
  return aLo(
    [
      [
        masa(TOR, {
          n: 26,
          sub: 3,
          e: 2.15,
          f: (a, y) => {
            const pe = Math.cos(a) > 0 ? Math.exp(-(((y - 0.47) / 0.1) ** 2)) * Math.abs(Math.sin(a * 2)) * 0.075 : 0,
              lo = Math.cos(a) < 0 ? 0.05 * Math.cos(a * 5) * suave(0.1, 0.4, y) : 0;
            return 1 + pe + lo;
          },
          col: (a, y) => {
            const f = Math.cos(a),
              s = Math.sin(a);
            if (f > 0.34 && y > -0.03 && y < 0.8)
              return Math.abs(y - 0.355) < 0.016 || Math.abs(y - 0.2) < 0.012 || (Math.abs(s) < 0.07 && y < 0.6)
                ? K.panzaO
                : f > 0.6
                  ? K.panza
                  : '#aab257';
            return f < -0.4 ? K.piel : f < 0.1 ? '#4f566f' : K.pielC;
          },
        }),
      ],
      /* franjas en zigzag que bajan del lomo */
      ...par((s) => [
        franja(
          TOR,
          [
            [PI + s * 0.5, 0.56],
            [PI + s * 0.8, 0.5],
            [PI + s * 1.0, 0.53],
            [PI + s * 1.3, 0.42],
            [PI + s * 1.62, 0.45],
          ],
          [0.05, 0.07, 0.045, 0.05, 0.01],
        ),
        franja(
          TOR,
          [
            [PI + s * 0.3, 0.33],
            [PI + s * 0.7, 0.24],
            [PI + s * 0.95, 0.28],
            [PI + s * 1.4, 0.16],
          ],
          [0.02, 0.065, 0.05, 0.01],
        ),
        franja(
          TOR,
          [
            [PI + s * 0.25, 0.12],
            [PI + s * 0.6, 0.06],
            [PI + s * 1.0, 0.08],
          ],
          [0.02, 0.05, 0.01],
        ),
      ]),
      ...lomo.flatMap(([a, y, r]) => ampolla(sobre(TOR, y, a, 1.0), r, [Math.sin(a), 0.12, Math.cos(a)])),
      /* argolla de hierro con tornillos */
      [
        masa(
          [
            [0.735, 0.35, 0.29, 0, 0.0],
            [0.74, 0.392, 0.33, 0, 0.0],
            [0.825, 0.372, 0.318, 0, 0.022],
            [0.83, 0.33, 0.27, 0, 0.025],
          ],
          { n: 24, sub: 1, e: 2.1, col: (a) => (Math.sin(a * 6) > 0.8 ? '#7d5a47' : K.hierro) },
        ),
      ],
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * TAU + 0.26;
        return [CIL(0.02, 0.024, 0.026, 6), M4(Math.sin(a) * 0.386, 0.782, Math.cos(a) * 0.328 + 0.012, a, PI / 2), K.hierroC];
      }),
      ...[0, 1, 2, 3, 4, 5, 6].map(eslabon),
      /* tubos y válvulas de latón */
      ...valvula(M4(-0.27, 0.72, -0.24, 0, -0.75, 0.5), 1.35),
      ...valvula(M4(0.3, 0.68, -0.2, 0, -0.55, -0.75), 1),
      ...valvula(M4(-0.4, 0.28, -0.12, 0, -0.3, 1.35), 0.85),
      [
        tubo(
          [
            [-0.3, 0.42, -0.26],
            [-0.37, 0.45, -0.38],
            [-0.36, 0.58, -0.42],
            [-0.3, 0.63, -0.34],
            [-0.27, 0.62, -0.24],
          ],
          0.034,
          0.034,
          10,
          7,
        ),
        null,
        K.laton,
      ],
      ...[
        [-0.31, 0.43, -0.29],
        [-0.38, 0.52, -0.41],
        [-0.285, 0.63, -0.29],
      ].map((p) => [new T.TorusGeometry(0.036, 0.013, 5, 10), M4(...p, 0.6, 0.5), K.latonO]),
      /* manómetro */
      [CIL(0.058, 0.058, 0.03, 14), M4(0.13, 0.85, -0.23, 0.5, -0.9), K.laton],
      [CIL(0.046, 0.046, 0.034, 14), M4(0.132, 0.853, -0.235, 0.5, -0.9), '#f3ead2'],
      /* cinturón, bandolera, bolsas y frascos */
      [
        masa(
          [
            [-0.045, 0.27, 0.25, 0, 0.01],
            [-0.04, 0.3, 0.28, 0, 0.01],
            [0.035, 0.308, 0.292, 0, 0.018],
            [0.04, 0.28, 0.27, 0, 0.018],
          ],
          { n: 24, sub: 1, e: 2.1, col: K.cuero },
        ),
      ],
      [CAJA(0.13, 0.1, 0.03, 0.01), M4(0.02, 0, 0.306), K.hierroC],
      [CAJA(0.08, 0.055, 0.036, 0.008), M4(0.02, 0, 0.306), K.cueroO],
      [cinta(band, 0.062, 0.026, 1), null, K.cuero],
      [CAJA(0.085, 0.085, 0.03, 0.01), M4(-0.11, 0.262, 0.385, -0.32, 0, 0.5), K.hierroC],
      [CAJA(0.05, 0.05, 0.036, 0.008), M4(-0.11, 0.262, 0.386, -0.32, 0, 0.5), K.cueroO],
      ...frasco([0.2, 0.12, 0.335], 0.5, K.lima),
      ...frasco([0.05, 0.18, 0.405], 0.1, '#ffd84a'),
      ...frasco([-0.235, 0.33, 0.325], -0.6, K.lima),
      ...frasco([-0.32, 0.39, 0.22], -0.95, K.lima),
      ...bolsa(1.05, 0.32, 0.31, -0.03, K.cuero, K.cueroO, 0.95),
      ...bolsa(1.6, 0.325, 0.31, -0.03, K.cuero, K.cueroO, 0.8),
      ...bolsa(-1.05, 0.32, 0.31, -0.03, K.cuero, K.cueroO, 0.9),
      ...bolsa(-1.65, 0.325, 0.31, -0.03, K.cuero, K.cueroO, 0.75),
    ],
    L.tor,
  );
}

/* ── cabeza: el cráneo con el labio de arriba. Lo que se mueve va en `piezas` ── */
const OJO = [0.166, 0.116, 0.2],
  CRA = [
    [-0.05, 0.225, 0.19, 0, 0.06],
    [-0.034, 0.284, 0.25, 0, 0.078],
    [0.008, 0.3, 0.268, 0, 0.074],
    [0.06, 0.288, 0.25, 0, 0.05],
    [0.11, 0.245, 0.205, 0, 0.02],
    [0.15, 0.17, 0.15, 0, -0.012],
    [0.175, 0.08, 0.08, 0, -0.03],
  ];
const cabeza = () =>
  junta([
    [
      masa(CRA, {
        n: 26,
        sub: 2,
        e: 2.35,
        col: (a, y) => {
          const f = Math.cos(a);
          return y < 0.0 ? '#8593aa' : y < 0.05 && f > 0 ? K.pielC : K.piel;
        },
      }),
    ],
    /* la raya de la frente y dos churretes por encima del labio */
    [
      cinta(
        [
          [0.012, 0.062, 0.296],
          [-0.014, 0.1, 0.238],
          [0.016, 0.135, 0.172],
          [-0.012, 0.166, 0.105],
          [0.01, 0.184, 0.03],
          [0, 0.182, -0.06],
        ],
        [0.012, 0.045, 0.03, 0.05, 0.034, 0.012],
        0.012,
        1,
      ),
      null,
      K.lima,
    ],
    ...par((s) => [
      franja(
        CRA,
        [
          [s * 0.62, 0.058],
          [s * 0.7, 0.03],
          [s * 0.66, 0.005],
          [s * 0.74, -0.03],
        ],
        [0.012, 0.05, 0.03, 0.055],
      ),
      franja(
        CRA,
        [
          [s * 1.5, 0.05],
          [s * 1.35, 0.015],
          [s * 1.42, -0.03],
        ],
        [0.012, 0.045, 0.03],
      ),
    ]),
    /* paladar */
    [ESF(0.2, 14, 6), M4(0, -0.042, 0.07, 0, 0, 0, 1.2, 0.12, 1.05), K.boca],
    ...par((s) => [
      /* cuencas, ampollas de las sienes y agujeros de la nariz */
      [ESF(0.09, 12, 8), M4(s * 0.158, 0.098, 0.142), K.piel],
      [ESF(0.08, 12, 8), M4(s * 0.164, 0.108, 0.172), K.pielO],
      [ESF(0.017, 6, 5), M4(s * 0.052, 0.052, 0.313, 0, 0, s * 0.5, 1, 0.7, 0.6), K.pielO],
      [ESF(0.03, 8, 5), M4(s * 0.052, 0.064, 0.292, 0, 0, 0, 1.1, 0.7, 1), K.pielC],
      ...ampolla([s * 0.265, 0.075, 0.02], 0.032, [s, 0.4, 0]),
      ...ampolla([s * 0.285, 0.02, 0.1], 0.02, [s, 0.3, 0.3]),
      ...ampolla([s * 0.1, 0.165, -0.05], 0.024, [s * 0.4, 1, 0]),
      ...ampolla([s * 0.2, 0.135, -0.03], 0.022, [s, 1, 0]),
      /* tímpano */
      [CIL(0.036, 0.036, 0.016, 10), M4(s * 0.283, 0.05, -0.04, 0, 0, PI / 2), K.pielO],
    ]),
    /* dientes de arriba */
    ...Array.from({ length: 15 }, (_, i) => {
      const a = (i - 7) * 0.2,
        g = i % 3 ? 0.72 : 1;
      return [
        new T.ConeGeometry(0.013 * g, 0.052 * g, 5),
        M4(Math.sin(a) * 0.268, -0.055 - 0.012 * g, 0.076 + Math.cos(a) * 0.236, a, PI),
        K.diente,
      ];
    }),
  ]);
/** Piezas sueltas. Cada una, desde su bisagra. */
const piezas = () => ({
  quijada: junta([
    [
      masa(
        [
          [-0.115, 0.1, 0.09, 0, 0.165],
          [-0.09, 0.195, 0.175, 0, 0.15],
          [-0.045, 0.262, 0.232, 0, 0.15],
          [-0.012, 0.276, 0.246, 0, 0.152],
          [0.0, 0.258, 0.23, 0, 0.152],
        ],
        { n: 26, sub: 2, e: 2.35, col: (a, y) => (y > -0.022 ? '#d9dc86' : Math.cos(a) < -0.2 ? K.pielC : y < -0.08 ? K.lima : '#aebb52') },
      ),
    ],
    [ESF(0.2, 14, 6), M4(0, -0.008, 0.145, 0, 0, 0, 1.24, 0.1, 1.1), K.boca],
    ...Array.from({ length: 12 }, (_, i) => {
      const a = (i - 5.5) * 0.225,
        g = i === 3 || i === 8 ? 1.5 : i % 2 ? 0.8 : 1;
      return [
        new T.ConeGeometry(0.013 * Math.min(1.2, g), 0.046 * g, 5),
        M4(Math.sin(a) * 0.262, 0.014 * g, 0.152 + Math.cos(a) * 0.233, a, 0),
        K.diente,
      ];
    }),
  ]),
  /* papada y mofletes */
  buche: junta([
    [
      masa(
        Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8) * PI;
          return [-Math.cos(a) * 0.15, Math.max(0.004, Math.sin(a) * 0.15), Math.max(0.004, Math.sin(a) * 0.15)];
        }),
        { n: 18, sub: 1, col: K.lima },
      ),
    ],
    [ESF(0.03, 7, 5), M4(-0.05, 0.035, 0.128, 0, 0, 0, 1.5, 0.9, 0.5), K.limaC],
    [ESF(0.014, 6, 4), M4(0.03, 0.055, 0.135, 0, 0, 0, 1.2, 1, 0.5), K.limaC],
  ]),
  ojo: junta([
    [ESF(0.071, 16, 12), M4(), K.ambar],
    [ESF(0.05, 12, 8), M4(0, 0, 0.03, 0, 0, 0, 1.05, 1.05, 0.9), '#ffdc6e'],
    /* pupila tumbada */
    [ESF(0.034, 10, 7), M4(0, 0, 0.056, 0, 0, 0, 1.12, 0.46, 0.62), '#140d16'],
    [ESF(0.011, 6, 4), M4(-0.018, 0.024, 0.074), '#fffbe8'],
  ]),
  parpado: junta([
    [new T.SphereGeometry(0.0785, 14, 7, 0, TAU, 0, PI / 2), M4(), '#525c74'],
    [new T.TorusGeometry(0.0775, 0.007, 5, 18), M4(0, 0, 0, 0, PI / 2), K.pielO],
  ]),
  ...Object.fromEntries(
    [-1, 1].map((s) => [
      s < 0 ? 'cejaI' : 'cejaD',
      junta([
        [
          tubo(
            [
              [-s * 0.095, -0.028, 0.035],
              [-s * 0.045, 0.008, 0.06],
              [s * 0.02, 0.028, 0.05],
              [s * 0.075, 0.034, 0.008],
              [s * 0.12, 0.085, -0.03],
            ],
            [0.024, 0.035, 0.036, 0.03, 0.004],
            0,
            10,
            8,
          ),
          null,
          K.piel,
        ],
        [new T.ConeGeometry(0.017, 0.06, 5), M4(s * 0.035, 0.066, 0.032, 0, 0, -s * 0.25), K.pielO],
        [ESF(0.012, 6, 4), M4(-s * 0.03, 0.035, 0.082), K.lima],
      ]),
    ]),
  ),
  /* un tramo, de largo 1 y medio ancho 1 */
  lengua: junta([
    [
      masa(
        [
          [-0.16, 0.5, 0.3],
          [0, 1, 0.52],
          [0.5, 1.02, 0.52],
          [1, 0.98, 0.5],
          [1.16, 0.5, 0.3],
        ],
        { n: 10, sub: 1, col: K.lengua },
      ),
    ],
  ]),
  gota: junta([
    [new T.IcosahedronGeometry(1, 2), null, K.lima],
    [ESF(0.34, 7, 5), M4(-0.42, 0.62, 0.42), '#f7ffc9'],
  ]),
});

/* ── brazos y piernas ── */
function miembros() {
  const raya =
      (y0, y1, dentro = K.piel) =>
      (a, y) =>
        y > y0 && y < y1 && Math.sin(a * 2 + 1) > -0.35 + 1.1 * Math.abs((y - (y0 + y1) / 2) / (y1 - y0))
          ? K.lima
          : Math.cos(a) < -0.55
            ? K.pielC
            : dentro,
    dedos = (l, y0, z0, sube) =>
      l.flatMap(([a, r]) => {
        const s = Math.sin(a),
          c = Math.cos(a),
          q = (k, up) => [s * (0.035 + r * k), y0 + c * r * k, z0 + up];
        return [
          [tubo([q(0, 0), q(0.4, -sube), q(0.75, -sube * 0.7), q(1, sube * 0.2)], [0.03, 0.03, 0.027, 0.022], 0, 6, 7), null, K.piel],
          [ESF(0.026, 7, 5), M4(...q(1, sube * 0.2)), K.piel],
          [new T.ConeGeometry(0.02, 0.08, 6), M4(...q(1.24, sube * 0.5), 0, 0.25, -a), K.una],
        ];
      }),
    telas = (l, y0, z0) =>
      l.slice(1).map(([b, rb], i) => {
        const [a, ra] = l[i],
          q = (e, r, k) => [Math.sin(e) * (0.03 + r * k), y0 + Math.cos(e) * r * k, z0];
        return membrana(q((a + b) / 2, 0, 0), q(a, ra, 0.82), q(b, rb, 0.82), K.panza);
      }),
    MANO = [
      [-0.72, 0.13],
      [-0.24, 0.17],
      [0.24, 0.17],
      [0.72, 0.13],
    ],
    PIE = [
      [-0.62, 0.2],
      [-0.02, 0.24],
      [0.58, 0.2],
    ];
  return {
    brazo: aLo(
      [
        [
          masa(
            [
              [-0.13, 0.05, 0.05],
              [-0.1, 0.13, 0.13],
              [-0.02, 0.188, 0.18],
              [0.07, 0.182, 0.176],
              [0.18, 0.146, 0.148, 0, -0.012],
              [0.3, 0.112, 0.116],
              [0.4, 0.105, 0.105],
              [0.45, 0.05, 0.05],
            ],
            { n: 14, sub: 1, col: raya(0.16, 0.26) },
          ),
        ],
        ...[
          [1.5, 0.0, 0.05],
          [-1.5, 0.0, 0.05],
          [1.1, 0.08, 0.032],
          [-1.1, 0.08, 0.032],
          [2.3, 0.05, 0.036],
          [-2.3, 0.05, 0.036],
          [1.9, 0.1, 0.022],
          [-1.9, 0.1, 0.022],
        ].flatMap(([a, y, r]) => ampolla([Math.sin(a) * 0.185, y, Math.cos(a) * 0.178], r, [Math.sin(a), 0.1, Math.cos(a)])),
      ],
      L.bra,
    ),
    ante: aLo(
      [
        [
          masa(
            [
              [-0.06, 0.04, 0.04],
              [-0.03, 0.098, 0.098],
              [0.05, 0.13, 0.126],
              [0.14, 0.132, 0.128],
              [0.24, 0.11, 0.108],
              [0.34, 0.09, 0.086],
              [0.42, 0.08, 0.07],
            ],
            { n: 12, sub: 1, col: raya(-1, -0.9) },
          ),
        ],
        ...ampolla([0.12, 0.05, -0.05], 0.022, [1, 0, -0.4]),
        ...ampolla([-0.12, 0.07, -0.04], 0.022, [-1, 0, -0.4]),
        /* vendas cruzadas y muñequera de cuero */
        ...[
          [0.12, 0.139, 0.16],
          [0.165, 0.136, -0.14],
          [0.21, 0.127, 0.12],
          [0.245, 0.12, -0.1],
        ].map(([y, r, t], i) => [
          masa(
            [
              [-0.026, r * 0.93, r * 0.91],
              [-0.022, r, r * 0.975],
              [0.022, r * 0.985, r * 0.96],
              [0.026, r * 0.92, r * 0.9],
            ],
            { n: 12, sub: 1, col: i % 2 ? K.vendaO : K.venda },
          ),
          M4(0, y, 0, 0, t * 0.8, t),
        ]),
        [CAJA(0.05, 0.15, 0.012, 0.003), M4(0.075, 0.3, 0.115, 0.4, -0.12, 0.2), K.venda],
        [
          masa(
            [
              [0.27, 0.105, 0.1],
              [0.275, 0.122, 0.116],
              [0.365, 0.108, 0.102],
              [0.37, 0.09, 0.085],
            ],
            { n: 14, sub: 1, col: K.cuero },
          ),
        ],
        ...Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * TAU + 0.2;
          return [new T.ConeGeometry(0.017, 0.034, 6), M4(Math.sin(a) * 0.124, 0.32, Math.cos(a) * 0.118, a, PI / 2), K.hierroC];
        }),
      ],
      L.ant,
    ),
    muslo: aLo(
      [
        [
          masa(
            [
              [-0.09, 0.06, 0.06],
              [-0.05, 0.15, 0.15],
              [0.04, 0.196, 0.19],
              [0.15, 0.176, 0.172],
              [0.28, 0.128, 0.128],
              [0.38, 0.106, 0.106],
              [0.44, 0.05, 0.05],
            ],
            { n: 14, sub: 1, col: raya(0.1, 0.24) },
          ),
        ],
        ...ampolla([0.16, 0.12, -0.08], 0.03, [1, 0, -0.5]),
        ...ampolla([-0.16, 0.12, -0.08], 0.03, [-1, 0, -0.5]),
      ],
      L.mus,
    ),
    espi: aLo(
      [
        [
          masa(
            [
              [-0.05, 0.05, 0.05],
              [-0.02, 0.1, 0.1],
              [0.06, 0.12, 0.118, 0, 0.012],
              [0.17, 0.098, 0.098, 0, 0.01],
              [0.31, 0.066, 0.068],
              [0.42, 0.062, 0.066],
              [0.46, 0.03, 0.03],
            ],
            { n: 14, sub: 2, col: raya(0.02, 0.12) },
          ),
        ],
      ],
      L.esp,
    ),
    /* palma en +z; el dorso, en −z */
    mano: junta([
      [
        masa(
          [
            [-0.05, 0.05, 0.045],
            [0, 0.072, 0.05],
            [0.06, 0.088, 0.044],
            [0.115, 0.076, 0.034],
            [0.13, 0.03, 0.02],
          ],
          { n: 12, sub: 1, e: 2.5, col: (a) => (Math.cos(a) > 0.3 ? K.panza : K.piel) },
        ),
      ],
      ...dedos(MANO, 0.1, 0, 0.022),
      ...telas(MANO, 0.1, 0.004),
      ...ampolla([0.03, 0.05, -0.045], 0.014, [0, 0, -1]),
      ...ampolla([-0.035, 0.075, -0.04], 0.012, [0, 0, -1]),
    ]),
    /* se modela como la mano y se tumba: la suela queda a −0,094 */
    bota: junta(
      [
        [
          masa(
            [
              [-0.11, 0.036, 0.03],
              [-0.08, 0.062, 0.052],
              [0, 0.07, 0.06],
              [0.08, 0.088, 0.044],
              [0.13, 0.08, 0.032],
              [0.15, 0.03, 0.02],
            ],
            { n: 12, sub: 1, e: 2.4, col: K.piel },
          ),
          null,
          '#fff',
        ],
        ...dedos(PIE, 0.12, 0.012, 0.02),
        ...telas(PIE, 0.12, 0.026),
      ].map(([g, m, c]) => [g, M4(0, -0.052, 0, 0, PI / 2).multiply(m || M4()), c]),
    ),
  };
}

/* ── caras: párpados, cejas y hacia dónde mira cada ojo (izquierdo y derecho) ── */
const CARAS = [
  /* la de siempre: mala idea y lengua fuera */
  { par: [0.2, 0.2], ceja: [0.02, 0.02], mira: [0, 0], leng: 0.62, abre: 0.36 },
  /* guiño */
  { par: [1, 0.02], ceja: [-0.05, 0.4], mira: [0, 0], leng: 1.15, abre: 0.75, lado: -0.5 },
  /* bizco */
  { par: [0, 0], ceja: [0.35, 0.35], mira: [0.62, -0.62], leng: 1.35, abre: 0.95, lado: 0.12 },
  /* ojitos: a media asta y cejas que suben y bajan */
  { par: [0.56, 0.56], ceja: [0.3, 0.3], mira: [0.12, -0.12], leng: 1.3, abre: 0.8, baila: 1 },
  /* cada ojo a un lado */
  { par: [0, 0.2], ceja: [0.45, 0.1], mira: [-0.6, 0.5], leng: 1.2, abre: 1, lado: 0.5 },
];
const nuevo = () => ({
  abre: 0,
  buche: 0,
  hin: 0,
  zarpa: 1,
  vuelo: -1,
  rueda: 0,
  cerca: 0,
  cara: 0,
  atq: 0,
  /* lo que se va amortiguando */
  g: 0,
  yaw: null,
  ab: 0.36,
  le: 0.62,
  pa: [0.2, 0.2],
  ce: [0, 0],
  mi: [0, 0],
  sua: v3(),
});

/* ── postura ── */
/** A cuánto de la cámara se queda la cara en el salto de la pantalla. */
const PEGADO = 1.55;
const _p = v3(),
  _q = v3(),
  _d = v3(),
  _e = v3(),
  _f = v3();
function posa(c, dt, w, ik) {
  const s = c.esc,
    j = c.j,
    S = (c.sap ??= nuevo()),
    sp = hyp(c.vel.x, c.vel.z),
    C = CARAS[S.cara],
    vu = S.vuelo >= 0;
  /* corre hacia donde va; si ataca o está quieto, hacia donde apunta */
  S.atq -= dt;
  const corre = sp > 1.4 && S.atq <= 0 && !(c.at > 0) && !(c.golpeA > 0) && !S.hin && !c.sentado && !c.ma,
    va = vu ? c.yaw : corre ? Math.atan2(c.vel.x, c.vel.z) : c.yaw;
  S.yaw = S.yaw === null || c.rag ? va : S.yaw + ang(S.yaw, va) * (1 - Math.exp(-(corre ? 13 : 22) * dt));
  const yaw = S.yaw,
    sy = Math.sin(yaw),
    cy = Math.cos(yaw),
    P = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
  /* la cabeza se vuelve algo hacia donde apunta */
  c.giraC = ang(c.yaw, yaw) + clamp(ang(yaw, c.yaw), -1.1, 1.1) * (corre ? 0.35 : 1);
  const ax = (c.vel.x - c.ult.x) / Math.max(dt, 0.004),
    az = (c.vel.z - c.ult.z) / Math.max(dt, 0.004);
  c.ult.copy(c.vel);
  c.inc.x = amor(c.inc.x, clamp(ax * 0.01, -0.35, 0.35) + c.vel.x * 0.02, 8, dt);
  c.inc.z = amor(c.inc.z, clamp(az * 0.01, -0.35, 0.35) + c.vel.z * 0.02, 8, dt);
  S.g = amor(S.g, corre ? clamp((sp - 1.4) / 3, 0, 1) : 0, 11, dt);
  const g = S.g,
    mv = clamp(sp / 2.2, 0, 1) * (vu ? 0 : 1),
    /* metros por zancada, qué parte de ella está cada mano en el suelo y cuánto recorre pisando: así no patina */
    D = lerp(0.75 + Math.min(2.5, sp) * 0.36, 3.1, g) * s,
    pi = lerp(0.58, 0.3, g),
    lar = (pi * D) / s;
  c.fase += ((sp * dt) / D) * TAU;
  const f = c.fase,
    /* dónde va una pata en su momento `q` del paso: adelantada y levantada */
    pata = (q, al) => {
      const v = frac((q - PI / 2) / TAU);
      if (v < pi) return [lar * (0.5 - v / pi), 0];
      const t = (v - pi) / (1 - pi);
      return [lar * (suave(0.04, 0.94, t) - 0.5), Math.sin(t * PI) ** 1.3 * al];
    },
    resp = Math.sin(TI.value * 2.1),
    e = c.at > 0 ? 1 - c.at : 1,
    esc = c.at > 0 ? 1 - suave(0.3, 1, e) : 0, // escupiendo: cabeza arriba y boca abierta
    ag = c.agacha,
    gA = c.golpeA > 0 ? 1 - c.golpeA : -1,
    hin = S.hin,
    tiem = hin > 0.6 ? Math.sin(TI.value * 70) * 0.012 * (hin - 0.5) : 0;
  /* cadera, y del lomo sale el pecho */
  let px = 0,
    py =
      lerp(0.47, 0.54, g) +
      0.012 * resp * (1 - mv) -
      0.15 * ag +
      Math.sin(f + 0.7) * 0.075 * g * mv +
      Math.abs(Math.sin(f)) * 0.04 * mv * (1 - g),
    pz = lerp(-0.24, -0.36, g) - 0.05 * esc,
    th = lerp(0.86, 0.3, g) + Math.sin(f + 2.2) * 0.2 * g * mv + esc * 0.34 - ag * 0.3 + hin * 0.22 + 0.015 * resp;
  if (vu) {
    /* estirado al subir y encogido para caer */
    const k = S.vuelo,
      ab = suave(0.55, 0.95, k);
    py = 0.52;
    pz = -0.25;
    th = lerp(0.95, -0.12, suave(0.05, 0.75, k)) + ab * 0.35;
  } else if (c.aire > 0) {
    py += 0.1 * c.aire;
    th -= 0.3 * c.aire;
  }
  if (gA >= 0) th += Math.sin(gA * PI) * 0.2;
  const tor = L.tor,
    ct = Math.cos(th),
    st = Math.sin(th),
    gx = gA >= 0 ? S.zarpa * lerp(0.55, -0.5, suave(0.18, 0.5, gA)) * (1 - suave(0.7, 1, gA)) : g * mv * 0.1 * Math.sin(f);
  P(px + tiem, py, pz, j[0]);
  P(px - tiem, py + tor * st, pz + tor * ct, j[1]);
  const cz = pz + tor * ct,
    ch = py + tor * st;
  P(-gx * 0.05, ch + lerp(0.15, 0.13, g) + esc * 0.05, cz + lerp(0.29, 0.33, g) - esc * 0.1, j[2]);
  /* hombros, girados con el zarpazo */
  for (const [i, k] of [
    [3, -1],
    [6, 1],
  ])
    P(k * 0.35 * Math.cos(gx), ch - 0.035, cz + 0.05 - k * 0.35 * Math.sin(gx), j[i]);
  for (const [i, k] of [
    [9, -1],
    [12, 1],
  ])
    P(k * 0.2, py - 0.03, pz, j[i]);
  c.kS = amor(c.kS, c.sentado ? 1 : 0, 14, dt);
  c.kM = amor(c.kM, c.ma ? 1 : 0, 18, dt);
  c.uS = c.sentado || c.uS;
  c.uM = c.ma || c.uM;
  const paso = lerp(PI, 0.5, g);
  for (const [h, r, t, k] of [
    [9, 10, 11, -1],
    [12, 13, 14, 1],
  ]) {
    const [pz, py2] = pata(f + (k > 0 ? 0 : paso), lerp(0.1, 0.24, g)),
      an = clamp(sp / 0.5, 0, 1);
    let x = k * lerp(0.35, 0.3, g),
      y = 0.09 + py2 * mv,
      z = lerp(-0.06, -0.3, g) + pz * an + (1 - mv) * k * 0.03;
    if (vu) {
      const v = S.vuelo,
        re = suave(0.6, 0.95, v);
      x = k * lerp(0.2, 0.34, re);
      y = lerp(lerp(0.05, 0.42, suave(0, 0.35, v)), 0.16, re);
      z = lerp(lerp(-0.35, -0.95, suave(0, 0.25, v)), 0.0, re);
    }
    P(x, y, z, j[t]);
    if (c.kS > 0.01) {
      const u = c.uS[k > 0 ? 1 : 0];
      j[t].lerp(P(u[0] / s, u[1] / s, u[2] / s, _p), c.kS);
    } else if (!vu && w && mv < 0.5) {
      const alt = w.h(j[t].x, j[t].z) + 0.09 * s;
      if (Math.abs(alt - c.p.y) < 0.35) j[t].y = Math.max(j[t].y, alt);
    }
    /* rodillas hacia fuera y arriba, de rana */
    ik(j[h], j[t], L.mus * s, L.esp * s, _d.set(sy * 0.7 + cy * k * 1.1, 0.75, cy * 0.7 - sy * k * 1.1), j[r]);
  }
  c.dm ??= [v3(), v3()];
  for (const [h, r, t, k] of [
    [3, 4, 5, -1],
    [6, 7, 8, 1],
  ]) {
    const [pz, py2] = pata(f + PI * 0.92 + (k > 0 ? 0 : paso), lerp(0.1, 0.26, g)),
      an = clamp(sp / 0.5, 0, 1),
      /* quieto, apoya la izquierda y deja la derecha lista */
      al = k > 0 ? (1 - mv) * (1 - ag) : 0;
    let x = k * lerp(0.47, 0.34, g),
      y = 0.07 + py2 * mv + al * (0.3 + 0.02 * resp),
      z = lerp(0.36, 0.52, g) + pz * an + al * 0.06;
    if (hin > 0) {
      x = lerp(x, k * 0.44, hin);
      y = lerp(y, 0.07, hin);
      z = lerp(z, 0.3, hin);
    }
    if (vu) {
      const v = S.vuelo;
      x = k * 0.34;
      y = lerp(ch + 0.1, 0.12, suave(0.5, 0.95, v));
      z = lerp(0.95, 0.6, suave(0.5, 0.95, v));
    }
    if (gA >= 0 && k === S.zarpa) {
      const a = suave(0, 0.16, gA),
        b = suave(0.18, 0.5, gA),
        fin = suave(0.7, 1, gA);
      x = lerp(lerp(x, k * 0.78, a * (1 - b)), lerp(-k * 0.42, x, fin), b);
      y = lerp(lerp(y, 1.35, a * (1 - b)), lerp(0.5, y, fin), b);
      z = lerp(lerp(z, 0.02, a * (1 - b)), lerp(0.95, z, fin), b);
      /* a media zarpada, el brazo pasa estirado por delante */
      z += 0.42 * Math.sin(b * PI);
    }
    P(x, y, z, j[t]);
    if (c.kM > 0.01) j[t].lerp(c.uM[k > 0 ? 1 : 0], c.kM);
    ik(j[h], j[t], L.bra * s, L.ant * s, _d.set(-sy * 0.5 + cy * k * 1.1, 0.15, -cy * 0.5 - sy * k * 1.1), j[r]);
    if (c.apunta > 0 && k > 0) j[t].lerp(P(0.2, ch + 0.02, cz + 0.62, _p), c.apunta);
    /* apoyada, la mano va plana y abierta; en alto, sigue al brazo */
    const pl = vu ? 0 : 1 - clamp((j[t].y - c.p.y - 0.1 * s) / (0.22 * s), 0, 1),
      o = c.dm[k > 0 ? 1 : 0];
    _e.subVectors(j[t], j[r]).normalize();
    _f.set(sy + cy * k * 0.35, -0.1, cy - sy * k * 0.35).normalize();
    o.copy(_e)
      .lerp(_f, Math.max(pl, gA >= 0 && k === S.zarpa ? 0.2 : 0.35))
      .normalize();
  }
  /* voltereta: todo gira alrededor de la tripa */
  if (S.rueda) {
    _p.lerpVectors(j[0], j[1], 0.55);
    _d.set(cy, 0, -sy);
    for (const q of j) q.sub(_p).applyAxisAngle(_d, S.rueda).add(_p);
    for (const q of c.dm) q.applyAxisAngle(_d, S.rueda);
    (c.eje ??= v3()).copy(_d);
  }
  c.rueda = S.rueda;
  /* al acercarse a la cámara solo cambia el dibujo: el cuerpo entero va hasta que la cara llena la pantalla */
  if (S.cerca > 0) {
    cam.getWorldDirection(_d);
    _p.copy(cam.position).addScaledVector(_d, PEGADO).sub(j[2]).multiplyScalar(S.cerca);
    _p.y -= 0.03 * S.cerca;
    for (const q of j) q.add(_p);
  }
  /* cara */
  const gri = S.abre,
    m = (a, b, v) => amor(a, b, v, dt),
    gui = TI.value % 3.7 < 0.13 && !S.cara ? 1 : 0;
  c.alza = m(c.alza || 0, esc * 1.0 + (vu ? 0.15 : 0) + hin * 0.2 + (g > 0.5 ? 0.05 : 0), 30);
  S.ab = m(S.ab, hin > 0 ? 0 : Math.max(gri, esc * 1.05, C.abre + 0.05 * resp), 26);
  S.le = m(S.le, hin > 0 || esc > 0.3 ? 0 : gri > 0.5 ? 0.9 : C.leng, 18);
  S.bu = m(S.bu || 0, Math.max(hin, S.buche) + (hin ? 0 : 0.07 * resp), 24);
  for (let i = 0; i < 2; i++) {
    S.pa[i] = m(S.pa[i], hin ? 0.15 : Math.max(gui, C.par[i]), 28);
    S.ce[i] = m(S.ce[i], hin ? 0.35 : C.ceja[i] + (C.baila ? 0.22 * Math.sin(TI.value * 13 + i * PI) : 0) - (gA >= 0 ? 0.2 : 0), 20);
    S.mi[i] = m(S.mi[i], C.mira[i], 20);
  }
  S.lado = m(S.lado || 0, C.lado || 0.16, 10);
}

/* ── lo que va suelto en la cara, en cada fotograma ── */
const _m = new T.Matrix4(),
  _n = new T.Matrix4(),
  _s = new T.Vector3(),
  _E = new T.Euler(),
  _qui = new T.Matrix4(),
  NT = 9,
  /** Tramos de lengua que van tumbados en la quijada, antes de asomar. */
  ND = 3,
  _l = Array.from({ length: NT + 1 }, () => v3());
/** Sitio, giro y tamaño desde la cabeza. */
const en = (cab, x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => {
  _n.makeRotationFromEuler(_E.set(rx, ry, rz, 'YXZ'))
    .scale(_s.set(sx, sy, sz))
    .setPosition(x, y, z);
  return _m.multiplyMatrices(cab, _n);
};
function pon(t, c, tor, cab, rx, entre) {
  const S = (c.sap ??= nuevo()),
    col = c.tinte || '#fff',
    s = c.esc,
    P = (k, m) => t['skup-' + k].put(m, col),
    bu = S.bu || 0;
  P('quijada', _qui.copy(en(cab, 0, -0.048, -0.075, 0, 0.06 + S.ab * 0.62)));
  P(
    'buche',
    en(
      cab,
      0,
      -0.205 - 0.11 * S.ab - bu * 0.07,
      0.13 - 0.03 * S.ab + bu * 0.05,
      0,
      0.2,
      0,
      1.12 + bu * 1.25,
      0.82 + bu * 1.2,
      0.95 + bu * 1.15,
    ),
  );
  if (bu > 0.12)
    for (const k of [-1, 1])
      P('buche', en(cab, k * (0.2 + 0.07 * bu), -0.035, 0.12, k * 0.9, 0, 0, 0.45 + bu * 0.6, 0.45 + bu * 0.62, 0.45 + bu * 0.5));
  for (const i of [0, 1]) {
    const k = i ? 1 : -1,
      gi = k * 0.4 + S.mi[i],
      gr = 1 + 0.12 * Math.max(0, S.ce[i]);
    P('ojo', en(cab, k * OJO[0], OJO[1], OJO[2], gi, -0.06, 0, gr));
    P('parpado', en(cab, k * OJO[0], OJO[1], OJO[2], k * 0.4, lerp(-0.62, 1.05, S.pa[i]), 0, gr));
    P(i ? 'cejaD' : 'cejaI', en(cab, k * 0.158, 0.186 + 0.075 * Math.max(-0.3, S.ce[i]), 0.172, k * 0.3, 0, -k * S.ce[i] * 0.95));
  }
  /* lengua: tumbada en la quijada, que es la que se abre, pasa por encima de los dientes, cae por su peso y se riza al final */
  if (S.le > 0.04) {
    const k = s * c.f.cab,
      l = (Math.max(0.03, 0.56 * S.le - 0.13) * k * (1 - S.cerca * 0.3)) / (NT - ND),
      fu = suave(0, 0.45, S.le),
      ti = TI.value;
    for (let i = 0; i <= ND; i++) {
      const u = i / ND;
      _l[i].set(0.03 + 0.03 * S.lado * u, lerp(0.012, 0.064, u), lerp(0.16, lerp(0.24, 0.41, fu), u)).applyMatrix4(_qui);
    }
    _d.setFromMatrixColumn(_qui, 2).normalize();
    _e.setFromMatrixColumn(cab, 1).normalize().negate();
    _f.setFromMatrixColumn(cab, 0).normalize();
    _p.copy(_d).addScaledVector(_e, 0.5);
    for (let i = ND; i < NT; i++) {
      const u = (i - ND) / (NT - ND);
      _p.addScaledVector(_e, u < 0.6 ? 1 : -0.6)
        .addScaledVector(_d, u < 0.6 ? 0 : 0.5)
        .addScaledVector(_f, S.lado * 0.3 + Math.sin(ti * 5 - i * 0.8) * 0.09)
        .addScaledVector(c.inc, -0.55 * u)
        .normalize();
      _l[i + 1].copy(_l[i]).addScaledVector(_p, l);
    }
    for (let i = 0; i < NT; i++) {
      const a = lerp(0.066, 0.03, (i / NT) ** 1.4) * s * c.f.cab;
      P('lengua', entre(_l[i], _l[i + 1], rx, a, a));
    }
    /* baba en la curva */
    _q.copy(_l[Math.round(NT * 0.6)]).addScaledVector(_e, (0.05 + 0.03 * Math.sin(ti * 2.3)) * s);
    P('gota', _m.makeScale(0.016 * s, 0.03 * s, 0.016 * s).setPosition(_q));
  }
}

const SKUP = {
  juego: miembros,
  torso,
  cabeza,
  forma: {
    hom: 1.75,
    cad: 1.4,
    alto: 0.8,
    bra: 1.3,
    enc: 0.4,
    cab: 1.12,
    /* caído, lo que gira la cabeza respecto al cuello: en él sale hacia delante */
    cue: 1.1,
    g: [1, 1, 1, 1, 1.12, 1.12],
    col: ['#fff', '#fff', '#fff', '#fff', '#fff', '#fff'],
    reposo: { tor: L.tor, bra: L.bra, ant: L.ant, mus: L.mus, esp: L.esp },
  },
  posa,
  /** `gota` sirve también para los escupitajos. */
  extra: { piezas, n: { buche: 3, ojo: 2, parpado: 2, lengua: NT, gota: 5 }, pon },
};

export { CARAS, SKUP };
