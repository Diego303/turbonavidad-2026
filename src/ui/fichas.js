/** Fichas del cuaderno: nombre, dibujo, qué hace y cómo se le gana, o cómo se le saca partido. Los objetos ya traen lo suyo en `botin.js` y `locuras.js`. */
import { BOTIN, LOCAS_RIE, colBotin, icoBotin } from '../juego/botin.js';
import { ELITE, RIE, numeros } from '../juego/riesgo.js';
import { JEFES } from '../actores/jefes.js';
import { TODAS } from '../juego/locuras.js';
import { sabe } from '../juego/cuaderno.js';
import { PACTOS, PACTO_COL } from '../juego/pactos.js';
import { REMATE, REMATES } from '../juego/remates.js';
import { PERSONAJES, icoHab, nombre } from '../juego/personajes.js';
import { CHAPU } from '../juego/heroes/chapucero.js';
import { CHUPON } from '../juego/heroes/chupon.js';
import { OCAS } from '../juego/heroes/ocas.js';
import { TRAGA } from '../juego/heroes/tragaperras.js';
import { VEN } from '../juego/heroes/veneno.js';
import { RETRATOS } from './retratos.js';

const svg = (i) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${i}</svg>`;
const OJOS = '<circle cx="14.5" cy="25" r="3" fill="#ff5a3a"/><circle cx="25.5" cy="25" r="3" fill="#ff5a3a"/>';
/** Casco con cuernos, el de los guardias. */
const casco = (c, mas = '') =>
  `<path d="M10 17Q3 14 4 5q7 1 9 8M30 17q7-3 6-12-7 1-9 8" fill="#ecdcb4"/><path d="M8 21Q8 8 20 8t12 13v7q0 8-12 8T8 28z" fill="${c}"/><path d="M8 20h24M20 8v12" fill="none"/>${OJOS}${mas}`;
const FILTRO = '<path d="M16 29h8v8h-8z" fill="#3a3f4a"/>';
/** Enemigos. `d`: qué hace. `g`: cómo se le gana. */
const GENTE = {
  tira: { n: 'Tirador', i: casco('#4f8a5a', FILTRO), d: 'Dispara brasas', g: 'Devuélveselas de una patada' },
  pala: {
    n: 'Pala',
    i: '<path d="M20 3v20" stroke-width="9"/><path d="M20 3v20" stroke="#b5814a" stroke-width="4.4"/><path d="M13 4h14" stroke-width="5"/><path d="M11 20h18v8q-1 8-9 10-8-2-9-10z" fill="#a9b2c4"/>',
    d: 'Corre y golpea de cerca',
    g: 'Pégale tú antes',
  },
  mortero: {
    n: 'Mortero',
    i: '<path d="M9 34 21 13l10 6-11 18z" fill="#6b7588"/><path d="M19 12l14 8" stroke-width="5"/><circle cx="31" cy="8" r="5.4" fill="#2b2636"/><path d="M5 36h28" fill="none"/>',
    d: 'Tira bombas con aviso en el suelo',
    g: 'Sal del círculo y ve a por él',
  },
  perro: {
    n: 'Perro de nieve',
    i: '<path d="M8 17 6 4l10 6h8l10-6-2 13q3 9-5 14l-7 5-7-5q-8-5-5-14z" fill="#dcebfa"/><path d="M15 27h10l-5 5z" fill="#14101f"/><circle cx="14" cy="19" r="2.4" fill="#ff5a3a"/><circle cx="26" cy="19" r="2.4" fill="#ff5a3a"/>',
    d: 'Sigue tus huellas y salta',
    g: 'Una patada a tiempo',
  },
  petardero: {
    n: 'Petardero',
    i: '<path d="M8 15h7v21H8zM16.5 13h7v23h-7zM25 15h7v21h-7z" fill="#e2323a"/><path d="M8 23h24" stroke="#f0c27b" stroke-width="5"/><path d="M20 13q0-7 7-7" fill="none"/><path d="M27 3v6M24 6h7" stroke="#ff8a1e" fill="none"/>',
    d: 'Corre hacia ti con la mecha encendida',
    g: 'De una patada revienta entre los suyos',
  },
  bruto: {
    n: 'Bruto',
    i: '<path d="M11 18Q-1 16 2 2q9 3 12 10M29 18q12-2 9-16-9 3-12 10" fill="#ecdcb4"/><path d="M7 20Q7 8 20 8t13 12v8q0 9-13 9T7 28z" fill="#a8432f"/><path d="M7 21h26" fill="none"/><circle cx="14.5" cy="26" r="3" fill="#ffcf3a"/><circle cx="25.5" cy="26" r="3" fill="#ffcf3a"/><path d="M14 33h12" stroke-width="4"/>',
    d: 'Aguanta mucho y embiste',
    g: 'Contra una pared o con petardos',
  },
  escudo: {
    n: 'Escudo',
    i: '<path d="M7 6h26v20q-3 8-13 11Q10 34 7 26z" fill="#9a6a3a"/><path d="M12 11l16 17M28 11 12 28" stroke="#e2323a" stroke-width="4" fill="none"/>',
    d: 'De frente lo para todo',
    g: 'Por la espalda, o quítaselo con el gancho',
  },
  cencerro: {
    n: 'Cencerro',
    i: '<path d="M15 9V5h10v4" fill="none"/><path d="M12 9h16l5 23H7z" fill="#ffcf3a"/><circle cx="20" cy="34" r="4" fill="#8a5a2a"/><path d="M9 25h22" fill="none"/>',
    d: 'Llama a más gente',
    g: 'Ve primero a por él',
  },
  tambor: {
    n: 'Tamborilero',
    i: '<path d="M6 16v14q0 6 14 6t14-6V16z" fill="#d0293a"/><ellipse cx="20" cy="16" rx="14" ry="5.5" fill="#fffdf4"/><path d="M8 20l6 14M20 22v14M32 20l-6 14" stroke="#ffcf3a" fill="none"/><path d="M9 4l9 11M32 4l-9 11" stroke-width="4" fill="none"/>',
    d: 'Los que tiene cerca corren y pegan más',
    g: 'Ve primero a por él: el gancho lo trae',
  },
  falso: {
    n: 'Muñeco falso',
    i: '<circle cx="20" cy="27" r="11" fill="#eaf2ff"/><circle cx="20" cy="13" r="9" fill="#eaf2ff"/><path d="M12 8l6 3M28 8l-6 3" stroke-width="3.4"/><circle cx="16.5" cy="13" r="1.5" fill="#14101f"/><circle cx="23.5" cy="13" r="1.5" fill="#14101f"/><path d="M20 15l9 2-9 2z" fill="#ff8a1e"/>',
    d: 'Parece un adorno. Sus bolas te frenan',
    g: 'Pégale dormido: es crítico. Lo delatan las cejas',
  },
  vigia: {
    n: 'Vigía',
    i: '<path d="M12 37 15 18h10l3 19M13 29h14M14 23h12" fill="none"/><path d="M9 13h22v6H9z" fill="#a8763e"/><path d="M14 13V8q0-5 6-5t6 5v5z" fill="#4f8a5a"/><path d="M26 9h9" stroke-width="4"/>',
    d: 'Dispara desde la torre',
    g: 'Una patada al pie y se viene abajo',
  },
};
const RASGO = {
  ascua: ['Ascua', 'Explota al caer'],
  escarcha: ['Escarcha', 'Sus golpes te frenan'],
  muerdago: ['Muérdago', 'Cura a los que tiene cerca'],
  dorado: ['Dorado', 'Te roba galletas. Al caer las devuelve y paga el doble'],
  trueno: ['Trueno', 'Deja chispas que estallan'],
  turbio: ['Turbio', `Te deja ${RIE.elite.turbio} segundos sin poder curarte`],
};
const JEFAZO = {
  capataz: [
    casco('#c79a3a', '<path d="M12 33q8 5 16 0" stroke-width="4" fill="none"/>'),
    'Pisotón y embestida',
    'Que choque contra una pared: se aturde',
  ],
  artillera: [
    casco(
      '#6b5aa8',
      '<path d="M16 29h8v8h-8z" fill="#3a3f4a"/><path d="M27 34l10-6" stroke-width="6"/><path d="M27 34l10-6" stroke="#8a93a5" stroke-width="2.4"/>',
    ),
    'Lluvia de bombas y abanico de brasas',
    'No te pares y devuélvele alguna brasa',
  ],
  mellizos: [
    `<g transform="translate(-3 -2) scale(.68)">${casco('#4f8a5a')}</g><g transform="translate(15 13) scale(.68)">${casco('#3a6fb0')}</g>`,
    'Dos a la vez',
    'Acaba con uno y luego con el otro',
  ],
  krampus: [
    '<path d="M11 15Q1 10 8 1q1 7 9 9M29 15q10-5 3-14-1 7-9 9" fill="#8d7648"/><path d="M8 18q3-8 12-8t12 8l-3 10-4 9-5-3-5 3-4-9z" fill="#7a3a34"/><circle cx="14.5" cy="20" r="2.6" fill="#ffcf3a"/><circle cx="25.5" cy="20" r="2.6" fill="#ffcf3a"/><path d="M14 28h12l-2 3-2-3-2 4-2-4-2 3z" fill="#fffdf4"/>',
    'Pisotón, embestida, bombas y brasas. Desde la etapa 10 te roba objetos',
    'Pégale y los va soltando',
  ],
  tio: [
    '<path d="M4 16h22v18H4z" fill="#8a5a34"/><ellipse cx="26" cy="25" rx="8" ry="9.5" fill="#e6bd84"/><path d="M19 17Q20 3 33 5q-3 4 0 12z" fill="#d0293a"/><circle cx="23.5" cy="23" r="1.5" fill="#14101f"/><circle cx="29.5" cy="23" r="1.5" fill="#14101f"/><path d="M22 29q4 3 8 0" fill="none"/>',
    'Rueda y rebota. Cuanto más le pegas, más cosas suelta',
    'Apártate de lado y pégale cuando choque',
  ],
  gato: [
    '<path d="M7 34V6l9 7h8l9-7v28q-13 6-26 0z" fill="#2b2636"/><ellipse cx="14" cy="22" rx="3.4" ry="4" fill="#ffe23a"/><ellipse cx="26" cy="22" rx="3.4" ry="4" fill="#ffe23a"/><path d="M14 20v4M26 20v4M17 29l3 2 3-2" stroke-width="2" fill="none"/><path d="M10 29l-8-1M10 32l-7 2M30 29l8-1M30 32l7 2" stroke-width="1.8"/>',
    'Se vuelve invisible y salta',
    'Mira las huellas. Un golpe lo descubre',
  ],
  befana: [
    '<path d="M4 20h32l-9-4Q26 5 34 3 20-1 13 16z" fill="#2b2636"/><path d="M12 20h16v8q-1 8-8 8t-8-8z" fill="#d8a283"/><path d="M20 24l7 5-6 1z" fill="#d8a283"/><circle cx="16" cy="25" r="1.5" fill="#14101f"/><circle cx="24" cy="24" r="1.5" fill="#14101f"/><path d="M14 17h12" stroke="#d0293a" stroke-width="3.4"/>',
    'Vuela y suelta carbón',
    'Bájala con el gancho o devuélvele el que quede encendido',
  ],
  raton: [
    '<circle cx="8" cy="17" r="6.5" fill="#d98a92"/><circle cx="32" cy="17" r="6.5" fill="#d98a92"/><path d="M9 21q1-8 11-8t11 8q0 7-6 10l-5 6-5-6q-6-3-6-10z" fill="#9b95a0"/><path d="M11 12 9 2l6 5 5-6 5 6 6-5-2 10z" fill="#ffcf3a"/><circle cx="15.5" cy="22" r="1.8" fill="#14101f"/><circle cx="24.5" cy="22" r="1.8" fill="#14101f"/><circle cx="20" cy="33" r="2.2" fill="#e2323a"/>',
    'Su corte lo protege: mientras quede un ratón, no le haces nada',
    'Primero los ratones. Luego, él',
  ],
  muneco: [
    '<circle cx="20" cy="31" r="8.5" fill="#eaf2ff"/><circle cx="20" cy="20" r="6.8" fill="#eaf2ff"/><circle cx="20" cy="12" r="5.4" fill="#eaf2ff"/><path d="M13 7h14M16 7V1h8v6" fill="#2b2636"/><path d="M13 20 4 14M27 20l9-6" fill="none"/><path d="M20 12l7 1.5-7 1z" fill="#ff8a1e"/>',
    'Pierde una bola en cada tercio de vida, y la bola te persigue',
    'Devuélvesela de una patada. Si come nieve, pégale: se está curando',
  ],
  tren: [
    '<path d="M4 12h12v17H4z" fill="#d0293a"/><path d="M16 17h16v12H16z" fill="#4a5265"/><path d="M26 17V8h6v9" fill="#4a5265"/><path d="M2 12h16" stroke-width="4"/><circle cx="10" cy="32" r="5" fill="#ffcf3a"/><circle cx="22" cy="32" r="5" fill="#ffcf3a"/><circle cx="32" cy="33" r="4" fill="#ffcf3a"/><path d="M29 4q3-3 7-1" fill="none"/>',
    'Cruza por vías que se marcan antes',
    'Pégale al último vagón. Cada dos pasadas se para',
  ],
};
const CAE = '<circle cx="31" cy="29" r="4.6" fill="#4f8a5a"/><path d="M27 33 15 36M22 34l-3-7" stroke-width="4" fill="none"/>',
  PUM = (x, y) => `<path transform="translate(${x} ${y})" d="M0-9l2.4 5.6L8-6 5 0l5 4-6 .6L3 10-1 5l-6 3 2-6-6-3 6-1z" fill="#ffd21f"/>`;
/** Dibujo de cada remate. */
const LANCE = {
  gancho: '<path d="M4 6h16" stroke="#8a5a2a" stroke-width="3.4"/><path d="M20 6q8 0 8 7t-7 6" fill="none" stroke-width="4"/>' + CAE,
  cajon: '<path d="M4 4h19v19H4z" fill="#b5814a"/><path d="M4 4l19 19M23 4 4 23" fill="none"/>' + CAE,
  pared:
    '<path d="M27 2h11v36H27z" fill="#a8432f"/><path d="M27 11h11M27 20h11M27 29h11M32 2v9M34 11v9M31 20v9M34 29v9" fill="none"/><circle cx="19" cy="14" r="5" fill="#4f8a5a"/><path d="M17 19 9 27M14 22l-9-2" stroke-width="4" fill="none"/>' +
    PUM(24, 27),
  domino:
    '<path d="M4 36V14h7v22z" fill="#fffdf4"/><path d="m14 34 5-22 7 2-5 22z" fill="#fffdf4"/><path d="m23 35 11-19 6 4-11 18z" fill="#e2323a"/>',
  petardo:
    '<path d="M7 18h11v19H7z" fill="#e2323a"/><path d="M7 25h11" stroke="#f0c27b" stroke-width="4"/><path d="M12 18q0-7 6-8" fill="none"/>' +
    PUM(27, 14),
  vuelta:
    '<path d="M33 9A15 15 0 1 0 35 24" fill="none" stroke-width="4"/><path d="M36 3v10H26" fill="none" stroke-width="4"/><circle cx="20" cy="20" r="6" fill="#ff8a1e"/>',
  vuelo:
    '<path d="M3 10h9M2 18h7M5 26h6" fill="none"/><circle cx="21" cy="9" r="5" fill="#e2323a"/><path d="M20 14l-3 11 9 3 11-3M17 25l-6 8" fill="none" stroke-width="5"/>',
  hielo: '<path d="m20 3 11 9-2 14-9 11-9-11-2-14z" fill="#a9dcff"/><path d="m20 3-3 13 6 6-5 15M17 16 9 12M23 22l6 4" fill="none"/>',
  torre: '<path d="m9 37 9-21 11 5-6 16M15 27l11 4" fill="none"/><path d="m16 5 20 9-3 7-20-9z" fill="#a8763e"/>' + PUM(8, 30),
};
/** Lo que solo tiene cada personaje y no cabe en sus habilidades: [clave, nombre, dibujo, qué hace, cómo aprovecharlo]. */
const SUYO = {
  cardo: [
    [
      'chapuza',
      'Chapuza',
      PERSONAJES.cardo.hab.lento,
      `Un objeto al azar que dura ${CHAPU.dura} s. Se recarga con ${CHAPU.bajas} bajas`,
      'El primero de cada etapa se queda para siempre: móntalo pronto',
    ],
  ],
  skup: [
    [
      'veneno',
      'Veneno',
      PERSONAJES.skup.pasiva,
      `Hasta ${VEN.tope} dosis, que duran ${VEN.t} s. Quien cae pasa la mitad a los de al lado`,
      `Con ${VEN.tose.con} o más, tose y contagia: envenena a uno y júntalo con los suyos`,
    ],
    [
      'charco',
      'Charco',
      PERSONAJES.skup.hab.b0,
      `Tres escupitajos juntos lo dejan ${VEN.charco.t} s. Envenena a quien lo pisa`,
      'Ponlo donde vayan a pasar, no donde están',
    ],
  ],
  chupon: [
    [
      'cortes',
      'Cortes',
      PERSONAJES.chupon.hab.b0,
      `Hasta ${CHUPON.corte.tope} por enemigo, que sangran ${CHUPON.corte.t} s. Son las gotas de encima de la cabeza`,
      'Si parpadean, un mordisco acaba con él',
    ],
    [
      'sangre',
      'Sangre',
      PERSONAJES.chupon.pasiva,
      `Morder cura, y lo que sobra llena el depósito. Con ${CHUPON.marca.pide}, un golpe mortal lo vacía y no lo mata`,
      'No se cura solo: pincha a uno, arrástralo y bebe',
    ],
  ],
  ocas: [
    [
      'enfado',
      'Mala leche',
      PERSONAJES.ocas.pasiva,
      `Cada ${OCAS.enfado.cada} s picando, un enfado más, hasta ${OCAS.enfado.tope}. Con cada uno pega un ${OCAS.enfado.mas * 100} % más`,
      'Cuando estén rojas, silba',
    ],
    [
      'jefa',
      'La Jefa',
      {
        i: '<path d="M7 38V20Q5 4 19 4q12 0 12 11 0 8-7 10v13z" fill="#fff"/><path d="m28 11 11 4-10 6q-3-5-1-10z" fill="#ef8420"/><path d="m14 8 8 4" fill="none" stroke-width="3.4"/><circle cx="20" cy="15" r="2.2" fill="#14101f" stroke="none"/><path d="M5 26q10 5 20-1l1 6q-11 6-21 1zM6 29l-4 7M7 31l0 7" fill="#c9252c"/>',
      },
      `Pega un ${(OCAS.jefa - 1) * 100} % más y sale siempre la última. Del Silbido vuelve tarde y cae de culo`,
      'Cae donde apuntabas al silbar',
    ],
  ],
  tragaperras: [
    [
      'monedas',
      'Monedas',
      PERSONAJES.tragaperras.hab.b0,
      `Son ${TRAGA.bolsa} y se quedan donde caen. Se recogen al pasar`,
      'Acaba el Empujón sobre una y recuperas la carga',
    ],
    [
      'carrerilla',
      'Carrerilla',
      PERSONAJES.tragaperras.pasiva,
      `Cada empujón y cada rebote dan velocidad y daño, hasta ${TRAGA.carrerilla.tope} veces`,
      `Un golpe le quita dos. Sin empujones se pierde en ${String(TRAGA.carrerilla.t).replace('.', ',')} s`,
    ],
  ],
};
/**
 * Las secciones del cuaderno, en orden: `l` da las fichas, `{ k, n, i, c, d, g }`. `c`: fondo del dibujo. `v`: con qué se ve, si no es con su
 * clave: jugar con alguien enseña todo lo suyo.
 */
const SECCION = {
  personajes: {
    n: 'Personajes',
    l: () =>
      Object.entries(PERSONAJES).flatMap(([k, q]) => {
        const v = numeros(k);
        return [
          {
            k: 'h.' + k,
            n: nombre(k),
            i: `<img src="${RETRATOS[q.n]}" alt="" />`,
            c: q.col,
            d: `${q.de}. ${q.f}`,
            g: `${v.vida} de vida, más ${v.vidaNiv} por nivel`,
          },
          ...SUYO[k].map(([s, n, i, d, g]) => ({ k: 'h.' + s, v: 'h.' + k, n, i: icoHab(i), c: q.luz, d, g })),
        ];
      }),
  },
  objetos: {
    n: 'Objetos',
    l: () => [
      ...Object.keys(BOTIN)
        .sort((a, b) => BOTIN[a].r - BOTIN[b].r)
        .map((k) => ({ k: 'o.' + k, n: BOTIN[k].n, i: icoBotin(k), c: colBotin(k), d: BOTIN[k].d, g: `Cada copia: ${BOTIN[k].s}` })),
      ...LOCAS_RIE.map((k) => ({ k: 'o.' + k, n: TODAS[k].n, i: icoBotin(k), c: colBotin(k), d: TODAS[k].co, g: 'Habilidad de la X' })),
    ],
  },
  enemigos: {
    n: 'Enemigos',
    l: () => [
      ...Object.entries(GENTE).map(([k, f]) => ({ k: 'e.' + k, n: f.n, i: svg(f.i), c: '#fffdf4', d: f.d, g: f.g })),
      ...Object.keys(ELITE).map((k) => ({
        k: 'l.' + k,
        n: RASGO[k][0],
        i: svg(casco(k === 'turbio' ? '#5a4f70' : ELITE[k])),
        c: '#d8d4c8',
        d: RASGO[k][1],
        g: 'Élite',
      })),
    ],
  },
  jefes: {
    n: 'Jefes',
    l: () =>
      Object.keys(JEFES).map((k) => ({ k: 'j.' + k, n: JEFES[k].n, i: svg(JEFAZO[k][0]), c: '#ffb9a8', d: JEFAZO[k][1], g: JEFAZO[k][2] })),
  },
  remates: {
    n: 'Remates',
    l: () =>
      Object.entries(REMATES).map(([k, q]) => ({
        k: 'r.' + k,
        n: q.n,
        i: svg(LANCE[k]),
        c: '#ffe58a',
        d: q.d,
        g: `+${REMATE.mas * 100} % de galletas y experiencia. Más si encadenas distintos`,
      })),
  },
  pactos: {
    n: 'Pactos',
    l: () =>
      Object.keys(PACTOS).map((k) => ({ k: 'p.' + k, n: PACTOS[k].n, i: icoBotin(k), c: PACTO_COL, d: PACTOS[k].b, g: PACTOS[k].m })),
  },
};
const fichas = () => Object.values(SECCION).flatMap((s) => s.l());
/** ¿Se ha visto ya? */
const vista = (f) => sabe(f.v ?? f.k);

export { GENTE, SECCION, fichas, vista };
