/** Mapas a mano: los que no salen de la cuadrícula del pueblo. Mismas reglas: semilla, regalos, carta y todo alcanzable. */
import { hyp, pick2, rng, ruido, suave } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import { CAJA, CIL, ESF, M4 } from './geo.js';
import { cajones, carta, farola, hoguera, petardos, pieza, pisadas, rodadas, salida, valla } from './piezas.js';
import { ENTRADA, MURO, puebla } from './generador.js';
import { Jugador } from '../actores/jugador.js';
import { regalo } from '../juego/objetos.js';
import * as T from 'three';

/** Terreno, empalizada, bosque, jugador y salida. `alto(x, z, n)`: relieve dentro de la valla. */
function solar(J, d, { alto = () => 0, apagado, faroles = true } = {}) {
  const r = (J.r = rng(d.sem)),
    n = ruido(d.sem),
    B = MURO,
    h = (x, z) =>
      alto(x, z, n) +
      suave(B + 1, B + 26, Math.max(Math.abs(x), Math.abs(z))) *
        (4 + n.fbm(x * 0.05, z * 0.05, 3) * 9) *
        (Math.abs(x) < 6 && z > 0 ? 0.15 : 1),
    w = (J.w = new Mundo({ tam: 98, sem: d.sem, alto: h, rs: 27 }));
  w.margen = 4;
  w.humos = [];
  w.apagado = !!apagado;
  J.ag = [];
  J.torres = [];
  w.suelo(170);
  for (const [a, b, c, e] of [
    [-B, -B, B, -B],
    [-B, -B, -B, B],
    [B, -B, B, B],
    [-B, B, -3.4, B],
    [3.4, B, B, B],
  ])
    valla(w, a, b, c, e);
  if (faroles) for (const s of [-1, 1]) farola(w, s * 3.2, B + 0.9, '#ffb060', s < 0 ? 22 : 0, 3.6, 14);
  w.claros.push([0, 44, 9], [0, ENTRADA, 7]);
  J.jug = new Jugador(J, 0, ENTRADA, Math.PI);
  J.sal = salida(J, 0, ENTRADA + 1);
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
};

export { PLANOS, muro, remata, solar };
