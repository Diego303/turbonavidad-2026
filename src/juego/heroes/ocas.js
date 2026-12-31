/**
 * El cabr*n de las ocas: no dispara, reparte. Cada oca pica a uno, se va enfadando y pega más; al volver a su lado se calma.
 * No eligen a quién: van a donde se las manda, y si ese cae saltan una sola vez a otro que tengan al lado.
 *   l: { i, jefa, est, p, yaw, o, enf, … }   la primera es La Jefa: va pegada a él, sale la última y pega más
 *   est: mano → bala → pica → vuelve; además, `va` (cambia de enemigo), `uve` (el Silbido) y `susto`
 * Las que van con él le cubren (`coraza`) y le llevan en volandas: mandarlas todas pega más, pero lo deja solo.
 */
import { S } from '../../nucleo/audio.js';
import { E, toma } from '../../nucleo/entrada.js';
import { $, TAU, TI, amor, ang, clamp, hayDOM, hyp, lerp, pon, rnd, suave, v3 } from '../../nucleo/util.js';
import { _a, _m } from '../../actores/rig.js';
import { OCA } from '../personajes.js';
import { Heroe } from './heroe.js';
import { Pinceles } from './pinceles.js';

const OCAS = {
  corre: 0.95,
  /** Con cuántas sale y cuántas caben. Los repuestos que ya no caben dan `sobra` de daño a todas. */
  n: 5,
  tope: 8,
  sobra: 0.1,
  /** `gira`: lo que corrige el rumbo hacia aquel al que va, en radianes por segundo. */
  lanza: { d: 0.6, cada: 0.25, lejos: 16, vel: 34, cono: 0.16, gira: 2.6 },
  /** `salta`: hasta dónde busca a otro cuando el suyo cae. `a`: cuánto activa los objetos un picotazo. */
  pica: { d: 0.35, cada: 0.4, salta: 5, a: 0.1 },
  enfado: { cada: 2, tope: 3, mas: 0.15 },
  jefa: 1.5,
  /** Lo que quita al daño recibido cada una de las que lleva al lado. */
  guarda: 0.05,
  /** Si se aleja más, vuelven solas. */
  correa: 22,
  susto: 2,
  vuelo: { lejos: [7, 15], vel: 15, cd: 4, alto: 3.4, tope: 9, r: 2.6 },
  garrota: { d: 1.8, marca: 4, prisa: 1.3 },
  /** `forma`: lo que tardan en ponerse en uve; `pasa`: en recorrer el pasillo. `culo`: La Jefa, que llega tarde. */
  silbido: { cd: 9, largo: 18, ancho: 5, d: 0.8, mas: 0.3, forma: 0.28, pasa: 0.45, r: 0.95, culo: { tarda: 0.5, r: 2.8 } },
  vel: { va: 24, vuelve: 18 },
};
const PI = Math.PI,
  POR = (OCAS.vuelo.lejos[1] - OCAS.vuelo.lejos[0]) / OCAS.n, // metros de vuelo que da cada una
  PICO = Object.freeze({ n: 1, ya: [], a: OCAS.pica.a }),
  /** Las que aceptan otra orden. */
  SUELTA = new Set(['pica', 'va', 'vuelve']),
  /** Cada cuánto se apunta por dónde ha pasado, y lo separadas que van en la fila. */
  HUELLA = 0.22,
  FILA = [1, 0.66],
  BLANCO = '#f4f1e8',
  ROJO = '#ff3b2a';
/** Forma del vuelo: sube deprisa, planea y baja. De 0 a 1. */
const arco = (k) => suave(0, 0.28, k) * (1 - suave(0.66, 1, k));
/** Qué hace cada una según cómo esté. */
const HACE = { mano: 'sigue', bala: 'sale', va: 'busca', pica: 'picotea', vuelve: 'regresa', susto: 'huye', uve: 'barre' };
class Ocas extends Heroe {
  constructor(J) {
    super(J);
    this.pin = new Pinceles(J);
    this.cdE = this.cdQ = 0;
    this.maxE = OCAS.vuelo.cd;
    this.maxQ = OCAS.silbido.cd;
    this.mas = 1;
    this.vue = null; // el vuelo en curso
    this.sil = null; // el silbido en curso
    this.mk = null; // el marcado con la garrota: { m, t }
    this.gol = this.lan = this.sop = 0; // garrotazo, brazo que manda y soplido
    this.tN = this.tH = -9; // hasta cuándo no avisa de que no quedan, ni dice nada
    this.ras = [];
    this.l = [];
    this.rastro();
    for (let i = 0; i < OCAS.n; i++) this.nace();
  }
  nace() {
    const i = this.l.length,
      p = this.fila(i, v3());
    p.y = this.J.w.piso(p.x, p.z, this.j.b.p.y + 0.6);
    this.l.push({
      i,
      jefa: !i,
      est: 'mano',
      p,
      pp: p.clone(),
      yaw: this.j.yaw,
      py: this.j.yaw,
      o: null, // a quién va o a quién pica
      t: 0,
      tP: 0, // hasta el siguiente picotazo
      tE: 0, // lo que lleva picando desde el último enfado
      enf: 0,
      sal: false, // ya ha saltado una vez sola
      b: null, // su proyectil, recién lanzada
      a: 0,
      u: null, // su carril en la uve
    });
  }
  get vel() {
    return OCAS.corre;
  }
  get aSalvo() {
    return !!this.vue;
  }
  /** Las que lleva al lado. */
  get juntas() {
    let n = 0;
    for (const o of this.l) if (o.est === 'mano') n++;
    return n;
  }
  get coraza() {
    return 1 - OCAS.guarda * this.juntas;
  }
  /** Cuánto pega una, respecto a las demás recién salidas. */
  brio(o, enf = OCAS.enfado.mas) {
    return (1 + enf * o.enf) * (o.jefa ? OCAS.jefa : 1) * this.mas;
  }

  /* ── la fila ── */
  rastro() {
    const p = this.j.b.p,
      r = this.ras,
      u = r.at(-1),
      d = u ? hyp(p.x - u.x, p.z - u.z) : 99;
    if (d > 4) {
      /* acaba de llegar: como si viniera de detrás */
      const y = this.j.yaw;
      r.length = 0;
      for (let i = 40; i >= 0; i--) r.push({ x: p.x - Math.sin(y) * i * HUELLA, z: p.z - Math.cos(y) * i * HUELLA });
    } else if (d > HUELLA) {
      r.push({ x: p.x, z: p.z });
      if (r.length > 60) r.shift();
    }
  }
  /** Sitio de la número `k` en la fila. */
  fila(k, o) {
    const r = this.ras,
      i = Math.max(1, r.length - 1 - Math.round((FILA[0] + FILA[1] * k) / HUELLA)),
      a = r[i],
      b = r[i - 1] || a,
      l = hyp(a.x - b.x, a.z - b.z) || 1,
      s = (k % 2 ? 0.2 : -0.2) / l;
    return o.set(a.x + (a.z - b.z) * s, 0, a.z - (a.x - b.x) * s);
  }
  sigue(o, dj) {
    const p = this.j.b.p,
      w = this.J.w,
      k = this.orden++;
    if (this.vue) return void o.p.set(p.x, p.y + 1.6, p.z);
    this.fila(k, _a);
    const x = _a.x - o.p.x,
      z = _a.z - o.p.z,
      d = hyp(x, z),
      v = Math.min(15, d * 8) * dj;
    if (d > 0.03) {
      o.p.x += (x / d) * Math.min(d, v);
      o.p.z += (z / d) * Math.min(d, v);
    }
    o.yaw += ang(o.yaw, d > 0.35 ? Math.atan2(x, z) : Math.atan2(p.x - o.p.x, p.z - o.p.z)) * Math.min(1, dj * 9);
    o.p.y = amor(o.p.y, w.piso(o.p.x, o.p.z, p.y + 0.6) + clamp((d - 2.5) * 0.5, 0, 1.8), 14, dj);
  }
  /** Vuela hacia un punto por encima de lo que haya en medio. Devuelve lo que le falta en llano. */
  vuelaA(o, x, y, z, v, dj) {
    const a = x - o.p.x,
      b = z - o.p.z,
      l = hyp(a, b),
      s = Math.min(l, v * dj);
    if (l > 0.01) {
      o.p.x += (a / l) * s;
      o.p.z += (b / l) * s;
      o.yaw += ang(o.yaw, Math.atan2(a, b)) * Math.min(1, dj * 14);
    }
    let alto = y + Math.min(2, l * 0.3);
    if (l > 1.2) alto = Math.max(alto, Math.min(y + 9, this.J.w.techo(o.p.x, o.p.z) + 0.3));
    o.p.y = amor(o.p.y, alto, 11, dj);
    return l - s;
  }
  /** Se ha quedado demasiado atrás. */
  perdida(o) {
    const p = this.j.b.p;
    return hyp(o.p.x - p.x, o.p.z - p.z) > OCAS.correa;
  }
  /** Grandes a propósito: a las finas se las come el contorno. */
  plumas(p, n = 5) {
    for (let i = 0; i < n; i++)
      this.J.tr.pon(p, v3(rnd(-2.6, 2.6), rnd(1, 4.5), rnd(-2.6, 2.6)), [rnd(0.13, 0.18), 0.04, rnd(0.3, 0.42)], BLANCO, rnd(0.8, 1.6));
  }

  /* ── ¡hala, a por él! ── */
  dispara(o, f) {
    const { J, j } = this,
      L = OCAS.lanza;
    if (J.lanza > 0) return super.dispara(o, f);
    const e = this.aQuien(f),
      q = this.siguiente();
    J.cdA = L.cada;
    if (!q) return this.redirige(e);
    J.loc?.accion?.('b0', f);
    this.lan = 0.42;
    const b = J.bala('oca', o, J.apuntaA(o, f, L.lejos + 1, L.cono, L.vel).multiplyScalar(L.vel), J, {
      como: 'oca',
      g: 0,
      dura: L.lejos / L.vel,
      propia: 1,
      reb: 0,
      oca: q,
      estela() {},
    });
    b.alFin = (m) => this.llega(q, m);
    Object.assign(q, { est: 'bala', b, o: e, sal: false, t: 0, de: q.p.clone() });
    if (this.vue) this.acorta();
    S.grazna();
    J.oyen(j.b.p, 7);
    J.mis.lanza?.(J, f);
    return true;
  }
  /** La que sale ahora: cualquiera antes que La Jefa. */
  siguiente() {
    let me = null;
    for (const o of this.l) if (o.est === 'mano' && (!me || me.jefa)) me = o;
    return me;
  }
  /** A quien señala; con mando o en el móvil, al más centrado de los que tiene delante. */
  aQuien(f) {
    const { J } = this,
      p = this.j.b.p,
      m = J.mirE;
    if (m && !m.ko && hyp(m.b.p.x - p.x, m.b.p.z - p.z) < OCAS.correa) return m;
    let me = null,
      mc = 0.94;
    for (const q of J.malos) {
      if (q.ko || q.duerme) continue;
      const x = q.b.p.x - p.x,
        z = q.b.p.z - p.z,
        l = hyp(x, z) || 1,
        c = (x * f.x + z * f.z) / l;
      if (l < OCAS.lanza.lejos + 2 && c > mc) {
        mc = c;
        me = q;
      }
    }
    return me;
  }
  /** Sin ninguna en la mano: la suelta más cercana cambia de enemigo. */
  redirige(e) {
    const { J } = this;
    let me = null,
      mm = 1e9;
    if (e)
      for (const o of this.l) {
        if (!SUELTA.has(o.est) || o.o === e) continue;
        const d = o.p.distanceTo(e.b.p);
        if (d < mm) {
          mm = d;
          me = o;
        }
      }
    if (me) {
      this.lan = 0.42;
      this.manda(me, e);
      S.grazna(me.enf);
      return true;
    }
    if (!e && J.t > this.tN) {
      this.tN = J.t + 1.8;
      S.tic();
      J.texto('Están todas fuera', this.j.b.p);
    }
    return false;
  }
  manda(o, e, sal = false) {
    o.est = 'va';
    o.o = e;
    o.sal = sal;
    o.t = 0;
  }
  sale(o, dj, dt) {
    const b = o.b,
      e = o.o,
      L = OCAS.lanza;
    if (!b || b.f) return void (o.est = 'vuelve');
    o.t += dt;
    /* se corrige sola hacia el que le han dicho, sin dar la vuelta */
    if (e && !e.ko) {
      const v = hyp(b.v.x, b.v.z) || 1,
        y = Math.atan2(b.v.x, b.v.z),
        g = ang(y, Math.atan2(e.b.p.x - b.p.x, e.b.p.z - b.p.z));
      if (Math.abs(g) < 1) {
        const a = y + clamp(g, -L.gira * dt, L.gira * dt);
        b.v.x = Math.sin(a) * v;
        b.v.z = Math.cos(a) * v;
      }
    }
    o.yaw = Math.atan2(b.v.x, b.v.z);
    _a.set(b.p.x, b.p.y - 0.4, b.p.z);
    o.p.lerpVectors(o.de, _a, Math.min(1, o.t / 0.1));
  }
  /** Se acabó el vuelo: en alguien, contra algo o en nada. */
  llega(o, m) {
    if (o.est !== 'bala') return;
    o.b = null;
    if (m?.vidaM) {
      this.plumas(o.p, 3);
      return m.ko ? this.salta(o) : this.posa(o, m);
    }
    if (m) {
      this.plumas(o.p, 6);
      S.grazna(1);
    }
    o.est = 'vuelve';
  }
  posa(o, m, ya) {
    o.est = 'pica';
    o.o = m;
    o.tP = ya ? 0 : OCAS.pica.cada;
    o.a = Math.atan2(o.p.x - m.b.p.x, o.p.z - m.b.p.z);
  }
  busca(o, dj) {
    const m = o.o;
    if (!m || m.ko) return this.salta(o);
    if (this.perdida(o)) return void (o.est = 'vuelve');
    if (this.vuelaA(o, m.b.p.x, m.b.p.y + 0.3, m.b.p.z, OCAS.vel.va, dj) < 0.5 + 0.35 * m.c.esc) this.posa(o, m, true);
  }

  /* ── a picotazos ── */
  picotea(o, dj) {
    const { J } = this,
      P = OCAS.pica,
      F = OCAS.enfado,
      m = o.o;
    if (m.ko) return this.salta(o);
    if (this.perdida(o)) return void (o.est = 'vuelve');
    /* alrededor, cada una por su lado */
    let n = 0,
      k = 0;
    for (const q of this.l)
      if (q.est === 'pica' && q.o === m) {
        if (q === o) k = n;
        n++;
      }
    const base = this.l.find((q) => q.est === 'pica' && q.o === m).a,
      a = k ? base + (k * TAU) / n : o.a,
      r = 0.3 + 0.42 * m.c.esc + (o.jefa ? 0.15 : 0),
      x = m.b.p.x + Math.sin(a) * r,
      z = m.b.p.z + Math.cos(a) * r,
      g = 1 - Math.exp(-15 * dj);
    o.p.x += (x - o.p.x) * g;
    o.p.z += (z - o.p.z) * g;
    /* a los grandes les saltan a la cara */
    o.p.y += (m.b.p.y + 0.12 + 0.55 * (m.c.esc - 0.8) + 0.12 * Math.sin(J.t * 9 + o.i * 2) - o.p.y) * g;
    o.yaw += ang(o.yaw, Math.atan2(m.b.p.x - o.p.x, m.b.p.z - o.p.z)) * g;
    if (o.enf < F.tope && (o.tE += dj) >= F.cada) {
      o.tE = 0;
      o.enf++;
      S.grazna(o.enf);
      J.chispa(_a.set(o.p.x, o.p.y + 0.9, o.p.z), 4 + 3 * o.enf, [8, 2, 0.6]);
      if (o.enf === F.tope) J.ono('¡CUAAC!', v3(o.p.x, o.p.y + 0.6, o.p.z), 'p');
    }
    if ((o.tP -= dj * (this.mk?.m === m ? OCAS.garrota.prisa : 1)) > 0) return;
    o.tP += P.cada;
    S.pica(o.enf);
    J.rie.sec(m, J.rie.dano * P.d * this.brio(o), 'pico', PICO);
  }
  /** El suyo ha caído: salta a otro que tenga al lado, pero una vez nada más. */
  salta(o) {
    let me = null,
      mm = OCAS.pica.salta;
    if (!o.sal)
      for (const m of this.J.malos) {
        if (m.ko || m.duerme || Math.abs(m.b.p.y - o.p.y) > 3) continue;
        const d = hyp(m.b.p.x - o.p.x, m.b.p.z - o.p.z);
        if (d < mm) {
          mm = d;
          me = m;
        }
      }
    if (me) this.manda(o, me, true);
    else o.est = 'vuelve';
  }
  regresa(o, dj) {
    const p = this.j.b.p,
      l = hyp(p.x - o.p.x, p.z - o.p.z);
    if (this.vuelaA(o, p.x, p.y + 0.2, p.z, OCAS.vel.vuelve + 0.5 * l, dj) < 1.4) this.calma(o);
  }
  /** A su lado: se le pasa el enfado. */
  calma(o) {
    Object.assign(o, { est: 'mano', o: null, u: null, b: null, enf: 0, tE: 0, sal: false });
  }
  asusta(p, r) {
    let n = 0;
    for (const o of this.l) {
      if (!SUELTA.has(o.est) || hyp(o.p.x - p.x, o.p.z - p.z) > r + 0.4) continue;
      o.est = 'susto';
      o.t = OCAS.susto;
      o.a = Math.atan2(o.p.x - p.x, o.p.z - p.z) + rnd(-0.5, 0.5);
      this.plumas(o.p, 8);
      S.grazna(4);
      if (!n++) this.J.texto('¡Se asustan!', o.p);
    }
  }
  huye(o, dj) {
    o.t -= dj;
    if (o.t <= 0) return void (o.est = 'vuelve');
    const v = lerp(2, 9, o.t / OCAS.susto) * dj;
    o.a += dj * 2.2;
    o.p.x += Math.sin(o.a) * v;
    o.p.z += Math.cos(o.a) * v;
    o.p.y = amor(o.p.y, Math.max(this.j.b.p.y + 2.2, this.J.w.techo(o.p.x, o.p.z) + 0.4), 5, dj);
    o.yaw = o.a;
  }

  /* ── vuelo regional ── */
  movil(o, f, x, z) {
    const { J, j } = this,
      V = OCAS.vuelo,
      p = j.b.p;
    if (this.vue || this.cdE > 0) return S.tic();
    const m = hyp(x, z),
      tecla = m > 0.1,
      dx = tecla ? x / m : f.x,
      dz = tecla ? z / m : f.z,
      n = this.juntas,
      L = Math.min(V.lejos[1], V.lejos[0] + POR * n),
      b = this.sitio(dx, dz, tecla ? L : clamp(hyp(J.mir.x - p.x, J.mir.z - p.z), 3, L)) || p.clone();
    this.vue = {
      a: p.clone(),
      b,
      dx,
      dz,
      L,
      s: 0,
      l: Math.max(0.5, hyp(b.x - p.x, b.z - p.z)),
      yaw: Math.atan2(dx, dz),
      alto: this.sube(p, b),
    };
    this.cdE = this.maxE = V.cd * J.kGan;
    j.dash = 0;
    j.tir = null;
    j.casi = 0.32;
    J.ono(n ? '¡FLAP FLAP!' : '¡HOP!', v3(p.x, p.y + 0.2, p.z), 'p');
    S.aletea();
    if (n) S.grazna(1);
    J.polvo(p, 14, 1.2);
    if (n) this.plumas(v3(p.x, p.y + 1.8, p.z), 4 + 2 * n);
  }
  /** Lo que hay que subir para no llevarse nada por delante de `a` a `b`. */
  sube(a, b) {
    const V = OCAS.vuelo;
    let y = V.alto;
    for (let k = 0.08; k < 0.95; k += 0.06)
      y = Math.max(y, (this.J.w.techo(lerp(a.x, b.x, k), lerp(a.z, b.z, k)) + 0.7 - lerp(a.y, b.y, k)) / Math.max(0.4, arco(k)));
    return Math.min(V.tope, y);
  }
  /** Una menos tirando de él: cae antes, si hay dónde. */
  acorta() {
    const s = this.vue,
      p = this.j.b.p,
      va = s.s;
    s.L -= POR;
    /* `sitio` mide desde donde está ahora */
    const b = this.sitio(s.dx, s.dz, Math.max(0, s.L - va), 0.6);
    if (!b || hyp(b.x - s.a.x, b.z - s.a.z) > s.l) return;
    s.a.set(p.x - s.dx * va, s.a.y, p.z - s.dz * va);
    s.b = b;
    s.l = va + hyp(b.x - p.x, b.z - p.z);
  }
  vuela(dj) {
    const { J, j } = this,
      s = this.vue,
      V = OCAS.vuelo,
      b = j.b;
    s.s += V.vel * dj;
    const k = Math.min(1, s.s / s.l),
      y = lerp(s.a.y, s.b.y, k) + s.alto * arco(k);
    b.p.x = lerp(s.a.x, s.b.x, k);
    b.p.z = lerp(s.a.z, s.b.z, k);
    b.p.y = k < 1 ? amor(b.p.y, y, 34, dj) : s.b.y;
    b.v.set(s.dx * V.vel, 0, s.dz * V.vel);
    b.suelo = false;
    if (k < 1) return;
    this.vue = null;
    b.v.multiplyScalar(0.4);
    b.suelo = true;
    /* las que lo traían aterrizan a su alrededor */
    this.orden = 0;
    for (const o of this.l)
      if (o.est === 'mano') {
        const a = s.yaw + PI + (this.orden++ - 1.5) * 0.7;
        o.p.set(b.p.x + Math.sin(a) * 1.1, b.p.y + 0.9, b.p.z + Math.cos(a) * 1.1);
        o.pp.copy(o.p);
      }
    J.polvo(b.p, 16, 1.2);
    J.sacude(0.16);
    S.golpe();
    J.oyen(b.p, 8);
    let n = 0;
    for (const m of J.malos) {
      if (m.ko || m.duerme || Math.abs(m.b.p.y - b.p.y) > 2 || hyp(m.b.p.x - b.p.x, m.b.p.z - b.p.z) > V.r) continue;
      m.alerta();
      if (n++ < 4) J.mis.engancha?.(J, m);
    }
    if (this.quiere) this.especial(this.quiere);
    this.quiere = null;
  }
  mando(x, z, f, dt, dj) {
    const { J, j } = this,
      s = this.vue;
    if (!s) return false;
    j.pp.copy(j.b.p);
    j.esperas(dj);
    j.yaw += ang(j.yaw, s.yaw) * Math.min(1, dj * 16);
    if (J.cdA <= 0 && (toma('b0', 190) || (E.bot[0] && (J.lanza || J.mis.seguida)))) {
      const p = j.b.p;
      this.dispara(v3(p.x + f.x * 0.3, p.y + 1.05, p.z + f.z * 0.3), f);
    }
    return true;
  }
  /** Lo que sigue la cámara: en el aire, el sitio del suelo por el que va. */
  centro() {
    const s = this.vue,
      j = this.j;
    if (!s) return null;
    return v3().lerpVectors(j.pp, j.b.p, this.J.al).setY(this.suelo);
  }
  /** Altura del suelo por el que va mientras vuela. */
  get suelo() {
    const s = this.vue;
    return lerp(s.a.y, s.b.y, Math.min(1, s.s / s.l));
  }
  get alza() {
    return this.vue ? 0.5 * Math.max(0, this.j.b.p.y - this.suelo) : 0;
  }

  /* ── garrotazo ── */
  golpea(f) {
    const { J } = this,
      p = this.j.b.p,
      y = Math.atan2(f.x, f.z);
    this.gol = this.d.golpe.t;
    S.garrota();
    for (let i = 0; i < 12; i++) {
      const u = i / 11,
        a = y + lerp(-1.1, 0.7, u), // de su derecha a su izquierda
        r = 1.5 + 0.4 * Math.sin(u * PI);
      J.lz.pon(p.x + Math.sin(a) * r, p.y + lerp(2, 0.5, u), p.z + Math.cos(a) * r, 0, 0, 0, 0.09 + 0.12 * u, 0.15, [2.6, 1.9, 1.1], 1);
    }
  }
  fuerza(m, como) {
    if (como === 'patada') return OCAS.garrota.d;
    if (como === 'oca') return OCAS.lanza.d * this.brio(m.por?.oca || this.l[1]);
    if (como === 'uve' || como === 'culo') return this.duro;
  }
  acierta(m, como) {
    if (como !== 'patada') return;
    /* si pilla a varios, van a por el que más aguanta */
    if (this.mk && this.mk.h === this.J.pataH && this.mk.m.vida >= m.vida) return;
    this.mk = { m, t: OCAS.garrota.marca, h: this.J.pataH, ya: false };
  }
  /** Habla poco, y siempre para quitarse de en medio. */
  baja(m) {
    if (!(m.jefe || m.el) || this.J.t < this.tH) return;
    this.tH = this.J.t + 20;
    this.J.texto(m.jefe ? 'Yo no he sido' : 'Es que tienen carácter', this.j.b.p);
  }
  justa() {
    this.cdQ = Math.max(0, this.cdQ - 1);
  }

  /* ── silbido ── */
  especial(f) {
    const { J, j } = this,
      Q = OCAS.silbido,
      p = j.b.p;
    if (this.vue) return void (this.quiere = f);
    if (this.cdQ > 0) {
      S.tic();
      return J.texto('Aún no', p);
    }
    const l = this.l.filter((o) => o.est !== 'susto' && o.est !== 'uve'),
      uve = l.filter((o) => !o.jefa);
    if (!l.length) {
      S.tic();
      return J.texto('No te oyen', p);
    }
    const e = this.aQuien(f),
      d = e ? hyp(e.b.p.x - p.x, e.b.p.z - p.z) : clamp(hyp(J.mir.x - p.x, J.mir.z - p.z), 3, Q.largo);
    this.sil = { x: p.x, y: p.y, z: p.z, dx: f.x, dz: f.z, m: e, c: v3(p.x + f.x * d, p.y, p.z + f.z * d), t: 0 };
    if (e) this.sil.c.copy(e.b.p);
    uve.forEach((o, i) => {
      const la = uve.length > 1 ? (i / (uve.length - 1) - 0.5) * (Q.ancho - 1.6) : 0;
      this.llama(o, { la, z: Q.largo + Math.abs(la) * 0.9 });
    });
    if (l.length > uve.length) this.llama(this.l[0], { la: 0, z: 0 });
    this.cdQ = this.maxQ = Q.cd * J.rie.kQ;
    this.sop = 0.55;
    J.rie.ef.q();
    J.ono('¡FIUUU!', v3(p.x, p.y + 0.9, p.z), 'g');
    S.silbido();
    J.oyen(p, 18);
  }
  llama(o, u) {
    /* la que iba por el aire deja de ser un proyectil */
    if (o.b) {
      o.b.alFin = null;
      o.b.dura = 0;
      o.b = null;
    }
    o.est = 'uve';
    o.t = 0;
    o.u = { ...u, de: o.p.clone(), ya: new Set() };
  }
  /** Se ponen en uve al fondo del pasillo y vuelven por él hasta su mano. */
  barre(o, dj) {
    const { J } = this,
      Q = OCAS.silbido,
      s = this.sil,
      u = o.u,
      p = this.j.b.p;
    if (o.jefa) return this.culetazo(o, dj);
    o.t += dj;
    const ax = s.x + s.dx * u.z + s.dz * u.la,
      az = s.z + s.dz * u.z - s.dx * u.la;
    if (o.t < Q.forma) {
      const k = suave(0, 1, o.t / Q.forma);
      o.p.set(lerp(u.de.x, ax, k), lerp(u.de.y, s.y + 1, k) + 3 * Math.sin(k * PI), lerp(u.de.z, az, k));
      o.yaw = Math.atan2(ax - u.de.x, az - u.de.z);
      return;
    }
    const k = Math.min(1, (o.t - Q.forma) / Q.pasa),
      x = o.p.x,
      z = o.p.z;
    o.p.set(
      lerp(ax, p.x + s.dz * u.la * 0.4, k),
      lerp(s.y + 1, p.y + 0.5, k) + 0.3 * Math.sin(k * PI),
      lerp(az, p.z - s.dx * u.la * 0.4, k),
    );
    const a = o.p.x - x,
      b = o.p.z - z,
      l = hyp(a, b) || 1;
    o.yaw = Math.atan2(a, b);
    this.duro = (Q.d + Q.mas * o.enf) * this.mas;
    for (const e of J.malos) {
      if (e.ko || e.duerme || u.ya.has(e) || Math.abs(e.b.p.y - s.y) > 4) continue;
      const t = clamp(((e.b.p.x - x) * a + (e.b.p.z - z) * b) / l, 0, l);
      if (hyp(x + (a / l) * t - e.b.p.x, z + (b / l) * t - e.b.p.z) > Q.r + 0.55 * (e.c.esc - 1) + (e.jefe ? 0.5 : 0)) continue;
      u.ya.add(e);
      e.por = { k: 'oca', eco: 1 };
      e.cae(v3(a / l, 0, b / l), 4, 2.8, 'uve', 1);
    }
    if (Math.random() < dj * 14) this.plumas(o.p, 1);
    if (k >= 1) this.calma(o);
  }
  /** Lo que tarda La Jefa en caer desde que se silba. */
  get tarda() {
    const Q = OCAS.silbido;
    return Q.forma + Q.pasa + Q.culo.tarda;
  }
  culetazo(o, dj) {
    const { J } = this,
      Q = OCAS.silbido,
      s = this.sil,
      T = this.tarda,
      u = o.u;
    o.t += dj;
    /* sigue al suyo hasta que se deja caer */
    if (s.m && !s.m.ko && o.t < T - 0.25) s.c.copy(s.m.b.p);
    const k = suave(0, 1, o.t / (T - 0.25)),
      cae = clamp((o.t - T + 0.25) / 0.25, 0, 1),
      c = s.c;
    o.p.set(lerp(u.de.x, c.x, k), lerp(lerp(u.de.y, c.y + 5, k), c.y + 0.1, cae * cae), lerp(u.de.z, c.z, k));
    if (k < 1) o.yaw = Math.atan2(c.x - u.de.x, c.z - u.de.z);
    o.cae = cae;
    if (o.t < T) return;
    o.cae = 0;
    this.duro = (Q.d + Q.mas * o.enf) * OCAS.jefa * this.mas;
    J.sacude(0.4);
    J.ono('¡PLOF!', v3(c.x, c.y + 0.4, c.z), 'g');
    S.plof();
    S.patada();
    J.polvo(c, 22, 1.5);
    this.plumas(v3(c.x, c.y + 0.5, c.z), 12);
    J.w.ras.pon(c.x, c.z, 1.6, 1.6, 0, 1);
    J.oyen(c, 12);
    for (const e of J.malos) {
      if (e.ko || e.duerme || Math.abs(e.b.p.y - c.y) > 3) continue;
      const d = v3(e.b.p.x - c.x, 0, e.b.p.z - c.z),
        l = d.length();
      if (l > Q.culo.r + 0.5 * (e.c.esc - 1)) continue;
      e.por = { k: 'oca', eco: 1 };
      e.cae(l > 0.1 ? d.multiplyScalar(1 / l) : d.set(s.dx, 0, s.dz), 9, 4, 'culo', 0);
    }
    o.est = 'vuelve';
  }

  /** Caramelo duro: de una oca a otro enemigo salta un huevo. */
  rebote(o, d, e) {
    this.J.bala('huevo', o, d.clone().multiplyScalar(30), this.J, {
      como: 'rebote',
      g: 0,
      dura: 0.5,
      propia: 1,
      reb: 0,
      ...e,
      estela() {},
    });
  }

  paso(dt, dj) {
    super.paso(dt, dj);
    const { J, l } = this,
      rep = J.rie?.n('baston') || 0,
      caben = Math.min(OCAS.tope, OCAS.n + rep);
    this.cdE -= dj;
    this.cdQ -= dj;
    this.gol -= dj;
    this.lan -= dj;
    this.sop -= dj;
    if (this.vue) this.vuela(dj);
    /* un Bastón de repuesto es una oca más; si se lo llevan, se va con él */
    while (l.length < caben) this.nace();
    if (l.length > caben && l.at(-1).est === 'mano') l.pop();
    this.mas = 1 + OCAS.sobra * Math.max(0, rep - (OCAS.tope - OCAS.n));
    const k = this.mk;
    if (k) {
      if (k.m.ko || (k.t -= dj) <= 0) this.mk = null;
      else if (!k.ya) {
        k.ya = true;
        for (const o of l) if (SUELTA.has(o.est) && (o.o !== k.m || o.est === 'vuelve')) this.manda(o, k.m);
      }
    }
    this.rastro();
    this.orden = 0;
    for (const o of l) {
      o.pp.copy(o.p);
      o.py = o.yaw;
      this[HACE[o.est]](o, dj, dt);
    }
  }

  /* ── lo que se ve ── */
  pose(c) {
    const s = c.oca,
      { J } = this;
    if (!s) return;
    s.gol = this.gol > 0 ? 1 - this.gol / this.d.golpe.t : -1;
    s.lan = clamp(this.lan / 0.42, 0, 1);
    s.sop = clamp(this.sop / 0.55, 0, 1);
    s.vue = this.vue ? 1 : 0;
    s.n = this.juntas;
    s.l.length = this.l.length;
    let k = 0;
    this.l.forEach((o, i) => {
      const q = (s.l[i] ??= { p: v3() });
      q.p.lerpVectors(o.pp, o.p, J.al);
      q.yaw = o.py + ang(o.py, o.yaw) * J.al;
      q.jefa = o.jefa;
      q.enf = o.enf;
      q.pk = o.est === 'pica' ? clamp(1 - o.tP / OCAS.pica.cada, 0, 1) : 0;
      q.k = o.est === 'mano' ? k++ : 0;
      q.modo =
        o.est === 'mano'
          ? this.vue
            ? 'lleva'
            : 'anda'
          : o.est === 'pica' || o.est === 'susto'
            ? o.est
            : o.est === 'uve' && o.jefa && o.cae
              ? 'culo'
              : 'vuela';
    });
  }
  dibuja() {
    if (!hayDOM) return;
    const { J } = this,
      P = this.pin,
      H = J.tropa.t['ocas-huevo'],
      m = this.mk?.m;
    P.z();
    for (const b of J.balas) {
      if (b.k !== 'huevo') continue;
      J.entrePasos(b.p, b.v, _a);
      H.put(_m.makeRotationX(TI.value * 20).setPosition(_a.x, _a.y, _a.z), '#fff');
    }
    if (m && !m.ko) P.suelo('aro', m.c.p.x, m.c.p.y, m.c.p.z, (0.8 + 0.08 * Math.sin(TI.value * 14)) * Math.max(1, m.c.esc), ROJO, 2.2);
    /* dónde va a caer La Jefa */
    const o = this.l[0];
    if (o.est === 'uve') {
      const { c } = this.sil,
        k = clamp(o.t / this.tarda, 0, 1);
      P.suelo('aro', c.x, c.y, c.z, OCAS.silbido.culo.r * lerp(1.35, 1, k), BLANCO, 2.4);
    }
    P.f();
  }
  verE() {
    return { k: 1 - this.cdE / this.maxE, on: !!this.vue };
  }
  verQ() {
    return { k: 1 - this.cdQ / this.maxQ, on: this.l.some((o) => o.est === 'uve') };
  }
  verB() {
    return `<u class="ocs">${`<s class="no">${OCA}</s>`.repeat(OCAS.tope)}</u>`;
  }
  marca() {
    super.marca();
    const e = hayDOM && $('hAm').firstElementChild;
    if (!e?.classList.contains('ocs')) return;
    [...e.children].forEach((q, i) => {
      const o = this.l[i];
      pon(q, 'class', !o ? 'no' : (o.jefa ? 'j ' : '') + (o.est === 'mano' ? '' : o.est === 'susto' ? 'ay' : o.enf > 1 ? 'ro' : 'am'));
    });
  }
}
export { OCAS, Ocas };
