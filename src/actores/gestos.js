/** Lo que hace cada personaje mientras se le elige. `t`: segundos desde que ha puesto los pies en la peana y se ha enderezado. */
const GESTOS = {
  /** Se remanga con un par de bastonazos al aire y se queda esperando. */
  cardo(c, t) {
    c.arma = 'baston';
    const v = t % 7;
    if (v > 0 && v < 0.4) c.at = 1 - v / 0.4;
    else if (v > 0.55 && v < 0.95) c.at = 1 - (v - 0.55) / 0.4;
  },
};

export { GESTOS };
