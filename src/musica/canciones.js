/**
 * Las seis canciones. Cada una parte de un villancico de dominio público, pasado a modo menor, y de un género distinto.
 *
 * Pistas: b bombo · h charles y cascabeles · c percusión de más · g bajo · G bajo duro · a campanas con la melodía ·
 * t melodía a toda máquina · s golpes de acorde · w fondo · r redoble de subida · f relleno. `x`, el golpe de entrada, es de todas.
 * Cada pista: [volumen en decibelios, cómo se graba, media resolución].
 * g, a y w comparten acordes (8 compases). G, t y s, los suyos (16). Los dos grupos no se mezclan.
 *
 * `forma`: qué suena en cada vuelta y cuántos compases dura. `espera`, en diálogos y menús; `ronda`, sin que te vean; `caza`, a tiros.
 */
import { bombo, caja, cascabel, coro, fum, golpe, hz, junta, linea, metal, palmada, voz } from './sinte.js';

/** Cascabeles con tres sonidos que se turnan: uno solo repetido suena a máquina. */
const cascabeles = (m, p, patron, v = 1, o) => {
  const C = [1, 2, 3].map((sem) => cascabel(m, { ...o, sem }));
  return p.toca(patron, (i, x, k) => p.pon(C[k % 3], i, x * v, k % 2 ? 0.25 : -0.25));
};
/** Platos: cerrado, abierto y ride, cada uno con su patrón. */
const platos = (m, p, { cerrado, abierto, ride, tono = 540 }) => {
  const C = [1, 2].map((sem) => metal(m, { d: 0.022, sem, tono })),
    A = metal(m, { d: 0.085, f: 6800, sem: 4, tono }),
    R = metal(m, { d: 0.13, f: 5200, tono: tono * 0.77, ruido: 0.25, sem: 6, cola: 0.2 });
  if (cerrado) p.toca(cerrado, (i, x, k) => p.pon(C[k % 2], i, x * 0.8, 0.12));
  if (abierto) p.toca(abierto, (i, x) => p.pon(A, i, x * 0.75, -0.08));
  if (ride) p.toca(ride, (i, x) => p.pon(R, i, x * 0.5, 0.3));
  return p;
};
/** El retumbo del techno: la cola de una sala, a oscuras y aplastada, que respira con el bombo. */
const retumbo = (p, v, patron = 'X...', f = 105) =>
  p.suma(
    p
      .copia()
      .sala(1.4, 0.9, { tam: 0.55, grave: 25, agudo: 500, seco: 0 })
      .filtra('bajo', f, 0.8, 2)
      .satura(4)
      .filtra('bajo', f * 1.7)
      .bombea(patron, 0.96, 0.085),
    v,
  );
/** Fondo: acordes largos de coro con una sala enorme. */
const fondo = (m, ac, { vocal = 'o', oct = 24, cada = 1, v = 1, bajo = true, bombea = 'X...' } = {}) => {
  const p = m.pista(8);
  let ya = null,
    t0 = 0;
  const T = 8 * m.pc,
    suena = (c, a, b) => {
      const s = m.s(b - a);
      c.t.forEach((x, j) => p.pon(coro(m, hz(m.raiz + oct + c.r + x), s, { vocal, a: 0.18, sem: j + 1 }), p.en(a), 0.5 * v, (j - 1) * 0.3));
      if (bajo) p.pon(voz(m, hz(m.raiz + oct - 12 + c.r), s, { n: 3, det: 9, corte: 420, a: 0.1, rel: 0.4, sos: 1 }), p.en(a), 0.5);
    };
  for (let k = 0; k <= T; k += (m.pc / 2) * cada) {
    const c = k < T ? ac(k) : null;
    if (c?.r === ya?.r && c?.t === ya?.t) continue;
    if (ya) suena(ya, t0, k);
    ya = c;
    t0 = k;
  }
  return p.sala(0.5, 3, { tam: 1.3, agudo: 4200 }).bombea(bombea, 0.6, 0.15);
};
/** Acorde corto y seco, como los de las máquinas de los noventa. */
const estaca = (m, c, oct, s, o = {}) =>
  junta(
    [...c.t, 12].map((x, j) =>
      voz(m, hz(m.raiz + oct + c.r + x), s, { n: 3, det: 13, corte: 700, env: 3, dec: 0.09, q: 1.5, d: 0.12, sos: 0.4, sem: j + 1, ...o }),
    ),
  );

/* ── melodías: semitonos sobre la tónica ── */

const JINGLE = `3:4 3:4 3:8 3:4 3:4 3:8 3:4 7:4 0:6 2:2 3:16 5:4 5:4 5:6 5:2 5:4 3:4 3:4 3:2 3:2 3:4 2:4 2:4 3:4 2:8 7:8
  3:4 3:4 3:8 3:4 3:4 3:8 3:4 7:4 0:6 2:2 3:16 5:4 5:4 5:6 5:2 5:4 3:4 3:4 3:2 3:2 7:4 7:4 5:4 2:4 0:16`;
const CELDA = '3:4 2:2 3:2 0:4 ',
  CELDA2 = '7:4 5:2 7:2 3:4 ',
  LLAMA = '12:4 12:2 12:2 10:2 8:2 7:4 7:2 7:2 5:2 3:2 5:4 5:2 5:2 7:2 5:2 0:4 0:2 0:2 0:4 ',
  CARILLON =
    CELDA.repeat(5) + '2:2 3:2 ' + CELDA2.repeat(5) + '8:2 10:2 ' + LLAMA.repeat(2) + '-5:2 -3:2 -1:2 0:2 2:2 3:2 5:2 7:2 5:4 3:4 5:4 2:4';
const CARBON = `0:4 0:4 7:4 7:4 5:4 3:4 2:4 0:4 -2:4 0:4 2:4 3:4 5:4 7:12 7:4 8:4 5:4 7:4 8:4 10:4 12:4 7:4 5:4 3:4 0:4 2:4 3:4 5:8 3:4 5:4
    7:8 8:4 7:4 7:4 5:4 3:4 2:4 0:8 3:2 2:2 0:4 5:8 3:4 5:4 7:4 8:4 10:4 12:4 7:4 5:4 3:4 2:4 0:12 12:2 10:2 8:2 7:2 5:2 3:2 2:2 -1:2`,
  CARBON1 = '0:4 0:4 7:4 7:4 5:4 3:4 2:4 0:4 -2:4 0:4 2:4 3:4 5:4 7:12';
const FUM = `0:3 -1:1 0:2 3:2 2:2 0:2 -1:2 -5:2 0:4 -1:4 0:8 0:3 -1:1 0:2 3:2 2:2 0:2 -1:2 -5:2 0:4 -1:4 0:6 2:1 2:1
  3:2 3:2 2:2 2:2 3:2 -2:2 -2:2 -2:2 3:2 3:2 2:2 2:2 3:6 2:1 3:1 5:3 3:1 2:2 0:2 -1:2 -5:2 -1:4 0:4 -1:4 0:8`;
const AZUCAR = `.:4 3:2 0:2 3:4 2:4 -1:4 0:4 -2:2 -2:2 -2:4 -3:2 -3:2 -3:4 -4:2 -4:2 -4:4 -5:2 0:2 -4:2 0:2 -5:4 .:4
  .:4 8:2 3:2 8:4 7:4 2:4 3:4 12:2 12:2 12:4 10:2 10:2 10:4 9:2 9:2 9:4 7:2 14:2 6:2 14:2 7:4 .:4`;
const REYES = `7:4 5:2 3:4 0:2 2:2 3:2 2:2 0:6 7:4 5:2 3:4 0:2 2:2 3:2 2:2 0:6 3:4 3:2 5:4 5:2 7:4 7:2 10:2 8:2 7:2 5:2 7:2 5:2 3:4 2:2 0:12`,
  ESTRELLA = `3:4 3:2 3:4 -2:2 3:4 0:2 3:6 3:4 3:2 3:4 -2:2 3:4 0:2 3:6 3:4 3:2 5:4 7:2 8:4 7:2 5:4 7:2 3:4 3:2 3:4 -2:2 3:4 0:2 2:6`;

const ESPERA = 'wa:8';

const CANCIONES = {
  /* Techno duro. Bombo con retumbo y el «Jingle Bells» en fa menor, a sierra. */
  acero: {
    n: 'Cascabel de acero',
    v: 'Jingle Bells, de James Pierpont, 1857',
    bpm: 150,
    raiz: 29,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgaw:8 wr:4 bhcGt:16 bhg:4 bhcga:8',
      caza: 'bhcGt:16 bhcGs:8 bhcGts:16 awr:4 bhcGts:16 bcGs:8',
    },
    pistas: {
      b: [
        -11,
        (m) => {
          const K = bombo(m, { f: hz(29), alto: 250, cae: 0.034, d: 0.17, s: 0.38, sat: 2.6, clic: 0.4, duro: 0.14 }),
            p = m.pista(4, 1);
          p.toca('X...X...X...X...|X...X...X...X...|X...X...X...X...|X...X...X..oX...', (i, v) => p.pon(K, i, v));
          return retumbo(p, 0.42);
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'x-o-x-o-x-o-x-oo', abierto: '..X...X...X...X.' });
          return cascabeles(m, p, '..x-..X-..x-..Xo', 0.55).bombea('X...', 0.5, 0.07);
        },
      ],
      c: [
        -21,
        (m) => {
          const p = m.pista(4),
            C = palmada(m, { d: 0.13 }),
            Y = [golpe(m, 'yunque', hz(65), 0.07, { sat: 1.6 }), golpe(m, 'yunque', hz(72), 0.05, { sat: 1.6 })];
          p.toca('...x..x....x..o.|...x..x...x..xo.', (i, v, k) => p.pon(Y[k % 2], i, v * 0.22, k % 3 ? 0.5 : -0.5));
          p.sala(0.35, 0.8);
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v * 0.9));
          return platos(m, p.sala(0.12, 1.1), { ride: 'x.X.x.X.x.X.x.X.' });
        },
      ],
      g: [
        -17,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 m0 m5/m0 M-2/M-5 m0 m0 m5/m0 M-5/m0');
          linea(p, m.sigue(p, '. 0 0! 0 . 0 0! 0 . 0 0! 0 . 0 0! 12', ac, 12), { corte: 170, env: 2.4, dec: 0.09, reso: 0.35, sub: 1 });
          return p.satura(1.8).bombea('X...', 0.9, 0.075);
        },
        true,
      ],
      G: [
        -15,
        (m) => {
          const p = m.pista(16, 1),
            ac = m.acordes('m0 m0 m0 m0 m5 m0 M-2 M-5 m0 m0 m0 M-4 m5 m0 M-5 m0');
          linea(p, m.sigue(p, '. 0! 0 0! . 0! 12 0! . 0! 0 0! . 12! 0 7!', ac, 12), {
            n: 2,
            det: 11,
            corte: 260,
            env: 2.8,
            dec: 0.085,
            reso: 0.62,
            barre: (x) => 0.7 - 0.7 * Math.cos(x * Math.PI * 4),
          });
          return p.satura(3.4).filtra('bajo', 5200).bombea('X...', 0.92, 0.075);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8);
          m.canta(p, JINGLE, 0.5, (n, t) => {
            p.pon(golpe(m, 'campana', hz(m.raiz + 48 + n), 0.42), p.en(t), 0.5);
            p.pon(golpe(m, 'celesta', hz(m.raiz + 60 + n), 0.25), p.en(t), 0.35, 0.3);
          });
          return p.eco(3, 0.4, 0.3).sala(0.32, 2.2).bombea('X...', 0.4, 0.09);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16),
            G = 'X.xXx.Xx';
          m.canta(p, JINGLE, 1, (n, t, d) => {
            for (let k = 0; k < d; k++)
              if (G[k % 8] !== '.') {
                const s = m.s(G[(k + 1) % 8] === '.' && k + 1 < d ? 1.7 : 0.8),
                  v = G[k % 8] === 'X' ? 1 : 0.7;
                p.pon(
                  voz(m, hz(m.raiz + 36 + n), s, { n: 7, det: 21, corte: 1500, env: 2.3, dec: 0.12, hp: 180, sos: 0.8 }),
                  p.en(t + k),
                  0.5 * v,
                );
                p.pon(voz(m, hz(m.raiz + 24 + n), s, { onda: 'cuadrada', n: 3, det: 9, corte: 1900, env: 1 }), p.en(t + k), 0.4 * v);
              }
            p.pon(golpe(m, 'campana', hz(m.raiz + 48 + n), 0.3), p.en(t), 0.42);
          });
          return p.satura(1.7).eco(3, 0.38, 0.2).sala(0.16, 1.5).bombea('X...', 0.7, 0.085);
        },
      ],
      s: [
        -19,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes('m0 m0 m0 m0 m5 m0 M-2 M-5 m0 m0 m0 M-4 m5 m0 M-5 m0');
          p.toca('..x..x....x..x..|..x..x....x.x.x.', (i, v, k) => p.pon(estaca(m, ac(k), 24, m.s(1.4)), i, v));
          return p.satura(1.6).eco(3, 0.45, 0.25).sala(0.35, 1.8).bombea('X...', 0.75, 0.085);
        },
      ],
      w: [-21, (m) => fondo(m, m.acordes('m0 m0 m5/m0 M-2/M-5 m0 m0 m5/m0 M-5/m0')), true],
      r: [-17, (m) => m.redoble()],
      f: [-16, (m) => m.relleno('........X.xxXxXX')],
    },
  },

  /* Drum and bass. El «Shchedryk» en sol menor: el dibujo va de tres en tres sobre un compás de cuatro. */
  carillon: {
    n: 'Carillón',
    v: 'Shchedryk, de Mykola Leontóvich, 1916',
    bpm: 174,
    raiz: 31,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgaw:8 awr:4 bhcGt:16 bhcg:4 bhcga:16',
      caza: 'bhcGt:16 bhcGs:8 bhcGts:16 awr:4 bhcGts:16 bhcG:8',
    },
    pistas: {
      b: [
        -12,
        (m) => {
          const K = bombo(m, { f: 54, alto: 230, cae: 0.024, d: 0.13, s: 0.26, sat: 2.4, clic: 0.7, duro: 0.12 }),
            C = caja(m, { f: 196, d: 0.075, ruido: 0.95, dr: 0.115, sat: 2.2 }),
            p = m.pista(4);
          p.toca('X.........X.....|X.........X.....|X.........X.....|X..x..x...X..x..', (i, v) => p.pon(K, i, v));
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v * 0.78));
          return p.sala(0.05, 0.5, { tam: 0.5 }).satura(1.15);
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'X.x-X.xoX-x.X.xo', abierto: '..............x.', tono: 600 });
          return cascabeles(m, p, 'x...X...x...X.o.', 0.5);
        },
      ],
      c: [
        -21,
        (m) => {
          const p = m.pista(4),
            C = caja(m, { f: 230, d: 0.04, ruido: 0.7, dr: 0.05 }),
            D = bombo(m, { f: 70, alto: 250, d: 0.07, s: 0.14, clic: 0.5 });
          p.toca('.......o.o.....o|..o....o.o....oo', (i, v, k) => p.pon(C, i, v * 0.9, k % 2 ? 0.3 : -0.3));
          p.toca('...o.......o....', (i, v) => p.pon(D, i, v * 0.8));
          return platos(m, p.sala(0.1, 0.6), { cerrado: '-xoxoxox-xoxoxox', ride: 'X...X.x.X...X.x.', tono: 480 });
        },
      ],
      g: [
        -16,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 m0 M-2 M-2 M-4 M-4 M-5 M-5');
          linea(p, m.sigue(p, '0! 0~ 0~ 0~ 0~ 0~ 0~ . . . 0! 0~ 0~ 0~ . 7', ac, 0), {
            n: 3,
            det: 19,
            corte: 300,
            env: 1,
            dec: 0.2,
            reso: 0.25,
            sub: 1,
            barre: (x) => 0.8 * Math.sin(x * Math.PI * 32),
          });
          return p.satura(1.6).bombea('X.........X.....', 0.7, 0.05);
        },
        true,
      ],
      G: [
        -14,
        (m) => {
          const p = m.pista(16, 1),
            ac = m.acordes('m0 m0 M-2 M-2 M-4 M-4 M-5 M-5 m0 m0 m0 m0 M-4 M-4 M-5 M-5'),
            R = [3, 6, 4, 8];
          linea(p, m.sigue(p, '0! 0~ 0~ . 0 0~ . 0! . 0 0! 0~ 0~ 12~ 0 .', ac, 0), {
            n: 4,
            det: 26,
            corte: 420,
            env: 1.2,
            dec: 0.1,
            reso: 0.4,
            empuje: 1.6,
            /* el gruñido: el filtro va y viene a un ritmo distinto en cada compás */
            barre: (x) => 1.7 * Math.sin(x * 16 * Math.PI * R[Math.floor(x * 16) % 4]) ** 2,
          });
          const q = p.copia().satura(3);
          q.filtra('banda', (x) => 520 * 2 ** (1.1 * Math.sin(x * Math.PI * 24)), 2.2).satura(2.4);
          p.filtra('bajo', 150, 0.8, 2);
          return p.suma(q, 0.55).bombea('X.........X.....', 0.75, 0.05);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8),
            ac = m.acordes('m0 m0 M-2 M-2 M-4 M-4 M-5 M-5');
          /* cada cuatro compases se recoloca: diez vueltas de seis pasos y cuatro notas de enlace */
          m.canta(p, CELDA.repeat(10) + '2:2 3:2 5:2 2:2 ' + CELDA2.repeat(10) + '8:2 7:2 5:2 2:2', 0.5, (n, t) => {
            p.pon(golpe(m, 'campana', hz(m.raiz + 48 + n), 0.3), p.en(t), 0.5, 0.2);
            p.pon(golpe(m, 'celesta', hz(m.raiz + 60 + n), 0.2), p.en(t), 0.4, -0.3);
          });
          p.toca('X...............', (i, v, k) => p.pon(golpe(m, 'campana', hz(m.raiz + 36 + ac(k).r), 1.1), i, 0.7));
          return p.eco(3, 0.35, 0.22).sala(0.34, 2.4).bombea('....X.......X...', 0.3, 0.06);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16);
          m.canta(p, CARILLON, 1, (n, t, d) => {
            const s = m.s(d * 0.86);
            p.pon(
              voz(m, hz(m.raiz + 36 + n), s, {
                onda: 'pulso',
                n: 5,
                det: 26,
                pwm: 0.3,
                desl: -4,
                tdesl: 0.025,
                corte: 2600,
                env: 1.6,
                hp: 220,
              }),
              p.en(t),
              0.5,
            );
            p.pon(voz(m, hz(m.raiz + 48 + n), s, { n: 5, det: 17, corte: 2400, env: 2, dec: 0.09, hp: 400, sem: 3 }), p.en(t), 0.36);
            p.pon(golpe(m, 'campana', hz(m.raiz + 48 + n), 0.22), p.en(t), 0.36);
          });
          return p.satura(1.8).eco(3, 0.3, 0.16).sala(0.18, 1.4).bombea('X...X.....X.X...', 0.45, 0.06);
        },
      ],
      s: [
        -19,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes('m0 m0 M-2 M-2 M-4 M-4 M-5 M-5 m0 m0 m0 m0 M-4 M-4 M-5 M-5');
          p.toca('X.....x.........|..x.....X.....x.', (i, v, k) => p.pon(estaca(m, ac(k), 24, m.s(2), { dec: 0.13 }), i, v));
          return p.satura(1.5).eco(3, 0.5, 0.3).sala(0.4, 2);
        },
      ],
      w: [-21, (m) => fondo(m, m.acordes('m0 m0 M-2 M-2 M-4 M-4 M-5 M-5'), { vocal: 'a', bombea: 'X.........X.....' }), true],
      r: [-17, (m) => m.redoble({ f: 210 })],
      f: [-15, (m) => m.relleno('....X..xX.xxXXXX', 170)],
    },
  },

  /* Hardcore industrial. «God Rest Ye» ya nació en menor: aquí lo cantan unos monjes sobre un bombo reventado. */
  carbon: {
    n: 'Carbón',
    v: 'God Rest Ye Merry, Gentlemen, tradicional inglesa',
    bpm: 165,
    raiz: 28,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgaw:8 wr:4 bhcGt:16 bhg:4 bhcga:16',
      caza: 'bhcGt:16 bcGs:8 bhcGts:16 awr:4 bhcGts:16 bhcG:8',
    },
    pistas: {
      b: [
        -10,
        (m) => {
          const K = bombo(m, { f: hz(27.7), alto: 300, cae: 0.03, d: 0.1, s: 0.34, cuerpo: 0.1, sat: 5, clic: 0.5, duro: 0.3 }),
            p = m.pista(4, 1);
          return p.toca('X...X...X...X...|X...X...X...X...|X...X...X...X...|X...X...X.x.X.x.', (i, v) => p.pon(K, i, v));
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'o-xoo-xoo-xoo-xx', abierto: '..X...X...X...X.', tono: 500 });
          return cascabeles(m, p, 'x.x.X.x.x.x.X.xx', 0.45).bombea('X...', 0.5, 0.06);
        },
      ],
      c: [
        -20,
        (m) => {
          const p = m.pista(4),
            C = caja(m, { f: 165, d: 0.1, ruido: 1, dr: 0.15, sat: 3, agudo: 900 }),
            Y = [golpe(m, 'yunque', hz(52), 0.12, { sat: 2.5 }), golpe(m, 'yunque', hz(59), 0.09, { sat: 2.5 })];
          p.toca('..........x.....|......x.....x.x.', (i, v, k) => p.pon(Y[(k >> 2) % 2], i, v * 0.4, k % 4 ? 0.4 : -0.4));
          p.sala(0.5, 1.2);
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v * 0.7));
          return platos(m, p.sala(0.14, 0.9), { ride: 'X.x.X.x.X.x.X.x.', tono: 460 }).satura(1.4);
        },
      ],
      g: [
        -17,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 m0 M-4 M-5');
          linea(p, m.sigue(p, '. . 0! . . . 0! 0 . . 0! . . . 0! 12', ac, 12, 1.2), {
            onda: 'cuadrada',
            corte: 240,
            env: 2.6,
            dec: 0.08,
            reso: 0.4,
            sub: 0.5,
          });
          return p.satura(2.2).bombea('X...', 0.9, 0.09);
        },
        true,
      ],
      G: [
        -15,
        (m) => {
          const p = m.pista(16, 1),
            ac = m.acordes('m0 m0 M-4 M-5 m5 M3 M-4 M-2 M3 M-5 M-4 m5 M3 M-5 m0 M-5');
          linea(p, m.sigue(p, '. 0 0! 0! . 0 12! 0 . 0 0! 0! . 12! 0! 12~', ac, 12), {
            onda: 'cuadrada',
            corte: 330,
            env: 3,
            dec: 0.07,
            reso: 0.78,
            barre: (x) => 0.8 * Math.sin(x * Math.PI * 8) ** 2,
          });
          return p.satura(5).filtra('bajo', 5600).bombea('X...', 0.92, 0.085);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8),
            ac = m.acordes('m0 m0 M-4 M-5'),
            S = [0, 1, 2, 3, 2, 1, 2, 1];
          m.canta(p, CARBON1, 1, (n, t, d) => {
            /* la primera nota es la anacrusa: cae en el último tiempo de la vuelta anterior */
            p.pon(golpe(m, 'campana', hz(m.raiz + 48 + n), 0.3 + d * 0.05), p.en(t - 4), 0.62);
            p.pon(golpe(m, 'campana', hz(m.raiz + 36 + n), 0.5), p.en(t - 4), 0.3, -0.2);
          });
          p.toca('xoxoxoxoxoxoxoxo', (i, v, k) => {
            const c = ac(k);
            p.pon(
              golpe(m, 'celesta', hz(m.raiz + 48 + c.r + (S[k % 8] === 3 ? 12 : c.t[S[k % 8]])), 0.13),
              i,
              v * 0.26,
              k % 2 ? 0.5 : -0.5,
            );
          });
          return p.sala(0.42, 2.8).bombea('X...', 0.45, 0.09);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16);
          m.canta(p, CARBON, 1, (n, t, d) => {
            const s = m.s(d * 0.9);
            p.pon(
              voz(m, hz(m.raiz + 36 + n), s, { n: 7, det: 24, corte: 3200, env: 1.5, hp: 160, sos: 0.85, vib: 0.4 }),
              p.en(t - 4),
              0.52,
            );
            p.pon(voz(m, hz(m.raiz + 24 + n), s, { onda: 'cuadrada', n: 3, det: 12, corte: 2200, env: 1.2, sos: 0.9 }), p.en(t - 4), 0.42);
            p.pon(coro(m, hz(m.raiz + 36 + n), s, { vocal: 'a', a: 0.03, rel: 0.15 }), p.en(t - 4), 0.8);
          });
          return p.satura(2).sala(0.24, 1.8).bombea('X...', 0.72, 0.1);
        },
      ],
      s: [
        -19,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes('m0 m0 M-4 M-5 m5 M3 M-4 M-2 M3 M-5 M-4 m5 M3 M-5 m0 M-5');
          /* la sirena de las raves: una octava que sube de golpe y se queda chirriando */
          p.toca('X...............|........X.....x.', (i, v, k) => {
            const c = ac(k),
              o = { onda: 'pulso', n: 6, det: 34, pwm: 0.35, desl: -12, tdesl: 0.045, corte: 3800, hp: 300, d: 0.3, sos: 0.5, rel: 0.2 };
            p.pon(junta([0, 7, 12].map((x, j) => voz(m, hz(m.raiz + 24 + c.r + x), m.s(5), { ...o, sem: j + 1 }))), i, v);
          });
          return p.satura(2.2).eco(3, 0.4, 0.22).sala(0.32, 1.8).bombea('X...', 0.7, 0.09);
        },
      ],
      w: [-20, (m) => fondo(m, m.acordes('q0 q0 q-4 q-5'), { oct: 24 }), true],
      r: [-17, (m) => m.redoble({ f: 170, sirena: 24 })],
      f: [-15, (m) => m.relleno('........XxXxXXXX', 130)],
    },
  },

  /* Ácido. Dos líneas de 303 inventada y un robot que dice «fum, fum, fum». */
  fum: {
    n: 'Fum, fum, fum',
    v: 'Fum, fum, fum, tradicional catalana',
    bpm: 145,
    raiz: 33,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgas:8 wr:4 bhcGts:16 bhg:4 bhcgaw:16',
      caza: 'bhcGts:16 bhcG:8 bhcGts:16 awsr:4 bhcGts:16 bcG:8',
    },
    pistas: {
      b: [
        -11,
        (m) => {
          const K = bombo(m, { f: hz(32.6), alto: 235, cae: 0.028, d: 0.15, s: 0.36, sat: 2.2, clic: 0.6, duro: 0.1 }),
            p = m.pista(4, 1);
          p.toca('X...X...X...X...|X...X...X...X...|X...X...X...X...|X...X...X...X.o.', (i, v) => p.pon(K, i, v));
          return retumbo(p, 0.22, 'X...', 120);
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'xoxoxoxoxoxoxoxx', abierto: '..X...X...X...X.', tono: 570 });
          return cascabeles(m, p, '-x.x-x.x-x.x-xxx', 0.42).bombea('X...', 0.45, 0.07);
        },
      ],
      c: [
        -21,
        (m) => {
          const p = m.pista(4),
            C = palmada(m, { f: 1450, d: 0.1 }),
            T = [150, 112, 200].map((f) => bombo(m, { f, alto: f * 2.2, cae: 0.02, d: 0.07, s: 0.16, clic: 0.3, sat: 1.4 }));
          p.toca('...x..x...x.x...|...x..x..x..x.xx', (i, v, k) => p.pon(T[k % 3], i, v * 0.34, ((k % 3) - 1) * 0.5));
          p.sala(0.2, 0.6);
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v));
          return platos(m, p.sala(0.1, 1), { ride: 'x.x.x.x.x.x.x.x.' });
        },
      ],
      g: [
        -17,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 M-5/m0 m0 M-5/m0 M3 M3 m5/M-5 m0');
          linea(p, m.sigue(p, '0! . 0 12~ . 0 0! . 0 . 12! 0~ . 0 7~ 0 | 0! . 0 0 . 12! 12~ 0~ . 0 0! . 3 . 7! 0~', ac, 12), {
            corte: 230,
            env: 2.3,
            dec: 0.13,
            reso: 0.8,
            sub: 1,
          });
          return p.satura(2).bombea('X...', 0.75, 0.08);
        },
      ],
      G: [
        -14,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes('m0 M-5/m0 m0 M-5/m0 M3 M3 m5/M-5 m0'),
            q = m.pista(16, 1),
            b = m.pista(16, 1);
          linea(q, m.sigue(q, '0! 0 12! 0~ . 0! 0 12~ 24! 0~ 0 0! . 12! 7~ 0! | 0! 12~ 0 0! . 0 24! 12~ 0! . 0! 7 12! 0~ 3! 12~', ac, 12), {
            corte: 340,
            env: 3.2,
            dec: 0.15,
            reso: 0.95,
            /* se abre poco a poco durante ocho compases y vuelve a empezar */
            barre: (x) => 1.9 * ((x * 2) % 1),
          });
          q.satura(6).filtra('alto', 240);
          linea(b, m.sigue(b, '. 0 0! 0', ac, 12), { corte: 200, env: 1.6, dec: 0.08, reso: 0.2, sub: 1 });
          p.suma({ L: q.L, R: q.L, n: q.n }, 0.75).eco(3, 0.35, 0.22).suma({ L: b.L, R: b.L, n: b.n }, 1.1);
          return p.bombea('X...', 0.85, 0.08);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8);
          m.canta(p, FUM, 1, (n, t, d) => {
            p.pon(golpe(m, 'celesta', hz(m.raiz + 48 + n), 0.3), p.en(t), 0.6);
            p.pon(
              voz(m, hz(m.raiz + 36 + n), m.s(Math.min(d, 2) * 0.6), {
                onda: 'cuadrada',
                n: 2,
                det: 8,
                corte: 900,
                env: 2.6,
                dec: 0.06,
                d: 0.1,
                sos: 0.2,
              }),
              p.en(t),
              0.36,
            );
          });
          return p.eco(3, 0.5, 0.36).sala(0.25, 1.8).bombea('X...', 0.4, 0.08);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16);
          m.canta(p, FUM, 1, (n, t, d) => {
            const s = m.s(d * 0.8),
              alta = t >= 8 * m.pc;
            p.pon(voz(m, hz(m.raiz + 36 + n), s, { n: 7, det: 22, corte: 1900, env: 2.2, dec: 0.1, hp: 170, sos: 0.75 }), p.en(t), 0.5);
            p.pon(voz(m, hz(m.raiz + 24 + n), s, { onda: 'cuadrada', n: 3, det: 10, corte: 1700, env: 1.4 }), p.en(t), 0.4);
            if (alta) p.pon(voz(m, hz(m.raiz + 48 + n), s, { n: 5, det: 14, corte: 3200, env: 1.4, hp: 500, sem: 5 }), p.en(t), 0.34);
          });
          return p.satura(1.8).eco(3, 0.35, 0.2).sala(0.16, 1.4).bombea('X...', 0.7, 0.085);
        },
      ],
      s: [
        -17,
        (m) => {
          const p = m.pista(8),
            F = [0, -1, 0].map((n) =>
              junta([fum(m, hz(m.raiz + 12 + n), m.s(3.8)), fum(m, hz(m.raiz + 24 + n), m.s(3.8), { sem: 2 })], 0.8),
            );
          for (const c of [1, 3, 7]) F.forEach((x, k) => p.pon(x, p.en(c * 16 + k * 4), 0.9, (k - 1) * 0.35));
          return p.satura(1.8).eco(3, 0.3, 0.22).sala(0.2, 1.4);
        },
      ],
      w: [-22, (m) => fondo(m, m.acordes('m0 M-5/m0 m0 M-5/m0 M3 M3 m5/M-5 m0'), { vocal: 'u' }), true],
      r: [-17, (m) => m.redoble()],
      f: [-16, (m) => m.relleno('........X..xX.XX', 160)],
    },
  },

  /* Ritmo partido y bajo que habla. El hada de azúcar baja la escalera semitono a semitono y el bajo va detrás. */
  azucar: {
    n: 'Azúcar',
    v: 'Danza del hada de azúcar, de Chaikovski, 1892',
    bpm: 160,
    raiz: 28,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgaw:8 awr:4 bhcGt:16 bhcg:4 bhcga:16',
      caza: 'bhcGt:16 bhcGs:8 bhcGts:16 awr:4 bhcGts:16 bcGs:8',
    },
    pistas: {
      b: [
        -11,
        (m) => {
          const K = bombo(m, { f: 50, alto: 250, cae: 0.027, d: 0.15, s: 0.32, sat: 3, clic: 0.6, duro: 0.2 }),
            C = caja(m, { f: 180, d: 0.09, ruido: 1, dr: 0.13, sat: 2.6, agudo: 1200 }),
            p = m.pista(4);
          p.toca('X..X......X.....|X..X...x..X..x..|X..X......X.....|X..X..X...X.x.x.', (i, v) => p.pon(K, i, v));
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v * 0.8));
          return p.sala(0.06, 0.6, { tam: 0.6 }).satura(1.2);
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'x.xxx.x-x.xxx.xx', abierto: '......X.......X.', tono: 640 });
          return cascabeles(m, p, '..x...x...x...x.', 0.6);
        },
      ],
      c: [
        -20,
        (m) => {
          const p = m.pista(4),
            K = bombo(m, { f: 50, alto: 250, cae: 0.02, d: 0.09, s: 0.2, sat: 2.5, clic: 0.5 }),
            C = palmada(m, { f: 1600, d: 0.09 }),
            G = caja(m, { f: 250, d: 0.03, ruido: 0.8, dr: 0.04 });
          p.toca('.......o.o.....o|.o.....o.o..o.oo', (i, v, k) => p.pon(G, i, v, k % 2 ? 0.4 : -0.4));
          p.toca('....X.......X...', (i, v) => p.pon(C, i, v * 0.8));
          p.sala(0.14, 0.8);
          p.toca('X...X...X...X...', (i, v) => p.pon(K, i, v * 0.55));
          return platos(m, p, { cerrado: 'oxoxoxoxoxoxoxox', ride: 'x...x...x...x.x.', tono: 610 });
        },
      ],
      g: [
        -16,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 m0/d-2 d-3/d-4 m0/M-5 M-4 M-5/m0 d-2/d-3 M-5');
          linea(p, m.sigue(p, '0! . 0 0 . 0! . 0 0 . 0! . 0 0 12! 0~', ac, 12), {
            onda: 'cuadrada',
            corte: 200,
            env: 2.4,
            dec: 0.09,
            reso: 0.45,
            sub: 0.5,
          });
          return p.satura(2).bombea('X..X......X.....', 0.75, 0.055);
        },
        true,
      ],
      G: [
        -14,
        (m) => {
          const p = m.pista(16, 1),
            ac = m.acordes(`m0 m0/d-2 d-3/d-4 m0/M-5 M-4 M-5/m0 d-2/d-3 M-5
              m0 m0/d-2 d-3/d-4 m0/M-5 m0/M-2 M-4/M-5 d-6/M-10 m-12/M-5`),
            R = [2, 4, 3, 6, 8, 4, 2, 12];
          linea(p, m.sigue(p, '0! 0~ . 0! 0~ 0~ . 0 0! . 0! 0~ 12~ 0 0! 0~', ac, 12), {
            n: 3,
            det: 20,
            corte: 520,
            env: 1.4,
            dec: 0.12,
            reso: 0.3,
            empuje: 2,
          });
          /* dos formantes que se mueven a la vez: suena a algo que intenta hablar */
          const lfo = (x) => 0.5 - 0.5 * Math.cos(x * 32 * Math.PI * R[Math.floor(x * 32) % 8]),
            q = p.copia().satura(4),
            q2 = q.copia();
          q.filtra('banda', (x) => 330 + 620 * lfo(x), 4);
          q2.filtra('banda', (x) => 2300 - 1100 * lfo(x), 5);
          q.suma(q2, 0.7).satura(3);
          p.filtra('bajo', 170, 0.8, 2);
          return p.suma(q, 0.6).bombea('X..X......X.....', 0.8, 0.055);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8);
          m.canta(p, AZUCAR, 1, (n, t) => {
            p.pon(golpe(m, 'celesta', hz(m.raiz + 60 + n), 0.34, { clic: 0.05 }), p.en(t), 0.7);
            p.pon(golpe(m, 'celesta', hz(m.raiz + 48 + n), 0.4), p.en(t), 0.4, -0.3);
          });
          return p.eco(3, 0.4, 0.26).sala(0.4, 2.6);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16),
            /* la última vuelta: carrera hacia abajo, con el bajo pisándole los talones */
            fin = '12:1 0:1 12:1 0:1 11:1 -1:1 11:1 -1:1 10:1 -2:1 10:1 -2:1 9:1 -3:1 9:1 -3:1 '.concat(
              '8:1 -4:1 8:1 -4:1 7:1 -5:1 7:1 -5:1 6:1 -6:1 6:1 -6:1 5:1 -7:1 5:1 -7:1 3:2 3:2 3:4 2:2 2:2 2:4 0:2 2:2 3:2 5:2 7:2 6:2 7:4',
            );
          m.canta(p, `${AZUCAR} ${AZUCAR.split('\n')[0]} ${fin}`, 1, (n, t, d) => {
            const s = m.s(Math.min(d, 3) * 0.62);
            p.pon(
              voz(m, hz(m.raiz + 48 + n), s, { n: 7, det: 19, corte: 1600, env: 2.6, dec: 0.08, hp: 260, d: 0.12, sos: 0.55 }),
              p.en(t),
              0.5,
            );
            p.pon(voz(m, hz(m.raiz + 36 + n), s, { onda: 'cuadrada', n: 3, det: 9, corte: 1500, env: 2, dec: 0.08 }), p.en(t), 0.44);
            p.pon(golpe(m, 'celesta', hz(m.raiz + 60 + n), 0.22), p.en(t), 0.5);
          });
          return p.satura(1.8).eco(3, 0.35, 0.22).sala(0.2, 1.6).bombea('X..XX.....X.X...', 0.45, 0.055);
        },
      ],
      s: [
        -18,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes(`m0 m0/d-2 d-3/d-4 m0/M-5 M-4 M-5/m0 d-2/d-3 M-5
              m0 m0/d-2 d-3/d-4 m0/M-5 m0/M-2 M-4/M-5 d-6/M-10 m-12/M-5`);
          p.toca('....x...........|........x.xX....|x.xX....x.xX....|........x.......', (i, v, k) =>
            p.pon(estaca(m, ac(k), 24, m.s(1.5), { corte: 900 }), i, v),
          );
          return p.satura(1.8).eco(3, 0.4, 0.22).sala(0.36, 1.8);
        },
      ],
      w: [
        -21,
        (m) => {
          const p = fondo(m, m.acordes('m0 m0/d-2 d-3/d-4 m0/M-5 M-4 M-5/m0 d-2/d-3 M-5'), { vocal: 'a', bombea: 'X..X......X.....' }),
            w = (Math.PI * 2) / (m.com / 16);
          /* trémolo, como las cuerdas de miedo */
          for (let i = 0; i < p.n; i++) {
            const e = 0.68 + 0.32 * Math.cos(i * w);
            p.L[i] *= e;
            p.R[i] *= e;
          }
          return p;
        },
        true,
      ],
      r: [-17, (m) => m.redoble({ f: 200 })],
      f: [-15, (m) => m.relleno('....x.x.X.xXXxXX', 150)],
    },
  },

  /* Galope oscuro, de tres en tres. Los Reyes llegan en moto. */
  reyes: {
    n: 'Tres reyes',
    v: 'We Three Kings, de John Henry Hopkins, 1857',
    bpm: 152,
    pc: 12,
    raiz: 34,
    forma: {
      espera: ESPERA,
      ronda: 'bhcga:8 bhcgaw:8 wr:4 bhcGt:16 bhg:4 bhcga:16',
      caza: 'bhcGt:16 bhcGs:8 bhcGts:16 awr:4 bhcGts:16 bcGs:8',
    },
    pistas: {
      b: [
        -11,
        (m) => {
          const K = bombo(m, { f: hz(33.6), alto: 240, cae: 0.028, d: 0.14, s: 0.34, sat: 3, clic: 0.55, duro: 0.2 }),
            p = m.pista(4, 1);
          return p.toca('X..X..X..X..|X..X..X..X..|X..X..X..X..|X..X..X..X.x', (i, v) => p.pon(K, i, v));
        },
      ],
      h: [
        -25,
        (m) => {
          const p = platos(m, m.pista(4), { cerrado: 'x-xx-xx-xx-x', abierto: '.X..X..X..X.', tono: 520 });
          return cascabeles(m, p, 'x.xx.xx.xx.x', 0.55).bombea('X..', 0.45, 0.06);
        },
      ],
      c: [
        -21,
        (m) => {
          const p = m.pista(4),
            C = palmada(m, { f: 1150, d: 0.14 }),
            S = caja(m, { f: 170, d: 0.09, dr: 0.14, sat: 2 }),
            T = [110, 86].map((f) => bombo(m, { f, alto: f * 2.2, cae: 0.03, d: 0.1, s: 0.22, clic: 0.3 }));
          p.toca('.....x.....x|.....x..x.xx', (i, v, k) => p.pon(T[k % 2], i, v * 0.5, k % 2 ? 0.4 : -0.4));
          p.toca('...X.....X..', (i, v) => p.pon(C, i, v * 0.7).pon(S, i, v * 0.5));
          return platos(m, p.sala(0.2, 1.3), { ride: 'x.xx.xx.xx.x', tono: 500 });
        },
      ],
      g: [
        -16,
        (m) => {
          const p = m.pista(8, 1),
            ac = m.acordes('m0 M-5/m0 m0 M-5/m0 M3/M-2 m0/M-4 m5/M-5 m0');
          linea(p, m.sigue(p, '. 0! 0 . 0! 0 . 0! 0 . 0! 12', ac, 0, 0.8), {
            n: 2,
            det: 9,
            corte: 260,
            env: 2,
            dec: 0.08,
            reso: 0.35,
            sub: 1,
          });
          return p.satura(2).bombea('X..', 0.85, 0.07);
        },
        true,
      ],
      G: [
        -14,
        (m) => {
          const p = m.pista(16, 1),
            ac = m.acordes(`m0 M-5/m0 m0 M-5/m0 M3/M-2 m0/M-4 m5/M-5 m0
              M3 M-4/M3 M3 M-4/M3 M3/M-2 M-4/M-2 M3 M-4/M-5`);
          linea(p, m.sigue(p, '. 0! 0! . 0! 12! . 0! 0! . 12! 0!', ac, 12, 0.85), {
            n: 4,
            det: 18,
            corte: 480,
            env: 2.6,
            dec: 0.09,
            reso: 0.45,
            sub: 0.5,
            empuje: 1.6,
            barre: (x) => 0.6 - 0.6 * Math.cos(x * Math.PI * 4),
          });
          return p.satura(3).filtra('bajo', 6000).bombea('X..', 0.88, 0.07);
        },
      ],
      a: [
        -17.5,
        (m) => {
          const p = m.pista(8),
            ac = m.acordes('m0 M-5/m0 m0 M-5/m0 M3/M-2 m0/M-4 m5/M-5 m0'),
            S = [0, 1, 2, 3, 2, 1];
          m.canta(p, REYES, 1, (n, t, d) => {
            p.pon(golpe(m, 'campana', hz(m.raiz + 36 + n), 0.25 + d * 0.05), p.en(t), 0.6);
            p.pon(golpe(m, 'celesta', hz(m.raiz + 48 + n), 0.3), p.en(t), 0.4, 0.3);
          });
          p.toca('xoooooxooooo', (i, v, k) => {
            const c = ac(k),
              x = S[k % 6];
            p.pon(
              voz(m, hz(m.raiz + 36 + c.r + (x === 3 ? 12 : c.t[x])), m.s(0.6), {
                n: 2,
                det: 7,
                corte: 700,
                env: 2.4,
                dec: 0.05,
                sos: 0.3,
              }),
              i,
              v * 0.3,
              k % 2 ? 0.5 : -0.5,
            );
          });
          return p.eco(2, 0.4, 0.22).sala(0.3, 2.2).bombea('X..', 0.4, 0.07);
        },
      ],
      t: [
        -14,
        (m) => {
          const p = m.pista(16);
          m.canta(p, `${REYES} ${ESTRELLA}`, 1, (n, t, d) => {
            const s = m.s(d * 0.88),
              /* metales: el filtro tarda un poco en abrirse */
              o = { n: 6, det: 17, a: 0.012, corte: 3600, env: -1.1, dec: 0.05, sos: 0.85, vib: 0.5, hp: 140 };
            p.pon(voz(m, hz(m.raiz + 36 + n), s, o), p.en(t), 0.5);
            p.pon(voz(m, hz(m.raiz + 24 + n), s, { ...o, onda: 'cuadrada', n: 3, corte: 2200 }), p.en(t), 0.42);
            p.pon(voz(m, hz(m.raiz + 29 + n + 2), s, { ...o, n: 3, corte: 1800, sem: 4 }), p.en(t), 0.24);
            if (t >= 8 * m.pc) p.pon(voz(m, hz(m.raiz + 48 + n), s, { ...o, n: 5, hp: 500, sem: 7 }), p.en(t), 0.32);
          });
          return p.satura(1.9).eco(2, 0.3, 0.16).sala(0.24, 1.9).bombea('X..', 0.66, 0.08);
        },
      ],
      s: [
        -19,
        (m) => {
          const p = m.pista(16),
            ac = m.acordes(`m0 M-5/m0 m0 M-5/m0 M3/M-2 m0/M-4 m5/M-5 m0
              M3 M-4/M3 M3 M-4/M3 M3/M-2 M-4/M-2 M3 M-4/M-5`);
          p.toca('X.....x.....|X.....x..x.x', (i, v, k) => {
            const c = ac(k);
            p.pon(
              junta(c.t.map((x, j) => coro(m, hz(m.raiz + 24 + c.r + x), m.s(1.8), { vocal: 'a', a: 0.012, rel: 0.12, sem: j + 1 }))),
              i,
              v,
            );
            p.pon(estaca(m, c, 24, m.s(1.6)), i, v * 0.5);
          });
          return p.satura(1.6).sala(0.42, 2.2).bombea('X..', 0.5, 0.06);
        },
      ],
      w: [-21, (m) => fondo(m, m.acordes('m0 M-5/m0 m0 M-5/m0 M3/M-2 m0/M-4 m5/M-5 m0'), { bombea: 'X..' }), true],
      r: [-17, (m) => m.redoble({ f: 180 })],
      f: [-15, (m) => m.relleno('......X.xXxX', 140)],
    },
  },
};

export { CANCIONES };
