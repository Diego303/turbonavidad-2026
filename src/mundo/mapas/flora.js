/** Árboles de los mapas que no son de nieve. Todos crecen desde el suelo y valen para `Mundo.flora`, como los pinos. */
import * as T from 'three';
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

/** Árbol de copa redonda. `col`: dos verdes. `encima`: lo que se posa arriba. `fruta`: color de lo que cuelga. */
function COPA(sem, { alto = 5, R = 1.6, col = ['#8fc45a', '#7ab04c'], tronco = '#7a5a42', encima, fruta } = {}) {
  const r = rng(sem),
    L = new Lote(),
    bola = new T.IcosahedronGeometry(1, 1),
    y = alto - R;
  L.add(CIL(R * 0.11, R * 0.18, y + 0.5, 8), M4(0, y / 2 - 0.1, 0), tronco);
  for (const [a, s] of [
    [0.6, 0.7],
    [3.4, 0.6],
  ])
    L.add(
      CIL(R * 0.05, R * 0.09, 1, 5),
      entre(v3(0, y * 0.62, 0), v3(Math.cos(a) * R * s, y * 0.98, Math.sin(a) * R * s), y * 0.6),
      tronco,
    );
  const B = [[0, y + R * 0.3, 0, R * 0.86]];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + r() * 0.5,
      d = R * (0.5 + r() * 0.16);
    B.push([Math.cos(a) * d, y - R * 0.12 + r() * R * 0.4, Math.sin(a) * d, R * (0.5 + r() * 0.14)]);
  }
  B.forEach(([x, h, z, q], i) => {
    L.add(bola, M4(x, h, z, r() * 3, r(), 0, q, q * 0.88, q), col[i % 2]);
    if (encima) L.add(bola, M4(x, h + q * 0.36, z, r() * 3, 0, 0, q * 0.8, q * 0.6, q * 0.8), encima);
    if (fruta && i)
      for (let k = 0; k < 3; k++) {
        const a = Math.atan2(z, x) + (k - 1) * 0.8;
        L.add(ESF(R * 0.09, 7, 5), M4(x + Math.cos(a) * q * 0.94, h - q * 0.1 + k * 0.1, z + Math.sin(a) * q * 0.94), fruta);
      }
  });
  return L.geo();
}

export { COPA, SECO };
