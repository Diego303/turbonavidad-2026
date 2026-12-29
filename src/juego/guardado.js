/** Partida en curso: lo justo para seguir otro día. Lo que se lee se revisa: puede venir de otra versión o tocado a mano. */
import { mem } from '../nucleo/util.js';
import { MEJORAS } from './mejoras.js';
import { NIVELES } from './niveles.js';
import { OBJETOS } from './objetos.js';
import { RUTAS } from './rutas.js';

const CLAVE = 'curso';
/** `fase`: hasta dónde se ha llegado con Krampus. `pend`: mejoras que quedan por elegir, si el nivel ya está ganado; 3, si solo falta elegir camino. `pag`: último nivel cobrado en galletas. */
const guarda = (run, pend = 0) =>
  mem.set(CLAVE, {
    v: 1,
    niv: run.niv,
    sem: run.sem,
    mej: run.mej,
    objetos: run.objetos || [],
    ruta: run.ruta,
    pag: run.pag,
    fase: run.fase,
    pend,
  });
const borra = () => mem.set(CLAVE, null);
/** Devuelve `{ run, pend }`, o null si no hay nada que continuar. */
function recupera() {
  const q = mem.get(CLAVE, null);
  if (!q || q.v !== 1 || !Number.isInteger(q.niv) || q.niv < 1 || q.niv > NIVELES.length || !Number.isInteger(q.sem)) return null;
  const mej = {};
  for (const k in MEJORAS) {
    const n = q.mej?.[k];
    if (Number.isInteger(n) && n > 0) mej[k] = Math.min(n, MEJORAS[k].max);
  }
  const objetos = Array.isArray(q.objetos) ? q.objetos.filter((k) => Object.hasOwn(OBJETOS, k)) : [],
    pend = q.niv < NIVELES.length && [1, 2, 3].includes(q.pend) ? q.pend : 0;
  const run = { niv: q.niv, sem: q.sem, mej, objetos };
  if (Object.hasOwn(RUTAS, q.ruta ?? '')) run.ruta = q.ruta;
  if (Number.isInteger(q.pag)) run.pag = q.pag;
  if (q.fase === 2 || q.fase === 3) run.fase = q.fase;
  return { run, pend };
}

export { borra, guarda, recupera };
