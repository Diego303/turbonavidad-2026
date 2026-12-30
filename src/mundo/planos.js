/** Mapas a mano: los que no salen de la cuadrícula del pueblo. Mismas reglas: semilla, regalos, carta y todo alcanzable. */
import { TAU, clamp, hyp, pick2, rng, ruido, suave, v3 } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import { CAJA, CIL, ESF, Lote, M4, PINO, ROCA } from './geo.js';
import { MAT } from './materiales.js';
import { crea } from '../actores/especiales.js';
import {
  argolla,
  bidon,
  cajones,
  carta,
  casa,
  conte,
  despejada,
  farola,
  hoguera,
  petardos,
  pieza,
  pisadas,
  puesto,
  rodadas,
  salida,
  tienda,
  torre,
  trasto,
  valla,
} from './piezas.js';
import { ENTRADA, MURO, puebla } from './generador.js';
import { mapaRiesgo } from './mapaRiesgo.js';
import { mapaTienda } from './mapaTienda.js';
import { Jugador } from '../actores/jugador.js';
import { regalo } from '../juego/objetos.js';
import { nace } from '../juego/laboratorio.js';
import * as T from 'three';

/** Terreno, empalizada, bosque, jugador y salida. `alto(x, z, n)`: relieve dentro de la valla. */
function solar(J, d, { alto = () => 0, apagado, faroles = true, cerrado = true, ini = [0, ENTRADA], fin = [0, ENTRADA + 1], antes } = {}) {
  const r = (J.r = rng(d.sem)),
    n = ruido(d.sem),
    B = MURO,
    h = (x, z) => {
      const b = suave(B + 1, B + 26, Math.max(Math.abs(x), Math.abs(z)));
      return alto(x, z, n) + (b && b * (4 + n.fbm(x * 0.05, z * 0.05, 3) * 9) * (Math.abs(x) < 6 && z > 0 ? 0.15 : 1));
    },
    w = (J.w = new Mundo({ tam: 98, sem: d.sem, alto: h, rs: 27 }));
  w.margen = 4;
  w.humos = [];
  w.apagado = !!apagado;
  J.ag = [];
  J.torres = [];
  w.suelo(170);
  const B0 = cerrado ? 1 : 0;
  for (const [a, b, c, e] of [
    [-B, -B, B, -B],
    [-B, -B, -B, B],
    [B, -B, B, B],
    [-B, B, -3.4, B],
    [3.4, B, B, B],
  ])
    if (B0) valla(w, a, b, c, e);
  if (faroles) for (const s of [-1, 1]) farola(w, s * 3.2, B + 0.9, '#ffb060', s < 0 ? 22 : 0, 3.6, 14);
  w.claros.push([0, 44, 9], [0, ENTRADA, 7]);
  /* lo que haya que levantar antes de poner a nadie encima */
  antes?.(w, r, n);
  J.jug = new Jugador(J, ...ini, Math.PI);
  J.sal = salida(J, ...fin);
  return { r, n, w };
}
/** Bosque de fuera, regalos (el primero junto a la entrada), petardos y carta, sobre los puntos dados. */
function remata(J, d, puntos, { boom = 8, bosque = 150 } = {}) {
  const { w, r } = J,
    B = MURO,
    K = ['bola', 'cascabel', 'turron', 'sorpresa'].sort(() => r() - 0.5),
    en = (a) => {
      const c = pick2(r, puntos);
      return w.hueco(r, c.x, c.z, a, 0.8);
    };
  w.bosque(bosque, (x, z) => Math.max(-x, -z) > B + 1.8 || (Math.max(x, z) > B + 10 && !(Math.abs(x) < 6 && z > 0)));
  for (let i = 0; i < boom; i++) petardos(J, ...en(4));
  carta(J, ...en(3));
  regalo(J, ...w.hueco(r, r() < 0.5 ? 3.5 : -3.5, ENTRADA - 6, 1.5, 0.7), K[0]);
  for (let i = 1; i < 4; i++) regalo(J, ...en(3.5), K[i]);
}
/** Pared de tablones, baja para que la cámara vea dentro. */
function muro(w, x0, z0, x1, z1, h = 2.3, col = '#5a3a22') {
  const l = hyp(x1 - x0, z1 - z0),
    yaw = Math.atan2(-(z1 - z0), x1 - x0),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    y = w.h(x, z);
  pieza(w, 'madera', CAJA(l + 0.3, h, 0.3, 0.03), x, y + h / 2, z, yaw, col);
  pieza(w, 'madera', CAJA(l + 0.4, 0.16, 0.42, 0.03), x, y + h, z, yaw, '#2c1d14');
  pieza(w, 'piedra', CAJA(l + 0.36, 0.14, 0.4, 0.05), x, y + h + 0.13, z, yaw, '#dfe8f8');
  for (let i = 0, n = Math.max(1, Math.round(l / 3)); i <= n; i++)
    pieza(w, 'madera', CAJA(0.36, h, 0.44, 0.03), x0 + ((x1 - x0) * i) / n, y + h / 2, z0 + ((z1 - z0) * i) / n, yaw, '#2c1d14');
  w.caja(x, z, l / 2 + 0.1, 0.16, yaw, y - 1, y + h);
}
/** Mesa larga con jarras y galletas; se puede saltar por encima con el gancho, no andando. */
function mesa(w, r, x, z, yaw, l = 3.4) {
  const y = w.h(x, z);
  w.lo.madera.add(CAJA(l, 0.12, 1.1, 0.03), M4(x, y + 0.86, z, yaw), '#7a5533');
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (const a of [-1, 1])
    w.lo.madera.add(CAJA(0.16, 0.8, 0.8, 0.02), M4(x + a * (l / 2 - 0.4) * c, y + 0.42, z - a * (l / 2 - 0.4) * s, yaw), '#4a321e');
  for (let i = 0; i < 5; i++) {
    const a = -l / 2 + 0.5 + (i * (l - 1)) / 4,
      b = (r() - 0.5) * 0.6,
      X = x + a * c + b * s,
      Z = z - a * s + b * c;
    i % 2
      ? pieza(w, 'liso', CIL(0.1, 0.1, 0.24, 9), X, y + 1.04, Z, 0, '#c79a55')
      : pieza(w, 'liso', CIL(0.17, 0.17, 0.05, 9), X, y + 0.95, Z, 0, '#8a4a22');
  }
  w.caja(x, z, l / 2, 0.55, yaw, y - 1, y + 0.95);
}
/** Horno de pan: piedra, boca encendida. Alumbra en la oscuridad. */
function horno(J, x, z, dz) {
  const w = J.w,
    y = w.h(x, z);
  pieza(w, 'piedra', CAJA(2.6, 1.9, 1.6, 0.1), x, y + 0.95, z, 0, '#6a5a55');
  pieza(w, 'piedra', CIL(0.55, 0.75, 1.5, 8), x, y + 2.5, z, 0, '#5b4d49');
  pieza(w, 'luz', CAJA(1.1, 0.7, 0.1, 0.02), x, y + 0.8, z + dz * 0.8, 0, new T.Color(6, 2, 0.4));
  w.caja(x, z, 1.3, 0.8, 0, y - 1, y + 2.6);
  w.fuegos.push([x, y + 0.7, z + dz * 1]);
  w.luzP(x, y + 1.3, z + dz * 1.8, '#ff8a3e', 14, 12);
  J.lumbres.push([x, z + dz * 2, 6.5, 0.9]);
}

const PLANOS = {
  riesgo: mapaRiesgo,
  tienda: mapaTienda,
  /** La cantina: un barracón de cuatro salas, sin techo, con tres puertas y hornos encendidos. */
  cantina(J, d) {
    const { w, r } = solar(J, d, { apagado: true }),
      X = 25,
      N = -27,
      S = 15;
    w.lo.madera.add(CAJA(X * 2, 0.14, S - N, 0.02), M4(0, -0.01, (S + N) / 2), '#4d3626');
    for (let i = -12; i <= 12; i++) w.lo.madera.add(CAJA(0.05, 0.02, S - N, 0.005), M4(i * 2, 0.065, (S + N) / 2), '#33231a');
    const m = (...q) => muro(w, ...q);
    /* fuera: puerta al sur, y una a cada lado */
    m(-X, S, -2.2, S);
    m(2.2, S, X, S);
    m(-X, N, X, N);
    m(-X, S, -X, -3);
    m(-X, -8, -X, N);
    m(X, S, X, -3);
    m(X, -8, X, N);
    /* dentro: cruz con cuatro pasos */
    m(-X, -6, -15, -6);
    m(-10.5, -6, -2.2, -6);
    m(2.2, -6, 10.5, -6);
    m(15, -6, X, -6);
    m(0, -6, 0, -13);
    m(0, -18, 0, N);
    for (const [x, z, g] of [
      [-15, 9, 0],
      [-15, 3, 0],
      [-8, 6, Math.PI / 2],
      [9, 9, 0],
      [16, 4, Math.PI / 2],
      [8, 1.5, 0],
      [-18, -13, Math.PI / 2],
      [-8, -20, 0],
      [9, -13, 0],
      [18, -20, Math.PI / 2],
    ])
      mesa(w, r, x + r() - 0.5, z + r() - 0.5, g);
    horno(J, -12, -26, 1);
    horno(J, 12, -26, 1);
    horno(J, -23.8, 13.8, -1);
    /* casita de jengibre en la sala grande */
    pieza(w, 'liso', CAJA(1.6, 1.2, 1.3, 0.06), 1.2, 0.7, 5.5, 0.4, '#9a5a2c');
    for (const s of [-1, 1])
      w.lo.liso.add(
        CAJA(1.9, 0.12, 1.15, 0.03),
        M4(1.2 + Math.sin(0.4) * s * 0.42, 1.65, 5.5 + Math.cos(0.4) * s * 0.42, 0.4, s * 0.75),
        '#f4ecd8',
      );
    for (let i = 0; i < 9; i++)
      pieza(w, 'liso', ESF(0.09, 7, 5), 0.6 + i * 0.15, 1.34, 6.28 - i * 0.06, 0, ['#c81e28', '#2e5c40', '#e0a92e'][i % 3]);
    w.cil(1.2, 5.5, 1, -1, 2);
    for (const [x, z] of [
      [21, 11],
      [-22, -23],
      [22, -11],
      [-4, -10],
    ])
      cajones(J, x, z, r);
    hoguera(w, 10, 26);
    hoguera(w, -12, 24);
    J.lumbres.push([10, 26, 9, 1], [-12, 24, 9, 1]);
    rodadas(w, [
      [0, 48],
      [0, 15],
    ]);
    for (let i = 0; i < 6; i++) pisadas(w, r, [(r() - 0.5) * 50, 20 + r() * 12], [(r() - 0.5) * 50, 20 + r() * 12]);
    const cel = [
      [-14, 6],
      [13, 7],
      [-13, -15],
      [13, -17],
      [0, 0],
      [-20, -2],
      [20, -1],
    ].map(([x, z]) => ({ x, z }));
    puebla(J, d, d.enemigos, cel.slice(0, 4), cel, 5);
    remata(J, d, cel);
    return [cel[4]];
  },
  /** La aduana: dos muros de lado a lado con sus pasos. Se entra por el sur y se sale por el norte. */
  aduana(J, d) {
    const { w, r } = solar(J, d, { fin: [0, -33] }),
      B = MURO,
      garita = (x, z) => {
        pieza(w, 'madera', CAJA(1.7, 2.3, 1.7, 0.04), x, w.h(x, z) + 1.15, z, 0, '#7d1f22');
        pieza(w, 'piedra', CAJA(2.1, 0.3, 2.1, 0.08), x, w.h(x, z) + 2.45, z, 0, '#dfe8f8');
        pieza(w, 'luz', CAJA(0.9, 0.6, 1.76, 0.01), x, w.h(x, z) + 1.55, z, 0, new T.Color(3.2, 1.65, 0.55));
        w.caja(x, z, 0.85, 0.85, 0, -1, 2.6);
      };
    /* pasos: el ancho, vigilado; y uno estrecho lejos */
    for (const [z, a, b] of [
      [13, 0, -27],
      [-13, 16, -20],
    ]) {
      const l = [-B, b - 1.4, b + 1.4, a - 2.6, a + 2.6, B];
      for (let i = 0; i < 6; i += 2) muro(w, l[i], z, l[i + 1], z, 2.7, '#4a4f5c');
      garita(a + 4.6, z + 2.2);
      farola(w, a - 3.4, z + 1.2, '#ffa552', 22);
      farola(w, b + 2.2, z + 1, '#ff8436', 0);
      for (let i = 0; i < 5; i++) pieza(w, 'liso', CAJA(1.02, 0.16, 0.16, 0.02), a - 2 + i, 2.5, z, 0, i % 2 ? '#c81e28' : '#ece4cf');
    }
    J.torres = [
      [-11, 5, torre(w, -11, 5, 4.4)],
      [24, -22, torre(w, 24, -22, 4.4)],
    ];
    const cosas = [
      [-26, 26, 'conte'],
      [-13, 24, 'cajas'],
      [14, 25, 'tienda'],
      [27, 22, 'conte'],
      [-28, 2, 'casa'],
      [6, 1, 'conte'],
      [17, 3, 'cajas'],
      [30, 1, 'tienda'],
      [-30, -25, 'cajas'],
      [-14, -26, 'conte'],
      [1, -22, 'puestos'],
      [10, -28, 'cajas'],
      [-3, -5, 'cajas'],
      [28, -7, 'cajas'],
    ];
    for (const [x, z, k] of cosas) {
      if (k === 'conte') conte(w, x, z, r() < 0.5 ? 0 : Math.PI / 2, pick2(r, ['#5a1a1c', '#26402f', '#33394a']), r() < 0.4 ? 2 : 1);
      else if (k === 'casa') casa(w, x, z, Math.PI / 2, r);
      else if (k === 'tienda') tienda(w, x, z, r() < 0.5 ? 0 : Math.PI / 2);
      else if (k === 'puestos') puesto(w, x, z, r() * 0.4, r);
      else cajones(J, x, z, r);
    }
    bidon(w, 4.4, 17);
    bidon(w, -24, -9);
    rodadas(w, [
      [0, 48],
      [0, 12],
      [16, -10],
      [16, -16],
      [0, -36],
    ]);
    const cel = [
      [0, 8],
      [16, -8],
      [0, -28],
      [-22, 7],
      [-20, -19],
      [24, 7],
      [-8, -8],
      [12, -20],
      [8, 20],
    ].map(([x, z]) => ({ x, z }));
    puebla(J, d, d.enemigos, cel.slice(0, 5), cel, 4.5);
    remata(J, d, cel);
    return [{ x: 0, z: 10 }];
  },
  /** La torre de la voz: cuatro alturas. Se sube con el gancho, de argolla en argolla. */
  torre(J, d) {
    const pl = [
        [0, 5.3, 3, 2.7],
        [5.3, 0, 6.2, 2.7],
        [0, 5.3, 9.4, 2.7],
        [0, 0, 12.6, 3],
      ],
      { w, r } = solar(J, d, {
        antes(w) {
          pieza(w, 'piedra', CAJA(5.2, 12.5, 5.2, 0.14), 0, 6.2, 0, 0, '#4b5262');
          for (let i = 0; i < 11; i++)
            for (const [x, z] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ])
              pieza(w, 'piedra', CAJA(i % 2 ? 0.9 : 0.55, 1, i % 2 ? 0.55 : 0.9, 0.05), x * 2.5, 0.5 + i * 1.12, z * 2.5, 0, '#5f6879');
          w.caja(0, 0, 2.6, 2.6, 0, -1, 12.4);
          for (const [x, z, y, a] of pl) {
            pieza(w, 'madera', CAJA(a * 2, 0.24, a * 2, 0.03), x, y - 0.12, z, 0, '#5d4029');
            for (let i = 0; i < 6; i++)
              pieza(w, 'madera', CAJA(a * 2, 0.02, 0.05, 0.005), x, y + 0.005, z - a + 0.5 + i * 0.9, 0, '#2c1d14');
            for (const s of [-1, 1])
              if (y < 12) {
                const h = hyp(a * 1.6, 2.4);
                w.lo.madera.add(
                  CIL(0.1, 0.1, h, 6),
                  M4(x + (x ? 0.2 : s * a * 0.9), y - 1.3, z + (z ? 0.2 : s * a * 0.9), 0, z ? 0.98 : 0, x ? -0.98 : 0),
                  '#4a3222',
                );
              }
            const c = w.caja(x, z, a, a, 0, y - 0.26, y);
            /* por dónde se mueve quien esté encima, sin meterse en el tronco de la torre */
            c.lim = [x ? 3 : x - a + 0.4, x + a - 0.4, z ? 3 : z - a + 0.4, z + a - 0.4];
            w.plats.push(c);
          }
        },
      });
    /* de cada altura a la siguiente; la argolla cuelga del canto que se ve desde abajo */
    /* segunda tanda de cada altura: salta al caer la primera */
    [
      ['pala', 'tira'],
      ['tira', 'escudo'],
      ['bruto', 'pala'],
    ].forEach((q, i) => (w.plats[i].rel = q));
    const sigue = (i) => () => despejada(J, w.plats[i]) && !J.vivos[i].viva;
    argolla(J, 0, 3.5, 8.4, v3(0, 3.05, 6.4));
    argolla(J, 8.4, 6.7, 2, v3(6.4, 6.25, 0), sigue(0));
    argolla(J, 2, 9.9, 8.4, v3(0, 9.45, 6.4), sigue(1));
    argolla(J, 3.3, 13, 3.3, v3(1.4, 12.65, 1.4), sigue(2));
    for (const [x, y, z] of [
      [0, 3.5, 8.4],
      [8.4, 6.7, 2],
      [2, 9.9, 8.4],
      [3.3, 13, 3.3],
    ])
      pieza(
        w,
        'metal',
        CAJA(0.16, 0.16, 1.6, 0.02),
        x - (x > 8 ? 0.6 : 0),
        y + 0.5,
        z - (z > 8 ? 0.6 : 0),
        x > 8 ? Math.PI / 2 : 0,
        '#3f4148',
      );
    pl.forEach(([x, z, y], i) => {
      const L = new Lote(),
        u = i === 3;
      if (u) {
        L.add(CAJA(1.5, 1, 1.2, 0.05), M4(0, 0.5, 0), '#4a4f45');
        for (const g of [0.4, 2, 3.6, 5.2])
          L.add(new T.ConeGeometry(0.75, 1.3, 12, 1, true), M4(Math.sin(g) * 0.8, 1.8, Math.cos(g) * 0.8, g, -Math.PI / 2), '#a8161f');
        L.add(CIL(0.07, 0.1, 3.4, 7), M4(0, 2, 0), '#777c86');
      } else {
        L.add(CAJA(0.8, 1.3, 0.6, 0.04), M4(0, 0.65, 0), '#4a4f45');
        L.add(CAJA(0.5, 0.35, 0.06, 0.01), M4(0, 0.95, 0.31), '#16181a');
        for (const s of [-1, 1]) L.add(CIL(0.02, 0.03, 1.5, 5), M4(s * 0.25, 1.9, 0, 0, 0, -s * 0.2), '#8b909a');
      }
      trasto(J, x - (x ? 0.4 : u ? 0.6 : 1.4), z - (z ? 0.4 : u ? 0.6 : 1.4), L, {
        y,
        r: u ? 1.4 : 1,
        luz: [0, u ? 3.8 : 1.5, 0, '#ff3a26'],
      });
    });
    J.torres = [
      [-20, 6, torre(w, -20, 6, 4.4)],
      [21, -14, torre(w, 21, -14, 4.4)],
    ];
    for (const [x, z] of [
      [-13, 18],
      [14, 17],
      [-24, -14],
      [8, -22],
      [27, 8],
    ])
      cajones(J, x, z, r);
    conte(w, -11, -16, 0.2, '#26402f');
    conte(w, 24, 22, 1.4, '#5a1a1c');
    conte(w, -26, 24, 0.9, '#33394a', 2);
    casa(w, -28, -28, 0, r);
    casa(w, 28, -28, Math.PI / 2, r);
    for (const [x, z] of [
      [-9, 12],
      [10, 11],
      [12, -6],
      [-9, -8],
    ])
      farola(w, x, z, '#ffa552', x > 0 ? 22 : 0);
    rodadas(w, [
      [0, 48],
      [0, 12],
      [-14, 0],
      [0, -14],
      [14, 0],
      [0, 12],
    ]);
    const cel = [
      [0, 17],
      [16, 4],
      [-14, 2],
      [2, -13],
      [-22, 14],
      [20, 14],
      [16, -22],
      [-16, -22],
    ].map(([x, z]) => ({ x, z }));
    /* la mitad larga espera arriba; abajo, los justos para que llegar al pie no sea gratis */
    const arriba = [
      ['pala', 'tira', 'tira'],
      ['tira', 'pala', 'mortero'],
      ['escudo', 'tira', 'pala'],
      ['bruto', 'tira'],
    ];
    puebla(J, d, d.enemigos - 11, cel.slice(0, 3), cel, 4.5);
    pl.forEach(([x, z, y, a], i) =>
      arriba[i].forEach((t, k) => {
        /* lejos del canto por el que sube Cardo */
        const lado = [-1.5, 1.6, 0.1][k],
          m = crea(J, x ? 3.6 + k * 0.5 : lado, z ? 3.6 + k * 0.5 : x ? lado : -1 - k * 0.8, t);
        m.b.p.y = y;
        m.c.p.copy(m.b.p);
        m.c.posa(0.016, w);
        m.plat = w.plats[i].lim;
      }),
    );
    remata(J, d, cel);
    return [{ x: 0, z: 4 }];
  },
  /** La cámara del reloj: dos murallas redondas y, en el centro, una esfera gigante. */
  camara(J, d) {
    const { w, r } = solar(J, d),
      anillo = (R, n, pasos, col) => {
        for (let i = 0; i < n; i++) {
          if (pasos.includes(i)) continue;
          const a = (i / n) * TAU,
            b = ((i + 1) / n) * TAU;
          muro(w, Math.sin(a) * R, Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * R, 2.6, col);
        }
      };
    anillo(25, 32, [2, 10, 17, 24], '#4a4f5c');
    anillo(13, 18, [5, 14], '#6a5a3a');
    /* esfera: doce horas y dos agujas paradas en el suelo */
    w.lo.piedra.add(CIL(11.4, 11.4, 0.1, 40), M4(0, 0, 0), '#b9a87c');
    w.lo.metal.add(new T.TorusGeometry(11.2, 0.16, 6, 48), M4(0, 0.06, 0, 0, Math.PI / 2), '#7a5a20');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      w.lo.liso.add(CAJA(i % 3 ? 0.35 : 0.7, 0.06, i % 3 ? 1.1 : 2, 0.01), M4(Math.sin(a) * 9.4, 0.07, Math.cos(a) * 9.4, a), '#23252c');
    }
    w.lo.liso.add(CAJA(0.4, 0.06, 7.6, 0.01), M4(Math.sin(0.5) * 3.6, 0.07, Math.cos(0.5) * 3.6, 0.5), '#23252c');
    w.lo.liso.add(CAJA(0.6, 0.06, 5, 0.01), M4(Math.sin(4.2) * 2.4, 0.07, Math.cos(4.2) * 2.4, 4.2), '#23252c');
    /* engranajes de adorno que tapan la vista */
    for (const [x, z, R] of [
      [-6.4, 5.4, 1.5],
      [6.8, -4.6, 1.7],
      [5.6, 7, 1.2],
      [-6.2, -6.6, 1.3],
    ]) {
      w.lo.metal.add(CIL(R, R, 0.5, 18), M4(x, 1.1, z, 0.6, Math.PI / 2), '#c9a04a');
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU,
          c = Math.cos(a) * (R + 0.12),
          s = Math.sin(a) * (R + 0.12);
        w.lo.metal.add(CAJA(0.36, 0.36, 0.46, 0.03), M4(x + c * Math.cos(0.6), 1.1 + s, z - c * Math.sin(0.6), 0.6, 0, a), '#8a6a28');
      }
      w.caja(x, z, R + 0.1, 0.3, 0.6, -1, 1.1 + R);
    }
    w.luzP(0, 4, 0, '#ffd98a', 30, 18);
    J.torres = [
      [-31, -30, torre(w, -31, -30, 4.4)],
      [31, 20, torre(w, 31, 20, 4.4)],
    ];
    for (const [x, z] of [
      [-18, 5],
      [17, -9],
      [4, -19],
      [-30, 14],
      [30, -20],
      [12, 29],
    ])
      cajones(J, x, z, r);
    conte(w, -29, 30, 0, '#5a1a1c');
    conte(w, 30, -32, 0, '#26402f', 2);
    casa(w, -31, -8, Math.PI / 2, r);
    for (const a of [0.6, 2.2, 3.9, 5.2]) farola(w, Math.sin(a) * 19, Math.cos(a) * 19, '#ffa552', a < 3 ? 22 : 0);
    const cel = [
      [0, 5],
      [-19, 0],
      [19, 0],
      [0, 19],
      [0, -20],
      [30, 0],
      [-14, -30],
      [14, -31],
      [-32, 22],
    ].map(([x, z]) => ({ x, z }));
    puebla(J, d, d.enemigos, cel.slice(0, 5), cel, 4);
    remata(J, d, cel.slice(1));
    return [{ x: 0, z: 0 }];
  },
  /** El monte: cuesta en zigzag hasta la jaula de Papá Noel. */
  monte(J, d) {
    const { w, r } = solar(J, d, {
      alto: (x, z, n) =>
        (1 - suave(-30, 30, z)) * 10 + n.fbm(x * 0.06, z * 0.06, 3) * 1.1 * suave(5, 12, Math.abs(z - 34)) * suave(4, 10, hyp(x, z + 29)),
      fin: [0, -25.5],
    });
    const risco = (x0, x1, z) => {
      for (let x = x0; x <= x1; x += 2.5) {
        const Z = z + (r() - 0.5) * 0.7,
          s = 1.9 + r() * 0.5,
          y = w.h(x, Z);
        w.lo.piedra.add(ROCA(s, (r() * 1e6) | 0), M4(x, y + 0.5, Z, r() * TAU, 0, 0, 1, 1.25, 1), '#5b6474');
        w.cil(x, Z, s * 0.82, y - 2, y + 2.6);
      }
      w.arbol(x1 - 3, z - 3, 1);
      w.arbol(x0 + 4, z + 3, 1.2);
    };
    risco(-37, 20, 19);
    risco(-20, 37, 5);
    risco(-37, 20, -9);
    /* candados: tornos con la cadena que sube hasta la jaula */
    for (const [x, z] of [
      [-29, 12.5],
      [30, -2],
      [-29, -17],
    ]) {
      const L = new Lote();
      for (const s of [-1, 1]) L.add(CAJA(0.2, 1.5, 0.9, 0.03), M4(s * 0.8, 0.75, 0), '#4a321e');
      L.add(CIL(0.38, 0.38, 1.4, 12), M4(0, 1.05, 0, 0, 0, Math.PI / 2), '#7a5533');
      for (let i = 0; i < 6; i++) L.add(new T.TorusGeometry(0.42, 0.06, 6, 14), M4(-0.5 + i * 0.2, 1.05, 0, Math.PI / 2), '#8b909a');
      L.add(CAJA(0.6, 0.7, 0.24, 0.05), M4(0, 0.6, 0.6), '#c9a04a');
      L.add(new T.TorusGeometry(0.2, 0.06, 6, 12), M4(0, 1, 0.6), '#8b909a');
      trasto(J, x, z, L, { r: 1.3, luz: [0, 1.75, 0, '#ff3a26'] });
    }
    /* la jaula y quien está dentro */
    const y = w.h(0, -30.5);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      pieza(w, 'metal', CIL(0.07, 0.07, 4.2, 6), Math.sin(a) * 2.5, y + 2, -30.5 + Math.cos(a) * 2.5, 0, '#6a6e76');
    }
    for (const q of [0.15, 2.1, 4.1]) pieza(w, 'metal', new T.TorusGeometry(2.5, 0.12, 6, 28), 0, y + q, -30.5, 0, '#3a3d44', Math.PI / 2);
    w.lo.metal.add(new T.SphereGeometry(2.5, 12, 6, 0, TAU, 0, Math.PI / 2), M4(0, y + 4.1, -30.5, 0, 0, 0, 1, 0.12, 1), '#3a3d44');
    w.cil(0, -30.5, 2.6, y - 2, y + 4.4);
    J.preso = v3(0, y, -30.5);
    w.luzP(3, y + 4.5, -26, '#ffb060', 30, 18);
    J.torres = [
      [10, 12, torre(w, 10, 12, 4.4)],
      [-10, -2, torre(w, -10, -2, 4.4)],
      [24, -20, torre(w, 24, -20, 4.4)],
    ];
    for (const [x, z] of [
      [-12, 26],
      [16, 27],
      [-6, 12],
      [8, -3],
      [-14, -17],
      [32, -14],
    ])
      cajones(J, x, z, r);
    conte(w, 26, 12, 0.1, '#33394a');
    conte(w, -26, -2, 1.5, '#5a1a1c');
    for (const [x, z] of [
      [29, 19],
      [-29, 5],
      [29, -9],
      [5, -24],
      [-5, -24],
    ])
      farola(w, ...w.hueco(r, x, z, 1, 0.5), '#ffa552', x > 10 ? 22 : 0);
    const cel = [
      [-20, 12],
      [22, -2],
      [-20, -16],
      [0, -20],
      [26, 24],
      [14, 13],
      [-28, 1],
      [6, -16],
      [28, -26],
      [-24, -28],
    ].map(([x, z]) => ({ x, z }));
    puebla(J, d, d.enemigos, cel.slice(0, 4), cel, 4);
    remata(J, d, cel.slice(0, 8));
    return [{ x: 0, z: -30 }];
  },
  /** El convoy: cinco remolques quietos y un paisaje que corre. Al que se cae, la carretera se lo lleva. */
  convoy(J, d) {
    const N = 5,
      H = 1.7,
      A = 2.7,
      LZ = 5.4,
      cz = (i) => 27 - i * 15.4,
      cx = (i) => [0, 1.6, -1.4, 1.2, 0][i],
      { w, r } = solar(J, d, {
        cerrado: false,
        faroles: false,
        ini: [0, 30],
        fin: [0, -34],
        antes(w) {
          for (let i = 0; i < N; i++) {
            const x = cx(i),
              z = cz(i),
              col = ['#5a1a1c', '#26402f', '#33394a', '#5b4522', '#5a1a1c'][i];
            pieza(w, 'madera', CAJA(A * 2, 0.22, LZ * 2, 0.03), x, H - 0.11, z, 0, '#6b4a2c');
            for (let k = 0; k < 10; k++)
              pieza(w, 'madera', CAJA(A * 2, 0.02, 0.05, 0.005), x, H + 0.005, z - LZ + 0.6 + k * 1.08, 0, '#33231a');
            for (const s of [-1, 1]) {
              pieza(w, 'metal', CAJA(0.16, 0.7, LZ * 2, 0.03), x + s * (A + 0.02), H - 0.35, z, 0, col);
              pieza(w, 'metal', CAJA(0.3, 0.26, LZ * 2 + 0.6, 0.03), x + s * 1.5, 0.95, z, 0, '#1b1c21');
              for (const k of [-3.6, -2.2, 2.6, 4])
                pieza(w, 'metal', CIL(0.62, 0.62, 0.42, 14), x + s * 2.25, 0.62, z + k, 0, '#1b1c21', 0, Math.PI / 2);
            }
            for (const s of [-1, 1]) pieza(w, 'metal', CAJA(A * 2, 0.7, 0.16, 0.03), x, H - 0.35, z + s * LZ, 0, col);
            if (i < N - 1) pieza(w, 'metal', CIL(0.09, 0.09, 4.8, 6), (x + cx(i + 1)) / 2, 0.95, z - 7.7, 0, '#3a3d44', Math.PI / 2);
            const c = w.caja(x, z, A, LZ, 0, -1, H);
            c.lim = [x - A + 0.4, x + A - 0.4, z - LZ + 0.4, z + LZ - 0.4];
            c.rel = [null, ['pala', 'tira'], ['tira', 'escudo'], ['pala', 'bruto'], null][i];
            w.plats.push(c);
          }
          /* cabeza tractora */
          const z = cz(N - 1) - 8.4;
          pieza(w, 'metal', CAJA(4.4, 3.6, 4.6, 0.12), 0, 2.4, z, 0, '#7d1f22');
          pieza(w, 'luz', CAJA(3.6, 1, 0.1, 0.02), 0, 3.3, z + 2.34, 0, new T.Color(3.2, 1.65, 0.55));
          pieza(w, 'piedra', CAJA(4.6, 0.3, 4.8, 0.1), 0, 4.3, z, 0, '#dfe8f8');
          for (const s of [-1, 1]) {
            pieza(w, 'metal', CIL(0.2, 0.2, 3, 8), s * 1.9, 5.2, z + 1.8, 0, '#3a3d44');
            w.humos.push([s * 1.9, 6.8, z + 1.8]);
          }
          w.caja(0, z, 2.2, 2.3, 0, -1, 4.4);
        },
      });
    for (let i = 0; i < N; i++)
      argolla(
        J,
        cx(i),
        H + 0.75,
        cz(i) + LZ + 0.25,
        v3(cx(i), H + 0.05, cz(i) + LZ - 1.4),
        i > 1 ? () => despejada(J, w.plats[i - 1]) : null,
      );
    for (let i = 0; i < N; i++) pieza(w, 'metal', CIL(0.05, 0.07, 1.4, 6), cx(i) + 0.42, H + 0.6, cz(i) + LZ, 0, '#3f4148');
    /* carga: algo que patear en cada remolque */
    for (let i = 1; i < N; i++) {
      const s = i % 2 ? 1 : -1;
      if (i !== 3) cajones(J, cx(i) + s * 1.3, cz(i) - 1.5, r);
      petardos(J, cx(i) - s * 1.6, cz(i) - 3.2 + r());
    }
    pieza(w, 'metal', CAJA(1.6, 1.5, 2.2, 0.05), cx(3) - 1.6, H + 0.75, cz(3) + 1, 0, '#26402f');
    w.caja(cx(3) - 1.6, cz(3) + 1, 0.8, 1.1, 0, H - 0.2, H + 1.5);
    /* el enganche, delante del todo */
    const L = new Lote();
    L.add(CIL(0.34, 0.42, 0.7, 10), M4(0, 0.35, 0), '#3f4148');
    L.add(CIL(0.06, 0.06, 1.5, 7), M4(0, 1.15, 0.2, 0, 0.35), '#c81e28');
    L.add(ESF(0.16, 9, 7), M4(0, 1.85, 0.46), '#ffcf3a');
    trasto(J, 0, cz(N - 1) - 4.2, L, { r: 1.2, luz: [0, 2.2, 0.5, '#38ff9a'] });
    /* guardias: de dos a cuatro por remolque, nadie en el primero */
    for (let i = 0; J.malos.length < d.enemigos && i < 60; i++) {
      const k = 1 + (i % (N - 1)),
        x = cx(k) + (r() - 0.5) * 3.6,
        z = cz(k) + (r() - 0.6) * 7;
      if (J.malos.some((m) => hyp(m.b.p.x - x, m.b.p.z - z) < 1.6)) continue;
      const m = crea(J, x, z, ['tira', 'pala', 'escudo', 'tira', 'bruto', 'pala', 'tira', 'mortero'][(J.malos.length * 3 + k) % 8]);
      m.plat = w.plats[k].lim;
      m.yaw = clamp(m.yaw, -0.6, 0.6);
    }
    /* el paisaje: un tramo que se repite cada 48 m */
    const g = (J.paisaje = new T.Group()),
      P = 48,
      suelto = new Lote(),
      pinos = [];
    J.tramo = P;
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1;
      pinos.push([s * (8.5 + r() * 24), r() * P, 0.8 + r() * 0.7, r() * TAU]);
    }
    for (let c = -2; c <= 1; c++) {
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          suelto.add(CIL(0.07, 0.1, 2.6, 6), M4(s * 6.6, 1.2, c * P + i * 12), '#4a3222');
          suelto.add(ESF(0.16, 8, 6), M4(s * 6.6, 2.6, c * P + i * 12), i % 2 ? '#c81e28' : '#ffcf3a');
        }
      for (let i = 0; i < 24; i++)
        for (const s of [-1, 1]) suelto.add(CAJA(0.7, 0.05, 1.1, 0.01), M4(s * 2.3, 0.02, c * P + i * 2), '#8fa6d8');
    }
    const po = new T.Mesh(suelto.geo(), MAT.objeto);
    po.castShadow = true;
    po.frustumCulled = false;
    const ar = new T.InstancedMesh(PINO(d.sem + 5, 8.6, 2.3, 11, 1.1), MAT.pino, pinos.length * 4),
      m4 = new T.Matrix4();
    pinos.forEach(([x, z, s, a], i) => {
      for (let c = -2; c <= 1; c++) ar.setMatrixAt(i * 4 + c + 2, m4.copy(M4(x, -0.15, z + c * P, a, 0, 0, s)));
    });
    ar.castShadow = true;
    ar.frustumCulled = false;
    g.add(po, ar);
    w.esc.add(g);
    carta(J, cx(2) - 1.8, cz(2) + 2);
    ['turron', 'bola', 'cascabel', 'sorpresa']
      .sort(() => r() - 0.5)
      .forEach((k, i) => regalo(J, cx(i) + (i % 2 ? -1.7 : 1.7), cz(i) + (i ? 3 : -2), k));
    return [{ x: 0, z: cz(N - 1) }];
  },
  /** El laboratorio: una plaza cerrada, pequeña y clara, con sitio para correr. */
  lab(J, d) {
    const r = (J.r = rng(d.sem)),
      n = ruido(d.sem),
      B = 24,
      w = (J.w = new Mundo({
        tam: 98,
        sem: d.sem,
        alto: (x, z) => n.fbm(x * 0.03, z * 0.03, 3) * 0.8 + suave(B + 1, B + 24, Math.max(Math.abs(x), Math.abs(z))) * 6,
        rs: 27,
      }));
    w.margen = 24;
    w.humos = [];
    J.ag = [];
    J.torres = [];
    w.suelo(150);
    casa(w, -15, -15, 0, r);
    casa(w, 15, -16, 0, r);
    conte(w, -18, 6, Math.PI / 2, '#26402f');
    puesto(w, 16, 2, -Math.PI / 2, r);
    for (const [x, z, l] of [
      [-9, 9, 24],
      [10, -8, 24],
      [-10, -8, 0],
      [9, 10, 0],
    ])
      farola(w, x, z, '#ffa552', l, 3.3, 14);
    bidon(w, 0, -12);
    bidon(w, -13, 14, false);
    for (const [a, b, c, e] of [
      [-B, -B, B, -B],
      [-B, -B, -B, B],
      [B, -B, B, B],
      [-B, B, B, B],
    ])
      valla(w, a, b, c, e);
    w.bosque(110, (x, z) => Math.max(-x, -z) > B + 2 || Math.max(x, z) > B + 11);
    for (let i = 0; i < 9; i++) pisadas(w, r, [(r() - 0.5) * 40, (r() - 0.5) * 40], [(r() - 0.5) * 40, (r() - 0.5) * 40]);
    J.jug = new Jugador(J, 0, 10, Math.PI);
    J.sal = salida(J, 0, 60);
    for (const [x, z] of [
      [-6, -3],
      [7, 3],
      [-12, -1],
      [4, -15],
    ])
      cajones(J, x, z, r);
    for (const [x, z] of [
      [3, -3],
      [-3, -9],
      [10, 6],
      [-7, 5],
      [13, -11],
    ])
      petardos(J, x, z);
    for (let i = 0; i < d.enemigos; i++) nace(J, 7);
    return [];
  },
};

export { PLANOS, muro, remata, solar };
