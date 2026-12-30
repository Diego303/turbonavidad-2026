/**
 * Los tres que solo salen en Riesgo de Nieve, sobre la base de `Malo`:
 *   petardero  corre con la mecha encendida y revienta a tu lado. Una patada lo manda contra los suyos
 *   tambor     no pega: mientras toca, los que tiene cerca corren y pegan más
 *   falso      parece un muñeco de nieve hasta que te acercas. Sus bolas frenan
 */
import { Malo, huye } from './enemigo.js';
import { S, aparta, rui, ton } from '../nucleo/audio.js';
import { TAU, amor, clamp, hyp, lerp, rnd, v3 } from '../nucleo/util.js';
import { mueve } from '../mundo/fisica.js';
import { _c } from './rig.js';

const REV = {
  /** `cerca`: a qué distancia se para y prende; `mecha`: lo que tarda en reventar. Lanzado de una patada va a `vel` durante `vuela`. */
  petardero: { cerca: 2.7, mecha: 0.8, r: 3.2, vuela: 0.6, vel: 21, rv: 3.8, golpe: 5, resto: 2 },
  tambor: { r: 10, cada: 0.62, dura: 0.9, vel: 1.3, dano: 1.3, huye: 9, sigue: 15 },
  falso: { ve: 5.2, susto: 0.55, bolas: 3, abre: 0.17, vel: 16, frena: 1.3 },
};

class Petardero extends Malo {
  piensa(dt) {
    if (this.ko) return;
    if (this.va) return this.vuelo(dt);
    const j = this.J.jug.b.p,
      p = this.b.p;
    if (this.arde) {
      /* enganchado o cogido por una habilidad, se le apaga */
      if (this.tirado > 0 || this.preso) this.apaga();
      else {
        this.c.agacha = amor(this.c.agacha, 0.8, 12, dt);
        this.b.v.x = this.b.v.z = 0;
        this.sigue(dt);
        return this.mecha(dt * 3);
      }
    }
    this.c.agacha = amor(this.c.agacha, 0, 12, dt);
    super.piensa(dt);
    if (this.ko || this.est !== 'caza') return;
    this.mecha(dt);
    if (this.los && this.atur <= 0 && !(this.tirado > 0) && Math.abs(j.y - p.y) < 1.7 && hyp(j.x - p.x, j.z - p.z) < REV.petardero.cerca)
      this.prende();
  }
  sigue(dt) {
    const b = this.b,
      c = this.c;
    b.v.y -= 24 * dt;
    mueve(this.J.w, b, dt);
    c.p.copy(b.p);
    c.vel.copy(b.v);
    c.yaw = this.yaw;
  }
  /** Chispas en la punta de la mecha. */
  mecha(dt) {
    if (Math.random() > dt * 26) return;
    const p = this.c.j[2];
    this.J.lz.pon(
      p.x + rnd(-0.05, 0.05),
      p.y + 0.6 * this.c.esc,
      p.z + rnd(-0.05, 0.05),
      rnd(-1.6, 1.6),
      rnd(0.5, 3),
      rnd(-1.6, 1.6),
      rnd(0.2, 0.4),
      rnd(0.12, 0.24),
      [9, 5, 0.9],
      1,
      7,
    );
  }
  prende() {
    const J = this.J,
      p = this.b.p.clone();
    this.arde = true;
    aparta(0.55, 0.6);
    rui(REV.petardero.mecha, 0.16, 2600, 'highpass', 6000);
    J.ono('¡FSSS!', p, 'p');
    this.marca = J.avisa(p, REV.petardero.mecha, () => this.arde && (this.preso ? this.apaga() : this.revienta()), REV.petardero.r);
  }
  apaga() {
    this.arde = false;
    this.J.marcas = this.J.marcas.filter((q) => q !== this.marca);
  }
  /** Llega al final de la mecha: le da a Cardo y también a los suyos. Así no paga nada. */
  revienta() {
    const J = this.J,
      P = REV.petardero,
      p = this.b.p.clone();
    this.arde = false;
    this.sinPaga = this.gasta = true;
    J.rie.zona(p, P.r, this);
    J.rie.ef.revienta(p, P.r, P.resto, 'petardero', null, 0.5);
    this.vida = 0;
    super.cae(v3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), 5, 9, 'boom', 1);
  }
  /** De una patada sale volando hacia el más cercano de los que tenga delante. */
  cae(dir, f, ar, como, pt) {
    if (this.ko || this.va) return;
    if (como !== 'patada') return super.cae(dir, f, ar, como, pt);
    const J = this.J,
      p = this.b.p;
    if (this.arde) this.apaga();
    let mm = 15,
      d = dir;
    for (const m of J.malos) {
      const x = m.b.p.x - p.x,
        z = m.b.p.z - p.z,
        l = hyp(x, z);
      if (m === this || m.ko || l < 0.5 || l > mm || (x * dir.x + z * dir.z) / l < 0.78) continue;
      mm = l;
      d = v3(x / l, 0, z / l);
    }
    this.tirado = 0;
    this.va = { d: d.clone(), t: 0 };
    this.b.v.y = 5;
    J.ono('¡DEVUELTO!', p);
    S.silba(0.6);
  }
  vuelo(dt) {
    const J = this.J,
      P = REV.petardero,
      b = this.b,
      V = this.va;
    V.t += dt;
    b.v.x = V.d.x * P.vel;
    b.v.z = V.d.z * P.vel;
    this.yaw += dt * 20;
    this.c.aire = 1;
    this.sigue(dt);
    this.mecha(dt * 4);
    const toca = J.malos.some(
      (m) => m !== this && !m.ko && Math.abs(m.b.p.y - b.p.y) < 2.4 && hyp(m.b.p.x - b.p.x, m.b.p.z - b.p.z) < 1 + (m.radio || 0),
    );
    if (!toca && !(b.pared?.v > 4) && V.t < P.vuela) return;
    this.va = null;
    this.gasta = true;
    J.rie.ef.revienta(b.p, P.rv, P.golpe, 'pata', { n: 1, ya: [] }, 0.6);
    J.ono('¡BUUUM!', b.p, 'g');
    J.sacude(0.35);
    this.vida = 0;
    super.cae(V.d, 9, 7, 'boom', 1);
  }
  /** Tumbado de cualquier otra forma, lo que lleva encima estalla y les da a los que tenga al lado. */
  alCaer() {
    if (this.gasta) return;
    const p = this.b.p.clone(),
      r = this.J.rie;
    this.J.luego(0.25, () => r.ef.revienta(p, REV.petardero.r, REV.petardero.resto, 'petardero'));
  }
}

class Tamborilero extends Malo {
  constructor(...a) {
    super(...a);
    this.son = rnd(REV.tambor.cada);
    this.manos = [v3(), v3()];
  }
  /** Se aparta de Cardo, pero no se queda solo: si está lejos, vuelve. */
  huida() {
    const J = this.J,
      p = this.b.p,
      j = J.jug.b.p,
      h = huye(this, REV.tambor.huye);
    if (h || hyp(p.x - j.x, p.z - j.z) < REV.tambor.sigue) return h;
    return J.w.baja(p.x, p.z, _c) ? [_c.x, _c.z] : null;
  }
  piensa(dt) {
    super.piensa(dt);
    const toca = !this.ko && this.est === 'caza' && !(this.tirado > 0) && this.atur <= 0;
    this.c.ma = toca ? this.manos : null;
    if (!toca) return;
    if ((this.son -= dt) <= 0) {
      this.son += REV.tambor.cada;
      this.izq = !this.izq;
      this.toque();
    }
    /* una mano baja mientras la otra sube */
    const s = this.c.esc,
      k = Math.sin((1 - this.son / REV.tambor.cada) * Math.PI),
      sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw);
    for (const i of [0, 1]) {
      const x = (i ? 0.2 : -0.2) * s,
        z = 0.42 * s,
        y = 1.12 + 0.42 * (this.izq === !!i ? k : 0.35 * (1 - k));
      this.manos[i].set(this.b.p.x + x * cy + z * sy, this.b.p.y + y * s, this.b.p.z - x * sy + z * cy);
    }
  }
  /** Cada golpe anima un rato a los que lo oyen. Se ve la onda y una chispa en cada uno. */
  toque() {
    const J = this.J,
      T = REV.tambor,
      p = this.b.p,
      v = clamp(1.2 - hyp(p.x - J.jug.b.p.x, p.z - J.jug.b.p.z) / 30, 0, 1);
    if (v > 0.05) {
      ton(96, 0.2, 0.3 * v, 'sine', 46);
      rui(0.06, 0.12 * v, 900, 'bandpass', 300);
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU,
        x = Math.sin(a),
        z = Math.cos(a);
      J.lz.pon(p.x + x, p.y + 0.25, p.z + z, x * 24, 0, z * 24, 0.36, 0.2, [6, 3.4, 0.5], 0.9);
    }
    for (const m of J.malos) {
      if (m === this || m.ko || m.jefe || m.duerme || hyp(m.b.p.x - p.x, m.b.p.z - p.z) > T.r) continue;
      m.brio = J.t + T.dura;
      m.ojo(_c);
      J.lz.pon(_c.x, _c.y + 0.5, _c.z, 0, 2.4, 0, 0.4, 0.3, [7, 4, 0.6], 1);
    }
  }
}

class Falso extends Malo {
  constructor(...a) {
    super(...a);
    this.duerme = true;
    this.b.r = 0.45;
    this.c.posa = (dt) => posaNieve(this.c, dt);
    this.c.ciego = true;
    this.c.posa(0.016);
  }
  alerta(g) {
    if (!this.duerme) super.alerta(g);
  }
  oye(...a) {
    if (!this.duerme) super.oye(...a);
  }
  despierta() {
    if (!this.duerme || this.ko) return;
    const J = this.J,
      p = this.b.p;
    this.duerme = this.c.ciego = false;
    this.est = 'caza';
    this.cd = 0.5;
    this.atur = REV.falso.susto;
    this.c.susto = 1;
    this.yaw = Math.atan2(J.jug.b.p.x - p.x, J.jug.b.p.z - p.z);
    J.vistos++;
    J.ono('¡BU!', p);
    J.polvo(p, 22, 1.5);
    S.alerta();
  }
  piensa(dt) {
    if (this.ko) return;
    const p = this.b.p,
      j = this.J.jug.b.p;
    if (this.duerme) {
      this.c.p.copy(p);
      if (hyp(p.x - j.x, p.z - j.z) > REV.falso.ve && !(this.vida < this.vidaM) && !(this.tirado > 0)) return;
      this.despierta();
    }
    super.piensa(dt);
    const k = this.c.lanza || 0;
    this.c.lanza = this.ap > 0 ? 1 - this.ap / this.apT : k > 0 ? -1 : Math.min(0, k + dt * 4);
  }
  cae(...a) {
    super.cae(...a);
    if (this.ko) this.J.polvo(this.b.p, 34, 2);
    else this.despierta();
  }
  /** Tres bolas en abanico, más lentas que una brasa. Quien frena es `Riesgo.pupa`. */
  dispara() {
    const J = this.J,
      F = REV.falso,
      j = J.jug.b,
      o = this.boca3(),
      x = j.p.x - o.x,
      z = j.p.z - o.z,
      l = hyp(x, z) || 1,
      a0 = Math.atan2(x, z),
      vy = (j.p.y + j.h * 0.55 - o.y) / (l / F.vel);
    S.disparo(clamp(1.1 - l / 30, 0.2, 0.7));
    for (let i = 0; i < F.bolas; i++) {
      const a = a0 + (i - (F.bolas - 1) / 2) * F.abre;
      J.bala('brasa', o, v3(Math.sin(a) * F.vel, vy, Math.cos(a) * F.vel), this, { nieve: 1 });
    }
    this.c.boca = null;
  }
}
/** Las tres articulaciones de cada brazo y de cada pierna, y de qué lado van. */
const BRAZOS = [
    [3, 4, 5, -1],
    [6, 7, 8, 1],
  ],
  PIERNAS = [
    [9, 10, 11, -1],
    [12, 13, 14, 1],
  ];
/** Tres bolas de nieve sobre las 15 articulaciones de siempre: anda a saltos y las piernas van dentro de la de abajo. */
function posaNieve(c, dt) {
  const s = c.esc,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    j = c.j,
    sp = hyp(c.vel.x, c.vel.z),
    mv = Math.min(1, sp / 2),
    L = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
  c.fase += sp * dt * 2.2;
  c.susto = Math.max(0, (c.susto || 0) - dt * 2.4);
  const vivo = c.ciego ? 0 : 1,
    sal = Math.abs(Math.sin(c.fase)) * 0.3 * mv + Math.sin(c.susto * Math.PI) * 0.5 + c.aire * 0.2,
    va = Math.sin(c.fase) * 0.09 * mv,
    /* de 0 a 1 echa el brazo atrás; por debajo de 0 ya ha soltado la bola */
    k = c.lanza || 0,
    atras = Math.max(0, k),
    ya = k < 0 ? -k : 0,
    alza = vivo * (0.25 + 0.12 * Math.sin(c.fase * 2 + 1));
  L(0, 0.42 + sal, 0, j[0]);
  L(va, 1.12 + sal * 1.12, 0.02 * mv + ya * 0.12, j[1]);
  L(va * 1.6, 1.62 + sal * 1.2, 0.05 * mv + ya * 0.18 - atras * 0.08, j[2]);
  for (const [h, r, t, i] of BRAZOS) {
    const a = i > 0 ? atras : 0,
      b = i > 0 ? ya : 0;
    L(i * 0.33, 1.22 + sal, 0, j[h]);
    L(i * lerp(0.6, 0.5, a + b), 1.34 + sal + alza * 0.5 + a * 0.2, lerp(0.02, -0.2, a) + b * 0.25, j[r]);
    L(i * lerp(0.86, 0.4, a + b), 1.5 + sal + alza + a * 0.35 - b * 0.15, lerp(0.05, -0.42, a) + b * 0.62, j[t]);
  }
  for (const [h, r, t, i] of PIERNAS) {
    L(i * 0.15, 0.36 + sal, 0, j[h]);
    L(i * 0.16, 0.22 + sal, 0, j[r]);
    L(i * 0.16, 0.1 + sal, 0.04, j[t]);
  }
}

export { Falso, Petardero, REV, Tamborilero };
