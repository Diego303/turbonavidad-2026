/** Lo más lejos que se ha llegado en Riesgo de Nieve, una marca por dificultad. Lo que se lee se revisa, como en `guardado.js`. */
import { mem } from '../nucleo/util.js';
import { DIFICIL } from './riesgo.js';
import { NOCHES } from './travesuras.js';
import { quienVale } from './personajes.js';

const CLAVE = 'riesgo';
/**
 * `{ dif, per, m, v, n }`: la última dificultad y el último personaje elegidos, las marcas (`{ etapa, t }`), cuántas veces se ha vuelto a casa en cada una y hasta
 * qué noche está abierta.
 */
function marcas() {
  const q = mem.get(CLAVE, null),
    m = {},
    v = {};
  for (const k in DIFICIL) {
    if (Number.isInteger(q?.v?.[k]) && q.v[k] > 0) v[k] = q.v[k];
    const a = q?.m?.[k];
    if (Number.isInteger(a?.etapa) && a.etapa > 0 && Number.isFinite(a.t) && a.t >= 0) m[k] = { etapa: a.etapa, t: a.t };
  }
  return {
    dif: Object.hasOwn(DIFICIL, q?.dif ?? '') ? q.dif : 'media',
    per: quienVale(q?.per),
    m,
    v,
    n: Number.isInteger(q?.n) ? Math.min(NOCHES.length, Math.max(0, q.n)) : 0,
  };
}
/** Primero cuenta la etapa; dentro de la misma, haber aguantado más. */
const supera = (a, b) => !b || a.etapa > b.etapa || (a.etapa === b.etapa && a.t > b.t);
/** Apunta por dónde va la partida, si es lo más lejos que se ha llegado. Con travesuras no cuenta. */
function apuntaMarca(R) {
  if (R.tra?.length) return;
  const q = marcas();
  if (!supera(R, q.m[R.dif])) return;
  q.m[R.dif] = { etapa: R.etapa, t: R.t };
  mem.set(CLAVE, q);
}
/** Ha vuelto a casa. Devuelve la noche que se abre, si es que se abre alguna. */
function apuntaCasa(R) {
  if (R.tra?.length) return 0;
  const q = marcas(),
    sig = R.dif === 'dura' ? Math.min(NOCHES.length, (R.noche || 0) + 1) : 0,
    nueva = sig > q.n ? sig : 0;
  q.v[R.dif] = (q.v[R.dif] || 0) + 1;
  q.n = Math.max(q.n, sig);
  mem.set(CLAVE, q);
  return nueva;
}
/** Recuerda la dificultad y el personaje, y devuelve la marca que hay que superar. */
function eligeDif(dif, per) {
  const q = marcas();
  mem.set(CLAVE, { ...q, dif, per: quienVale(per ?? q.per) });
  return q.m[dif] || null;
}
/** La mejor de todas, para el título. */
const mejorMarca = () => Object.values(marcas().m).reduce((a, b) => (a && !supera(b, a) ? a : b), null);

export { apuntaCasa, apuntaMarca, eligeDif, marcas, mejorMarca, supera };
