/** Lo que comparten los mapas de cuadrícula, el pueblo de la historia y los de Riesgo de Nieve: qué se levanta en cada celda y quién la vigila. */
import { TAU, pick2, v3 } from '../nucleo/util.js';
import { L2, cajones, casa, conte, muneco, puesto, tienda, torre } from './piezas.js';
import { crea } from '../actores/especiales.js';

const CELDA = 14.5;
/** Vuelta de ronda alrededor de un punto: de 3 a 4 paradas. */
const patrulla = (r, x, z, a) => {
  const k = r() * TAU,
    n = 3 + ((r() * 2) | 0);
  return Array.from({ length: n }, (_, i) => [
    x + Math.cos(k + (i / n) * TAU) * a * (0.6 + r() * 0.5),
    z + Math.sin(k + (i / n) * TAU) * a * (0.6 + r() * 0.5),
  ]);
};
/** Llena una celda con un tipo de construcción. */
function celda(J, r, k, x, z, y) {
  const w = J.w;
  if (k === 'casa') {
    const g = pick2(r, [0, Math.PI / 2]);
    casa(w, x, z, g, r);
    if (r() < 0.5) muneco(w, ...L2(x, z, g, 2.6, 4.6), r() * TAU);
    else cajones(J, ...L2(x, z, g, -2.6, 4.3), r);
  } else if (k === 'conte') {
    conte(w, x, z - 1.6, y, pick2(r, ['#5a1a1c', '#26402f', '#33394a', '#5b4522']), r() < 0.35 ? 2 : 1);
    if (r() < 0.7) conte(w, ...L2(x, z - 1.6, y, 1.2, 4), y, pick2(r, ['#5a1a1c', '#26402f', '#33394a']));
  } else if (k === 'tiendas') {
    tienda(w, x - 2, z, y);
    cajones(J, x + 3, z + 2, r);
  } else if (k === 'puestos') {
    const t = r() * 0.5 - 0.25;
    puesto(w, x - 1.8, z - 2.6, t, r);
    puesto(w, x + 2.2, z + 2.6, t + Math.PI, r);
  } else if (k === 'cajas') {
    cajones(J, x - 2.4, z - 2, r);
    cajones(J, x + 2.2, z + 1.6, r);
    cajones(J, x + 3.4, z - 3, r);
  } else if (k === 'torre') J.torres.push([x, z, torre(w, x, z, 4.4)]);
  else if (k === 'rocas') {
    for (let i = 0; i < 4; i++) w.roca(x + (r() - 0.5) * 9, z + (r() - 0.5) * 9, 0.8 + r() * 0.9);
    w.arbol(x - 2, z + 2, 1.2);
  } else {
    w.arbol(x - 2, z, 1.1);
    w.arbol(x + 2.6, z - 2, 1.3);
    w.arbol(x + 0.4, z + 3.2, 0.9);
    w.roca(x + 2.6, z + 2.4, 1);
  }
}
/** Un vigía en cada torre, con su foco dando vueltas. */
function vigias(J) {
  const r = J.r;
  for (const t of J.torres) {
    const m = crea(J, t[0], t[1], 'vigia');
    m.b.p.y = t[2];
    m.base = [t[0], t[1], t[2]];
    m.c.p.copy(m.b.p);
    m.foco = v3(t[0], 0, t[1] + 9);
    m.fv3 = m.foco.clone();
    m.fa = r() * TAU;
    m.fv = r() < 0.5 ? 0.45 : -0.45;
  }
}

export { CELDA, celda, patrulla, vigias };
