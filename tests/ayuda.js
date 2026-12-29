import { Partida } from '../src/juego/partida.js';
import { nivel } from '../src/juego/niveles.js';

/** Monta una partida real sin navegador: mismo generador, mismas colisiones, sin dibujar. */
export function monta(n, sem) {
  const j = new Partida(nivel(n, sem), { niv: n, mej: {}, sem });
  j.monta();
  return j;
}

/** Celdas de 1 m alcanzables andando desde (x, z). Usa la misma rejilla que la IA. */
export function alcanza(w, x, z) {
  w.cg = null;
  w.campo(x, z);
  return (a, b) => w.dist(a, b) < 65535;
}
