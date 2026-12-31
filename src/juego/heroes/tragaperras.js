/**
 * Tragaperras: lo que dispara se queda en el suelo. Cada moneda es munición, trampolín, proyectil de vuelta y peso en la riñonera.
 * Son siempre las mismas (`TRAGA.bolsa`): las que no están en la riñonera (`bol`) ni en el aire están en `mon`.
 *   mon: { p, a, b, t, est }   est: cae → suelo → vuelve; `a` y `b`, de dónde a dónde cae; `lejos`, donde no se llega andando
 * Es la regla de peso de Cardo al revés: Cardo tira y él empuja. A lo ligero lo lanza; en lo pesado y en las paredes se apoya.
 */
import { Euler, Matrix4 } from 'three';
import { S } from '../../nucleo/audio.js';
import { rumbo } from '../../nucleo/entrada.js';
import { $, TAU, TI, clamp, hayDOM, hyp, lerp, pon, rnd, suave, v3 } from '../../nucleo/util.js';
import { _a, _m, _x } from '../../actores/rig.js';
import { mueve, rayo } from '../../mundo/fisica.js';
import { Heroe } from './heroe.js';
import { Pinceles } from './pinceles.js';

const TRAGA = {
  bolsa: 12,
  corre: 1.1,
  /** `bota`: metros que vuelve hacia él la que da en alguien. Con menos se quedan a los pies del jefe y no hay quien las recoja. */
  moneda: { d: 0.75, vel: 44, cada: 0.15, lejos: 14, cono: 0.13, bota: 3 },
  /** Desde dónde se recogen, lo que tarda una en posarse y, si cae donde no se llega, lo que tarda en volver sola. */
  coge: 1.15,
  posa: 0.3,
  vuelve: 8,
  empujon: { lejos: 9, largo: 14, vel: 36, cargas: 2, cd: 3 },
  /** A quién lanza al salir, dónde hay que tener algo firme y desde dónde se acierta con una moneda. */
  detras: { r: 4.2, cono: 0.5, v: 32, firme: 2.6, cae: 1.7 },
  golpe: { d: 1.2, mas: 0.12, lejos: [0.35, 1.15] },
  cobro: { d: 0.8, cd: 4.5, vel: [12, 46], r: 0.85 },
  carrerilla: { tope: 5, t: 2.5, vel: 0.04, d: 0.08, quita: 2 },
};
const _G = new Matrix4(),
  _E = new Euler(),
  PI2 = Math.PI / 2;
const ORO = [4.4, 2.7, 0.5],
  DORADO = '#ffc83a',
  TOSTADO = '#ff9416';
class Tragaperras extends Heroe {
  constructor(J) {
    super(J);
    this.pin = new Pinceles(J, { guiones: true });
    this.bol = TRAGA.bolsa;
    this.mon = [];
    this.vue = null; // el empujón en curso
    this.cg = TRAGA.empujon.cargas;
    this.cdE = 0; // hasta la siguiente carga
    this.maxE = TRAGA.empujon.cd;
    this.cdQ = 0;
    this.maxQ = TRAGA.cobro.cd;
    this.car = 0; // carrerilla
    this.tC = 0;
    this.gol = 0;
    this.apu = 0;
    this.nM = 0; // monedas cogidas seguidas: cada una suena más aguda
    this.tN = 0;
    this.tR = 0;
    this.qui = 0; // lo que lleva quieto
  }
  get vel() {
    return TRAGA.corre * (1 + TRAGA.carrerilla.vel * this.car);
  }
  get lejos() {
    return lerp(...TRAGA.golpe.lejos, this.bol / TRAGA.bolsa);
  }
  get aSalvo() {
    return !!this.vue;
  }
  /** Lo que sube el daño la carrerilla. */
  get brio() {
    return 1 + TRAGA.carrerilla.d * this.car;
  }
  corre(n = 1) {
    this.car = Math.min(TRAGA.carrerilla.tope, this.car + n);
    this.tC = TRAGA.carrerilla.t;
  }
  herido() {
    if (!this.car) return;
    this.car = Math.max(0, this.car - TRAGA.carrerilla.quita);
    this.J.texto('Pierde carrerilla', this.j.b.p);
  }

  /* ── calderilla ── */
  dispara(o, f) {
    const { J, j } = this,
      M = TRAGA.moneda;
    if (J.lanza > 0) return super.dispara(o, f);
    if (!this.bol) {
      J.cdA = 0.3;
      if (J.t > this.tR) {
        this.tR = J.t + 1.6;
        S.tic();
        J.texto('Sin monedas', j.b.p);
      }
      return false;
    }
    J.loc?.accion?.('b0', f);
    J.cdA = M.cada;
    j.atT = j.atD = M.cada / J.kCad;
    this.bol--;
    const b = this.tira(o, J.apuntaA(o, f, M.lejos + 1, M.cono, M.vel));
    b.mia = 1;
    b.alFin = (q) => this.suelta(b, q);
    S.tira();
    J.oyen(j.b.p, 6);
    J.mis.lanza?.(J, f);
    return true;
  }
  tira(o, d, e = {}) {
    const M = TRAGA.moneda;
    return this.J.bala('moneda', o, d.clone().multiplyScalar(M.vel), this.J, {
      como: 'moneda',
      g: 0,
      dura: M.lejos / M.vel,
      propia: 1,
      reb: 0,
      ...e,
      estela() {},
    });
  }
  repite(d) {
    const p = this.j.b.p,
      a = rnd(-0.12, 0.12),
      f = v3(d.x + d.z * a, 0, d.z - d.x * a).normalize(),
      o = v3(p.x + f.x * 0.3, p.y + 1.05, p.z + f.z * 0.3),
      M = TRAGA.moneda;
    this.tira(o, this.J.apuntaA(o, f, M.lejos + 1, M.cono, M.vel), { eco: 1 });
  }
  rebote(o, d, e) {
    this.tira(o, d, e);
  }
  /** La moneda ha dado en algo o se le ha acabado el vuelo: cae al lado. */
  suelta(b, q) {
    const l = b.v.length() || 1,
      p = this.j.b.p,
      /* nunca más allá de sus pies */
      k = Math.min(q?.b ? TRAGA.moneda.bota : q ? 0.9 : 0.2, Math.max(0.2, hyp(b.p.x - p.x, b.p.z - p.z) - 1));
    this.deja(b.p, v3(b.p.x - (b.v.x / l) * k + rnd(-0.5, 0.5), b.p.y, b.p.z - (b.v.z / l) * k + rnd(-0.5, 0.5)));
  }
  /** Moneda al suelo desde `a`, en el sitio libre y al que se llegue más cercano a `b`. */
  deja(a, b, quieta = 0) {
    const w = this.J.w,
      p = this.j.b.p,
      m = { a: a.clone(), b: v3(), p: a.clone(), t: 0, est: 'cae', q: quieta, g: rnd(TAU) };
    if (!w.cd) w.campo(p.x, p.z);
    m.lejos = true;
    fuera: for (let r = 0; r < 3; r += 0.6)
      for (let i = 0; i < (r ? 8 : 1); i++) {
        const x = b.x + Math.sin(i * 0.785) * r,
          z = b.z + Math.cos(i * 0.785) * r;
        if (!w.libre(x, z, 0.3) || w.dist(x, z) >= 65535) continue;
        m.b.set(x, w.piso(x, z, Math.max(b.y, p.y) + 0.5), z);
        m.lejos = false;
        break fuera;
      }
    if (m.lejos) m.b.set(b.x, w.piso(b.x, b.z, b.y + 0.5), b.z);
    this.mon.push(m);
    return m;
  }
  coge(m) {
    m.est = 'fin';
    this.bol = Math.min(TRAGA.bolsa, this.bol + 1);
    this.nM = this.J.t - this.tN < 1.2 ? this.nM + 1 : 0;
    this.tN = this.J.t;
    S.coin(this.nM);
    const p = this.j.b.p;
    for (let i = 0; i < 3; i++)
      this.J.lz.pon(p.x + rnd(-0.3, 0.3), p.y + rnd(0.4, 1.2), p.z + rnd(-0.3, 0.3), 0, rnd(1, 2), 0, 0.25, 0.11, ORO, 1);
  }

  /* ── empujón ── */
  /** La moneda sobre la que caería saliendo hacia (x, z), si hay alguna a mano: hacia allí se corrige el rumbo. */
  blanco(x, z, L) {
    const p = this.j.b.p;
    let me = null,
      mm = 99;
    for (const m of this.mon) {
      if (m.est !== 'suelo' || m.q > 0) continue;
      const a = m.b.x - p.x,
        b = m.b.z - p.z,
        l = a * x + b * z,
        d = Math.abs(a * z - b * x);
      if (l < 2.6 || l > L + 1.5 || d > 1.2 + 0.09 * l || Math.abs(m.b.y - p.y) > 2.2) continue;
      const k = Math.abs(L - l) * 0.4 + d;
      if (k < mm) {
        mm = k;
        me = m;
      }
    }
    return me;
  }
  /** ¿Tiene detrás una pared o a alguien que pese? */
  firme(x, z) {
    const { J, j } = this,
      p = j.b.p,
      D = TRAGA.detras,
      q = rayo(J.w, v3(p.x, p.y + 0.8, p.z), v3(-x, 0, -z), D.firme);
    if (q?.c && Math.abs(q.n[1]) < 0.5) return true;
    return J.malos.some((m) => !m.ko && (m.pesa || m.jefe) && this.atras(m, x, z, D.firme + (m.jefe ? 0.8 : 0)));
  }
  atras(m, x, z, r) {
    const p = this.j.b.p,
      a = m.b.p.x - p.x,
      b = m.b.p.z - p.z,
      l = hyp(a, b);
    return l < r && Math.abs(m.b.p.y - p.y) < 2 && (l < 0.7 || -(a * x + b * z) / l > TRAGA.detras.cono);
  }
  movil(o, f, x, z) {
    const { J, j } = this,
      G = TRAGA.empujon,
      D = TRAGA.detras,
      p = j.b.p;
    if (this.vue || this.cg <= 0) return S.tic();
    const m = hyp(x, z),
      firme = this.firme(m > 0.1 ? x / m : f.x, m > 0.1 ? z / m : f.z);
    let dx = m > 0.1 ? x / m : f.x,
      dz = m > 0.1 ? z / m : f.z,
      L = firme ? G.largo : G.lejos,
      n = 0;
    /* a los ligeros de detrás los manda al otro lado */
    for (const e of J.malos) {
      if (e.ko || e.duerme || e.tipo === 'vigia' || e.pesa || e.jefe || !this.atras(e, dx, dz, D.r)) continue;
      e.alerta();
      if (n++ < 4) J.mis.engancha?.(J, e);
      e.b.v.x = -dx * D.v;
      e.b.v.z = -dz * D.v;
      e.b.v.y = 2.5;
      e.empu = 0.5;
      e.atur = Math.max(e.atur, 0.7);
      e.ap = e.gA = e.c.golpeA = 0;
      e.c.boca = null;
      J.chispa(e.ojo(v3()), 5, ORO);
    }
    const q = this.blanco(dx, dz, L);
    if (q) {
      const a = q.b.x - p.x,
        b = q.b.z - p.z;
      L = hyp(a, b);
      dx = a / L;
      dz = b / L;
    }
    if (this.bol) {
      this.bol--;
      this.deja(v3(p.x, p.y + 0.6, p.z), p.clone(), 0.6);
    }
    if (this.cg === G.cargas) this.cdE = this.maxE = G.cd * J.kGan;
    this.cg--;
    this.vue = { x: dx, z: dz, l: L, h: 0, m: q, sm: 0 };
    this.corre();
    j.dash = 0;
    j.tir = null;
    j.casi = 0.32;
    if (firme || n) J.ono(firme ? '¡PUM!' : '¡FUERA!', v3(p.x - dx, p.y + 0.8, p.z - dz), 'p');
    S.empuja(firme ? 1 : 0);
    J.sacude(firme ? 0.28 : 0.14);
    J.polvo(p, 14, 1.3);
    J.w.ras.pon(p.x, p.z, 0.8, 1.6, Math.atan2(dx, dz), 0.9);
    for (let i = 0; i < 12; i++)
      J.lz.pon(p.x, p.y + 0.5, p.z, -dx * rnd(3, 9) + rnd(-2, 2), rnd(0, 3), -dz * rnd(3, 9) + rnd(-2, 2), 0.3, rnd(0.08, 0.16), ORO, 1, 6);
  }
  mando(x, z, f, dt, dj) {
    const { J, j } = this,
      s = this.vue,
      b = j.b,
      V = TRAGA.empujon.vel;
    if (!s) return false;
    j.pp.copy(b.p);
    j.esperas(dj);
    b.v.x = s.x * V;
    b.v.z = s.z * V;
    b.v.y = b.suelo ? 0 : b.v.y - 26 * dj;
    const a = b.p.clone();
    mueve(J.w, b, dj, { vuela: true });
    s.h += hyp(b.p.x - a.x, b.p.z - a.z);
    s.t = (s.t || 0) + dj;
    if ((s.sm -= dj) < 0) {
      s.sm = 0.03;
      j.sombra();
    }
    if (s.h >= s.l - 0.2 || (b.pared && b.pared.v > V * 0.6) || s.t > 0.6) this.llega();
    return true;
  }
  llega() {
    const { J, j } = this,
      s = this.vue,
      p = j.b.p,
      G = TRAGA.empujon;
    this.vue = null;
    j.b.v.x = s.x * 9;
    j.b.v.z = s.z * 9;
    J.polvo(p, 10);
    let me = null,
      mm = TRAGA.detras.cae;
    for (const m of this.mon) {
      const d = hyp(m.b.x - p.x, m.b.z - p.z);
      if (m.est === 'suelo' && !(m.q > 0) && d < mm) {
        mm = d;
        me = m;
      }
    }
    if (!me) return;
    /* rebote: la recoge y le devuelve la carga */
    this.coge(me);
    this.cg = Math.min(G.cargas, this.cg + 1);
    this.corre();
    J.ono('¡BOING!', v3(p.x, p.y + 0.3, p.z), 'p');
    S.bota(this.car);
    J.sacude(0.1);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      J.lz.pon(p.x, p.y + 0.15, p.z, Math.sin(a) * 6, 1, Math.cos(a) * 6, 0.28, 0.14, ORO, 1);
    }
  }

  /* ── riñonazo ── */
  golpea() {
    this.gol = this.d.golpe.t;
    S.bolsazo(this.bol / TRAGA.bolsa);
  }
  fuerza(m, como) {
    const G = TRAGA.golpe;
    if (como === 'moneda') return TRAGA.moneda.d * this.brio;
    if (como === 'cobro') return TRAGA.cobro.d * this.brio;
    if (como === 'patada') return (G.d + G.mas * this.bol) * this.brio;
  }
  acierta(m, como) {
    if (como !== 'patada') return;
    const o = m.ojo(v3()),
      n = Math.round(4 + this.bol);
    for (let i = 0; i < n; i++)
      this.J.lz.pon(o.x, o.y - 0.4, o.z, rnd(-5, 5), rnd(1, 6), rnd(-5, 5), rnd(0.25, 0.5), rnd(0.08, 0.15), ORO, 1, 14);
    if (this.bol > 8) this.J.sacude(0.15);
  }
  justa() {
    this.cdQ = Math.max(0, this.cdQ - 1);
  }

  /* ── ¡lo mío es mío! ── */
  especial() {
    const { J } = this,
      l = this.mon.filter((m) => m.est === 'suelo' || m.est === 'cae');
    if (this.cdQ > 0) {
      S.tic();
      return J.texto('Aún no', this.j.b.p);
    }
    if (!l.length) {
      S.tic();
      return J.texto('Las llevas todas', this.j.b.p);
    }
    for (const m of l) this.llama(m);
    this.cdQ = this.maxQ = TRAGA.cobro.cd * J.rie.kQ;
    J.rie.ef.q();
    J.ono('¡LO MÍO ES MÍO!', v3(this.j.b.p.x, this.j.b.p.y + 1.6, this.j.b.p.z), l.length > 5 ? 'g' : 'p');
    S.cobra(l.length);
    J.oyen(this.j.b.p, 9);
  }
  llama(m, gratis) {
    m.est = 'vuelve';
    m.t = 0;
    m.ya = gratis ? null : new Set();
  }
  /** Vuelve derecha a la riñonera, por encima de todo y a través de quien pille. */
  trae(m, dj) {
    const { J } = this,
      C = TRAGA.cobro,
      p = this.j.b.p,
      d = _x.set(p.x - m.p.x, p.y + 1 - m.p.y, p.z - m.p.z),
      l = d.length();
    m.t += dj;
    const s = lerp(...C.vel, suave(0, 0.35, m.t)) * dj;
    if (l <= Math.max(s, 0.7)) return this.coge(m);
    d.multiplyScalar(1 / l);
    const x = m.p.x,
      z = m.p.z,
      dir = v3(d.x, 0, d.z);
    m.p.addScaledVector(d, s);
    if (!m.ya) return;
    for (const e of J.malos) {
      if (e.ko || e.duerme || m.ya.has(e)) continue;
      const t = clamp((e.b.p.x - x) * d.x + (e.b.p.z - z) * d.z, 0, s),
        alto = 1.9 * e.c.esc;
      if (hyp(x + d.x * t - e.b.p.x, z + d.z * t - e.b.p.z) > C.r * e.c.esc || m.p.y < e.b.p.y - 0.4 || m.p.y > e.b.p.y + alto + 0.4)
        continue;
      m.ya.add(e);
      e.por = { k: 'moneda', eco: 1 };
      e.cae(dir.normalize(), 4, 2.8, 'cobro', 1);
    }
  }

  paso(dt, dj) {
    super.paso(dt, dj);
    const { J, j } = this,
      p = j.b.p,
      G = TRAGA.empujon;
    this.gol -= dj;
    this.apu -= dj;
    this.cdQ -= dj;
    if (this.cg < G.cargas && (this.cdE -= dj) <= 0) {
      this.cg++;
      this.cdE = this.maxE = G.cd * J.kGan;
      if (this.cg === G.cargas) S.tic();
    }
    if (this.car && (this.tC -= dj) <= 0) this.car = 0;
    this.qui = hyp(j.b.v.x, j.b.v.z) < 0.4 ? this.qui + dj : 0;
    let fin = false;
    for (const m of this.mon) {
      m.q -= dj;
      if (m.est === 'cae') {
        m.t += dt;
        const k = Math.min(1, m.t / TRAGA.posa);
        m.p.lerpVectors(m.a, m.b, k).y += 0.7 * 4 * k * (1 - k) + 0.32 * k;
        if (k < 1) continue;
        m.est = 'suelo';
        m.t = 0;
        S.tintin();
      } else if (m.est === 'suelo') {
        m.t += dt;
        /* pudo caer pegada a él, pisando donde el mapa de rutas no llega */
        if (J.w.dist(m.b.x, m.b.z) >= 65535) m.lejos = true;
        if (m.lejos && m.t > TRAGA.vuelve) this.llama(m, true);
        else if (!this.vue && !(m.q > 0) && Math.abs(m.b.y - p.y) < 1.8 && hyp(m.b.x - p.x, m.b.z - p.z) < TRAGA.coge) this.coge(m);
      } else if (m.est === 'vuelve') this.trae(m, dj);
      fin ||= m.est === 'fin';
    }
    if (fin) this.mon = this.mon.filter((m) => m.est !== 'fin');
    /* ninguna se pierde: si algo se ha llevado una por el camino, vuelve a la riñonera */
    const n = this.bol + this.mon.length + J.balas.reduce((s, b) => s + (b.mia && !b.f ? 1 : 0), 0);
    if (n < TRAGA.bolsa) this.bol += TRAGA.bolsa - n;
  }

  /* ── lo que se ve ── */
  pose(c) {
    const s = c.tra,
      { j, J } = this;
    if (!s) return;
    s.bol = this.bol / TRAGA.bolsa;
    s.gol = this.gol > 0 ? 1 - this.gol / this.d.golpe.t : -1;
    s.vue = this.vue ? 1 : 0;
    if (j.atT > 0 && !(J.lanza > 0)) this.apu = 0.45;
    s.apu = this.apu > 0 ? 1 : 0;
    s.ret = j.atT > 0 ? j.atT / j.atD : 0;
    s.juega = this.qui > 1.2 && this.apu <= 0;
  }
  dibuja() {
    if (!hayDOM) return;
    const { J, j } = this,
      P = this.pin,
      M = J.tropa.t['tragaperras-moneda'],
      E = TRAGA.empujon,
      v = J.vivo && !J.fin && !J.cine,
      p = j.c.p,
      G = this.giro;
    P.z();
    for (const b of J.balas) {
      if (b.k !== 'moneda') continue;
      J.entrePasos(b.p, b.v, _a);
      const x = _a.x,
        y = _a.y,
        z = _a.z;
      _m.copy(G(TI.value * 34 + b.t * 9, Math.atan2(b.v.x, b.v.z), 1.05)).setPosition(x, y, z);
      M.put(_m, '#fff');
      J.lz.pon(x, y, z, 0, 0, 0, 0.13, 0.14, ORO, 0.8);
    }
    /* sobre cuál caería: la que tiene en la dirección en la que se mueve, o en la que mira */
    let [x, z] = v ? rumbo(Math.PI * 1.25) : [0, 0];
    const l = hyp(x, z);
    if (l > 0.1) [x, z] = [x / l, z / l];
    else [x, z] = [Math.sin(j.yaw), Math.cos(j.yaw)];
    const q = v && this.cg > 0 && !this.vue ? this.blanco(x, z, E.lejos) : null;
    for (const m of this.mon) {
      const en = m.est === 'suelo',
        a = m.g + TI.value * (en ? 2.6 : 26),
        s = en ? 1.15 : 1;
      _m.copy(G(PI2, a, s)).setPosition(m.p.x, m.p.y + (en ? 0.05 * Math.sin(TI.value * 3 + m.g) : 0), m.p.z);
      M.put(_m, '#fff');
      if (m.est === 'vuelve') J.lz.pon(m.p.x, m.p.y, m.p.z, 0, 0, 0, 0.2, 0.2, ORO, 1);
      if (!en) continue;
      if (Math.random() < 0.02)
        J.lz.pon(m.p.x + rnd(-0.2, 0.2), m.p.y + rnd(-0.1, 0.3), m.p.z + rnd(-0.2, 0.2), 0, 0.4, 0, 0.35, 0.16, [6, 5, 2.5], 1);
      if (!v || m.lejos) continue;
      const d = hyp(m.b.x - p.x, m.b.z - p.z);
      if (m === q) P.suelo('aro', m.b.x, m.b.y, m.b.z, 0.95 + 0.12 * Math.sin(TI.value * 12), '#ffffff', 2.4);
      else if (this.cg > 0 && d < E.lejos + 1.5) P.suelo('aro', m.b.x, m.b.y, m.b.z, 0.55, DORADO, 2.6);
      /* con la Q lista, por dónde volvería cada una */
      if (this.cdQ <= 0) P.camino(m.b, p, TOSTADO);
    }
    P.f();
  }
  /** Matriz de una moneda: `v`, lo que voltea; `y`, hacia dónde mira. */
  giro(v, y, s) {
    return _G.makeRotationFromEuler(_E.set(v, y, 0, 'YXZ')).scale(_x.setScalar(s));
  }
  verE() {
    return { k: this.cg > 0 ? 1 : 1 - this.cdE / this.maxE, t: this.cg };
  }
  verQ() {
    return { k: 1 - this.cdQ / this.maxQ, t: this.mon.length || '' };
  }
  verB() {
    return `<u class="mon"><s></s><em></em></u><u class="racha" title="Carrerilla">${'<s></s>'.repeat(TRAGA.carrerilla.tope)}</u>`;
  }
  marca() {
    super.marca();
    const e = hayDOM && $('hAm').firstElementChild;
    if (!e?.classList.contains('mon')) return;
    pon(e.lastElementChild, '', this.bol);
    pon(e, 'class', this.bol ? 'mon' : 'mon seca');
    [...e.nextElementSibling.children].forEach((q, i) => pon(q, 'class', i < this.car ? 'si' : ''));
  }
}

export { TRAGA, Tragaperras };
