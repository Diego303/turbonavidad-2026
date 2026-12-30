import { clamp } from '../nucleo/util.js';

/** Lo que hace cada personaje mientras se le elige. `t`: segundos desde que ha puesto los pies en la peana y se ha enderezado. */
const GESTOS = {
  /** Se remanga con un par de bastonazos al aire y se queda esperando. */
  cardo(c, t) {
    c.arma = 'baston';
    const v = t % 7;
    if (v > 0 && v < 0.4) c.at = 1 - v / 0.4;
    else if (v > 0.55 && v < 0.95) c.at = 1 - (v - 0.55) / 0.4;
  },
  /** Hincha la papada, croa, y luego va cambiando de cara. */
  skup(c, t) {
    const S = c.sap;
    if (!S) return;
    const v = t % 9;
    S.hin = v > 0.2 && v < 1.2 ? clamp((v - 0.2) / 0.8, 0, 1) : 0;
    S.abre = v > 1.2 && v < 1.75 ? 1 : 0;
    S.cara = v > 3 && v < 4.4 ? 1 + (Math.floor(t / 9) % 4) : 0;
    const z = (v - 5.6) / 0.34;
    c.golpeA = z > 0 && z < 1 ? 1 - z : 0;
  },
};

export { GESTOS };
