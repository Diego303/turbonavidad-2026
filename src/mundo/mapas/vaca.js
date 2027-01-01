/** La vaca. Mira a +z, mide 1,3 m a la cruz y lleva la cabeza aparte, para que la mueva quien la use. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { rng } from '../../nucleo/util.js';
import { mancha, masa, tubo } from '../../actores/modelo.js';

const PI = Math.PI,
  ROSA = '#f0a9a4',
  CUERNO = '#e9dcc0',
  /** Pelo y manchas. */
  PELO = [
    ['#fbf8f0', '#2b2830'],
    ['#fbf8f0', '#8a4a30'],
    ['#c98a58', '#fbf0dc'],
  ],
  /** Dónde va el cuello respecto a los pies. */
  CUELLO = [0, 1.22, 0.72];

/** `v`: cuál de los tres pelos. `casco`: de paseo espacial. `todo`: de un solo color, como una estatua. Devuelve [cuerpo, cabeza]. */
function vaca(sem = 1, { v = 0, casco = false, todo } = {}) {
  const r = rng(sem),
    [a, b] = todo ? ['#fff', '#fff'] : PELO[v % 3],
    t = (c) => (todo ? '#fff' : c),
    rosa = t(ROSA),
    L = new Lote(),
    C = new Lote(),
    /* todo lo redondo se levanta de pie y se tumba hacia delante */
    TUMBA = (x, y, z, g = 0) => M4(x, y, z, 0, PI / 2 + g);
  if (todo) for (const q of [L, C]) q.add = (g, m) => Lote.prototype.add.call(q, g, m, todo);
  const lomo = [
    [-0.92, 0.05, 0.06, 0, -0.16],
    [-0.89, 0.2, 0.23, 0, -0.14],
    [-0.7, 0.36, 0.37, 0, -0.07],
    [-0.3, 0.42, 0.43, 0, 0.02],
    [0.12, 0.43, 0.45, 0, 0.04],
    [0.46, 0.37, 0.43, 0, -0.01],
    [0.72, 0.29, 0.37, 0, -0.1],
    [0.86, 0.17, 0.24, 0, -0.15],
    [0.9, 0.04, 0.06, 0, -0.17],
  ];
  L.add(masa(lomo, { n: 18, sub: 2, col: a }), TUMBA(0, 0.98, 0));
  if (!todo)
    for (const [g, y, R] of [
      [3.3, 0.38, 0.3],
      [2.2, -0.3, 0.34],
      [4.3, -0.05, 0.27],
      [3.9, -0.62, 0.24],
      [1.5, 0.42, 0.2],
    ])
      L.add(mancha(lomo, g + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.2, R * (0.85 + r() * 0.3), r), TUMBA(0, 0.98, 0), b);
  for (const [x, z, k] of [
    [-0.24, 0.52, 1],
    [0.24, 0.52, 1],
    [-0.25, -0.62, 1.18],
    [0.25, -0.62, 1.18],
  ])
    L.add(
      masa(
        [
          [0, 0.1, 0.12, 0, 0.015],
          [0.13, 0.085, 0.095],
          [0.15, 0.066, 0.07],
          [0.34, 0.064, 0.07, 0, 0.01 * (k - 1) * 8],
          [0.44, 0.085, 0.095, 0, (k - 1) * 0.16],
          [0.7, 0.125 * k, 0.16 * k],
          [0.9, 0.1, 0.13],
        ],
        { n: 9, sub: 1, col: (n, y) => (y < 0.14 ? t('#3a3036') : a) },
      ),
      M4(x, 0, z),
    );
  L.add(ESF(0.23, 10, 7), M4(0, 0.6, -0.36, 0, 0, 0, 1, 0.78, 1.1), rosa);
  for (const x of [-0.09, 0.09]) for (const z of [-0.44, -0.28]) L.add(CIL(0.034, 0.024, 0.13, 5), M4(x, 0.42, z), rosa);
  L.add(
    tubo(
      [
        [0, 1.16, -0.88],
        [0.02, 1.12, -1.04],
        [0.05, 0.8, -1.08],
        [0.02, 0.56, -1.0],
      ],
      0.04,
      0.022,
      7,
      5,
    ),
    M4(),
    a,
  ).add(ESF(0.085, 7, 5), M4(0.02, 0.46, -0.99, 0, 0.2, 0, 1, 1.9, 1), b);

  /* cabeza, con el cero en el cuello: cuello corto y caído, cara larga y un morro enorme */
  C.add(
    masa(
      [
        [-0.28, 0.2, 0.28, 0, 0.02],
        [0, 0.19, 0.25],
        [0.24, 0.165, 0.2],
        [0.34, 0.1, 0.13],
      ],
      { n: 12, sub: 1, col: a },
    ),
    TUMBA(0, 0.02, 0.06, -0.45),
  ).add(
    masa(
      [
        [-0.04, 0.05, 0.05],
        [0, 0.17, 0.16],
        [0.12, 0.225, 0.215],
        [0.28, 0.215, 0.2],
        [0.44, 0.165, 0.165, 0, 0.01],
        [0.54, 0.175, 0.155, 0, 0.02],
        [0.66, 0.205, 0.165, 0, 0.03],
        [0.76, 0.17, 0.125, 0, 0.03],
        [0.79, 0.05, 0.04, 0, 0.03],
      ],
      /* lucero claro por el medio de la cara y el morro rosa */
      { n: 14, sub: 2, col: (n, y) => (y > 0.5 ? rosa : Math.cos(n) < -0.82 || y > 0.42 ? (v === 2 ? b : a) : v === 2 ? a : b) },
    ),
    TUMBA(0, 0.3, 0.2, 0.42),
  );
  for (const s of [-1, 1]) {
    C.add(ESF(0.034, 6, 5), M4(s * 0.085, 0.13, 0.87, 0, 0, s * 0.4, 1, 1.5, 0.7), t('#7a3f44'))
      .add(ESF(0.085, 9, 7), M4(s * 0.15, 0.36, 0.47, s * 0.5, 0, 0, 0.9, 1.1, 0.7), t('#ffffff'))
      .add(ESF(0.045, 7, 5), M4(s * 0.17, 0.345, 0.525, s * 0.5, 0, 0, 0.9, 1.2, 0.6), t('#15121c'))
      /* párpado a media asta: una vaca nunca tiene prisa */
      .add(ESF(0.095, 9, 5), M4(s * 0.15, 0.4, 0.46, s * 0.5, 0.5, 0, 0.95, 0.72, 0.8), v === 2 ? a : b)
      .add(
        masa(
          [
            [0, 0.03, 0.02],
            [0.1, 0.085, 0.03, 0, 0.01],
            [0.2, 0.08, 0.025],
            [0.32, 0.01, 0.01],
          ],
          { n: 8, sub: 1, col: s > 0 ? b : a },
        ),
        M4(s * 0.18, 0.4, 0.26, s * 0.25, 0.2, s * -1.75),
      )
      .add(
        tubo(
          [
            [s * 0.1, 0.48, 0.28],
            [s * 0.22, 0.56, 0.27],
            [s * 0.27, 0.68, 0.3],
            [s * 0.22, 0.78, 0.34],
          ],
          0.05,
          0.008,
          6,
          6,
        ),
        M4(),
        t(CUERNO),
      );
  }
  /* flequillo */
  for (let i = 0; i < 5; i++)
    C.add(
      new T.ConeGeometry(0.045, 0.17, 4),
      M4((i - 2) * 0.045, 0.47, 0.37 - Math.abs(i - 2) * 0.02, 0, 2.5, (i - 2) * 0.25),
      v === 2 ? b : a,
    );
  if (casco) {
    /* la pecera, insinuada: tres aros y un brillo. Transparente de verdad no se leería */
    const aro = (R) => new T.TorusGeometry(R, 0.022, 5, 22);
    C.add(new T.TorusGeometry(0.34, 0.07, 7, 18), M4(0, -0.06, 0.12, 0, PI / 2 - 0.5), '#e4e7ee')
      .add(aro(0.66), M4(0, 0.3, 0.38), '#d5f2ff')
      .add(aro(0.66), M4(0, 0.3, 0.38, PI / 2), '#d5f2ff')
      .add(CIL(0.012, 0.012, 0.34, 4), M4(0, 1.1, 0.38), '#8d93a5')
      .add(ESF(0.06, 7, 5), M4(0, 1.3, 0.38), '#ff6a4a');
    L.add(CAJA(0.6, 0.34, 0.7, 0.1), M4(0, 1.56, -0.1), '#e4e7ee');
    for (const s of [-1, 1]) L.add(CIL(0.12, 0.12, 0.62, 9), M4(s * 0.17, 1.78, -0.1, 0, PI / 2), '#f0a03c');
  } else
    C.add(new T.TorusGeometry(0.235, 0.035, 5, 14), M4(0, 0.0, 0.1, 0, PI / 2 - 0.45, 0, 1, 1.2, 1), t('#a8402c')).add(
      masa(
        [
          [0, 0.09, 0.09],
          [0.03, 0.085, 0.085],
          [0.13, 0.06, 0.06],
          [0.16, 0.02, 0.02],
        ],
        { n: 9, sub: 1, col: t('#e8b23a') },
      ),
      M4(0, -0.38, 0.24),
    );
  return [L.geo(), C.geo()];
}

export { CUELLO, vaca };
