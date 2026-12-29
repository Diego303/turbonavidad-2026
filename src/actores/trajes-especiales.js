/** Trajes de quien sale menos: Krampus, Papá Noel, el Afinador y los guardias de los actos 2 a 4. Mismas medidas que `trajes.js`. */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { TAU } from '../nucleo/util.js';
import { ARMAS, C, CABEZAS, FORMAS, TORSOS, TRAJE, casco, cinturon, forma, jirones, junta, mascara, par, tela, tubo } from './trajes.js';

const PI = Math.PI;
const K = {
  pelo: '#2c2526',
  peloC: '#40343a',
  piel: '#8a4a46',
  mimbre: '#7a5330',
  hierro: '#55565e',
  rojo: '#a8242c',
  borrego: '#e4dcc6',
  cara: '#d39a7c',
  cana: '#ecebe6',
  chaleco: '#3a3b40',
  mostaza: '#c08a24',
  morado: '#4d3a5c',
  hielo: '#a9c4d8',
  hieloO: '#6f8fae',
};
/** Mechones de pelo: conos caídos alrededor de un anillo. */
const pelo = (n, r, y, l, col, z = 0.8, a0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * TAU;
    return [new T.ConeGeometry(0.075, l, 4), M4(Math.sin(a) * r, y, Math.cos(a) * r * z, a, 2.5, 0), i % 2 ? col : K.peloC];
  });

Object.assign(TORSOS, {
  noel() {
    return junta([
      [
        tela([
          [0, -0.3],
          [0.27, -0.3],
          [0.27, 0.1],
          [0.3, 0.6],
          [0.3, 0.95],
          [0.13, 1.12],
          [0, 1.14],
        ]),
        M4(),
        K.chaleco,
      ],
      /* abrigo abierto hasta media pierna, con vuelta de borrego */
      [
        tela(
          [
            [0.5, -1.15],
            [0.38, -0.4],
            [0.31, 0.1],
            [0.35, 0.6],
            [0.36, 0.95],
            [0.18, 1.12],
          ],
          PI * 0.8,
        ).rotateY(PI),
        M4(),
        K.rojo,
      ],
      ...par((s) => [
        [CAJA(0.09, 1.05, 0.09, 0.03), M4(s * 0.25, 0.55, 0.17, 0, 0, -s * 0.04), K.borrego],
        [CAJA(0.09, 1.1, 0.08, 0.03), M4(s * 0.3, -0.55, 0.18, 0, 0.05, -s * 0.1), K.borrego],
      ]),
      [new T.TorusGeometry(0.2, 0.09, 7, 14), M4(0, 1.02, -0.02, 0, PI / 2, 0, 1, 0.85, 1.7), K.borrego],
      ...cinturon(0.285, -0.02),
      [CAJA(0.09, 1.1, 0.05, 0.01), M4(0, 0.5, 0.235, 0, -0.05, 0.62), C.cuero],
      ...Array.from({ length: 7 }, (_, i) => [CIL(0.018, 0.018, 0.15, 6), M4(-0.2 + i * 0.066, 0.2 + i * 0.1, 0.275, 0, 0, 0.62), C.oro]),
    ]);
  },
  afin() {
    return junta([
      [
        tela([
          [0, -0.75],
          [0.33, -0.75],
          [0.25, 0],
          [0.24, 0.5],
          [0.27, 0.85],
          [0.13, 1.12],
          [0, 1.14],
        ]),
        M4(),
        K.morado,
      ],
      ...jirones(8, 0.28, -0.7, 0.35, K.morado),
      ...cinturon(0.25, 0.06),
      [new T.TorusGeometry(0.15, 0.07, 7, 12), M4(0, 1.03, 0, 0, PI / 2, 0, 1, 1, 1.6), K.mostaza],
      /* diapasones al pecho */
      ...[-0.09, 0.02, 0.13].map((x) => [CAJA(0.025, 0.36, 0.03, 0.005), M4(x, 0.62, 0.2, 0, -0.08), C.acero]),
    ]);
  },
  krampus() {
    return junta([
      [
        tela([
          [0, -0.4],
          [0.3, -0.4],
          [0.29, 0.05],
          [0.36, 0.5],
          [0.44, 0.88],
          [0.33, 1.08],
          [0.14, 1.18],
          [0, 1.2],
        ]),
        M4(),
        K.pelo,
      ],
      ...pelo(11, 0.4, 0.92, 0.42, K.pelo),
      ...pelo(9, 0.3, 0.42, 0.34, K.pelo, 0.8, 0.3),
      ...jirones(10, 0.3, -0.3, 0.8, K.peloC),
      ...jirones(5, 0.32, -0.3, 0.62, '#6e2226', 0.4, TAU + 0.4),
      ...cinturon(0.31, 0.02),
      ...par((s) => [[CAJA(0.16, 0.4, 0.08, 0.02), M4(s * 0.2, 0.86, 0.26, 0, -0.15, s * 0.5), C.borrego]]),
      /* cadenas cruzadas, candado y cencerros */
      ...par((s) =>
        Array.from({ length: 9 }, (_, i) => [
          new T.TorusGeometry(0.036, 0.014, 5, 8),
          M4(s * (0.3 - i * 0.07), 0.92 - i * 0.1, 0.33, i % 2 ? 0.8 : 0, 0.2, s * 0.6),
          K.hierro,
        ]),
      ),
      [CAJA(0.13, 0.17, 0.07, 0.02), M4(0, 0.3, 0.33), C.acero],
      ...par((s) => [[CIL(0.035, 0.075, 0.14, 8), M4(s * 0.24, 0.55, 0.3), C.oro]]),
      /* cesto con leña ardiendo */
      [CIL(0.27, 0.2, 0.78, 10), M4(0, 0.72, -0.48, 0, 0.12), K.mimbre],
      ...[0.45, 0.7, 0.98].map((y) => [new T.TorusGeometry(0.245, 0.03, 5, 14), M4(0, y, -0.48, 0, PI / 2), '#5b3d22']),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * TAU;
        return [
          CIL(0.012, 0.024, 0.6, 4),
          M4(Math.sin(a) * 0.14, 1.36, -0.48 + Math.cos(a) * 0.14, a, 0.35, 0),
          i % 3 ? '#2a1c16' : C.ascua,
        ];
      }),
    ]);
  },
  escudo() {
    return junta([
      [
        tela([
          [0, -0.6],
          [0.31, -0.6],
          [0.24, 0.05],
          [0.25, 0.5],
          [0.28, 0.84],
          [0.2, 1.03],
          [0.1, 1.12],
          [0, 1.14],
        ]),
        M4(),
        C.azulO,
      ],
      ...cinturon(0.25, 0.08),
      ...par((s) => [[ESF(0.15, 10, 7), M4(s * 0.28, 0.98, 0, 0, 0, -s * 0.3, 1, 1.4, 1), C.acero]]),
      [CAJA(0.32, 0.6, 0.05, 0.02), M4(0, 0.62, 0.2, 0, -0.05), C.acero],
    ]);
  },
  cencerro() {
    return junta([
      [
        tela([
          [0, -1],
          [0.38, -1],
          [0.29, -0.3],
          [0.23, 0.1],
          [0.24, 0.55],
          [0.25, 0.85],
          [0.12, 1.1],
          [0, 1.14],
        ]),
        M4(),
        K.mostaza,
      ],
      ...jirones(9, 0.33, -0.95, 0.3, K.mostaza),
      ...cinturon(0.245, 0.06),
      ...Array.from({ length: 5 }, (_, i) => [CIL(0.03, 0.065, 0.13, 8), M4(Math.sin(i - 2) * 0.24, -0.1, Math.cos(i - 2) * 0.18), C.oro]),
    ]);
  },
  /* de la grupa al pecho: +y es hacia delante y +z, la barriga */
  perro() {
    return junta([
      [
        tela(
          [
            [0, -0.32],
            [0.15, -0.28],
            [0.19, 0.1],
            [0.2, 0.7],
            [0.24, 1],
            [0.16, 1.28],
            [0, 1.34],
          ],
          PI,
          1.05,
        ),
        M4(),
        K.hielo,
      ],
      ...pelo(9, 0.17, 1.05, 0.3, K.hieloO, 1),
      ...Array.from({ length: 5 }, (_, i) => [
        new T.ConeGeometry(0.06, 0.26, 4),
        M4(0, 0.1 + i * 0.25, -0.2, 0, -1.9, 0),
        i % 2 ? K.hieloO : '#eef4ff',
      ]),
      [
        tubo(
          [
            [0, -0.28, -0.05],
            [0, -0.55, -0.16],
            [0, -0.68, -0.36],
          ],
          0.075,
          0.02,
          5,
          6,
        ),
        M4(),
        '#eef4ff',
      ],
      [new T.TorusGeometry(0.215, 0.04, 6, 14), M4(0, 1.08, 0, 0, PI / 2), C.rojo],
    ]);
  },
});
Object.assign(CABEZAS, {
  noel() {
    return junta([
      [ESF(0.15, 14, 12), M4(0, 0.01, 0.01, 0, 0, 0, 1, 1.1, 1), K.cara],
      [ESF(0.036, 8, 6), M4(0, -0.015, 0.162), '#c67f66'],
      [new T.SphereGeometry(0.17, 14, 8, 0, TAU, 0, PI * 0.52), M4(0, 0.045, -0.025, 0, -0.25, 0, 1, 1.05, 1.05), K.cana],
      [ESF(0.1, 9, 7), M4(0.03, 0.18, 0.05, 0, 0, 0.3, 1.3, 0.6, 1), K.cana],
      ...par((s) => [
        [CAJA(0.1, 0.035, 0.05, 0.008), M4(s * 0.06, 0.066, 0.143, 0, 0, s * 0.24), K.cana],
        [ESF(0.018, 6, 5), M4(s * 0.054, 0.028, 0.144), '#101014'],
        [ESF(0.06, 9, 7), M4(s * 0.056, -0.075, 0.143, 0, 0, -s * 0.4, 1.35, 0.5, 0.7), K.cana],
        [ESF(0.075, 9, 7), M4(s * 0.118, -0.09, 0.03, 0, 0, 0, 0.7, 1.4, 1), K.cana],
      ]),
      [ESF(0.135, 11, 8), M4(0, -0.17, 0.085, 0, 0, 0, 1.1, 1, 0.8), K.cana],
      [new T.ConeGeometry(0.14, 0.34, 9), M4(0, -0.34, 0.11, 0, PI - 0.12, 0, 1, 1, 0.7), K.cana],
    ]);
  },
  afin() {
    return junta([
      [ESF(0.145, 14, 12), M4(0, 0, 0.01, 0, 0, 0, 0.95, 1.12, 1), '#8f8a5a'],
      [new T.ConeGeometry(0.035, 0.2, 7), M4(0, -0.015, 0.22, 0, PI / 2), '#a8843f'],
      ...par((s) => [
        [new T.ConeGeometry(0.055, 0.32, 6), M4(s * 0.24, 0.06, -0.03, 0, -0.2, -s * 1.0, 1, 1, 0.5), '#8f8a5a'],
        [new T.TorusGeometry(0.05, 0.012, 6, 12), M4(s * 0.06, 0.03, 0.15), C.oro],
        [ESF(0.02, 6, 5), M4(s * 0.06, 0.03, 0.143), '#101014'],
      ]),
      [new T.SphereGeometry(0.175, 14, 8, 0, TAU, 0, PI / 2), M4(0, 0.075, -0.01), K.mostaza],
      [new T.ConeGeometry(0.17, 0.42, 9), M4(0, 0.33, -0.08, 0, -0.35), K.mostaza],
      [new T.TorusGeometry(0.16, 0.045, 7, 16), M4(0, 0.085, -0.005, 0, PI / 2), K.morado],
    ]);
  },
  krampus() {
    return junta([
      [ESF(0.155, 14, 12), M4(0, 0, 0, 0, 0, 0, 0.95, 1.12, 1), K.piel],
      [CAJA(0.17, 0.1, 0.1, 0.03), M4(0, -0.11, 0.115), K.piel],
      [CAJA(0.15, 0.055, 0.06, 0.01), M4(0, -0.108, 0.155), '#1a0d10'],
      ...Array.from({ length: 6 }, (_, i) => [
        new T.ConeGeometry(0.013, 0.045, 4),
        M4(-0.06 + i * 0.024, i % 2 ? -0.09 : -0.128, 0.186, 0, i % 2 ? PI : 0),
        '#f0e6c8',
      ]),
      /* la lengua */
      [
        tubo(
          [
            [0, -0.12, 0.15],
            [0.02, -0.2, 0.24],
            [0.06, -0.29, 0.25],
            [0.14, -0.3, 0.29],
          ],
          0.034,
          0.008,
          7,
          6,
        ),
        M4(),
        '#b8323c',
      ],
      [new T.ConeGeometry(0.04, 0.12, 5), M4(0, -0.03, 0.17, 0, PI / 2 + 0.5), K.piel],
      ...par((s) => [
        [CAJA(0.11, 0.04, 0.06, 0.01), M4(s * 0.068, 0.082, 0.145, 0, 0, s * 0.5), K.pelo],
        [new T.ConeGeometry(0.05, 0.26, 5), M4(s * 0.2, 0.03, -0.02, 0, -0.2, -s * 0.95, 1, 1, 0.5), K.piel],
        [ESF(0.09, 8, 6), M4(s * 0.12, -0.13, 0.0, 0, 0, 0, 0.7, 1.5, 1), K.pelo],
        /* cuernos de carnero: suben, giran hacia atrás y vuelven */
        [
          tubo(
            [
              [s * 0.08, 0.12, 0.02],
              [s * 0.2, 0.34, -0.02],
              [s * 0.4, 0.38, -0.1],
              [s * 0.52, 0.2, -0.12],
              [s * 0.48, 0.02, -0.04],
              [s * 0.6, -0.06, 0.06],
            ],
            0.082,
            0.014,
            14,
            8,
          ),
          M4(),
          '#a08a5c',
        ],
      ]),
      [ESF(0.15, 10, 8), M4(0, 0.09, -0.06, 0, 0, 0, 1, 1, 1.05), K.pelo],
      ...Array.from({ length: 5 }, (_, i) => [
        new T.ConeGeometry(0.05, 0.24, 4),
        M4(-0.1 + i * 0.05, 0.22, -0.06, 0, -0.5, 0.3 - i * 0.15),
        K.peloC,
      ]),
      [new T.ConeGeometry(0.12, 0.32, 8), M4(0, -0.3, 0.06, 0, PI - 0.15, 0, 1, 1, 0.8), K.pelo],
    ]);
  },
  escudo() {
    return junta([
      ...mascara(C.aceroO, false),
      ...casco(C.acero, 0.21),
      [CAJA(0.34, 0.1, 0.06, 0.015), M4(0, 0.1, 0.17), C.acero],
      [new T.ConeGeometry(0.05, 0.3, 6), M4(0, 0.38, -0.02), C.cuerno],
    ]);
  },
  cencerro() {
    return junta([
      ...mascara('#7a5c34', false),
      [new T.ConeGeometry(0.24, 0.5, 10), M4(0, 0.29, -0.07, 0, -0.3), K.mostaza],
      [new T.TorusGeometry(0.17, 0.06, 7, 16), M4(0, 0.06, -0.02, 0, PI / 2), K.mostaza],
      ...par((s) => [[CIL(0.03, 0.06, 0.12, 8), M4(s * 0.22, -0.06, 0), C.oro]]),
    ]);
  },
  perro() {
    return junta([
      [ESF(0.15, 12, 9), M4(0, 0, 0, 0, 0, 0, 1, 0.95, 1.05), K.hielo],
      [CAJA(0.13, 0.11, 0.24, 0.03), M4(0, -0.055, 0.2), '#eef4ff'],
      [ESF(0.035, 7, 5), M4(0, -0.01, 0.32), '#14101f'],
      ...par((s) => [
        [new T.ConeGeometry(0.06, 0.2, 4), M4(s * 0.095, 0.17, -0.03, 0, -0.15, -s * 0.25), K.hieloO],
        [new T.ConeGeometry(0.014, 0.06, 4), M4(s * 0.04, -0.125, 0.28, 0, PI), '#ffffff'],
      ]),
    ]);
  },
});
Object.assign(ARMAS, {
  baculo() {
    const g = [
      [CIL(0.04, 0.05, 2.3, 7), M4(0, 0.2, 0.05, 0, 0.1), '#5b3d26'],
      [
        tubo(
          [
            [0, 1.3, 0.16],
            [0, 1.62, 0.24],
            [0, 1.72, 0.46],
            [0, 1.56, 0.66],
            [0, 1.4, 0.66],
          ],
          0.055,
          0.03,
          8,
          6,
        ),
        M4(),
        C.oxido,
      ],
      [ESF(0.19, 10, 6), M4(0, 0.98, 0.66, 0, 0, 0, 1, 0.75, 1), C.aceroO],
      [ESF(0.15, 9, 6), M4(0, 1.07, 0.66, 0, 0, 0, 1, 0.8, 1), C.ascua],
    ];
    for (let i = 0; i < 3; i++)
      g.push([CIL(0.01, 0.01, 0.34, 4), M4(Math.sin((i / 3) * TAU) * 0.08, 1.24, 0.66 + Math.cos((i / 3) * TAU) * 0.08), C.acero]);
    return junta(g);
  },
  escudo() {
    return junta([
      [CAJA(0.95, 1.35, 0.07, 0.03), M4(0, 0.05, 0.16), C.aceroO],
      [CAJA(1.02, 0.12, 0.1, 0.02), M4(0, 0.62, 0.17), C.oxido],
      [CAJA(1.02, 0.12, 0.1, 0.02), M4(0, -0.52, 0.17), C.oxido],
      [CAJA(0.62, 0.16, 0.09, 0.01), M4(0, 0.05, 0.18, 0, 0, 0.785), C.ascua],
      [CAJA(0.62, 0.16, 0.09, 0.01), M4(0, 0.05, 0.18, 0, 0, -0.785), C.ascua],
    ]);
  },
  cencerro() {
    return junta([
      [CIL(0.12, 0.23, 0.42, 9), M4(0, -0.24, 0.1), C.oro],
      [new T.TorusGeometry(0.08, 0.025, 6, 10), M4(0, 0.02, 0.1), C.aceroO],
      [ESF(0.06, 8, 6), M4(0, -0.48, 0.1), C.aceroO],
    ]);
  },
  diapason() {
    return junta([
      [CIL(0.02, 0.02, 0.35, 6), M4(0, 0, 0.1, 0, PI / 2), C.acero],
      ...par((s) => [[CAJA(0.03, 0.03, 0.55, 0.006), M4(s * 0.06, 0, 0.55), C.acero]]),
      [CAJA(0.15, 0.03, 0.04, 0.006), M4(0, 0, 0.28), C.acero],
    ]);
  },
});
Object.assign(FORMAS, {
  noel: forma({
    hom: 1.7,
    cad: 1.3,
    bra: 1.08,
    cab: 1.12,
    g: [1.75, 1.7, 1.35, 1.3, 1.5, 1.35],
    col: [K.rojo, K.rojo, K.chaleco, K.chaleco, C.guante, C.bota],
  }),
  afin: forma({
    hom: 1.1,
    alto: 0.86,
    bra: 1.1,
    cab: 1.25,
    enc: 0.08,
    g: [1, 0.95, 0.95, 0.9, 1.2, 1.25],
    col: [K.morado, K.mostaza, C.pana, C.pana, '#8f8a5a', C.bota],
  }),
  krampus: forma({
    hom: 1.75,
    cad: 1.35,
    bra: 1.32,
    enc: 0.2,
    cab: 1.25,
    g: [1.6, 1.6, 1.6, 1.15, 1.9, 1.5],
    col: [K.pelo, K.piel, K.peloC, K.pelo, K.piel, '#1d1819'],
  }),
  escudo: forma({ hom: 1.25, cad: 1.1, g: [1.3, 1.25, 1.15, 1.15, 1.2, 1.15], col: [C.azulO, C.acero, C.pana, C.acero, C.guante, C.bota] }),
  cencerro: forma({ hom: 1.05, enc: 0.06, g: [1.1, 1, 1, 0.9, 1.1, 1.1], col: [K.mostaza, K.mostaza, C.pana, C.venda, C.guante, C.bota] }),
  perro: forma({ cab: 1.3, g: [0.95, 0.8, 1.2, 0.75, 1, 0.75], col: [K.hielo, '#eef4ff', K.hielo, '#eef4ff', '#eef4ff', '#eef4ff'] }),
});
for (const k of ['noel', 'afin', 'krampus', 'escudo', 'cencerro', 'perro']) TRAJE[k] = k;
/** A quién no se le pintan los cristales de la máscara. */
const SIN_VISOR = new Set(['noel', 'afin']);

export { SIN_VISOR };
