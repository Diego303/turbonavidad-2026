/** Lo más lejos que se ha llegado en Riesgo de Nieve, una marca por dificultad. Lo que se lee se revisa, como en `guardado.js`. */
import { mem } from '../nucleo/util.js';
import { DIFICIL } from './riesgo.js';

const CLAVE = 'riesgo';
/** `{ dif, m }`: la última dificultad elegida y las marcas, `{ etapa, t }`. */
function marcas() {
  const q = mem.get(CLAVE, null),
    m = {};
  for (const k in DIFICIL) {
    const v = q?.m?.[k];
    if (Number.isInteger(v?.etapa) && v.etapa > 0 && Number.isFinite(v.t) && v.t >= 0) m[k] = { etapa: v.etapa, t: v.t };
  }
  return { dif: Object.hasOwn(DIFICIL, q?.dif ?? '') ? q.dif : 'media', m };
}
/** Primero cuenta la etapa; dentro de la misma, haber aguantado más. */
const supera = (a, b) => !b || a.etapa > b.etapa || (a.etapa === b.etapa && a.t > b.t);
/** Apunta por dónde va la partida, si es lo más lejos que se ha llegado. */
function apuntaMarca(R) {
  const q = marcas();
  if (!supera(R, q.m[R.dif])) return;
  q.m[R.dif] = { etapa: R.etapa, t: R.t };
  mem.set(CLAVE, q);
}
/** Recuerda la dificultad y devuelve la marca que hay que superar. */
function eligeDif(dif) {
  const q = marcas();
  mem.set(CLAVE, { ...q, dif });
  return q.m[dif] || null;
}
/** La mejor de todas, para el título. */
const mejorMarca = () => Object.values(marcas().m).reduce((a, b) => (a && !supera(b, a) ? a : b), null);

export { apuntaMarca, eligeDif, marcas, mejorMarca, supera };
