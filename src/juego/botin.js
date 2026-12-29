/**
 * Los 25 objetos de Riesgo de Nieve. Todos se acumulan: `d` dice lo que hace uno y `s`, lo que añade cada copia. `r`: rareza. `i`: icono.
 * Aquí solo están el nombre, el dibujo y el reparto. Lo que cambia un número fijo está en `Riesgo.stats`; lo que salta al pegar, en `efectos.js`.
 */
import { LOCAS, icoLoca } from './ruleta.js';

const RAREZA = [
  { n: 'Normal', c: '#fffdf4' },
  { n: 'Raro', c: '#5fd07f' },
  { n: 'Legendario', c: '#ff5a4a' },
];
const B = (r, n, d, s, i) => ({ r, n, d, s, i });
const BOTIN = {
  jengibre: B(
    0,
    'Galleta de jengibre',
    '+25 de vida máxima',
    '+25',
    '<circle cx="20" cy="12" r="7" fill="#c98a4b"/><path d="M8 20h24M20 19v9l-7 8M20 28l7 8" stroke="#c98a4b" stroke-width="7" fill="none"/><path d="M17 11h.1M23 11h.1M20 22h.1M20 27h.1"/>',
  ),
  polvoron: B(
    0,
    'Polvorón',
    '+10 % de daño',
    '+10 %',
    '<path d="M4 20 12 13v14zM36 20l-8-7v14z" fill="#fff"/><rect x="11" y="11" width="18" height="18" rx="3" fill="#f0c27b"/>',
  ),
  cafe: B(
    0,
    'Café con leche',
    'Atacas un 15 % más rápido',
    '+15 %',
    '<path d="M7 14h20v14q0 6-7 6h-6q-7 0-7-6z" fill="#fff"/><path d="M27 18h6v9h-6M13 9q-2-3 0-6M20 9q-2-3 0-6" fill="none"/><path d="M8 18h18" stroke="#8a5a2a" stroke-width="5"/>',
  ),
  zapas: B(
    0,
    'Zapatillas de lana',
    '+12 % de velocidad',
    '+12 %',
    '<path d="M5 14q8 0 10 6l16 3q5 2 4 9H5z" fill="#5b7cff"/><circle cx="10" cy="14" r="5" fill="#fff"/>',
  ),
  boton: B(
    0,
    'Ojo de botón',
    '10 % de golpe crítico, el doble de daño',
    '+10 %',
    '<circle cx="20" cy="20" r="14" fill="#2b2636"/><path d="M15 15h.1M25 15h.1M15 25h.1M25 25h.1" stroke="#fff" stroke-width="5"/>',
  ),
  cerilla: B(
    0,
    'Cerilla',
    '15 % de prender al golpear',
    '+15 %',
    '<path d="M12 36 23 17" stroke="#d9a05a" stroke-width="5"/><path d="M24 20q-8-5 1-16 9 9 5 15-3 3-6 1z" fill="#ff7a1a"/>',
  ),
  caldo: B(
    0,
    'Caldo de la abuela',
    'Si no te pegan en 5 s, recuperas 4 de vida por segundo',
    '+4',
    '<path d="M5 18h30q0 15-15 15T5 18z" fill="#e2323a"/><path d="M7 18q13-8 26 0z" fill="#ffd21f"/><path d="M13 10q-2-3 0-6M21 9q-2-3 0-6" fill="none"/>',
  ),
  tirita: B(
    0,
    'Tirita con dibujos',
    '12 % de que un golpe no cuente',
    'cada vez menos',
    '<path d="m7 25 18-18q8 0 8 8L15 33q-8 0-8-8z" fill="#ffc79a"/><path d="m16 16 8 8" stroke-width="7" stroke="#fff"/>',
  ),
  baston: B(
    0,
    'Bastón de repuesto',
    'Llevas un bastón más',
    '+1',
    '<path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke-width="9"/><path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#fff" stroke-width="5"/><path d="M14 32v-4M14 22v-4M24 9l3 2" stroke="#e2323a" stroke-width="5"/>',
  ),
  cazuela: B(
    0,
    'Cazuela de sombrero',
    'Cada golpe te quita 4 menos',
    '-4',
    '<path d="M7 13h26v12q0 8-8 8H15q-8 0-8-8z" fill="#9aa3b5"/><path d="M33 17h5M7 17H2M5 13h30" fill="none" stroke-width="4"/>',
  ),
  hucha: B(
    0,
    'Hucha',
    '+15 % de galletas',
    '+15 %',
    '<path d="M6 21q0-10 13-10 13 0 14 10 0 5-4 8v5h-5v-3h-9v3h-5v-5q-4-3-4-8z" fill="#ff9dbb"/><path d="M15 15h8M29 19h.1" fill="none"/>',
  ),
  espumillon: B(
    0,
    'Espumillón',
    '10 % de aturdir al golpear',
    '+10 %',
    '<path d="M5 12q8 14 15 6t15 6q-3 12-12 6T5 32" fill="none" stroke-width="8"/><path d="M5 12q8 14 15 6t15 6q-3 12-12 6T5 32" fill="none" stroke="#ffd21f" stroke-width="4"/>',
  ),
  villancico: B(
    1,
    'Villancico pegadizo',
    '25 % de que el golpe salte a 3 enemigos cercanos',
    '+2 enemigos',
    '<path d="M14 30V9l17-4v21" fill="none" stroke-width="4"/><ellipse cx="10" cy="31" rx="5" ry="4" fill="#5fd07f"/><ellipse cx="27" cy="27" rx="5" ry="4" fill="#5fd07f"/>',
  ),
  cohete: B(
    1,
    'Cohete de feria',
    '12 % de lanzar un cohete buscador (300 %)',
    '+150 %',
    '<path d="M20 3q8 8 6 21H14Q12 11 20 3z" fill="#e2323a"/><path d="m14 18-6 8h6M26 18l6 8h-6" fill="#ffd21f"/><path d="M17 28q3 10 6 0z" fill="#ff9a2e"/>',
  ),
  ponche: B(
    1,
    'Ponche casero',
    'Cada golpe te cura 2',
    '+2',
    '<path d="M6 14h28q-2 16-14 16T6 14z" fill="#ff7a7a"/><path d="M20 30v5M12 36h16" fill="none"/><path d="M20 24q-6-4-3-7 2-1 3 1 1-2 3-1 3 3-3 7z" fill="#fff"/>',
  ),
  carbon: B(
    1,
    'Carbón al rojo',
    'Al caer un enemigo, explota (250 %)',
    '+150 % y más radio',
    '<path d="M8 27 13 13l12-3 8 10-4 12H14z" fill="#2b2636"/><path d="m15 25 4-6 3 4 4-6" fill="none" stroke="#ff6a1a" stroke-width="4"/>',
  ),
  pluma: B(
    1,
    'Pluma de ganso',
    'Una finta más seguida',
    '+1',
    '<path d="M7 35Q8 12 33 5q0 24-21 23z" fill="#fff"/><path d="M7 35 25 14" fill="none"/>',
  ),
  elastico: B(
    1,
    'Cuerda elástica',
    'El gancho recarga un 25 % antes y hace 200 % de daño',
    '+150 %',
    '<path d="M8 6q24 4 12 10T10 24q8 6 20 0" fill="none" stroke-width="7"/><path d="M8 6q24 4 12 10T10 24q8 6 20 0" fill="none" stroke="#e0b06c" stroke-width="3.5"/><path d="M30 24v7a4 4 0 0 1-8 0" fill="none"/>',
  ),
  arena: B(
    1,
    'Reloj de arena',
    '+1 s de tiempo lento y recarga antes',
    '+1 s',
    '<path d="M10 5h20M10 35h20M12 5q0 10 8 15-8 5-8 15h16q0-10-8-15 8-5 8-15z" fill="#bfe6fa"/><path d="M15 32q5-6 10 0z" fill="#ffd21f"/>',
  ),
  azucar: B(
    1,
    'Subidón de azúcar',
    'Tras una baja, +30 % de velocidad y de ataque 4 s',
    '+2 s y +15 %',
    '<path d="M10 12h20v20H10z" fill="#fff"/><path d="M10 12 15 7h20v20l-5 5M30 12l5-5" fill="#d9e8fb"/>',
  ),
  rosco: B(
    2,
    'Roscón de Reyes',
    'Si caes, vuelves con toda la vida. Se gasta',
    'otra vida',
    '<circle cx="20" cy="20" r="11" fill="none" stroke-width="11"/><circle cx="20" cy="20" r="11" fill="none" stroke="#e0a04e" stroke-width="7"/><path d="M20 9h.1M31 20h.1M20 31h.1M9 20h.1" stroke="#e2323a" stroke-width="5"/>',
  ),
  saco: B(
    2,
    'Saco sin fondo',
    'El objeto de la X recarga en la mitad de tiempo',
    'otra mitad',
    '<path d="M14 11q-9 9-7 20 2 5 13 5t13-5q2-11-7-20z" fill="#c4161f"/><path d="m13 11-3-6 5 2 5-3 5 3 5-2-3 6z" fill="#fff"/>',
  ),
  traca: B(
    2,
    'Traca final',
    'Cada patada que acierta explota (300 %)',
    '+200 %',
    '<path d="M8 12h8v18H8zM17 9h8v18h-8zM26 13h7v18h-7z" fill="#e2323a"/><path d="M12 12q0-6 5-7M21 9q2-5 6-5M29 13q4-4 7-3" fill="none"/>',
  ),
  becario: B(
    2,
    'Duende en prácticas',
    'Un ayudante te sigue y dispara',
    '+1 ayudante',
    '<path d="M12 18 22 2l6 16z" fill="#2f7a4c"/><circle cx="20" cy="21" r="8" fill="#e8ac86"/><path d="M12 30h16l3 7H9z" fill="#2f7a4c"/><path d="M17 21h.1M23 21h.1"/>',
  ),
  estrella: B(
    2,
    'Estrella fugaz',
    'Los críticos hacen caer una estrella (600 %)',
    '+400 %',
    '<path d="m20 3 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd21f"/>',
  ),
};
/** Icono de un objeto o de una habilidad. */
const icoBotin = (k) =>
  BOTIN[k]
    ? `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${BOTIN[k].i}</svg>`
    : icoLoca(k);
/** Color del círculo que lleva detrás. */
const colBotin = (k) => (BOTIN[k] ? RAREZA[BOTIN[k].r].c : '#ffb52e');
const POR_RAREZA = RAREZA.map((_, r) => Object.keys(BOTIN).filter((k) => BOTIN[k].r === r));
/** Saca un objeto con el azar `r`. `p`: probabilidad de raro y de legendario; el resto, normal. */
const sacaBotin = (r, [raro, leg]) => {
  const q = r(),
    l = POR_RAREZA[q < leg ? 2 : q < leg + raro ? 1 : 0];
  return l[Math.floor(r() * l.length)];
};

export { BOTIN, LOCAS, RAREZA, colBotin, icoBotin, sacaBotin };
