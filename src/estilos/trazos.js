/**
 * Láminas de trazos: la línea suelta que un dibujante pondría en la madera, la piedra, la chapa y el suelo. Se pintan una vez, con su
 * propio azar, y se repiten sin que se note la junta. Cada canal es una cosa; los materiales leen el suyo.
 */
import * as T from 'three';
import { TAU, hayDOM, rng } from '../nucleo/util.js';

const N = 512;
/** Lienzo que se repite: lo que sale por un lado entra por el otro. */
function hoja(f, sem) {
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const k = c.getContext('2d', { willReadFrequently: true }),
    r = rng(sem);
  k.fillStyle = '#000';
  k.fillRect(0, 0, N, N);
  k.fillStyle = '#fff';
  /** Trazo de pincel: fino en las puntas y gordo en medio. `p`: puntos; `w`: grueso; `v`: fuerza. */
  const trazo = (p, w, v = 1, punta = 0.15) => {
    const a = [],
      b = [],
      n = p.length - 1;
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    p.forEach(([x, y], i) => {
      const q = p[Math.min(n, i + 1)],
        o = p[Math.max(0, i - 1)],
        l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1,
        g = (w / 2) * (punta + (1 - punta) * Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, i / n))) ** 0.7),
        nx = (-(q[1] - o[1]) / l) * g,
        ny = ((q[0] - o[0]) / l) * g;
      a.push([x + nx, y + ny]);
      b.unshift([x - nx, y - ny]);
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    });
    k.fillStyle = `rgba(255,255,255,${v})`;
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        if (x1 + dx < -w || x0 + dx > N + w || y1 + dy < -w || y0 + dy > N + w) continue;
        k.beginPath();
        [...a, ...b].forEach(([x, y], i) => (i ? k.lineTo(x + dx, y + dy) : k.moveTo(x + dx, y + dy)));
        k.fill();
      }
  };
  const punto = (x, y, q, v = 1) => {
    k.fillStyle = `rgba(255,255,255,${v})`;
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        k.beginPath();
        k.ellipse(x + dx, y + dy, q, q * 0.8, 0.4, 0, TAU);
        k.fill();
      }
  };
  /** Curva de `n` puntos desde (x, y) hacia `a`, de largo `l`, que se dobla `d` en total. */
  const arco = (x, y, a, l, d = 0, n = 8) => {
    const p = [[x, y]];
    for (let i = 1; i <= n; i++) {
      x += Math.cos(a) * (l / n);
      y += Math.sin(a) * (l / n);
      a += d / n;
      p.push([x, y]);
    }
    return p;
  };
  f({ r, k, trazo, punto, arco, e: (a, b) => a + (b - a) * r() });
  return k.getImageData(0, 0, N, N).data;
}
/** Junta cuatro hojas en una textura: una por canal. */
function textura(l, sem) {
  const d = new Uint8Array(N * N * 4);
  if (hayDOM)
    l.forEach((f, c) => {
      if (!f) return;
      const q = hoja(f, sem + c * 7);
      for (let i = 0; i < N * N; i++) d[i * 4 + c] = q[i * 4];
    });
  const t = new T.DataTexture(d, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/* ── lo que se construye: 4 metros de lado ── */
/** Tablones tumbados: junta irregular cada medio metro, veta a ratos y algún nudo. */
const madera = ({ trazo, punto, arco, e, r }) => {
  const H = N / 8;
  for (let j = 0; j < 8; j++) {
    const y = j * H;
    for (let x = e(-60, 0); x < N;) {
      const l = e(150, 330);
      trazo(arco(x, y + e(-2, 2), 0, l, e(-0.03, 0.03)), e(5, 8), 1, 0.35);
      x += l + e(4, 26);
    }
    const q = e(0, N);
    trazo(arco(q, y + 2, Math.PI / 2, H - 4, 0, 3), 5, 1, 0.7);
    for (const s of [-9, 9]) punto(q + s, y + H * 0.3, 2.6);
    for (let i = 0; i < 4; i++) trazo(arco(e(0, N), y + e(12, H - 10), 0, e(26, 110), e(-0.12, 0.12)), e(2.5, 4), e(0.45, 0.8));
    if (r() < 0.5) {
      const x = e(0, N),
        z = y + H * e(0.35, 0.65);
      for (const k of [1, 1.9]) trazo(arco(x - 11 * k, z, -1.3, 34 * k, 2.6, 8), 3, 0.8);
      for (const k of [1, 1.9]) trazo(arco(x - 11 * k, z, 1.3, 34 * k, -2.6, 8), 3, 0.8);
    }
  }
};
/** Sillares: se dibuja solo parte de cada junta. El resto lo pone el que mira. */
const piedra = ({ trazo, punto, arco, e, r }) => {
  const H = N / 8;
  for (let j = 0; j < 8; j++) {
    const y = j * H;
    for (let x = e(0, 90) - 90; x < N - 30;) {
      const l = e(74, 128);
      if (r() < 0.72) trazo(arco(x + e(0, 16), y + e(-2, 2), e(-0.03, 0.03), l * e(0.5, 0.95), e(-0.08, 0.08)), e(4, 7), 1, 0.25);
      if (r() < 0.62) trazo(arco(x, y + e(0, 10), Math.PI / 2, H * e(0.45, 0.95), e(-0.1, 0.1), 4), e(4, 6), 1, 0.25);
      if (r() < 0.25) for (let i = 0; i < 3; i++) trazo(arco(x + 20 + i * 9, y + H * 0.72, -0.9, e(12, 22), 0, 3), 3, 0.7);
      if (r() < 0.3) punto(x + e(20, 60), y + e(16, 48), e(1.5, 3), 0.8);
      x += l;
    }
  }
};
/** Chapa: arañazos en diagonal por grupos, golpes y remaches. */
const chapa = ({ trazo, punto, arco, e }) => {
  for (let i = 0; i < 20; i++) {
    const x = e(0, N),
      y = e(0, N),
      n = 2 + ((i * 7) % 4);
    for (let q = 0; q < n; q++) trazo(arco(x + q * e(8, 13), y + q * e(-3, 3), -0.95, e(18, 62), e(-0.1, 0.1), 4), e(2.5, 4.5), e(0.6, 1));
  }
  for (let i = 0; i < 9; i++) trazo(arco(e(0, N), e(0, N), e(0, TAU), e(30, 60), e(1.5, 2.6), 9), e(3, 5), 0.8);
  for (let i = 0; i < 16; i++) punto(e(0, N), e(0, N), e(2, 3.4), 0.9);
};
/** Ruido suave que se repite: manchas de acuarela. */
const mancha = ({ k, e }) => {
  k.fillStyle = '#808080';
  k.fillRect(0, 0, N, N);
  for (let i = 0; i < 150; i++) {
    const x = e(0, N),
      y = e(0, N),
      q = e(20, 95),
      v = i % 2 ? '255,255,255' : '0,0,0';
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        if (x + dx < -q || x + dx > N + q || y + dy < -q || y + dy > N + q) continue;
        const g = k.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q);
        g.addColorStop(0, `rgba(${v},.3)`);
        g.addColorStop(1, `rgba(${v},0)`);
        k.fillStyle = g;
        k.fillRect(x + dx - q, y + dy - q, q * 2, q * 2);
      }
  }
};

/*
 * ── suelos: 10 metros de lado ──
 * Cuatro canales: tinta y luz del primer suelo, y tinta y luz del segundo. La cámara siempre mira igual, así que los trazos se pueden
 * poner como en un dibujo: `LLANO` es la horizontal de la pantalla y `ARRIBA`, hacia dónde crece una brizna.
 */
const LLANO = -0.5,
  ARRIBA = -2.15;
/** Rizos por parejas, como los deja el viento. `n`: cuántos; `d`: cuánto se doblan. */
const rizos =
  (n, l0, l1, w, d = 0.22) =>
  ({ trazo, arco, e, r }) => {
    for (let i = 0; i < n; i++) {
      const x = e(0, N),
        y = e(0, N),
        a = LLANO + e(-0.14, 0.14),
        l = e(l0, l1);
      trazo(arco(x, y, a, l, e(-d, d)), e(w, w * 1.5));
      if (r() < 0.6) trazo(arco(x + e(8, 30), y + e(9, 14), a, l * e(0.25, 0.6), e(-d, d)), w);
    }
  };
/** Matas de briznas que salen del mismo sitio. */
const matas =
  (n, h, w) =>
  ({ trazo, arco, e }) => {
    for (let i = 0; i < n; i++) {
      const x = e(0, N),
        y = e(0, N),
        k = Math.round(e(3, 5.4)),
        q = e(0.7, 1.25);
      for (let j = 0; j < k; j++) {
        const t = k > 1 ? j / (k - 1) - 0.5 : 0;
        trazo(
          arco(x + t * 13 * q, y + Math.abs(t) * -3, ARRIBA + t * 1.15, h * q * (1 - Math.abs(t) * 0.5), t * 0.7, 4),
          w * e(0.8, 1.2),
          1,
          0.3,
        );
      }
    }
  };
/** Piedrecillas sueltas y en corrillos. */
const chinas =
  (n, g) =>
  ({ punto, e, r }) => {
    for (let i = 0; i < n; i++) {
      const x = e(0, N),
        y = e(0, N);
      punto(x, y, e(g * 0.6, g));
      if (r() < 0.5) punto(x + e(7, 14), y + e(-5, 8), e(g * 0.4, g * 0.7));
      if (r() < 0.25) punto(x + e(-12, -6), y + e(3, 9), e(g * 0.3, g * 0.6));
    }
  };
/** Grietas que se parten. */
const grietas =
  (n, l, w) =>
  ({ trazo, e, r }) => {
    const raja = (x, y, a, l, w, hondo) => {
      const p = [[x, y]];
      for (let i = 0; i < 6; i++) {
        a += e(-0.6, 0.6);
        x += Math.cos(a) * (l / 6);
        y += Math.sin(a) * (l / 6);
        p.push([x, y]);
        if (hondo && r() < 0.3) raja(x, y, a + (r() < 0.5 ? 0.9 : -0.9), l * 0.45, w * 0.7, 0);
      }
      trazo(p, w, 1, 0.3);
    };
    for (let i = 0; i < n; i++) raja(e(0, N), e(0, N), e(0, TAU), l * e(0.6, 1.3), w * e(0.8, 1.2), 1);
  };
/** Cráteres: `lado` 1, el borde en sombra; -1, el que da al sol. */
const crateres =
  (lado) =>
  ({ trazo, e }) => {
    for (let i = 0; i < 15; i++) {
      const x = e(0, N),
        y = e(0, N),
        q = e(7, i < 4 ? 44 : 20),
        p = [];
      for (let j = 0; j <= 14; j++) {
        const a = (lado > 0 ? 3.5 : 0.35) + (j / 14) * 2.5;
        p.push([x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86]);
      }
      trazo(p, 3 + q * 0.16);
    }
  };
/** Losas desparejas: de cada junta se dibuja un trozo. */
const losas = ({ trazo, arco, e, r }) => {
  const K = 7,
    L = N / K,
    en = [];
  for (let i = 0; i < K * K; i++) en.push([e(-0.3, 0.3) * L, e(-0.3, 0.3) * L]);
  const q = (i, j) => {
    const [a, b] = en[((j + K) % K) * K + ((i + K) % K)];
    return [i * L + a, j * L + b];
  };
  /* a corros: enteras aquí, comidas por el polvo allá. Con todas dibujadas, el suelo pesaba más que quien lo pisa */
  const fa = [e(0, TAU), e(0, TAU)],
    falta = (x, y) => 0.5 + 0.5 * Math.sin((x / N) * TAU + fa[0]) * Math.sin((y / N) * TAU + fa[1]);
  const junta = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t0 = e(0, 0.05),
      t = e(0.88, 1 - t0);
    if (r() < 0.12 + 0.95 * falta((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) ** 1.5)
      trazo(
        arco(a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, Math.atan2(b[1] - a[1], b[0] - a[0]), l * t, e(-0.12, 0.12)),
        e(2.8, 4.4),
        1,
        0.3,
      );
  };
  for (let j = 0; j < K; j++)
    for (let i = 0; i < K; i++) {
      junta(q(i, j), q(i + 1, j));
      junta(q(i, j), q(i, j + 1));
    }
};
const varios =
  (...l) =>
  (o) =>
    l.forEach((f) => f(o));

const SUELOS = {
  nieve: [varios(rizos(22, 50, 130, 3), chinas(20, 2.4)), rizos(13, 60, 150, 5)],
  hierba: [matas(46, 20, 3.4), matas(40, 22, 4.2), varios(chinas(34, 4), grietas(5, 60, 3)), varios(chinas(20, 3), rizos(8, 30, 80, 4))],
  arena: [
    varios(rizos(26, 60, 170, 2.6, 0.5), chinas(26, 2.6)),
    rizos(20, 60, 160, 4, 0.5),
    rizos(18, 50, 150, 3.4, 0.9),
    rizos(22, 40, 130, 5, 0.9),
  ],
  asfalto: [varios(grietas(7, 110, 3.2), chinas(36, 2.4)), chinas(50, 2.2), rizos(16, 50, 120, 3), rizos(10, 60, 130, 5)],
  luna: [varios(crateres(1), chinas(30, 3.2)), varios(crateres(-1), chinas(16, 2.4)), varios(crateres(1), chinas(40, 4)), crateres(-1)],
  barro: [
    varios(rizos(16, 60, 150, 3.4, 0.3), chinas(38, 4), grietas(6, 70, 3)),
    varios(rizos(10, 50, 130, 5), chinas(22, 3)),
    rizos(18, 50, 120, 3),
    rizos(10, 60, 130, 5),
  ],
  losas: [
    varios(losas, matas(14, 17, 3.2)),
    varios(matas(12, 18, 4), chinas(22, 2.6)),
    varios(matas(24, 17, 3.2), chinas(18, 3)),
    matas(24, 19, 4),
  ],
};
const _s = new Map();
/** La lámina de un suelo. Se pinta la primera vez que se pide y se queda. */
const laminaSuelo = (k) => {
  if (!SUELOS[k]) k = 'nieve';
  if (!_s.has(k)) _s.set(k, textura(SUELOS[k], 40 + Object.keys(SUELOS).indexOf(k) * 31));
  return _s.get(k);
};
/** Madera, piedra, chapa y manchas: la comparten todos los materiales. */
const TRAZOS = { value: textura([madera, piedra, chapa, mancha], 12) };

export { SUELOS, TRAZOS, laminaSuelo };
