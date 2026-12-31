/** Quién ha hecho el daño en Riesgo de Nieve: de qué golpe sale cada uno y cómo se llama en las barras del final. */
import { PERSONAJES } from './personajes.js';
import { BOTIN, colBotin, icoBotin } from './botin.js';

const ico = (i) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${i}</svg>`;
const TRACA = '<path d="M12 14h9v20h-9zM22 17h8v17h-8z" fill="#e2323a"/><path d="M16 14q0-8 8-9M26 17q1-6 7-7" fill="none"/>';
/** Lo que no es un objeto. */
const FUENTE = {
  pata: {
    n: 'Patada',
    i: '<path d="M10 4h12v17l11 5q3 2 2 8H10z" fill="#8a5a34"/><path d="M10 34h25M10 10h12" fill="none" stroke-width="4"/>',
  },
  palo: { n: 'Bastón', i: BOTIN.baston.i },
  garra: { n: 'Garra', i: PERSONAJES.skup.hab.pata.i },
  escupe: { n: 'Escupitajo', i: PERSONAJES.skup.hab.b0.i },
  veneno: { n: 'Veneno', i: PERSONAJES.skup.pasiva.i },
  aguja: { n: 'Agujas', i: PERSONAJES.chupon.hab.b0.i },
  muerde: { n: 'Mordisco', i: PERSONAJES.chupon.hab.pata.i },
  sangre: { n: 'Sangrado', i: '<path d="M20 4q12 15 12 22a12 12 0 0 1-24 0q0-7 12-22z" fill="#e0202c"/>' },
  desgarro: { n: 'Desgarro', i: PERSONAJES.chupon.hab.gancho.i },
  sierra: { n: 'Banquete', i: PERSONAJES.chupon.hab.lento.i },
  moneda: { n: 'Calderilla', i: PERSONAJES.tragaperras.hab.b0.i },
  bolsa: { n: 'Riñonazo', i: PERSONAJES.tragaperras.hab.pata.i },
  cobro: { n: '¡Lo mío es mío!', i: PERSONAJES.tragaperras.hab.lento.i },
  oca: { n: 'Ocas lanzadas', i: PERSONAJES.ocas.hab.b0.i },
  pico: { n: 'Picotazos', i: PERSONAJES.ocas.pasiva.i },
  garrota: { n: 'Garrotazo', i: PERSONAJES.ocas.hab.pata.i },
  uve: { n: 'Silbido', i: PERSONAJES.ocas.hab.lento.i },
  culo: {
    n: 'Culetazo de La Jefa',
    i: '<path d="M20 3v11" fill="none" stroke-width="4"/><path d="m13 11 7 8 7-8z" fill="#c9252c"/><path d="M6 27q0-9 14-9t14 9q0 6-14 6T6 27z" fill="#fff"/><path d="M4 37h32M9 33l-4-3M31 33l4-3" fill="none" stroke-width="3"/>',
  },
  puño: {
    n: 'Puñetazo',
    i: '<path d="M8 15q0-6 6-6h12q7 0 7 7v8q0 8-9 8H15q-7 0-7-7z" fill="#e8ac86"/><path d="M15 9v9M21 9v9M27 10v8" fill="none"/>',
  },
  lanza: { n: 'Lanzabrasas', i: '<path d="M20 36q-13-3-10-15 2-5 6-7 0 5 3 6 0-10 6-16 0 9 5 14 5 14-10 18z" fill="#ff7a1a"/>' },
  vuelta: {
    n: 'Brasas devueltas',
    i: '<path d="M8 14h17a8 8 0 0 1 0 16H13" fill="none" stroke-width="5"/><path d="m15 6-9 8 9 8z" fill="#5fd07f"/>',
  },
  petardo: { n: 'Petardos', i: TRACA },
  petardero: { n: 'Petarderos', i: TRACA },
  cajon: { n: 'Cajones', i: '<path d="M7 9h26v24H7z" fill="#a8763e"/><path d="m7 9 26 24M33 9 7 33" fill="none"/>' },
  gancho: {
    n: 'Gancho',
    i: '<path d="M20 4v14a8 8 0 1 0 8 8" fill="none" stroke-width="5"/><path d="M20 4v5" fill="none" stroke-width="9"/>',
  },
  loca: { n: 'Habilidad de la X', i: '<path d="m20 3 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffb52e"/>' },
  choque: {
    n: 'Jefes contra la pared',
    i: '<path d="M6 8h28v24H6z" fill="#9aa3b5"/><path d="M6 16h28M6 24h28M20 8v8M13 16v8M27 16v8M20 24v8" fill="none"/>',
  },
};
const GOLPE = {
  patada: 'pata',
  pared: 'pata',
  domino: 'pata',
  torre: 'pata',
  baston: 'palo',
  escupe: 'escupe',
  aguja: 'aguja',
  sierra: 'sierra',
  moneda: 'moneda',
  cobro: 'cobro',
  oca: 'oca',
  uve: 'uve',
  culo: 'culo',
  puño: 'puño',
  bola: 'lanza',
  brasa: 'vuelta',
  boom: 'petardo',
  objeto: 'cajon',
  duende: 'becario',
  rebote: 'caramelo',
  nevada: 'nevada',
};
/** De quién es un golpe a `m`. El de cerca, y lo que venga de él, lleva el nombre que le da cada personaje. Un cuerpo que arrastra el gancho también cuenta como dominó, y en la cabeza dan el bastón y las brasas. */
const deGolpe = (J, m, como) =>
  como === 'domino' && J.gancho.est === 'trae'
    ? 'gancho'
    : como === 'cabeza'
      ? GOLPE[m.por?.k] || 'palo'
      : GOLPE[como] === 'pata'
        ? J.per.d.golpe.de
        : GOLPE[como] || 'loca';
/** Los `n` que más han pegado, de más a menos, y el resto junto: [{ k, n, i, c, d, p }]. `p` es sobre el primero. */
function reparto(por, n = 7) {
  const l = Object.entries(por)
      .filter(([, d]) => d >= 1)
      .sort((a, b) => b[1] - a[1]),
    o = l.slice(0, n).map(([k, d]) => ({
      k,
      n: (FUENTE[k] || BOTIN[k]).n,
      i: FUENTE[k] ? ico(FUENTE[k].i) : icoBotin(k),
      c: FUENTE[k] ? '#fff2cf' : colBotin(k),
      d,
      p: d / l[0][1],
    })),
    resto = l.slice(n).reduce((s, [, d]) => s + d, 0);
  if (resto) o.push({ k: '', n: 'Lo demás', i: '', c: '#d8d4c8', d: resto, p: Math.min(1, resto / l[0][1]) });
  return o;
}

export { FUENTE, deGolpe, reparto };
