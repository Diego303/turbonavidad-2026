/**
 * Lo que quita a un mapa el aspecto de maqueta: la nieve (o la tierra, o la arena) que se arrima a lo que pisa el suelo, los tejados con
 * peso y el pulso de la mano. Solo dibujo: no toca colisiones ni gasta azar del nivel; cada cosa saca el suyo de dónde está.
 */
import * as T from 'three';
import { TAU, clamp, hyp, lerp, rng, ruido, suave } from '../nucleo/util.js';
import { CAJA, Lote, M4 } from './geo.js';

/** Un solo ruido para todo: lo que cambia de un sitio a otro es dónde se mira. */
const n = ruido(1224);
/** Azar propio de un sitio: siempre el mismo, sin tocar el del nivel. */
const suerte = (x, z, k = 0) => rng((Math.round(x * 31) * 73856093) ^ (Math.round(z * 31) * 19349663) ^ (k * 83492791));

/**
 * Superficie suave de `nu` × `nv` tramos. `f(u, v)` da el punto, con `u` y `v` de 0 a 1. `posa`: cuánto se tumba la normal de cada fila, para
 * que el borde se funda con el suelo sin que salga línea.
 */
function lamina(nu, nv, f, posa) {
  const W = nu + 1,
    n = W * (nv + 1),
    p = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    ix = new Uint16Array(nu * nv * 6);
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k += 3) p.set(f(i / nu, j / nv), k);
  for (let j = 0, k = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * W + i;
      for (const t of [
        [a, a + W, a + 1],
        [a + 1, a + W, a + W + 1],
      ]) {
        const [q, r, s] = [t[0] * 3, t[1] * 3, t[2] * 3],
          x = p[r] - p[q],
          y = p[r + 1] - p[q + 1],
          z = p[r + 2] - p[q + 2],
          u = p[s] - p[q],
          v = p[s + 1] - p[q + 1],
          w = p[s + 2] - p[q + 2];
        for (const o of [q, r, s]) {
          N[o] += y * w - z * v;
          N[o + 1] += z * u - x * w;
          N[o + 2] += x * v - y * u;
        }
        ix.set(t, k);
        k += 3;
      }
    }
  for (let j = 0, k = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++, k += 3) {
      const l = 1 / (Math.sqrt(N[k] ** 2 + N[k + 1] ** 2 + N[k + 2] ** 2) || 1),
        q = posa ? 1 - posa[j] : 1;
      N[k] *= l * q;
      N[k + 1] = lerp(1, N[k + 1] * l, q);
      N[k + 2] *= l * q;
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('normal', new T.BufferAttribute(N, 3));
  g.setIndex(new T.BufferAttribute(ix, 1));
  return g;
}

/* de la pared al suelo: cuánto se aleja y cuánto sube cada fila */
const PERFIL = [
    [0, 1],
    [0.3, 0.88],
    [0.62, 0.45],
    [0.86, 0.12],
    [1.06, -0.03],
  ],
  POSA = [0.35, 0.1, 0.25, 0.75, 1];
/**
 * Lo que el viento amontona contra el pie de `c`, un colisionador. `alto` y `ancho`, en metros. Más por donde sopla: por la izquierda de la
 * pantalla, que además es el lado que se ve.
 */
function arrimo(L, c, h, alto, ancho, col) {
  const p = [],
    R = c.t === 'c';
  const lado = (x0, z0, x1, z1, nx, nz) => {
    const l = hyp(x1 - x0, z1 - z0),
      k = Math.max(1, Math.round(l / 0.6));
    for (let i = 0; i < k; i++) p.push([lerp(x0, x1, i / k), lerp(z0, z1, i / k), nx, nz]);
  };
  /* `p` va en sentido contrario a las agujas visto desde arriba */
  const esquina = (x, z) => {
    const c0 = Math.round(Math.atan2(Math.sign(z), Math.sign(x)) / (Math.PI / 4)) * (Math.PI / 4);
    for (const d of [0.5, 0, -0.5]) p.push([x, z, Math.cos(c0 + d), Math.sin(c0 + d)]);
  };
  if (R) {
    const k = clamp(Math.round(c.r * 9), 12, 26);
    for (let i = 0; i < k; i++) {
      const a = (-i / k) * TAU;
      p.push([Math.cos(a) * c.r, Math.sin(a) * c.r, Math.cos(a), Math.sin(a)]);
    }
  } else {
    const { hx: a, hz: b } = c;
    lado(-a, b, a, b, 0, 1);
    esquina(a, b);
    lado(a, b, a, -b, 1, 0);
    esquina(a, -b);
    lado(a, -b, -a, -b, 0, -1);
    esquina(-a, -b);
    lado(-a, -b, -a, b, -1, 0);
    esquina(-a, b);
  }
  const N = p.length,
    cc = R ? 1 : c.c,
    ss = R ? 0 : c.s,
    q = p.map(([a, b, na, nb]) => {
      const x = c.x + a * cc + b * ss,
        z = c.z - a * ss + b * cc,
        nx = na * cc + nb * ss,
        nz = -na * ss + nb * cc,
        v = 0.72 + 0.4 * (-nx * 0.5 + nz * 0.6),
        m = n.fbm(x * 0.9, z * 0.9, 2),
        e = n.fbm(x * 0.6 + 40, z * 0.6, 2);
      return [x, z, nx, nz, alto * v * clamp(1 + m * 1.3, 0.35, 1.9), ancho * v * clamp(1 + e * 1.4, 0.4, 2)];
    });
  L.add(
    lamina(
      N,
      4,
      (u, v) => {
        const [x, z, nx, nz, a, w] = q[Math.round(u * N) % N],
          [s, t] = PERFIL[Math.round(v * 4)],
          d = s * w - 0.07,
          X = x + nx * d,
          Z = z + nz * d;
        return [X, h(X, Z) + t * a, Z];
      },
      POSA,
    ),
    M4(),
    col,
  );
}

/**
 * Tejado a dos aguas con la cumbrera a lo largo de X: tejuelas que asoman y una manta de nieve con labio, que se ha caído a trozos.
 * `A`: media cumbrera; `B`: del centro al alero; `hi`: lo que sube. `m`: dónde va, con el alero a la altura cero.
 */
function tejado(w, m, { A, B, hi, teja = '#704436', teja2 = '#8a5742', falta = 0.5, sem = 1 }) {
  const r = rng(sem),
    de = (sem % 997) * 0.37, // en qué parte del ruido mira este tejado
    pi = Math.atan2(hi, B),
    L = hyp(hi, B),
    cs = Math.cos(pi),
    sn = Math.sin(pi),
    X = new T.Matrix4(),
    /* la cumbrera cede por el medio */
    cede = (x) => -0.13 * (1 - (x / A) ** 2);
  /* hasta dónde baja la nieve en cada lado, en partes del tejado */
  const baja = (x, k) => 1.05 - clamp(n.fbm(x * 0.42 + k * 9 + de, k * 5, 2) * 1.5 + falta * 0.34, 0, 0.62),
    /* entre vecinos, sin saltos: un escalón brusco dejaba la nieve en un triángulo liso */
    sale = (x, k) => (baja(x - 0.4, k) + baja(x, k) * 2 + baja(x + 0.4, k)) / 4;
  const F = 6,
    alto = L / F;
  for (const k of [-1, 1]) {
    /* fondo liso, por debajo de lo que cede la cumbrera, y encima las tejuelas de las filas que la nieve suele dejar ver */
    w.lo.liso.add(CAJA(A * 2, 0.1, L, 0.02), X.multiplyMatrices(m, M4(0, hi / 2 - 0.25, (k * B) / 2, 0, k * pi)), '#2b1c16');
    for (let j = 0; j < F; j++) {
      const N = Math.round((A * 2) / 0.62),
        d = (j + 0.5) * alto;
      for (let i = 0; i < N; i++) {
        const x = Math.min(A - 0.2, -A + ((i + 0.5 + (j % 2) * 0.35) / N) * A * 2),
          l = alto * (1.1 + r() * 0.35);
        /* las que tapa la nieve no se ponen */
        if (d + alto * 1.9 < sale(x, k) * L) continue;
        w.lo.liso.add(
          CAJA(0.58, 0.07, Math.round(l * 20) / 20),
          X.multiplyMatrices(m, M4(x, hi - d * sn + 0.01 + cede(x), k * d * cs, (r() - 0.5) * 0.05, k * (pi - 0.07), (r() - 0.5) * 0.05)),
          r() < 0.35 ? teja2 : teja,
        );
      }
    }
  }
  /* la manta: `t` va de un alero al otro pasando por la cumbrera. El borde de abajo se come a mordiscos */
  const nu = 30,
    V = [0, 0.02, 0.07, 0.18, 0.32, 0.42, 0.5, 0.58, 0.68, 0.82, 0.93, 0.98, 1],
    G = 0.34;
  w.lo.manto.add(
    lamina(nu, V.length - 1, (u, v) => {
      const t = V[Math.round(v * (V.length - 1))] * 2 - 1,
        k = t < 0 ? -1 : 1,
        q = Math.abs(t),
        bx = 1.02 + n.fbm(k * 3 + q * 2 + de, 8, 2) * 0.05,
        x = (u * 2 - 1) * A * bx,
        fin = sale(x, k) * L,
        d = q * fin,
        /* redondeada en los cuatro bordes */
        bo = Math.min((1 - q) * fin, (1 - Math.abs(u * 2 - 1)) * A * 1.2) / 0.34,
        g = G * Math.sqrt(1 - (1 - clamp(bo, 0, 1)) ** 2) * (1 + n.fbm(x * 0.5 + de, d * 0.6 + k * 20, 2) * 0.7),
        lomo = suave(0.5, 0, q * L) * 0.05;
      return [x, hi - d * sn + cede(x) + 0.12 + g * cs - lomo, k * (d * cs + g * sn * (q > 0.05 ? 1 : 0))];
    }),
    m,
    '#000',
  );
  return { cede, sale: (x, k) => sale(x, k) * L };
}

/** Matojo: cinco briznas que se abren. Las normales miran arriba, para que tenga el tono del suelo del que sale. */
let _mat;
const matojo = (i) => {
  _mat ??= [0, 1, 2].map((k) => {
    const L = new Lote(),
      r = rng(k + 3);
    for (let b = 0; b < 5; b++) {
      const h = 0.2 + r() * 0.22,
        a = (b / 5) * TAU + r();
      L.add(
        new T.ConeGeometry(0.035, h, 3, 1, true),
        M4(Math.cos(a) * 0.05, h * 0.42, Math.sin(a) * 0.05, a, 0, -0.35 - r() * 0.35),
        '#fff',
      );
    }
    const g = L.geo();
    for (let n = 0; n < g.attributes.normal.count; n++) g.attributes.normal.setXYZ(n, 0, 1, 0);
    return g;
  });
  return _mat[i % 3];
};
/** En la hierba no se amontona nada: al pie de las cosas crecen matojos, a rachas. `col`: dos verdes. */
function matas(L, c, h, col) {
  const r = suerte(c.x, c.z, 3),
    R = c.t === 'c',
    l = R ? TAU * c.r : 4 * (c.hx + c.hz),
    k = Math.min(160, Math.round(l / 0.42));
  for (let i = 0; i < k; i++) {
    const t = (i + r()) / k,
      q = r(),
      v = r(),
      e = r();
    let a, b;
    if (R) [a, b] = [Math.cos(t * TAU) * (c.r + 0.06), Math.sin(t * TAU) * (c.r + 0.06)];
    else {
      const d = t * l,
        A = 2 * c.hx,
        B = 2 * c.hz,
        o = 0.05;
      if (d < A) [a, b] = [d - c.hx, c.hz + o];
      else if (d < A + B) [a, b] = [c.hx + o, d - A - c.hz];
      else if (d < 2 * A + B) [a, b] = [d - A - B - c.hx, -c.hz - o];
      else [a, b] = [-c.hx - o, d - 2 * A - B - c.hz];
      [a, b] = [a * c.c + b * c.s, b * c.c - a * c.s];
    }
    const x = c.x + a,
      z = c.z + b;
    if (q > 0.44 + n.fbm(x * 0.5, z * 0.5, 2) * 1.5) continue;
    L.add(matojo((v * 3) | 0), M4(x, h(x, z) - 0.02, z, e * TAU, 0, 0, 0.8 + v * 0.7), col[e > 0.6 ? 1 : 0]);
  }
}

/**
 * Nieve posada en algo plano de `a` × `b` metros: cojín de `g` de grueso con el borde comido y algún goterón. Queda con la base a la altura
 * cero. `sem` cambia la forma.
 */
function manta(a, b, g = 0.2, sem = 1) {
  const q = (sem % 997) * 0.731,
    nu = clamp(Math.round(a / 0.5), 5, 16),
    nv = clamp(Math.round(b / 0.5), 4, 12),
    cerca = (t) => (t < 0.5 ? 1 : -1) * 0.5 * (1 - Math.abs(t * 2 - 1)) ** 1.6 + (t < 0.5 ? 0 : 1); // más puntos junto al borde
  return lamina(nu, nv, (u, v) => {
    const s = cerca(u),
      t = cerca(v),
      e = Math.min(Math.min(s, 1 - s) * a, Math.min(t, 1 - t) * b) / (g * 1.5),
      k = Math.sqrt(1 - (1 - clamp(e, 0, 1)) ** 2),
      x = (s - 0.5) * a,
      z = (t - 0.5) * b,
      come = (1 - clamp(e * 0.6, 0, 1)) * (n.fbm(x * 1.1 + q, z * 1.1 + q * 3, 2) * 0.34 - 0.02);
    return [x * (1 + (come * 2) / a), k * g * (1 + n.fbm(x * 0.8 + q, z * 0.8, 2) * 0.55) - (1 - k) * 0.06, z * (1 + (come * 2) / b)];
  });
}

/**
 * El pulso: nada construido queda a escuadra. Tuerce despacio y en proporción a la altura, para que una pared, que se mueve por sus esquinas, y
 * la ventana que lleva en medio vayan juntas. De altura no cambia nada: los suelos en alto siguen donde los pisa Cardo. `h`: el suelo; `l`,
 * media anchura del mapa.
 */
function pulso(h, l) {
  const P = 2,
    N = Math.ceil((l * 2) / P) + 3,
    H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = h(Math.min(l, i * P - l), Math.min(l, j * P - l));
  return (p, n) => {
    for (let i = 0; i < n; i += 3) {
      const x = p[i],
        z = p[i + 2],
        a = ((z + l) / P + 0.5) | 0,
        b = ((x + l) / P + 0.5) | 0;
      if (a < 0 || b < 0 || a >= N || b >= N) continue;
      const y = p[i + 1] - H[a * N + b];
      if (y <= 0) continue;
      const k = Math.min(y * 0.034, 0.3);
      p[i] = x + (SEN[((x * 0.17 + z * 0.24) * VU + 4e5) & 4095] + SEN[((z * 0.11 - x * 0.2 + 1.7) * VU + 4e5) & 4095]) * k;
      p[i + 2] = z + (SEN[((z * 0.16 - x * 0.22 + 2.1) * VU + 4e5) & 4095] + SEN[((x * 0.12 + z * 0.19 + 4.2) * VU + 4e5) & 4095]) * k;
    }
  };
}
/** Senos ya hechos: se piden cuatro por vértice, y hay más de medio millón. */
const VU = 4096 / TAU,
  SEN = Float32Array.from({ length: 4096 }, (_, i) => Math.sin(i / VU));

export { arrimo, lamina, manta, matas, pulso, suerte, tejado };
