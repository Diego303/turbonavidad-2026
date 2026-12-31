/**
 * El cuaderno de Cardo: qué se ha visto ya en Riesgo de Nieve. Solo guarda las claves; los textos y dibujos, en `ui/fichas.js`.
 * Claves: `o.` objeto o habilidad de la X, `e.` enemigo, `l.` élite, `j.` jefe, `p.` pacto, `r.` remate y `h.` personaje.
 */
import { mem } from '../nucleo/util.js';

const CLAVE = 'cuaderno';
let V = null;
const lee = () => {
  if (V) return V;
  const q = mem.get(CLAVE, null);
  return (V = new Set(Array.isArray(q) ? q.filter((k) => /^[oeljprh]\.[a-zA-Z]+$/.test(k)) : []));
};
/** Apunta algo la primera vez que se ve. true si es nuevo. */
function ve(k) {
  if (lee().has(k)) return false;
  V.add(k);
  mem.set(CLAVE, [...V]);
  return true;
}
const sabe = (k) => lee().has(k);
/** Vuelve a leer lo guardado. Para las pruebas. */
const olvidaV = () => (V = null);

export { olvidaV, sabe, ve };
