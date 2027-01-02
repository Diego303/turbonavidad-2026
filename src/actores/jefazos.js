/**
 * Los seis jefes con reglas propias de Riesgo de Nieve, sobre la base de `Jefe`. A todos se les puede ganar siempre:
 *   tio     rueda y rebota. Cada poco daño suelta algo: petardos o cosas buenas
 *   gato    invisible hasta que salta, le pegas o se cansa. Deja huellas
 *   befana  vuela: no llegan las patadas. Cae con el gancho, si le devuelves una brasa o si se choca
 *   raton   mientras viva su corte no le duele nada. La corte siempre se acaba
 *   muneco  pierde una bola en cada tercio de vida, y la bola rueda. Si come nieve se cura; un par de golpes lo cortan
 *   tren    cruza por vías que se ven antes. Solo le duele el furgón, y cada pocas pasadas se queda parado
 */
import { ATA, JEFES, Jefe } from './jefes.js';
import { S, aparta, rui, ton } from '../nucleo/audio.js';
import { TALLA } from './bultos.js';
import { TAU, amor, ang, clamp, hyp, lerp, rnd, v3 } from '../nucleo/util.js';
import { mueve } from '../mundo/fisica.js';
import { posaPerro } from './especiales.js';
import { _c } from './rig.js';

/** Tiempos y medidas de lo que solo hacen ellos. */
const JZO = {
  tio: { av: 1.05, fija: 0.3, vel: 16.5, dura: 1.5, largo: 25, pausa: 1.5, grogui: 2.2, rebota: 1, cada: 0.055, r: 2.4, aviso: 0.95 },
  gato: { av: 0.85, vuela: 0.42, alto: 3.4, r: 2.7, quieto: 1.7, ve: 1.1, acecha: 1.6, pausa: 0.2, seguidos: 3 },
  befana: {
    alto: 3.3,
    carbon: { dura: 1.9, cada: 0.17, r: 2.1, av: 0.8, vel: 11, pausa: 1.2 },
    queda: 3.6,
    aguanta: 0.14,
    suelo: 3.4,
    golpe: 6,
  },
  raton: { corte: 5, ira: 7, abierto: 0.3, dura: 13, susto: 1.6 },
  muneco: {
    come: { dura: 3.2, cada: 0.4, cura: 0.022, corta: 5, pausa: 1.2, grogui: 2 },
    nevada: { dura: 1.3, pausa: 1.7 },
    bola: { vel: 12, dura: 7, golpe: 7 },
  },
  tren: { aviso: 1.35, sep: 3.25, vel: 21, pasa: 2, para: 5.5, min: 15, max: 56, ancho: 2.9, descansa: 0.7, cada: 0.85 },
};
Object.assign(ATA, {
  rueda: JZO.tio,
  salto: JZO.gato,
  carbon: JZO.befana.carbon,
  come: JZO.muneco.come,
  nevada: JZO.muneco.nevada,
});

/* ── El Tió ── */
class Tio extends Jefe {
  constructor(...a) {
    super(...a);
    this.saldo = 0;
    this.nS = 0;
    const c = this.c;
    c.tumba = c.giro = 0;
    c.sal = 0;
    c.pon = (dt) => {
      const [m] = c.mallas,
        rueda = this.hace?.k === 'rueda' && !this.ko,
        sp = hyp(c.vel.x, c.vel.z);
      c.tumba = amor(c.tumba, rueda ? 1 : 0, 12, dt);
      if (rueda) c.giro += (sp * dt) / TALLA.tio.r;
      else c.giro = amor(c.giro, Math.round(c.giro / TAU) * TAU, 10, dt);
      c.sal += sp * dt * 1.7;
      const k = 1 - c.tumba;
      m.position.set(c.p.x, c.p.y + 1.05 + (Math.abs(Math.sin(c.sal)) * 0.3 + Math.sin(c.golpeA * Math.PI) * 1.8) * k, c.p.z);
      m.rotation.set(c.giro, c.yaw - (Math.PI / 2) * k, (0.2 + Math.sin(c.sal) * 0.06) * k);
    };
    c.posa(0.016);
  }
  ojo(o) {
    return o.set(this.b.p.x, this.b.p.y + 1.95, this.b.p.z);
  }
  get franja() {
    const H = this.hace;
    if (H?.k !== 'rueda' || H.va) return null;
    return { x: this.b.p.x, z: this.b.p.z, yaw: H.yaw, largo: H.reb ? 14 : JZO.tio.largo, ancho: TALLA.tio.largo + 0.4, k: H.t / H.av };
  }
  empieza_rueda(H) {
    H.reb = 0;
    S.carga(1);
    this.J.ono('¡RRRUM!', this.b.p, 'p');
  }
  rueda(H, dt, aj) {
    const J = this.J,
      b = this.b,
      A = JZO.tio;
    if (H.t < H.av) {
      if (H.t < H.av - A.fija) H.yaw = aj;
      return this.anda(dt, 0, 0, H.yaw);
    }
    if (!H.va) ((H.va = true), (H.dio = false));
    const x = Math.sin(H.yaw),
      z = Math.cos(H.yaw);
    this.arrasa(v3(x, 0, z));
    b.v.x = x * A.vel;
    b.v.z = z * A.vel;
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    this.yaw = H.yaw;
    this.c.vel.copy(b.v);
    J.polvo(b.p, 1, 1.8);
    /* arrolla a todo lo largo del tronco, una vez por pasada */
    const dx = J.jug.b.p.x - b.p.x,
      dz = J.jug.b.p.z - b.p.z;
    if (!H.dio && Math.abs(dx * x + dz * z) < TALLA.tio.r + 0.3 && Math.abs(dx * z - dz * x) < TALLA.tio.largo / 2 + 0.2) {
      const v = J.rie.vida;
      J.pupa(1, b.p, this);
      H.dio = J.rie.vida < v;
    }
    if (b.pared?.v > 7) {
      if (H.reb++ < A.rebota + (this.ira ? 1 : 0)) {
        /* rebota y vuelve a apuntar, con su aviso */
        J.ono('¡TOC!', b.p);
        J.sacude(0.5);
        S.madera();
        H.va = false;
        H.av = 0.55;
        H.t = 0;
        b.v.set(0, 0, 0);
        return;
      }
      this.acaba('rueda');
      return this.choca(A.grogui);
    }
    if (H.t > H.av + A.dura) this.acaba('rueda');
  }
  /** Cada poco que le duele, suelta algo. */
  duele(d) {
    this.saldo += d;
    let n = 0;
    while (this.saldo > this.vidaM * JZO.tio.cada && n++ < 3) {
      this.saldo -= this.vidaM * JZO.tio.cada;
      this.suelta();
    }
    this.saldo = Math.min(this.saldo, this.vidaM * JZO.tio.cada * 3);
  }
  suelta() {
    const J = this.J,
      r = J.rie,
      p = this.b.p;
    if (this.nS++ % 3 === 1) {
      r.gana(2, 0);
      r.migas(this.ojo(v3()), 8);
      r.ef.deja(v3(p.x, p.y + 1.6, p.z), r.vidaM * 0.06);
      J.ono('¡PLOP!', p, 'p');
      return;
    }
    for (let i = this.ira ? 2 : 1; i > 0; i--) {
      const a = rnd(TAU),
        d = rnd(2.2, 5),
        q = v3(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d);
      q.y = J.w.h(q.x, q.z);
      J.tr.pon(v3(p.x, p.y + 1.6, p.z), v3(Math.sin(a) * d, 7, Math.cos(a) * d), [0.18, 0.5, 0.18], '#e2323a', JZO.tio.aviso);
      bomba(this, q, JZO.tio.r, JZO.tio.aviso);
    }
  }
}
/** Algo que cae y revienta donde avisa. */
function bomba(m, p, r, t, luego) {
  const J = m.J;
  J.avisa(
    p,
    t,
    () => {
      if (luego?.()) return;
      J.rie.estalla(p, r);
      J.rie.zona(p, r, m);
    },
    r,
  );
}

/* ── El Gato de Yule ── */
class Gato extends Jefe {
  constructor(...a) {
    super(...a);
    this.ve = 1.2; // lo que le queda de verse
    this.espera += 2;
    this.lado = 1;
    this.brilla = 0;
    this.c.posa = (dt) => posaPerro(this.c, dt);
    this.b.h = 2;
  }
  /** Escondido no se le apunta solo: hay que mirar al suelo. */
  get duerme() {
    return this.c.oculto;
  }
  ojos() {
    this.c.ojo.setRGB(9, 9, 0.8);
  }
  ojo(o) {
    return o.set(this.b.p.x, this.b.p.y + 0.95 * this.c.esc, this.b.p.z);
  }
  piensa(dt) {
    super.piensa(dt);
    if (this.ko) return;
    const c = this.c,
      J = this.J,
      p = this.b.p,
      antes = c.oculto;
    this.ve -= dt;
    c.oculto = this.ve <= 0 && !this.hace && this.grogui <= 0;
    if (antes !== c.oculto) {
      J.polvo(p, 26, 1.8);
      if (c.oculto) S.finta();
    }
    if (!c.oculto) return;
    /* dos brillos de vez en cuando, además de las huellas */
    if ((this.brilla -= dt) < 0) {
      this.brilla = 0.9;
      const a = this.yaw,
        y = p.y + 0.9 * c.esc;
      for (const s of [-1, 1])
        J.lz.pon(
          p.x + Math.sin(a) * 1.3 + Math.cos(a) * s * 0.16,
          y,
          p.z + Math.cos(a) * 1.3 - Math.sin(a) * s * 0.16,
          0,
          0,
          0,
          0.3,
          0.2,
          [8, 8, 0.8],
          1,
        );
    }
  }
  /** Da la vuelta para ponerse a la espalda. */
  ronda(dt, dx, dz, l, aj) {
    const J = this.J,
      v = this.d.vel * (this.ve > 0 ? 0 : 1);
    let x = 0,
      z = 0;
    if (l > 11) {
      const o = J.w.baja(this.b.p.x, this.b.p.z, _c);
      x = o ? o.x : dx / l;
      z = o ? o.z : dz / l;
    } else {
      const k = l < 6 ? -0.7 : l > 8.5 ? 0.6 : 0;
      x = (dz / l) * this.lado + (dx / l) * k;
      z = (-dx / l) * this.lado + (dz / l) * k;
      if (this.b.pared?.v > 2) this.lado *= -1;
    }
    this.anda(dt, x * v, z * v, v ? Math.atan2(x, z) : aj);
  }
  anda(dt, vx, vz, yaw) {
    const p = this.b.p,
      J = this.J;
    super.anda(dt, vx, vz, yaw);
    this.huella = (this.huella || 0) + hyp(this.b.v.x, this.b.v.z) * dt;
    if (this.huella < 0.75) return;
    this.huella = 0;
    this.pie = -(this.pie || 1);
    J.w.ras.pon(p.x + Math.cos(this.yaw) * this.pie * 0.35, p.z - Math.sin(this.yaw) * this.pie * 0.35, 0.8, 0.95, this.yaw, 1);
    if (this.c.oculto) {
      J.polvo(p, 2, 0.8);
      rui(0.05, 0.05, 1400, 'bandpass', 500);
    }
  }
  empieza_salto(H) {
    const J = this.J,
      A = JZO.gato,
      b = this.b.p,
      j = J.jug.b;
    let x = j.p.x + j.v.x * 0.3,
      z = j.p.z + j.v.z * 0.3;
    if (!J.w.libre(x, z, 0.6)) ((x = j.p.x), (z = j.p.z));
    H.a = b.clone();
    H.p = v3(x, J.w.h(x, z), z);
    H.av = A.av * (this.ira ? 0.8 : 1);
    H.s ||= 1;
    this.yaw = Math.atan2(x - b.x, z - b.z);
    J.ono('¡MIAU!', b, 'p');
    ton(620, 0.35, 0.12, 'sawtooth', 980);
    aparta(0.3);
    J.avisa(
      H.p,
      H.av,
      () => {
        if (this.ko) return;
        J.ono('¡ZARPA!', H.p);
        J.polvo(H.p, 30, 2);
        J.sacude(0.5);
        S.boom(0.4);
        J.w.ras.pon(H.p.x, H.p.z, 2.4, 2.4, 0, 1);
        J.rie.zona(H.p, A.r, this);
      },
      A.r,
    );
  }
  salto(H, dt) {
    const A = JZO.gato,
      b = this.b,
      k = clamp((H.t - (H.av - A.vuela)) / A.vuela, 0, 1),
      c = this.c;
    c.agacha = 0;
    if (k <= 0) return this.anda(dt, 0, 0, this.yaw);
    /* en el aire no choca con nada: cae donde ha avisado */
    const y = b.p.y;
    b.p.lerpVectors(H.a, H.p, k);
    b.p.y += Math.sin(k * Math.PI) * A.alto;
    b.v.set((H.p.x - H.a.x) / A.vuela, (b.p.y - y) / dt, (H.p.z - H.a.z) / A.vuela);
    c.vel.copy(b.v);
    c.golpeA = 0.5;
    if (k < 1) return;
    b.v.set(0, 0, 0);
    this.acaba('salto');
    if (this.ira && H.s < A.seguidos) {
      const s = H.s + 1;
      this.ataca('salto', this.yaw);
      this.hace.s = s;
      return;
    }
    this.ve = A.quieto;
    this.espera = A.quieto + A.acecha + rnd(0.8);
  }
  duele() {
    if (this.c.oculto) {
      this.J.ono('¡MRRR!', this.b.p, 'p');
      this.J.chispa(this.ojo(v3()), 10, [8, 8, 1]);
    }
    this.ve = Math.max(this.ve, JZO.gato.ve);
  }
}

/* ── La Befana ── */
const _v = v3();
class Befana extends Jefe {
  constructor(...a) {
    super(...a);
    this.vuela = true;
    this.alt = 0;
    this.saldo = 0;
    this.brasas = []; // carbones encendidos en el suelo
    const c = this.c,
      s = c.esc,
      L = (x, y, z, o) => {
        const cy = Math.cos(c.yaw),
          sy = Math.sin(c.yaw);
        return o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (z * cy - x * sy) * s);
      },
      ma = [v3(), v3()],
      posa = c.posa.bind(c),
      monta = [
        [-0.13 * s, 0.5 * s, 0.42 * s],
        [0.13 * s, 0.42 * s, 0.36 * s],
      ];
    c.gente = true; // cuando baja de la escoba anda como todos
    c.posa = (dt, w) => {
      const v = this.vuela && !this.ko;
      c.sentado = v ? monta : null;
      L(-0.02, 0.86, 0.5, ma[0]);
      L(0.02, 0.84, 0.36, ma[1]);
      c.ma = v ? ma : null;
      posa(dt, w);
    };
  }
  /** En el aire no pesa: el gancho la trae. En el suelo, vas tú. */
  get pesa() {
    return !this.vuela;
  }
  ojos() {
    this.c.ojo.setRGB(4, 10, 2);
  }
  piensa(dt) {
    if (this.ko) return;
    /* el que ha devuelto Cardo la persigue: vuela demasiado para acertarle de frente */
    this.brasas = this.brasas.filter((b) => !b.f);
    for (const b of this.brasas) if (b.d !== this) b.v.copy(this.ojo(_v).sub(b.p).normalize().multiplyScalar(34));
    if (this.tirado > 0) {
      this.tirado -= dt;
      if (this.vuela) this.baja('Con el gancho');
      this.anda(dt, this.b.v.x, this.b.v.z, this.yaw);
      return;
    }
    if (!this.vuela && this.grogui <= 0) {
      this.vuela = true;
      this.saldo = 0;
      this.espera = Math.max(this.espera, 1);
      this.J.polvo(this.b.p, 24, 1.8);
      S.finta();
    }
    super.piensa(dt);
  }
  /** Al suelo: ahora sí se la patea. */
  baja(s) {
    if (!this.vuela) return;
    const J = this.J;
    this.vuela = false;
    this.hace = null;
    this.c.golpeA = 0;
    this.grogui = JZO.befana.suelo;
    this.espera = 1;
    J.texto(s, this.ojo(v3()));
    J.ono('¡PATAPLÁS!', this.b.p);
    S.madera();
  }
  /** A qué altura va: por encima de las casas, más. */
  altura() {
    const { x, z } = this.b.p;
    if (!this.vuela) return 0;
    if (this.hace?.k === 'carga' && this.hace.t > this.hace.av - 0.35) return 0.35;
    return this.J.w.libre(x, z, 0.7) ? JZO.befana.alto : JZO.befana.alto + 3.6;
  }
  anda(dt, vx, vz, yaw) {
    const b = this.b,
      w = this.J.w;
    if (!this.vuela && this.alt < 0.1) return super.anda(dt, vx, vz, yaw);
    b.v.x = amor(b.v.x, vx, 5, dt);
    b.v.z = amor(b.v.z, vz, 5, dt);
    const L = w.lim ?? 50;
    b.p.x = clamp(b.p.x + b.v.x * dt, -L, L);
    b.p.z = clamp(b.p.z + b.v.z * dt, -L, L);
    this.alt = this.vuela ? amor(this.alt, this.altura(), 4, dt) : Math.max(0, this.alt - 11 * dt);
    b.v.y = 0;
    b.p.y = w.h(b.p.x, b.p.z) + this.alt;
    this.yaw += ang(this.yaw, yaw) * Math.min(1, dt * 6);
    this.c.vel.copy(b.v);
    if (Math.random() < 0.3)
      this.J.lz.pon(
        b.p.x - Math.sin(this.yaw) * 2.2,
        b.p.y + 1,
        b.p.z - Math.cos(this.yaw) * 2.2,
        rnd(-1, 1),
        rnd(-1, 0.5),
        rnd(-1, 1),
        0.5,
        0.12,
        [6, 4, 1],
        0.9,
      );
  }
  /** Da vueltas alrededor de Cardo. */
  ronda(dt, dx, dz, l) {
    const v = this.d.vel,
      k = clamp((l - 8) * 0.35, -1, 1),
      x = dz / l + (dx / l) * k,
      z = -dx / l + (dz / l) * k;
    this.anda(dt, x * v, z * v, Math.atan2(x, z));
  }
  /** Pasa por encima de Cardo dejando caer carbón. Una de cada tres se queda en el suelo, encendida: de una patada vuelve. */
  carbon(H, dt, aj, l) {
    const J = this.J,
      A = JZO.befana.carbon,
      p = this.b.p;
    if (!H.ya && l < 2.5) H.ya = true;
    if (!H.ya) H.yaw = aj;
    this.anda(dt, Math.sin(H.yaw) * A.vel, Math.cos(H.yaw) * A.vel, H.yaw);
    while (H.t > (H.n + 1) * A.cada) {
      const n = H.n++,
        x = p.x + rnd(-1.4, 1.4),
        z = p.z + rnd(-1.4, 1.4),
        q = v3(x, J.w.h(x, z), z);
      S.silba(0.35);
      J.tr.pon(v3(p.x, p.y + 0.4, p.z), v3((x - p.x) / A.av, 1, (z - p.z) / A.av), [0.4, 0.36, 0.4], '#14101f', A.av);
      bomba(this, q, A.r, A.av, () => {
        if (n % 3 !== 1 || this.ko || !J.w.libre(x, z, 0.3)) return false;
        this.brasas.push(J.bala('brasa', q.setY(q.y + 0.55), v3(), this, { gordo: 1, t: 4 - JZO.befana.queda }));
        J.polvo(q, 8, 1);
        return true;
      });
    }
    if (H.t >= A.dura) this.acaba('carbon');
  }
  carga(H, dt, aj, l) {
    const J = this.J,
      A = this.A.carga,
      b = this.b;
    if (H.t < H.av) return super.carga(H, dt, aj, l);
    if (!H.va) H.va = true;
    this.anda(dt, Math.sin(H.yaw) * A.vel * 1.15, Math.cos(H.yaw) * A.vel * 1.15, H.yaw);
    if (l < 1.5 && this.alt < 1.6) J.pupa(1, b.p, this);
    if (!J.w.libre(b.p.x, b.p.z, 0.45) && this.alt < 1.6) {
      this.baja('Contra la pared');
      const [x, z] = J.w.hueco(Math.random, b.p.x - Math.sin(H.yaw), b.p.z - Math.cos(H.yaw), 1.5, 0.6);
      b.p.set(x, J.w.h(x, z), z);
      this.alt = 0;
      return this.choca(JZO.befana.suelo);
    }
    if (H.t >= H.av + A.dura) this.acaba('carga');
  }
  duele(d) {
    if (!this.vuela) return;
    this.saldo += d;
    if (this.saldo > this.vidaM * JZO.befana.aguanta) this.baja('Al suelo');
  }
  cae(dir, f, ar, como, pt) {
    const suya = como === 'brasa' || (como === 'cabeza' && this.por?.k === 'brasa');
    super.cae(dir, f, ar, como, pt);
    if (!suya || this.ko) return;
    this.J.rie.sec(this, this.J.rie.dano * JZO.befana.golpe, 'vuelta');
    if (!this.ko) this.baja('Con su carbón');
  }
}

/* ── El Rey Ratón ── */
class Raton extends Jefe {
  constructor(...a) {
    super(...a);
    this.corte = [];
    this.fuera = 0; // lo que lleva sin corte
    this.saldo = 0;
    this.avisa = 0;
    this.solo = true;
  }
  get vivos() {
    return this.corte.reduce((n, m) => n + !m.ko, 0);
  }
  estado() {
    const n = this.vivos;
    return n ? (n > 1 ? `Le quedan ${n} ratones` : 'Le queda un ratón') : 'Ahora, a por él';
  }
  /** Mientras quede uno de los suyos no le duele nada. */
  cubre() {
    if (!this.vivos) return false;
    if (this.J.t > this.avisa) {
      this.avisa = this.J.t + 1.2;
      this.J.texto('Primero, los ratones', this.ojo(v3()));
      S.rebota();
    }
    return true;
  }
  llama() {
    const J = this.J,
      p = this.b.p,
      n = this.ira ? JZO.raton.ira : JZO.raton.corte;
    this.fuera = this.saldo = 0;
    this.solo = false;
    this.corte = [];
    J.ono('¡A MÍ!', p, 'g');
    S.cascabel(1.3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        m = J.rie.nace('paje', ...J.w.hueco(J.rie.r, p.x + Math.sin(a) * 2.6, p.z + Math.cos(a) * 2.6, 1.5, 0.5));
      if (!m) continue;
      m.sinPaga = true;
      this.corte.push(m);
    }
  }
  piensa(dt) {
    if (this.ko) return;
    const R = JZO.raton,
      n = this.vivos;
    if (n) {
      /* un hilo de luz con cada uno: así se ve quién lo protege */
      if ((this.hilo = (this.hilo || 0) - dt) < 0) {
        this.hilo = 0.35;
        const o = this.ojo(v3());
        for (const m of this.corte) {
          if (m.ko) continue;
          for (let i = 1; i < 6; i++) {
            const k = i / 6;
            this.J.lz.pon(
              lerp(m.b.p.x, o.x, k),
              lerp(m.b.p.y + 1, o.y - 0.8, k),
              lerp(m.b.p.z, o.z, k),
              0,
              0.3,
              0,
              0.34,
              0.1,
              [7, 5, 0.8],
              0.9,
            );
          }
        }
      }
    } else if (!this.solo) {
      this.solo = true;
      this.hace = null;
      this.c.golpeA = 0;
      this.grogui = R.susto;
      this.J.ono('¡MI CORTE!', this.b.p, 'g');
      this.J.sacude(0.4);
    } else {
      this.fuera += dt;
      if (!this.hace && this.grogui <= 0 && (!this.corte.length || this.saldo > this.vidaM * R.abierto || this.fuera > R.dura))
        this.llama();
    }
    super.piensa(dt);
  }
  duele(d) {
    this.saldo += d;
  }
}

/* ── El Muñeco ── */
class Muneco extends Jefe {
  constructor(...a) {
    super(...a);
    this.bolas = 3;
    this.bola = null; // la que rueda por su cuenta
    this.corte = 0;
    const c = this.c,
      [m0, m1, m2] = c.mallas,
      R = TALLA.bolas;
    c.giro = c.sal = 0;
    c.altos = [0, 0, 0];
    c.pon = (dt) => {
      const sp = hyp(c.vel.x, c.vel.z),
        sx = Math.sin(c.yaw),
        cx = Math.cos(c.yaw),
        come = this.hace?.k === 'come' ? 1 : 0,
        gol = Math.sin(c.golpeA * Math.PI) * 1.6;
      c.sal += sp * dt * 1.3;
      c.agC = amor(c.agC || 0, come + (this.grogui > 0 ? 0.6 : 0), 9, dt);
      let y = gol;
      [m0, m1, m2].forEach((m, i) => {
        /* las que faltan: la que rueda se coloca abajo; las demás ya no están */
        if (i < 3 - this.bolas) {
          if (this.bola?.i === i) return;
          m.visible = false;
          return;
        }
        const de = y ? R[i] * 0.78 : R[i];
        y += de;
        c.altos[i] = amor(c.altos[i] || y, y, 14, dt);
        const va = Math.sin(c.sal + i * 0.9) * 0.1 * Math.min(1, sp) + Math.sin(this.J.t * (this.grogui > 0 ? 9 : 2) + i) * 0.02 * i,
          del = c.agC * i * 0.42;
        m.position.set(c.p.x + sx * del + cx * va, c.p.y + c.altos[i] - del * 0.35, c.p.z + cx * del - sx * va);
        m.rotation.set(i === 3 - this.bolas && i < 2 ? (c.giro += (sp * dt) / R[i]) * (i ? 0 : 1) : del * 0.5, c.yaw, va * 0.4);
        y += R[i] * 0.72;
      });
      const b = this.bola;
      if (b) {
        const m = c.mallas[b.i];
        m.visible = true;
        m.position.lerpVectors(b.a, b.b.p, this.J.al ?? 1).y += R[b.i];
        b.g += (hyp(b.b.v.x, b.b.v.z) * dt) / R[b.i];
        m.rotation.set(b.g, Math.atan2(b.b.v.x, b.b.v.z), 0);
      }
    };
    c.posa(0.016);
  }
  get alto() {
    return TALLA.bolas.slice(3 - this.bolas).reduce((s, r) => s + r * 1.55, 0);
  }
  ojo(o) {
    return o.set(this.b.p.x, this.b.p.y + 0.42 * this.c.esc + this.alto * 0.55, this.b.p.z);
  }
  estado() {
    return this.hace?.k === 'come'
      ? 'Se está curando. Pégale'
      : ['', 'Solo queda la cabeza', 'Quedan dos bolas', 'Tres bolas, tres peleas'][this.bolas];
  }
  elige(lejos) {
    /* solo come si le hace falta, y nunca dos veces seguidas */
    if (this.bolas < 2 || this.vida > this.vidaM * 0.94 || this.comio) this.bolsa = this.bolsa.filter((k) => k !== 'come');
    let k = super.elige(lejos);
    if (k === 'come' && (this.bolas < 2 || this.vida > this.vidaM * 0.94 || this.comio)) k = 'nevada';
    this.comio = k === 'come';
    return k;
  }
  piensa(dt) {
    super.piensa(dt);
    if (this.ko) return;
    if (this.bola) this.rueda(dt);
  }
  ronda(dt, dx, dz, l, aj) {
    const v = this.d.vel * [1, 1.9, 1.35, 1][this.bolas];
    let x = 0,
      z = 0;
    if (l > 3) {
      const o = this.hacia(dx, dz, l, l <= 7);
      x = o.x * v;
      z = o.z * v;
    }
    this.anda(dt, x, z, aj);
  }
  /** Con cada tercio de vida pierde la bola de abajo, que sale rodando. */
  duele(d) {
    this.corte += d;
    const n = Math.max(1, Math.ceil((this.vida / this.vidaM) * 3));
    if (n >= this.bolas || this.vida <= 0) return;
    const J = this.J,
      i = 3 - this.bolas,
      p = this.b.p,
      a = Math.atan2(J.jug.b.p.x - p.x, J.jug.b.p.z - p.z);
    this.bolas--;
    this.c.esc = [1, 1.15, 1.75, 2.3][this.bolas];
    this.radio = 0.42 * this.c.esc;
    this.b.h = this.alto;
    this.hace = null;
    this.c.golpeA = 0;
    this.grogui = 1.3;
    const v = JZO.muneco.bola.vel;
    this.quita();
    const o = {
      i,
      b: { p: p.clone(), v: v3(Math.sin(a) * v, 0, Math.cos(a) * v), r: 0.5, h: 1.6, suelo: true },
      a: p.clone(),
      t: 0,
      g: 0,
      mia: false,
      /* para la patada, el bastón y el gancho es una cosa más del mapa */
      vivo: { p: v3(p.x, p.y + 1, p.z), r: TALLA.bolas[i], viva: true, act() {}, golpe: (q) => (q ? this.devuelve(q) : this.quita()) },
    };
    this.bola = o;
    J.vivos.push(o.vivo);
    J.ono('¡CRAC!', p, 'g');
    J.sacude(0.7);
    J.polvo(p, 50, 3);
    S.boom(0.7);
  }
  quita() {
    const o = this.bola;
    if (!o) return;
    this.bola = null;
    o.vivo.viva = false;
    this.J.vivos = this.J.vivos.filter((v) => v !== o.vivo);
    this.c.mallas[o.i].visible = false;
    this.J.polvo(o.b.p, 40, 2.6);
    S.boom(0.3);
  }
  /** Patada a la bola: ahora es de Cardo y va a por su dueño. */
  devuelve(d) {
    const o = this.bola,
      v = JZO.muneco.bola.vel * 1.7,
      x = this.b.p.x - o.b.p.x,
      z = this.b.p.z - o.b.p.z,
      l = hyp(x, z) || 1,
      k = (x * d.x + z * d.z) / l > 0.2; // si apunta más o menos a él, no falla
    o.b.v.set((k ? x / l : d.x) * v, 0, (k ? z / l : d.z) * v);
    o.mia = true;
    o.t = 0;
    this.J.texto('¡Devuelta!', o.b.p);
    S.rebota();
  }
  rueda(dt) {
    const o = this.bola,
      J = this.J,
      b = o.b,
      B = JZO.muneco.bola,
      j = J.jug.b.p,
      R = TALLA.bolas[o.i];
    o.t += dt;
    o.a.copy(b.p);
    const vx = b.v.x,
      vz = b.v.z;
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    o.vivo.p.set(b.p.x, b.p.y + 1, b.p.z);
    J.w.ras.pon(b.p.x, b.p.z, R * 1.2, R * 1.2, 0, 0.6);
    if (b.pared?.v > 3) {
      /* rebota hacia Cardo */
      const a = Math.atan2(j.x - b.p.x, j.z - b.p.z),
        v = hyp(vx, vz) * 0.86;
      b.v.x = Math.sin(a) * v;
      b.v.z = Math.cos(a) * v;
      J.sacude(0.25);
      S.boom(0.2);
    }
    if (!o.mia && hyp(j.x - b.p.x, j.z - b.p.z) < R + 0.25 && Math.abs(j.y - b.p.y) < 2) {
      const v = J.rie.vida;
      J.pupa(1, b.p, this);
      if (J.rie.vida < v) return this.quita();
    }
    if (o.mia && hyp(this.b.p.x - b.p.x, this.b.p.z - b.p.z) < R + 0.9) {
      this.quita();
      J.ono('¡PLOF!', this.b.p, 'g');
      J.sacude(0.6);
      this.grogui = Math.max(this.grogui, 1.8);
      this.hace = null;
      return J.rie.sec(this, J.rie.dano * B.golpe, 'vuelta');
    }
    if (o.t > B.dura || hyp(b.v.x, b.v.z) < 2) this.quita();
  }
  empieza_come() {
    this.corte = 0;
    this.J.ono('¡ÑAM!', this.b.p, 'g');
  }
  come(H, dt) {
    const J = this.J,
      A = JZO.muneco.come,
      p = this.b.p;
    this.anda(dt, 0, 0, this.yaw);
    if (Math.random() < 0.6) {
      const a = rnd(TAU);
      J.lz.pon(
        p.x + Math.sin(a) * 3.4,
        p.y + 0.3,
        p.z + Math.cos(a) * 3.4,
        -Math.sin(a) * 5,
        2,
        -Math.cos(a) * 5,
        0.6,
        0.16,
        [2, 4, 7],
        0.9,
      );
    }
    if (this.corte > J.rie.dano * A.corta) {
      J.texto('Cortado', this.ojo(v3()));
      J.ono('¡PUAJ!', p);
      this.acaba('come');
      this.grogui = A.grogui;
      return;
    }
    while (H.t > (H.n + 1) * A.cada) {
      H.n++;
      /* no recupera la bola que ya ha perdido */
      this.vida = Math.min((this.vidaM * this.bolas) / 3, this.vida + this.vidaM * A.cura);
      ton(300 + H.n * 40, 0.1, 0.07, 'triangle');
      J.polvo(p, 6, 1.4);
    }
    if (H.t > A.dura) this.acaba('come');
  }
  /** Tandas de bolas de nieve en abanico: frenan. */
  nevada(H, dt, aj) {
    const J = this.J,
      n = this.ira ? 4 : 3;
    this.anda(dt, 0, 0, aj);
    while (H.n < n && H.t > 0.35 + H.n * 0.28) {
      const p = this.b.p,
        o = v3(p.x + Math.sin(this.yaw) * 1.1, J.jug.b.p.y + 1, p.z + Math.cos(this.yaw) * 1.1),
        a0 = Math.atan2(J.jug.b.p.x - o.x, J.jug.b.p.z - o.z) + (H.n++ % 2 ? 0.11 : 0);
      S.disparo(0.6);
      for (let i = -2; i < 3; i++) {
        const a = a0 + i * 0.22;
        J.bala('brasa', o, v3(Math.sin(a) * 14, 0, Math.cos(a) * 14), this, { nieve: 1 });
      }
    }
    if (H.t > JZO.muneco.nevada.dura) this.acaba('nevada');
  }
  cae(...a) {
    super.cae(...a);
    if (this.ko) this.quita();
  }
}

/* ── El Tren ── */
const LEJOS = -40;
class Tren extends Jefe {
  constructor(...a) {
    super(...a);
    const J = this.J;
    this.duerme = true;
    this.via = null;
    this.est2 = 'fuera'; // fuera → avisa → pasa → (para → pasa) → fuera
    this.tE = 1.2;
    this.nP = 0;
    this.s = 0;
    this.v = 0;
    const p = this.b.p.clone();
    this.casa = p;
    this.b.p.y = LEJOS;
    /* los tres de delante: ni duelen ni dejan pasar el golpe */
    this.coches = Array.from({ length: 4 }, () => ({ p: v3(0, LEJOS, 0), a: v3(0, LEJOS, 0), ve: false }));
    this.chapas = this.coches.slice(0, 3).map((q) => ({
      p: q.p,
      r: 1.3,
      viva: false,
      act() {},
      /* no cuenta como acierto. Si la misma patada ha pillado también al furgón, ni se nota */
      golpe: () => {
        if (J.pata > 0 && J.pataH?.has(this)) return false;
        S.rebota();
        if (J.t > (this.dijo || 0)) {
          this.dijo = J.t + 1;
          J.texto('Solo el último vagón', q.p);
        }
        J.chispa(v3(q.p.x, q.p.y + 0.3, q.p.z), 6);
        return false;
      },
    }));
    J.vivos.push(...this.chapas);
    const c = this.c;
    c.pon = () => {
      for (const [i, m] of c.mallas.entries()) {
        const q = this.coches[i];
        m.visible = q.ve;
        if (!q.ve) continue;
        m.position.lerpVectors(q.a, q.p, J.al ?? 1).y -= 1.3;
        if (this.v > 1) m.position.y += Math.sin(J.t * 38 + i * 2) * 0.03;
        m.rotation.set(0, this.via.yaw, 0);
        /* al recibir solo se encoge el furgón */
        if (i < 3) m.scale.setScalar(1);
      }
    };
    c.posa(0.016);
  }
  ojo(o) {
    return o.set(this.b.p.x, this.b.p.y + 0.42 * this.c.esc + 1.2, this.b.p.z);
  }
  estado() {
    return this.est2 === 'para' ? 'Se ha parado. Pégale al último vagón' : 'Pégale al último vagón';
  }
  /** Bajo tierra no le llega nada, tampoco el fuego. */
  cubre() {
    return this.duerme;
  }
  /** Las vías se quedan pintadas mientras pasa: son la zona de peligro. */
  get franja() {
    const V = this.via;
    if (!V || this.est2 === 'fuera' || this.est2 === 'para') return null;
    return { x: V.x, z: V.z, yaw: V.yaw, largo: V.l, ancho: JZO.tren.ancho, k: this.est2 === 'avisa' ? this.tA / JZO.tren.aviso : 1 };
  }
  /** La recta libre más larga que pase por donde está Cardo, o cerca. */
  traza() {
    const { J } = this,
      w = J.w,
      T = JZO.tren,
      j = J.jug.b,
      R = 0.9;
    let me = null;
    for (let k = 0; k < 4; k++) {
      /* si donde está no cabe, se prueba alrededor */
      const x0 = j.p.x + j.v.x * 0.35 + (k ? rnd(-5, 5) : 0),
        z0 = j.p.z + j.v.z * 0.35 + (k ? rnd(-5, 5) : 0);
      if (!w.libre(x0, z0, R)) continue;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI + rnd(0.1),
          x = Math.sin(a),
          z = Math.cos(a),
          anda = (s) => {
            let d = 0;
            while (
              d < T.max / 2 &&
              w.libre(x0 + x * s * (d + 1), z0 + z * s * (d + 1), R) &&
              Math.max(Math.abs(x0 + x * s * (d + 1)), Math.abs(z0 + z * s * (d + 1))) < (w.lim ?? 50)
            )
              d++;
            return d;
          },
          p = anda(1),
          q = anda(-1),
          n = p + q + rnd(3);
        if (!me || n > me.n) me = { n, l: p + q, x: x0 - x * q, z: z0 - z * q, yaw: a, s: q };
      }
      if (me?.l >= T.min) break;
    }
    if (!me) return null;
    /* que entre por el lado que quede más lejos de Cardo */
    if (me.s < me.l / 2) {
      me.x += Math.sin(me.yaw) * me.l;
      me.z += Math.cos(me.yaw) * me.l;
      me.yaw += Math.PI;
      me.s = me.l - me.s;
    }
    return me;
  }
  piensa(dt) {
    if (this.ko) return;
    const J = this.J,
      T = JZO.tren,
      k = this.ira ? 0.75 : 1;
    this.los = true;
    this.atur = this.grogui = 0;
    if (this.est2 === 'fuera') {
      if ((this.tE -= dt) > 0) return this.coloca();
      const V = this.traza();
      if (!V) {
        this.tE = 0.4;
        return;
      }
      this.via = V;
      this.est2 = 'avisa';
      this.tA = 0;
      J.ono('¡CHUUU!', v3(V.x, J.w.h(V.x, V.z), V.z), 'g');
      for (const f of [311, 370, 466]) ton(f, 0.75, 0.09, 'sawtooth', f * 0.98);
      aparta(0.7);
      return;
    }
    if (this.est2 === 'avisa') {
      if ((this.tA += dt) < T.aviso * k) return;
      this.est2 = 'pasa';
      this.s = 0;
      this.v = T.vel;
      this.nP++;
      /* al acabar la tanda se para con el furgón cerca de Cardo */
      this.freno = this.nP % (T.pasa + (this.ira ? 1 : 0)) === 0 ? Math.min(this.via.l - 1.2, this.via.s + T.sep * 2.4) : null;
      return;
    }
    if (this.est2 === 'para') {
      this.v = amor(this.v, 0, 6, dt);
      this.s += this.v * dt;
      this.tE -= dt;
      /* parado también tira: que no salga gratis */
      if ((this.tB -= dt) < 0) {
        this.tB = T.cada * k;
        const j = J.jug.b.p,
          x = j.x + rnd(-1.5, 1.5),
          z = j.z + rnd(-1.5, 1.5);
        S.silba(0.3);
        bomba(this, v3(x, J.w.h(x, z), z), 1.9, 0.95);
      }
      if (this.tE < 0) {
        this.est2 = 'pasa';
        this.freno = null;
        J.ono('¡CHUUU!', this.coches[0].p);
        ton(370, 0.5, 0.1, 'sawtooth', 360);
      }
      this.coloca();
      return this.empuja();
    }
    this.v = amor(this.v, T.vel * (this.ira ? 1.15 : 1), 3, dt);
    this.s += this.v * dt;
    if (this.freno !== null && this.s > this.freno - 1.5) {
      this.est2 = 'para';
      this.tE = T.para;
      this.tB = 1;
      J.ono('¡PSSSH!', this.coches[0].p, 'g');
      rui(0.9, 0.2, 2400, 'highpass', 900);
    }
    this.coloca();
    /* arrolla */
    if (this.v > 5) {
      const V = this.via,
        dx = J.jug.b.p.x - V.x,
        dz = J.jug.b.p.z - V.z,
        a = dx * Math.sin(V.yaw) + dz * Math.cos(V.yaw),
        l = Math.abs(dx * Math.cos(V.yaw) - dz * Math.sin(V.yaw));
      if (l < TALLA.tren.ancho + 0.3 && a > 0 && a < V.l && a < this.s + 1.9 && a > this.s - T.sep * 3 - 1.5)
        J.pupa(1, this.coches[0].p, this);
    }
    this.empuja();
    if (this.s - T.sep * 3 > this.via.l) {
      this.est2 = 'fuera';
      this.tE = T.descansa * k + (this.freno === null ? 0.3 : 0);
      this.via = null;
      this.coloca();
    }
  }
  /** Pone cada coche en su sitio de la vía. El que no ha salido o ya ha entrado no está. */
  coloca() {
    const J = this.J,
      V = this.via,
      T = JZO.tren;
    this.coches.forEach((q, i) => {
      const s = this.s - i * T.sep,
        ve = !!V && this.est2 !== 'avisa' && s > 0 && s < V.l;
      q.a.copy(q.p);
      if (ve) {
        const x = V.x + Math.sin(V.yaw) * s,
          z = V.z + Math.cos(V.yaw) * s;
        q.p.set(x, J.w.h(x, z) + 1.3, z);
      } else q.p.y = LEJOS;
      if (ve !== q.ve) {
        /* entra y sale de la nieve */
        const o = ve ? q.p : q.a;
        q.ve = ve;
        if (ve) q.a.copy(q.p);
        J.polvo(v3(o.x, o.y - 1.2, o.z), 26, 2.6);
        S.boom(0.15);
      }
      if (i < 3) this.chapas[i].viva = ve;
    });
    const u = this.coches[3],
      b = this.b;
    this.duerme = !u.ve;
    b.p.set(u.p.x, u.ve ? u.p.y - 1.3 : LEJOS, u.p.z);
    b.v.set(0, 0, 0);
    if (V) this.yaw = V.yaw;
    if (this.v > 6 && this.coches.some((q) => q.ve)) {
      J.tiembla(0.06);
      if (Math.random() < 0.3) {
        const q = this.coches[0];
        if (q.ve)
          J.hu.pon(
            q.p.x,
            q.p.y + 1.8,
            q.p.z,
            rnd(-1, 1),
            rnd(2, 4),
            rnd(-1, 1),
            rnd(0.7, 1.3),
            rnd(0.4, 0.9),
            [0.5, 0.5, 0.56],
            0.6,
            0.6,
            1.4,
            0.1,
          );
      }
    }
  }
  /** Los vagones son macizos: a Cardo lo dejan a un lado, el que tenga más cerca y esté libre. Antes se metía dentro al patearlos. */
  empuja() {
    const J = this.J,
      V = this.via,
      p = J.jug.b.p,
      r = J.jug.b.r;
    if (!V || J.jug.dash > 0) return;
    const s = Math.sin(V.yaw),
      c = Math.cos(V.yaw),
      X = TALLA.tren.ancho + r,
      Z = TALLA.tren.largo / 2 + r;
    for (const q of this.coches) {
      if (!q.ve || p.y > q.p.y + 1) continue;
      const dx = p.x - q.p.x,
        dz = p.z - q.p.z,
        a = dx * s + dz * c,
        l = dx * c - dz * s;
      if (Math.abs(l) >= X || Math.abs(a) >= Z) continue;
      const lado = (k) => [p.x + c * (k * X - l), p.z - s * (k * X - l)],
        k = l < 0 ? -1 : 1,
        o = [lado(k), lado(-k)].find(([x, z]) => J.w.libre(x, z, r));
      if (o) ((p.x = o[0]), (p.z = o[1]));
      return;
    }
  }
  cae(...a) {
    super.cae(...a);
    if (!this.ko) return;
    for (const q of this.chapas) q.viva = false;
    this.J.vivos = this.J.vivos.filter((v) => !this.chapas.includes(v));
  }
}

const CLASE = { tio: Tio, gato: Gato, befana: Befana, raton: Raton, muneco: Muneco, tren: Tren };
/** Crea un jefe con la clase que le toca. `i`: cuál es, si vienen varios. */
const creaJefe = (J, x, z, k, i = 0) => new (CLASE[k] || Jefe)(J, x, z, k, i);

export { JZO, creaJefe };
