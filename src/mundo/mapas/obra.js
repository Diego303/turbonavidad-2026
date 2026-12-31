/** Lo que comparten los mapas de `mapas/`: colocar piezas por su centro y su giro, cables, cierres del borde y colores del suelo. */
import * as T from 'three';
import { CIL, M4 } from '../geo.js';
import { hyp, lerp, v3 } from '../../nucleo/util.js';
import { L2 } from '../piezas.js';

/** Una construcción en (x, z) girada `yaw` y a escala `k`. `a` y `b` son metros desde su centro, ya girados; `h`, la altura sobre el suelo. */
class Obra {
  constructor(w, x, z, yaw = 0, k = 1) {
    Object.assign(this, { w, x, z, yaw, k, y: w.h(x, z) });
  }
  en(a, b) {
    return L2(this.x, this.z, this.yaw, a * this.k, b * this.k);
  }
  /** Pieza `g` del lote `lo`. `s`: escala, un número o [x, y, z]. */
  p(lo, g, a, h, b, col, ry = 0, rx = 0, rz = 0, s = 1) {
    const [x, z] = this.en(a, b),
      k = this.k,
      [sx, sy, sz] = s.length ? s : [s, s, s];
    this.w.lo[lo].add(g, M4(x, this.y + h * k, z, this.yaw + ry, rx, rz, sx * k, sy * k, sz * k), col);
    return this;
  }
  /** Palo de `r` a `r1` entre dos puntos [a, h, b]. */
  palo(lo, p, q, r, col, r1 = r, n = 6) {
    const f = ([a, h, b]) => {
        const [x, z] = this.en(a, b);
        return v3(x, this.y + h * this.k, z);
      },
      A = f(p),
      B = f(q),
      d = B.clone().sub(A),
      l = d.length();
    this.w.lo[lo].add(CIL(+(r1 * this.k).toFixed(3), +(r * this.k).toFixed(3), 1, n), entre(A, B, l), col);
    return this;
  }
  caja(a, b, hx, hz, h0, h1, ry = 0, e) {
    const [x, z] = this.en(a, b),
      k = this.k;
    return this.w.caja(x, z, hx * k, hz * k, this.yaw + ry, this.y + h0 * k, this.y + h1 * k, e);
  }
  cil(a, b, r, h0, h1, e) {
    const [x, z] = this.en(a, b),
      k = this.k;
    return this.w.cil(x, z, r * k, this.y + h0 * k, this.y + h1 * k, e);
  }
}
const Y = v3(0, 1, 0);
/** Coloca un palo de un metro centrado para que vaya de `A` a `B`. */
const entre = (A, B, l) =>
  new T.Matrix4().compose(
    A.clone().lerp(B, 0.5),
    new T.Quaternion().setFromUnitVectors(
      Y,
      B.clone()
        .sub(A)
        .multiplyScalar(1 / (l || 1)),
    ),
    v3(1, l, 1),
  );
/** Cable que cuelga entre dos puntos. `f(p, i)`, si se da, se llama en cada tramo: para colgar cosas. */
function cable(w, a, b, cae, col = '#1b1a20', r = 0.022, f) {
  const c = new T.QuadraticBezierCurve3(a, v3((a.x + b.x) / 2, (a.y + b.y) / 2 - cae * 2, (a.z + b.z) / 2), b),
    n = Math.max(6, Math.round(a.distanceTo(b) / 1.1));
  let p = c.getPoint(0);
  for (let i = 1; i <= n; i++) {
    const q = c.getPoint(i / n);
    w.lo.liso.add(CIL(r, r, 1, 3), entre(p, q, p.distanceTo(q)), col);
    f?.(q, i, n);
    p = q;
  }
}
/** Una lámina que se ve por los dos lados: platos, lonas, hojas. */
function doble(g) {
  const a = g.index ? g.toNonIndexed() : g,
    P = a.attributes.position.array,
    n = P.length,
    Q = new Float32Array(n * 2);
  Q.set(P);
  for (let i = 0; i < n; i += 9) for (let k = 0; k < 9; k++) Q[n + i + k] = P[i + ((2 - ((k / 3) | 0)) * 3 + (k % 3))];
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.BufferAttribute(Q, 3));
  const N = a.attributes.normal.array,
    M = new Float32Array(n * 2);
  M.set(N);
  for (let i = 0; i < n; i += 9) for (let k = 0; k < 9; k++) M[n + i + k] = -N[i + ((2 - ((k / 3) | 0)) * 3 + (k % 3))];
  q.setAttribute('normal', new T.BufferAttribute(M, 3));
  return q;
}
/** Lo que no deja pasar en el borde, sea cual sea la cerca que se vea. */
const cierra = (w, x0, z0, x1, z1) =>
  w.caja((x0 + x1) / 2, (z0 + z1) / 2, hyp(x1 - x0, z1 - z0) / 2, 0.14, Math.atan2(-(z1 - z0), x1 - x0), -4, 5);
/** Recorre una cerca a pasos de unos `l` metros: `f(obra, i, largo)`, cada una mirando a lo largo. */
function alLargo(w, x0, z0, x1, z1, l, f) {
  const L = hyp(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(L / l)),
    yaw = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < n; i++) f(new Obra(w, lerp(x0, x1, (i + 0.5) / n), lerp(z0, z1, (i + 0.5) / n), yaw), i, L / n);
  cierra(w, x0, z0, x1, z1);
}
/** Cráteres en los cruces de los pasillos: no caen debajo de nada. Devuelve cuánto suben o bajan el suelo en (x, z). */
function crateres(r, cruces, { n = 9, r: [r0, r1] = [2.6, 4.2], hondo = 0.24, borde = 0.32 } = {}) {
  const l = [];
  for (let i = 0; i < n; i++) {
    const c = cruces[(r() * cruces.length) | 0];
    if (l.every((q) => hyp(q[0] - c[0], q[1] - c[1]) > 10)) l.push([c[0] + (r() - 0.5) * 2, c[1] + (r() - 0.5) * 2, lerp(r0, r1, r())]);
  }
  const f = (x, z) => {
    let y = 0;
    for (const [a, b, R] of l) {
      const q = hyp(x - a, z - b) / R;
      if (q > 1.6) continue;
      y += q < 1 ? -hondo * R * (1 - q * q) + borde * q ** 6 : borde * (1 - (q - 1) / 0.6) ** 2;
    }
    return y;
  };
  f.l = l;
  return f;
}

export { Obra, alLargo, cable, cierra, crateres, doble, entre };
