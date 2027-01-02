/** Trajes de quien solo sale en Riesgo de Nieve. Mismas medidas que `trajes.js`; se registran solos al importarlo. */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU } from '../nucleo/util.js';
import { cinta, cinturon, jirones, junta, masa, par, remaches, rosco, sobre, tubo } from './modelo.js';
import { ARMAS, C, CABEZAS, FORMAS, TORSOS, TRAJE, falda, forma, mascara, nuca } from './trajes.js';
import { JUEGO, JUEGOS } from './miembros.js';

const PI = Math.PI,
  CABEZON = 1.75;
const Q = {
  tubo: '#cf2430',
  tuboO: '#8f1620',
  papel: '#f0e2b8',
  mecha: '#d9b46a',
  gala: '#7c2433',
  galaO: '#571724',
  blanco: '#e8e0cc',
  chaco: '#25242e',
  parche: '#efe6cf',
  nieve: '#e4ecfa',
  nieveO: '#c6d4ea',
  palo: '#3a2618',
  carbon: '#101014',
  bufanda: '#b3121f',
  sombrero: '#1a1a20',
};
/** Cartucho de pie, con su papel y su mecha. `k`: el largo de tronco obliga a estirarlo. */
const cartucho = (x, y, z, r, h, g = 0) => [
  [CIL(r, r, h, 9), M4(x, y, z, 0, 0, g), Q.tubo],
  [CIL(r * 1.06, r * 1.06, h * 0.22, 9), M4(x, y + h * 0.18, z, 0, 0, g), Q.papel],
  [CIL(0.009, 0.009, h * 0.5, 4), M4(x + g * -h * 0.6, y + h * 0.7, z, 0, 0.25, g), Q.mecha],
];
Object.assign(TORSOS, {
  petardero() {
    const s = [
      [-0.5, 0.06, 0.05],
      [-0.56, 0.27, 0.23, 0, 0.02],
      [-0.25, 0.232, 0.19, 0, 0.01],
      [0.05, 0.205, 0.16],
      [0.35, 0.222, 0.168],
      [0.65, 0.258, 0.182],
      [0.88, 0.262, 0.178],
      [1.0, 0.205, 0.15],
      [1.09, 0.12, 0.11],
    ];
    return junta([
      [masa(s, { n: 16, f: falda(6, 0.12), col: (a, y) => (y < -0.44 ? C.oxidoO : C.oxido) })],
      nuca('#4a3a30', 0.09),
      ...jirones(10, 0.24, -0.5, 0.4, C.oxidoO, 0, TAU, 0.8),
      [rosco(0.15, 0.05, 16, 8), M4(0, 1.05, 0, 0, PI / 2, 0, 1, 0.92, 2), '#caa46a'],
      /* canana de cartuchos a la cintura y otra cruzada al pecho */
      ...cinturon(0.214, 0.168, 0.06, C.cuero, C.oro, 0.08),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = -2.2 + (i / 8) * 4.4;
        return cartucho(...sobre(s, 0.02, a, 1.18), 0.034, 0.34);
      }).flat(),
      [
        cinta(
          [
            [0.02, 1.15],
            [0.24, 0.8],
            [0.46, 0.35],
            [0.66, -0.1],
            [0.84, -0.5],
            [0.99, -0.95],
          ].map(([y, a]) => sobre(s, y, a, 1.06)),
          0.07,
          0.024,
        ),
        M4(),
        C.cuero,
      ],
      ...[
        [0.24, 0.8],
        [0.4, 0.48],
        [0.56, 0.12],
        [0.72, -0.24],
      ].flatMap(([y, a]) => cartucho(...sobre(s, y, a, 1.16), 0.026, 0.24, 0.5)),
      /* la traca gorda a la espalda */
      ...[-0.13, 0, 0.13].flatMap((x, i) => cartucho(x, 0.55 + (i % 2) * 0.12, -0.25, 0.066, 0.98)),
      ...[0.28, 0.82].map((y) => [
        cinta(
          [
            [-0.21, y, -0.2],
            [-0.14, y, -0.33],
            [0.14, y, -0.33],
            [0.21, y, -0.2],
          ],
          0.05,
          0.02,
          1,
        ),
        M4(),
        C.cuero,
      ]),
    ]);
  },
  tambor() {
    const s = [
        [-0.6, 0.06, 0.05],
        [-0.66, 0.3, 0.26, 0, -0.01],
        [-0.3, 0.262, 0.215, 0, 0.0],
        [0.05, 0.222, 0.17],
        [0.35, 0.24, 0.178],
        [0.65, 0.285, 0.196],
        [0.88, 0.292, 0.19],
        [1.0, 0.23, 0.16],
        [1.09, 0.125, 0.12],
      ],
      /* el tambor cuelga delante: el aro de arriba es donde caen los palillos */
      T0 = [0, -0.02, 0.45],
      k = 2.05;
    return junta([
      [masa(s, { n: 18, f: falda(4, 0.07), col: (a, y) => (y < -0.5 ? Q.galaO : Q.gala) })],
      nuca(C.mascara, 0.09),
      [
        masa(
          [
            [1.0, 0.16, 0.14],
            [1.12, 0.15, 0.138],
            [1.3, 0.142, 0.132, 0, 0.005],
          ],
          { n: 14, col: C.oro },
        ),
      ],
      /* alamares dorados, como los de un cascanueces */
      ...[0.42, 0.58, 0.74, 0.9].flatMap((y) => [
        [
          cinta(
            [-0.62, -0.3, 0, 0.3, 0.62].map((a) => sobre(s, y - Math.abs(a) * 0.06, a, 1.05)),
            0.028,
            0.022,
          ),
          M4(),
          C.oro,
        ],
        ...par((q) => [[ESF(0.024, 7, 5), M4(...sobre(s, y - 0.04, q * 0.62, 1.07), 0, 0, 0, 1, 1.8, 1), C.oro]]),
      ]),
      /* charreteras con flecos */
      ...par((q) => [
        [ESF(0.11, 11, 7), M4(q * 0.265, 0.97, 0, 0, 0, -q * 0.25, 1.15, 0.75, 1.05), C.oro],
        ...Array.from({ length: 7 }, (_, i) => {
          const a = (i / 6 - 0.5) * 2.6;
          return [CIL(0.013, 0.008, 0.2, 4), M4(q * (0.3 + Math.cos(a) * 0.08), 0.82, Math.sin(a) * 0.11, 0, 0, -q * 0.2), '#c08a1c'];
        }),
        /* tirantes blancos que aguantan el tambor */
        [
          cinta(
            [0.1, 0.35, 0.6, 0.85, 1.02].map((y) => sobre(s, y, q * (0.42 + y * 0.35), 1.07)),
            0.055,
            0.02,
          ),
          M4(),
          Q.blanco,
        ],
      ]),
      /* el tambor */
      [CIL(0.3, 0.3, 0.36, 18), M4(...T0, 0, 0.12, 0, 1, k, 1), Q.tubo],
      ...[-1, 1].map((q) => [CIL(0.318, 0.318, 0.06, 18), M4(0, T0[1] + q * 0.36, T0[2] + q * 0.02, 0, 0.12, 0, 1, k, 1), C.oro]),
      [CIL(0.285, 0.285, 0.02, 18), M4(0, T0[1] + 0.43, T0[2] + 0.025, 0, 0.12, 0, 1, k, 1), Q.parche],
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * TAU;
        return [
          CIL(0.012, 0.012, 0.35, 4),
          M4(Math.sin(a) * 0.308, T0[1], T0[2] + Math.cos(a) * 0.308, a, 0, i % 2 ? 0.42 : -0.42, 1, k, 1),
          Q.blanco,
        ];
      }),
    ]);
  },
  /* 0 es la bola de abajo y 1, la del medio: entre las dos hay 0,7 m, así que a lo alto todo va por 1/0,7 */
  falso() {
    const k = 1 / 0.7,
      alto = (y) => (y - 0.42) / 0.7;
    return junta([
      [ESF(0.55, 16, 11), M4(0, 0, 0, 0, 0, 0, 1, k, 1), Q.nieve],
      [ESF(0.4, 15, 10), M4(0, 1, 0, 0, 0, 0, 1, k, 1), Q.nieve],
      ...[1.32, 1.14, 0.96].map((y) => [ESF(0.036, 7, 5), M4(0, alto(y), Math.sqrt(0.158 - (y - 1.12) ** 2), 0, 0, 0, 1, k, 1), Q.carbon]),
      [new T.TorusGeometry(0.28, 0.075, 7, 16), M4(0, alto(1.4), 0, 0, PI / 2, 0, 1, 1, k), Q.bufanda],
      [CAJA(0.15, 0.44, 0.06, 0.02), M4(0.17, alto(1.18), 0.34, 0.45, 0.12, 0, 1, k, 1), Q.bufanda],
      /* corros de nieve removida: de lejos no se ven */
      ...[0.4, 2.1, 3.9, 5.2].map((a) => [
        ESF(0.17, 8, 5),
        M4(Math.sin(a) * 0.45, -0.42, Math.cos(a) * 0.45, 0, 0, 0, 1.2, k * 0.7, 1.2),
        Q.nieveO,
      ]),
    ]);
  },
});
Object.assign(CABEZAS, {
  petardero() {
    return junta([
      ...mascara('#4a3a30', false, '#2d2622'),
      /* la cabeza es un petardo: tubo rojo, papel y mecha arriba */
      [
        masa(
          [
            [0.055, 0.165, 0.175, 0, -0.012],
            [0.07, 0.188, 0.196, 0, -0.012],
            [0.12, 0.188, 0.196, 0, -0.012],
            [0.4, 0.18, 0.186, 0, -0.012],
            [0.43, 0.165, 0.17, 0, -0.012],
            [0.42, 0.12, 0.124, 0, -0.012],
            [0.43, 0.02, 0.02, 0, -0.012],
          ],
          { n: 16, sub: 1, col: (a, y) => (y > 0.41 ? Q.papel : y > 0.12 && y < 0.4 ? Q.tubo : Q.tuboO) },
        ),
      ],
      ...[0.15, 0.36].map((y) => [CIL(0.19, 0.19, 0.045, 16), M4(0, y, -0.012, 0, 0, 0, 1, 1, 1.03), Q.papel]),
      /* rayo pintado al frente */
      ...[
        [0.035, 0.3, -0.5],
        [-0.01, 0.255, 0.75],
        [-0.03, 0.215, -0.5],
      ].map(([x, y, g]) => [CAJA(0.034, 0.085, 0.02, 0.005), M4(x, y, 0.176, 0, 0, g), C.oro]),
      [
        tubo(
          [
            [0, 0.42, -0.01],
            [0.01, 0.5, -0.02],
            [0.05, 0.56, 0],
            [0.03, 0.62, 0.03],
          ],
          0.022,
          0.014,
          7,
          6,
        ),
        M4(),
        Q.mecha,
      ],
      [ESF(0.03, 7, 5), M4(0.03, 0.63, 0.03), C.ascua],
      ...par((s) => [
        [
          cinta(
            [
              [s * 0.178, 0.08, 0.03],
              [s * 0.145, -0.05, 0.07],
              [s * 0.07, -0.15, 0.085],
            ],
            0.03,
            0.014,
            1,
          ),
          M4(),
          C.cuero,
        ],
      ]),
    ]);
  },
  tambor() {
    return junta([
      ...mascara(C.mascara, false),
      /* chacó: alto, con visera, chapa dorada y penacho */
      [
        masa(
          [
            [0.05, 0.162, 0.172, 0, -0.012],
            [0.08, 0.17, 0.182, 0, -0.012],
            [0.4, 0.192, 0.2, 0, -0.02],
            [0.42, 0.196, 0.204, 0, -0.02],
            [0.43, 0.17, 0.178, 0, -0.02],
            [0.435, 0.02, 0.02, 0, -0.02],
          ],
          { n: 16, sub: 1, col: (a, y) => (y < 0.1 || y > 0.37 ? C.oro : Q.chaco) },
        ),
      ],
      [CIL(0.19, 0.2, 0.022, 16), M4(0, 0.062, 0.06, 0, 0.16, 0, 0.95, 1, 0.95), Q.carbon],
      [new T.CylinderGeometry(0.062, 0.062, 0.02, 6), M4(0, 0.23, 0.182, 0, PI / 2 - 0.05), C.oro],
      [ESF(0.026, 7, 5), M4(0, 0.23, 0.196), Q.tubo],
      /* plumero: un manojo de plumas que se abre y se vence hacia atrás */
      [CIL(0.03, 0.045, 0.09, 8), M4(0, 0.41, 0.13), C.oro],
      ...[-2, -1, 0, 1, 2].map((i) => [
        masa(
          [
            [0, 0.012, 0.01],
            [0.1, 0.045, 0.022],
            [0.24, 0.06, 0.026, i * 0.012, -0.012],
            [0.36, 0.04, 0.02, i * 0.03, -0.05],
            [0.42, 0.006, 0.006, i * 0.045, -0.09],
          ],
          { n: 6, sub: 2, f: (a, y) => 1 + 0.16 * Math.sin(y * 60 + i), col: i % 2 ? Q.tubo : '#f0464f' },
        ),
        M4(i * 0.016, 0.42, 0.13 - Math.abs(i) * 0.012, i * 0.5, 0.05, -i * 0.2, 1, 1 - Math.abs(i) * 0.1, 1),
      ]),
      /* barbuquejo */
      ...par((s) => [
        [
          cinta(
            [
              [s * 0.17, 0.07, 0.04],
              [s * 0.142, -0.05, 0.075],
              [s * 0.07, -0.15, 0.09],
            ],
            0.026,
            0.014,
            1,
          ),
          M4(),
          C.oro,
        ],
        ...remaches([[s * 0.176, 0.08, 0.05]], C.oro, 0.022),
      ]),
    ]);
  },
  /* en metros y luego encogida: la cabeza se dibuja a 1,75 para que los ojos encendidos queden a ras de la bola */
  falso() {
    const g = junta([
      [ESF(0.28, 15, 10), M4(), Q.nieve],
      [new T.ConeGeometry(0.05, 0.34, 8), M4(0, -0.01, 0.4, 0, PI / 2), '#d8691c'],
      /* cejas y boca de ramitas y carbón: esto es lo que lo delata */
      ...par((s) => [
        [ESF(0.034, 7, 5), M4(s * 0.1, 0.07, 0.25), Q.carbon],
        [CIL(0.014, 0.009, 0.14, 5), M4(s * 0.1, 0.138, 0.24, 0, 0.2, s * (PI / 2 + 0.36)), Q.palo],
      ]),
      ...[-2, -1, 0, 1, 2].map((i) => [
        ESF(0.019, 6, 4),
        M4(i * 0.047, -0.105 + Math.abs(i) * 0.016 + (i % 2 ? 0.022 : 0), 0.252 - i * i * 0.007),
        Q.carbon,
      ]),
      [CIL(0.34, 0.34, 0.04, 16), M4(0, 0.22, 0), Q.sombrero],
      [CIL(0.2, 0.22, 0.34, 14), M4(0, 0.38, 0), Q.sombrero],
      [CIL(0.223, 0.226, 0.07, 14), M4(0, 0.27, 0), Q.bufanda],
    ]);
    return g.scale(1 / CABEZON, 1 / CABEZON, 1 / CABEZON);
  },
});
/* cada palillo sale de la mano hacia delante y un poco hacia abajo */
ARMAS.palillo = () =>
  junta([
    [CIL(0.014, 0.02, 0.4, 7), M4(0, -0.02, 0.18, 0, PI / 2 + 0.2), C.madera],
    [ESF(0.036, 8, 6), M4(0, -0.065, 0.39), Q.parche],
  ]);
/** Muñeco: dos ramas por brazos; las piernas son terrones que no asoman. */
JUEGOS.nieve = () => {
  const rama = (r, r1) => [CIL(r1, r, 1.04, 6), M4(0, 0.5, 0, 0, 0, PI), Q.palo],
    terron = (r) => junta([[ESF(r, 6, 4), M4(), Q.nieve]]);
  return {
    brazo: junta([rama(0.034, 0.028)]),
    ante: junta([rama(0.028, 0.02), [CIL(0.008, 0.014, 0.4, 5), M4(0.05, 0.62, 0, 0, 0, PI - 0.7), Q.palo]]),
    muslo: terron(0.08),
    espi: terron(0.08),
    mano: junta([...[-0.55, 0, 0.55].map((g) => [CIL(0.006, 0.013, 0.15, 5), M4(Math.sin(g) * 0.06, 0.07, 0, 0, 0, -g), Q.palo])]),
    bota: terron(0.09),
  };
};
JUEGO.falso = 'nieve';
Object.assign(FORMAS, {
  petardero: forma({
    hom: 1.06,
    alto: 0.9,
    bra: 1.02,
    enc: 0.1,
    cab: 1.12,
    g: [0.92, 0.92, 0.9, 0.94, 1.05, 1.05],
    col: [C.oxido, '#caa46a', C.pana, C.cuero, C.guante, C.bota],
  }),
  tambor: forma({
    hom: 1.24,
    cad: 1.1,
    g: [1.04, 1.02, 1, 1.02, 1.05, 1.06],
    col: [Q.gala, Q.gala, Q.blanco, Q.chaco, Q.blanco, Q.chaco],
  }),
  falso: forma({ cab: CABEZON, g: [1, 1, 1, 1, 1, 1], col: Array(6).fill('#fff') }),
});
for (const k of ['petardero', 'tambor', 'falso']) TRAJE[k] = k;
