/**
 * Trajes: geometría, colores y proporciones de cada personaje. Solo es dibujo: ni golpes ni choques leen nada de aquí.
 * El torso se modela en metros a lo ancho y en «largos de tronco» a lo alto (0 cadera, 1 pecho, 1,4 cabeza): una bola necesita
 * el doble de alto para verse redonda. La cabeza, en metros. En los dos, +z es el frente y +x la derecha del personaje.
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU } from '../nucleo/util.js';
import { bolsa, cinta, cinturon, cuerno, jirones, junta, masa, par, pelo, pinta, remaches, rosco, sobre, tubo } from './modelo.js';

const PI = Math.PI;
/* paleta de las láminas */
const C = {
  piel: '#6f8f45',
  pielO: '#5b7a38',
  negro: '#34323f',
  negroC: '#4a4757',
  pantalon: '#2b2a34',
  camisa: '#ece4cf',
  camisaO: '#c9bfa6',
  fajin: '#b3202a',
  fajinO: '#85161f',
  rojo: '#c81e28',
  barba: '#ebe6d9',
  barbaO: '#c2baa8',
  oro: '#e0a92e',
  cuero: '#5a3a26',
  cueroO: '#3c2719',
  guante: '#3d2c24',
  bota: '#4b3426',
  soga: '#c79a55',
  azul: '#4d6079',
  azulO: '#3f5068',
  azulC: '#64789a',
  borrego: '#d6c8a2',
  acero: '#6c7079',
  aceroC: '#9298a3',
  aceroO: '#3f4148',
  mascara: '#4a4240',
  cuerno: '#d9c48e',
  madera: '#7d5230',
  venda: '#a08a66',
  pana: '#564a3a',
  ocre: '#b9782a',
  ocreO: '#8f591c',
  crema: '#e2d9b4',
  oxido: '#8a5a45',
  oxidoO: '#5f3b2d',
  granate: '#7c2433',
  granateO: '#571724',
  bomba: '#34323c',
  ascua: '#e0662a',
};

/* ── piezas comunes ── */
/** Pliegues de la falda de un abrigo: crecen hacia abajo. */
const falda =
  (n, k = 0.09, y0 = 0.05) =>
  (a, y) =>
    1 + k * Math.cos(a * n) * Math.min(1, Math.max(0, y0 - y));
/** Torso con aberturas en la ropa: cada paño sigue a su pierna. */
const partida = (l) => {
  const g = junta(l);
  g.userData = { ...g.userData, raja: 0.03 };
  return g;
};
/** Cuello que une hombros y cabeza. */
const nuca = (col, r = 0.1, z = 0.01) => [
  masa(
    [
      [0.9, r * 1.7, r * 1.4, 0, z],
      [1.04, r * 1.25, r * 1.15, 0, z],
      [1.34, r, r, 0, z + 0.02],
    ],
    { n: 10, col },
  ),
];
/** Bajo de una cabeza: mandíbula, pómulos y cráneo. */
const craneo = (col, k = 1) => [
  masa(
    [
      [-0.165 * k, 0.03, 0.03, 0, 0.04],
      [-0.145 * k, 0.075, 0.07, 0, 0.035],
      [-0.07, 0.122, 0.12, 0, 0.018],
      [0.01, 0.14, 0.142, 0, 0.004],
      [0.09, 0.143, 0.15, 0, -0.008],
      [0.155, 0.112, 0.12, 0, -0.012],
      [0.19, 0.04, 0.045, 0, -0.014],
    ],
    { n: 14, col },
  ),
];
/** Máscara de gas. `lado`: filtros a los lados además del morro. Los cristales van aparte, porque brillan. */
const mascara = (col, lado, goma = C.aceroO) => [
  craneo(col),
  /* morro con su filtro */
  [
    masa(
      [
        [0.06, 0.082, 0.07],
        [0.13, 0.07, 0.062],
        [0.175, 0.058, 0.056],
        [0.18, 0.066, 0.066],
        [0.235, 0.066, 0.066],
        [0.24, 0.05, 0.05],
        [0.232, 0.02, 0.02],
      ],
      { n: 12, sub: 1, col: (a, y) => (y > 0.177 ? C.acero : goma) },
    ).rotateX(PI / 2),
    M4(0, -0.07, 0, 0, 0.32),
  ],
  ...par((s) => [
    [new T.TorusGeometry(0.056, 0.019, 7, 14), M4(s * 0.066, 0.02, 0.146, s * 0.1), C.acero],
    /* correas que van a la nuca */
    [
      cinta(
        [
          [s * 0.118, 0.03, 0.105],
          [s * 0.152, 0.045, 0.03],
          [s * 0.14, 0.05, -0.08],
        ],
        0.036,
        0.016,
        1,
      ),
      M4(),
      C.cueroO,
    ],
  ]),
  ...(lado
    ? par((s) => [
        [CIL(0.056, 0.05, 0.075, 12), M4(s * 0.122, -0.09, 0.118, s * 0.75, PI / 2), C.acero],
        [CIL(0.04, 0.04, 0.08, 10), M4(s * 0.125, -0.09, 0.121, s * 0.75, PI / 2), C.aceroO],
      ])
    : []),
];
/** Casco con ala. `ala`: cuánto sale. */
const casco = (col, ala = 0.035, borde = null) => [
  [
    masa(
      [
        [0.045, 0.158 + ala, 0.176 + ala, 0, -0.012],
        [0.062, 0.17 + ala * 0.75, 0.186 + ala * 0.7, 0, -0.012],
        [0.095, 0.172, 0.184, 0, -0.012],
        [0.17, 0.162, 0.172, 0, -0.016],
        [0.235, 0.118, 0.126, 0, -0.02],
        [0.27, 0.055, 0.06, 0, -0.022],
        [0.277, 0.004, 0.004, 0, -0.022],
      ],
      { n: 16, col: borde ? (a, y) => (y < 0.09 ? borde : col) : col },
    ),
    M4(0, 0, 0, 0, -0.07),
  ],
];
/** Cuerno en su sitio, con el aro de metal que lo sujeta. `v`: por dónde pasa, para el lado derecho. */
const cornamenta = (v, r, aro = C.aceroO) =>
  par((s) => [
    cuerno(
      v.map(([x, y, z]) => [s * x, y, z]),
      r,
    ),
    [CIL(r[0] * 1.22, r[0] * 1.3, 0.045, 9), M4(s * v[0][0], v[0][1], v[0][2], 0, 0, -s * 1.2), aro],
  ]);
/** Hombrera de chapa: placas que se montan una sobre otra. */
const hombrera = (s, x, col, col2, k = 1) => [
  [new T.SphereGeometry(0.17 * k, 12, 6, 0, TAU, 0, PI * 0.55), M4(s * x, 0.93, 0, 0, 0, -s * 0.5, 1.05, 2, 1.12), col],
  [new T.SphereGeometry(0.155 * k, 12, 6, 0, TAU, 0, PI * 0.55), M4(s * (x + 0.055), 0.78, 0, 0, 0, -s * 0.72, 1.05, 2, 1.08), col2],
];

/* ── torsos ── */
const TORSOS = {
  cardo() {
    const camisa = [
        [0.12, 0.2, 0.15],
        [0.45, 0.232, 0.168],
        [0.75, 0.275, 0.19, 0, 0.012],
        [0.94, 0.25, 0.165, 0, 0.005],
        [1.08, 0.14, 0.12],
        [1.14, 0.1, 0.1],
      ],
      chaqueta = [
        [-0.2, 0.275, 0.215],
        [0.05, 0.264, 0.208],
        [0.32, 0.272, 0.204],
        [0.6, 0.322, 0.212],
        [0.85, 0.362, 0.222],
        [1.0, 0.315, 0.19, 0, -0.008],
        [1.1, 0.2, 0.145, 0, -0.018],
        [1.17, 0.135, 0.115, 0, -0.022],
      ],
      abre = (y) => 0.5 + 0.34 * Math.max(0, 0.3 - y) + 0.16 * Math.max(0, y - 0.3);
    return junta([
      /* pantalón y fajín */
      [
        masa(
          [
            [-0.42, 0.05, 0.05],
            [-0.34, 0.15, 0.13],
            [-0.18, 0.215, 0.165],
            [0.04, 0.215, 0.165],
          ],
          { n: 14, col: C.pantalon },
        ),
      ],
      [
        masa(
          [
            [-0.09, 0.212, 0.166],
            [-0.06, 0.234, 0.184],
            [0.1, 0.24, 0.19],
            [0.25, 0.23, 0.182],
            [0.28, 0.2, 0.155],
          ],
          { n: 16, sub: 3, col: (a, y) => (Math.abs(((y + 0.09) * 9) % 1) < 0.28 ? C.fajinO : C.fajin) },
        ),
      ],
      /* las dos puntas del fajín */
      ...[
        [-0.03, 0.62, C.fajin],
        [0.03, 0.44, C.fajinO],
      ].map(([x, l, col]) => [
        cinta(
          [
            [-0.13 + x, 0.06, 0.18],
            [-0.14 + x, 0.06 - l * 0.45, 0.225],
            [-0.15 + x * 1.6, 0.06 - l * 0.85, 0.215],
            [-0.165 + x * 1.8, 0.06 - l, 0.2],
          ],
          [0.045, 0.075, 0.085, 0.015],
          0.018,
        ),
        M4(),
        col,
      ]),
      [masa(camisa, { n: 16, col: (a) => (Math.abs(Math.sin(a)) < 0.12 && Math.cos(a) > 0 ? C.camisaO : C.camisa) })],
      nuca(C.piel, 0.105),
      /* chaqueta sin mangas, abierta y con solapas */
      [masa(chaqueta, { n: 18, abre, gr: 0.09, f: falda(5, 0.12, 0.2), col: C.negro })],
      ...par((s) => [
        [
          cinta(
            [0.3, 0.52, 0.72, 0.9, 1.03, 1.12].map((y) => sobre(chaqueta, y, s * (abre(y) + 0.13), 1.05)),
            [0.03, 0.09, 0.13, 0.16, 0.11, 0.07],
            0.024,
          ),
          M4(),
          C.negroC,
        ],
        /* cuello de la camisa y pajarita deshecha */
        [
          cinta(
            [
              [s * 0.1, 1.2, 0.05],
              [s * 0.09, 1.12, 0.12],
              [s * 0.055, 1.0, 0.185],
            ],
            [0.08, 0.075, 0.03],
            0.02,
          ),
          M4(),
          C.camisa,
        ],
        [
          cinta(
            [
              [s * 0.05, 1.1, 0.15],
              [s * 0.075, 0.94, 0.19],
              [s * 0.082, 0.74, 0.212],
              [s * (s > 0 ? 0.075 : 0.09), s > 0 ? 0.52 : 0.6, 0.208],
            ],
            [0.03, 0.04, 0.045, 0.06],
            0.018,
          ),
          M4(),
          C.negro,
        ],
        /* sisas deshilachadas */
        ...Array.from({ length: 11 }, (_, i) => {
          const a = (i / 11) * TAU + 0.2,
            l = i % 2 ? 0.2 : 0.14;
          return [
            new T.ConeGeometry(0.062, l, 4).translate(0, l / 2, 0),
            M4(s * 0.255, 0.87 + Math.sin(a) * 0.34, Math.cos(a) * 0.155, 0, Math.cos(a) * 0.5, -s * (1.5 - Math.sin(a) * 0.5), 1, 1, 0.75),
            i % 3 ? C.negro : C.negroC,
          ];
        }),
      ]),
      ...remaches(
        [0.38, 0.56, 0.74].map((y) => [0, y, sobre(camisa, y, 0, 1.02)[2]]),
        C.camisaO,
        0.014,
      ),
      ...jirones(8, 0.262, -0.16, 0.62, C.negro, PI * 0.42, PI * 1.58, 0.78),
      /* la espalda es lo que más se le ve jugando: canesú, costura, trabilla y el parche del gremio, dos bastones cruzados */
      [
        cinta(
          [-1.15, -0.8, -0.4, 0, 0.4, 0.8, 1.15].map((a) => sobre(chaqueta, 0.9 + 0.05 * Math.cos(a * 1.4), PI + a, 1.035)),
          0.03,
          0.02,
        ),
        M4(),
        C.negroC,
      ],
      [
        cinta(
          [-0.16, 0.05, 0.25].map((y) => sobre(chaqueta, y, PI, 1.03)),
          0.022,
          0.02,
        ),
        M4(),
        C.negroC,
      ],
      [
        cinta(
          [-0.85, -0.45, 0, 0.45, 0.85].map((a) => sobre(chaqueta, 0.16, PI + a, 1.05)),
          0.075,
          0.024,
        ),
        M4(),
        C.cuero,
      ],
      [CAJA(0.085, 0.13, 0.03, 0.01), M4(0.05, 0.16, -0.222), C.oro],
      [CIL(0.152, 0.152, 0.034, 20), M4(0, 0.56, -0.2, 0, PI / 2 + 0.02, 0, 1, 1, 2), C.negroC],
      [CIL(0.134, 0.134, 0.05, 20), M4(0, 0.56, -0.203, 0, PI / 2 + 0.02, 0, 1, 1, 2), C.camisa],
      ...par((s) => [
        [
          tubo(
            [
              [s * 0.082, 0.36, -0.236],
              [s * 0.02, 0.53, -0.244],
              [-s * 0.045, 0.7, -0.24],
              [-s * 0.088, 0.75, -0.236],
              [-s * 0.108, 0.66, -0.234],
            ],
            0.017,
            0.015,
            8,
            6,
          ),
          M4(),
          C.fajin,
        ],
      ]),
      /* la cuerda del gancho, enrollada en la cadera */
      ...[0.115, 0.095, 0.105].map((r, i) => [
        new T.TorusGeometry(r, 0.022, 6, 16),
        M4(-0.262 - i * 0.022, -0.2 - i * 0.03, 0.05 + i * 0.012, PI / 2 - 0.3 + i * 0.12, 0, 0.1, 1, 2.1, 1),
        i % 2 ? '#a87d3e' : C.soga,
      ]),
      [
        tubo(
          [
            [-0.29, -0.4, 0.07],
            [-0.3, -0.62, 0.1],
            [-0.28, -0.8, 0.09],
          ],
          0.02,
          0.016,
          4,
          6,
        ),
        M4(),
        C.soga,
      ],
    ]);
  },
  tira() {
    const FALDON = [
      [-1.0, 0.362, 0.316, 0, 0.065],
      [-0.62, 0.312, 0.274, 0, 0.055],
      [-0.2, 0.246, 0.204, 0, 0.018],
      [0.1, 0.216, 0.166],
    ];
    const s = [
      [-0.94, 0.06, 0.05],
      [-1.0, 0.355, 0.31, 0, 0.065],
      [-0.62, 0.308, 0.27, 0, 0.055],
      [-0.2, 0.242, 0.2, 0, 0.018],
      [0.08, 0.212, 0.162],
      [0.34, 0.224, 0.168],
      [0.62, 0.262, 0.182],
      [0.86, 0.282, 0.186],
      [1.0, 0.236, 0.165],
      [1.09, 0.13, 0.12],
    ];
    return partida([
      /* hasta la cintura, cerrado; de ahí abajo, dos paños con abertura delante y detrás: la pierna los abre al andar */
      [masa(s.slice(3), { n: 18, col: C.azul })],
      ...par((k) => [
        [
          masa(FALDON, {
            n: 16,
            gr: 0.06,
            arco: (y) => {
              const t = Math.max(0, 0.05 - y);
              return k > 0 ? [0.02 + 0.13 * t, PI - 0.02 - 0.1 * t] : [PI + 0.02 + 0.1 * t, TAU - 0.02 - 0.13 * t];
            },
            f: (a, y) => 1 + Math.max(0, 0.02 - y) * (0.07 + 0.08 * Math.cos(a * 7) + 0.05 * Math.cos(a * 3 + k)),
            /* canto cosido y tres tablas que salen del cinturón */
            col: (a, y) => (y < -0.9 || (y < -0.16 && Math.cos(a * 7) < -0.8) ? C.azulO : C.azul),
            forro: C.azulO,
          }),
        ],
      ]),
      /* manta enrollada */
      [CIL(0.088, 0.088, 0.5, 12), M4(0, 0.93, -0.262, 0, 0, PI / 2, 1, 1, 1.15), C.venda],
      ...par((k) => [
        [CIL(0.097, 0.097, 0.045, 12), M4(k * 0.13, 0.93, -0.262, 0, 0, PI / 2, 1, 1, 1.15), C.cuero],
        [CIL(0.05, 0.05, 0.512, 10), M4(0, 0.93, -0.262, 0, 0, PI / 2, 1, 1, 1.15), C.cueroO],
      ]).slice(0, 3),
      nuca(C.mascara, 0.09),
      /* abrigo cruzado: canto y dos filas de botones */
      [
        cinta(
          [-0.98, -0.6, -0.2, 0.1, 0.4, 0.7].map((y) => sobre(s, y, 0.16 + (y > 0 ? y * 0.12 : 0), 1.03)),
          0.026,
          0.02,
        ),
        M4(),
        C.aceroO,
      ],
      ...remaches(
        [0.3, 0.5, 0.7].flatMap((y) => [sobre(s, y, 0.42, 1.03), sobre(s, y, -0.12, 1.03)]),
        C.oro,
        0.015,
      ),
      /* cuello y solapas de borrego */
      [rosco(0.155, 0.066, 18, 8), M4(0, 1.05, -0.012, 0, PI / 2 - 0.12, 0, 1.08, 0.92, 2), C.borrego],
      ...par((k) => [
        [
          cinta(
            [
              [k * 0.13, 1.08, 0.13],
              [k * 0.128, 0.92, 0.208],
              [k * 0.095, 0.76, 0.222],
              [k * 0.05, 0.6, 0.212],
            ],
            [0.11, 0.15, 0.12, 0.02],
            0.05,
          ),
          M4(),
          C.borrego,
        ],
        /* tirantes */
        [
          cinta(
            [0.12, 0.4, 0.7, 0.95, 1.04].map((y) => sobre(s, y, k * 0.72, 1.05)),
            0.045,
            0.02,
          ),
          M4(),
          C.cuero,
        ],
        /* bombonas */
        [CIL(0.05, 0.05, 0.3, 10), M4(k * 0.222, -0.06, 0.12), k > 0 ? C.ascua : C.oxido],
        [ESF(0.05, 9, 5), M4(k * 0.222, 0.09, 0.12, 0, 0, 0, 1, 1.6, 1), C.acero],
        /* hombros con trabilla */
        [CAJA(0.12, 0.05, 0.075, 0.012), M4(k * 0.215, 1.0, 0, 0, 0, -k * 0.35), C.azulO],
      ]),
      ...cinturon(0.216, 0.166, 0.08, C.cuero, C.acero),
      ...bolsa(2.3, 0.22, 0.17, 0.04, C.cuero, C.cueroO),
      ...bolsa(-2.3, 0.22, 0.17, 0.04, C.cuero, C.cueroO),
      /* trabilla de la espalda */
      [CAJA(0.2, 0.06, 0.03, 0.01), M4(0, -0.06, -0.19), C.azulO],
      ...remaches(
        [
          [-0.07, -0.06, -0.208],
          [0.07, -0.06, -0.208],
        ],
        C.oro,
        0.015,
      ),
    ]);
  },
  pala() {
    const s = [
      [-0.42, 0.06, 0.05],
      [-0.48, 0.275, 0.235, 0, 0.03],
      [-0.2, 0.222, 0.182, 0, 0.012],
      [0.06, 0.186, 0.142],
      [0.34, 0.2, 0.15],
      [0.62, 0.234, 0.166],
      [0.86, 0.246, 0.17],
      [1.0, 0.205, 0.15],
      [1.09, 0.115, 0.11],
    ];
    return junta([
      [masa(s, { n: 16, f: falda(5, 0.16), col: C.azulO })],
      nuca(C.aceroO, 0.082, 0.03),
      ...jirones(11, 0.238, -0.42, 0.6, C.azulO, 0, TAU, 0.8),
      ...jirones(7, 0.222, -0.38, 0.42, C.azul, 0.3, TAU + 0.3, 0.8),
      /* cuello subido */
      [
        masa(
          [
            [0.96, 0.145, 0.13],
            [1.06, 0.15, 0.138, 0, -0.004],
            [1.24, 0.172, 0.162, 0, -0.012],
          ],
          { n: 14, abre: () => 0.55, gr: 0.14, col: C.azul },
        ),
      ],
      [
        cinta(
          [-0.42, -0.1, 0.2, 0.5, 0.8, 0.98].map((y) => sobre(s, y, 0.1, 1.03)),
          0.024,
          0.018,
        ),
        M4(),
        C.aceroO,
      ],
      ...remaches(
        [0.28, 0.48, 0.68].map((y) => sobre(s, y, 0.28, 1.03)),
        C.aceroC,
        0.014,
      ),
      /* bandolera */
      [
        cinta(
          [
            [0.0, 1.1],
            [0.2, 0.75],
            [0.42, 0.3],
            [0.62, -0.1],
            [0.8, -0.45],
            [0.98, -0.85],
          ].map(([y, a]) => sobre(s, y, a, 1.06)),
          0.05,
          0.022,
        ),
        M4(),
        C.cuero,
      ],
      ...cinturon(0.192, 0.148, 0.06, C.cuero, C.acero, 0.065),
      ...[-0.75, 0.75, 1.5, -1.5].flatMap((a) => bolsa(a, 0.205, 0.16, 0.03, C.cuero, C.cueroO, 0.82)),
      /* remiendos */
      [CAJA(0.09, 0.2, 0.02, 0.006), M4(-0.15, 0.62, 0.135, -0.65, 0, 0.2), C.azulC],
      [CAJA(0.11, 0.22, 0.02, 0.006), M4(0.06, 0.6, -0.168, PI, 0, -0.15), C.azulC],
      ...par((k) => [[new T.ConeGeometry(0.06, 0.2, 4), M4(k * 0.236, 0.98, -0.02, 0, 0, -k * 1.1), C.azulO]]),
    ]);
  },
  mortero() {
    const s = [
      [-0.52, 0.06, 0.06],
      [-0.58, 0.345, 0.3],
      [-0.3, 0.372, 0.33, 0, 0.01],
      [0.0, 0.392, 0.352, 0, 0.022],
      [0.34, 0.392, 0.345, 0, 0.022],
      [0.66, 0.362, 0.292, 0, 0.01],
      [0.88, 0.315, 0.235],
      [1.02, 0.225, 0.18],
      [1.1, 0.125, 0.125],
    ];
    return junta([
      [masa(s, { n: 18, f: (a, y) => 1 + 0.018 * Math.sin(y * 22 + Math.sin(a) * 2), col: C.ocre })],
      nuca('#8a6a3c', 0.1),
      [rosco(0.17, 0.055, 16, 8), M4(0, 1.05, 0, 0, PI / 2, 0, 1, 0.95, 2), C.ocreO],
      ...cinturon(0.396, 0.356, -0.1, C.cuero, C.acero, 0.085, 0.022),
      ...[-0.62, 0.62, -1.15, 1.15].flatMap((a) => bolsa(a, 0.4, 0.375, -0.16, C.cuero, C.cueroO, 1.15)),
      /* tirantes que sujetan el cajón */
      ...par((k) => [
        [
          cinta(
            [-0.05, 0.2, 0.5, 0.8, 0.98, 1.06].map((y) => sobre(s, y, k * (0.52 + Math.max(0, y - 0.7)), 1.04)),
            0.06,
            0.026,
          ),
          M4(),
          C.cuero,
        ],
        [CAJA(0.075, 0.14, 0.03, 0.01), M4(...sobre(s, 0.62, k * 0.52, 1.09), k * 0.5), C.acero],
      ]),
      /* alamares */
      ...[0.18, 0.42, 0.66].flatMap((y) => [
        [CAJA(0.13, 0.04, 0.025, 0.008), M4(0, y, sobre(s, y, 0, 1.045)[2], 0, y > 0.5 ? -0.3 : 0), C.ocreO],
        [ESF(0.02, 7, 5), M4(0, y, sobre(s, y, 0, 1.08)[2]), C.cueroO],
      ]),
      [
        cinta(
          [-0.56, -0.3, -0.18].map((y) => sobre(s, y, 0.02, 1.02)),
          0.026,
          0.018,
        ),
        M4(),
        C.ocreO,
      ],
      /* cajón de bombas a la espalda: listones y refuerzos */
      [CAJA(0.56, 0.98, 0.25, 0.015), M4(0, 0.5, -0.46), C.cueroO],
      ...[0.16, 0.42, 0.68, 0.92].flatMap((y) => [
        [CAJA(0.62, 0.2, 0.035, 0.01), M4(0, y, -0.6), C.madera],
        ...par((k) => [[CAJA(0.035, 0.2, 0.3, 0.01), M4(k * 0.3, y, -0.46), C.madera]]),
      ]),
      ...par((k) => [[CAJA(0.06, 1.06, 0.06, 0.012), M4(k * 0.3, 0.52, -0.6), C.cuero]]),
      ...[
        [-0.15, -0.5],
        [0.15, -0.5],
        [0, -0.4],
      ].flatMap(([x, z], i) => [
        [ESF(0.125, 12, 8), M4(x, 1.14 + (i === 2 ? 0.1 : 0), z, 0, 0, 0, 1, 2.1, 1), C.bomba],
        [CIL(0.04, 0.045, 0.1, 8), M4(x, 1.42 + (i === 2 ? 0.1 : 0), z), C.acero],
        [CIL(0.014, 0.014, 0.2, 5), M4(x + 0.02, 1.55 + (i === 2 ? 0.1 : 0), z, 0, 0, -0.35), C.soga],
      ]),
    ]);
  },
  bruto() {
    const s = [
      [-0.68, 0.06, 0.05],
      [-0.74, 0.355, 0.31, 0, 0.05],
      [-0.4, 0.312, 0.262, 0, 0.03],
      [-0.05, 0.255, 0.192],
      [0.1, 0.248, 0.185],
      [0.4, 0.284, 0.202],
      [0.7, 0.335, 0.222],
      [0.9, 0.335, 0.216],
      [1.03, 0.25, 0.178],
      [1.12, 0.14, 0.13],
    ];
    return partida([
      [masa(s.slice(3), { n: 18, col: C.granate })],
      [
        masa(
          [
            [-0.5, 0.27, 0.215, 0, 0.02],
            [-0.05, 0.245, 0.184],
          ],
          { n: 16, sub: 2, f: falda(8, 0.12), col: C.granateO },
        ),
      ],
      /* tiras de cuero con chapa en la punta: cada una va por su lado */
      ...Array.from({ length: 11 }, (_, i) => {
        const a = ((i + 0.5) / 11) * TAU,
          l = i % 2 ? -0.7 : -0.76;
        return [
          [
            cinta(
              [0.0, -0.2, -0.45, l].map((y) => sobre(s, y, a, 1.04)),
              [0.12, 0.145, 0.165, 0.13],
              0.03,
            ),
            M4(),
            i % 2 ? C.granateO : C.granate,
          ],
          [
            cinta(
              [l + 0.14, l - 0.03].map((y) => sobre(s, y, a, 1.09)),
              [0.15, 0.1],
              0.03,
            ),
            M4(),
            C.acero,
          ],
        ];
      }).flat(),
      nuca(C.oxidoO, 0.11),
      ...cinturon(0.256, 0.192, 0.06, C.cuero, C.acero, 0.1),
      ...bolsa(0.8, 0.262, 0.2, 0.0, C.cuero, C.cueroO, 1.15),
      ...bolsa(-0.8, 0.262, 0.2, 0.0, C.cuero, C.cueroO, 1.15),
      /* pechera cruzada */
      ...par((k) => [
        [
          cinta(
            [
              [0.14, -k * 0.62],
              [0.4, -k * 0.25],
              [0.66, k * 0.2],
              [0.88, k * 0.62],
              [1.02, k * 1.0],
            ].map(([y, a]) => sobre(s, y, a, k > 0 ? 1.05 : 1.08)),
            0.068,
            0.026,
          ),
          M4(),
          C.cuero,
        ],
      ]),
      [CAJA(0.1, 0.18, 0.04, 0.012), M4(...sobre(s, 0.53, 0, 1.13), 0, 0, 0.6), C.acero],
      /* y se cruza también en la espalda, con una chapa remachada en medio */
      ...par((k) => [
        [
          cinta(
            [
              [0.14, PI + k * 0.7],
              [0.4, PI + k * 0.28],
              [0.66, PI - k * 0.2],
              [0.88, PI - k * 0.62],
              [1.02, PI - k * 1.0],
            ].map(([y, a]) => sobre(s, y, a, k > 0 ? 1.05 : 1.08)),
            0.068,
            0.026,
          ),
          M4(),
          C.cuero,
        ],
      ]),
      [CIL(0.095, 0.105, 0.04, 8), M4(0, 0.54, -0.236, 0, PI / 2, 0, 1, 1, 1.6), C.acero],
      [CIL(0.03, 0.045, 0.05, 8), M4(0, 0.54, -0.262, 0, -PI / 2, 0, 1, 1, 1.6), C.aceroC],
      ...remaches(
        [0.3, 0.75].flatMap((y) => [sobre(s, y, 0.75, 1.03), sobre(s, y, -0.75, 1.03)]),
        C.aceroC,
        0.018,
      ),
      /* gola */
      [
        masa(
          [
            [0.92, 0.215, 0.175],
            [1.02, 0.19, 0.165],
            [1.26, 0.168, 0.16],
            [1.3, 0.178, 0.17],
          ],
          { n: 14, sub: 1, gr: 0.12, col: (a, y) => (y > 1.25 ? C.aceroC : C.acero) },
        ),
      ],
      /* hombreras de chapa con pinchos */
      ...par((k) => [
        ...hombrera(k, 0.345, C.oxido, C.acero, 1.12),
        ...remaches(
          [-0.75, 0, 0.75].map((a) => [k * (0.345 + 0.15 * Math.cos(a)), 0.95, Math.sin(a) * 0.185]),
          C.aceroC,
          0.02,
        ),
        ...[-0.45, 0.3, 1.0].map((a) => [
          new T.ConeGeometry(0.036, 0.16, 6),
          M4(k * (0.35 + Math.sin(a) * 0.2), 0.95 + Math.cos(a) * 0.4, 0, 0, 0, -k * a, 1, 1.9, 1),
          C.crema,
        ]),
      ]),
    ]);
  },
};

/* ── cabezas ── */
/** Lo que lleva Cardo en la cabeza. Los demás se compran en la despensa. El ala va alta por delante: se le tienen que ver los ojos. */
const INCL = PI / 2 - 0.2;
const GORROS = {
  rojo: () => [
    /* gorro vencido hacia un lado, con cascabel */
    [
      tubo(
        [
          [0, 0.075, -0.01],
          [0.004, 0.17, -0.03],
          [0.045, 0.255, -0.06],
          [0.14, 0.285, -0.1],
          [0.235, 0.215, -0.135],
          [0.285, 0.09, -0.15],
        ],
        [0.152, 0.15, 0.118, 0.085, 0.056, 0.026],
        0,
        12,
        11,
      ),
      M4(),
      C.rojo,
    ],
    /* arruga donde se dobla */
    [
      tubo(
        [
          [-0.03, 0.27, 0.035],
          [0.06, 0.225, 0.07],
          [0.12, 0.2, 0.02],
        ],
        [0.012, 0.03, 0.012],
        0,
        5,
        6,
      ),
      M4(),
      '#a3151f',
    ],
    [ESF(0.052, 12, 9), M4(0.292, 0.045, -0.152), C.oro],
    [CIL(0.054, 0.054, 0.012, 12), M4(0.292, 0.045, -0.152), '#9c6f16'],
    [rosco(0.146, 0.043, 22, 9), M4(0, 0.1, -0.006, 0, INCL), C.camisa],
  ],
  lana: () => [
    [
      masa(
        [
          [0.08, 0.168, 0.17],
          [0.16, 0.166, 0.168],
          [0.25, 0.118, 0.12],
          [0.295, 0.03, 0.03],
        ],
        { n: 16, f: (a) => 1 + 0.03 * Math.cos(a * 8), col: (a) => (Math.cos(a * 8) > 0 ? '#2f7a5c' : '#256349') },
      ),
      M4(0, 0, -0.012, 0, -0.12),
    ],
    [rosco(0.15, 0.04, 22, 16), M4(0, 0.1, -0.006, 0, INCL), '#e9e2cf'],
    [rosco(0.04, 0.045, 10, 5), M4(0, 0.325, -0.04), '#e9e2cf'],
    [ESF(0.07, 9, 7), M4(0, 0.33, -0.04), '#e9e2cf'],
    ...par((s) => [[ESF(0.06, 9, 7), M4(s * 0.158, -0.03, 0, 0, 0, s * 0.08, 0.5, 1.9, 0.85), '#2f7a5c']]),
  ],
  copa: () => [
    [
      masa(
        [
          [0.095, 0.255, 0.265],
          [0.11, 0.27, 0.28],
          [0.125, 0.25, 0.26],
          [0.13, 0.16, 0.166],
          [0.3, 0.158, 0.164],
          [0.45, 0.18, 0.186],
          [0.462, 0.165, 0.17],
          [0.458, 0.02, 0.02],
        ],
        { n: 20, sub: 1, col: (a, y) => (y > 0.128 && y < 0.22 ? C.rojo : C.negro) },
      ),
      M4(0, 0, -0.012, 0, -0.16, 0.06),
    ],
    [CAJA(0.05, 0.06, 0.02, 0.008), M4(-0.04, 0.19, 0.158, -0.2, -0.16), C.oro],
  ],
  astas: () => [
    [new T.SphereGeometry(0.168, 16, 8, 0, TAU, 0, PI / 2), M4(0, 0.07, -0.014, 0, -0.12), '#5b3d26'],
    [rosco(0.15, 0.036, 20, 9), M4(0, 0.1, -0.006, 0, INCL), C.rojo],
    ...cornamenta(
      [
        [0.085, 0.18, 0],
        [0.18, 0.34, -0.03],
        [0.33, 0.42, -0.01],
        [0.38, 0.6, 0.02],
      ],
      [0.034, 0.03, 0.024, 0.008],
      C.cuero,
    ),
    ...par((s) => [
      cuerno(
        [
          [s * 0.22, 0.37, -0.03],
          [s * 0.19, 0.5, 0.02],
          [s * 0.21, 0.6, 0.05],
        ],
        [0.026, 0.02, 0.006],
        5,
      ),
      cuerno(
        [
          [s * 0.33, 0.42, -0.01],
          [s * 0.45, 0.46, 0.02],
          [s * 0.5, 0.54, 0.03],
        ],
        [0.022, 0.017, 0.006],
        5,
      ),
    ]),
  ],
  corona: () => [
    [
      masa(
        [
          [0.085, 0.158, 0.162],
          [0.1, 0.17, 0.174],
          [0.13, 0.166, 0.17],
          [0.2, 0.174, 0.178],
        ],
        { n: 18, sub: 1, gr: 0.1, col: C.oro },
      ),
      M4(0, 0, -0.012, 0, -0.14),
    ],
    [ESF(0.15, 12, 8), M4(0, 0.13, -0.02, 0, 0, 0, 1, 0.75, 1), C.fajin],
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * TAU,
        z = Math.cos(a) * 0.17 - 0.03;
      return [
        [new T.ConeGeometry(0.052, 0.13, 4), M4(Math.sin(a) * 0.168, 0.25 + z * 0.14, z, a, 0, 0, 1, 1, 0.5), C.oro],
        [ESF(0.02, 7, 5), M4(Math.sin(a) * 0.168, 0.322 + z * 0.14, z), i % 2 ? C.rojo : C.crema],
      ];
    }).flat(),
  ],
};
/** Ojos de persona: blanco, pupila y párpado que los hace ceñudos. */
const mirada = (piel, x = 0.054, y = 0.022, z = 0.122) =>
  par((s) => [
    [ESF(0.031, 9, 7), M4(s * x, y, z, s * 0.25, 0, 0, 1.2, 0.82, 0.7), '#f4efe0'],
    [ESF(0.0135, 7, 6), M4(s * (x - 0.006), y - 0.002, z + 0.0185), '#0d0c12'],
    [ESF(0.034, 9, 6), M4(s * x, y + 0.021, z - 0.003, s * 0.25, 0.1, s * 0.34, 1.3, 0.5, 0.85), piel],
  ]);
/** Barba de mechones: una masa y, encima, los trazos que separan unos de otros. `k`: cuánto baja. */
const barba = (c, cO, k = 1) => {
  const s = [
    [-0.36 * k, 0.01, 0.01, 0, 0.18],
    [-0.31 * k, 0.045, 0.034, 0, 0.176],
    [-0.22 * k, 0.092, 0.056, 0, 0.158],
    [-0.14, 0.124, 0.08, 0, 0.115],
    [-0.075, 0.138, 0.1, 0, 0.066],
    [-0.01, 0.14, 0.09, 0, 0.03],
    [0.03, 0.132, 0.06, 0, 0.01],
  ];
  return [
    [masa(s, { n: 18, sub: 3, f: (a, y) => (y > -0.03 ? 1 : 1 + 0.05 * Math.cos(a * 9 + y * 14)), col: c })],
    ...[
      [-0.95, -0.2],
      [-0.5, -0.27],
      [-0.14, -0.31],
      [0.3, -0.28],
      [0.72, -0.24],
    ].map(([a, y]) => [
      tubo(
        [0, 0.35, 0.7, 1].map((t) => sobre(s, -0.09 + (y * k + 0.09) * t, a * (1 - 0.25 * t) + 0.12 * Math.sin(t * 5 + a * 9), 1.03)),
        [0.002, 0.008, 0.006, 0.001],
        0,
        7,
        5,
      ),
      M4(),
      cO,
    ]),
    /* puntas sueltas */
    ...[
      [-0.085, -0.25, 0.15, 0.3],
      [0.08, -0.24, 0.152, -0.32],
      [-0.045, -0.31, 0.17, 0.14],
      [0.05, -0.325, 0.17, -0.12],
    ].map(([x, y, z, g]) => [new T.ConeGeometry(0.034, 0.13 * k, 5), M4(x, y * k, z, 0, PI - 0.1, g), c]),
    /* bigote */
    ...par((s) => [
      [
        tubo(
          [
            [s * 0.006, -0.052, 0.152],
            [s * 0.055, -0.066, 0.162],
            [s * 0.105, -0.11, 0.142],
            [s * 0.128, -0.17, 0.118],
          ],
          [0.022, 0.034, 0.026, 0.006],
          0,
          7,
          7,
        ),
        M4(),
        c,
      ],
    ]),
  ];
};
const CABEZAS = {
  cardo(gorro) {
    return junta([
      craneo(C.piel),
      ...mirada(C.pielO),
      /* nariz gruesa y pómulos */
      [ESF(0.034, 10, 8), M4(0, -0.02, 0.158, 0, 0, 0, 1.05, 0.95, 1.05), '#84a052'],
      [ESF(0.022, 8, 6), M4(0, 0.012, 0.144, 0, 0.3, 0, 0.8, 1.6, 0.9), C.piel],
      ...par((s) => [
        [ESF(0.02, 7, 5), M4(s * 0.028, -0.027, 0.148), '#84a052'],
        [ESF(0.038, 8, 6), M4(s * 0.09, -0.03, 0.105, 0, 0, 0, 1, 0.7, 0.8), C.piel],
        /* cejas pobladas, caídas hacia la nariz */
        [
          tubo(
            [
              [s * 0.014, 0.036, 0.156],
              [s * 0.055, 0.064, 0.156],
              [s * 0.108, 0.078, 0.118],
            ],
            [0.014, 0.019, 0.008],
            0,
            5,
            6,
          ),
          M4(),
          C.barba,
        ],
        /* orejas de duende, con su hueco */
        [
          tubo(
            [
              [s * 0.12, 0.0, 0.0],
              [s * 0.19, 0.03, -0.02],
              [s * 0.27, 0.075, -0.05],
              [s * 0.335, 0.125, -0.075],
            ],
            [0.045, 0.054, 0.032, 0.003],
            0,
            8,
            8,
          ),
          M4(0, 0, 0, 0, 0, 0, 1, 1, 0.62),
          C.piel,
        ],
        [
          tubo(
            [
              [s * 0.15, 0.012, 0.022],
              [s * 0.2, 0.034, 0.012],
              [s * 0.265, 0.072, -0.012],
            ],
            [0.018, 0.03, 0.005],
            0,
            5,
            6,
          ),
          M4(),
          '#48622b',
        ],
        /* patillas */
        [ESF(0.045, 8, 6), M4(s * 0.127, -0.012, 0.03, 0, 0, 0, 0.6, 1.7, 1), C.barba],
      ]),
      ...barba(C.barba, C.barbaO),
      ...(GORROS[gorro] || GORROS.rojo)(),
    ]);
  },
  tira() {
    return junta([
      ...mascara(C.mascara, true),
      ...casco(C.acero, 0.028, C.aceroO),
      /* cresta remachada */
      [
        cinta(
          [
            [0, 0.12, 0.178],
            [0, 0.21, 0.14],
            [0, 0.275, 0.02],
            [0, 0.262, -0.1],
            [0, 0.15, -0.2],
          ],
          0.05,
          0.022,
          1,
        ),
        M4(),
        C.oxido,
      ],
      ...remaches(
        [-1, 1].flatMap((s) => [
          [s * 0.168, 0.12, 0.04],
          [s * 0.168, 0.12, -0.06],
        ]),
        C.aceroC,
        0.014,
      ),
      /* tubo que baja al pecho */
      [
        tubo(
          [
            [0, -0.12, 0.2],
            [0.03, -0.2, 0.235],
            [0.05, -0.32, 0.2],
            [0.09, -0.44, 0.14],
          ],
          0.034,
          0.034,
          9,
          8,
        ),
        M4(),
        C.cuero,
      ],
      ...[0.22, 0.3, 0.38].map((y, i) => [
        new T.TorusGeometry(0.036, 0.009, 5, 10),
        M4(0.034 + i * 0.022, -y, 0.232 - i * 0.034, 0, PI / 2 - 0.35),
        C.cueroO,
      ]),
      ...cornamenta(
        [
          [0.15, 0.12, -0.005],
          [0.245, 0.14, -0.01],
          [0.3, 0.24, 0],
          [0.262, 0.36, 0.01],
          [0.215, 0.44, 0.02],
        ],
        [0.046, 0.046, 0.036, 0.022, 0.004],
      ),
    ]);
  },
  pala() {
    return junta([
      ...mascara(C.aceroO, false, '#2f3037'),
      ...casco(C.azulO, 0.04),
      ...par((s) => [
        [
          cinta(
            [
              [s * 0.17, 0.06, 0.05],
              [s * 0.13, -0.06, 0.08],
              [s * 0.06, -0.15, 0.09],
            ],
            0.022,
            0.012,
            1,
          ),
          M4(),
          C.cuero,
        ],
      ]),
      ...cornamenta(
        [
          [0.14, 0.15, 0.01],
          [0.215, 0.17, 0.01],
          [0.25, 0.25, 0.012],
          [0.235, 0.33, 0.02],
        ],
        [0.042, 0.038, 0.024, 0.004],
      ),
    ]);
  },
  mortero() {
    return junta([
      ...mascara('#8a6a3c', true, '#5d4526'),
      ...casco(C.crema, 0.055, '#c3b88e'),
      [
        cinta(
          [
            [-0.18, 0.105, 0.03],
            [-0.12, 0.112, 0.145],
            [0, 0.114, 0.19],
            [0.12, 0.112, 0.145],
            [0.18, 0.105, 0.03],
          ],
          0.035,
          0.014,
          1,
        ),
        M4(),
        C.cuero,
      ],
      ...par((s) => [
        [
          cinta(
            [
              [s * 0.172, 0.06, 0.04],
              [s * 0.14, -0.05, 0.07],
              [s * 0.07, -0.15, 0.08],
            ],
            0.024,
            0.012,
            1,
          ),
          M4(),
          C.cuero,
        ],
      ]),
    ]);
  },
  bruto() {
    return junta([
      ...mascara(C.oxido, true),
      ...casco(C.oxido, 0.018, C.acero),
      /* visera con ceño y nasal */
      ...par((s) => [
        [CAJA(0.15, 0.05, 0.05, 0.012), M4(s * 0.066, 0.098, 0.168, s * 0.28, 0, s * 0.26), C.acero],
        ...remaches([[s * 0.11, 0.115, 0.182]], C.aceroC, 0.013),
        /* carrilleras */
        [CAJA(0.03, 0.17, 0.12, 0.012), M4(s * 0.15, -0.02, 0.055, -s * 0.15), C.oxidoO],
      ]),
      [CAJA(0.032, 0.12, 0.03, 0.008), M4(0, 0.04, 0.178, 0, -0.12), C.acero],
      [
        cinta(
          [
            [0, 0.12, 0.182],
            [0, 0.22, 0.14],
            [0, 0.28, 0.02],
            [0, 0.262, -0.1],
            [0, 0.12, -0.205],
          ],
          0.062,
          0.03,
          1,
        ),
        M4(),
        C.acero,
      ],
      ...cornamenta(
        [
          [0.15, 0.13, -0.01],
          [0.27, 0.14, -0.015],
          [0.36, 0.23, 0],
          [0.35, 0.36, 0.015],
          [0.29, 0.47, 0.03],
          [0.3, 0.57, 0.045],
        ],
        [0.066, 0.066, 0.056, 0.042, 0.026, 0.004],
      ),
    ]);
  },
};

/* ── armas: apuntan a +z, la mano derecha en el origen ── */
const ARMAS = {
  /** El de las chapuzas de Cardo. */
  martillo() {
    return junta([
      [CIL(0.024, 0.03, 0.52, 8), M4(0, 0, 0.12, 0, PI / 2), C.madera],
      [CAJA(0.09, 0.26, 0.1, 0.02), M4(0, -0.02, 0.38), C.acero],
      [CIL(0.062, 0.062, 0.06, 10), M4(0, -0.17, 0.38), C.aceroC],
      [CAJA(0.07, 0.1, 0.05, 0.015), M4(0, 0.14, 0.38, 0, 0.3), C.aceroO],
      [CIL(0.036, 0.036, 0.12, 8), M4(0, 0, -0.08, 0, PI / 2), C.fajin],
    ]);
  },
  lanza() {
    return junta([
      [CAJA(0.075, 0.12, 0.36, 0.02), M4(0, 0, 0), C.acero],
      [CAJA(0.05, 0.035, 0.22, 0.01), M4(0, 0.07, 0.02), C.aceroO],
      [CIL(0.03, 0.034, 0.36, 10), M4(0, 0.015, 0.34, 0, PI / 2), C.aceroO],
      ...[0.26, 0.34, 0.42].map((z) => [new T.TorusGeometry(0.038, 0.01, 5, 10), M4(0, 0.015, z), C.acero]),
      [CIL(0.058, 0.044, 0.16, 12), M4(0, 0.015, 0.52, 0, PI / 2), C.ascua],
      [new T.TorusGeometry(0.056, 0.014, 6, 12), M4(0, 0.015, 0.595), C.oxido],
      /* depósito */
      [CIL(0.062, 0.062, 0.17, 12), M4(0, -0.14, 0.12), C.oxido],
      [CIL(0.066, 0.066, 0.03, 12), M4(0, -0.1, 0.12), C.ascua],
      [ESF(0.062, 10, 6), M4(0, -0.225, 0.12, 0, 0, 0, 1, 0.6, 1), C.aceroO],
      /* culata y empuñadura */
      [
        cinta(
          [
            [0, 0, -0.16],
            [0, -0.03, -0.3],
            [0, -0.075, -0.5],
          ],
          0.075,
          0.12,
          1,
        ),
        M4(),
        C.madera,
      ],
      [CAJA(0.05, 0.13, 0.06, 0.015), M4(0, -0.1, -0.08, 0, 0.35), C.madera],
    ]);
  },
  pala() {
    const s = new T.Shape();
    s.moveTo(-0.15, 0);
    s.lineTo(0.15, 0);
    s.quadraticCurveTo(0.185, 0.02, 0.18, 0.2);
    s.quadraticCurveTo(0.15, 0.38, 0, 0.47);
    s.quadraticCurveTo(-0.15, 0.38, -0.18, 0.2);
    s.quadraticCurveTo(-0.185, 0.02, -0.15, 0);
    return junta([
      [CIL(0.026, 0.026, 1.15, 8), M4(0, 0, 0.12, 0, PI / 2), C.madera],
      [
        new T.ExtrudeGeometry(s, {
          depth: 0.02,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.01,
          bevelSegments: 1,
          curveSegments: 5,
        }),
        M4(0, 0.012, 0.66, 0, PI / 2),
        C.acero,
      ],
      [CIL(0.04, 0.032, 0.2, 9), M4(0, 0.01, 0.68, 0, PI / 2), C.aceroO],
      [CAJA(0.03, 0.03, 0.3, 0.01), M4(0, 0.022, 0.86), C.aceroC],
      /* asa en D */
      ...par((k) => [[CIL(0.014, 0.014, 0.14, 6), M4(k * 0.04, 0, -0.5, k * 0.5, PI / 2), C.aceroO]]),
      [CIL(0.022, 0.022, 0.16, 8), M4(0, 0, -0.565, 0, 0, PI / 2), C.madera],
      [CIL(0.032, 0.032, 0.08, 8), M4(0, 0, -0.42, 0, PI / 2), C.aceroO],
    ]);
  },
  tubo() {
    return junta([
      [
        masa(
          [
            [-0.33, 0.02, 0.02],
            [-0.32, 0.07, 0.07],
            [-0.26, 0.108, 0.108],
            [-0.05, 0.115, 0.115],
            [0.42, 0.112, 0.112],
            [0.46, 0.15, 0.15],
            [0.57, 0.155, 0.155],
            [0.585, 0.14, 0.14],
            [0.58, 0.1, 0.1],
          ],
          { n: 14, sub: 1, col: (a, y) => (y > 0.44 ? C.acero : C.aceroO) },
        ).rotateX(PI / 2),
      ],
      ...[-0.12, 0.16, 0.36].map((z) => [CIL(0.126, 0.126, 0.05, 14), M4(0, 0, z, 0, PI / 2), C.oxido]),
      [ESF(0.045, 8, 6), M4(0, 0, -0.35), C.acero],
      [
        tubo(
          [
            [0.02, 0.1, -0.1],
            [0.03, 0.19, -0.05],
            [0.03, 0.19, 0.1],
            [0.02, 0.1, 0.16],
          ],
          0.018,
          0.018,
          7,
          6,
        ),
        M4(),
        C.cuero,
      ],
    ]);
  },
  maza() {
    const p = [];
    for (const y of [-1, 1])
      for (const x of [-0.09, 0.09])
        for (const z of [-0.08, 0.08]) p.push([new T.ConeGeometry(0.036, 0.11, 5), M4(x, y * 0.31, 0.88 + z, 0, y > 0 ? 0 : PI), C.crema]);
    for (const x of [-1, 1])
      for (const y of [-0.13, 0.13]) p.push([new T.ConeGeometry(0.036, 0.11, 5), M4(x * 0.22, y, 0.88, 0, 0, (-x * PI) / 2), C.crema]);
    return junta([
      [CIL(0.032, 0.036, 1.4, 9), M4(0, 0, 0.2, 0, PI / 2), C.madera],
      ...[-0.1, 0.0, 0.1].map((z) => [CIL(0.042, 0.042, 0.06, 9), M4(0, 0, z, 0, PI / 2), C.cueroO]),
      [CIL(0.05, 0.04, 0.09, 9), M4(0, 0, -0.5, 0, PI / 2), C.acero],
      [CAJA(0.33, 0.5, 0.3, 0.045), M4(0, 0, 0.88), C.acero],
      ...[-0.18, 0.18].map((y) => [CAJA(0.37, 0.085, 0.34, 0.02), M4(0, y, 0.88), C.oxido]),
      ...remaches(
        [-0.11, 0.11].flatMap((x) => [-0.18, 0.18].map((y) => [x, y, 1.052])),
        C.aceroC,
        0.02,
      ),
      [CIL(0.055, 0.055, 0.12, 10), M4(0, 0, 0.7, 0, PI / 2), C.aceroO],
      [new T.ConeGeometry(0.05, 0.12, 5), M4(0, 0, 1.08, 0, PI / 2), C.crema],
      ...p,
    ]);
  },
};

/**
 * Proporciones y colores de brazos y piernas. Medidas respecto al cuerpo base:
 * hom, cad: anchura de hombros y cadera · alto: largo de piernas · bra: largo de brazos · enc: espalda encorvada, en metros
 * pie: cuánto separa las piernas al estar parado, en metros
 * g: grosor de [brazo, antebrazo, muslo, espinilla, mano, bota] · col: sus colores, en el mismo orden · cab: tamaño de la cabeza
 */
const BASE = { hom: 1, cad: 1, alto: 1, bra: 1, enc: 0, cab: 1, pie: 0.05, g: [1, 1, 1, 1, 1, 1] };
const forma = (o) => ({ ...BASE, ...o, col: o.col.map((c) => new T.Color(c)) });
const FORMAS = {
  cardo: forma({
    hom: 1.75,
    cad: 1.2,
    bra: 1.12,
    enc: 0.03,
    cab: 1.1,
    pie: 0.09,
    g: [1.22, 1.22, 1.1, 1.06, 1.25, 1.16],
    col: Array(6).fill('#fff'),
  }),
  tira: forma({ hom: 1.16, g: [1.02, 1, 0.94, 1, 1.02, 1.02], col: [C.azul, C.azul, C.pana, C.aceroO, C.guante, C.guante] }),
  pala: forma({
    hom: 1.04,
    bra: 1.08,
    enc: 0.17,
    g: [0.86, 0.84, 0.86, 0.86, 1, 0.98],
    col: [C.azulO, C.azulO, C.pana, C.venda, C.venda, C.bota],
  }),
  mortero: forma({
    hom: 1.5,
    cad: 1.6,
    alto: 0.78,
    bra: 0.98,
    g: [1.22, 1.14, 1.2, 1.2, 1.12, 1.14],
    col: [C.ocre, C.ocre, C.pana, C.cuero, C.guante, C.bota],
  }),
  bruto: forma({
    hom: 1.55,
    cad: 1.25,
    bra: 1.12,
    enc: 0.03,
    cab: 0.96,
    pie: 0.08,
    g: [1.2, 1.16, 1.12, 1.16, 1.2, 1.16],
    col: [C.granate, C.acero, C.pana, C.oxido, C.guante, C.acero],
  }),
};
FORMAS.vigia = FORMAS.tira;
/** Qué torso y cabeza lleva cada uno. */
const TRAJE = { cardo: 'cardo', tira: 'tira', vigia: 'tira', pala: 'pala', mortero: 'mortero', bruto: 'bruto' };

export {
  ARMAS,
  C,
  CABEZAS,
  FORMAS,
  GORROS,
  INCL,
  TORSOS,
  TRAJE,
  barba,
  casco,
  cornamenta,
  craneo,
  falda,
  forma,
  hombrera,
  junta,
  mascara,
  mirada,
  nuca,
  pelo,
  pinta,
};
