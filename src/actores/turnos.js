/**
 * Lo que se mueve se manda a la gráfica en cada fotograma, y ella va uno o dos por detrás. Si se escribe en una lista que aún
 * está leyendo, todo se para hasta que acaba: se perdía un tercio de los fotogramas. Con tres copias por turnos no pasa nunca.
 */
import * as T from 'three';

const TURNOS = 3;
/** Misma forma, otra ficha: comparte los datos con `g` y se le pueden añadir los suyos. */
const gemela = (g) => {
  const q = new T.BufferGeometry();
  q.index = g.index;
  Object.assign(q.attributes, g.attributes);
  return q;
};
/** Manda los `n` primeros números de una lista. */
const sube = (a, n) => {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n);
  a.needsUpdate = true;
};
/** `l`: una copia por turno, con su geometría `g` y, si es una malla repetida, sus sitios `m` y colores `c`. */
class Turnos {
  constructor(o, l) {
    this.o = o;
    this.l = l;
    this.i = 0;
    o.userData.turnos = this;
    this.pasa();
  }
  /** Le toca a la siguiente. */
  pasa() {
    const o = this.o,
      t = (this.t = this.l[(this.i = (this.i + 1) % this.l.length)]);
    o.geometry = t.g;
    if (!t.m) return;
    o.instanceMatrix = t.m;
    o.instanceColor = t.c;
  }
  /** Suelta lo de todos los turnos. Lo que sea `comun` a otros niveles se queda. */
  fin() {
    const { comun } = this.o.userData;
    for (const { g, m, c } of this.l) {
      const { fil } = g.attributes;
      if (comun) {
        g.index = null;
        g.attributes = {};
      }
      if (m) Object.assign(g.attributes, { m, c });
      if (fil) g.attributes.fil = fil;
      g.dispose();
    }
  }
}

export { TURNOS, Turnos, gemela, sube };
