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
};
const quienVale = (k) => (Object.hasOwn(PERSONAJES, k ?? '') ? k : 'cardo');
/** Icono de una habilidad. */
const icoHab = (h) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${h.i}</svg>`;

export { PERSONAJES, icoHab, quienVale };
