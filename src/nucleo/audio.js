/** Sonido sintetizado: no hay archivos de audio. `A.fil` y `A.filM` son los filtros que ahogan los efectos y la música con el tiempo lento. */
import { G, OP, hayDOM, lerp, mem, rnd } from './util.js';

/** `on`: ya se ha tocado algo. Hasta entonces el navegador no deja sonar, y lo que se pidiera saldría todo junto después. */
const A = {
  on: false,
  ctx: null,
  sal: null,
  eco: null,
  rui: null,
  vie: null,
  fil: null,
  mus: null,
  filM: null,
  mudo: mem.get('mudo', false),
};
/** La música, por debajo de los efectos: los avisos tienen que oírse. */
const MEZCLA = 0.52;
/** Monta la mesa de sonido. Abrir la tarjeta lleva un cuarto de segundo: se hace con la pantalla aún en negro, no al primer clic. */
function afina() {
  if (hayDOM && !A.ctx) {
    try {
      A.ctx = new AudioContext();
    } catch {
      return;
    }
    const c = A.ctx,
      k = c.createDynamicsCompressor();
    k.threshold.value = -14;
    k.connect(c.destination);
    A.sal = c.createGain();
    A.fil = c.createBiquadFilter();
    A.fil.type = 'lowpass';
    A.fil.frequency.value = 18000;
    A.fil.Q.value = 0.6;
    A.sal.connect(A.fil).connect(k);
    /* la música va aparte: si pasara por el compresor, cada bombo bajaría los disparos */
    A.mus = c.createGain();
    A.filM = c.createBiquadFilter();
    A.filM.type = 'lowpass';
    A.filM.frequency.value = 18000;
    A.mus.connect(A.filM).connect(c.destination);
    volumen();
    const cv = c.createConvolver(),
      n = (c.sampleRate * 1.6) | 0,
      b = c.createBuffer(2, n, c.sampleRate);
    for (let q = 0; q < 2; q++) {
      const d = b.getChannelData(q);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    cv.buffer = b;
    A.eco = c.createGain();
    A.eco.gain.value = 0.5;
    A.eco.connect(cv).connect(A.sal);
    A.rui = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = A.rui.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(),
      f = c.createBiquadFilter();
    A.vie = c.createGain();
    s.buffer = A.rui;
    s.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 0.6;
    A.vie.gain.value = 0;
    s.connect(f).connect(A.vie).connect(A.sal);
    s.start();
  }
}
const volMus = () => (A.mudo ? 0 : OP.vol * OP.mus * MEZCLA);
/** Pone los volúmenes elegidos. */
function volumen() {
  if (!A.ctx) return;
  A.sal.gain.value = A.mudo ? 0 : OP.vol;
  A.mus.gain.cancelScheduledValues(0);
  A.mus.gain.value = volMus();
}
/** La música se agacha un momento para que se oiga un aviso. El aviso, además, tiene sitio aunque haya mucho ruido. */
function aparta(k = 0.6, s = 0.3) {
  if (!A.on || A.mudo) return;
  sitio();
  const g = A.mus.gain,
    t = A.ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(volMus() * k, t, 0.012);
  g.setTargetAtTime(volMus(), t + s, 0.12);
}
/** Da paso al sonido. Solo vale desde un clic o una tecla. */
function audio() {
  afina();
  if (!A.ctx) return;
  A.on = true;
  if (A.ctx.state === 'suspended') A.ctx.resume();
}
/**
 * Cuántas voces nuevas caben: `ritmo` por segundo, con `margen` para los momentos de lío. El último tercio se guarda para las fuertes y para
 * los avisos (`aparta`). Más de eso ya es ruido, y cada una cuesta dos veces: al crearla y en el hilo del sonido, que si no llega se corta.
 */
const VOZ = { ritmo: 200, margen: 48, fuerte: 0.15 };
let hueco = VOZ.margen,
  tV = 0;
const cabe = (v) => {
  const t = A.ctx.currentTime;
  hueco = t < tV ? VOZ.margen : Math.min(VOZ.margen, hueco + (t - tV) * VOZ.ritmo);
  tV = t;
  if (hueco < (v < VOZ.fuerte ? VOZ.margen / 3 : 1)) return false;
  hueco--;
  return true;
};
/** Asegura sitio para ocho voces flojas: lo que hay que oír sí o sí. */
const sitio = () => (hueco = Math.max(hueco, VOZ.margen / 3 + 8));
/** Envíos a la reverberación: uno por nivel, y lo comparten todas las voces. */
const ECOS = new Map();
const eco = (e) => {
  let g = ECOS.get(e);
  if (g?.context !== A.ctx) {
    g = A.ctx.createGain();
    g.gain.value = e;
    g.connect(A.eco);
    ECOS.set(e, g);
  }
  return g;
};
const ton = (f, d, v, tipo = 'sine', f2 = 0, t0 = 0, e = 0.2) => {
  if (!A.on || A.mudo || !cabe(v)) return;
  const t = A.ctx.currentTime + t0,
    o = A.ctx.createOscillator(),
    g = A.ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0004, t + d);
  o.connect(g);
  g.connect(A.sal);
  if (e) g.connect(eco(e));
  o.start(t);
  o.stop(t + d + 0.02);
};
const rui = (d, v, f, tipo = 'bandpass', f2 = 0, t0 = 0, e = 0.15, q = 1) => {
  if (!A.on || A.mudo || !cabe(v)) return;
  const t = A.ctx.currentTime + t0,
    s = A.ctx.createBufferSource(),
    b = A.ctx.createBiquadFilter(),
    g = A.ctx.createGain();
  s.buffer = A.rui;
  s.playbackRate.value = rnd(0.9, 1.12);
  b.type = tipo;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0004, t + d);
  s.connect(b).connect(g);
  g.connect(A.sal);
  if (e) g.connect(eco(e));
  s.start(t, rnd(1.4));
  s.stop(t + d + 0.02);
};
/** Ahoga o abre el sonido (0 = normal, 1 = tiempo lento). `m`: la música, si va por su cuenta. */
const ahoga = (k, m = k) => {
  if (!A.fil) return;
  A.fil.frequency.setTargetAtTime(lerp(18000, 520, Math.pow(k, 0.5)), A.ctx.currentTime, 0.05);
  A.filM.frequency.setTargetAtTime(lerp(18000, 520, Math.pow(m, 0.5)), A.ctx.currentTime, 0.05);
};
const S = {
  paso(v = 1) {
    /* la nieve cruje; lo duro suena seco y la hierba y la arena, sordo */
    if (G.pisa === 'duro') {
      rui(0.04, 0.1 * v, rnd(1500, 2100), 'bandpass', 700, 0, 0.05);
      return ton(rnd(150, 180), 0.05, 0.07 * v, 'sine', 80);
    }
    if (G.pisa === 'blando') return rui(0.1, 0.13 * v, rnd(420, 620), 'lowpass', 180, 0, 0.05);
    rui(0.09, 0.13 * v, rnd(700, 1000), 'lowpass', 240, 0, 0.05);
    rui(0.05, 0.05 * v, rnd(2600, 3600), 'bandpass', 0, 0.012, 0);
  },
  finta() {
    rui(0.2, 0.17, 420, 'bandpass', 2100);
  },
  lanza() {
    rui(0.16, 0.16, 900, 'bandpass', 3400);
    ton(500, 0.1, 0.03, 'triangle', 900);
  },
  golpe() {
    rui(0.09, 0.34, 1500, 'lowpass', 300);
    ton(150, 0.16, 0.34, 'sine', 46);
    ton(900, 0.05, 0.05, 'square', 300);
  },
  patada() {
    rui(0.12, 0.3, 800, 'lowpass', 160);
    ton(110, 0.2, 0.36, 'sine', 38);
  },
  /** Una oca. `e`: lo enfadada que está, de 0 a 4: cuanto más, más agudo. */
  grazna(e = 0) {
    const f = 270 * (1 + 0.14 * e) * rnd(0.94, 1.07);
    ton(f, 0.07, 0.07, 'sawtooth', f * 1.5, 0, 0.1);
    ton(f * 1.55, 0.17, 0.09, 'sawtooth', f * 1.12, 0.055, 0.15);
    rui(0.16, 0.1, 1250 + 160 * e, 'bandpass', 850, 0.05, 0.15, 5);
  },
  pica(e = 0) {
    ton((620 + 130 * e) * rnd(0.92, 1.08), 0.035, 0.045, 'square', 300, 0, 0);
    rui(0.03, 0.08 + 0.015 * e, 2300, 'bandpass', 1100, 0, 0);
  },
  aletea() {
    for (let i = 0; i < 5; i++) rui(0.07, 0.2 - 0.025 * i, 620, 'lowpass', 180, i * 0.085, 0.1);
  },
  garrota() {
    rui(0.2, 0.22, 500, 'bandpass', 1500, 0, 0.1, 1.4);
    ton(150, 0.14, 0.12, 'triangle', 70, 0.08);
  },
  /** Con dos dedos no: con el silbato. */
  silbido() {
    aparta(0.6, 0.35);
    ton(2050, 0.1, 0.1, 'sine', 2750);
    ton(2750, 0.36, 0.12, 'sine', 2350, 0.12, 0.5);
    ton(2790, 0.34, 0.05, 'square', 2390, 0.12, 0.3);
    rui(0.4, 0.06, 2900, 'bandpass', 2500, 0.05, 0.3, 6);
  },
  clava() {
    rui(0.05, 0.22, 2400, 'bandpass');
    ton(330, 0.09, 0.12, 'triangle', 180);
  },
  rebota() {
    ton(1900, 0.12, 0.08, 'triangle', 900, 0, 0.6);
    rui(0.04, 0.2, 4200);
  },
  madera(v = 1) {
    for (let i = 0; i < 4; i++) {
      rui(0.05, 0.2 * v, rnd(700, 2200), 'bandpass', 300, i * 0.022, 0.2, 2);
    }
    ton(130, 0.12, 0.2 * v, 'triangle', 60);
  },
  cristal() {
    for (let i = 0; i < 5; i++) ton(rnd(2200, 5200), rnd(0.08, 0.25), 0.035, 'sine', 0, i * 0.014, 0.5);
    rui(0.12, 0.16, 5000, 'highpass');
  },
  baja() {
    ton(1318, 0.5, 0.06, 'sine', 0, 0, 0.9);
    ton(1976, 0.6, 0.045, 'sine', 0, 0.05, 0.9);
    ton(2663, 0.4, 0.02, 'sine', 0, 0.05, 0.9);
  },
  disparo(v = 1) {
    rui(0.14, 0.22 * v, 900, 'lowpass', 160);
    ton(190, 0.16, 0.16 * v, 'sawtooth', 50);
  },
  carga(v = 1) {
    if (v > 0.4) aparta(0.62, 0.35);
    ton(260, 0.4, 0.075 * v, 'sawtooth', 760);
  },
  boom(v = 1) {
    aparta(1 - 0.6 * Math.min(1, v), 0.25);
    ton(95, 0.8, 0.6 * v, 'sine', 26, 0, 0.6);
    rui(0.7, 0.5 * v, 1400, 'lowpass', 70, 0, 0.7);
    rui(0.12, 0.25 * v, 4000, 'highpass');
  },
  petardo() {
    for (let i = 0; i < 9; i++) rui(0.05, rnd(0.08, 0.2), rnd(1500, 5000), 'bandpass', 0, rnd(0.05, 0.7), 0.5);
  },
  dano() {
    ton(140, 0.3, 0.3, 'sawtooth', 45);
    rui(0.2, 0.25, 500, 'lowpass');
  },
  coge() {
    ton(620, 0.07, 0.07, 'triangle');
    ton(930, 0.1, 0.07, 'triangle', 0, 0.05);
  },
  meta() {
    sitio();
    [523, 784, 1046, 1568].forEach((f, i) => ton(f, 0.6, 0.07, 'triangle', 0, i * 0.08, 0.8));
  },
  falla() {
    sitio();
    [330, 262, 196, 131].forEach((f, i) => ton(f, 0.5, 0.09, 'sawtooth', 0, i * 0.12, 0.5));
  },
  radio() {
    rui(0.12, 0.09, 2600, 'bandpass', 0, 0, 0, 4);
    ton(1750, 0.05, 0.03, 'square', 0, 0.02, 0);
  },
  voz(g) {
    ton(g * rnd(0.85, 1.2), rnd(0.05, 0.09), 0.045, 'sawtooth', g * rnd(0.7, 1), 0, 0.12);
    rui(0.05, 0.018, g * 9);
  },
  alerta() {
    aparta(0.5, 0.3);
    ton(880, 0.09, 0.12, 'square');
    ton(1175, 0.14, 0.12, 'square', 0, 0.09);
  },
  duda() {
    aparta(0.6, 0.2);
    ton(520, 0.12, 0.13, 'triangle', 640);
  },
  lentoSi() {
    ton(520, 1.1, 0.2, 'sine', 58, 0, 0.8);
    ton(1040, 0.9, 0.05, 'triangle', 90, 0, 0.8);
    rui(0.7, 0.12, 2400, 'bandpass', 160);
  },
  lentoNo() {
    ton(70, 0.45, 0.16, 'sine', 460, 0, 0.6);
    rui(0.4, 0.1, 200, 'bandpass', 3000);
  },
  tictac(a) {
    ton(a ? 1500 : 1150, 0.035, 0.17, 'square', 0, 0, 0.5);
  },
  lleno() {
    ton(1046, 0.3, 0.04, 'sine', 0, 0, 0.8);
    ton(1568, 0.4, 0.035, 'sine', 0, 0.07, 0.8);
  },
  tic() {
    ton(420, 0.05, 0.06, 'square', 300, 0, 0);
  },
  gancho() {
    rui(0.22, 0.2, 700, 'bandpass', 2600, 0, 0.1, 2);
    rui(0.1, 0.12, 300, 'lowpass', 900);
  },
  engancha(g) {
    rui(0.05, 0.32, 1900, 'bandpass');
    for (let i = 0; i < 5; i++) rui(0.03, 0.1, rnd(500, 900), 'bandpass', 0, 0.03 + i * 0.022, 0.05, 8);
    ton(g ? 90 : 140, 0.22, 0.26, 'triangle', g ? 190 : 420, 0.02);
  },
  cascabel(v = 1) {
    for (let i = 0; i < 6; i++) ton(rnd(3000, 4600), 0.12, 0.05 * v, 'triangle', 0, i * 0.055, 0.6);
  },
  muelle() {
    ton(140, 0.5, 0.3, 'triangle', 900);
    ton(280, 0.4, 0.12, 'square', 1500, 0.03);
  },
  silba(v = 1) {
    if (v > 0.4) aparta(0.62, 0.5);
    ton(1500, 0.7, 0.085 * v, 'sine', 420, 0, 0.3);
  },
  /** Tres notas que suben: el villancico pasa de uno a otro. */
  notas() {
    for (let i = 0; i < 3; i++) ton(880 * Math.pow(1.2, i), 0.14, 0.05, 'triangle', 0, i * 0.05);
  },
  /** Cardo sale de la cúpula, y vuelve a entrar. */
  fuera() {
    aparta(0.6, 0.4);
    ton(330, 0.5, 0.16, 'sawtooth', 82, 0, 0.5);
    ton(660, 0.4, 0.05, 'triangle', 165, 0.02, 0.5);
  },
  dentro() {
    ton(196, 0.26, 0.12, 'triangle', 392, 0, 0.4);
    ton(587, 0.3, 0.06, 'sine', 0, 0.12, 0.6);
  },
  /** Remate con gracia: dos notas, más arriba cuanto más larga es la racha. */
  remate(n = 1) {
    const f = 784 * Math.pow(1.189, n - 1);
    ton(f, 0.16, 0.08, 'triangle', 0, 0.03, 0.4);
    ton(f * 1.5, 0.26, 0.08, 'triangle', 0, 0.1, 0.5);
  },
  /* ── Skup ── */
  escupe() {
    rui(0.12, 0.2, 700, 'bandpass', 2400, 0, 0.1, 3);
    ton(330, 0.13, 0.12, 'sine', 110);
  },
  plof() {
    rui(0.16, 0.24, 1000, 'lowpass', 180);
    ton(230, 0.15, 0.16, 'sine', 64);
    ton(520, 0.06, 0.05, 'sine', 900, 0.05);
  },
  pedo() {
    const f = rnd(74, 104);
    for (let i = 0; i < 9; i++) ton(f * rnd(0.88, 1.14), 0.055, 0.17, 'sawtooth', f * 0.7, i * 0.038 + rnd(0.008), 0.08);
    rui(0.36, 0.09, 420, 'lowpass', 140);
  },
  hincha() {
    ton(84, 1, 0.12, 'triangle', 250, 0, 0.1);
    rui(0.9, 0.05, 500, 'bandpass', 1300, 0, 0.05, 3);
  },
  croac(k = 1) {
    aparta(0.5, 0.35);
    for (let i = 0; i < 8; i++) ton(118 + i * 5, 0.05, 0.22 + 0.08 * k, 'sawtooth', 84, i * 0.026, 0.4);
    ton(150, 0.42, 0.26 + 0.1 * k, 'sawtooth', 320, 0.21, 0.6);
    ton(75, 0.5, 0.3, 'sine', 48, 0.2, 0.6);
    rui(0.4, 0.2, 900, 'bandpass', 2200, 0.2, 0.5, 2);
  },
  tos() {
    rui(0.06, 0.09, 1100, 'bandpass', 500, 0, 0.05, 2);
    rui(0.07, 0.08, 900, 'bandpass', 380, 0.09, 0.05, 2);
  },
  garra() {
    for (let i = 0; i < 3; i++) rui(0.09, 0.13, 3000 - i * 500, 'bandpass', 900, i * 0.02, 0.1, 3);
  },
  /** La lengua, de cerca. */
  relame() {
    rui(0.3, 0.16, 500, 'bandpass', 1700, 0, 0.1, 5);
    ton(180, 0.32, 0.12, 'sine', 640, 0.02);
    ton(1180, 0.12, 0.05, 'triangle', 1760, 0.24, 0.5);
  },
  /* ── Lord Chupón ── */
  aguja() {
    rui(0.05, 0.16, 5200, 'bandpass', 2600, 0, 0.06, 4);
    ton(1450, 0.06, 0.06, 'square', 520, 0, 0.05);
  },
  gruñe() {
    ton(92, 0.16, 0.12, 'sawtooth', 150, 0, 0.1);
  },
  /** `k`, de 0 a 1: lo que sangraba. */
  muerde(k = 0) {
    aparta(0.25, 0.75);
    rui(0.07, 0.34, 2600, 'bandpass', 700, 0, 0.1, 2);
    ton(190, 0.12, 0.26, 'square', 60, 0, 0.1);
    /* el trago */
    for (let i = 0; i < 2 + Math.round(3 * k); i++) ton(150 + 30 * i, 0.09, 0.13, 'sine', 330 + 40 * i, 0.09 + i * 0.075, 0.1);
  },
  desgarra() {
    for (let i = 0; i < 4; i++) rui(0.07, 0.16, 3400 - i * 600, 'bandpass', 900, i * 0.03, 0.12, 4);
  },
  /** Dos golpes. `k`: 1, cuando le salva la vida. */
  latido(k = 0) {
    aparta(0.5, 0.45);
    for (const t of k ? [0, 0.17, 0.62, 0.79] : [0, 0.17]) ton(66, 0.2, 0.5, 'sine', 38, t, 0.3);
  },
  banquete() {
    aparta(0.7, 0.35);
    ton(70, 0.7, 0.24, 'sawtooth', 240, 0, 0.4);
    rui(0.6, 0.22, 500, 'bandpass', 3600, 0.05, 0.4, 2);
    for (let i = 0; i < 3; i++) ton(330 * 1.26 ** i, 0.3, 0.07, 'square', 0, 0.12 + i * 0.07, 0.4);
  },
  sierra() {
    ton(230, 0.2, 0.12, 'sawtooth', 410, 0, 0.12);
    rui(0.2, 0.16, 3000, 'bandpass', 5200, 0, 0.12, 5);
  },
  cierra() {
    ton(260, 0.3, 0.12, 'sawtooth', 70, 0, 0.2);
    rui(0.08, 0.2, 700, 'lowpass', 200, 0.24);
  },
  /* ── Tragaperras ── */
  tira() {
    ton(2100, 0.05, 0.05, 'triangle', 1500, 0, 0.05);
    rui(0.05, 0.08, 2600, 'bandpass', 4200, 0, 0.03, 2);
  },
  /** Golpe en una chapa hueca. */
  chapa() {
    rui(0.16, 0.3, 900, 'bandpass', 300, 0, 0.1, 2);
    ton(150, 0.22, 0.2, 'triangle', 90, 0, 0.1);
  },
  /** Mugido. `v`: cuál de las tres vacas. */
  muu(v = 0) {
    const f = [124, 108, 140][v] || 124;
    ton(f * 0.8, 0.95, 0.16, 'sawtooth', f, 0, 0.3);
    ton(f * 1.6, 0.95, 0.05, 'triangle', f * 2, 0, 0.3);
    rui(0.7, 0.05, 420, 'bandpass', 700, 0.05, 0.2, 3);
  },
  /** Alarma de coche: dos notas que se turnan. */
  claxon(n) {
    for (const f of [n ? 466 : 392, n ? 587 : 494]) ton(f, 0.3, 0.05, 'square', 0, 0, 0.12);
  },
  tintin() {
    ton(2637, 0.09, 0.03, 'sine', 0, 0, 0.12);
    ton(3520, 0.07, 0.02, 'sine', 0, 0.05, 0.12);
  },
  /** `n`: las que lleva cogidas seguidas. Cada una, un tono más aguda. */
  coin(n = 0) {
    const f = 988 * 1.0595 ** Math.min(n, 14);
    ton(f, 0.06, 0.08, 'square', 0, 0, 0.1);
    ton(f * 1.335, 0.16, 0.08, 'square', 0, 0.055, 0.2);
  },
  /** `k`, de 0 a 1: lo llena que va la riñonera. */
  bolsazo(k = 1) {
    rui(0.16, 0.12 + 0.12 * k, 500, 'bandpass', 1900, 0, 0.1);
    for (let i = 0; i < 1 + Math.round(4 * k); i++) ton(1700 + rnd(1500), 0.07, 0.045, 'triangle', 0, 0.03 + i * 0.028, 0.15);
  },
  empuja(k = 0) {
    ton(k ? 110 : 170, 0.2, 0.26, 'triangle', k ? 620 : 480, 0, 0.1);
    rui(0.22, 0.24, 700, 'bandpass', 3200, 0, 0.12);
    ton(2349, 0.12, 0.05, 'triangle', 0, 0.02, 0.2);
  },
  /** Rebote sobre una moneda; `n`, cuánta carrerilla lleva. */
  bota(n = 1) {
    const f = 392 * 1.122 ** n;
    ton(f, 0.18, 0.16, 'triangle', f * 2, 0, 0.2);
    ton(f * 2, 0.14, 0.07, 'square', 0, 0.09, 0.3);
  },
  /** Suena a premio. */
  cobra(n = 6) {
    aparta(0.5, 0.5);
    for (let i = 0; i < Math.min(12, 3 + n); i++) ton(1319 * [1, 1.26, 1.5, 2][i % 4], 0.07, 0.06, 'square', 0, i * 0.045, 0.2);
  },
  hiela() {
    ton(1500, 0.12, 0.05, 'triangle', 700);
  },
};
/**
 * El mismo sonido muchas veces en el mismo instante no se distingue, y cada uno crea sus nodos: con veinte cohetes estallando a la vez se iba
 * medio fotograma. De cada uno, dos como mucho en `JUNTOS` segundos, salvo que el nuevo suene más fuerte.
 */
const JUNTOS = {
  grazna: 0.14,
  pica: 0.07,
  petardo: 0.12,
  notas: 0.12,
  boom: 0.06,
  hiela: 0.06,
  plof: 0.06,
  tos: 0.12,
  tintin: 0.05,
  otro: 0.03,
};
for (const k in S) {
  const f = S[k],
    d = JUNTOS[k] ?? JUNTOS.otro;
  let t = -1,
    n = 0,
    m = 0;
  S[k] = (v) => {
    if (!A.on || A.mudo) return;
    const a = A.ctx.currentTime,
      q = +(v ?? 1);
    if (a - t >= d || a < t) {
      t = a;
      n = m = 0;
    }
    if (n >= 2 && q <= m) return;
    n++;
    m = Math.max(m, q);
    f(v);
  };
}
/** Lo que la partida le cuenta a la música: velocidad del tiempo, tensión y si se está jugando. `suena`: la canción puesta. Ver `src/musica/`. */
const MUS = { ten: 0, k: 1, vivo: false, suena: null };

export { A, MUS, S, afina, ahoga, aparta, audio, rui, ton, volumen };
