/**
 * Trajes: geometría, colores y proporciones de cada personaje. Solo es dibujo: ni golpes ni choques leen nada de aquí.
 * El torso se modela en metros a lo ancho y en «largos de tronco» a lo alto (0 cadera, 1 pecho). La cabeza, en metros.
 * En los dos, +z es el frente y +x la derecha del personaje.
 */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../mundo/geo.js';
import { TAU, v3 } from '../nucleo/util.js';

const PI = Math.PI;
/** Da color a cada vértice según su posición. Sin esto la geometría sale negra. */
const pinta = (g, f) => {
  g = g.index ? g.toNonIndexed() : g.userData.molde ? g.clone() : g;
  const P = g.attributes.position,
    c = [],
    k = new T.Color();
  for (let i = 0; i < P.count; i++) {
    k.set(f(P.getX(i), P.getY(i), P.getZ(i)));
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
const junta = (l) => {
  const L = new Lote();
  for (const [g, m, c] of l) L.add(g, m || M4(), c || '#fff');
  return L.geo();
};
/** Tela en torno al cuerpo: perfil [radio, altura]. `a` abre solo un sector centrado en el frente. */
const tela = (p, a = PI, z = 0.72, n = 16) =>
  new T.LatheGeometry(
    p.map((q) => new T.Vector2(...q)),
    n,
    -a,
    a * 2,
  ).scale(1, 1, z);
/** Tubo que adelgaza: cuernos, mangueras y la punta del gorro. */
const tubo = (pts, r0, r1, n = 7, lados = 7) => {
  const c = new T.CatmullRomCurve3(pts.map((q) => v3(...q))),
    g = new T.TubeGeometry(c, n, 1, lados),
    P = g.attributes.position,
    o = v3(),
    q = v3();
  for (let i = 0; i < P.count; i++) {
    const t = Math.floor(i / (lados + 1)) / n;
    c.getPointAt(t, o);
    q.fromBufferAttribute(P, i)
      .sub(o)
      .multiplyScalar(r0 + (r1 - r0) * t)
      .add(o);
    P.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
};
const par = (f) => [f(-1), f(1)].flat();
/** Bajo hecho jirones: picos hacia abajo repartidos entre dos ángulos (0 = frente). */
const jirones = (n, r, y, alto, col, a0 = 0, a1 = TAU, z = 0.72) =>
  Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n,
      h = alto * (i % 2 ? 0.7 : 1);
    return [new T.ConeGeometry(0.11, h, 4), M4(Math.sin(a) * r, y - h / 2, Math.cos(a) * r * z, a, PI, 0, 1, 1, 0.45), col];
  });

/* paleta de las láminas */
const C = {
  piel: '#6f8f45',
  negro: '#232227',
  camisa: '#ece4cf',
  fajin: '#b3202a',
  rojo: '#c81e28',
  barba: '#e6e1d4',
  oro: '#e0a92e',
  cuero: '#5a3a26',
  guante: '#3d2c24',
  bota: '#4b3426',
  soga: '#c79a55',
  azul: '#4d6079',
  azulO: '#3f5068',
  borrego: '#d6c8a2',
  acero: '#6c7079',
  aceroO: '#3f4148',
  mascara: '#4a4240',
  cuerno: '#d9c48e',
  madera: '#7d5230',
  venda: '#a08a66',
  pana: '#564a3a',
  ocre: '#b9782a',
  crema: '#e2d9b4',
  oxido: '#8a5a45',
  granate: '#7c2433',
  bomba: '#34323c',
  ascua: '#e0662a',
};

/* ── piezas comunes ── */
/** Máscara de gas. `lado`: filtros a los lados además del morro. Los cristales van aparte, porque brillan. */
const mascara = (col, lado) => [
  [ESF(0.155, 14, 10), M4(), col],
  [CIL(0.062, 0.08, 0.13, 10), M4(0, -0.085, 0.17, 0, PI / 2), C.aceroO],
  ...par((s) => [[new T.TorusGeometry(0.056, 0.019, 6, 12), M4(s * 0.066, 0.02, 0.148), C.acero]]),
  ...(lado ? par((s) => [[CIL(0.055, 0.055, 0.09, 10), M4(s * 0.115, -0.085, 0.115, s * 0.7, PI / 2), C.acero]]) : []),
];
const casco = (col, ala = 0.205) => [
  [new T.SphereGeometry(0.195, 14, 8, 0, TAU, 0, 1.6), M4(0, 0.085, -0.02), col],
  [CIL(0.19, ala + 0.02, 0.05, 14), M4(0, 0.085, -0.02, 0, -0.12), col],
];
const cinturon = (r, y, col = C.cuero, z = 0.72) => [
  [
    tela(
      [
        [r, y - 0.07],
        [r + 0.015, y],
        [r, y + 0.07],
      ],
      PI,
      z,
    ),
    M4(),
    col,
  ],
  [CAJA(0.1, 0.15, 0.05, 0.012), M4(0, y, r * z + 0.01), C.acero],
];
const bolsa = (x, y, z, k = 1) => [CAJA(0.13 * k, 0.24 * k, 0.09, 0.02), M4(x, y, z), C.cuero];

/* ── torsos ── */
const TORSOS = {
  cardo() {
    const p = [
      [0, -0.3],
      [0.22, -0.3],
      [0.225, 0.05],
      [0.285, 0.45],
      [0.365, 0.8],
      [0.33, 1.0],
      [0.14, 1.14],
      [0, 1.16],
    ];
    const mas = (k, a, b) => p.filter((q) => q[1] >= a && q[1] <= b).map((q) => [q[0] * k, q[1]]);
    return junta([
      [tela(p), M4(), C.negro],
      [tela(mas(1.045, 0, 1.02), 0.62), M4(), C.camisa],
      [
        tela(
          [
            [0.24, -0.12],
            [0.255, 0.05],
            [0.255, 0.24],
          ],
          1.15,
          0.74,
        ),
        M4(),
        C.fajin,
      ],
      /* pajarita deshecha y solapas: pocas y anchas */
      ...par((s) => [
        [CAJA(0.055, 0.42, 0.03, 0.008), M4(s * 0.08, 0.7, 0.262, 0, -0.1, s * 0.1), C.negro],
        [CAJA(0.09, 0.6, 0.04, 0.01), M4(s * 0.215, 0.72, 0.225, s * 0.6, -0.05, s * 0.18), C.negro],
      ]),
      /* sisas deshilachadas */
      ...par((s) =>
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * TAU;
          return [
            new T.ConeGeometry(0.06, 0.17, 4),
            M4(s * 0.38, 0.9 + Math.sin(a) * 0.2, Math.cos(a) * 0.1, 0, Math.cos(a) * 0.7, -s * (1.25 - Math.sin(a) * 0.7)),
            C.negro,
          ];
        }),
      ),
      ...jirones(5, 0.21, -0.22, 0.75, C.negro, PI * 0.62, PI * 1.38),
      /* la cuerda del gancho, enrollada en la cadera */
      ...[0.13, 0.095].map((r, i) => [
        new T.TorusGeometry(r, 0.034, 6, 14),
        M4(-0.27 - i * 0.02, -0.16, 0.06, PI / 2 - 0.25, 0, 0, 1, 1.9, 1),
        C.soga,
      ]),
    ]);
  },
  tira() {
    return junta([
      [
        tela([
          [0, -0.95],
          [0.37, -0.95],
          [0.31, -0.4],
          [0.225, 0.08],
          [0.26, 0.5],
          [0.275, 0.82],
          [0.22, 1.02],
          [0.1, 1.12],
          [0, 1.14],
        ]),
        M4(),
        C.azul,
      ],
      [CAJA(0.035, 0.9, 0.03, 0.005), M4(0, -0.45, 0.215, 0, -0.1), C.aceroO],
      [new T.TorusGeometry(0.17, 0.075, 7, 14), M4(0, 1.02, 0, 0, PI / 2, 0, 1, 0.85, 1.6), C.borrego],
      ...par((s) => [[CAJA(0.13, 0.46, 0.06, 0.02), M4(s * 0.1, 0.8, 0.18, 0, -0.12, s * 0.42), C.borrego]]),
      ...cinturon(0.24, 0.1),
      ...par((s) => [[CIL(0.055, 0.055, 0.34, 9), M4(s * 0.235, -0.08, 0.1), s > 0 ? C.ascua : C.oxido]]),
    ]);
  },
  pala() {
    return junta([
      [
        tela([
          [0, -0.45],
          [0.27, -0.45],
          [0.2, 0.05],
          [0.215, 0.5],
          [0.245, 0.82],
          [0.19, 1.02],
          [0.1, 1.12],
          [0, 1.14],
        ]),
        M4(),
        C.azulO,
      ],
      ...jirones(9, 0.24, -0.4, 0.55, C.azulO),
      [new T.TorusGeometry(0.13, 0.06, 7, 12), M4(0, 1.05, 0, 0, PI / 2, 0, 1, 1, 1.6), C.pana],
      ...cinturon(0.215, 0.08),
      bolsa(0.15, 0.0, 0.14),
      bolsa(-0.15, 0.0, 0.14),
      [CAJA(0.06, 1.15, 0.03, 0.008), M4(0.01, 0.58, 0.185, 0, -0.04, 0.42), C.cuero],
      ...par((s) => [[new T.ConeGeometry(0.075, 0.24, 4), M4(s * 0.25, 0.98, -0.02, 0, 0, -s * 1.0), C.azulO]]),
    ]);
  },
  mortero() {
    return junta([
      [
        tela(
          [
            [0, -0.55],
            [0.37, -0.55],
            [0.4, -0.05],
            [0.42, 0.35],
            [0.36, 0.8],
            [0.24, 1.04],
            [0.1, 1.12],
            [0, 1.14],
          ],
          PI,
          0.86,
        ),
        M4(),
        C.ocre,
      ],
      ...cinturon(0.41, -0.02, C.cuero, 0.86),
      bolsa(0.2, -0.12, 0.33, 1.15),
      bolsa(-0.2, -0.12, 0.33, 1.15),
      ...par((s) => [[CAJA(0.065, 0.95, 0.04, 0.01), M4(s * 0.17, 0.6, 0.3, 0, -0.24), C.cuero]]),
      /* cajón de bombas a la espalda */
      [CAJA(0.62, 0.95, 0.3, 0.02), M4(0, 0.5, -0.46), C.madera],
      [CAJA(0.68, 0.14, 0.36, 0.02), M4(0, 0.86, -0.46), C.cuero],
      ...[-0.19, 0.19].flatMap((x) => [
        [ESF(0.15, 10, 8), M4(x, 1.18, -0.46, 0, 0, 0, 1, 2, 1), C.bomba],
        [CIL(0.022, 0.022, 0.26, 5), M4(x + 0.02, 1.58, -0.46, 0, 0, -0.3), C.soga],
      ]),
    ]);
  },
  bruto() {
    return junta([
      [
        tela([
          [0, -0.7],
          [0.36, -0.7],
          [0.31, -0.2],
          [0.27, 0.1],
          [0.32, 0.5],
          [0.35, 0.85],
          [0.25, 1.05],
          [0.1, 1.14],
          [0, 1.16],
        ]),
        M4(),
        C.granate,
      ],
      ...cinturon(0.285, 0.1),
      bolsa(0.2, 0.02, 0.19, 1.1),
      bolsa(-0.2, 0.02, 0.19, 1.1),
      [CAJA(0.075, 1.25, 0.04, 0.01), M4(0, 0.6, 0.25, 0, -0.04, 0.5), C.cuero],
      [CIL(0.17, 0.2, 0.26, 12), M4(0, 1.04, 0.01), C.acero],
      /* hombreras de chapa con pinchos */
      ...par((s) => [
        [ESF(0.2, 12, 8), M4(s * 0.35, 0.98, 0, 0, 0, -s * 0.35, 1.05, 1.5, 1.1), C.oxido],
        [ESF(0.17, 12, 8), M4(s * 0.44, 0.72, 0, 0, 0, -s * 0.2, 0.9, 1.4, 1.05), C.acero],
        ...[-0.6, 0.15, 0.9].map((a) => [
          new T.ConeGeometry(0.045, 0.17, 5),
          M4(s * (0.35 + Math.sin(a) * 0.2), 0.98 + Math.cos(a) * 0.33, 0, 0, 0, -s * a, 1, 1.7, 1),
          C.crema,
        ]),
      ]),
    ]);
  },
};

/* ── cabezas ── */
/** Lo que lleva Cardo en la cabeza. Los demás se compran en la despensa. */
const GORROS = {
  rojo: () => [
    /* gorro vencido hacia un lado, con cascabel */
    [new T.SphereGeometry(0.178, 14, 8, 0, TAU, 0, PI / 2), M4(0, 0.075, -0.01, 0, 0, 0, 1, 1.05, 1), C.rojo],
    [
      tubo(
        [
          [0, 0.16, -0.02],
          [0.1, 0.27, -0.06],
          [0.23, 0.22, -0.11],
          [0.31, 0.06, -0.13],
        ],
        0.145,
        0.035,
        8,
        9,
      ),
      M4(),
      C.rojo,
    ],
    [ESF(0.062, 10, 8), M4(0.325, 0.0, -0.135), C.oro],
    [new T.TorusGeometry(0.158, 0.054, 8, 18), M4(0, 0.085, -0.005, 0, PI / 2 + 0.08), C.camisa],
  ],
  lana: () => [
    [new T.SphereGeometry(0.182, 14, 9, 0, TAU, 0, PI / 2), M4(0, 0.07, -0.01, 0, 0, 0, 1, 1.25, 1), '#2f7a5c'],
    [new T.TorusGeometry(0.162, 0.05, 8, 18), M4(0, 0.085, -0.005, 0, PI / 2 + 0.08), '#e9e2cf'],
    [ESF(0.085, 9, 7), M4(0, 0.33, -0.02), '#e9e2cf'],
    ...par((s) => [[CAJA(0.07, 0.22, 0.09, 0.03), M4(s * 0.165, -0.02, 0, 0, 0, s * 0.08), '#2f7a5c']]),
  ],
  copa: () => [
    [CIL(0.29, 0.29, 0.03, 20), M4(0, 0.11, -0.01, 0, 0.06), C.negro],
    [CIL(0.19, 0.17, 0.38, 18), M4(0, 0.3, -0.02, 0, 0.06), C.negro],
    [CIL(0.178, 0.176, 0.07, 18), M4(0, 0.155, -0.012, 0, 0.06), C.rojo],
  ],
  astas: () => [
    [new T.SphereGeometry(0.172, 14, 8, 0, TAU, 0, PI / 2), M4(0, 0.065, -0.01), '#5b3d26'],
    [new T.TorusGeometry(0.16, 0.04, 8, 18), M4(0, 0.085, -0.005, 0, PI / 2 + 0.08), C.rojo],
    ...par((s) => [
      [
        tubo(
          [
            [s * 0.09, 0.18, 0],
            [s * 0.2, 0.36, -0.02],
            [s * 0.36, 0.44, 0],
            [s * 0.42, 0.62, 0.02],
          ],
          0.036,
          0.016,
          8,
          6,
        ),
        M4(),
        C.cuerno,
      ],
      [
        tubo(
          [
            [s * 0.24, 0.38, -0.02],
            [s * 0.2, 0.52, 0.02],
            [s * 0.22, 0.62, 0.05],
          ],
          0.028,
          0.012,
          5,
          6,
        ),
        M4(),
        C.cuerno,
      ],
    ]),
  ],
  corona: () => [
    [CIL(0.185, 0.17, 0.12, 18), M4(0, 0.15, -0.01, 0, 0.05), C.oro],
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * TAU;
      return [new T.ConeGeometry(0.055, 0.17, 4), M4(Math.sin(a) * 0.16, 0.28, Math.cos(a) * 0.16 - 0.01, a), C.oro];
    }),
    ...Array.from({ length: 4 }, (_, i) => [
      ESF(0.03, 7, 5),
      M4(Math.sin(i * 1.57 + 0.4) * 0.185, 0.15, Math.cos(i * 1.57 + 0.4) * 0.185),
      C.rojo,
    ]),
  ],
};
const CABEZAS = {
  cardo(gorro) {
    return junta([
      [ESF(0.155, 14, 12), M4(0, 0.005, 0.01, 0, 0, 0, 1, 1.08, 1), C.piel],
      [ESF(0.04, 9, 7), M4(0, -0.02, 0.172, 0, 0, 0, 1.15, 1, 1), '#a8843f'],
      ...par((s) => [
        [new T.ConeGeometry(0.06, 0.27, 6), M4(s * 0.225, 0.045, -0.03, 0, -0.25, -s * 1.12, 1, 1, 0.55), C.piel],
        [CAJA(0.105, 0.036, 0.05, 0.008), M4(s * 0.062, 0.058, 0.148, 0, 0, s * 0.32), C.barba],
        [ESF(0.02, 6, 5), M4(s * 0.056, 0.02, 0.148), '#101014'],
        [ESF(0.06, 9, 7), M4(s * 0.058, -0.082, 0.148, 0, 0, -s * 0.4, 1.35, 0.55, 0.7), C.barba],
        [ESF(0.075, 9, 7), M4(s * 0.12, -0.1, 0.03, 0, 0, 0, 0.7, 1.3, 1), C.barba],
      ]),
      /* barba: una sola masa que acaba en punta sobre el pecho */
      [ESF(0.135, 11, 8), M4(0, -0.17, 0.09, 0, 0, 0, 1.1, 0.95, 0.8), C.barba],
      [new T.ConeGeometry(0.135, 0.3, 9), M4(0, -0.33, 0.12, 0, PI - 0.12, 0, 1, 1, 0.7), C.barba],
      ...(GORROS[gorro] || GORROS.rojo)(),
    ]);
  },
  tira() {
    return junta([
      ...mascara(C.mascara, true),
      ...casco(C.acero),
      [CAJA(0.05, 0.05, 0.36, 0.012), M4(0, 0.268, -0.02), C.oxido],
      [
        tubo(
          [
            [0, -0.08, 0.2],
            [0.02, -0.17, 0.25],
            [0.03, -0.3, 0.2],
            [0.08, -0.42, 0.14],
          ],
          0.042,
          0.042,
          7,
          7,
        ),
        M4(),
        C.cuero,
      ],
      ...par((s) => [
        [
          tubo(
            [
              [s * 0.16, 0.08, 0],
              [s * 0.29, 0.15, 0],
              [s * 0.31, 0.3, 0],
              [s * 0.24, 0.45, 0],
            ],
            0.056,
            0.012,
          ),
          M4(),
          C.cuerno,
        ],
      ]),
    ]);
  },
  pala() {
    return junta([
      ...mascara(C.aceroO, false),
      [CIL(0.05, 0.065, 0.12, 10), M4(0, -0.13, 0.25, 0, PI / 2 + 0.5), C.acero],
      ...casco(C.azulO, 0.225),
      ...par((s) => [
        [
          tubo(
            [
              [s * 0.15, 0.13, 0.02],
              [s * 0.25, 0.17, 0.03],
              [s * 0.27, 0.3, 0.02],
            ],
            0.052,
            0.01,
            5,
          ),
          M4(),
          C.cuerno,
        ],
      ]),
    ]);
  },
  mortero() {
    return junta([...mascara('#8a6a3c', true), ...casco(C.crema, 0.24)]);
  },
  bruto() {
    return junta([
      ...mascara(C.oxido, true),
      ...casco(C.oxido, 0.2),
      [CAJA(0.06, 0.07, 0.4, 0.015), M4(0, 0.27, -0.015), C.acero],
      [CAJA(0.3, 0.05, 0.05, 0.012), M4(0, 0.105, 0.17), C.acero],
      ...par((s) => [
        [
          tubo(
            [
              [s * 0.15, 0.1, 0],
              [s * 0.33, 0.13, 0],
              [s * 0.4, 0.3, 0],
              [s * 0.33, 0.46, 0],
              [s * 0.35, 0.58, 0],
            ],
            0.074,
            0.01,
            9,
          ),
          M4(),
          C.cuerno,
        ],
      ]),
    ]);
  },
};

/* ── armas: apuntan a +z, la mano derecha en el origen ── */
const ARMAS = {
  lanza() {
    return junta([
      [CAJA(0.09, 0.13, 0.42, 0.02), M4(0, 0, 0), C.acero],
      [CIL(0.036, 0.036, 0.4, 9), M4(0, 0.01, 0.36, 0, PI / 2), C.aceroO],
      [CIL(0.066, 0.06, 0.18, 10), M4(0, 0.01, 0.51, 0, PI / 2), C.ascua],
      [CIL(0.075, 0.075, 0.2, 10), M4(0, -0.15, 0.1), C.oxido],
      [CAJA(0.07, 0.15, 0.32, 0.02), M4(0, -0.04, -0.34, 0, 0.12), C.madera],
    ]);
  },
  pala() {
    const s = new T.Shape();
    [
      [-0.17, 0],
      [0.17, 0],
      [0.18, 0.24],
      [0.09, 0.4],
      [0, 0.45],
      [-0.09, 0.4],
      [-0.18, 0.24],
    ].forEach((q, i) => (i ? s.lineTo(...q) : s.moveTo(...q)));
    return junta([
      [CIL(0.028, 0.028, 1.15, 7), M4(0, 0, 0.12, 0, PI / 2), C.madera],
      [new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }), M4(0, 0.02, 0.66, 0, PI / 2), C.acero],
      [new T.TorusGeometry(0.07, 0.024, 6, 10), M4(0, 0, -0.5, 0, PI / 2), C.aceroO],
    ]);
  },
  tubo() {
    return junta([
      [CIL(0.125, 0.105, 0.86, 12), M4(0, 0, 0.14, 0, PI / 2), C.aceroO],
      [CIL(0.158, 0.158, 0.13, 12), M4(0, 0, 0.53, 0, PI / 2), C.acero],
      [CIL(0.135, 0.135, 0.08, 12), M4(0, 0, 0.0, 0, PI / 2), C.oxido],
      [ESF(0.108, 10, 8), M4(0, 0, -0.29), C.aceroO],
    ]);
  },
  maza() {
    const p = [];
    for (const y of [-1, 1])
      for (const x of [-0.1, 0.1]) p.push([new T.ConeGeometry(0.045, 0.13, 5), M4(x, y * 0.33, 0.88, 0, y > 0 ? 0 : PI), C.crema]);
    for (const x of [-1, 1])
      for (const y of [-0.15, 0.15]) p.push([new T.ConeGeometry(0.045, 0.13, 5), M4(x * 0.25, y, 0.88, 0, 0, (-x * PI) / 2), C.crema]);
    return junta([
      [CIL(0.035, 0.035, 1.4, 8), M4(0, 0, 0.2, 0, PI / 2), C.madera],
      [CAJA(0.36, 0.52, 0.34, 0.03), M4(0, 0, 0.88), C.acero],
      ...[-0.17, 0.17].map((y) => [CAJA(0.4, 0.1, 0.38, 0.02), M4(0, y, 0.88), C.oxido]),
      ...p,
    ]);
  },
};

/**
 * Proporciones y colores de brazos y piernas. Medidas respecto al cuerpo base:
 * hom, cad: anchura de hombros y cadera · alto: largo de piernas · bra: largo de brazos · enc: espalda encorvada, en metros
 * g: grosor de [brazo, antebrazo, muslo, espinilla, mano, bota] · col: sus colores, en el mismo orden · cab: tamaño de la cabeza
 */
const BASE = { hom: 1, cad: 1, alto: 1, bra: 1, enc: 0, cab: 1.05, g: [1, 1, 1, 1, 1, 1] };
const forma = (o) => ({ ...BASE, ...o, col: o.col.map((c) => new T.Color(c)) });
const FORMAS = {
  cardo: forma({
    hom: 1.8,
    cad: 1.25,
    bra: 1.12,
    cab: 1.2,
    g: [1.75, 1.75, 1.4, 1.2, 1.7, 1.35],
    col: [C.piel, C.piel, C.negro, C.negro, C.guante, C.bota],
  }),
  tira: forma({ hom: 1.12, g: [1.15, 1.1, 1, 1, 1.1, 1.1], col: [C.azul, C.azul, C.pana, C.aceroO, C.guante, C.guante] }),
  pala: forma({
    hom: 1.02,
    bra: 1.08,
    enc: 0.17,
    g: [1, 0.92, 0.95, 0.85, 1.15, 1.05],
    col: [C.azulO, C.azulO, C.pana, C.venda, C.venda, C.bota],
  }),
  mortero: forma({
    hom: 1.5,
    cad: 1.6,
    alto: 0.78,
    bra: 0.98,
    g: [1.4, 1.3, 1.35, 1.25, 1.35, 1.25],
    col: [C.ocre, C.ocre, C.pana, C.cuero, C.guante, C.bota],
  }),
  bruto: forma({
    hom: 1.5,
    cad: 1.25,
    bra: 1.12,
    cab: 1,
    g: [1.4, 1.5, 1.25, 1.35, 1.5, 1.3],
    col: [C.granate, C.acero, C.pana, C.oxido, C.guante, C.acero],
  }),
};
FORMAS.vigia = FORMAS.tira;
/** Qué torso y cabeza lleva cada uno. */
const TRAJE = { cardo: 'cardo', tira: 'tira', vigia: 'tira', pala: 'pala', mortero: 'mortero', bruto: 'bruto' };

export { ARMAS, C, CABEZAS, FORMAS, GORROS, TORSOS, TRAJE, casco, cinturon, forma, jirones, junta, mascara, par, pinta, tela, tubo };
