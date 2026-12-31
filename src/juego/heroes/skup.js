/** Skup, el sapo: escupe en arco, salta por encima de todo, croa y araña. Lo que mata de verdad es el veneno (`veneno.js`). */
import { S } from '../../nucleo/audio.js';
import { E } from '../../nucleo/entrada.js';
import { cam } from '../../nucleo/render.js';
import { OP, TAU, ang, clamp, hayDOM, hyp, lerp, rnd, suave, v3 } from '../../nucleo/util.js';
import { _m } from '../../actores/rig.js';
import { CARAS } from '../../actores/skup.js';
import { Heroe } from './heroe.js';
import { Pinceles } from './pinceles.js';
import { Veneno } from './veneno.js';

const SKUP = {
  /** Escupitajo: segundos en el aire, radio, daño, ritmo y alcance. */
  baba: { vuela: 0.45, r: 1.6, d: 0.7, cada: 0.5, lejos: 17 },
  salto: { lejos: 15, t: 0.75, cd: 3.5, alto: 5.4, r: 2.4, min: 3 },
  /** Lo que se le escapa al saltar. */
  nube: { r: 2.2, t: 3 },
  /** El salto que se acerca a la cámara: uno de cada tantos, y con un descanso entre uno y otro. */
  gracia: { de: 5, cada: 30 },
  croac: { t: 1, r: [4, 9], at: [0.6, 1.5], cd: 10 },
  /** `mas`: lo que sube el zarpazo por cada dosis. */
  garra: { d: 1.8, mas: 0.25, lejos: 0.45, rastro: 0.24 },
  /** A cuatro patas corre más, si lleva un rato sin atacar. Hinchado, menos. */
  corre: 1.1,
  tras: 0.8,
  hinchado: 0.55,
};
const _a = v3(),
  _b = v3(),
  _c = v3();
const FRENTE = Math.PI / 4; // hacia dónde queda la cámara
class Skup extends Heroe {
  constructor(J) {
    super(J);
    this.ven = new Veneno(J);
    this.pin = new Pinceles(J);
    this.cdE = this.cdQ = 0;
    this.maxQ = SKUP.croac.cd;
    this.esc = []; // escupitajos en el aire
    this.nub = []; // nubes
    this.ond = []; // ondas del croac
    this.sal = null; // el salto en curso
    this.hin = -1; // hinchándose, de 0 a 1; -1, no
    this.gri = 0;
    this.zar = 1;
    this.zas = null; // el rastro del último zarpazo
    this.tA = -9; // último ataque
    this.nS = 0;
    this.cual = 0;
    this.tG = -99;
    this.cara = 0;
  }
  get vel() {
    return (this.J.t - this.tA > SKUP.tras ? SKUP.corre : 1) * (this.hin >= 0 ? SKUP.hinchado : 1);
  }
  get lejos() {
    return SKUP.garra.lejos;
  }
  get aSalvo() {
    return !!this.sal;
  }
  ataca() {
    this.tA = this.J.t;
    if (this.j.c.sap) this.j.c.sap.atq = 0.55;
  }

  /* ── escupitajo ── */
  dispara(o, f) {
    const { J, j } = this;
    if (J.lanza > 0) return super.dispara(o, f);
    if (this.hin >= 0) return false;
    J.loc?.accion?.('b0', f);
    J.cdA = SKUP.baba.cada;
    j.atT = j.atD = 0.36;
    this.ataca();
    this.escupe(this.destino());
    J.mis.lanza?.(J, f);
    return true;
  }
  /** Dónde cae: en el enemigo al que se apunta, adelantado, o en el suelo. Contra una casa, al pie de la fachada. */
  destino() {
    const { J } = this,
      B = SKUP.baba,
      w = J.w,
      p = this.j.b.p,
      e = J.mirE && !J.mirE.ko ? J.mirE : null,
      q = v3(J.mir.x, 0, J.mir.z);
    if (e) {
      q.x += e.b.v.x * B.vuela * 0.85;
      q.z += e.b.v.z * B.vuela * 0.85;
    }
    const x = q.x - p.x,
      z = q.z - p.z,
      l = hyp(x, z) || 1,
      r = e ? 0.12 : 0.3;
    let k = Math.min(l, B.lejos);
    if (e?.tipo === 'vigia') return q.set(e.b.p.x, e.b.p.y, e.b.p.z);
    while (k > 0.5 && !w.libre(p.x + (x / l) * k, p.z + (z / l) * k, r)) k -= 0.35;
    q.x = p.x + (x / l) * k;
    q.z = p.z + (z / l) * k;
    q.y = w.piso(q.x, q.z, (e ? e.b.p.y : p.y) + 0.6);
    return q;
  }
  escupe(b, e = {}, a) {
    const p = this.j.b.p,
      y = this.j.yaw;
    a ||= v3(p.x + Math.sin(y) * 0.5, p.y + 1.35, p.z + Math.cos(y) * 0.5);
    this.esc.push({ a, b, t: 0, e, alto: 2.6 + 0.12 * a.distanceTo(b) });
    S.escupe();
  }
  repite() {
    const b = this.destino();
    b.x += rnd(-0.9, 0.9);
    b.z += rnd(-0.9, 0.9);
    this.escupe(b, { eco: 1 });
  }
  rebote(o, d, e) {
    const m = e.va;
    if (!m) return;
    this.escupe(v3(m.b.p.x + m.b.v.x * 0.35, m.b.p.y, m.b.p.z + m.b.v.z * 0.35), e, o);
  }
  cae(q) {
    const { J } = this,
      { b, e } = q,
      r = SKUP.baba.r,
      l = J.malos
        .filter((m) => !m.ko && !m.duerme && Math.abs(m.b.p.y - b.y) < 2.4)
        .map((m) => [hyp(m.b.p.x - b.x, m.b.p.z - b.z) - 0.5 * (m.c.esc - 1) - (m.jefe ? 0.6 : 0), m])
        .filter(([d]) => d < r)
        .sort((x, y) => x[0] - y[0]);
    J.w.ras.pon(b.x, b.z, 0.9, 0.9, 0, 0.7);
    this.salpica(b, 12);
    S.plof();
    J.oyen(b, 7);
    l.forEach(([, m], i) => {
      /* solo el de en medio puede rebotar hacia otro */
      m.por = i ? null : { k: 'baba', ...e };
      this.ven.pon(m, 1);
      const d = v3(m.b.p.x - b.x, 0, m.b.p.z - b.z);
      if (d.lengthSq() < 0.05) d.set(b.x - q.a.x, 0, b.z - q.a.z);
      m.cae(d.normalize(), 3.5, 2.8, e.como || 'escupe', 1);
    });
    for (const s of J.sueltos) if (!s.no && s.tipo === 'petardo' && s.p.distanceTo(b) < r) J.explota(s);
    for (const v of J.vivos) if (v.viva && v.p.distanceTo(b) < r + v.r - 0.6) v.golpe(v3(b.x - q.a.x, 0, b.z - q.a.z).normalize());
    this.ven.apunta(b);
  }
  salpica(p, n, v = 1) {
    for (let i = 0; i < n; i++) {
      const a = rnd(TAU),
        q = rnd(1.5, 4.2) * v;
      this.J.lz.pon(
        p.x,
        p.y + 0.2,
        p.z,
        Math.cos(a) * q,
        rnd(1.5, 4.5) * v,
        Math.sin(a) * q,
        rnd(0.25, 0.5),
        rnd(0.09, 0.2),
        [1.3, 3.2, 0.25],
        1,
        13,
      );
    }
  }

  /* ── salto ── */
  movil(o, f, x, z) {
    const { J, j } = this,
      G = SKUP.salto;
    if (this.sal || this.cdE > 0) return S.tic();
    if (this.hin >= 0) this.croa();
    const m = hyp(x, z),
      p = j.b.p,
      tecla = m > 0.1,
      dx = tecla ? x / m : f.x,
      dz = tecla ? z / m : f.z,
      b = this.sitio(dx, dz, tecla ? G.lejos : clamp(hyp(J.mir.x - p.x, J.mir.z - p.z), G.min, G.lejos)),
      l = hyp(b.x - p.x, b.z - p.z);
    this.sal = { a: p.clone(), b, t: 0, k: 0, alto: 2.4 + (G.alto - 2.4) * (l / G.lejos), yaw: Math.atan2(dx, dz), gr: this.toca() };
    this.cdE = this.maxE = G.cd * J.kGan;
    j.dash = 0;
    j.tir = null;
    j.casi = 0.32;
    /* del esfuerzo */
    this.nub.push({ p: p.clone(), t: 0, ya: new Set() });
    J.ono('¡PRRRT!', v3(p.x, p.y - 0.4, p.z), 'p');
    S.pedo();
    S.muelle();
    J.polvo(p, 16, 1.3);
    J.w.ras.pon(p.x, p.z, 1.1, 1.1, 0, 0.9);
  }
  /** Punto libre y al que se llegue andando, lo más lejos que se pueda en esa dirección. */
  sitio(dx, dz, L) {
    const w = this.J.w,
      p = this.j.b.p;
    if (!w.cd) w.campo(p.x, p.z);
    for (let l = L; l > 1; l -= 0.75)
      for (const k of [0, 0.8, -0.8, 1.7, -1.7]) {
        const x = p.x + dx * l + dz * k,
          z = p.z + dz * l - dx * k;
        if (w.libre(x, z, 0.55) && w.dist(x, z) < 65535) return v3(x, w.piso(x, z, p.y + 1), z);
      }
    return p.clone();
  }
  /** ¿Toca el de la cámara? Uno en cada bloque, donde caiga, y nunca dos muy seguidos. */
  toca() {
    const G = SKUP.gracia,
      i = this.nS++ % G.de;
    if (!i) this.cual = Math.floor(Math.random() * G.de);
    if (i === this.cual) this.debe = true;
    if (!this.debe || this.J.t - this.tG < G.cada || !OP.pirueta) return false;
    this.debe = false;
    this.tG = this.J.t;
    this.cara = (this.cara % (CARAS.length - 1)) + 1;
    return true;
  }
  /** `t` avanza con su reloj; el sitio sale de una fórmula: por el aire no choca con nada. */
  vuela(dj) {
    const { J, j } = this,
      s = this.sal,
      b = j.b;
    s.t += dj;
    s.k = Math.min(1, s.t / SKUP.salto.t);
    this.enArco(s, s.k, b.p);
    const v = 1 / SKUP.salto.t;
    b.v.set((s.b.x - s.a.x) * v, (s.b.y - s.a.y + 4 * s.alto * (1 - 2 * s.k)) * v, (s.b.z - s.a.z) * v);
    b.suelo = false;
    if (s.gr && !s.ya && s.k > 0.4) {
      s.ya = true;
      J.frena(0.3, 0.3);
      S.relame();
    }
    if (s.k < 1) return;
    this.sal = null;
    b.v.multiplyScalar(0.45).setY(0);
    b.suelo = true;
    this.posado();
    if (this.quiere && E.k.lento) this.especial();
    this.quiere = false;
  }
  enArco(s, k, o) {
    return o.lerpVectors(s.a, s.b, k).setY(lerp(s.a.y, s.b.y, k) + 4 * s.alto * k * (1 - k));
  }
  posado() {
    const { J } = this,
      p = this.j.b.p;
    J.sacude(0.42);
    J.ono('¡PLOF!', v3(p.x, p.y - 0.5, p.z), 'p');
    S.plof();
    S.patada();
    J.polvo(p, 22, 1.5);
    this.salpica(p, 20, 1.3);
    J.w.ras.pon(p.x, p.z, 1.5, 1.5, 0, 1);
    J.oyen(p, 9);
    let n = 0;
    for (const m of J.malos) {
      if (m.ko || m.duerme || Math.abs(m.b.p.y - p.y) > 2 || hyp(m.b.p.x - p.x, m.b.p.z - p.z) > SKUP.salto.r) continue;
      this.ven.pon(m, 1);
      m.alerta();
      if (n++ < 4) J.mis.engancha?.(J, m);
    }
  }

  /* ── croac ── */
  especial() {
    const { J } = this;
    if (this.sal) return (this.quiere = true);
    if (this.hin >= 0) return;
    if (this.cdQ > 0) {
      S.tic();
      return J.texto('Aún no', this.j.b.p);
    }
    this.hin = 0;
    /* con un botón que no avisa al soltarse, se hincha entero y croa solo */
    this.man = !!E.k.lento;
    S.hincha();
  }
  croa() {
    const { J } = this,
      C = SKUP.croac,
      k = clamp(this.hin, 0, 1),
      p = this.j.b.p,
      r = lerp(...C.r, k);
    this.hin = -1;
    this.gri = 0.42;
    this.cdQ = this.maxQ = C.cd * J.rie.kQ;
    this.ataca();
    J.rie.ef.q();
    this.ond.push({ p: p.clone(), r, t: 0 });
    /* a su derecha en pantalla: encima, tapa la cara que pone */
    J.ono(k > 0.6 ? '¡CROOAC!' : '¡CROAC!', v3(p.x + Math.cos(FRENTE) * 3.7, p.y + 0.3, p.z - Math.sin(FRENTE) * 3.7), 'g');
    S.croac(k);
    J.sacude(0.3 + 0.35 * k);
    J.oyen(p, 22);
    for (const m of J.malos) {
      if (m.ko || m.duerme || Math.abs(m.b.p.y - p.y) > 4 || hyp(m.b.p.x - p.x, m.b.p.z - p.z) > r) continue;
      m.alerta();
      if (m.jefe) continue;
      m.atur = Math.max(m.atur, lerp(...C.at, k));
      m.ap = m.gA = m.c.golpeA = 0;
      m.c.boca = null;
      J.chispa(m.ojo(v3()), 6, [6, 6, 2]);
    }
    for (const m of J.malos) if (m.ven && !m.ko) this.ven.tose(m);
  }

  /* ── garra ── */
  golpea(f) {
    const { J, j } = this;
    this.zar = -this.zar;
    this.ataca();
    S.garra();
    const p = j.b.p,
      y = Math.atan2(f.x, f.z);
    this.zas = { t: 0, y, s: this.zar };
    for (let i = 0; i < 24; i++) {
      const u = (i % 8) / 7,
        h = Math.floor(i / 8),
        a = y + this.zar * lerp(1.1, -1.0, u),
        r = 1.5 + 0.7 * Math.sin(u * Math.PI);
      J.lz.pon(
        p.x + Math.sin(a) * r,
        p.y + 0.6 + h * 0.28 + 0.4 * (1 - u),
        p.z + Math.cos(a) * r,
        0,
        0,
        0,
        0.1 + 0.14 * u,
        0.13,
        [1.8, 3.4, 0.7],
        1,
      );
    }
  }
  devuelve(b) {
    b.ven = 1;
  }
  fuerza(m, como) {
    if (como === 'escupe') return SKUP.baba.d;
    if (como === 'patada') return SKUP.garra.d * (1 + SKUP.garra.mas * this.ven.de(m));
  }
  acierta(m, como) {
    if (como === 'brasa' && m.por?.ven) this.ven.pon(m, 1);
  }
  baja(m) {
    this.ven.muere(m);
  }
  justa() {
    this.cdQ = Math.max(0, this.cdQ - 1);
  }

  mando(x, z, f, dt, dj) {
    const { j } = this,
      s = this.sal;
    if (!s) return false;
    j.pp.copy(j.b.p);
    j.esperas(dj);
    j.yaw += ang(j.yaw, s.yaw) * Math.min(1, dj * 20);
    return true;
  }
  /** Lo que sigue la cámara: en el aire, el sitio del suelo por el que va. */
  centro() {
    const s = this.sal,
      j = this.j;
    if (!s) return null;
    return v3()
      .lerpVectors(j.pp, j.b.p, this.J.al)
      .setY(lerp(s.a.y, s.b.y, s.k));
  }
  paso(dt, dj) {
    super.paso(dt, dj);
    const { J } = this,
      N = SKUP.nube;
    this.cdE -= dj;
    this.cdQ -= dj;
    this.gri -= dj;
    if (this.zas && (this.zas.t += dj) > SKUP.garra.rastro) this.zas = null;
    if (this.hin >= 0) {
      this.cdP = Math.max(this.cdP, 0.05);
      this.hin = Math.min(1, this.hin + dj / SKUP.croac.t);
      this.tH = (this.hin < 1 ? 0 : this.tH || 0) + dj;
      if (this.man ? !E.k.lento || this.tH > 2 : this.hin >= 1) this.croa();
    }
    if (this.sal) this.vuela(dj);
    for (const q of this.esc) if ((q.t += dt) >= SKUP.baba.vuela) this.cae(q);
    if (this.esc.some((q) => q.t >= SKUP.baba.vuela)) this.esc = this.esc.filter((q) => q.t < SKUP.baba.vuela);
    for (const q of this.nub) {
      q.t += dt;
      for (const m of J.malos)
        if (!m.ko && !q.ya.has(m) && Math.abs(m.b.p.y - q.p.y) < 2 && hyp(m.b.p.x - q.p.x, m.b.p.z - q.p.z) < N.r) {
          q.ya.add(m);
          this.ven.pon(m, 1);
        }
      if (Math.random() < dt * 26 * (1 - q.t / N.t / 1.4)) {
        const a = rnd(TAU),
          r = Math.sqrt(Math.random()) * N.r * Math.min(1, 0.4 + q.t * 2);
        J.hu.pon(
          q.p.x + Math.cos(a) * r,
          q.p.y + rnd(0.2, 0.8),
          q.p.z + Math.sin(a) * r,
          rnd(-0.4, 0.4),
          rnd(0.2, 0.7),
          rnd(-0.4, 0.4),
          rnd(0.6, 1.1),
          rnd(0.5, 1),
          Math.random() < 0.6 ? [0.36, 0.62, 0.05] : [0.62, 0.86, 0.16],
          0.6,
          -0.1,
          0.7,
          0.4,
        );
      }
    }
    if (this.nub.some((q) => q.t >= N.t)) this.nub = this.nub.filter((q) => q.t < N.t);
    for (const q of this.ond) q.t += dt;
    if (this.ond.some((q) => q.t > 0.4)) this.ond = this.ond.filter((q) => q.t <= 0.4);
    this.ven.paso(dt);
  }

  /* ── lo que se ve ── */
  pose(c) {
    const s = c.sap,
      q = this.sal;
    if (!s) return;
    s.hin = this.hin >= 0 ? Math.max(0.02, this.hin) : 0;
    s.abre = this.gri > 0 ? Math.min(1, this.gri * 5) : 0;
    s.buche = 0;
    s.zarpa = this.zar;
    c.golpeA = this.j.patT > 0 ? this.j.patT / this.j.patD : 0;
    s.vuelo = -1;
    s.rueda = s.cerca = s.cara = 0;
    if (!q) return;
    /* entre un paso y el siguiente */
    const k = clamp((q.t - (1 - this.J.al) / 120) / SKUP.salto.t, 0, 1);
    s.vuelo = k;
    if (!q.gr) return;
    /* voltereta, cara de cerca y de vuelta */
    const v = suave(0.24, 0.46, k) * (1 - suave(0.7, 0.92, k));
    s.cara = k > 0.12 && k < 0.92 ? this.cara : 0;
    s.rueda = TAU * suave(0.06, 0.44, k) - 0.72 * v;
    s.cerca = v;
    c.yaw += ang(c.yaw, FRENTE) * suave(0.26, 0.42, k) * (1 - suave(0.74, 0.9, k));
  }
  dibuja() {
    if (!hayDOM) return;
    const { J, j } = this,
      P = this.pin,
      B = SKUP.baba,
      gota = J.tropa.t['skup-gota'],
      v = J.vivo && !J.fin && !J.cine;
    P.z();
    /* dónde caería y dónde va a caer */
    if (v && !this.sal && this.hin < 0 && !(J.lanza > 0) && (!E.tac || J.mirE)) {
      const d = this.destino();
      P.suelo('aro', d.x, d.y, d.z, B.r, '#a8e022', 1.7);
    }
    for (const q of this.esc) {
      const k = clamp((q.t + (J.al - 1) / 120) / B.vuela, 0, 1),
        p = v3().lerpVectors(q.a, q.b, k);
      p.y += 4 * q.alto * k * (1 - k);
      P.suelo('aro', q.b.x, q.b.y, q.b.z, B.r, '#8fd01a');
      P.suelo('disco', q.b.x, q.b.y, q.b.z, B.r * 0.93 * k, '#c8ee6a', 2);
      const e = 0.2 + 0.03 * Math.sin(k * 30);
      gota.put(_m.makeScale(e, 0.24 - (e - 0.2), e).setPosition(p), '#fff');
      if (Math.random() < 0.7)
        J.lz.pon(p.x, p.y, p.z, rnd(-0.3, 0.3), rnd(-0.4, 0.2), rnd(-0.3, 0.3), 0.24, rnd(0.07, 0.14), [1.3, 3, 0.25], 0.9, 6);
    }
    const s = this.sal;
    if (s) {
      /* sombra debajo y aro donde va a posarse */
      const x = j.c.p.x,
        z = j.c.p.z,
        a = 1 - 0.45 * Math.sin(s.k * Math.PI);
      P.suelo('disco', x, J.w.piso(x, z, Math.max(s.a.y, s.b.y) + 0.6), z, 0.95 * a, '#5a69ad', 1.9);
      P.suelo('aro', s.b.x, s.b.y, s.b.z, SKUP.salto.r * (1.25 - 0.25 * s.k), '#8fd01a');
    }
    for (const q of this.ond)
      for (const d of [0, 0.09, 0.18])
        if (q.t > d) P.aro(q.p.x, q.p.z, q.r * suave(0, 0.22, q.t - d), d ? '#a8e022' : '#fff8c8', 2.3, d ? 0.3 : 0.5);
    if (this.hin >= 0) P.aro(j.c.p.x, j.c.p.z, lerp(...SKUP.croac.r, this.hin), this.hin < 1 ? '#a8e022' : '#fff8c8', 2.3, 0.28);
    if (this.zas) this.araza();
    for (const m of J.malos) if (m.ven && !m.ko && !m.c.oculto) P.gotas(m, m.ven.n, m.ven.n >= 3 ? '#9be018' : '#c6ea5e');
    P.f();
    this.ven.dibuja();
  }
  /** Tres uñas que barren el aire: la punta va delante y la cola la sigue. */
  araza() {
    const { t, y, s } = this.zas,
      R = SKUP.garra.rastro,
      p = this.j.c.p,
      N = 9,
      k0 = suave(0.3, 1, t / R),
      k1 = suave(0, 0.42, t / R),
      en = (u, i, o) => {
        const a = y + s * lerp(1.25, -1.15, u),
          r = 1.25 + 0.65 * Math.sin(u * Math.PI) + i * 0.5;
        return o.set(p.x + Math.sin(a) * r, p.y + 1.25 - 0.55 * u - i * 0.12, p.z + Math.cos(a) * r);
      };
    _c.setFromMatrixColumn(cam.matrixWorld, 2);
    for (let i = 0; i < 3; i++) {
      en(k0, i, _a);
      for (let q = 1; q <= N; q++) {
        const v = q / N;
        en(lerp(k0, k1, v), i, _b);
        this.pin.tira(_a, _b, 0.03 + 0.19 * Math.sin(v * 2.5) * (i === 1 ? 1.25 : 1), i === 1 ? '#ffffff' : '#d6ff5a', 2.3, _c);
        _a.copy(_b);
      }
    }
  }
  verE() {
    return { k: this.sal ? 0 : 1 - this.cdE / (this.maxE || 1), on: !!this.sal };
  }
  verQ() {
    return { k: 1 - this.cdQ / this.maxQ, on: this.hin >= 0, t: this.cdQ > 0 ? String(Math.ceil(this.cdQ)) : '' };
  }
}

export { SKUP, Skup };
