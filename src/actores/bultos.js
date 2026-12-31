/**
 * Jefes que no son personas: una o varias mallas en vez de 15 articulaciones. `Bulto` se hace pasar por `Cuerpo`, así que la partida
 * no nota la diferencia. Las mallas se ponen, escondidas, al montar la etapa: a media partida no se crea ni se compila nada.
 */
import * as T from 'three';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { Cuerpo } from './cuerpo.js';
import { MAT } from '../mundo/materiales.js';
import { rnd, v3 } from '../nucleo/util.js';
import { junta, masa, par, rosco, tubo } from './modelo.js';

const PI = Math.PI,
  LLANO = PI / 2;
const Q = {
  corteza: '#6b4326',
  cortezaO: '#4a2c17',
  madera: '#e6bd84',
  maderaO: '#b9854a',
  rojo: '#cf2430',
  rojoO: '#96161f',
  blanco: '#fffdf4',
  negro: '#14101f',
  nieve: '#eaf1ff',
  nieveO: '#c9d8ef',
  zanahoria: '#e06a18',
  palo: '#3a2618',
  hierro: '#2f3542',
  hierroC: '#59637a',
  oro: '#ffcf3a',
  verde: '#2f7a4c',
  verdeO: '#1f5735',
  azul: '#2f5fb8',
  azulO: '#1f4183',
};
/** Medidas que también usan las reglas: qué se pisa y qué se golpea. */
const TALLA = { tio: { r: 0.95, largo: 3.4 }, bolas: [1.2, 0.92, 0.7], tren: { largo: 3.1, ancho: 1.05 } };

const rueda = (x, y, z, r) => [
  [CIL(r, r, 0.14, 16), M4(x, y, z, 0, 0, LLANO), Q.hierro],
  [CIL(r * 0.62, r * 0.62, 0.16, 12), M4(x, y, z, 0, 0, LLANO), Q.rojo],
  [CIL(r * 0.22, r * 0.22, 0.2, 8), M4(x, y, z, 0, 0, LLANO), Q.oro],
];
/** Vagón de madera con lo que lleve encima. El frente mira a +z. */
const vagon = (a, b, carga) =>
  junta([
    [CAJA(1.9, 0.2, 2.8, 0.04), M4(0, 0.62, 0), Q.hierro],
    [CAJA(1.86, 0.95, 2.7, 0.06), M4(0, 1.18, 0), a],
    [CAJA(1.98, 0.14, 2.82, 0.04), M4(0, 1.68, 0), b],
    ...[-0.9, 0, 0.9].flatMap((z) => par((s) => [[CAJA(0.08, 0.9, 0.16, 0.02), M4(s * 0.95, 1.16, z), b]])),
    ...[-0.85, 0.85].flatMap((z) => par((s) => rueda(s * 0.86, 0.42, z, 0.42))),
    [CIL(0.07, 0.07, 0.5, 6), M4(0, 0.6, 1.55, 0, LLANO), Q.hierroC],
    ...carga,
  ]);
const paquete = (x, z, l, c, d, y = 1.72) => [
  [CAJA(l, l * 0.8, l, 0.04), M4(x, y + l * 0.4, z, x + z), c],
  [CAJA(l * 1.03, l * 0.82, l * 0.2, 0.02), M4(x, y + l * 0.4, z, x + z), d],
  [CAJA(l * 0.2, l * 0.82, l * 1.03, 0.02), M4(x, y + l * 0.4, z, x + z), d],
];
/** Las mallas de cada uno, por orden. */
const MOLDE = {
  /** Tronco tumbado a lo largo de X. La cara, en el extremo de +x. */
  tio: [
    () => {
      const { r, largo } = TALLA.tio,
        h = largo / 2;
      return junta([
        [
          masa(
            [
              [-h, r * 0.9, r * 0.9],
              [-h + 0.1, r, r],
              [-h * 0.3, r * 0.95, r * 0.96],
              [h * 0.4, r * 0.97, r * 0.95],
              [h - 0.1, r, r],
              [h, r * 0.9, r * 0.9],
            ],
            { n: 18, f: (a) => 1 + 0.035 * Math.cos(a * 9), col: (a) => (Math.cos(a * 9) > 0.1 ? Q.corteza : Q.cortezaO) },
          ),
          M4(0, 0, 0, 0, 0, -LLANO),
        ],
        ...par((s) => [
          [CIL(r * 0.9, r * 0.9, 0.08, 18), M4(s * h, 0, 0, 0, 0, LLANO), Q.madera],
          [CIL(r * 0.6, r * 0.6, 0.1, 16), M4(s * h, 0, 0, 0, 0, LLANO), Q.maderaO],
          [CIL(r * 0.52, r * 0.52, 0.12, 16), M4(s * h, 0, 0, 0, 0, LLANO), Q.madera],
        ]),
        /* cara de pocos amigos */
        ...par((s) => [
          [ESF(0.2, 12, 9), M4(h + 0.05, 0.22, s * 0.32, 0, 0, 0, 0.5, 1, 1), Q.blanco],
          [ESF(0.1, 9, 7), M4(h + 0.14, 0.2, s * 0.28, 0, 0, 0, 0.5, 1, 1), Q.negro],
          [CAJA(0.09, 0.11, 0.46, 0.02), M4(h + 0.13, 0.46, s * 0.32, 0, s * 0.42), Q.cortezaO],
        ]),
        [ESF(0.17, 11, 8), M4(h + 0.16, 0.0, 0), Q.rojo],
        [CAJA(0.08, 0.15, 0.78, 0.02), M4(h + 0.08, -0.32, 0), Q.negro],
        ...[-0.24, -0.08, 0.08, 0.24].map((z) => [CAJA(0.07, 0.1, 0.11, 0.01), M4(h + 0.11, -0.3, z), Q.blanco]),
        /* barretina y manta */
        [
          tubo(
            [
              [h - 0.28, r * 0.82, 0],
              [h - 0.22, r * 1.3, 0.02],
              [h - 0.5, r * 1.62, 0.15],
              [h - 0.92, r * 1.46, 0.35],
            ],
            [0.5, 0.42, 0.28, 0.14],
            0,
            12,
            12,
          ),
          M4(),
          Q.rojo,
        ],
        [rosco(0.5, 0.11, 20, 10), M4(h - 0.28, r * 0.86, 0, 0, LLANO), Q.negro],
        [
          masa(
            [
              [-h * 0.86, r * 1.05, r * 1.05],
              [h * 0.12, r * 1.05, r * 1.05],
            ],
            {
              n: 24,
              sub: 6,
              abre: () => 0.95,
              gr: 0.05,
              col: (a, y) => (Math.sin(a * 6) > 0.72 || Math.sin(y * 9) > 0.8 ? Q.blanco : Math.sin(a * 3) > 0 ? Q.rojo : Q.rojoO),
            },
          ),
          M4(0, 0, 0, 0, 0, -LLANO, 1, 1, 1).multiply(M4(0, 0, 0, -LLANO)),
        ],
        /* dos patas delante */
        ...par((s) => [[CIL(0.1, 0.13, 0.75, 7), M4(h - 0.55, -r * 0.95, s * 0.5, 0, s * -0.35, 0.15), Q.maderaO]]),
      ]);
    },
  ],
  /** Tres bolas sueltas: abajo, tripa y cabeza. Cada una con el centro en su sitio. */
  muneco: [
    () => {
      const r = TALLA.bolas[0];
      return junta([
        [ESF(r, 22, 15), M4(), Q.nieve],
        ...[0.5, 1.9, 3.2, 4.6, 5.6].map((a, i) => [
          ESF(0.42, 10, 7),
          M4(Math.sin(a) * r * 0.78, (i % 3) * 0.4 - 0.5, Math.cos(a) * r * 0.78, 0, 0, 0, 1, 0.9, 1),
          Q.nieveO,
        ]),
      ]);
    },
    () => {
      const r = TALLA.bolas[1];
      return junta([
        [ESF(r, 20, 14), M4(), Q.nieve],
        ...[0.36, 0, -0.36].map((y) => [ESF(0.1, 8, 6), M4(0, y, Math.sqrt(r * r - y * y)), Q.negro]),
        ...[2.3, 4.1].map((a) => [ESF(0.34, 9, 6), M4(Math.sin(a) * r * 0.76, -0.2, Math.cos(a) * r * 0.76), Q.nieveO]),
        /* brazos de rama */
        ...par((s) => [
          [
            tubo(
              [
                [s * r * 0.85, 0.2, 0],
                [s * (r + 0.45), 0.42, 0.12],
                [s * (r + 1.0), 0.95, 0.32],
              ],
              [0.09, 0.075, 0.04],
              0,
              8,
              6,
            ),
            M4(),
            Q.palo,
          ],
          ...[-0.5, 0.05, 0.6].map((g) => [
            CIL(0.014, 0.032, 0.42, 5),
            M4(s * (r + 1.1 + g * 0.18), 1.12, 0.36 + g * 0.05, 0, 0.2, -s * (0.35 + g)),
            Q.palo,
          ]),
        ]),
      ]);
    },
    () => {
      const r = TALLA.bolas[2];
      return junta([
        [ESF(r, 20, 14), M4(), Q.nieve],
        [new T.ConeGeometry(0.13, 0.85, 10), M4(0, -0.02, r + 0.3, 0, LLANO), Q.zanahoria],
        ...par((s) => [
          [ESF(0.115, 9, 7), M4(s * 0.25, 0.17, r * 0.89), Q.negro],
          [CAJA(0.36, 0.075, 0.08, 0.02), M4(s * 0.26, 0.36, r * 0.84, 0, 0, s * 0.42), Q.palo],
        ]),
        ...[-3, -2, -1, 0, 1, 2, 3].map((i) => [
          ESF(0.05, 7, 5),
          M4(i * 0.1, -0.3 + Math.abs(i) * 0.034 + (i % 2 ? 0.04 : 0), Math.sqrt(r * r - 0.09 - i * i * 0.01) * 0.98),
          Q.negro,
        ]),
        [new T.TorusGeometry(r * 0.72, 0.15, 9, 22), M4(0, -r * 0.72, 0, 0, LLANO), Q.rojo],
        [CAJA(0.3, 0.95, 0.12, 0.03), M4(0.36, -r * 1.25, r * 0.62, 0.45, 0.14), Q.rojo],
        /* chistera abollada */
        [CIL(0.82, 0.84, 0.09, 22), M4(0, r * 0.74, 0, 0, 0.06), Q.negro],
        [CIL(0.52, 0.5, 0.82, 18), M4(0.04, r * 0.74 + 0.42, 0, 0, 0.06, -0.08), Q.negro],
        [CIL(0.53, 0.53, 0.17, 18), M4(0.01, r * 0.74 + 0.14, 0, 0, 0.06, -0.04), Q.rojo],
      ]);
    },
  ],
  /** Máquina, dos vagones y furgón de cola: el que se ve de otro color es el que duele. */
  tren: [
    () =>
      junta([
        [CAJA(1.9, 0.24, 3.0, 0.05), M4(0, 0.64, 0), Q.hierro],
        [CIL(0.74, 0.74, 1.9, 18), M4(0, 1.45, 0.42, 0, LLANO), Q.rojo],
        ...[-0.1, 0.55, 1.2].map((z) => [CIL(0.77, 0.77, 0.12, 18), M4(0, 1.45, z, 0, LLANO), Q.oro]),
        [CAJA(1.8, 1.7, 1.1, 0.06), M4(0, 1.7, -0.95), Q.hierro],
        [CAJA(2.1, 0.16, 1.4, 0.05), M4(0, 2.62, -0.95), Q.rojoO],
        ...par((s) => [[CAJA(0.1, 0.6, 0.55, 0.02), M4(s * 0.88, 2.0, -0.92), Q.oro]]),
        /* chimenea, campana y quitanieves */
        [CIL(0.36, 0.2, 0.8, 14), M4(0, 2.5, 1.0), Q.hierro],
        [CIL(0.4, 0.38, 0.14, 14), M4(0, 2.92, 1.0), Q.oro],
        [ESF(0.2, 10, 8), M4(0, 2.28, 0.2), Q.oro],
        [
          masa(
            [
              [0.15, 1.05, 0.5, 0, 1.55],
              [0.7, 0.9, 0.3, 0, 1.5],
              [0.95, 0.7, 0.12, 0, 1.45],
            ],
            { n: 12, e: 3, col: Q.oro, gr: 0.05 },
          ),
        ],
        /* la cara de la máquina */
        [CIL(0.72, 0.72, 0.1, 18), M4(0, 1.45, 1.4, 0, LLANO), Q.hierroC],
        ...par((s) => [
          [ESF(0.2, 11, 8), M4(s * 0.28, 1.62, 1.44, 0, 0, 0, 1, 1, 0.5), Q.blanco],
          [ESF(0.1, 8, 6), M4(s * 0.24, 1.6, 1.52, 0, 0, 0, 1, 1, 0.5), Q.negro],
          [CAJA(0.46, 0.11, 0.1, 0.02), M4(s * 0.28, 1.86, 1.5, 0, 0, s * 0.42), Q.negro],
        ]),
        [CAJA(0.8, 0.16, 0.08, 0.02), M4(0, 1.16, 1.46), Q.negro],
        ...[-0.27, -0.09, 0.09, 0.27].map((x) => [CAJA(0.12, 0.11, 0.08, 0.01), M4(x, 1.17, 1.49), Q.blanco]),
        ...[-0.95, 0.05, 0.95].flatMap((z) => par((s) => rueda(s * 0.9, 0.46, z, z < -0.5 ? 0.6 : 0.46))),
      ]),
    () =>
      vagon(Q.verde, Q.verdeO, [
        ...paquete(-0.4, -0.7, 0.8, Q.rojo, Q.oro),
        ...paquete(0.42, 0.1, 0.7, Q.azul, Q.blanco),
        ...paquete(-0.3, 0.8, 0.75, Q.oro, Q.rojo),
      ]),
    () =>
      vagon(Q.azul, Q.azulO, [
        ...[
          [-0.45, -0.7],
          [0.4, -0.5],
          [-0.35, 0.3],
          [0.42, 0.65],
          [0, -0.1],
        ].map(([x, z]) => [ESF(0.42, 10, 7), M4(x, 1.8, z), Q.negro]),
      ]),
    () =>
      vagon(Q.rojo, Q.oro, [
        [CAJA(1.5, 0.85, 1.5, 0.05), M4(0, 2.1, -0.1), Q.rojoO],
        [CAJA(1.85, 0.14, 1.9, 0.05), M4(0, 2.58, -0.1), Q.oro],
        ...par((s) => [[CAJA(0.06, 0.42, 0.6, 0.02), M4(s * 0.76, 2.12, -0.1), Q.oro]]),
        /* diana detrás y farol */
        [CIL(0.52, 0.52, 0.08, 18), M4(0, 1.2, -1.4, 0, LLANO), Q.blanco],
        [CIL(0.34, 0.34, 0.1, 16), M4(0, 1.2, -1.41, 0, LLANO), Q.rojo],
        [CIL(0.15, 0.15, 0.12, 12), M4(0, 1.2, -1.42, 0, LLANO), Q.blanco],
        [ESF(0.16, 9, 7), M4(0, 2.8, -0.1), Q.rojo],
      ]),
  ],
};
/** Formas ya hechas: se guardan de una etapa a otra. */
const HECHO = {};
/** Mallas de un jefe para esta etapa, escondidas. La primera vez las crea. */
const bultos = (J, k) =>
  ((J.bultos ??= {})[k] ??= MOLDE[k].map((f, i) => {
    const m = new T.Mesh((HECHO[k + i] ??= f()), MAT.objeto);
    m.castShadow = m.receiveShadow = true;
    m.userData.comun = true;
    m.visible = false;
    m.rotation.order = 'YXZ';
    J.w.esc.add(m);
    return m;
  }));

class Bulto extends Cuerpo {
  /** `alto`: a qué altura tiene el centro. */
  constructor(J, k, esc, alto) {
    super({ tipo: k, esc });
    this.J = J;
    this.mallas = bultos(J, k);
    for (const m of this.mallas) m.visible = true;
    this.alto = alto;
    this.toca = 0; // recién golpeado: se encoge un poco
  }
  tinta() {}
  hiela() {}
  /** Acusa el golpe. */
  dado() {
    this.toca = 1;
  }
  posa(dt) {
    const s = 1 - Math.sin(this.toca * PI) * 0.09;
    this.toca = Math.max(0, this.toca - dt * 5);
    for (const p of this.j) p.set(this.p.x, this.p.y + this.alto, this.p.z);
    for (const m of this.mallas) m.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    this.pon?.(dt);
  }
  /** Se acaba: saltan trozos y las mallas se esconden. */
  suelta(dir) {
    const J = this.J,
      p = this.j[0];
    this.rag = { t: 0, v: this.j.map((q) => q.clone()), a: [], L: [] };
    for (const m of this.mallas) {
      if (!m.visible) continue;
      m.visible = false;
      J.polvo(m.position, 30, 2.4);
      for (let i = 0; i < 9; i++)
        J.tr.pon(
          v3(m.position.x + rnd(-0.6, 0.6), m.position.y + rnd(1), m.position.z + rnd(-0.6, 0.6)),
          v3(dir.x * 4 + rnd(-6, 6), rnd(3, 10), dir.z * 4 + rnd(-6, 6)),
          [rnd(0.25, 0.7), rnd(0.15, 0.4), rnd(0.2, 0.5)],
          pickC(this.tipo, i),
          4,
        );
    }
    J.polvo(p, 40, 3);
  }
  verlet(w, dt) {
    this.rag.t += dt;
  }
}
const TROZOS = { tio: [Q.corteza, Q.madera, Q.rojo], muneco: [Q.nieve, Q.nieveO, Q.nieve], tren: [Q.rojo, Q.hierro, Q.oro] };
const pickC = (k, i) => TROZOS[k][i % 3];

export { Bulto, TALLA, bultos };
