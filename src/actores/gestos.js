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
  /** Se le llena el depósito, abre el pecho, prueba las sierras y acaba con un mordisco. */
  chupon(c, t) {
    const S = c.chu;
    if (!S) return;
    const v = t % 10;
    S.dep = v < 6 ? clamp(0.3 + v * 0.35, 0, 1) : clamp(1 - (v - 6) * 0.25, 0.3, 1);
    S.ban = v > 2.6 && v < 6 ? 1 : 0;
    S.bar = v > 4 && v < 4.5 ? (v - 4) / 0.5 : -1;
    S.apu = v > 0.3 && v < 1.6 ? 1 : 0;
    S.ret = v > 0.6 && v < 1.4 ? 1 - ((v * 4) % 1) : 0;
    S.muerde = v > 7.4 && v < 7.9 ? (v - 7.4) / 0.5 : -1;
  },
  /** Juega con una moneda, da un par de riñonazos y tira unas cuantas. */
  tragaperras(c, t) {
    const S = c.tra;
    if (!S) return;
    const v = t % 9;
    S.bol = 1;
    S.juega = v < 3.6 || v > 7;
    S.gol = v > 4 && v < 4.45 ? (v - 4) / 0.45 : v > 4.7 && v < 5.15 ? (v - 4.7) / 0.45 : -1;
    S.apu = v > 5.8 && v < 6.8 ? 1 : 0;
    S.ret = S.apu ? 1 - ((v * 5) % 1) : 0;
  },
};

export { GESTOS };
