import { Partida } from '../src/juego/partida.js';
import { nivel } from '../src/juego/niveles.js';
import { defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { olvida } from '../src/nucleo/entrada.js';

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

/** Una etapa de Riesgo de Nieve, lista para jugar. */
export function montaRiesgo(etapa, sem, dif = 'media') {
  const run = { ...nuevaRiesgo(dif, sem), etapa },
    j = new Partida(defRiesgo(run), run);
  j.monta();
  olvida();
  j.vivo = true;
  return j;
}
