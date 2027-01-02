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
  L.add(follaje(B, y, R, r, col, encima), M4(), '#fff');
  if (fruta)
    B.slice(1).forEach(([x, h, z, q]) => {
      for (let k = 0; k < 3; k++) {
        const a = Math.atan2(z, x) + (k - 1) * 0.8;
        L.add(ESF(R * 0.09, 7, 5), M4(x + Math.cos(a) * q * 0.94, h - q * 0.1 + k * 0.1, z + Math.sin(a) * q * 0.94), fruta);
      }
    });
  return L.geo();
}
/**
 * La copa es una sola masa que envuelve las bolas, no siete bolas: por fuera acaba en hojas, y por dentro la parten las hendiduras entre ramas.
 * Las normales van casi todas hacia fuera, así que la sombra la cruza de una vez. Lo de arriba lleva lo que se haya posado, con el borde a picos.
 */
function follaje(B, y, R, r, col, encima) {
  const g = new T.IcosahedronGeometry(1, 7),
    P = g.attributes.position,
    N = g.attributes.normal,
    C = new Float32Array(P.count * 3),
    d = v3(),
    n = v3(),
    tin = [...col, encima || col[0]].map((c) => new T.Color(c)),
    hondo = tin[1].clone().multiplyScalar(0.62),
    f = [r() * TAU, r() * TAU, r() * TAU],
    suma = [0, 0, 0],
    nm = [],
    pos = [];
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize();
    let t = 0,
      q = B[0];
    for (const b of B) {
      const h = b[1] - y,
        m = d.x * b[0] + d.y * h + d.z * b[2],
        e = m * m - (b[0] * b[0] + h * h + b[2] * b[2] - b[3] * b[3]),
        k = e > 0 ? m + Math.sqrt(e) : 0;
      if (k > t) ((t = k), (q = b));
    }
    /* hojas: dientes cortos, iguales en los dos vértices que comparten sitio */
    const hoja = Math.sin(d.x * 23 + f[0]) * Math.sin(d.y * 21 + f[1]) * Math.sin(d.z * 23 + f[2]);
    t *= 1 + 0.16 * hoja;
    n.set(d.x * t - q[0], d.y * t + y - q[1], d.z * t - q[2])
      .normalize()
      .lerp(d, 0.45)
      .normalize();
    pos.push([d.x * t, d.y * t * 0.94 + y, d.z * t, hoja]);
    nm.push([n.x, n.y, n.z]);
  }
  for (let i = 0; i < P.count; i += 3) {
    suma.fill(0);
    for (let k = 0; k < 3; k++) {
      suma[0] += nm[i + k][1] / 3;
      suma[1] += (pos[i + k][1] - y) / R / 3;
      suma[2] += pos[i + k][3] / 3;
    }
    const nieve = encima && suma[0] + suma[2] * 0.5 > 0.52,
      c = nieve ? tin[2] : suma[1] < -0.34 + suma[2] * 0.4 ? hondo : suma[2] > 0.16 ? tin[0] : tin[1];
    for (let k = 0; k < 3; k++) {
      const [X, Y, Z] = pos[i + k],
        m = nm[i + k],
        s = nieve ? R * 0.05 : 0;
      P.setXYZ(i + k, X + m[0] * s, Y + m[1] * s, Z + m[2] * s);
      N.setXYZ(i + k, ...m);
      C.set([c.r, c.g, c.b], (i + k) * 3);
    }
  }
  g.setAttribute('color', new T.BufferAttribute(C, 3));
  return g;
}

export { COPA, SECO };
