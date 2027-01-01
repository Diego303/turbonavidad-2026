/** Trajes de los jefes de Riesgo de Nieve que andan sobre las 15 articulaciones, y de la corte del Rey Ratón. Se registran solos. */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU } from '../nucleo/util.js';
import { cinta, cinturon, jirones, junta, masa, par, pelo, rosco, sobre, tubo } from './modelo.js';
import { ARMAS, C, CABEZAS, FORMAS, TORSOS, TRAJE, craneo, falda, forma, nuca } from './trajes.js';
import { JUEGO } from './miembros.js';

const PI = Math.PI;
const Q = {
  negro: '#26222f',
  negroC: '#453d55',
  negroO: '#17141e',
  lazo: '#c4212c',
  rosa: '#d98a92',
  chal: '#5b2a5e',
  chalO: '#3f1c43',
  saya: '#7a5a34',
  sayaO: '#54391f',
  remiendo: ['#b5442f', '#3e6d8a', '#c79a3a'],
  delantal: '#cfc4a6',
  piel: '#d8a283',
  pielO: '#b97a60',
  cana: '#d9d6cf',
  panuelo: '#a8262e',
  gris: '#8b8590',
  grisO: '#625c69',
  grisC: '#b9b2bd',
  capa: '#9c1f2e',
  capaO: '#6e1420',
  gala: '#2c3f7c',
  galaO: '#1d2b58',
  armino: '#efe9dc',
  paja: '#d9ae52',
  pajaO: '#a87f2f',
};
/** Cabeza de ratón: hocico largo, orejas redondas y dientes. `k`: tamaño de las orejas. */
const raton = (a, b, k = 1) => [
  [
    masa(
      [
        [-0.17, 0.05, 0.05],
        [-0.1, 0.125, 0.12],
        [0.02, 0.15, 0.142],
        [0.12, 0.1, 0.1],
        [0.24, 0.056, 0.055, 0, 0.012],
        [0.31, 0.026, 0.026, 0, 0.014],
      ],
      { n: 14, col: (g, y) => (Math.cos(g) < -0.35 || y > 0.2 ? b : a) },
    ).rotateX(PI / 2),
    M4(0, 0.01, 0, 0, 0.1),
  ],
  [ESF(0.034, 9, 7), M4(0, -0.012, 0.325), Q.rosa],
  [CAJA(0.05, 0.06, 0.016, 0.004), M4(0, -0.095, 0.245, 0, 0.1), '#fffdf4'],
  ...par((s) => [
    [CIL(0.125 * k, 0.125 * k, 0.03, 16), M4(s * 0.15, 0.17, -0.04, s * 0.35, PI / 2 - 0.1, 0), a],
    [CIL(0.088 * k, 0.088 * k, 0.034, 14), M4(s * 0.15, 0.168, -0.034, s * 0.35, PI / 2 - 0.1, 0), Q.rosa],
    ...[-0.25, 0, 0.25].map((g) => [CIL(0.004, 0.006, 0.24, 4), M4(s * 0.14, -0.02 + g * 0.1, 0.22, 0, 0, s * (PI / 2 + g)), '#fffdf4']),
  ]),
];
const cola = (col, k = 1) => [
  tubo(
    [
      [0, -0.35, -0.16],
      [0.03, -0.62 * k, -0.34 * k],
      [-0.06, -0.72 * k, -0.62 * k],
      [0.08, -0.6 * k, -0.86 * k],
    ],
    [0.035, 0.03, 0.022, 0.008],
    0,
    10,
    6,
  ),
  M4(),
  col,
];

Object.assign(TORSOS, {
  /* el lomo va de la grupa (0) al pecho (1): son las medidas del perro, más largas y flacas */
  gato() {
    return junta([
      [
        masa(
          [
            [-0.36, 0.03, 0.03, 0, -0.02],
            [-0.26, 0.13, 0.14, 0, -0.01],
            [0, 0.17, 0.19, 0, 0],
            [0.35, 0.135, 0.15, 0, -0.035],
            [0.68, 0.15, 0.175, 0, -0.01],
            [0.98, 0.17, 0.2, 0, 0.02],
            [1.2, 0.13, 0.15, 0, -0.01],
            [1.34, 0.1, 0.11, 0, -0.04],
          ],
          { n: 16, f: (a) => 1 + 0.03 * Math.cos(a * 8), col: (a, y) => (Math.cos(a) > 0.7 ? Q.negroC : y > 1.1 ? Q.negroC : Q.negro) },
        ),
      ],
      /* lomo erizado */
      ...Array.from({ length: 9 }, (_, i) => [
        new T.ConeGeometry(0.05, 0.24 - Math.abs(i - 4) * 0.02, 5),
        M4(0, -0.08 + i * 0.15, -0.2, 0, -1.9, 0, 1, 1, 1.4),
        i % 2 ? Q.negroO : Q.negroC,
      ]),
      ...pelo(12, 0.15, 1.16, 0.26, Q.negroC, Q.negro, { z: 1.05, gor: 0.06, cae: 2.75 }),
      /* cola larga, en alto y con la punta enroscada */
      [
        tubo(
          [
            [0, -0.26, -0.08],
            [0, -0.5, -0.34],
            [0.05, -0.56, -0.74],
            [0.12, -0.42, -1.06],
            [0.05, -0.2, -1.12],
          ],
          [0.06, 0.07, 0.075, 0.08, 0.03],
          0,
          14,
          8,
        ),
        M4(),
        Q.negro,
      ],
      [rosco(0.155, 0.026, 18, 18), M4(0, 1.24, -0.01, 0, PI / 2), Q.lazo],
      [ESF(0.055, 10, 8), M4(0, 1.25, 0.18, 0, 0, 0, 1, 1.8, 1), C.oro],
    ]);
  },
  befana() {
    const s = [
      [-1.15, 0.36, 0.33, 0, 0.05],
      [-0.7, 0.33, 0.3, 0, 0.02],
      [-0.2, 0.25, 0.21],
      [0.1, 0.205, 0.17],
      [0.45, 0.235, 0.185, 0, 0.01],
      [0.75, 0.25, 0.19, 0, -0.02],
      [0.98, 0.2, 0.15, 0, -0.03],
      [1.08, 0.12, 0.11, 0, -0.02],
    ];
    return junta([
      [masa(s, { n: 20, f: falda(7, 0.08), col: (a, y) => (y > 0.12 ? Q.chalO : Math.sin(a * 7) > 0.6 ? Q.sayaO : Q.saya) })],
      ...jirones(13, 0.35, -1.1, 0.2, Q.sayaO, 0, TAU, 0.92),
      /* remiendos cosidos */
      ...[
        [-0.8, 0.9, 0],
        [-0.45, -0.7, 1],
        [-0.95, -1.9, 2],
        [-0.5, 2.3, 0],
      ].map(([y, a, i]) => [CAJA(0.17, 0.3, 0.03, 0.006), M4(...sobre(s, y, a, 1.03), a, 0, 0.2), Q.remiendo[i]]),
      /* delantal y chal con flecos */
      [CAJA(0.3, 0.95, 0.03, 0.01), M4(0, -0.42, 0.285, 0, -0.1), Q.delantal],
      [
        masa(
          [
            [0.42, 0.29, 0.225],
            [0.7, 0.29, 0.22, 0, -0.01],
            [0.95, 0.22, 0.17, 0, -0.02],
            [1.12, 0.13, 0.125, 0, -0.01],
          ],
          { n: 16, f: falda(5, 0.05, 0.9), col: Q.chal, gr: 0.05 },
        ),
      ],
      ...jirones(18, 0.285, 0.46, 0.15, '#7d3f80', 0, TAU, 0.77),
      ...cinturon(0.215, 0.18, 0.12, C.cuero, C.oro),
      nuca(Q.piel, 0.075),
    ]);
  },
  raton() {
    const s = [
      [-0.55, 0.05, 0.05],
      [-0.5, 0.28, 0.24],
      [-0.2, 0.33, 0.3, 0, 0.04],
      [0.15, 0.32, 0.3, 0, 0.05],
      [0.5, 0.29, 0.24, 0, 0.02],
      [0.82, 0.27, 0.19],
      [1.0, 0.2, 0.15],
      [1.09, 0.12, 0.12],
    ];
    return junta([
      [masa(s, { n: 18, col: (a, y) => (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0 ? Q.armino : y < -0.3 ? Q.galaO : Q.gala) })],
      nuca(Q.gris, 0.09),
      ...[0.05, 0.3, 0.55, 0.78].map((y) => [ESF(0.035, 8, 6), M4(...sobre(s, y, 0, 1.03), 0, 0, 0, 1, 1.7, 1), C.oro]),
      /* capa de rey, abierta por delante y con armiño */
      [
        masa(
          [
            [-1.45, 0.5, 0.46, 0, -0.16],
            [-0.7, 0.44, 0.4, 0, -0.1],
            [0.2, 0.37, 0.33, 0, -0.03],
            [0.8, 0.31, 0.24, 0, -0.02],
            [1.05, 0.2, 0.17, 0, -0.01],
          ],
          {
            n: 20,
            f: falda(6, 0.07, 0.4),
            abre: (y) => 0.75 - y * 0.18,
            gr: 0.05,
            col: (a, y) => (y < -1.25 ? Q.armino : y > 0.95 ? Q.armino : Q.capa),
          },
        ),
      ],
      [rosco(0.23, 0.07, 20, 11), M4(0, 1.0, 0, 0, PI / 2, 0, 1, 0.85, 1.6), Q.armino],
      ...[0.4, 1.1, 1.9, 2.7, 3.6, 4.4, 5.2, 5.9].map((a) => [ESF(0.022, 6, 4), M4(Math.sin(a) * 0.29, 1.0, Math.cos(a) * 0.25), Q.negroO]),
      cola(Q.rosa, 1.25),
      ...cinturon(0.34, 0.33, -0.1, C.cuero, C.oro, 0.09, 0.03),
    ]);
  },
  paje() {
    const s = [
      [-0.5, 0.05, 0.05],
      [-0.44, 0.22, 0.2],
      [0, 0.24, 0.21, 0, 0.02],
      [0.5, 0.22, 0.18],
      [0.85, 0.2, 0.15],
      [1.03, 0.11, 0.11],
    ];
    return junta([
      [masa(s, { n: 14, col: (a, y) => (y > 0.05 ? Q.armino : Q.grisC) })],
      nuca(Q.grisC, 0.08),
      ...par((q) => [
        [
          cinta(
            [-0.02, 0.3, 0.6, 0.9].map((y) => sobre(s, y, q * 0.35, 1.06)),
            0.05,
            0.02,
          ),
          M4(),
          Q.lazo,
        ],
      ]),
      cola(Q.rosa),
    ]);
  },
});
Object.assign(CABEZAS, {
  gato() {
    return junta([
      [
        masa(
          [
            [-0.13, 0.06, 0.05],
            [-0.06, 0.14, 0.12],
            [0.05, 0.158, 0.135],
            [0.12, 0.1, 0.09],
            [0.15, 0.03, 0.03],
          ],
          { n: 14, col: Q.negro },
        ).rotateX(PI / 2),
      ],
      /* el cuello va con la cabeza y se mete en el collar: al saltar estira el pescuezo y se le veía el hueco */
      [
        tubo(
          [
            [0, 0, -0.04],
            [0, -0.03, -0.18],
            [0, -0.08, -0.34],
            [0, -0.12, -0.46],
          ],
          [0.1, 0.085, 0.09, 0.1],
          0,
          10,
          9,
        ),
        M4(),
        Q.negro,
      ],
      /* hocico corto, bigotes y colmillos */
      ...par((s) => [
        [ESF(0.052, 9, 7), M4(s * 0.036, -0.05, 0.142), Q.negroC],
        [new T.ConeGeometry(0.075, 0.2, 5), M4(s * 0.1, 0.17, 0, 0, 0, -s * 0.22, 1, 1, 0.55), Q.negro],
        [new T.ConeGeometry(0.045, 0.13, 5), M4(s * 0.1, 0.155, 0.02, 0, 0, -s * 0.22, 1, 1, 0.45), Q.rosa],
        [new T.ConeGeometry(0.013, 0.07, 5), M4(s * 0.032, -0.1, 0.165, 0, PI), '#ffffff'],
        ...[-0.3, 0, 0.3].map((g) => [CIL(0.004, 0.006, 0.26, 4), M4(s * 0.17, -0.04 + g * 0.09, 0.13, 0, 0, s * (PI / 2 + g)), '#fffdf4']),
        [ESF(0.05, 8, 6), M4(s * 0.066, 0.068, 0.11, 0, 0, s * -0.4, 1.3, 0.4, 1), Q.negroO],
        ...[0, 1, 2].map((i) => [
          new T.ConeGeometry(0.03, 0.14, 4),
          M4(s * 0.145, -0.04 - i * 0.03, 0.0 - i * 0.012, 0, -0.9, -s * (1.5 + i * 0.35), 1, 1, 0.7),
          i % 2 ? Q.negroC : Q.negro,
        ]),
      ]),
      [ESF(0.02, 7, 5), M4(0, -0.024, 0.19), Q.rosa],
    ]);
  },
  befana() {
    return junta([
      craneo(Q.piel),
      /* nariz de gancho con su verruga, barbilla y pómulos */
      [
        tubo(
          [
            [0, 0.045, 0.13],
            [0, 0.02, 0.21],
            [0, -0.04, 0.25],
            [0, -0.085, 0.235],
          ],
          [0.026, 0.036, 0.03, 0.01],
          0,
          8,
          8,
        ),
        M4(),
        Q.piel,
      ],
      [ESF(0.015, 6, 5), M4(0.026, 0.0, 0.235), Q.pielO],
      [ESF(0.045, 8, 6), M4(0, -0.15, 0.11, 0, 0, 0, 0.9, 0.8, 1.2), Q.piel],
      [CAJA(0.09, 0.014, 0.02, 0.003), M4(0, -0.105, 0.13), '#5a2622'],
      ...par((s) => [
        [ESF(0.034, 8, 6), M4(s * 0.082, -0.03, 0.115, 0, 0, 0, 1, 0.8, 0.8), Q.pielO],
        [new T.TorusGeometry(0.046, 0.009, 6, 14), M4(s * 0.066, 0.02, 0.158), C.oro],
        /* mechones que se escapan */
        ...[0, 1, 2].map((i) => [
          tubo(
            [
              [s * 0.12, 0.06 - i * 0.03, 0.09],
              [s * (0.17 + i * 0.01), -0.05 - i * 0.04, 0.08 - i * 0.03],
              [s * (0.15 + i * 0.02), -0.2 - i * 0.03, 0.05 - i * 0.03],
            ],
            [0.024, 0.02, 0.005],
            0,
            6,
            5,
          ),
          M4(),
          Q.cana,
        ]),
      ]),
      /* pañuelo a lunares atado bajo la barbilla, y encima el sombrero vencido */
      [
        masa(
          [
            [-0.06, 0.15, 0.12, 0, -0.045],
            [0.06, 0.168, 0.165, 0, -0.03],
            [0.15, 0.14, 0.145, 0, -0.03],
            [0.21, 0.05, 0.055, 0, -0.03],
          ],
          { n: 16, col: (a, y) => (Math.sin(a * 8) * Math.sin(y * 40) > 0.55 ? '#fff3d8' : Q.panuelo) },
        ),
      ],
      ...par((s) => [[ESF(0.05, 7, 5), M4(s * 0.05, -0.19, 0.07, 0, 0, s * 0.7, 1.4, 0.6, 0.6), Q.panuelo]]),
      [CIL(0.3, 0.32, 0.024, 20), M4(0, 0.17, -0.03, 0, -0.12), Q.negro],
      [
        tubo(
          [
            [0, 0.17, -0.03],
            [0.0, 0.34, -0.05],
            [0.04, 0.5, -0.1],
            [0.15, 0.56, -0.16],
          ],
          [0.165, 0.11, 0.06, 0.012],
          0,
          10,
          12,
        ),
        M4(),
        Q.negro,
      ],
      [CIL(0.166, 0.17, 0.05, 18), M4(0, 0.2, -0.032, 0, -0.1), Q.lazo],
    ]);
  },
  raton() {
    return junta([
      ...raton(Q.gris, Q.grisO, 1.1),
      /* corona con siete puntas: una por cada cabeza del cuento */
      [CIL(0.135, 0.125, 0.075, 16), M4(0, 0.2, -0.02), C.oro],
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU;
        return [new T.ConeGeometry(0.036, 0.13, 5), M4(Math.sin(a) * 0.125, 0.295, -0.02 + Math.cos(a) * 0.125), C.oro];
      }).flatMap((q, i) => [
        q,
        [ESF(0.02, 6, 5), M4(Math.sin((i / 7) * TAU) * 0.128, 0.365, -0.02 + Math.cos((i / 7) * TAU) * 0.128), Q.lazo],
      ]),
      /* parche: la vida de rey no es fácil */
      ...pelo(9, 0.12, -0.05, 0.16, Q.grisC, Q.gris, { z: 0.9, gor: 0.05, cae: 2.7 }),
    ]);
  },
  paje() {
    return junta([
      ...raton('#d3ccd6', Q.grisC, 1.25),
      /* casco de media nuez */
      [
        masa(
          [
            [0.08, 0.15, 0.15, 0, -0.02],
            [0.16, 0.135, 0.14, 0, -0.02],
            [0.24, 0.06, 0.07, 0, -0.02],
          ],
          { n: 12, f: (a) => 1 + 0.05 * Math.cos(a * 6), col: (a) => (Math.cos(a * 6) > 0 ? '#a8713c' : '#7f5228') },
        ),
      ],
    ]);
  },
});
/* la escoba se agarra por el palo: la mano es el origen, el palo va hacia delante y las ramas, detrás */
ARMAS.escoba = () =>
  junta([
    [CIL(0.026, 0.03, 2.1, 7), M4(0, -0.03, -0.25, 0, PI / 2), C.madera],
    [CIL(0.07, 0.06, 0.12, 9), M4(0, -0.03, -1.22, 0, PI / 2), Q.lazo],
    ...Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * TAU,
        r = i % 2 ? 0.09 : 0.045;
      return [
        CIL(0.034, 0.012, 0.72, 5),
        M4(Math.sin(a) * r * 1.6, -0.03 + Math.cos(a) * r * 1.6, -1.6, 0, PI / 2 - Math.cos(a) * 0.14, 0, 1, 1, 1),
        i % 3 ? Q.paja : Q.pajaO,
      ];
    }),
  ]);
/* sable de gala, para un rey, y tenedor, para su corte */
ARMAS.sable = () =>
  junta([
    [CIL(0.022, 0.024, 0.2, 7), M4(0, 0, 0.0, 0, PI / 2), C.cuero],
    [CAJA(0.17, 0.035, 0.05, 0.01), M4(0, 0, 0.11), C.oro],
    [CAJA(0.022, 0.075, 0.5, 0.006), M4(0, 0.0, 0.38), '#dfe6f0'],
    [CAJA(0.02, 0.07, 0.4, 0.006), M4(0, 0.045, 0.8, 0, -0.22), '#dfe6f0'],
  ]);
ARMAS.tenedor = () =>
  junta([
    [CIL(0.018, 0.022, 0.95, 6), M4(0, 0, 0.2, 0, PI / 2), '#c9ced8'],
    [CAJA(0.2, 0.03, 0.05, 0.008), M4(0, 0, 0.68), '#c9ced8'],
    ...[-0.08, 0, 0.08].map((x) => [CIL(0.004, 0.014, 0.28, 5), M4(x, 0, 0.83, 0, PI / 2), '#e8ecf4']),
  ]);
JUEGO.gato = 'perro';
Object.assign(FORMAS, {
  gato: forma({ cab: 1.3, g: [0.95, 0.9, 1, 0.95, 1.1, 1.1], col: Array(6).fill('#4a4358') }),
  befana: forma({
    hom: 0.95,
    bra: 1.02,
    enc: 0.16,
    cab: 1.12,
    g: [0.9, 0.8, 0.95, 0.9, 1, 1.1],
    col: [Q.chal, Q.chal, Q.sayaO, '#cfc4a6', Q.piel, C.cueroO],
  }),
  raton: forma({
    hom: 1.2,
    cad: 1.1,
    enc: 0.08,
    cab: 1.35,
    g: [1.1, 1.05, 1.05, 1, 1.1, 1.1],
    col: [Q.gala, Q.gala, Q.armino, Q.negro, Q.rosa, Q.negro],
  }),
  paje: forma({
    hom: 0.95,
    enc: 0.06,
    cab: 1.45,
    g: [0.95, 0.9, 1, 0.9, 1, 1.05],
    col: [Q.armino, Q.grisC, Q.gala, Q.grisC, Q.rosa, Q.rosa],
  }),
});
for (const k of ['gato', 'befana', 'raton', 'paje']) TRAJE[k] = k;
