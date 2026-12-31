/**
 * Los 40 objetos de Riesgo de Nieve. Todos se acumulan: `d` dice lo que hace uno y `s`, lo que añade cada copia. `r`: rareza. `i`: icono.
 * Aquí solo están el nombre, el dibujo y el reparto. Lo que cambia un número fijo está en `Riesgo.stats`; lo que salta al pegar, en `efectos.js`.
 */
import { LOCAS_RIE, icoLoca } from './ruleta.js';
import { PACTOS, PACTO_COL } from './pactos.js';
import { PERSONAJES } from './personajes.js';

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
    '10 % de dar un golpe crítico, que hace el doble de daño',
    '+10 %',
    '<circle cx="20" cy="20" r="14" fill="#2b2636"/><path d="M15 15h.1M25 15h.1M15 25h.1M25 25h.1" stroke="#fff" stroke-width="5"/>',
  ),
  cerilla: B(
    0,
    'Cerilla',
    '15 % de prender fuego al golpear',
    '+15 %',
    '<path d="M12 36 23 17" stroke="#d9a05a" stroke-width="5"/><path d="M24 20q-8-5 1-16 9 9 5 15-3 3-6 1z" fill="#ff7a1a"/>',
  ),
  caldo: B(
    0,
    'Caldo de la abuela',
    'Si no te pegan en 7 s, recuperas 2 de vida por segundo',
    '+2',
    '<path d="M5 18h30q0 15-15 15T5 18z" fill="#e2323a"/><path d="M7 18q13-8 26 0z" fill="#ffd21f"/><path d="M13 10q-2-3 0-6M21 9q-2-3 0-6" fill="none"/>',
  ),
  tirita: B(
    0,
    'Tirita con dibujos',
    '12 % de que un golpe no te haga nada',
    'suma, pero cada vez menos',
    '<path d="m7 25 18-18q8 0 8 8L15 33q-8 0-8-8z" fill="#ffc79a"/><path d="m16 16 8 8" stroke-width="7" stroke="#fff"/>',
  ),
  baston: B(
    0,
    'Bastón de repuesto',
    '20 % de disparar dos veces',
    '+20 %',
    '<path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke-width="9"/><path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#fff" stroke-width="5"/><path d="M14 32v-4M14 22v-4M24 9l3 2" stroke="#e2323a" stroke-width="5"/>',
  ),
  cazuela: B(
    0,
    'Cazuela de sombrero',
    'Cada golpe te quita 4 puntos menos de vida',
    '−4',
    '<path d="M7 13h26v12q0 8-8 8H15q-8 0-8-8z" fill="#9aa3b5"/><path d="M33 17h5M7 17H2M5 13h30" fill="none" stroke-width="4"/>',
  ),
  hucha: B(
    0,
    'Hucha',
    '5 % de que un enemigo lleve encima una bolsa de galletas',
    '+5 %',
    '<path d="M6 21q0-10 13-10 13 0 14 10 0 5-4 8v5h-5v-3h-9v3h-5v-5q-4-3-4-8z" fill="#ff9dbb"/><path d="M15 15h8M29 19h.1" fill="none"/>',
  ),
  espumillon: B(
    0,
    'Espumillón',
    '10 % de aturdir al golpear',
    '+10 %',
    '<path d="M5 12q8 14 15 6t15 6q-3 12-12 6T5 32" fill="none" stroke-width="8"/><path d="M5 12q8 14 15 6t15 6q-3 12-12 6T5 32" fill="none" stroke="#ffd21f" stroke-width="4"/>',
  ),
  nuez: B(
    0,
    'Nuez con sorpresa',
    '8 % de dejar pegada una nuez que explota (200 %)',
    '+8 %',
    '<path d="M20 4q13 3 13 16T20 36Q7 33 7 20T20 4z" fill="#b5763a"/><path d="M20 4v32M13 12q5 4 2 8t1 9M27 12q-5 4-2 8t-1 9" fill="none"/>',
  ),
  acebo: B(
    0,
    'Acebo',
    '10 % de hacer sangrar (130 % en 3 s). Se acumula',
    '+10 %',
    '<path d="M19 22Q6 24 4 10q5 2 7-2 5 1 5 5 5 2 3 9zM21 22q13 2 15-12-5 2-7-2-5 1-5 5-5 2-3 9z" fill="#2f9a50"/><circle cx="20" cy="25" r="5" fill="#e2323a"/><circle cx="13" cy="31" r="4.6" fill="#e2323a"/><circle cx="27" cy="31" r="4.6" fill="#e2323a"/>',
  ),
  aguardiente: B(
    0,
    'Aguardiente',
    'Al caer un enemigo, arden los que tenga a menos de 4 m',
    '+1 m',
    '<path d="M16 4h8v8q6 3 6 10v14H10V22q0-7 6-10z" fill="#5fa8d8"/><path d="M10 21h20v10H10z" fill="#fff"/><path d="M20 30q-5-4 0-8 5 4 0 8z" fill="#ff7a1a"/>',
  ),
  bengalas: B(
    0,
    'Bengalas',
    'Cada cosa que abres lanza 6 cohetes (150 %)',
    '+3 cohetes',
    '<path d="M7 37 23 18" stroke="#8a8f9c" stroke-width="5"/><path d="M26 4v7M26 18v7M15 15h7M30 15h7M18 7l5 5M34 7l-5 5M34 22l-5-5" stroke="#ff8a1e" stroke-width="4" fill="none"/>',
  ),
  clavos: B(
    0,
    'Botas con clavos',
    'Tu golpe de cerca hace un 30 % más de daño y lanza más lejos',
    '+30 %',
    '<path d="M9 5h11v15l12 5q4 2 3 7H9z" fill="#7a4a2a"/><path d="M12 32v5M19 32v5M26 32v5M33 32v5M9 11h11" stroke-width="3.4" fill="none"/>',
  ),
  peladilla: B(
    0,
    'Peladilla',
    '+50 % de daño a quien conserva casi toda la vida',
    '+50 %',
    '<path d="M20 4q12 10 12 20 0 12-12 12T8 24Q8 14 20 4z" fill="#ffb3cf"/><path d="M14 23q1-7 5-10" stroke="#fff" stroke-width="4" fill="none"/>',
  ),
  mazapan: B(
    0,
    'Mazapán',
    'Cada enemigo que cae suelta una miga que te cura 8',
    '+8',
    '<path d="M6 28h28q-2 7-14 7T6 28z" fill="#fff"/><path d="M20 9q5-6 10-1 4 6-2 13l-8 7-8-7Q6 14 10 8q5-5 10 1z" fill="#f2d49a"/><path d="M15 14h.1M25 14h.1M16 19q4 3 8 0" fill="none"/>',
  ),
  cuco: B(
    0,
    'Cuco de pared',
    '+20 % de daño. Se rompe si bajas del 25 % de vida',
    '+20 %',
    '<path d="M20 3 37 17H3z" fill="#7a4a2a"/><path d="M8 17h24v14H8z" fill="#c98a4b"/><circle cx="20" cy="23" r="5.6" fill="#fff"/><path d="M20 20v3h3M14 31v6M26 31v4" fill="none"/>',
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
    'Cada golpe que das te cura 1',
    '+1',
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
    'Puedes hacer una finta más seguida',
    '+1',
    '<path d="M7 35Q8 12 33 5q0 24-21 23z" fill="#fff"/><path d="M7 35 25 14" fill="none"/>',
  ),
  elastico: B(
    1,
    'Cuerda elástica',
    'La E se recarga un 25 % antes y hace daño (200 %)',
    '+150 %',
    '<path d="M8 6q24 4 12 10T10 24q8 6 20 0" fill="none" stroke-width="7"/><path d="M8 6q24 4 12 10T10 24q8 6 20 0" fill="none" stroke="#e0b06c" stroke-width="3.5"/><path d="M30 24v7a4 4 0 0 1-8 0" fill="none"/>',
  ),
  arena: B(
    1,
    'Reloj de arena',
    'La Q cuesta un 15 % menos de recargar',
    '−15 %, cada vez de lo que queda',
    '<path d="M10 5h20M10 35h20M12 5q0 10 8 15-8 5-8 15h16q0-10-8-15 8-5 8-15z" fill="#bfe6fa"/><path d="M15 32q5-6 10 0z" fill="#ffd21f"/>',
  ),
  azucar: B(
    1,
    'Subidón de azúcar',
    'Tras una baja, +30 % de velocidad y de ataque durante 4 s',
    '+2 s y +15 %',
    '<path d="M10 12h20v20H10z" fill="#fff"/><path d="M10 12 15 7h20v20l-5 5M30 12l5-5" fill="#d9e8fb"/>',
  ),
  caramelo: B(
    1,
    'Caramelo duro',
    'Tu disparo rebota hacia otro enemigo (70 %)',
    '+1 rebote',
    '<path d="M12 14 3 9v22l9-5M28 14l9-5v22l-9-5" fill="#fff"/><circle cx="20" cy="20" r="10" fill="#e2323a"/><path d="M13 15q7 3 8 14M20 11q6 5 7 12" stroke="#fff" stroke-width="3" fill="none"/>',
  ),
  carambano: B(
    1,
    'Carámbano',
    '8 % de congelar 2 s. Un golpe de cerca a un congelado lo hace estallar (400 %)',
    '+8 % y +100 %',
    '<path d="M6 5h28l-4 11-3-2-6 23-7-20-4 4z" fill="#9fe0ff"/><path d="m18 11 2 11" stroke="#fff" stroke-width="3" fill="none"/>',
  ),
  iman: B(
    1,
    'Imán de nevera',
    'La E arrastra también a los que estén a menos de 4 m',
    '+1,5 m',
    '<path d="M7 6h9v14a4 4 0 0 0 8 0V6h9v14a13 13 0 0 1-26 0z" fill="#e2323a"/><path d="M7 6h9v7H7zM24 6h9v7h-9z" fill="#fff"/>',
  ),
  nevada: B(
    1,
    'Bola de nieve',
    'Uno de cada tres golpes de cerca lanza una bola que crece y arrolla (200 %)',
    '+100 %',
    '<circle cx="23" cy="21" r="13" fill="#fff"/><path d="M14 26q8 5 17-1M16 15q4-4 8-3M3 12h6M2 20h5M4 28h5" fill="none"/>',
  ),
  rosco: B(
    2,
    'Roscón de Reyes',
    'Si caes, te levantas con toda la vida. Se gasta',
    'otra vida',
    '<circle cx="20" cy="20" r="11" fill="none" stroke-width="11"/><circle cx="20" cy="20" r="11" fill="none" stroke="#e0a04e" stroke-width="7"/><path d="M20 9h.1M31 20h.1M20 31h.1M9 20h.1" stroke="#e2323a" stroke-width="5"/>',
  ),
  saco: B(
    2,
    'Saco sin fondo',
    'La habilidad de la X se recarga en la mitad de tiempo',
    'otra mitad',
    '<path d="M14 11q-9 9-7 20 2 5 13 5t13-5q2-11-7-20z" fill="#c4161f"/><path d="m13 11-3-6 5 2 5-3 5 3 5-2-3 6z" fill="#fff"/>',
  ),
  traca: B(
    2,
    'Traca final',
    'Cada golpe de cerca que acierta explota (300 %)',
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
  decimo: B(
    2,
    'Décimo premiado',
    'Todo lo que depende de la suerte se tira dos veces',
    'otra tirada',
    '<path d="M4 10h32v7q-4 3 0 6v7H4v-7q4-3 0-6z" fill="#ffd21f"/><path d="M11 16h9M11 24h16M28 10v4M28 26v4" fill="none"/>',
  ),
  medianoche: B(
    2,
    'Medianoche',
    'Tras usar la Q, tus golpes se guardan 4 s. Luego estallan juntos, un 50 % más fuertes',
    '+50 %',
    '<circle cx="20" cy="20" r="15" fill="#2a2360"/><path d="M20 21V9M20 21l4-8" stroke="#ffd21f" stroke-width="3.6"/><path d="M35 20h-3M20 35v-3M5 20h3" stroke="#fff" stroke-width="3" fill="none"/>',
  ),
  mascara: B(
    2,
    'Máscara de Krampus',
    '25 % de que quien cae se levante y pelee por ti durante 14 s. Dos a la vez como mucho',
    '+1 a la vez',
    '<path d="M10 14Q2 11 4 2q3 6 10 7M30 14q8-3 6-12-3 6-10 7" fill="#f4e6c8"/><path d="M9 11q11-6 22 0 1 12-4 19l-7 7-7-7Q8 23 9 11z" fill="#a8322a"/><path d="m13 18 5 2M27 18l-5 2M15 27q5 4 10 0" fill="none"/>',
  ),
};
/** Un objeto como lo ve quien juega: en algunas manos hace otra cosa (`botin` en `personajes.js`). */
const delBotin = (k, quien) => {
  const q = PERSONAJES[quien]?.botin?.[k];
  return q ? { ...BOTIN[k], d: q[0], s: q[1] } : BOTIN[k];
};
/** Icono de un objeto, de un pacto o de una habilidad. */
const icoBotin = (k) =>
  BOTIN[k] || PACTOS[k]
    ? `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${(BOTIN[k] || PACTOS[k]).i}</svg>`
    : icoLoca(k);
/** Color del círculo que lleva detrás. */
const colBotin = (k) => (BOTIN[k] ? RAREZA[BOTIN[k].r].c : PACTOS[k] ? PACTO_COL : '#ffb52e');
const POR_RAREZA = RAREZA.map((_, r) => Object.keys(BOTIN).filter((k) => BOTIN[k].r === r));
/** Saca un objeto con el azar `r`. `p`: probabilidad de raro y de legendario; el resto, normal. `mas`: rarezas que sube. */
const sacaBotin = (r, [raro, leg], mas = 0) => {
  const q = r(),
    l = POR_RAREZA[Math.min(2, (q < leg ? 2 : q < leg + raro ? 1 : 0) + mas)];
  return l[Math.floor(r() * l.length)];
};

export { BOTIN, LOCAS_RIE, RAREZA, colBotin, delBotin, icoBotin, sacaBotin };
