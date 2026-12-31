/** La vaca. Mira a +z, mide 1,3 m a la cruz y lleva la cabeza aparte, para que la mueva quien la use. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { rng } from '../../nucleo/util.js';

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
    [a, b] = PELO[v % 3],
    L = new Lote(),
    C = new Lote();
  if (todo) for (const q of [L, C]) q.add = (g, m) => Lote.prototype.add.call(q, g, m, todo);
  L.add(CAJA(0.86, 0.82, 1.62, 0.3), M4(0, 1, 0), a).add(CAJA(0.7, 0.4, 0.6, 0.18), M4(0, 1.26, 0.5), a);
  /* manchas: discos hundidos en el lomo y los costados */
  for (const [x, y, z, sx, sy, sz] of [
    [0.36, 1.12, -0.42, 0.22, 0.52, 0.62],
    [-0.38, 1, 0.12, 0.2, 0.56, 0.5],
    [0.38, 0.92, 0.42, 0.18, 0.4, 0.38],
    [-0.36, 1.2, -0.6, 0.2, 0.4, 0.34],
    [0.06, 1.34, -0.1, 0.5, 0.2, 0.46],
  ])
    L.add(ESF(0.5, 9, 7), M4(x, y, z + (r() - 0.5) * 0.16, 0, 0, 0, sx * 2, sy * (0.8 + r() * 0.4), sz * 1.5), b);
  for (const [x, z] of [
    [-0.27, 0.58],
    [0.27, 0.58],
    [-0.27, -0.6],
    [0.27, -0.6],
  ])
    L.add(CIL(0.13, 0.1, 0.66, 8), M4(x, 0.42, z), a).add(CIL(0.115, 0.14, 0.16, 8), M4(x, 0.08, z), '#3a3036');
  L.add(ESF(0.24, 9, 7), M4(0, 0.62, -0.34, 0, 0, 0, 1, 0.75, 1), ROSA);
  for (const x of [-0.09, 0.09]) L.add(CIL(0.035, 0.03, 0.14, 5), M4(x, 0.44, -0.34), ROSA);
  L.add(CIL(0.03, 0.045, 0.72, 5), M4(0, 0.98, -0.88, 0, 0.16), a).add(ESF(0.1, 7, 5), M4(0, 0.6, -0.94, 0, 0, 0, 1, 1.5, 1), b);

  /* cabeza, con el cero en el cuello */
  C.add(CAJA(0.4, 0.46, 0.5, 0.15), M4(0, 0.02, 0.08, 0, 0.5), a)
    .add(CAJA(0.46, 0.46, 0.5, 0.16), M4(0, 0.2, 0.38), a)
    .add(CAJA(0.42, 0.28, 0.3, 0.12), M4(0, 0.09, 0.68), ROSA)
    .add(ESF(0.2, 8, 6), M4(0.15, 0.3, 0.44, 0, 0, 0, 0.7, 1, 1), b);
  for (const s of [-1, 1]) {
    C.add(ESF(0.032, 6, 5), M4(s * 0.09, 0.12, 0.825, 0, 0, 0, 1, 1.3, 0.6), '#7a3f44')
      .add(ESF(0.072, 8, 6), M4(s * 0.17, 0.3, 0.6, 0, 0, 0, 0.7, 1.15, 0.6), '#ffffff')
      .add(ESF(0.045, 7, 5), M4(s * 0.175, 0.29, 0.645, 0, 0, 0, 0.7, 1.15, 0.6), '#15121c')
      .add(ESF(0.15, 8, 6), M4(s * 0.33, 0.3, 0.3, 0, 0, s * -0.35, 1.25, 0.6, 0.4), s > 0 ? b : a)
      .add(CIL(0.02, 0.055, 0.22, 6), M4(s * 0.17, 0.48, 0.3, 0, 0, s * -0.5), CUERNO);
  }
  if (casco) {
    /* la pecera, insinuada: tres aros y un brillo. Transparente de verdad no se leería */
    const aro = (R) => new T.TorusGeometry(R, 0.022, 5, 22);
    C.add(new T.TorusGeometry(0.34, 0.07, 7, 18), M4(0, -0.06, 0.12, 0, PI / 2 - 0.5), '#e4e7ee')
      .add(aro(0.62), M4(0, 0.24, 0.36), '#d5f2ff')
      .add(aro(0.62), M4(0, 0.24, 0.36, PI / 2), '#d5f2ff')
      .add(CIL(0.012, 0.012, 0.34, 4), M4(0, 1, 0.36), '#8d93a5')
      .add(ESF(0.06, 7, 5), M4(0, 1.2, 0.36), '#ff6a4a');
    L.add(CAJA(0.6, 0.34, 0.7, 0.1), M4(0, 1.6, -0.1), '#e4e7ee');
    for (const s of [-1, 1]) L.add(CIL(0.12, 0.12, 0.62, 9), M4(s * 0.17, 1.82, -0.1, 0, PI / 2), '#f0a03c');
  } else
    C.add(new T.TorusGeometry(0.27, 0.035, 5, 14), M4(0, -0.02, 0.1, 0, PI / 2 - 0.6), '#a8402c').add(
      CIL(0.05, 0.1, 0.16, 8),
      M4(0, -0.26, 0.28),
      '#e8b23a',
    );
  return [L.geo(), C.geo()];
}

export { CUELLO, vaca };
