/** Entre nivel y nivel se elige entre dos caminos: cada uno cambia algo del siguiente y paga distinto. También el reto del día. */
import { rng } from '../nucleo/util.js';
import { MEJORAS, ofrece } from './mejoras.js';
import { NIVELES } from './niveles.js';

/** Lo que cambia lo aplica `nivel()`: en, cad, oido y bast. Lo que paga: galletas, doble (dos mejoras) u objeto. */
const RUTAS = {
  bosque: { n: 'Por el bosque', d: 'Tres guardias menos', en: -3, galletas: 1 },
  noche: { n: 'De madrugada', d: 'Los guardias tardan más en disparar', cad: 1.15, galletas: 1 },
  mayor: { n: 'Por la calle mayor', d: 'Tres guardias más', en: 3, doble: true },
  tiro: { n: 'Por el campo de tiro', d: 'Los guardias disparan más a menudo', cad: 0.85, galletas: 4 },
  hielo: { n: 'Por el lago helado', d: 'Te oyen al doble de distancia', oido: 2, objeto: true },
  puente: { n: 'Por el puente viejo', d: 'Pierdes un bastón por el camino', bast: -1, galletas: 3 },
};
const FACILES = ['bosque', 'noche'];
/** Una tranquila y otra que paga mejor. Misma partida y mismo nivel, mismas dos. */
function cruce(run) {
  const r = rng(run.sem + run.niv * 4111 + 77),
    dif = Object.keys(RUTAS).filter((k) => !FACILES.includes(k));
  return [FACILES[(r() * FACILES.length) | 0], dif[(r() * dif.length) | 0]];
}
/** Qué paga, en texto. */
const paga = (q) =>
  q.doble ? 'Eliges dos mejoras' : q.objeto ? 'Un objeto al terminar' : `${q.galletas} ${q.galletas > 1 ? 'galletas' : 'galleta'} más`;

/** El reto de un día: mismo nivel, mapa, camino y mejoras para todo el mundo. */
function retoDe(f = new Date()) {
  const dia = f.getFullYear() * 10000 + (f.getMonth() + 1) * 100 + f.getDate(),
    r = rng(dia),
    niv = 2 + ((r() * (NIVELES.length - 2)) | 0),
    mej = {};
  for (let i = 0; i < 2 + niv / 3; i++) {
    const [k] = ofrece(mej, 1, r);
    mej[k] = (mej[k] || 0) + 1;
  }
  return { reto: dia, niv, sem: dia % 1e6, mej, ruta: cruce({ sem: dia, niv })[1], objetos: [] };
}
const listaMej = (mej) => Object.keys(mej).map((k) => MEJORAS[k].n + (mej[k] > 1 ? ' ×' + mej[k] : ''));

export { RUTAS, cruce, listaMej, paga, retoDe };
