/** Árboles de los mapas que no son de nieve. Todos crecen desde el suelo y valen para `Mundo.flora`, como los pinos. */
import { CAJA, CIL, ESF, Lote, M4 } from '../geo.js';
import { TAU, rng, v3 } from '../../nucleo/util.js';
import { entre } from './obra.js';

/** Árbol sin hojas. `encima`: color de lo que se posa en las ramas (nieve, musgo), o nada. */
function SECO(sem, { alto = 6, grueso = 0.26, col = '#3a2c26', punta = '#54423a', encima, tuerce = 0.5, ramas = 4 } = {}) {
  const r = rng(sem),
    L = new Lote(),
    crece = (p, d, l, g, n) => {
      const q = p.clone().addScaledVector(d, l);
      L.add(CIL(+(g * 0.66).toFixed(3), +g.toFixed(3), 1, n > 2 ? 7 : 4), entre(p, q, l), n > 1 ? col : punta);
      if (encima && n < ramas && Math.abs(d.y) < 0.86)
        L.add(CAJA(1, 1, 1), entre(p, q, l).multiply(M4(g * 0.5, 0, g * 0.5, 0, 0, 0, g * 1.5, 0.86, g * 1.5)), encima);
      if (!n) return;
      const k = n > 2 ? 2 + (r() < 0.6 ? 1 : 0) : 2;
      for (let i = 0; i < k; i++) {
        const a = r() * TAU + (i / k) * TAU,
          e = v3(d.x + Math.cos(a) * tuerce * (0.7 + r()), d.y * 0.8 + 0.1, d.z + Math.sin(a) * tuerce * (0.7 + r())).normalize();
        crece(q, e, l * (0.62 + r() * 0.2), g * 0.62, n - 1);
      }
    };
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + r();
    L.add(
      CIL(0.02, grueso * 0.5, 1, 5),
      entre(v3(0, 0.35, 0), v3(Math.cos(a) * grueso * 2.4, -0.15, Math.sin(a) * grueso * 2.4), 0.8),
      col,
    );
  }
  crece(v3(0, -0.3, 0), v3((r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2).normalize(), alto * 0.36, grueso, ramas);
  return L.geo();
}

export { SECO };
