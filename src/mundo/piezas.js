/** Catálogo de construcciones. Las estáticas van a los lotes del mundo; las que se rompen o se mueven llevan su propia malla. */
import * as T from 'three';
import { lamina, manta, suerte, tejado } from './acabado.js';
import { CAJA, CAPS, CIL, ESF, Lote, M4 } from './geo.js';
import { TAU, TI, ang, clamp, hayDOM, hyp, lerp, pick2, rnd, rng, v3 } from '../nucleo/util.js';
import { MAT, brilla } from './materiales.js';
import { S, ton } from '../nucleo/audio.js';
import { _a } from '../actores/rig.js';
import { SIN_N } from '../nucleo/render.js';

/** Punto local (a,b) de un objeto en (x,z) girado `yaw`. */
const L2 = (x, z, yaw, a, b) => {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return [x + a * c + b * s, z - a * s + b * c];
};
const pieza = (w, lo, g, x, y, z, yaw, col, rx = 0, rz = 0, s = 1) => {
  w.lo[lo].add(g, M4(x, y, z, yaw, rx, rz, s), col);
};
const NIEVE = '#dfe8f8';
const LUCES = [new T.Color(7, 0.9, 0.4), new T.Color(7, 4.6, 1.3), new T.Color(0.8, 5, 1.6), new T.Color(0.8, 2.2, 8)];

/** Con el pueblo a oscuras (`w.apagado`), las luces de adorno se quedan en cristal negro. */
const encendida = (w, c) => (w.apagado ? new T.Color(0.05, 0.07, 0.12) : c);

function farola(w, x, z, c = '#ffa552', i = 24, alto = 3.3, d = 15) {
  const y = w.h(x, z);
  /* poste con su basa, sus anillas y un farol de cuatro caras con sombrerete */
  const F = '#2b2c35',
    t = alto + 0.16;
  pieza(w, 'poste', CIL(0.045, 0.085, alto, 8), x, y + alto / 2, z, 0, F);
  pieza(w, 'poste', CIL(0.12, 0.23, 0.42, 8), x, y + 0.2, z, 0, F);
  for (const h of [0.46, alto * 0.5, alto - 0.18]) pieza(w, 'poste', CIL(0.1, 0.1, 0.07, 8), x, y + h, z, 0, F);
  pieza(w, 'poste', CIL(0.15, 0.05, 0.14, 4), x, y + alto - 0.05, z, 0.5 + Math.PI / 4, F);
  pieza(w, 'poste', CIL(0.05, 0.35, 0.24, 4), x, y + t + 0.3, z, 0.5 + Math.PI / 4, F);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const [c, d] = L2(x, z, 0.5, a * 0.14, b * 0.14);
      pieza(w, 'poste', CAJA(0.035, 0.36, 0.035), c, y + t, d, 0.5, F);
    }
  w.lo.poste.add(ESF(0.25, 12, 7), M4(x, y + t + 0.34, z, 0, 0, 0, 1, 0.62, 1), '#eef4ff');
  pieza(w, 'farol', CIL(0.17, 0.12, 0.32, 4), x, y + t, z, 0.5 + Math.PI / 4, encendida(w, new T.Color(c).multiplyScalar(6)));
  if (!w.sobria) {
    pieza(w, 'poste', new T.TorusGeometry(0.17, 0.05, 6, 12), x, y + alto * 0.72, z + 0.09, 0, '#1f4a2c');
    pieza(w, 'poste', CAJA(0.16, 0.1, 0.06, 0.02), x, y + alto * 0.72 - 0.15, z + 0.13, 0, '#b3121f');
  }
  if (!w.apagado) {
    if (i) w.luzP(x, y + alto + 0.1, z, c, i, d);
    w.corona(x, y + alto + 0.16, z, c, 2.6, 0.4);
  }
  w.cil(x, z, 0.12, y - 1, y + alto);
}
function bidon(w, x, z, luz = true) {
  const y = w.h(x, z);
  pieza(w, 'metal', CIL(0.32, 0.3, 0.92, 12), x, y + 0.46, z, 0, '#3a2a24');
  for (const k of [0.25, 0.65]) pieza(w, 'metal', new T.TorusGeometry(0.32, 0.02, 5, 14), x, y + k, z, 0, '#241a17', Math.PI / 2);
  pieza(w, 'luz', CIL(0.27, 0.27, 0.04, 12), x, y + 0.86, z, 0, new T.Color(5, 1.5, 0.25));
  w.cil(x, z, 0.34, y - 1, y + 0.92);
  if (luz) w.luzP(x, y + 1.5, z, '#ff8a3e', 10, 12);
  w.corona(x, y + 1.1, z, '#ff7a2e', 2.8, 0.45);
  w.fuegos.push([x, y + 0.9, z]);
}
/** Surcos de carro a lo largo de una polilínea. */
function rodadas(w, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i],
      [c, d] = pts[i + 1],
      l = hyp(c - a, d - b),
      yaw = Math.atan2(c - a, d - b);
    for (let s = 0; s < l; s += 0.55)
      for (const k of [-0.75, 0.75])
        w.ras.pon(lerp(a, c, s / l) + Math.cos(yaw) * k, lerp(b, d, s / l) - Math.sin(yaw) * k, 0.5, 1.7, yaw, 0.7);
  }
}
/** Pisadas viejas: hacen que el pueblo parezca vivido. */
function pisadas(w, r, a, b) {
  const l = hyp(b[0] - a[0], b[1] - a[1]),
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  for (let s = 0, k = 1; s < l; s += 0.62, k = -k)
    w.ras.pon(
      lerp(a[0], b[0], s / l) + Math.cos(yaw) * 0.13 * k + (r() - 0.5) * 0.1,
      lerp(a[1], b[1], s / l) - Math.sin(yaw) * 0.13 * k,
      0.3,
      0.46,
      yaw,
      0.5 + r() * 0.3,
    );
}
/** Guirnalda de bombillas que cuelga entre dos puntos. Con el pueblo sin adornos (`w.sobria`), nada. */
function luces(w, a, b, cae = 1.2) {
  if (w.sobria) return;
  const m = v3((a.x + b.x) / 2, (a.y + b.y) / 2 - cae * 2, (a.z + b.z) / 2),
    c = new T.QuadraticBezierCurve3(a, m, b),
    n = Math.max(8, Math.round(a.distanceTo(b) / 0.9));
  let p = c.getPoint(0);
  for (let i = 1; i <= n; i++) {
    const q = c.getPoint(i / n),
      d = p.distanceTo(q);
    w.lo.liso.add(
      CIL(0.018, 0.018, d, 3),
      new T.Matrix4().compose(
        p.clone().lerp(q, 0.5),
        new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), q.clone().sub(p).normalize()),
        v3(1, 1, 1),
      ),
      '#16201a',
    );
    w.lo.luz.add(ESF(0.085, 6, 5), M4(q.x, q.y - 0.1, q.z), encendida(w, LUCES[i % 4]));
    p = q;
  }
}
function valla(w, x0, z0, x1, z1, h = 1.9) {
  const l = hyp(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(l / 2)),
    yaw = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i <= n; i++) {
    const x = lerp(x0, x1, i / n),
      z = lerp(z0, z1, i / n),
      y = w.h(x, z);
    pieza(w, 'madera', CIL(0.02, 0.11, h + 0.7, 7), x, y + h / 2, z, i, '#4d3524');
  }
  for (let i = 0; i < n; i++) {
    const xa = lerp(x0, x1, (i + 0.5) / n),
      za = lerp(z0, z1, (i + 0.5) / n),
      y = w.h(xa, za);
    for (let k = 0; k < 5; k++) {
      const [a, b] = L2(xa, za, yaw, -0.8 + k * 0.4, 0);
      pieza(w, 'madera', CIL(0.03, 0.09, h + (k % 2) * 0.2, 6), a, y + h / 2, b, k, k % 2 ? '#5b4029' : '#4a3222');
    }
    pieza(w, 'madera', CAJA(l / n + 0.1, 0.12, 0.1, 0.02), xa, y + h * 0.62, za, yaw, '#5b4029');
  }
  w.caja((x0 + x1) / 2, (z0 + z1) / 2, l / 2, 0.14, yaw, -4, 5);
}
function conte(w, x, z, yaw, col = '#5a1a1c', n = 1) {
  const y = w.h(x, z);
  for (let k = 0; k < n; k++) {
    const g = yaw + (k ? 0.06 : 0);
    pieza(w, 'metal', CAJA(6, 2.5, 2.4, 0.05), x, y + 1.25 + k * 2.52, z, g, col);
    for (let i = 0; i < 13; i++)
      for (const s of [-1, 1]) {
        const [a, b] = L2(x, z, g, -2.76 + i * 0.46, s * 1.22);
        pieza(w, 'metal', CAJA(0.2, 2.3, 0.07, 0.02), a, y + 1.25 + k * 2.52, b, g, col);
      }
    for (const s of [-1, 1]) {
      const [a, b] = L2(x, z, g, 3.02, s * 0.55);
      pieza(w, 'metal', CIL(0.03, 0.03, 2.2, 6), a, y + 1.25 + k * 2.52, b, 0, '#8b9097');
    }
  }
  w.caja(x, z, 3, 1.25, yaw, y - 1, y + 2.5 * n);
}
function tienda(w, x, z, yaw, col = '#3a3f34') {
  const y = w.h(x, z);
  for (const k of [-1, 1]) {
    const [a, b] = L2(x, z, yaw, 0, k * 1.05),
      [c, d] = L2(x, z, yaw, 0, k * 0.62);
    w.lo.tela.add(CAJA(4.6, 0.07, 2.9, 0.02), M4(a, y + 1.15, b, yaw, k * 0.86), col);
    w.lo.manto.add(manta(4.5, 1.9, 0.2, x * 7 + k), M4(c, y + 1.66, d, yaw, k * 0.86), '#000');
  }
  for (const k of [-1, 1]) {
    const [a, b] = L2(x, z, yaw, k * 2.25, 0);
    pieza(w, 'madera', CIL(0.05, 0.05, 2.3, 6), a, y + 1.1, b, 0, '#4a3222');
  }
  const [e, f] = L2(x, z, yaw, 2.1, 0);
  pieza(w, 'luz', CAJA(0.02, 0.9, 0.7), e, y + 0.6, f, yaw, new T.Color(2.4, 1.1, 0.35));
  w.caja(x, z, 2.3, 1.5, yaw, y - 1, y + 2);
}
/** Torre de vigilancia. Devuelve la altura de la tarima. */
function torre(w, x, z, alto) {
  const y = w.h(x, z),
    a = 1.7;
  for (const [i, k] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    pieza(
      w,
      'madera',
      CIL(0.13, 0.18, alto + 0.5, 8),
      x + i * a * 0.92,
      y + alto / 2 - 0.2,
      z + k * a * 0.92,
      0,
      '#4a3222',
      k * 0.03,
      -i * 0.03,
    );
    w.cil(x + i * a * 0.92, z + k * a * 0.92, 0.2, y - 1, y + alto - 0.3);
  }
  for (let h = 2.4; h < alto - 1; h += 2.7)
    for (const [p, q, r] of [
      [0, -1, 0],
      [0, 1, 0],
      [-1, 0, 1],
      [1, 0, 1],
    ]) {
      const l = hyp(a * 2, 2.5);
      for (const s of [-1, 1])
        w.lo.madera.add(
          CIL(0.06, 0.06, l, 6),
          M4(x + p * a * 0.94, y + h, z + q * a * 0.94, r ? Math.PI / 2 : 0, 0, s * Math.atan2(a * 2, 2.5)),
          '#4a3222',
        );
    }
  pieza(w, 'madera', CAJA(a * 2.3, 0.22, a * 2.3), x, y + alto, z, 0, '#5d4029');
  w.lo.manto.add(manta(a * 2.2, a * 0.8, 0.14, x), M4(x, y + alto + 0.11, z - a * 0.74), '#000');
  w.caja(x, z, a * 1.15, a * 1.15, 0, y + alto - 0.2, y + alto + 0.12, { torre: 1 });
  for (const [p, q, r] of [
    [0, -1, 0],
    [0, 1, 0],
    [-1, 0, 1],
    [1, 0, 1],
  ])
    for (const h of [0.45, 0.9])
      pieza(
        w,
        'madera',
        CIL(0.05, 0.05, a * 2.2, 6),
        x + p * a * 1.08,
        y + alto + h,
        z + q * a * 1.08,
        r ? Math.PI / 2 : 0,
        '#5d4029',
        0,
        Math.PI / 2,
      );
  for (let i = 0; i < 9; i++) pieza(w, 'madera', CIL(0.035, 0.035, 0.7, 5), x + a * 1.2, y + 0.4 + i * 0.48, z, 0, '#6b4a2c', Math.PI / 2);
  return y + alto + 0.12;
}
/** Casa de pueblo: ventanas encendidas, tejado nevado, chimenea, corona y porche. */
function casa(w, x, z, yaw, r) {
  const y = w.h(x, z),
    A = 3.7,
    B = 2.7,
    H = 3,
    pi = 0.6,
    col = pick2(r, ['#8a4436', '#5d7f78', '#8f6a3c', '#6d5f96', '#a07048']),
    P = (a, b) => L2(x, z, yaw, a, b),
    vig = '#2c1d14';
  pieza(w, 'piedra', CAJA(A * 2 + 0.3, 0.7, B * 2 + 0.3, 0.06), x, y + 0.2, z, yaw, '#5a6070');
  pieza(w, 'madera', CAJA(A * 2, H, B * 2, 0.05), x, y + H / 2, z, yaw, col);
  for (const [a, b] of [
    [-A, -B],
    [A, -B],
    [-A, B],
    [A, B],
  ]) {
    const [p, q] = P(a, b);
    pieza(w, 'madera', CAJA(0.24, H - 0.2, 0.24), p, y + H / 2 - 0.1, q, yaw, vig);
  }
  for (const k of [-1, 1]) {
    const [p, q] = P(0, k * (B + 0.03));
    pieza(w, 'madera', CAJA(A * 2, 0.18, 0.12), p, y + H - 0.36, q, yaw, vig);
  }
  /* hastiales y tejado con nieve gruesa que asoma por el alero */
  const hi = B * Math.tan(pi);
  {
    const s = new T.Shape();
    /* por debajo del tejado aunque la cumbrera ceda: al ras, asomaba entre las tejas con su propia nieve */
    s.moveTo(-B, -0.3);
    s.lineTo(B, -0.3);
    s.lineTo(0, hi - 0.3);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: A * 2 - 0.1, bevelEnabled: false });
    g.translate(0, 0, -A + 0.05);
    g.rotateY(Math.PI / 2);
    w.lo.madera.add(g, M4(x, y + H, z, yaw), col);
  }
  const vu = B + 0.78, // hasta dónde vuela el alero
    al = y + H + hi - vu * Math.tan(pi) + 0.14, // a qué altura queda: algo por encima de los muros, que la cumbrera cede
    q0 = suerte(x, z),
    M = M4(x, al, z, yaw),
    { sale } = tejado(w, M, { A: A + 0.6, B: vu, hi: vu * Math.tan(pi), sem: (q0() * 1e6) | 0, falta: 0.25 + q0() * 0.9 });
  for (const k of [-1, 1]) {
    /* cabos de viga bajo el alero */
    for (let i = 0; i < 6; i++) {
      const [c, d] = P(-A + 0.25 + (i / 5) * (A * 2 - 0.5), k * (B + 0.3));
      w.lo.madera.add(CAJA(0.15, 0.17, 0.95, 0.02), M4(c, y + H - 0.6, d, yaw, k * pi), vig);
    }
    /* carámbanos por corrillos: solo donde la nieve llega al borde */
    for (let i = 0; i < 15; i++) {
      const h = (0.14 + r() * 0.3) * (1 + 0.7 * Math.sin(i * 1.9 + x)),
        u = -A - 0.4 + (i / 14) * (A * 2 + 0.8) + Math.sin(i * 5) * 0.12;
      if (sale(u, k) < vu / Math.cos(pi) - 0.25 || h < 0.12) continue;
      const [c, d] = P(u, k * (vu + 0.1));
      pieza(w, 'liso', new T.ConeGeometry(0.055, h * 1.35, 5), c, al - h * 0.6 + 0.06, d, 0, '#bfe0f5', Math.PI);
    }
    /* tablas que rematan el hastial, y una viga al centro */
    for (const s of [-1, 1]) {
      const [c, d] = P(s * (A + 0.52), (k * vu) / 2);
      w.lo.madera.add(CAJA(0.13, 0.3, vu / Math.cos(pi) + 0.1, 0.02), M4(c, (al + y + H + hi) / 2 - 0.23, d, yaw, k * pi), '#4b2f20');
    }
  }
  for (const s of [-1, 1]) {
    const [c, d] = P(s * (A + 0.3), 0),
      [e, f] = P(s * (A + 0.02), 0);
    pieza(w, 'madera', CAJA(0.7, 0.22, 0.2, 0.03), c, y + H + hi - 0.28, d, yaw, vig);
    pieza(w, 'madera', CAJA(0.1, hi - 0.3, 0.16, 0.02), e, y + H + hi / 2 - 0.1, f, yaw, vig);
    pieza(w, 'madera', CAJA(0.12, 0.2, B * 2 - 0.5, 0.02), e, y + H - 0.08, f, yaw, vig);
    /* ojo de buey en el desván */
    w.lo.luz.add(
      CIL(0.3, 0.3, 0.1, 12),
      M4(e, y + H + 0.68, f, yaw, 0, Math.PI / 2),
      encendida(w, q0() < 0.5 ? new T.Color(3.2, 1.65, 0.55) : new T.Color(0.08, 0.1, 0.17)),
    );
    w.lo.madera.add(new T.TorusGeometry(0.33, 0.065, 6, 14), M4(e, y + H + 0.68, f, yaw + Math.PI / 2), '#7a5638');
  }
  {
    /* chimenea de piedra, con piezas que sobresalen y su gorro de nieve */
    const [p, q] = P(-A * 0.5, -B * 0.45),
      yc = y + H + hi * 0.75;
    pieza(w, 'piedra', CAJA(0.85, 2.6, 0.85, 0.06), p, yc, q, yaw, '#8a7368');
    for (let i = 0; i < 9; i++) {
      const g = yaw + ((i % 4) * Math.PI) / 2,
        [c, d] = L2(p, q, g, (q0() - 0.5) * 0.5, 0.42);
      pieza(w, 'liso', CAJA(0.3 + q0() * 0.16, 0.17, 0.09, 0.025), c, yc - 0.1 + i * 0.135, d, g, q0() < 0.5 ? '#9c8273' : '#74605a');
    }
    pieza(w, 'piedra', CAJA(1.06, 0.18, 1.06, 0.04), p, yc + 1.34, q, yaw, '#6a5a55');
    w.lo.manto.add(ESF(0.62, 14, 8), M4(p, yc + 1.42, q, yaw, 0, 0, 0.98, 0.34, 0.98), '#000');
    pieza(w, 'liso', CIL(0.2, 0.22, 0.34, 10), p, yc + 1.66, q, yaw, '#3a3436');
    w.humos.push([p, y + H + hi * 0.75 + 1.5, q]);
  }
  /* tablones que ya no encajan del todo */
  for (let i = 0; i < 12; i++) {
    const g = i % 2 ? 0 : Math.PI,
      [c, d] = P((q0() - 0.5) * A * 1.7, (i % 2 ? 1 : -1) * (B + 0.01));
    w.lo.madera.add(
      CAJA(0.7 + q0() * 0.9, 0.3, 0.07, 0.015),
      M4(c, y + 0.7 + q0() * 1.9, d, yaw + g, 0, (q0() - 0.5) * 0.05),
      i % 3 ? col : '#8a6242',
    );
  }
  /* leña contra la pared */
  if (q0() < 0.7) {
    const s = q0() < 0.5 ? -1 : 1;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6 - j; i++) {
        const [c, d] = P(s * (A + 0.34), -B + 0.5 + i * 0.25 + j * 0.125 + 0.1);
        w.lo.madera.add(
          CIL(0.125, 0.125, 0.6, 7),
          M4(c, y + 0.2 + j * 0.215, d, yaw, 0, Math.PI / 2 + (q0() - 0.5) * 0.1),
          (i + j) % 3 ? '#8a6242' : '#b98a5c',
        );
      }
    const [c, d] = P(s * (A + 0.32), -B + 1.22);
    w.lo.manto.add(ESF(0.5, 12, 6), M4(c, y + 1.02, d, yaw, 0, 0, 0.72, 0.28, 0.95), '#000');
  }
  /* ventanas: marco, cruz, alféizar con nieve */
  const vent = (a, b, g, on) => {
    const [p, q] = P(a, b),
      G2 = yaw + g;
    const O = (u, v, k) => {
      const [c, d] = L2(p, q, G2, u, k);
      return [c, y + 1.85 + v, d];
    };
    const put = (lo, geo, u, v, k, c) => {
      const [e, f, h] = O(u, v, k);
      pieza(w, lo, geo, e, f, h, G2, c);
    };
    put('luz', CAJA(0.95, 1.15, 0.05, 0.01), 0, 0, 0.02, on && !w.apagado ? new T.Color(3.2, 1.65, 0.55) : new T.Color(0.05, 0.08, 0.14));
    for (const s of [-1, 1]) {
      put('madera', CAJA(0.12, 1.4, 0.12, 0.02), s * 0.53, 0, 0.05, vig);
      put('madera', CAJA(0.42, 1.25, 0.06, 0.01), s * 0.82, 0, 0.05, '#7d1f22');
    }
    put('madera', CAJA(1.2, 0.12, 0.12, 0.02), 0, 0.64, 0.05, vig);
    put('madera', CAJA(1.3, 0.1, 0.24, 0.02), 0, -0.64, 0.1, vig);
    w.lo.manto.add(ESF(0.5, 10, 6), M4(...O(0, -0.56, 0.12), G2, 0, 0, 1.28, 0.24, 0.34), '#000');
    put('madera', CAJA(0.05, 1.15, 0.07, 0.01), 0, 0, 0.05, vig);
    put('madera', CAJA(0.95, 0.05, 0.07, 0.01), 0, 0.05, 0.05, vig);
  };
  for (const a of [-2.35, 2.35]) {
    vent(a, B, 0, r() < 0.75);
    vent(a, -B, Math.PI, r() < 0.5);
  }
  vent(A, 0, Math.PI / 2, r() < 0.7);
  vent(-A, 0, -Math.PI / 2, r() < 0.7);
  {
    const [p, q] = P(0, B + 0.05);
    pieza(w, 'madera', CAJA(1.2, 2.2, 0.12, 0.03), p, y + 1.4, q, yaw, '#7d1f22');
    if (!w.sobria) {
      const [c, d] = P(0, B + 0.15);
      w.lo.tela.add(new T.TorusGeometry(0.27, 0.085, 7, 16), M4(c, y + 1.85, d, yaw), '#23502f');
      pieza(w, 'tela', CAJA(0.2, 0.14, 0.08, 0.02), c, y + 1.58, d, yaw, '#b3121f');
    }
    const [e, f] = P(0, B + 0.75);
    pieza(w, 'piedra', CAJA(1.9, 0.3, 1.2, 0.05), e, y + 0.12, f, yaw, '#6a7080');
    const [g, h] = P(1, B + 0.3);
    pieza(w, 'luz', CAJA(0.15, 0.22, 0.15), g, y + 2.2, h, yaw, new T.Color(7, 3.6, 1));
    w.corona(g, y + 2.2, h, '#ff9a40', 1.8, 0.35);
  }
  for (let i = 0; i < 17 && !w.sobria; i++) {
    const [a, b] = P(-A - 0.3 + (i / 16) * (A * 2 + 0.6), B + 0.86);
    pieza(
      w,
      'luz',
      ESF(0.075, 6, 5),
      a,
      y + H + hi - (B + 0.75) * Math.tan(pi) - 0.1 - Math.abs(Math.sin(i * 0.9)) * 0.13,
      b,
      0,
      encendida(w, LUCES[i % 4]),
    );
  }
  w.caja(x, z, A + 0.05, B + 0.05, yaw, y - 2, y + 5.4);
}
function puesto(w, x, z, t, r) {
  const y = w.h(x, z),
    c = pick2(r, ['#8a1720', '#1f4a34', '#7a5a1c']);
  pieza(w, 'madera', CAJA(3, 1, 1.3, 0.03), x, y + 0.5, z, t, '#5a3a22');
  pieza(w, 'madera', CAJA(3.2, 0.08, 1.5, 0.02), x, y + 1.04, z, t, '#6b4a2c');
  for (const s of [-1, 1])
    for (const k of [-0.6, 0.6]) {
      const [e, f] = L2(x, z, t, s * 1.45, k);
      pieza(w, 'madera', CIL(0.05, 0.06, 2.5, 6), e, y + 1.25, f, 0, '#4a3222');
    }
  for (let i = 0; i < 6; i++) {
    const [e, f] = L2(x, z, t, -1.4 + i * 0.56, 0);
    w.lo.tela.add(CAJA(0.56, 0.07, 2, 0.02), M4(e, y + 2.52, f, t, 0.2), i % 2 ? '#d8cfc0' : c);
  }
  /* la nieve se ha ido ya de la parte de abajo del toldo; delante cuelgan las ondas */
  w.lo.manto.add(manta(3.5, 1.5, 0.3, x * 3 + z), M4(...L2(x, z, t, 0, -0.26).toSpliced(1, 0, y + 2.61), t, 0.2), '#000');
  for (let i = 0; i < 6; i++) {
    const [e, f] = L2(x, z, t, -1.4 + i * 0.56, 1);
    w.lo.tela.add(CIL(0.28, 0.28, 0.05, 12), M4(e, y + 2.32, f, t, Math.PI / 2, 0, 1, 1, 0.75), i % 2 ? '#d8cfc0' : c);
  }
  for (let i = 0; i < 5; i++) {
    const [e, f] = L2(x, z, t, -1.1 + i * 0.55, 0.2);
    pieza(
      w,
      'liso',
      i % 2 ? ESF(0.13, 8, 6) : CAJA(0.26, 0.26, 0.26, 0.03),
      e,
      y + 1.2,
      f,
      i,
      ['#b3121f', '#d8b25a', '#2e5c40', '#c8d3e8', '#8a3a1c'][i],
    );
  }
  for (let i = 0; i < 7 && !w.sobria; i++) {
    const [e, f] = L2(x, z, t, -1.5 + i * 0.5, 1.02);
    pieza(w, 'luz', ESF(0.07, 6, 5), e, y + 2.24, f, 0, LUCES[(i + 1) % 4]);
  }
  w.caja(x, z, 1.55, 0.7, t, y - 2, y + 1.08);
}
/** Fuente helada con carámbanos y agua detenida. */
function fuente(w, x, z) {
  const y = w.h(x, z);
  pieza(w, 'piedra', CIL(2.3, 2.5, 0.75, 20), x, y + 0.3, z, 0, '#5b6474');
  pieza(w, 'liso', CIL(2.05, 2.05, 0.06, 20), x, y + 0.69, z, 0, '#9fd2ee');
  pieza(w, 'piedra', CIL(0.3, 0.45, 1.7, 10), x, y + 1.3, z, 0, '#5b6474');
  pieza(w, 'piedra', CIL(1.05, 0.5, 0.35, 16), x, y + 2.1, z, 0, '#5b6474');
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU,
      h = 0.6 + ((i * 7) % 5) * 0.16;
    pieza(
      w,
      'liso',
      new T.ConeGeometry(0.09, h, 5),
      x + Math.cos(a) * 1.02,
      y + 2.15 - h / 2,
      z + Math.sin(a) * 1.02,
      0,
      '#bfe6fa',
      Math.PI,
    );
  }
  pieza(w, 'liso', new T.ConeGeometry(0.4, 1.1, 7), x, y + 2.75, z, 0, '#bfe6fa');
  w.lo.manto.add(manta(1.9, 1.9, 0.2, 3), M4(x, y + 2.24, z), '#000');
  w.cil(x, z, 2.45, y - 1, y + 0.75);
  w.cil(x, z, 0.5, y - 1, y + 3);
}
/** El gran árbol de la plaza, con espiral de luces y estrella. */
function arbolon(w, x, z) {
  const y = w.h(x, z),
    alto = 12.5;
  const V = ['#14402a', '#1c5232', '#2a6b3c'],
    tr = [],
    cl = [],
    r = w.r;
  for (let i = 0; i < 16; i++) {
    const f = i / 15,
      R0 = lerp(4, 0.45, Math.pow(f, 0.85)),
      Y = y + 1.1 + f * (alto - 1.6),
      n = Math.round(lerp(46, 16, f)),
      al = 1.5;
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * TAU + i,
        a1 = ((k + 1) / n) * TAU + i,
        am = (a0 + a1) / 2,
        q = R0 * (0.93 + r() * 0.16),
        a = [x + Math.cos(a0) * R0 * 0.34, Y + al, z + Math.sin(a0) * R0 * 0.34],
        b = [x + Math.cos(a1) * R0 * 0.34, Y + al, z + Math.sin(a1) * R0 * 0.34],
        c = [x + Math.cos(a1) * R0 * 0.86, Y + 0.28, z + Math.sin(a1) * R0 * 0.86],
        d = [x + Math.cos(a0) * R0 * 0.86, Y + 0.28, z + Math.sin(a0) * R0 * 0.86],
        e = [x + Math.cos(am) * q, Y - 0.3 - r() * 0.2, z + Math.sin(am) * q];
      const q0 = r(),
        h = q0 < 0.2 ? V[i % 3] : pick2(r, V),
        h2 = r() < 0.5 ? h : pick2(r, V);
      for (const [t, u] of [
        [[b, a, d], V[0]],
        [[b, d, c], h2],
        [[c, d, e], h],
      ]) {
        const [p0, p1, p2] = t,
          ny = (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]);
        for (const p of ny < 0 ? [p0, p2, p1] : t) tr.push(...p);
        const o = new T.Color(u);
        for (let m = 0; m < 3; m++) cl.push(o.r, o.g, o.b);
      }
    }
  }
  /* la nieve que han cargado las ramas, piso a piso: cuelga en picos, como la de los pinos */
  const q0 = suerte(x, z),
    gira = q0() * TAU,
    sn = new T.Color(0.8, 0.87, 0.98),
    canto = new T.Color('#7f9fe0'),
    hoja = tr.length;
  for (let i = 1; i < 16; i += 2) {
    const f = i / 15,
      R0 = lerp(4, 0.45, Math.pow(f, 0.85)),
      Y = y + 1.1 + f * (alto - 1.6) + 0.07,
      n = Math.round(lerp(46, 16, f)),
      va = (k) => Math.sin((k / n) * TAU * 2 + gira + i * 1.9) + 0.6 * Math.sin((k / n) * TAU * 5 + i * 2.7 + gira) - 0.25,
      /* pegada a la rama: nace debajo del piso de arriba, se dobla en el alero y cuelga. `b`: el canto, por debajo y más adentro */
      P = (k, t, b = 0) => {
        const a = (k / n) * TAU + i,
          q = R0 * (t < 0.5 ? 0.62 + 0.52 * t : 0.88 + 0.4 * (t - 0.5)) + 0.1 - b * 0.07;
        return [x + Math.cos(a) * q, Y + 0.92 - (t < 0.5 ? 1.16 * t : 0.58 + 1.5 * (t - 0.5)) - b * 0.13, z + Math.sin(a) * q];
      };
    for (let k = 0; k < n; k++) {
      const u = va(k + 0.5);
      if (u < 0) continue;
      const l = Math.min(0.96, 0.44 + u * 0.38),
        a = clamp(va(k) * 3, 0, 1) * l * 0.74,
        b = clamp(va(k + 1) * 3, 0, 1) * l * 0.74;
      const c = l + q0() * 0.1;
      for (const [o, t] of [
        [sn, [P(k, 0), P(k + 1, 0), P(k, a)]],
        [sn, [P(k, a), P(k + 1, 0), P(k + 1, b)]],
        [sn, [P(k, a), P(k + 1, b), P(k + 0.5, c)]],
        [canto, [P(k, a), P(k + 0.5, c), P(k, a, 1)]],
        [canto, [P(k, a, 1), P(k + 0.5, c), P(k + 0.5, c, 1)]],
        [canto, [P(k + 0.5, c), P(k + 1, b), P(k + 1, b, 1)]],
        [canto, [P(k + 0.5, c), P(k + 1, b, 1), P(k + 0.5, c, 1)]],
      ]) {
        for (const p of t) tr.push(...p);
        for (let m = 0; m < 3; m++) cl.push(o.r, o.g, o.b);
      }
    }
  }
  {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(tr, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
    g.computeVertexNormals();
    /* la nieve mira arriba y hacia fuera, toda a una: con la normal de cada pico salía a cuadros */
    for (let i = hoja, N = g.attributes.normal.array; i < tr.length; i += 3) {
      const a = tr[i] - x,
        c = tr[i + 2] - z,
        l = hyp(a, c) * 1.3;
      ((N[i] = a / l), (N[i + 1] = 0.64), (N[i + 2] = c / l));
    }
    w.lo.tela.add(g, M4());
  }
  pieza(w, 'madera', CIL(0.42, 0.55, 2.4, 10), x, y + 0.9, z, 0, '#3a2618');
  for (let i = 0; i < 150; i++) {
    const f = i / 150,
      a = f * TAU * 7,
      R0 = lerp(3.95, 0.35, Math.pow(f, 0.9)),
      Y = y + 1.55 + f * (alto - 1.7);
    pieza(w, 'luz', ESF(0.1, 6, 5), x + Math.cos(a) * R0, Y, z + Math.sin(a) * R0, 0, LUCES[i % 4]);
    if (i % 4 === 1)
      pieza(
        w,
        'liso',
        ESF(0.2, 9, 7),
        x + Math.cos(a + 0.2) * R0 * 0.98,
        Y - 0.35,
        z + Math.sin(a + 0.2) * R0 * 0.98,
        0,
        ['#b3121f', '#d8a63a', '#cfd8e6'][(i >> 2) % 3],
      );
  }
  {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + Math.PI / 2,
        q = i % 2 ? 0.32 : 0.8;
      i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
    w.lo.luz.add(g, M4(x, y + alto + 1.2, z, Math.PI / 4), new T.Color(8, 5.4, 1.5));
  }
  w.corona(x, y + alto + 1.2, z, '#ffd070', 6, 0.55);
  w.luzP(x + 4.8, y + 5.5, z + 4.8, '#ffb560', 34, 20);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      d = 1.5 + (i % 3) * 0.75,
      s = 0.35 + (i % 4) * 0.13,
      X = x + Math.cos(a) * d,
      Z = z + Math.sin(a) * d;
    pieza(w, 'liso', CAJA(s, s * 0.8, s, 0.03), X, y + s * 0.4, Z, a, ['#8f1220', '#1f4a34', '#c9a04a', '#33507a'][i % 4]);
    pieza(w, 'liso', CAJA(s * 1.04, s * 0.82, s * 0.18, 0.01), X, y + s * 0.4, Z, a, '#e8dcc0');
  }
  w.cil(x, z, 2.3, y - 1, y + 9);
  w.cil(x, z, 3.1, y + 1.3, y + 5, { fant: 1 });
}
/** Torre del reloj. Devuelve las dos agujas para que la partida las mueva con el tiempo del mundo. */
function reloje(w, x, z) {
  const y = w.h(x, z),
    H = 10.5;
  pieza(w, 'piedra', CAJA(4.6, H, 4.6, 0.12), x, y + H / 2 - 0.3, z, 0, '#4b5262');
  for (const s of [-1, 1])
    for (const k of [-1, 1])
      for (let i = 0; i < 9; i++)
        pieza(
          w,
          'piedra',
          CAJA(i % 2 ? 0.8 : 0.5, 0.95, i % 2 ? 0.5 : 0.8, 0.05),
          x + s * 2.2,
          y + 0.4 + i * 1.12,
          z + k * 2.2,
          0,
          '#5f6879',
        );
  pieza(w, 'piedra', CAJA(5.3, 0.5, 5.3, 0.1), x, y + H, z, 0, '#3b4150');
  w.lo.manto.add(manta(5.5, 5.5, 0.34, 5), M4(x, y + H + 0.22, z), '#000');
  {
    const g = new T.ConeGeometry(3.7, 4.6, 4, 1);
    g.rotateY(Math.PI / 4);
    w.lo.piedra.add(g, M4(x, y + H + 2.7, z), '#2c313e');
    const g2 = new T.ConeGeometry(2.4, 3, 4, 1);
    g2.rotateY(Math.PI / 4);
    w.lo.manto.add(g2, M4(x, y + H + 3.75, z), '#000');
  }
  const ag = [];
  for (const [g, X, Z] of [
    [0, 0, 2.36],
    [Math.PI / 2, 2.36, 0],
  ]) {
    const c = CIL(1.55, 1.55, 0.08, 36).clone();
    c.rotateX(Math.PI / 2);
    w.lo.luz.add(c, M4(x + X, y + 7.7, z + Z, g), new T.Color(1.5, 1.25, 0.8));
    w.lo.metal.add(new T.TorusGeometry(1.6, 0.1, 6, 36), M4(x + X, y + 7.7, z + Z, g), '#c9a04a');
    const G2 = new T.Group();
    G2.position.set(x + X * 1.06, y + 7.7, z + Z * 1.06);
    G2.rotation.y = g;
    for (let i = 0; i < 12; i++) {
      const m = new T.Mesh(CAJA(0.09, i % 3 ? 0.2 : 0.38, 0.04, 0.005), brilla('#14161c'));
      m.position.set(Math.sin((i / 12) * TAU) * 1.25, Math.cos((i / 12) * TAU) * 1.25, 0.06);
      m.rotation.z = (-i / 12) * TAU;
      G2.add(m);
    }
    [1.12, 0.75].forEach((l, i) => {
      const a = new T.Group(),
        m = new T.Mesh(CAJA(i ? 0.14 : 0.09, l, 0.05, 0.005), brilla('#0c0d11'));
      m.position.y = l / 2 - 0.1;
      a.add(m);
      a.position.z = 0.09 + i * 0.03;
      G2.add(a);
      ag.push(a);
    });
    w.esc.add(G2);
  }
  w.luzP(x + 5.5, y + 6, z + 5.5, '#ffdca0', 26, 20);
  {
    const [p, q] = [x, z + 2.32];
    pieza(w, 'madera', CAJA(1.4, 2.4, 0.14, 0.03), p, y + 1.1, q, 0, '#3a2418');
  }
  w.caja(x, z, 2.4, 2.4, 0, y - 1, y + 14);
  return ag;
}
/** Muñeco de nieve: pura decoración, pero para una bala. */
function muneco(w, x, z, t) {
  const y = w.h(x, z);
  for (const [r, h] of [
    [0.55, 0.42],
    [0.4, 1.12],
    [0.28, 1.62],
  ])
    pieza(w, 'piedra', ESF(r, 14, 10), x, y + h, z, t, '#e4ecfa');
  const [a, b] = L2(x, z, t, 0, 0.36);
  pieza(w, 'liso', new T.ConeGeometry(0.05, 0.34, 7), a, y + 1.62, b, t, '#d8691c', Math.PI / 2);
  for (const s of [-1, 1]) {
    const [c, d] = L2(x, z, t, s * 0.1, 0.26);
    pieza(w, 'liso', ESF(0.03, 6, 5), c, y + 1.7, d, 0, '#101014');
    const [e, f] = L2(x, z, t, s * 0.62, 0);
    w.lo.madera.add(CIL(0.02, 0.03, 0.8, 5), M4(e, y + 1.3, f, t, 0, -s * 1), '#3a2618');
  }
  pieza(w, 'tela', new T.TorusGeometry(0.28, 0.07, 7, 14), x, y + 1.38, z, t, '#b3121f', Math.PI / 2);
  pieza(w, 'tela', CIL(0.2, 0.22, 0.34, 12), x, y + 2, z, t, '#1a1a20');
  pieza(w, 'tela', CIL(0.34, 0.34, 0.04, 14), x, y + 1.84, z, t, '#1a1a20');
  w.cil(x, z, 0.5, y - 1, y + 1.9);
}
const _gre = {};
/** Reno. `luz` le pone la nariz roja. La forma se comparte: en una estampida cruzan once. */
function reno(esc = 1, luz) {
  const m = new T.Mesh((_gre[luz ? 1 : 0] ??= formaReno(luz)), MAT.objeto);
  m.userData.comun = true;
  m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(esc);
  return m;
}
function formaReno(luz) {
  const L = new Lote(),
    k = '#4a3224',
    o = '#6a4a34';
  L.add(CAPS(0.27, 0.8, 9), M4(0, 1.15, 0, 0, Math.PI / 2), k);
  L.add(ESF(0.29, 10, 8), M4(0, 1.2, 0.42), k);
  L.add(CAPS(0.13, 0.55, 7), M4(0, 1.55, 0.66, 0, 0.55), o);
  L.add(CAPS(0.105, 0.26, 7), M4(0, 1.86, 0.93, 0, 1.35), k);
  L.add(ESF(0.05, 7, 5), M4(0, 1.82, 1.15), luz ? '#ff2a1a' : '#17110e');
  for (const s of [-1, 1]) {
    for (const q of [-0.38, 0.4]) {
      L.add(CIL(0.055, 0.04, 0.62, 6), M4(s * 0.15, 0.82, q, 0, q > 0 ? 0.08 : -0.1), k);
      L.add(CIL(0.036, 0.032, 0.56, 6), M4(s * 0.15, 0.3, q), o);
      L.add(CIL(0.05, 0.055, 0.09, 6), M4(s * 0.15, 0.04, q), '#17110e');
    }
    L.add(new T.ConeGeometry(0.045, 0.17, 5), M4(s * 0.15, 1.98, 0.84, 0, 0, -s * 1.2), o);
    const C = '#a98a66';
    L.add(CIL(0.017, 0.026, 0.42, 5), M4(s * 0.13, 2.16, 0.8, 0, -0.35, -s * 0.45), C);
    L.add(CIL(0.014, 0.018, 0.4, 5), M4(s * 0.27, 2.47, 0.77, 0, 0.2, -s * 0.1), C);
    L.add(CIL(0.01, 0.014, 0.24, 4), M4(s * 0.17, 2.3, 0.9, 0, 0.9, -s * 0.3), C);
    L.add(CIL(0.01, 0.014, 0.22, 4), M4(s * 0.33, 2.42, 0.86, 0, 0.8, -s * 0.6), C);
  }
  L.add(new T.ConeGeometry(0.07, 0.2, 6), M4(0, 1.33, -0.66, 0, -1.9), '#d9d2c4');
  L.add(new T.TorusGeometry(0.16, 0.03, 6, 12), M4(0, 1.42, 0.6, 0, 1.1), '#8f0f1a');
  L.add(ESF(0.05, 7, 5), M4(0, 1.27, 0.73), '#d8b25a');
  return L.geo();
}

/* ───── objetos vivos: {p, r, viva, golpe(), act(dt)} ───── */
/** Jaula con reno. Al abrirla, el reno corre a la salida. */
function jaula(J, x, z, i) {
  const w = J.w,
    y = w.h(x, z),
    L = new Lote(),
    g = new T.Group();
  for (let q = 0; q < 9; q++)
    for (const s of [-1, 1]) {
      L.add(CIL(0.035, 0.035, 2.1, 5), M4(-1.3 + q * 0.325, 1.1, s * 1.3), '#6a6e76');
      L.add(CIL(0.035, 0.035, 2.1, 5), M4(s * 1.3, 1.1, -1.3 + q * 0.325), '#6a6e76');
    }
  for (const q of [0.1, 2.15])
    for (const s of [-1, 1]) {
      L.add(CAJA(2.7, 0.1, 0.1, 0.01), M4(0, q, s * 1.3), '#3a3d44');
      L.add(CAJA(0.1, 0.1, 2.7, 0.01), M4(s * 1.3, q, 0), '#3a3d44');
    }
  const m = new T.Mesh(L.geo(), MAT.metal);
  m.castShadow = true;
  g.add(m);
  const lu = new T.Mesh(ESF(0.13, 8, 6), brilla(new T.Color(0.8, 6, 2.4)));
  lu.position.y = 2.35;
  g.add(lu);
  const re = reno(0.95, i === 0);
  re.rotation.y = J.r() * TAU;
  re.position.set(x, y, z);
  g.position.set(x, y, z);
  w.esc.add(re, g);
  const col = w.caja(x, z, 1.35, 1.35, 0, y - 1, y + 2.2),
    ha = w.halo(x, y + 2.35, z, '#38ff9a', 3, 0.4);
  const d = { p: v3(x, y + 0.9, z), r: 1.7, viva: true, col };
  d.golpe = (dir) => {
    if (!d.viva) return;
    d.viva = false;
    w.saca(col);
    g.visible = false;
    if (ha) ha.visible = false;
    S.cristal();
    S.golpe();
    for (let q = 0; q < 3; q++) ton(700 + q * 160, 0.3, 0.05, 'triangle', 0, q * 0.1, 0.6);
    J.chispa(d.p, 34, [2, 7, 4]);
    for (let q = 0; q < 16; q++)
      J.tr.pon(
        v3(x + rnd(-1.3, 1.3), y + rnd(0.3, 2), z + rnd(-1.3, 1.3)),
        v3(rnd(-3, 3) + (dir ? dir.x * 7 : 0), rnd(2, 7), rnd(-3, 3) + (dir ? dir.z * 7 : 0)),
        [0.06, rnd(0.5, 1.3), 0.06],
        '#6a6e76',
      );
    J.sacude(0.3);
    J.oyen(d.p, 14);
    J.cumple(0);
  };
  d.act = (t) => {
    if (!d.viva) {
      if (!re.visible) return;
      const q = J.sal.p,
        a = Math.atan2(q.x - re.position.x, q.z - re.position.z),
        dir = w.libre(re.position.x + Math.sin(re.rotation.y) * 2, re.position.z + Math.cos(re.rotation.y) * 2, 0.6) ? a : a + 1.3;
      d.v = Math.min(13, (d.v || 0) + t * 14);
      re.rotation.y += ang(re.rotation.y, dir) * Math.min(1, t * 6);
      re.position.x += Math.sin(re.rotation.y) * d.v * t;
      re.position.z += Math.cos(re.rotation.y) * d.v * t;
      d.f = (d.f || 0) + t * d.v * 1.1;
      re.position.y = w.h(re.position.x, re.position.z) + Math.abs(Math.sin(d.f)) * 0.5;
      re.rotation.x = Math.cos(d.f) * 0.13;
      if ((d.pas = (d.pas || 0) + d.v * t) > 1) {
        d.pas = 0;
        w.ras.pon(re.position.x, re.position.z, 0.4, 0.5, 0, 0.9);
        J.polvo(re.position, 2);
      }
      if (Math.abs(re.position.z) > 47 || Math.abs(re.position.x) > 47) re.visible = false;
    } else {
      re.rotation.x = Math.sin(TI.value * 1.3 + i) * 0.02;
      lu.scale.setScalar(0.8 + 0.3 * Math.sin(TI.value * 4 + i));
    }
  };
  J.vivos.push(d);
  return d;
}
/** Antena de escucha: se tumba al romperla. */
function antena(J, x, z, i) {
  const w = J.w,
    y = w.h(x, z),
    g = new T.Group(),
    L = new Lote(),
    al = 5.2;
  L.add(CIL(0.05, 0.09, al, 6), M4(0, al / 2, 0), '#777c86');
  for (let k = 0; k < 6; k++)
    for (const s of [0, 1])
      L.add(CIL(0.025, 0.025, 1.1 - k * 0.1, 4), M4(0, al * 0.55 + k * 0.36, 0, k * 0.4 + s * 1.57, 0, Math.PI / 2), '#8b909a');
  L.add(CAJA(1, 1.1, 0.7, 0.05), M4(0, 0.55, 0), '#4a4f45');
  L.add(CAJA(0.7, 0.5, 0.06, 0.01), M4(0, 0.72, 0.36), '#16181a');
  const m = new T.Mesh(L.geo(), MAT.metal);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  const lz = new T.Mesh(ESF(0.12, 8, 6), brilla(new T.Color(12, 0.6, 0.4)));
  lz.position.y = al + 0.05;
  const pa = new T.Mesh(new T.PlaneGeometry(0.6, 0.38), brilla(new T.Color(0.7, 3.4, 1.2)));
  pa.position.set(0, 0.73, 0.4);
  g.add(lz, pa);
  g.position.set(x, y, z);
  g.rotation.y = J.r() * TAU;
  w.esc.add(g);
  const ha = w.halo(x, y + al, z, '#ff3a26', 3.6, 0.6),
    col = w.cil(x, z, 0.55, y - 0.2, y + 1.2);
  const d = { p: v3(x, y + 0.8, z), r: 1.1, viva: true, col };
  d.golpe = () => {
    if (!d.viva) return;
    d.viva = false;
    w.saca(col);
    pa.visible = lz.visible = false;
    if (ha) ha.visible = false;
    S.cristal();
    S.boom(0.5);
    J.destello(d.p, '#7fd0ff', 90, 0.3);
    J.chispa(d.p, 46, [3, 6, 11]);
    J.sacude(0.4);
    d.cae = 0;
    J.oyen(d.p, 16);
    J.cumple(0);
  };
  d.act = (t) => {
    if (d.viva) lz.scale.setScalar(0.7 + 0.5 * Math.max(0, Math.sin(TI.value * 3 + x)));
    else if (d.cae < 1.5) {
      d.v = (d.v || 0.3) + t * 3.4;
      d.cae = Math.min(1.5, d.cae + d.v * t);
      g.rotation.z = d.cae;
      const q = _a.set(x - Math.cos(g.rotation.y) * 3, 0, z + Math.sin(g.rotation.y) * 3);
      q.y = w.h(q.x, q.z);
      if (d.cae >= 1.5) {
        S.golpe();
        J.sacude(0.25);
        J.polvo(q, 26);
        w.ras.pon(q.x, q.z, 1, 5, g.rotation.y + Math.PI / 2, 0.8);
        for (const e of J.malos) if (!e.ko && hyp(e.b.p.x - q.x, e.b.p.z - q.z) < 1.8) e.cae(v3(0, 0, 1), 4, 2, 'objeto', 2);
      } else if (Math.random() < 0.4) J.chispa(d.p, 1, [3, 6, 11]);
    }
  };
  J.vivos.push(d);
  return d;
}
/** Caja de petardos: explota si la disparas y resbala si la pateas. */
let _gp;
const _gc = new Map();
/** Tabla, marco, lo que lleva encima y aspa de un cajón. Cada mapa puede traer los suyos (`amb.cajon`): la silueta es siempre la misma. */
const CAJON = ['#6b4a2c', '#4a321e', NIEVE, '#553a22'];
function petardos(J, x, z) {
  const w = J.w,
    y = w.piso(x, z);
  if (!_gp) {
    const L = new Lote();
    L.add(CAJA(0.8, 0.6, 0.6, 0.03), M4(0, 0.3, 0), '#8a171b');
    for (const k of [-0.26, 0.26]) L.add(CAJA(0.09, 0.64, 0.64, 0.01), M4(k, 0.3, 0), '#c9a04a');
    for (let i = 0; i < 6; i++)
      L.add(
        CIL(0.06, 0.06, 0.34, 7),
        M4(-0.25 + (i % 3) * 0.25, 0.68, -0.12 + (i > 2 ? 0.24 : 0), 0, 0.1 * (i - 2), 0.06 * i),
        ['#b3121f', '#d8b25a', '#2e5c40'][i % 3],
      );
    _gp = L.geo();
  }
  const m = new T.Mesh(_gp, MAT.liso);
  m.userData.comun = true;
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, y, z);
  m.rotation.y = J.r() * TAU;
  w.esc.add(m);
  const b = {
    tipo: 'petardo',
    p: v3(x, y, z),
    v: v3(),
    m,
    r: 0.45,
    h: 0.8,
    col: w.cil(x, z, 0.42, y - 1, y + 0.75),
    gir: 0,
    mov: false,
    t: 0,
  };
  J.sueltos.push(b);
  return b;
}
/**
 * Un cajón de un metro: tablas sueltas con rendijas sobre un hueco oscuro, cantoneras que sobresalen y una manta encima. `i` cambia el aspa,
 * qué tabla falta y cómo cae la manta; la silueta es siempre la misma, que es donde choca.
 */
function formaCajon([tabla, marco, encima, aspa], i) {
  const r = rng(31 + i * 17),
    L = new Lote().add(CAJA(0.86, 0.9, 0.86, 0.01), M4(0, 0.49, 0), '#1d1420'),
    tono = new T.Color(),
    col = (c) =>
      tono
        .set(c)
        .multiplyScalar(0.84 + r() * 0.34)
        .clone();
  for (let c = 0; c < 4; c++) {
    const g = (c * Math.PI) / 2,
      en = (u, h, d, o) => M4(Math.cos(g) * u + Math.sin(g) * d, h, -Math.sin(g) * u + Math.cos(g) * d, g, 0, o);
    for (let j = 0; j < 4; j++) {
      if (i === 1 && c === 1 && j === 2) continue;
      L.add(CAJA(0.9 + r() * 0.05, 0.195, 0.05, 0.012), en((r() - 0.5) * 0.02, 0.17 + j * 0.218, 0.445, (r() - 0.5) * 0.03), col(tabla));
    }
    for (const q of [-1, 1]) L.add(CAJA(0.13, 0.98 + r() * 0.05, 0.05, 0.012), en(q * 0.42, 0.5, 0.49, (r() - 0.5) * 0.025), col(marco));
    if (i !== 2) L.add(CAJA(1.02, 0.1, 0.04, 0.012), en(0, 0.5, 0.485, (c % 2 ? -1 : 1) * 0.74), col(aspa));
    else L.add(CAJA(0.8, 0.13, 0.04, 0.012), en(0, 0.5, 0.487, (r() - 0.5) * 0.06), col(aspa));
    for (const q of [-1, 1]) for (const h of [0.12, 0.88]) L.add(CAJA(0.035, 0.035, 0.02, 0.01), en(q * 0.42, h, 0.518, 0), '#2a2430');
  }
  for (let j = 0; j < 5; j++)
    L.add(CAJA(0.17, 0.05, 1 + r() * 0.04, 0.012), M4(-0.4 + j * 0.2, 0.975, (r() - 0.5) * 0.03, (r() - 0.5) * 0.03), col(tabla));
  return L.add(manta(1.06 - i * 0.05, 1.04, 0.13, 11 + i * 5), M4(0, 0.985, 0, i * 1.57), encima).geo();
}
/** Barril del mismo tamaño que el cajón: duelas con su tono y tres aros. */
function formaBarril([tabla, , encima]) {
  const r = rng(97),
    L = new Lote().add(CIL(0.4, 0.4, 0.9, 12), M4(0, 0.48, 0), '#1d1420'),
    tono = new T.Color(),
    R = (y) => 0.5 - 0.3 * (y - 0.5) ** 2 * 1.5,
    N = 13;
  for (let i = 0; i < N; i++) {
    const y1 = 0.97 + r() * 0.05;
    L.add(
      lamina(2, 5, (u, v) => {
        const a = ((i + 0.04 + u * 0.92) / N) * TAU,
          y = y1 * (1 - v);
        return [Math.sin(a) * R(y), y, Math.cos(a) * R(y)];
      }),
      M4(),
      tono
        .set(tabla)
        .multiplyScalar(0.84 + r() * 0.34)
        .clone(),
    );
  }
  for (const y of [0.14, 0.5, 0.86]) L.add(CIL(R(y) + 0.012, R(y) + 0.012, 0.075, 16), M4(0, y, 0), '#3a3646');
  return L.add(ESF(0.45, 12, 6), M4(0, 0.95, 0, 0, 0, 0, 1, 0.3, 1), encima).geo();
}
/** Cajón abierto con nueve botellas de leche. */
function formaLeche(t) {
  const L = new Lote();
  for (let c = 0; c < 4; c++) {
    const g = (c * Math.PI) / 2,
      en = (u, h, d) => M4(Math.cos(g) * u + Math.sin(g) * d, h, -Math.sin(g) * u + Math.cos(g) * d, g);
    for (let j = 0; j < 3; j++) L.add(CAJA(0.96, 0.2, 0.05, 0.012), en(0, 0.14 + j * 0.27, 0.465), t[j === 1 ? 3 : 0]);
    L.add(CAJA(0.12, 0.8, 0.12, 0.012), en(0.43, 0.4, 0.43), t[1]);
  }
  L.add(CAJA(0.88, 0.1, 0.88, 0.01), M4(0, 0.1, 0), '#1d1420');
  for (let i = 0; i < 9; i++) {
    const x = ((i % 3) - 1) * 0.28,
      z = (((i / 3) | 0) - 1) * 0.28;
    L.add(CIL(0.13, 0.13, 0.66, 9), M4(x, 0.46, z), '#f3f1ea');
    L.add(CIL(0.06, 0.13, 0.13, 9), M4(x, 0.855, z), '#f3f1ea');
    L.add(CIL(0.085, 0.085, 0.07, 9), M4(x, 0.95, z), i % 4 ? '#c8352c' : '#2f6fb0');
  }
  return L.geo();
}
/** Cajón de madera: se rompe en tablones; a veces lleva un bastón dentro. */
function cajon(J, x, z, yaw, y0 = 0, s = 1.05) {
  const w = J.w,
    y = w.piso(x, z) + y0,
    t = w.amb?.cajon || CAJON;
  /* cuál toca lo dice el sitio, sin gastar azar del nivel: tres cajones, un barril y la leche */
  const k = [0, 1, 2, 0, 1, 2, 0, 3, 3, 4][(suerte(x, z, 7)() * 10) | 0];
  if (!_gc.has(t)) _gc.set(t, [...[0, 1, 2].map((i) => formaCajon(t, i)), formaBarril(t), formaLeche(t)]);
  const m = new T.Mesh(_gc.get(t)[k], MAT.madera);
  m.userData.comun = true;
  m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(s);
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  w.esc.add(m);
  const b = {
    tipo: 'cajon',
    p: v3(x, y, z),
    v: v3(),
    m,
    r: s * 0.6,
    h: s,
    s,
    tinta: [t[0], t[1], t[3]],
    col: w.caja(x, z, s / 2, s / 2, yaw, y - 0.1, y + s),
    sobre: null,
  };
  J.sueltos.push(b);
  return b;
}
/** Montón de tres cajones y uno encima. */
function cajones(J, x, z, r) {
  const t = r() * 3;
  const l = [
    [-0.58, -0.4],
    [0.6, -0.3],
    [0, 0.74],
  ].map(([a, b]) => cajon(J, ...L2(x, z, t, a, b), t + r() * 0.3));
  if (r() < 0.6) l[0].sobre = l[1].sobre = cajon(J, ...L2(x, z, t, 0, -0.35), t + r() * 0.4, 1.06);
}
/** Salida: columna de luz. */
function salida(J, x, z, r = 2.8) {
  const y = J.w.h(x, z),
    m = new T.Mesh(
      new T.CylinderGeometry(r, r, 7, 32, 1, true),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
        uniforms: { ti: TI },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          SIN_N +
          'varying vec2 u;uniform float ti;void main(){float a=pow(clamp(1.-u.y,0.,1.),2.6)*(.6+.4*sin(u.x*50.+ti*3.));gl_FragColor=vec4(vec3(.2,1.7,.8),a*.75);gN=vec4(0.);}',
      }),
    );
  m.position.set(x, y + 3.4, z);
  m.visible = false;
  J.w.esc.add(m);
  return {
    p: v3(x, y, z),
    r,
    on: false,
    abre() {
      m.visible = true;
      this.on = true;
    },
    cierra() {
      m.visible = false;
      this.on = false;
    },
    toca(q) {
      return this.on && hyp(q.x - x, q.z - z) < r;
    },
  };
}
/** Carta a Papá Noel: coleccionable. Da una mejora extra para elegir. */
function carta(J, x, z) {
  const L = new Lote();
  L.add(CAJA(0.62, 0.42, 0.04, 0.01), M4(), '#efe6d2');
  for (const s of [-1, 1]) L.add(CAJA(0.36, 0.025, 0.05, 0.005), M4(s * 0.15, 0.08, 0.01, 0, 0, -s * 0.6), '#b8a98a');
  L.add(ESF(0.07, 8, 6), M4(0, -0.02, 0.03), '#b3121f');
  const m = new T.Mesh(L.geo(), MAT.objeto),
    y = J.w.piso(x, z);
  m.castShadow = true;
  m.position.set(x, y + 0.9, z);
  J.w.esc.add(m);
  const ha = J.w.halo(x, y + 0.9, z, '#ffd98a', 2.2, 0.35);
  J.carta = {
    p: v3(x, y + 0.9, z),
    act() {
      m.rotation.y = TI.value * 1.8;
      m.position.set(this.p.x, this.p.y + 0.05 + Math.sin(TI.value * 2.4) * 0.12, this.p.z);
      if (ha) ha.position.copy(m.position);
    },
    quita() {
      m.visible = false;
      if (ha) ha.visible = false;
    },
  };
}

/**
 * Trasto que se rompe de un golpe: `L` es su geometría (origen en el suelo). Cuenta para el primer objetivo.
 * `o`: { y altura del suelo, r, alto, luz: [x, y, z, color] de una bombilla, col: false si no estorba, roto() }
 */
function trasto(J, x, z, L, o = {}) {
  const w = J.w,
    y = o.y ?? w.piso(x, z),
    g = new T.Group(),
    m = new T.Mesh(L.geo(), MAT.metal),
    r = o.r || 1.1;
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.position.set(x, y, z);
  g.rotation.y = o.yaw || 0;
  let ha;
  if (o.luz) {
    const b = new T.Mesh(ESF(0.13, 8, 6), brilla(new T.Color(o.luz[3]).multiplyScalar(7)));
    b.position.set(...o.luz.slice(0, 3));
    g.add(b);
    ha = w.halo(x + o.luz[0], y + o.luz[1], z + o.luz[2], o.luz[3], 3, 0.5);
  }
  w.esc.add(g);
  const d = { p: v3(x, y + 0.9, z), r, viva: true, col: o.col === false ? null : w.cil(x, z, r * 0.6, y - 0.2, y + (o.alto || 1.4)) };
  d.golpe = (dir) => {
    if (!d.viva) return;
    d.viva = false;
    w.saca(d.col);
    g.visible = false;
    if (ha) ha.visible = false;
    S.cristal();
    S.boom(0.4);
    J.destello(d.p, '#ffd070', 80, 0.3);
    J.chispa(d.p, 40, [7, 5, 2]);
    for (let q = 0; q < 14; q++)
      J.tr.pon(
        v3(x + rnd(-0.6, 0.6), y + rnd(0.3, 1.6), z + rnd(-0.6, 0.6)),
        v3(rnd(-4, 4) + (dir ? dir.x * 6 : 0), rnd(2, 8), rnd(-4, 4) + (dir ? dir.z * 6 : 0)),
        [rnd(0.1, 0.5), 0.08, rnd(0.1, 0.3)],
        q % 2 ? '#6c7079' : '#5a3a22',
      );
    J.sacude(0.35);
    J.oyen(d.p, 14);
    o.roto?.();
    J.cumple(0);
  };
  d.act = () => {};
  J.vivos.push(d);
  return d;
}
/** Vacía y sin nadie por saltar a ella (`rel`: segunda tanda pendiente; `entran`: los que están en el aire). */
const despejada = (J, c) => !c.rel && !c.entran && vacia(J, c);
/* ── subir andando: tarimas, rampas y barandillas ── */
const TABLA = '#5d4029',
  VIGA = '#4a3222';
/** Tarima de tablones con el suelo a `y`. Con `guarda`, tiene quien la guarde: `lim` es por dónde se mueve, sin salirse. */
function tarima(w, x0, z0, x1, z1, y, guarda) {
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    a = x1 - x0,
    l = z1 - z0;
  pieza(w, 'madera', CAJA(a, 0.24, l, 0.03), x, y - 0.12, z, 0, TABLA);
  for (let k = 0.5; k < l; k += 0.9) pieza(w, 'madera', CAJA(a, 0.02, 0.05, 0.005), x, y + 0.005, z0 + k, 0, '#2c1d14');
  const c = w.caja(x, z, a / 2, l / 2, 0, y - 0.26, y);
  if (guarda) c.lim = [x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4];
  w.plats.push(c);
  return c;
}
/** Rampa recta de tablones, de `a` metros de ancho, del punto bajo `p` al alto `q`. */
function rampa(w, p, q, a) {
  const dx = q[0] - p[0],
    dz = q[2] - p[2],
    l = hyp(dx, dz),
    yaw = Math.atan2(dx, dz),
    inc = (q[1] - p[1]) / l,
    f = Math.atan(inc),
    x = (p[0] + q[0]) / 2,
    y = (p[1] + q[1]) / 2,
    z = (p[2] + q[2]) / 2;
  pieza(w, 'madera', CAJA(a, 0.24, l / Math.cos(f) + 0.06, 0.03), x, y - 0.12, z, yaw, TABLA, -f);
  /* travesaños: se ve de lejos que por ahí se sube */
  for (let k = 0.45; k < l; k += 0.7) {
    const u = k / l;
    pieza(w, 'madera', CAJA(a * 0.94, 0.07, 0.12, 0.02), p[0] + dx * u, p[1] + (q[1] - p[1]) * u + 0.02, p[2] + dz * u, yaw, '#8a6038', -f);
  }
  const c = w.caja(x, z, a / 2, l / 2, yaw, y - 0.26, y, { inc });
  w.plats.push(c);
  return c;
}
/** Barandilla de `p` a `q`: para a quien anda. Los disparos, el gancho y los cuerpos que salen volando pasan. */
function baranda(w, p, q) {
  const dx = q[0] - p[0],
    dz = q[2] - p[2],
    l = hyp(dx, dz),
    yaw = Math.atan2(dx, dz),
    inc = (q[1] - p[1]) / l,
    x = (p[0] + q[0]) / 2,
    y = (p[1] + q[1]) / 2,
    z = (p[2] + q[2]) / 2,
    n = Math.max(1, Math.round(l / 1.7));
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      Y = p[1] + (q[1] - p[1]) * u;
    pieza(w, 'madera', CAJA(0.13, 0.95, 0.13, 0.02), p[0] + dx * u, Y + 0.45, p[2] + dz * u, yaw, VIGA);
    pieza(w, 'piedra', CAJA(0.2, 0.08, 0.2, 0.03), p[0] + dx * u, Y + 0.96, p[2] + dz * u, yaw, NIEVE);
  }
  for (const h of [0.42, 0.82])
    pieza(w, 'madera', CAJA(0.07, 0.1, l / Math.cos(Math.atan(inc)), 0.02), x, y + h, z, yaw, '#7a5533', -Math.atan(inc));
  return w.caja(x, z, 0.08, l / 2, yaw, y - 0.2, y + 1, { inc, fant: 1, baranda: 1 });
}
/** Poste de apoyo, del suelo a `y`. */
function poste(w, x, z, y) {
  pieza(w, 'madera', CIL(0.15, 0.19, y + 0.4, 8), x, y / 2 - 0.2, z, 0, VIGA);
  w.cil(x, z, 0.18, -1, y);
}
/**
 * Algo que corta el paso hasta que `abre()` dice que sí, y entonces se quita para siempre. Se mira en cada paso (`mira`)
 * y se mueve al dibujar (`pon`). `gira(k)` coloca la pieza: 0, cerrada; 1, abierta. Deja pasar a los `tarda` segundos.
 */
function cierre(J, p, abre, { col, gira, tarda = 0, alPasar }) {
  const q = { p, on: false, k: 0 };
  q.mira = () => {
    if (q.on || !abre()) return q.on;
    q.on = true;
    const pasa = () => {
      J.w.saca(col);
      alPasar?.();
    };
    tarda ? J.luego(tarda, pasa) : pasa();
    S.meta();
    J.texto('Abierto', p);
    J.destello(p, '#ffd070', 60, 0.3);
    return true;
  };
  q.pon = (dt) => {
    if (!q.on || q.k >= 1) return;
    q.k = Math.min(1, q.k + dt * 2.6);
    gira(q.k * q.k * (3 - 2 * q.k));
  };
  gira(0);
  J.pasos.push(q);
  return q;
}
/** Barrera de paso a nivel, de `a` metros, a lo largo del eje z de `yaw`. Cerrada, tumbada y roja; al abrirse, se levanta. */
function barrera(J, x, y, z, yaw, a, abre) {
  const w = J.w,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    e = -a / 2 + 0.12,
    L = new Lote(),
    g = new T.Group();
  for (const k of [-1, 1]) pieza(w, 'metal', CAJA(0.24, 1.2, 0.24, 0.03), x + s * k * e, y + 0.6, z + c * k * e, yaw, '#3f4148');
  for (let i = 0, n = 8; i < n; i++)
    L.add(CAJA(0.16, 0.24, (a - 0.1) / n, 0.02), M4(0, 0, ((i + 0.5) * (a - 0.1)) / n), i % 2 ? '#fff6e8' : '#d3202c');
  for (const k of [-1, 1]) L.add(CAJA(0.12, 0.15, 1.15, 0.02), M4(0, 0, a / 2, 0, k * 0.785), '#d3202c');
  const m = new T.Mesh(L.geo(), MAT.objeto);
  m.castShadow = true;
  g.add(m);
  g.position.set(x + s * e, y + 1, z + c * e);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  w.esc.add(g);
  return cierre(J, v3(x, y + 1, z), abre, {
    col: w.caja(x, z, 0.12, a / 2, yaw, y - 0.1, y + 1.3, { fant: 1 }),
    gira: (k) => (g.rotation.x = -k * 1.45),
  });
}
/**
 * Pasarela levadiza entre dos remolques, hacia -z: de pie corta el paso y, al abrirse, cae y se cruza andando.
 * Sin `abre`, ya está echada.
 */
function pasarela(J, x, y, z, l, a, abre) {
  const w = J.w,
    L = new Lote(),
    g = new T.Group();
  L.add(CAJA(a, 0.16, l + 0.5, 0.03), M4(0, -0.02, -l / 2), TABLA);
  for (let k = 0.3; k < l; k += 0.6) L.add(CAJA(a * 0.94, 0.05, 0.1, 0.01), M4(0, 0.07, -k), '#8a6038');
  for (const s of [-1, 1]) {
    L.add(CAJA(0.1, 0.24, l, 0.02), M4(s * (a / 2 - 0.05), 0.12, -l / 2), VIGA);
    /* por debajo, que es lo que se ve cuando está de pie, el aspa roja */
    if (abre) L.add(CAJA(0.22, 0.05, 2.5, 0.02), M4(0, -0.12, -l / 2, s * 0.785), '#d3202c');
  }
  const m = new T.Mesh(L.geo(), MAT.objeto);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  g.position.set(x, y, z);
  w.esc.add(g);
  const echa = () => {
    const c = w.caja(x, z - l / 2, a / 2, l / 2 + 0.1, 0, y - 0.2, y);
    w.plats.push(c);
    w.rehaz(c);
    for (const s of [-1, 1]) w.caja(x + s * (a / 2), z - l / 2, 0.06, l / 2 - 0.3, 0, y - 0.2, y + 1, { fant: 1, baranda: 1 });
  };
  if (!abre) return echa();
  return cierre(J, v3(x, y + 1.2, z), abre, {
    col: w.caja(x, z, a / 2, 0.12, 0, y - 0.1, y + 1.3, { fant: 1 }),
    gira: (k) => (g.rotation.x = (1 - k) * 1.5),
    /* hasta que no ha caído del todo no se quita el tope: quien corre se colaría por el hueco */
    tarda: 0.38,
    alPasar() {
      echa();
      S.madera();
      J.sacude(0.25);
      J.polvo(v3(x, y, z - l), 16);
    },
  });
}
/** ¿No queda nadie en pie encima de la plataforma `c`? */
const vacia = (J, c) =>
  !J.malos.some(
    (m) => !m.ko && Math.abs(m.b.p.x - c.x) < c.hx + 0.3 && Math.abs(m.b.p.z - c.z) < c.hz + 0.3 && Math.abs(m.b.p.y - c.y1) < 1.6,
  );
/** Hoguera grande: alumbra el velo y marca dónde están las sacas. */
function hoguera(w, x, z) {
  const y = w.h(x, z);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    w.lo.madera.add(
      CIL(0.09, 0.11, 1.5, 6),
      M4(x + Math.cos(a) * 0.4, y + 0.5, z + Math.sin(a) * 0.4, -a, 0, 0.55),
      i % 2 ? '#4a321e' : '#33231a',
    );
    pieza(w, 'piedra', ESF(0.24, 7, 5), x + Math.cos(a + 0.4) * 1.05, y + 0.08, z + Math.sin(a + 0.4) * 1.05, a, '#5b6474');
  }
  pieza(w, 'luz', new T.ConeGeometry(0.42, 1.1, 7), x, y + 0.6, z, 0, new T.Color(6, 1.7, 0.25));
  w.cil(x, z, 0.8, y - 1, y + 0.95);
  w.luzP(x, y + 1.8, z, '#ff8a3e', 14, 13);
  w.corona(x, y + 1.2, z, '#ff7a2e', 4, 0.5);
  w.fuegos.push([x, y + 0.9, z], [x + 0.2, y + 0.7, z - 0.1]);
}
/** Estandarte rojo: por ahí van a entrar. */
function bandera(w, x, z) {
  const y = w.h(x, z);
  pieza(w, 'madera', CIL(0.07, 0.09, 4.4, 7), x, y + 2, z, 0, '#33231a');
  pieza(w, 'madera', CIL(0.04, 0.04, 1.3, 6), x, y + 3.9, z, Math.PI / 4, '#33231a', 0, Math.PI / 2);
  pieza(w, 'tela', CAJA(1.15, 1.9, 0.05, 0.01), x, y + 2.9, z, Math.PI / 4, '#a8161f');
  pieza(w, 'tela', CAJA(0.5, 0.5, 0.07, 0.01), x, y + 3.05, z, Math.PI / 4, '#1a1418', 0, Math.PI / 4);
  w.cil(x, z, 0.14, y - 1, y + 4);
}
/** Saca de cartas: pesa poco. Se coge andando, a patadas o con el gancho. */
function saca(J, x, z) {
  const w = J.w,
    y = w.h(x, z),
    L = new Lote();
  L.add(ESF(0.5, 12, 9), M4(0, 0.42, 0, 0, 0, 0, 1, 0.9, 0.85), '#c9a86a');
  L.add(CIL(0.2, 0.34, 0.34, 10), M4(0, 0.92, 0), '#b8955a');
  L.add(new T.TorusGeometry(0.22, 0.05, 6, 12), M4(0, 0.86, 0, 0, Math.PI / 2), '#a8161f');
  for (let i = 0; i < 4; i++)
    L.add(CAJA(0.3, 0.2, 0.03, 0.005), M4(-0.12 + i * 0.08, 1.12, (i % 2) * 0.1 - 0.05, i * 0.7, 0.2, i * 0.4 - 0.5), '#f4ecd8');
  const m = new T.Mesh(L.geo(), MAT.objeto);
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, y, z);
  m.rotation.y = J.r() * TAU;
  w.esc.add(m);
  const ha = w.halo(x, y + 0.9, z, '#ffd98a', 2.6, 0.4),
    b = { tipo: 'saca', p: v3(x, y, z), v: v3(), m, r: 0.6, h: 1, s: 1, col: null };
  b.coge = () => {
    if (b.no) return;
    b.no = true;
    m.visible = false;
    if (ha) ha.visible = false;
    J.texto('Correo a salvo', v3(b.p.x, b.p.y + 1.2, b.p.z));
    J.cumple(0);
  };
  J.sueltos.push(b);
  return b;
}
/** El reloj de Papá Noel en su peana, bajo una campana de cristal. Roto el cristal, pesa poco: se coge o se trae. */
function reloj(J, x, z, alCoger) {
  const w = J.w,
    y = w.h(x, z),
    P = new Lote(),
    R = new Lote();
  P.add(CIL(0.9, 1.1, 0.5, 12), M4(0, 0.25, 0), '#4b5262');
  P.add(CIL(0.5, 0.7, 0.45, 12), M4(0, 0.7, 0), '#8a6a28');
  const pe = new T.Mesh(P.geo(), MAT.metal);
  R.add(CIL(0.42, 0.42, 0.14, 20), M4(0, 0.5, 0, 0, Math.PI / 2), '#e0a92e');
  R.add(CIL(0.34, 0.34, 0.16, 20), M4(0, 0.5, 0, 0, Math.PI / 2), '#f4ecd8');
  R.add(CAJA(0.04, 0.26, 0.18, 0.005), M4(0, 0.6, 0), '#14101f');
  R.add(CAJA(0.18, 0.04, 0.18, 0.005), M4(0.08, 0.5, 0), '#14101f');
  R.add(new T.TorusGeometry(0.12, 0.035, 6, 12), M4(0, 1.02, 0), '#e0a92e');
  const re = new T.Mesh(R.geo(), MAT.objeto);
  pe.position.set(x, y, z);
  re.scale.setScalar(1.3);
  re.position.set(x, y + 0.95, z);
  re.rotation.y = Math.PI / 4;
  pe.castShadow = re.castShadow = true;
  const cam = new T.Mesh(ESF(0.95, 16, 10), brilla(new T.Color(0.7, 0.95, 1.2), { transparent: true, opacity: 0.28, depthWrite: false }));
  cam.position.set(x, y + 1.6, z);
  w.esc.add(pe, re, cam);
  const ha = w.halo(x, y + 1.6, z, '#ffd98a', 4.5, 0.6),
    b = { tipo: 'reloj', p: v3(x, y + 0.95, z), v: v3(), m: re, r: 0.6, h: 0.9, s: 1, col: null, no: true };
  b.coge = () => {
    if (b.no) return;
    b.no = true;
    re.visible = false;
    if (ha) ha.visible = false;
    J.texto('El reloj', v3(b.p.x, b.p.y + 1, b.p.z));
    alCoger();
  };
  const d = { p: v3(x, y + 1, z), r: 1.3, viva: true, col: w.cil(x, z, 1, y - 1, y + 0.95), act() {} };
  d.golpe = () => {
    if (!d.viva) return;
    d.viva = false;
    cam.visible = false;
    b.no = false;
    S.cristal();
    J.chispa(cam.position, 40, [4, 6, 8]);
    J.sacude(0.3);
    J.oyen(d.p, 12);
  };
  J.vivos.push(d);
  J.sueltos.push(b);
  return b;
}
/**
 * Cartel de madera clavado en la nieve, de cara a la cámara. `l`: líneas; la primera, grande (la tecla).
 * No estorba ni gasta azar: el pueblo sale igual con él o sin él.
 */
/** Devuelve cómo volver a escribirlo. */
function cartel(J, x, z, l) {
  let escribe;
  const w = J.w,
    y = w.piso(x, z),
    L = new Lote();
  /* las patas acaban bajo el tablero: por detrás del papel dejaban motas */
  for (const s of [-1, 1]) L.add(CAJA(0.12, 0.85, 0.12, 0.02), M4(s * 0.8, 0.375, 0), '#4a3222');
  L.add(CAJA(2.3, 1.16, 0.12, 0.03), M4(0, 1.35, 0.04), '#7a5533');
  L.add(CAJA(2.42, 0.14, 0.26, 0.05), M4(0, 1.98, 0.04), '#eef4ff');
  const g = new T.Group(),
    m = new T.Mesh(L.geo(), MAT.objeto);
  m.castShadow = true;
  g.add(m);
  if (hayDOM) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const k = c.getContext('2d'),
      pon = () => {
        k.fillStyle = '#fffdf2';
        k.fillRect(0, 0, 512, 256);
        k.textAlign = 'center';
        l.forEach((s, i) => {
          let q = i ? (l.length > 2 ? 72 : 88) : 112;
          do k.font = `${i ? 600 : 400} ${q}px ${i ? "'Barlow Condensed'" : 'Bangers'}, sans-serif`;
          while (k.measureText(s).width > 480 && (q -= 4) > 20);
          k.fillStyle = i ? '#14101f' : '#c81e28';
          k.fillText(s, 256, i ? 112 + i * (l.length > 2 ? 64 : 88) : 106);
        });
        tx.needsUpdate = true;
      },
      tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 4;
    pon();
    /* las letras llegan después que el juego la primera vez */
    document.fonts?.ready.then(pon);
    escribe = (t) => {
      l = t;
      pon();
    };
    const q = new T.Mesh(new T.PlaneGeometry(2.1, 1.05), brilla(new T.Color(1.7, 1.65, 1.5), { map: tx }));
    q.position.set(0, 1.35, 0.14);
    g.add(q);
  }
  g.position.set(x, y, z);
  g.rotation.y = Math.PI / 4;
  g.scale.setScalar(1.45);
  w.esc.add(g);
  return escribe;
}
/** Farola apagada que se enciende de un golpe. `t`: lo que le queda; `prende` lo pone la misión. */
function faro(J, x, z) {
  const w = J.w,
    y = w.h(x, z),
    L = new Lote();
  L.add(CIL(0.5, 0.62, 0.5, 10), M4(0, 0.2, 0), '#4b5262');
  L.add(CIL(0.08, 0.13, 4, 8), M4(0, 2.2, 0), '#23252c');
  L.add(new T.ConeGeometry(0.5, 0.5, 6), M4(0, 5.05, 0), '#23252c');
  L.add(CIL(0.34, 0.24, 0.12, 6), M4(0, 4.2, 0), '#23252c');
  for (let i = 0; i < 6; i++)
    L.add(CAJA(0.05, 0.72, 0.05, 0.01), M4(Math.cos((i / 6) * TAU) * 0.3, 4.55, Math.sin((i / 6) * TAU) * 0.3), '#23252c');
  const m = new T.Mesh(L.geo(), MAT.metal);
  m.castShadow = true;
  m.position.set(x, y, z);
  const lu = new T.Mesh(ESF(0.25, 10, 8), brilla(new T.Color(9, 5, 1.6)));
  lu.position.set(x, y + 4.55, z);
  lu.visible = false;
  const mecha = new T.Mesh(ESF(0.09, 8, 6), brilla(new T.Color(1.2, 0.3, 0.1)));
  mecha.position.set(x, y + 4.55, z);
  w.esc.add(m, lu, mecha);
  const ha = w.halo(x, y + 4.55, z, '#ffb050', 5, 0.7);
  if (ha) ha.visible = false;
  const d = { p: v3(x, y + 0.9, z), r: 1.1, viva: true, col: w.cil(x, z, 0.55, y - 1, y + 4.6), luz: [x, z, 12, 1], t: 0 };
  d.golpe = () => {
    if (!d.viva) return;
    d.viva = false;
    lu.visible = true;
    if (ha) ha.visible = true;
    S.lleno();
    S.clava();
    J.destello(v3(x, y + 4.5, z), '#ffb050', 60, 0.4);
    J.chispa(v3(x, y + 4.4, z), 24, [8, 4, 1]);
    J.oyen(d.p, 9);
    d.prende();
  };
  d.apaga = () => {
    d.viva = true;
    lu.visible = false;
    if (ha) ha.visible = false;
    S.lentoNo();
    J.texto('Se apaga', d.p);
  };
  d.act = () => {
    if (!d.viva) lu.scale.setScalar(d.t < 10 ? 0.6 + 0.5 * Math.abs(Math.sin(d.t * 5)) : 1);
  };
  J.vivos.push(d);
  return d;
}

export {
  L2,
  antena,
  arbolon,
  bandera,
  baranda,
  barrera,
  bidon,
  cajon,
  cajones,
  carta,
  cartel,
  despejada,
  vacia,
  casa,
  conte,
  faro,
  farola,
  fuente,
  hoguera,
  jaula,
  luces,
  muneco,
  pasarela,
  petardos,
  pieza,
  pisadas,
  poste,
  puesto,
  rampa,
  reloj,
  reloje,
  reno,
  rodadas,
  saca,
  salida,
  tarima,
  tienda,
  torre,
  trasto,
  valla,
};
