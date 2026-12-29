/**
 * Sintetizador de la música: osciladores, filtros, percusión y efectos.
 * Solo hace cuentas. No usa Web Audio, y así corre en un hilo aparte (y en las pruebas).
 *
 * `c` es el compás de la canción: { sr, com: muestras por compás, pc: pasos por compás }.
 * Una muestra es { l, r }: dos listas, o la misma si es mono.
 */
const TAU = Math.PI * 2;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
/** Ruido con semilla, de -1 a 1. La misma canción suena siempre igual. */
const azar = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) | 0) >>> 0) / 2147483648 - 1;
/** Quita el salto de las ondas con esquinas: sin esto, los agudos chirrían. */
const pico = (p, d) => (p < d ? ((p /= d), p + p - p * p - 1) : p > 1 - d ? ((p = (p - 1) / d), p * p + p + p + 1) : 0);
const sierra = (p, d) => p + p - 1 - pico(p, d);
/** Tope suave: casi una tangente hiperbólica, y mucho más barata. */
const tope = (x) => (x > 3 ? 1 : x < -3 ? -1 : (x * (27 + x * x)) / (27 + 9 * x * x));

/** Filtro de estado variable: grave, banda y agudo. */
class Filtro {
  constructor(sr, f = 1000, q = 0.7) {
    this.sr = sr;
    this.a = this.b = 0;
    this.pon(f, q);
  }
  pon(f, q) {
    const g = Math.tan((Math.PI * Math.min(Math.max(f, 12), this.sr * 0.46)) / this.sr);
    this.k = 1 / q;
    this.x1 = 1 / (1 + g * (g + this.k));
    this.x2 = g * this.x1;
    this.x3 = g * this.x2;
  }
  bajo(x) {
    const v3 = x - this.b,
      v1 = this.x1 * this.a + this.x2 * v3,
      v2 = this.b + this.x2 * this.a + this.x3 * v3;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    this.v = v1;
    return v2;
  }
  banda(x) {
    this.bajo(x);
    return this.k * this.v;
  }
  alto(x) {
    const g = this.bajo(x);
    return x - this.k * this.v - g;
  }
}

/* ── muestras ── */

const mono = (n) => {
  const l = new Float32Array(n);
  return { l, r: l };
};
const dos = (n) => ({ l: new Float32Array(n), r: new Float32Array(n) });

/** Bombo: un tono que cae en picado. `sat` lo aplasta; `cuerpo` es lo que aguanta antes de caer. */
function bombo(c, { f = 48, alto = 240, cae = 0.03, d = 0.2, s = 0.42, cuerpo = 0, sat = 2, clic = 0.5, duro = 0 } = {}) {
  const { sr } = c,
    n = (s * sr) | 0,
    m = mono(n),
    r = azar(7),
    H = new Filtro(sr, 1400, 0.8),
    B = new Filtro(sr, 7500, 0.7);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      e = Math.exp(-Math.max(0, t - cuerpo) / d) * Math.min(1, (n - i) / (0.02 * sr));
    p += (f + (alto - f) * Math.exp(-t / cae) + alto * 3.5 * Math.exp(-t / 0.0028)) / sr;
    let y = Math.tanh(Math.sin(TAU * p) * e * sat * 1.6) / Math.tanh(sat * 1.6);
    /* la suciedad va solo arriba: el grave se queda limpio y pega más */
    if (duro) y += B.bajo(H.alto(Math.tanh(y * 9 + 0.35))) * duro * Math.min(1, e * 3);
    m.l[i] = y + r() * clic * Math.exp(-t / 0.0016);
  }
  return m;
}
/** Caja: cuerpo de tono y cola de ruido. */
function caja(c, { f = 185, d = 0.09, ruido = 0.8, dr = 0.12, sat = 1.6, agudo = 1500 } = {}) {
  const { sr } = c,
    n = (0.42 * sr) | 0,
    m = dos(n),
    r = azar(11),
    H = [new Filtro(sr, agudo, 0.8), new Filtro(sr, agudo, 0.8)];
  let p = 0,
    q = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      fin = Math.min(1, (n - i) / (0.03 * sr)),
      k = 1 + 1.6 * Math.exp(-t / 0.006);
    p += (f * k) / sr;
    q += (f * 1.83 * k) / sr;
    const y = (Math.sin(TAU * p) + 0.45 * Math.sin(TAU * q)) * Math.exp(-t / d) * 0.8,
      e = (Math.exp(-t / dr) + 0.7 * Math.exp(-t / 0.012)) * ruido * fin;
    m.l[i] = Math.tanh((y + H[0].alto(r()) * e) * sat);
    m.r[i] = Math.tanh((y + H[1].alto(r()) * e) * sat);
  }
  return m;
}
/** Palmada: varias manos que no llegan a la vez. */
function palmada(c, { f = 1250, d = 0.11, q = 1.1 } = {}) {
  const { sr } = c,
    n = (0.4 * sr) | 0,
    m = dos(n),
    r = azar(5);
  for (const [k, l] of [m.l, m.r].entries()) {
    const B = new Filtro(sr, f * (k ? 1.06 : 0.96), q),
      H = new Filtro(sr, 480, 0.7);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let e = 0;
      for (const [u, v] of [
        [0, 0.8],
        [0.0105, 0.7],
        [0.0215, 0.9],
      ])
        if (t >= u) e += v * Math.exp(-(t - u) / 0.0035);
      if (t > 0.027) e += Math.exp(-(t - 0.027) / d);
      l[i] = Math.tanh(H.alto(B.banda(r()) + 0.25 * r()) * e * 2.4) * Math.min(1, (n - i) / (0.03 * sr));
    }
  }
  return m;
}
/** Metal: seis ondas cuadradas que no casan entre sí, más ruido. Charles, ride y plato salen de aquí. */
function metal(c, { d = 0.035, f = 7500, tono = 540, ruido = 0.6, s, cola = 0, q = 0.8, sem = 3 } = {}) {
  const { sr } = c,
    n = ((s ?? Math.max(0.05, d * 6)) * sr) | 0,
    m = dos(n),
    r = azar(sem),
    R = [2, 3, 4.16, 5.43, 6.79, 8.21];
  for (const [k, l] of [m.l, m.r].entries()) {
    const H = new Filtro(sr, f, q),
      w = R.map((x) => (x * tono * (k ? 1.013 : 1)) / sr),
      p = R.map(() => 0.5 + 0.5 * r());
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let y = 0;
      for (let j = 0; j < 6; j++) {
        p[j] += w[j];
        if (p[j] >= 1) p[j] -= 1;
        y += p[j] < 0.5 ? 1 : -1;
      }
      const e = (1 - cola) * Math.exp(-t / d) + cola * Math.exp(-t / (d * 5));
      l[i] = H.alto((y / 6) * (1 - ruido) * 1.6 + r() * ruido) * e * Math.min(1, (n - i) / (0.01 * sr));
    }
  }
  return m;
}
/** Cascabeles de trineo: diez campanitas que suenan dos veces casi seguidas. */
function cascabel(c, { d = 0.05, sem = 1, doble = 0.021 } = {}) {
  const { sr } = c,
    n = ((doble + d * 5) * sr) | 0,
    m = dos(n),
    r = azar(sem * 77 + 5);
  for (let j = 0; j < 11; j++) {
    const f = 3600 + 8200 * ((j + 0.5 + 0.4 * r()) / 11),
      w = (TAU * f) / sr,
      a = 0.3 / (1 + j * 0.13),
      k = d * (1.25 - j * 0.07),
      pan = 0.5 + 0.45 * r(),
      f0 = r() * 3;
    for (let i = 0; i < n; i++) {
      const t = i / sr,
        e = Math.exp(-t / k) * 0.75 + (t > doble ? Math.exp(-(t - doble) / k) : 0),
        y = Math.sin(w * i + f0) * a * e * Math.min(1, (n - i) / 300);
      m.l[i] += y * (1 - pan);
      m.r[i] += y * pan;
    }
  }
  return m;
}
/** Parciales de cada cosa que se golpea: [frecuencia, volumen, duración]. La de campana lleva su tercera menor de siempre. */
const GOLPE = {
  campana: [
    [0.5, 0.5, 1.3],
    [1, 0.7, 1],
    [1.19, 0.5, 0.8],
    [1.5, 0.22, 0.6],
    [2, 0.9, 0.7],
    [2.51, 0.26, 0.45],
    [2.66, 0.2, 0.42],
    [3.01, 0.24, 0.36],
    [4.1, 0.2, 0.25],
    [5.43, 0.13, 0.17],
    [6.8, 0.08, 0.12],
  ],
  celesta: [
    [1, 1, 1],
    [2, 0.1, 0.7],
    [4, 0.42, 0.42],
    [6.3, 0.12, 0.2],
    [9.6, 0.1, 0.1],
    [13.2, 0.06, 0.06],
  ],
  yunque: [
    [1, 0.6, 1],
    [1.48, 0.5, 0.9],
    [2.13, 0.7, 0.8],
    [2.91, 0.5, 0.6],
    [3.77, 0.6, 0.5],
    [5.12, 0.4, 0.35],
    [7.3, 0.35, 0.2],
  ],
};
function golpe(c, que, f, d, { sat = 0, ancho = 0.35, clic = 0.1 } = {}) {
  const { sr } = c,
    n = (d * 3.2 * sr) | 0,
    m = dos(n),
    r = azar((f * 13) | 0);
  GOLPE[que].forEach(([x, v, k], j) => {
    if (x * f > sr * 0.45) return;
    const w = (TAU * x * f) / sr,
      pan = 0.5 + ancho * (j % 2 ? 0.5 : -0.5) * Math.min(1, j / 2),
      q = Math.exp(-1 / (d * k * sr)),
      c2 = 2 * Math.cos(w);
    let y1 = Math.sin(-w),
      y2 = Math.sin(-2 * w),
      e = v;
    for (let i = 0; i < n; i++) {
      const y = c2 * y1 - y2;
      y2 = y1;
      y1 = y;
      e *= q;
      m.l[i] += y * e * (1 - pan);
      m.r[i] += y * e * pan;
    }
  });
  for (let i = 0; i < n; i++) {
    const e = Math.min(1, i / (0.0008 * sr)) * Math.min(1, (n - i) / (0.03 * sr)),
      k = clic * r() * Math.exp(-i / (0.002 * sr));
    m.l[i] = (sat ? Math.tanh(m.l[i] * sat) : m.l[i]) * e + k;
    m.r[i] = (sat ? Math.tanh(m.r[i] * sat) : m.r[i]) * e + k;
  }
  return m;
}
/** Golpe de entrada: plato y un grave que se hunde. */
function impacto(c, { d = 0.75, f = 95 } = {}) {
  const { sr } = c,
    n = (3 * sr) | 0,
    m = dos(n),
    pl = metal(c, { d, f: 3400, tono: 410, ruido: 0.72, s: 3, q: 0.6 });
  let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    p += (28 + (f - 28) * Math.exp(-t / 0.16)) / sr;
    const y = Math.tanh(Math.sin(TAU * p) * 2.2) * Math.exp(-t / 0.42) * 0.8;
    m.l[i] = pl.l[i] * 0.8 + y;
    m.r[i] = pl.r[i] * 0.8 + y;
  }
  return m;
}

/**
 * Voz de sinte: varios osciladores desafinados, un filtro y sus envolventes.
 * `env`: octavas que se abre el filtro en el ataque y `dec`, lo que tarda en cerrarse. `desl`: semitonos desde los que resbala.
 */
function voz(c, f, s, o = {}) {
  const {
      onda = 'sierra',
      n = 1,
      det = 0,
      ancho = 0.8,
      a = 0.002,
      d = 0.2,
      sos = 0.7,
      rel = 0.06,
      corte = 16000,
      env = 0,
      dec = 0.12,
      q = 0.75,
      hp = 0,
      sub = 0,
      desl = 0,
      tdesl = 0.05,
      vib = 0,
      pw = 0.5,
      pwm = 0,
      sem = 1,
      polos = 2,
    } = o,
    { sr } = c,
    N = Math.ceil((s + rel) * sr),
    est = n > 1 && ancho > 0,
    m = est ? dos(N) : mono(N),
    r = azar(sem * 131 + ((f * 7) | 0)),
    P = new Float64Array(n),
    K = new Float64Array(n),
    gl = new Float64Array(n),
    gr = new Float64Array(n),
    cuad = onda !== 'sierra',
    F = [new Filtro(sr), new Filtro(sr), new Filtro(sr), new Filtro(sr)],
    H = [new Filtro(sr, hp || 20), new Filtro(sr, hp || 20)],
    kn = 1 / Math.sqrt(n);
  for (let k = 0; k < n; k++) {
    const x = n > 1 ? (k / (n - 1)) * 2 - 1 : 0,
      pan = 0.5 + 0.5 * ancho * (k % 2 ? x : -x);
    P[k] = n > 1 ? 0.5 + 0.5 * r() : 0;
    K[k] = 2 ** ((x * det) / 1200);
    gl[k] = kn * (est ? Math.cos((pan * Math.PI) / 2) * 1.2 : 1);
    gr[k] = kn * (est ? Math.sin((pan * Math.PI) / 2) * 1.2 : 1);
  }
  const amp = (t) => {
    let e = t < a ? t / a : sos + (1 - sos) * Math.exp(-(t - a) / d);
    if (t > s) e *= Math.exp((-4 * (t - s)) / rel) * Math.max(0, 1 - (t - s) / rel);
    return e;
  };
  let ps = 0,
    e0 = 0;
  for (let i = 0; i < N; i += 16) {
    const t = i / sr,
      fin = Math.min(i + 16, N),
      e1 = amp(fin / sr),
      de = (e1 - e0) / (fin - i),
      fr =
        ((f * (desl ? 2 ** ((desl / 12) * Math.exp(-t / tdesl)) : 1)) / sr) *
        (vib ? 1 + vib * 0.01 * Math.sin(TAU * 5.6 * t) * Math.min(1, t / 0.25) : 1),
      w = pwm ? pw + pwm * Math.sin(TAU * 0.9 * t + sem) : pw,
      co = corte * 2 ** (env * Math.exp(-t / dec));
    for (const x of F) x.pon(co, q);
    for (let j = i; j < fin; j++) {
      let l = 0,
        rr = 0;
      for (let k = 0; k < n; k++) {
        const dp = fr * K[k];
        let p = P[k] + dp;
        if (p >= 1) p -= 1;
        P[k] = p;
        let y = sierra(p, dp);
        if (cuad) y = (y - sierra(p + w >= 1 ? p + w - 1 : p + w, dp)) * 0.8;
        l += y * gl[k];
        if (est) rr += y * gr[k];
      }
      if (sub) {
        ps += fr * 0.5;
        if (ps >= 1) ps -= 1;
        const y = Math.sin(TAU * ps) * sub;
        l += y;
        rr += y;
      }
      e0 += de;
      l = F[0].bajo(l);
      if (polos > 2) l = F[1].bajo(l);
      m.l[j] = (hp ? H[0].alto(l) : l) * e0;
      if (est) {
        rr = F[2].bajo(rr);
        if (polos > 2) rr = F[3].bajo(rr);
        m.r[j] = (hp ? H[1].alto(rr) : rr) * e0;
      }
    }
    e0 = e1;
  }
  return m;
}
/** Junta varias muestras, por ejemplo las notas de un acorde. */
function junta(l, v = 1 / Math.sqrt(l.length)) {
  const m = dos(Math.max(...l.map((x) => x.l.length)));
  for (const x of l)
    for (let i = 0; i < x.l.length; i++) {
      m.l[i] += x.l[i] * v;
      m.r[i] += x.r[i] * v;
    }
  return m;
}
/** Formantes: lo que distingue una vocal de otra. */
const VOCAL = {
  a: [
    [720, 1, 7],
    [1180, 0.6, 9],
    [2700, 0.3, 11],
  ],
  o: [
    [430, 1, 7],
    [820, 0.5, 9],
    [2700, 0.16, 11],
  ],
  u: [
    [330, 1, 6],
    [760, 0.35, 9],
    [2350, 0.12, 11],
  ],
};
/** Coro: sierras desafinadas que pasan por una boca. */
function coro(c, f, s, { vocal = 'o', a = 0.12, rel = 0.35, aire = 0.05, sem = 1 } = {}) {
  const m = voz(c, f, s, { n: 6, det: 17, a, d: 1, sos: 1, rel, vib: 0.7, sem }),
    r = azar(sem + 40);
  for (const l of [m.l, m.r]) {
    const B = VOCAL[vocal].map(([h, , q]) => new Filtro(c.sr, h, q));
    for (let i = 0; i < l.length; i++) {
      const x = l[i] + r() * aire * Math.min(1, i / (a * c.sr)) * (l[i] === 0 ? 0 : 1);
      let y = x * 0.06;
      for (let k = 0; k < 3; k++) y += B[k].banda(x) * VOCAL[vocal][k][1];
      l[i] = y;
    }
  }
  return m;
}
/** Voz de robot que dice «fum»: soplo, vocal y boca cerrada. */
function fum(c, f, s, { sem = 1 } = {}) {
  const { sr } = c,
    n = (s * sr) | 0,
    m = dos(n),
    r = azar(sem + 90);
  for (const [k, l] of [m.l, m.r].entries()) {
    const B = VOCAL.u.map(([h, , q]) => new Filtro(sr, h * 1.12, q)),
      S = new Filtro(sr, 2600, 0.8),
      M = new Filtro(sr, 260, 1.2),
      N = new Filtro(sr, 1050, 6);
    let p = 0,
      p2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr,
        w = (f * (k ? 1.006 : 0.994)) / sr;
      if ((p += w) >= 1) p -= 1;
      if ((p2 += w * 0.5) >= 1) p2 -= 1;
      const x = sierra(p, w) + 0.6 * sierra(p2, w * 0.5),
        vo = Math.min(1, Math.max(0, (t - 0.045) / 0.02)),
        ce = Math.min(1, Math.max(0, (t - s * 0.52) / 0.05));
      let u = 0;
      for (let j = 0; j < 3; j++) u += B[j].banda(x) * VOCAL.u[j][1] * (j ? 1.7 : 1);
      const mm = M.bajo(x) * 0.8 + N.banda(x) * 0.12,
        ff = S.alto(r()) * (t < 0.05 ? Math.min(1, t / 0.012) : Math.exp(-(t - 0.05) / 0.014)) * 0.4;
      l[i] = Math.tanh((ff + (u * (1 - ce) + mm * ce) * vo) * 2.6) * Math.min(1, (n - i) / (0.05 * sr));
    }
  }
  return m;
}

/**
 * Lo ya hecho se guarda en `c.hecho`: una melodía repite muchas veces la misma nota, y calcularla es lo que cuesta.
 * Por eso nadie toca una muestra después de recibirla.
 */
const una = (f) =>
  function (c, ...o) {
    const k = f.name + JSON.stringify(o);
    let m = c.hecho.get(k);
    if (!m) c.hecho.set(k, (m = f(c, ...o)));
    return m;
  };

/* ── pistas ── */

/** Un trozo de canción que se repite sin costura: lo que se sale por el final entra por el principio. */
class Pista {
  constructor(c, compases, canales = 2) {
    this.c = c;
    this.compases = compases;
    this.n = c.com * compases;
    this.L = new Float32Array(this.n);
    this.R = canales === 2 ? new Float32Array(this.n) : this.L;
  }
  /** Muestra en la que cae un paso, contando desde el principio. */
  en(paso) {
    return Math.round((paso * this.c.com) / this.c.pc);
  }
  pon(m, i, v = 1, pan = 0) {
    const { n, L, R } = this,
      est = R !== L,
      a = est ? v * Math.min(1, 1 - pan) : m.l === m.r ? v : v / 2,
      b = v * Math.min(1, 1 + pan);
    i = ((i % n) + n) % n;
    for (let k = 0; k < m.l.length; k++) {
      if (est) {
        L[i] += m.l[k] * a;
        R[i] += m.r[k] * b;
      } else L[i] += m.l === m.r ? m.l[k] * a : (m.l[k] + m.r[k]) * a;
      if (++i === n) i = 0;
    }
    return this;
  }
  /** Reparte un patrón de percusión y lo repite hasta el final. X fuerte, x normal, o flojo, - casi nada. */
  toca(patron, f) {
    const p = patron.replace(/[\s|]/g, ''),
      T = this.compases * this.c.pc;
    for (let k = 0; k < T; k++) {
      const v = { X: 1, x: 0.76, o: 0.5, '-': 0.28 }[p[k % p.length]];
      if (v) f(this.en(k), v, k);
    }
    return this;
  }
  suma(o, v = 1) {
    for (let i = 0; i < this.n; i++) {
      this.L[i] += o.L[i % o.n] * v;
      if (this.R !== this.L) this.R[i] += o.R[i % o.n] * v;
    }
    return this;
  }
  copia() {
    const p = new Pista(this.c, this.compases, this.R === this.L ? 1 : 2);
    p.L.set(this.L);
    if (p.R !== p.L) p.R.set(this.R);
    return p;
  }
  /** Los canales que hay de verdad: uno si es mono. */
  get can() {
    return this.R === this.L ? [this.L] : [this.L, this.R];
  }
  /**
   * `corta`: 'bajo', 'alto' o 'banda'. `f` puede ser una función del punto de la pista, de 0 a 1.
   * Antes de escribir da un repaso al final: así la cola ya está al principio y no se nota la vuelta.
   */
  filtra(corta, f, q = 0.7, veces = 1) {
    const fija = typeof f === 'number',
      { n } = this;
    for (; veces-- > 0;)
      for (const l of this.can) {
        const F = new Filtro(this.c.sr, fija ? f : f(0), q);
        for (let i = Math.max(0, n - 9000); i < n; i++) F[corta](l[i]);
        for (let i = 0; i < n; i += 32) {
          if (!fija) F.pon(f(i / n), q);
          const m = Math.min(n, i + 32);
          for (let j = i; j < m; j++) l[j] = F[corta](l[j]);
        }
      }
    return this;
  }
  /** Distorsión. Trabaja con la primitiva de la curva, y así no llena los agudos de basura. */
  satura(g) {
    for (const l of this.can) {
      let a = l[this.n - 1] * g,
        A = Math.sqrt(1 + a * a);
      for (let i = 0; i < this.n; i++) {
        const b = l[i] * g,
          B = Math.sqrt(1 + b * b),
          d = b - a;
        l[i] = d > 1e-3 || d < -1e-3 ? (B - A) / d : (a + b) / (A + B);
        a = b;
        A = B;
      }
    }
    return this;
  }
  /** Se agacha con cada golpe del patrón. Es lo que hace respirar a la música de baile. */
  bombea(patron, prof = 0.8, s = 0.16) {
    const p = patron.replace(/[\s|]/g, ''),
      { com, pc, sr } = this.c,
      T = p.length,
      g = new Float32Array(Math.round((com * T) / pc)).fill(1);
    for (let k = 0; k < T; k++)
      if (p[k] === 'X' || p[k] === 'x') {
        const i0 = this.en(k),
          n = (s * 2.2 * sr) | 0;
        for (let i = -60; i < n; i++) {
          const e = i < 0 ? 1 + i / 60 : Math.exp(-((i / (s * sr)) ** 2)),
            j = (i0 + i + g.length) % g.length;
          g[j] = Math.min(g[j], 1 - prof * e);
        }
      }
    for (let i = 0; i < this.n; i++) {
      this.L[i] *= g[i % g.length];
      if (this.R !== this.L) this.R[i] *= g[i % g.length];
    }
    return this;
  }
  /** Eco que rebota de un lado a otro, cada `pasos`. */
  eco(pasos, fb = 0.45, mez = 0.35, { grave = 350, agudo = 4500, seco = 1 } = {}) {
    const { sr } = this.c,
      n = this.n,
      d = this.en(pasos),
      a = new Float32Array(d),
      b = new Float32Array(d),
      G = [new Filtro(sr, grave), new Filtro(sr, grave)],
      B = [new Filtro(sr, agudo), new Filtro(sr, agudo)],
      wl = new Float32Array(n),
      wr = new Float32Array(n);
    let j = 0;
    for (let i = -Math.min(n, d * 10); i < n; i++) {
      const k = (i + n) % n,
        x = a[j],
        y = b[j];
      a[j] = B[0].bajo(G[0].alto((this.L[k] + this.R[k]) * 0.5 + y * fb));
      b[j] = B[1].bajo(G[1].alto(x));
      if (++j === d) j = 0;
      if (i >= 0) {
        wl[i] = x;
        wr[i] = y;
      }
    }
    return this.moja(wl, wr, mez, seco);
  }
  /** Sala: ocho ecos que se alimentan entre sí. `rt`, segundos que tarda en apagarse. Va a media resolución: no tiene agudos que perder. */
  sala(mez = 0.25, rt = 1.4, { tam = 1, agudo = 6500, grave = 260, seco = 1 } = {}) {
    const { L, R, n } = this,
      sr = this.c.sr / 2,
      N = n >> 1,
      ls = Int32Array.from([1499, 1789, 2081, 2399, 2741, 3089, 3449, 3823], (x) => Math.round((x * tam * sr) / 48000)),
      D = Array.from(ls, (x) => new Float32Array(x)),
      g = Float64Array.from(ls, (x) => 10 ** ((-3 * x) / (rt * sr))),
      J = new Int32Array(8),
      lp = new Float64Array(8),
      ka = 1 - Math.exp((-TAU * Math.min(agudo, sr * 0.4)) / sr),
      H = new Filtro(sr, grave),
      as = [142, 379, 107, 277].map((x) => new Float32Array(Math.round((x * sr) / 48000))),
      ja = new Int32Array(4),
      wl = new Float32Array(n),
      wr = new Float32Array(n);
    let a = 0,
      b = 0;
    for (let i = -Math.min(N, (rt * sr) | 0); i < N; i++) {
      const k = 2 * (i < 0 ? i + N : i);
      let x = H.alto((L[k] + R[k] + L[k + 1] + R[k + 1]) * 0.25);
      for (let q = 0; q < 4; q++) {
        const d = as[q],
          y = d[ja[q]],
          v = x + y * 0.62;
        d[ja[q]] = v;
        x = y - v * 0.62;
        if (++ja[q] === d.length) ja[q] = 0;
      }
      let s = 0;
      for (let q = 0; q < 8; q++) s += lp[q] += (D[q][J[q]] * g[q] - lp[q]) * ka;
      s *= 0.25;
      for (let q = 0; q < 8; q++) {
        D[q][J[q]] = (q & 1 ? -x : x) * 0.5 + lp[q] - s;
        if (++J[q] === ls[q]) J[q] = 0;
      }
      const l = lp[0] - lp[2] + lp[4] - lp[6],
        r = lp[1] - lp[3] + lp[5] - lp[7];
      if (i >= 0) {
        wl[k] = (a + l) / 2;
        wl[k + 1] = l;
        wr[k] = (b + r) / 2;
        wr[k + 1] = r;
      }
      a = l;
      b = r;
    }
    return this.moja(wl, wr, mez, seco);
  }
  moja(wl, wr, mez, seco) {
    for (let i = 0; i < this.n; i++)
      if (this.R === this.L) this.L[i] = this.L[i] * seco + (wl[i] + wr[i]) * 0.5 * mez;
      else {
        this.L[i] = this.L[i] * seco + wl[i] * mez;
        this.R[i] = this.R[i] * seco + wr[i] * mez;
      }
    return this;
  }
  /** Volumen que se oye, en decibelios: los graves pesan menos y los agudos, más. Los silencios no cuentan. */
  volumen() {
    const { sr } = this.c,
      t = (sr * 0.2) | 0,
      e = [];
    for (const l of this.can) {
      const H = new Filtro(sr, 60, 0.5),
        S = new Filtro(sr, 1500, 0.7);
      let s = 0;
      for (let i = 0, k = 0; i < this.n; i++) {
        const x = H.alto(l[i]),
          y = x + 0.58 * S.alto(x);
        s += y * y;
        if ((i + 1) % t === 0 || i === this.n - 1) {
          e[k] = (e[k++] || 0) + s / t;
          s = 0;
        }
      }
    }
    if (this.R === this.L) for (let k = 0; k < e.length; k++) e[k] *= 2;
    const m = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length),
      u = m(e) * 0.1;
    return 10 * Math.log10(m(e.filter((x) => x > u)) + 1e-12);
  }
}

/**
 * Línea de una sola voz que no se corta entre notas: bajos ácidos y graves que gruñen.
 * `notas`: [{ i, n, f, v, liga }]; con `liga`, resbala desde la anterior sin volver a atacar.
 * `barre(x)`: cuánto se abre el filtro (en octavas) en cada punto de la pista, de 0 a 1.
 */
function linea(p, notas, o = {}) {
  const {
      onda = 'sierra',
      n = 1,
      det = 0,
      corte = 300,
      env = 3,
      dec = 0.18,
      reso = 0.8,
      ac = 1,
      barre,
      sub = 0,
      desl = 0.03,
      rel = 0.012,
      empuje = 1,
    } = o,
    { sr } = p.c,
    N = p.n,
    P = Float64Array.from({ length: n }, (_, k) => (k * 0.37) % 1),
    K = Float64Array.from({ length: n }, (_, k) => 2 ** (((n > 1 ? (k / (n - 1)) * 2 - 1 : 0) * det) / 1200)),
    kd = 1 - Math.exp(-1 / (desl * sr)),
    kn = 1 / Math.sqrt(n),
    cuad = onda !== 'sierra',
    ka = 1 - Math.exp(-1 / (0.0012 * sr)),
    kr0 = 1 - Math.exp(-1 / (rel * sr)),
    kf = [dec, dec * 0.6].map((x) => Math.exp(-1 / (x * sr))),
    L = p.L;
  let f = notas[0].f,
    q = null,
    ei = 0,
    fil = 0,
    a = 0,
    v = 0,
    dv = 1,
    s1 = 0,
    s2 = 0,
    s3 = 0,
    s4 = 0,
    ps = 0,
    G = 0,
    kr = 0,
    Gi = 1;
  /* la primera vuelta solo es el final: deja el filtro como tiene que estar al empezar */
  for (let v2 = 0; v2 < 2; v2++) {
    const i0 = v2 ? 0 : Math.max(0, N - sr);
    let e = notas.findIndex((x) => x.i >= i0);
    for (let i = i0; i < N; i++) {
      const nu = notas[e];
      if (nu?.i === i) {
        e++;
        if (!nu.liga) {
          fil = 1;
          dv = kf[nu.v > 0.9 ? 1 : 0];
          if (a < 0.01) f = nu.f;
        }
        q = nu;
        ei = 0;
      }
      if (q && ei++ > q.n) q = null;
      f += ((q ? q.f : f) - f) * (q?.liga ? kd : 1);
      fil *= dv;
      v += ((q ? q.v : v) - v) * 0.01;
      a += q ? (1 - a) * ka : -a * kr0;
      if (i % 8 === 0) {
        const co = corte * 2 ** (env * fil * (0.55 + 0.45 * v * ac) + (barre ? barre(i / N) : 0)),
          g = Math.tan((Math.PI * Math.min(co, sr * 0.42)) / sr);
        G = g / (1 + g);
        Gi = 1 / (1 + g);
        kr = 4 * Math.min(0.98, reso * (0.85 + 0.15 * v));
      }
      let x = 0;
      for (let k = 0; k < n; k++) {
        const dp = (f * K[k]) / sr;
        let y = P[k] + dp;
        if (y >= 1) y -= 1;
        P[k] = y;
        let w = sierra(y, dp);
        if (cuad) w = (w - sierra(y >= 0.5 ? y - 0.5 : y + 0.5, dp)) * 0.8;
        x += w * kn;
      }
      /* escalera de cuatro polos: la realimentación se resuelve de una vez, sin el retraso que la desafina */
      const S = Gi * (G * (G * (G * s1 + s2) + s3) + s4),
        u = tope(((x * (1 + kr * 0.35) - kr * S) / (1 + kr * G * G * G * G)) * empuje);
      let y = u,
        w = (y - s1) * G;
      y = w + s1;
      s1 = y + w;
      w = (y - s2) * G;
      y = w + s2;
      s2 = y + w;
      w = (y - s3) * G;
      y = w + s3;
      s3 = y + w;
      w = (y - s4) * G;
      y = w + s4;
      s4 = y + w;
      if (sub) {
        if ((ps += (f * sub) / sr) >= 1) ps -= 1;
        y = y * 0.7 + Math.sin(TAU * ps) * 0.75;
      }
      if (v2) L[i] += y * a * (0.5 + 0.5 * v);
    }
  }
  if (p.R !== p.L) p.R.set(p.L);
  return p;
}

const [bombo_, caja_, cascabel_, coro_, fum_, golpe_, metal_, palmada_, voz_] = [
  bombo,
  caja,
  cascabel,
  coro,
  fum,
  golpe,
  metal,
  palmada,
  voz,
].map(una);

export {
  Filtro,
  Pista,
  bombo_ as bombo,
  caja_ as caja,
  cascabel_ as cascabel,
  coro_ as coro,
  fum_ as fum,
  golpe_ as golpe,
  hz,
  impacto,
  junta,
  linea,
  metal_ as metal,
  palmada_ as palmada,
  voz_ as voz,
};
