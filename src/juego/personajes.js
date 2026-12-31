/**
 * Los personajes de Riesgo de Nieve: quién es cada uno, sus números y lo que dice de sus habilidades quien elige. Aquí no hay reglas: lo que
 * hacen está en `heroes/`, y su cuerpo, en `actores/trajes-heroes.js`. `num`: solo lo que cambia respecto a `RIE`.
 */
const PERSONAJES = {
  cardo: {
    n: 'Cardo',
    de: 'Duende mercenario',
    f: 'Cobra por adelantado y no hace preguntas.',
    juego: '¿A quién traigo y a quién pateo?',
    dif: 1,
    col: '#6f8f45',
    luz: '#ff5a3c',
    /** De 0 a 5: aguante, alcance, contra grupos y contra jefes. */
    pip: [3, 5, 3, 4],
    num: {},
    /** El golpe de cerca: lo que tarda en poder repetirse, cómo se llama en los letreros y qué se oye al tumbar a alguien. */
    golpe: { n: 'Patada', otro: 'Otra patada', de: 'pata', on: '¡PATAPLAF!', t: 0.34, cd: 0.3 },
    hab: {
      b0: {
        n: 'Bastones',
        b: 'Lanzar',
        d: 'Manteniendo pulsado salen sin parar. En la cabeza hacen más daño',
        i: '<path d="M9 35 25 15q4-5 8-1 3 4-1 8" fill="none" stroke-width="9"/><path d="M9 35 25 15q4-5 8-1 3 4-1 8" fill="none" stroke="#fff" stroke-width="5"/><path d="m13 30 2-3M20 21l2-3" stroke="#e2323a" stroke-width="5"/><path d="M4 22l7-8M10 9l5-5" fill="none" stroke-width="3"/>',
      },
      pata: {
        n: 'Patada',
        b: 'Patada',
        d: 'Lanza lejos, devuelve las brasas y abre cofres',
        i: '<path d="M10 4h12v17l11 5q3 2 2 8H10z" fill="#8a5a34"/><path d="M10 34h25M10 10h12" fill="none" stroke-width="4"/>',
      },
      gancho: {
        n: 'Gancho',
        b: 'Gancho',
        d: 'Lo ligero viene; a lo pesado vas tú',
        i: '<path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#14101f" stroke-width="9"/><path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#fff" stroke-width="5"/><path d="M14 33v-5M14 22v-5M17 9l4-1M28 13v4" stroke="#e2323a" stroke-width="5"/>',
      },
      lento: {
        n: 'Chapuza',
        b: 'Chapuza',
        cd: '12 bajas',
        d: 'Monta un objeto al azar que dura 45 s. El primero de cada etapa es para siempre. Otra Q en el último martillazo, y sale mejor',
        i: '<path d="M6 35 22 17" fill="none" stroke-width="8"/><path d="M6 35 22 17" fill="none" stroke="#c98a4b" stroke-width="4"/><path d="m15 9 9-6 13 13-6 9-5-5-3 1-4-5 1-3z" fill="#9aa4b5"/><path d="M4 8l4 3M9 3l2 5M3 15h5" fill="none" stroke="#e2323a" stroke-width="3"/>',
      },
    },
    /** En su historia no hay Chapuza: se muere de un golpe y los niveles cuentan con el reloj. */
    his: {
      lento: {
        n: 'Tiempo lento',
        b: 'Lento',
        i: '<circle cx="20" cy="21" r="14" fill="#fffdf4"/><path d="M20 12v9l6 4M16 3h8" fill="none" stroke-width="3.4"/>',
      },
    },
  },
  skup: {
    n: 'Skup',
    de: 'Sapo mercenario',
    f: 'Huele mal, besa peor y no se arrepiente de nada.',
    juego: '¿Dónde preparo el terreno?',
    dif: 2,
    col: '#5b5a94',
    luz: '#a8e022',
    pip: [4, 3, 5, 2],
    num: { vida: 120, vidaNiv: 35 },
    golpe: { n: 'Garra', otro: 'Otro zarpazo', de: 'garra', on: '¡RAAAS!', t: 0.34, cd: 0.32 },
    hab: {
      b0: {
        n: 'Escupitajo',
        b: 'Escupir',
        d: 'Cae donde apuntas y envenena. Tres seguidos en el mismo sitio dejan un charco',
        i: '<path d="M5 33Q9 8 27 12" fill="none" stroke-width="3" stroke-dasharray="1 5"/><path d="M29 9q9 9 5 15a7 7 0 0 1-13-3q0-5 8-12z" fill="#b9e02e"/><path d="M12 35q8-6 20 0z" fill="#b9e02e"/>',
      },
      pata: {
        n: 'Garra',
        b: 'Garra',
        d: 'Pega más a quien lleva veneno. Devuelve las brasas y abre cofres',
        i: '<path d="M7 8q8 12 5 27M17 5q9 14 7 30M28 7q8 12 7 26" fill="none" stroke-width="7"/><path d="M7 8q8 12 5 27M17 5q9 14 7 30M28 7q8 12 7 26" fill="none" stroke="#b9e02e" stroke-width="3"/>',
      },
      gancho: {
        n: 'Salto',
        b: 'Salto',
        cd: '3,5 s',
        d: 'Pasa por encima de guardias y casas sin que nada le dé. Deja una nube al salir y veneno al caer',
        i: '<path d="M6 30Q18 2 33 24" fill="none" stroke-width="4"/><path d="m26 23 8 4 2-9" fill="none" stroke-width="4"/><circle cx="8" cy="31" r="4" fill="#b9e02e"/><circle cx="14" cy="35" r="3" fill="#b9e02e"/><circle cx="4" cy="36" r="2.6" fill="#b9e02e"/>',
      },
      lento: {
        n: 'Croac contagioso',
        b: 'Croac',
        cd: '10 s',
        d: 'Mantén para hincharte y suelta: aturde alrededor, y todos los envenenados tosen y contagian a otro',
        i: '<path d="M12 20q0-9 8-9t8 9q0 10-8 10t-8-10z" fill="#b9e02e"/><path d="M7 12q-4 8 0 17M33 12q4 8 0 17M3 8q-5 12 0 25M37 8q5 12 0 25" fill="none" stroke-width="3"/><path d="M15 21h10" fill="none" stroke-width="3"/>',
      },
    },
    pasiva: {
      n: 'Veneno que salta',
      d: 'Hasta cinco dosis. Quien cae pasa la mitad a los que tenga al lado. Y sin atacar, corre más a cuatro patas',
      i: '<path d="M20 4q12 15 12 22a12 12 0 0 1-24 0q0-7 12-22z" fill="#b9e02e"/><circle cx="16" cy="25" r="2.6" fill="#14101f"/><circle cx="24" cy="25" r="2.6" fill="#14101f"/><path d="M17 31h6" fill="none"/>',
    },
  },
  chupon: {
    n: 'Lord Chupón',
    de: 'Aristócrata a vapor',
    f: 'Muy educado. Pide permiso y luego muerde.',
    juego: '¿A quién me bebo ahora?',
    dif: 3,
    col: '#a3212c',
    luz: '#ff4450',
    pip: [4, 4, 3, 3],
    num: { vida: 130, vidaNiv: 32, regen: 0, regenNiv: 0 },
    golpe: { n: 'Mordisco', otro: 'Otro mordisco', de: 'muerde', on: '¡ÑAM!', t: 0.36, cd: 0.6 },
    hab: {
      b0: {
        n: 'Agujas',
        b: 'Agujas',
        d: 'Rápidas y de corto alcance. Cada una hace un corte que sangra; hasta cinco por enemigo',
        i: '<path d="M4 14h22M4 26h22" fill="none" stroke-width="3.4"/><path d="m25 9 11 5-11 5zM25 21l11 5-11 5z" fill="#e8e2d2"/><path d="M4 10v8M4 22v8" fill="none" stroke="#e0202c" stroke-width="5"/>',
      },
      pata: {
        n: 'Mordisco',
        b: 'Morder',
        d: 'Se bebe a uno: cuantos más cortes tenga, más duele y más cura. Devuelve las brasas y abre cofres',
        i: '<path d="M4 8q16-6 32 0v7q-16 5-32 0z" fill="#a3212c"/><path d="m8 14 4 13 4-12zM24 15l4 12 4-13z" fill="#fffaf0"/><path d="M8 35l3-7 4 6 5-7 5 7 4-6 3 7z" fill="#fffaf0"/>',
      },
      gancho: {
        n: 'Arpón',
        b: 'Arpón',
        cd: '4 s',
        d: 'Lo ligero viene y a lo pesado va él. Al tirar de alguien, los cortes se le abren de golpe',
        i: '<path d="M4 34 24 14" fill="none" stroke="#e0202c" stroke-width="4"/><path d="m18 10 18-6-6 18-4-6-4-2z" fill="#e8e2d2"/><path d="M14 18v8h8" fill="none" stroke-width="3.4"/>',
      },
      lento: {
        n: 'Banquete',
        b: 'Banquete',
        cd: '50 de sangre',
        d: 'Abre el pecho y saca dos sierras: el clic corta a todos los de alrededor mientras quede sangre',
        i: '<circle cx="20" cy="20" r="11" fill="#c7ccd4"/><path d="m20 3 4 7h-8zM20 37l-4-7h8zM3 20l7-4v8zM37 20l-7 4v-8zM8 8l8 3-5 5zM32 32l-8-3 5-5zM32 8l-3 8-5-5zM8 32l3-8 5 5z" fill="#c7ccd4"/><circle cx="20" cy="20" r="5" fill="#e0202c"/>',
      },
    },
    pasiva: {
      n: 'Motor de sangre',
      d: 'No se cura solo: bebe. Lo que sobra llena el depósito y, con 50 dentro, un golpe mortal lo vacía en vez de matarlo',
      i: '<path d="M8 13q0-8 12-8t12 8v14q0 9-12 9T8 27z" fill="#e8e2d2"/><path d="M12 19q8-4 16 0v8q0 5-8 5t-8-5z" fill="#e0202c"/><path d="M12 25h4l2-5 3 9 2-4h5" fill="none" stroke="#fffaf0" stroke-width="2.4"/>',
    },
  },
  tragaperras: {
    n: 'Tragaperras',
    de: 'Leyenda de los recreativos',
    f: 'Dinero que ve, dinero que se traga.',
    juego: '¿Dónde están mis monedas?',
    dif: 4,
    col: '#7a4f9c',
    luz: '#ffc83a',
    pip: [2, 4, 3, 4],
    num: { vida: 100, vidaNiv: 29 },
    golpe: { n: 'Riñonazo', otro: 'Otro riñonazo', de: 'bolsa', on: '¡CHINPUM!', t: 0.36, cd: 0.5 },
    hab: {
      b0: {
        n: 'Calderilla',
        b: 'Moneda',
        d: 'Tira monedas muy deprisa. Se quedan donde caen: hay doce y se recogen al pasar por encima',
        i: '<path d="M4 12h9M3 20h7M4 28h9" fill="none" stroke-width="3.4"/><circle cx="25" cy="20" r="12" fill="#f4b92e"/><circle cx="25" cy="20" r="7.5" fill="#ffdf6c"/><path d="M25 16v8" fill="none" stroke-width="3.4"/>',
      },
      pata: {
        n: 'Riñonazo',
        b: 'Golpe',
        d: 'Cuantas más monedas lleve encima, más duele y más lejos manda. Devuelve las brasas y abre cofres',
        i: '<path d="M4 27Q3 9 19 5M10 29q0-12 9-16" fill="none" stroke-width="3.4"/><path d="M21 6q-1 6 1 9M33 6q2 5 1 9" fill="none" stroke="#6a4526" stroke-width="3.6"/><circle cx="23" cy="17" r="4" fill="#f4b92e"/><circle cx="31" cy="17" r="4" fill="#f4b92e"/><path d="M15 20q12 5 23 0 1 15-11 15T15 20z" fill="#7a6a62"/><path d="M19 26q8 3 15 0" fill="none" stroke="#fffaf0" stroke-width="2.4"/>',
      },
      gancho: {
        n: 'Empujón',
        b: 'Empujón',
        cd: '2 de 3 s',
        d: 'Sale disparado hacia donde se mueve y lanza hacia atrás a los ligeros. Si acaba en una moneda suya, recupera la carga',
        i: '<path d="M4 29q12-17 24-17" fill="none" stroke-width="4"/><path d="m24 5 12 7-12 7z" fill="#5fd07f"/><circle cx="9" cy="31" r="6" fill="#f4b92e"/>',
      },
      lento: {
        n: '¡Lo mío es mío!',
        b: '¡Mías!',
        cd: '4,5 s',
        d: 'Todas las monedas vuelven a la vez y atraviesan a quien pillen por el camino',
        i: '<circle cx="8" cy="9" r="5" fill="#f4b92e"/><circle cx="33" cy="10" r="5" fill="#f4b92e"/><circle cx="7" cy="31" r="5" fill="#f4b92e"/><circle cx="34" cy="31" r="5" fill="#f4b92e"/><path d="m12 13 5 4M29 14l-5 4M11 28l6-4M30 28l-6-4" fill="none" stroke-width="3"/><circle cx="20" cy="21" r="5.5" fill="#7a4f9c"/>',
      },
    },
    pasiva: {
      n: 'Carrerilla',
      d: 'Cada empujón y cada rebote sobre una moneda lo hacen más rápido y más fuerte, hasta cinco veces. Un golpe le quita dos',
      i: '<path d="M4 31 16 20 4 9h9l12 11-12 11zM18 31l12-11L18 9h7l12 11-12 11z" fill="#f4b92e"/>',
    },
  },
  ocas: {
    /** Nadie llega a decir la palabra entera: una oca grazna encima. Ese graznido es el asterisco (`nombre`). */
    n: 'El cabr*n de las ocas',
    de: 'Vecino del pueblo de al lado',
    f: 'Nadie sabe cómo se llama. Él tampoco lo aclara.',
    juego: '¿A quién le echo cada oca y cuándo las llamo?',
    dif: 2,
    col: '#7a5a3a',
    luz: '#f2c14a',
    pip: [3, 4, 5, 4],
    num: { vida: 100, vidaNiv: 30 },
    golpe: { n: 'Garrotazo', otro: 'Otro garrotazo', de: 'garrota', on: '¡GARROTAZO!', t: 0.42, cd: 0.6 },
    /** Lo que un objeto hace de otra manera en sus manos: qué hace y qué suma cada copia. */
    botin: { baston: ['Una oca más, hasta ocho. Luego, todas pegan un 10 % más', '+1 oca'] },
    hab: {
      b0: {
        n: '¡Hala, a por él!',
        b: 'Oca',
        d: 'Lanza una oca, que se queda picoteando. Si no le queda ninguna, la más cercana va a por quien señales',
        i: '<path d="M3 13h9M2 20h7M4 27h8" fill="none" stroke-width="3.2"/><path d="M12 25q1-9 11-9 3-9 9-7 4 1 4 6-3 4-5 5 0 11-10 11-8 0-9-6z" fill="#fff"/><path d="m35 11 5 3-5 3z" fill="#ef8420" stroke-width="1.8"/><path d="M15 24q6-6 11 0-5 5-11 0z" fill="#dedace"/><circle cx="31.5" cy="12.5" r="1.5" fill="#14101f" stroke="none"/>',
      },
      pata: {
        n: 'Garrotazo',
        b: 'Garrote',
        d: 'Aturde, y todas las ocas sueltas van a por ese y pican más deprisa. Devuelve las brasas y abre cofres',
        i: '<path d="M6 35 25 12q2-7 8-7 5 1 4 7-1 5-7 6L11 37q-4 2-5-2z" fill="#8a5d38"/><path d="m15 28 3 2M22 19l3 3" fill="none"/><path d="M6 14 3 8M13 10l-1-7M8 20l-6-1" fill="none" stroke-width="3"/>',
      },
      gancho: {
        n: 'Vuelo regional',
        b: 'Volar',
        cd: '4 s',
        d: 'Las ocas que lleva al lado lo cargan por encima de casas y enemigos. Cuantas más, más lejos',
        i: '<path d="M20 15Q14 3 3 6q3 8 14 12M20 15Q26 3 37 6q-3 8-14 12" fill="#fff"/><path d="M15 16q5-4 10 0v5q-5 4-10 0z" fill="#fff"/><path d="M17 23v6M23 23v6" fill="none" stroke="#ef8420" stroke-width="3"/><path d="M12 32q8-6 16 0l-2 5H14z" fill="#27262f"/>',
      },
      lento: {
        n: 'Silbido',
        b: 'Silbar',
        cd: '9 s',
        d: 'Vuelven todas en uve y arrasan el pasillo hacia el que apunta. Enfadadas pegan más. La Jefa llega tarde y cae de culo',
        i: '<path d="M4 14h20v5h2a9 9 0 1 1-9 9v-4H4z" fill="#e0b040"/><circle cx="26" cy="28" r="3.6" fill="#6a4a10"/><path d="M9 14v4" fill="none"/><path d="M28 9q3-2 2-6M34 13q4-1 5-5" fill="none" stroke-width="3"/>',
      },
    },
    pasiva: {
      n: 'Mala leche',
      d: 'Cada 2 s picando, una oca se enfada y pega más; a su lado se calma. Cada una que lleva al lado le quita un 5 % del daño',
      i: '<path d="M9 38V21Q7 6 20 6q12 0 12 12 0 8-7 10v10z" fill="#ff6a50"/><path d="m29 13 10 5-10 6q-3-5 0-11z" fill="#ef8420"/><path d="m16 11 8 4" fill="none" stroke-width="3.4"/><circle cx="21" cy="17" r="2" fill="#14101f" stroke="none"/>',
    },
  },
};
/** Cabeza de oca: el marcador de quien las lleva y el asterisco de su nombre. */
const OCA =
  '<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><path class="pl" d="M8 39V20Q6 5 19 5q11 0 11 11 0 8-7 10v13z" fill="#fff"/><path d="M27 12l11 4-10 6q-3-5-1-10z" fill="#ef8420"/><circle cx="20" cy="14" r="2.4" fill="#14101f" stroke="none"/></svg>';
/** Su nombre, como se pinta: el asterisco es una oca. */
const nombre = (k) => PERSONAJES[k].n.replace('*', `<span class="oca" role="img" aria-label="cuac">${OCA}</span>`);
const quienVale = (k) => (Object.hasOwn(PERSONAJES, k ?? '') ? k : 'cardo');
/** Icono de una habilidad. */
const icoHab = (h) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${h.i}</svg>`;

export { OCA, PERSONAJES, icoHab, nombre, quienVale };
