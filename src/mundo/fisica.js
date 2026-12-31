/** Colisiones: cuerpos que caminan, rayos y línea de visión. No dibuja nada: se puede probar en Node. */
import { clamp, hyp, v3 } from '../nucleo/util.js';

/** Lo más alto que se sube andando, en metros. La rejilla de rutas usa el mismo número: lo que no se sube, se rodea. */
const PASO = 0.55;

/* lo que sube una rampa en un punto: `inc` metros por cada metro a lo largo de su eje z. `y0` y `y1` son las alturas en el centro */
const cuesta = (c, lz) => (c.inc ? clamp(lz, -c.hz, c.hz) * c.inc : 0);
/* altura de la tapa de un colisionador en un punto (tejados a dos aguas y rampas incluidos), y la de su parte de abajo */
const tapa = (c, lx, lz = 0) => (c.dos ? c.y1 - Math.abs(lx) * c.dos : c.y1 + cuesta(c, lz));
const base = (c, lz) => c.y0 + cuesta(c, lz);
/* cuerpo que camina: empuja contra paredes, sube escalones, se pega a cuestas. `o.vuela`: pasa por encima de las barandillas */
function mueve(w, b, dt, o = {}) {
  const n = Math.max(1, Math.ceil((hyp(b.v.x, b.v.z) * dt) / (b.r * 0.6))),
    q = dt / n,
    paso = o.paso ?? PASO;
  b.pared = null;
  for (let i = 0; i < n; i++) {
    b.p.x += b.v.x * q;
    b.p.z += b.v.z * q;
    w.cerca(b.p.x, b.p.z, b.r + 0.6, (c) => {
      if (o.vuela && c.baranda) return;
      if (!c.inc && b.p.y + b.h < c.y0) return;
      let nx,
        nz,
        d,
        lx = 0,
        lz = 0;
      if (c.t === 'c') {
        const a = b.p.x - c.x,
          e = b.p.z - c.z;
        d = hyp(a, e) || 0.001;
        if (d > b.r + c.r) return;
        nx = a / d;
        nz = e / d;
        d = b.r + c.r - d;
      } else {
        const a = b.p.x - c.x,
          e = b.p.z - c.z;
        lx = a * c.c - e * c.s;
        lz = a * c.s + e * c.c;
        if (c.inc && b.p.y + b.h < base(c, lz)) return;
        const cx = clamp(lx, -c.hx, c.hx),
          cz = clamp(lz, -c.hz, c.hz);
        let px = lx - cx,
          pz = lz - cz;
        d = hyp(px, pz);
        if (d > b.r) return;
        if (d < 0.0001) {
          const ix = c.hx - Math.abs(lx),
            iz = c.hz - Math.abs(lz);
          if (ix < iz) {
            px = Math.sign(lx) || 1;
            pz = 0;
            d = -ix;
          } else {
            px = 0;
            pz = Math.sign(lz) || 1;
            d = -iz;
          }
        } else {
          px /= d;
          pz /= d;
        }
        nx = px * c.c + pz * c.s;
        nz = -px * c.s + pz * c.c;
        d = b.r - d;
      }
      const top = tapa(c, lx, lz);
      if (b.p.y >= top - paso || (b.suelo && top - b.p.y < paso)) return;
      b.p.x += nx * d;
      b.p.z += nz * d;
      const vn = b.v.x * nx + b.v.z * nz;
      if (vn < 0) {
        if (o.rebota) {
          b.v.x -= nx * vn * (1 + o.rebota);
          b.v.z -= nz * vn * (1 + o.rebota);
        } else {
          b.v.x -= nx * vn;
          b.v.z -= nz * vn;
        }
        if (!b.pared || -vn > b.pared.v) b.pared = { x: nx, z: nz, top, v: -vn, c };
      }
    });
  }
  const L = w.tam / 2 - (w.margen ?? 5);
  if (Math.abs(b.p.x) > L) {
    b.p.x = clamp(b.p.x, -L, L);
    b.v.x *= -0.2;
  }
  if (Math.abs(b.p.z) > L) {
    b.p.z = clamp(b.p.z, -L, L);
    b.v.z *= -0.2;
  }
  const y0 = b.p.y;
  b.p.y += b.v.y * dt;
  let f = w.h(b.p.x, b.p.z),
    nor = null,
    en = null,
    te = 1e9;
  w.cerca(b.p.x, b.p.z, b.r, (c) => {
    let lx = 0,
      lz = 0;
    if (c.t === 'c') {
      if (hyp(b.p.x - c.x, b.p.z - c.z) > c.r + b.r * 0.45) return;
    } else {
      const a = b.p.x - c.x,
        e = b.p.z - c.z;
      lx = a * c.c - e * c.s;
      lz = a * c.s + e * c.c;
      if (Math.abs(lx) > c.hx + b.r * 0.45 || Math.abs(lz) > c.hz + b.r * 0.45) return;
    }
    const top = tapa(c, lx, lz),
      bajo = base(c, lz);
    if (top <= y0 + paso + 0.02 && top > f) {
      f = top;
      en = c;
    }
    if (!c.dos && bajo > y0 + b.h * 0.7 && bajo < te) te = bajo;
  });
  if (b.v.y > 0 && b.p.y + b.h > te) {
    b.p.y = te - b.h;
    b.v.y = 0;
  }
  const era = b.suelo;
  b.suelo = false;
  b.sobre = en;
  if (b.p.y <= f || (era && b.v.y <= 0 && b.p.y - f < (o.pega ?? 0.5))) {
    b.cayo = !era ? -b.v.y : 0;
    b.p.y = f;
    if (b.v.y < 0) b.v.y = 0;
    b.suelo = true;
  } else b.cayo = 0;
}
const NADA = [];
/* rayo contra terreno y colisionadores: recorre la rejilla casilla a casilla y para en cuanto ya no puede haber nada más cerca */
function rayo(w, o, d, max, ig) {
  let t = max,
    n = null,
    c0 = null,
    i = Math.floor(o.x / 4),
    j = Math.floor(o.z / 4),
    /* a qué distancia se sale de la casilla por cada lado */
    ti = d.x ? (d.x > 0 ? (i + 1) * 4 - o.x : o.x - i * 4) / Math.abs(d.x) : Infinity,
    tj = d.z ? (d.z > 0 ? (j + 1) * 4 - o.z : o.z - j * 4) / Math.abs(d.z) : Infinity;
  const L = hyp(d.x, d.z),
    s = ++w.sello;
  for (;;) {
    for (const c of w.rej.get(i * 4096 + j) || NADA) {
      if (c.sello === s || c.no || c === ig || c.fant) continue;
      c.sello = s;
      const ex = c.x - o.x,
        ez = c.z - o.z,
        R0 = c.t === 'c' ? c.r : hyp(c.hx, c.hz);
      const pr = L > 1e-4 ? (ex * d.x + ez * d.z) / (L * L) : 0,
        cl = clamp(pr, 0, t);
      if (hyp(ex - d.x * cl, ez - d.z * cl) > R0) continue;
      let a = 0,
        b = t,
        nn = null,
        /* una rampa se mira tumbada: se le quita la cuesta al rayo en vez de dársela a la caja */
        oy = o.y,
        dy = d.y;
      if (c.t === 'c') {
        const A = d.x * d.x + d.z * d.z,
          B = -(ex * d.x + ez * d.z),
          C = ex * ex + ez * ez - c.r * c.r;
        if (A < 1e-8) {
          if (C > 0) continue;
        } else {
          const D = B * B - A * C;
          if (D < 0) continue;
          const s = Math.sqrt(D),
            t0 = (-B - s) / A,
            t1 = (-B + s) / A;
          if (t1 < 0 || t0 > b) continue;
          if (t0 > a) {
            a = t0;
            nn = [(o.x + d.x * t0 - c.x) / c.r, 0, (o.z + d.z * t0 - c.z) / c.r];
          }
          b = Math.min(b, t1);
        }
      } else {
        const ox = -ex * c.c + ez * c.s,
          oz = -ex * c.s - ez * c.c,
          dx = d.x * c.c - d.z * c.s,
          dz = d.x * c.s + d.z * c.c;
        if (c.inc) {
          oy -= oz * c.inc;
          dy -= dz * c.inc;
        }
        let ok = 1;
        for (const [O, D, H, k] of [
          [ox, dx, c.hx, 0],
          [oz, dz, c.hz, 1],
        ]) {
          if (Math.abs(D) < 1e-7) {
            if (Math.abs(O) > H) {
              ok = 0;
              break;
            }
            continue;
          }
          let t0 = (-H - O) / D,
            t1 = (H - O) / D,
            s = -1;
          if (t0 > t1) {
            [t0, t1] = [t1, t0];
            s = 1;
          }
          if (t0 > a) {
            a = t0;
            nn = k ? [s * c.s, 0, s * c.c] : [s * c.c, 0, -s * c.s];
          }
          b = Math.min(b, t1);
          if (a > b) {
            ok = 0;
            break;
          }
        }
        if (!ok) continue;
      }
      const y1 = c.y1;
      if (Math.abs(dy) < 1e-7) {
        if (oy < c.y0 || oy > y1) continue;
      } else {
        let t0 = (c.y0 - oy) / dy,
          t1 = (y1 - oy) / dy,
          s = -1;
        if (t0 > t1) {
          [t0, t1] = [t1, t0];
          s = 1;
        }
        if (t0 > a) {
          a = t0;
          nn = [0, s, 0];
        }
        b = Math.min(b, t1);
        if (a > b) continue;
      }
      /* a igual distancia, el que se puso antes */
      if (b >= 0 && (a < t || (a === t && c0 && c.i < c0.i))) {
        t = a;
        n = nn || [0, 1, 0];
        c0 = c;
      }
    }
    if (!(Math.min(ti, tj) <= t)) break;
    if (ti < tj) {
      i += Math.sign(d.x);
      ti += 4 / Math.abs(d.x);
    } else {
      j += Math.sign(d.z);
      tj += 4 / Math.abs(d.z);
    }
  }
  let p = 0;
  for (let s = 0; s < t;) {
    const y = o.y + d.y * s - w.h(o.x + d.x * s, o.z + d.z * s);
    if (y < 0) {
      let a = p,
        b = s;
      for (let i = 0; i < 6; i++) {
        const m = (a + b) / 2;
        o.y + d.y * m - w.h(o.x + d.x * m, o.z + d.z * m) < 0 ? (b = m) : (a = m);
      }
      t = b;
      n = [0, 1, 0];
      c0 = null;
      break;
    }
    p = s;
    s += clamp(y * 0.6, 0.25, 4);
  }
  return t < max ? { d: t, n, c: c0 } : null;
}
const _d = v3(),
  seVen = (w, a, b) => {
    _d.subVectors(b, a);
    const l = _d.length();
    _d.multiplyScalar(1 / l);
    const r = rayo(w, a, _d, l - 0.2);
    return !r;
  };

export { PASO, base, mueve, rayo, seVen, tapa };
