/** Cardo: movimiento, finta y patada. El tiempo lento no le frena tanto como al resto (ver `K_LENTO`). */
import { amor, clamp, hyp, v3 } from '../nucleo/util.js';
import { Cuerpo } from './cuerpo.js';
import { S } from '../nucleo/audio.js';
import { FX } from '../nucleo/render.js';
import { E } from '../nucleo/entrada.js';
import { GANCHO } from '../juego/gancho.js';
import { mueve } from '../mundo/fisica.js';

const JUG = {
  vel: 7.9,
  ac: 24,
  fr: 22,
  g: 24,
  finta: 22,
  fintaT: 0.17,
  fintaR: 0.75,
  fintaX: 1.3,
  lentoT: 3,
  lentoR: 7.5,
  lentoMundo: 0.2,
  lentoJug: 2.9,
  radio: 0.34,
};
class Jugador {
  constructor(J, x, z, yaw) {
    this.J = J;
    this.b = { p: v3(x, J.w.piso(x, z) + 0.02, z), v: v3(), r: JUG.radio, h: 1.5, suelo: true };
    this.pp = this.b.p.clone();
    this.yaw = this.py = yaw;
    this.c = new Cuerpo({ jug: 1, esc: 0.94, arma: 'baston' });
    this.c.p.copy(this.b.p);
    this.agachado = false;
    this.dash = 0;
    this.fd = 0;
    /* fintas de más: cuántas quedan, cuántas caben y lo que falta para la siguiente */
    this.fx = this.fxM = this.fxT = 0;
    this.casi = 0; // un poco más que la finta: margen para esquivar a Krampus por los pelos
    this.patT = 0;
    this.atT = 0; // lo que queda del gesto de lanzar, y cuánto dura entero
    this.atD = 0.3;
    this.tira = false; // detrás de este va otro
    this.pasoN = 0;
    this.som = [];
    this.mira = v3(x, 1, z - 5);
    /* tiempo lento: `lt` segundos disponibles */
    this.lt = this.ltM = JUG.lentoT + (J.m.reloj || 0) - (J.m.prisa ? 1 : 0);
    this.lento = false;
    this.lleno = true;
  }
  /** Activa o corta el tiempo lento. Se puede cortar antes para guardar lo que quede. */
  alterna() {
    const J = this.J;
    if (J.sinReloj) {
      S.tic();
      J.texto('Sin reloj', this.c.j[2]);
    } else if (this.lento) {
      this.lento = false;
      S.lentoNo();
    } else if (this.lt > 0.45) {
      this.lento = true;
      this.lleno = false;
      this.tic = 0;
      J.usado('lento');
      S.lentoSi();
      FX.onda = 0;
    } else {
      S.tic();
      J.texto('Aún no', this.c.j[2]);
    }
  }
  /** Paso fijo con el tiempo del mundo; wx,wz es la dirección deseada. */
  paso(dt0, wx, wz) {
    const J = this.J,
      b = this.b,
      w = J.w,
      dt = this.lento ? dt0 * JUG.lentoJug : dt0,
      m = hyp(wx, wz);
    this.pp.copy(b.p);
    this.esperas(dt);
    this.agachado = !!E.k.agacha && this.dash <= 0;
    b.h = this.agachado ? 1 : 1.5;
    if (this.arco) return this.sube(dt);
    if (this.tir) {
      b.v.x = this.tir.x * GANCHO.lleva;
      b.v.z = this.tir.z * GANCHO.lleva;
      b.v.y = (this.tir.y - b.p.y) * 14 + JUG.g * dt;
      b.suelo = false;
      if ((this.sm = (this.sm || 0) - dt) < 0) {
        this.sm = 0.03;
        this.sombra();
      }
    } else if (this.emb && this.emb.t > 0) {
      this.emb.t -= dt;
      b.v.x = this.emb.x * 17;
      b.v.z = this.emb.z * 17;
    } else if (this.dash > 0) {
      this.dash -= dt;
      if ((this.sm = (this.sm || 0) - dt) < 0) {
        this.sm = 0.028;
        this.sombra();
      }
    } else if (m > 0.05) {
      const s =
          JUG.vel * J.kVel * (1 + 0.1 * (J.m.piernas || 0) + (J.m.prisa ? 0.18 : 0) - (J.m.abrigo ? 0.12 : 0)) * (this.agachado ? 0.42 : 1),
        k = 1 - Math.exp(-JUG.ac * dt);
      b.v.x += (wx * s - b.v.x) * k;
      b.v.z += (wz * s - b.v.z) * k;
    } else {
      const k = Math.exp(-JUG.fr * dt);
      b.v.x *= k;
      b.v.z *= k;
    }
    b.v.y -= JUG.g * dt;
    mueve(w, b, dt);
    const sp = hyp(b.v.x, b.v.z);
    if (b.suelo && this.dash <= 0) {
      this.pasoN += sp * dt;
      if (this.pasoN > (this.agachado ? 1.05 : 1.5)) {
        this.pasoN = 0;
        this.pl = !this.pl;
        const a = Math.atan2(b.v.x, b.v.z),
          k = this.pl ? 0.13 : -0.13;
        w.ras.pon(b.p.x + Math.cos(a) * k, b.p.z - Math.sin(a) * k, 0.36, 0.5, a, 1);
        /* huellas que siguen los perros; agachado no se dejan */
        if (!this.agachado) {
          J.rastro.push({ x: b.p.x, z: b.p.z, t: J.t });
          if (J.rastro.length > 40) J.rastro.shift();
        }
        S.paso(this.agachado ? 0.25 : clamp(sp / 8, 0.3, 1));
        if (!this.agachado && sp > 5) J.oyen(b.p, 4.6);
      }
    }
  }
  /** Lo que corre aunque Cardo no ande: finta, margen de esquiva, vuelo del gancho y gestos. */
  esperas(dt) {
    if (this.fx < this.fxM && (this.fxT -= dt) <= 0) {
      this.fx++;
      this.fxT = JUG.fintaX;
    }
    this.fd -= dt;
    this.casi -= dt;
    this.vuelo = Math.max(0, (this.vuelo || 0) - dt);
    this.atT = Math.max(0, this.atT - dt);
    this.patT = Math.max(0, this.patT - dt);
  }
  /** Subida con el gancho a una argolla: parábola de un punto a otro, sin choques por el camino. */
  sube(dt) {
    const A = this.arco,
      b = this.b,
      k = (A.t = Math.min(1, A.t + dt / A.T));
    b.p.lerpVectors(A.a, A.b, k);
    b.p.y += Math.sin(k * Math.PI) * 1.1;
    b.v.subVectors(A.b, A.a).multiplyScalar(1 / A.T);
    b.suelo = false;
    if ((this.sm = (this.sm || 0) - dt) < 0) {
      this.sm = 0.03;
      this.sombra();
    }
    if (k >= 1) {
      this.arco = null;
      b.v.multiplyScalar(0.2).setY(0);
      this.vuelo = GANCHO.impulso;
    }
  }
  /** ¿Puede hacer una finta ya? Las de más solo se gastan si a la normal le falta un rato. */
  get puede() {
    return this.fd <= 0 || (this.fx > 0 && this.dash <= 0 && this.fd > 0.12);
  }
  finta(wx, wz, f) {
    if (!this.puede || this.arco) return false;
    if (this.fd > 0) {
      this.fx--;
      this.fxT = JUG.fintaX;
    }
    let a = wx,
      b = wz;
    if (hyp(a, b) < 0.1) {
      a = f.x;
      b = f.z;
    }
    const m = hyp(a, b) || 1;
    this.b.v.x = (a / m) * JUG.finta;
    this.b.v.z = (b / m) * JUG.finta;
    this.dash = JUG.fintaT;
    this.casi = 0.32;
    this.fd = JUG.fintaR * (this.J.m.dash ? 0.6 : 1) * (this.J.m.campana ? 0.5 : 1);
    this.sm = 0;
    this.esq = false;
    this.tir = null;
    S.finta();
    this.J.polvo(this.b.p, 14);
    this.J.w.ras.pon(this.b.p.x, this.b.p.z, 0.7, 1.5, Math.atan2(a, b), 0.8);
    return true;
  }
  /** Suma tiempo lento, si lleva el reloj. Si se lo han robado, solo vale una esquiva justa. */
  suma(s, justa) {
    if (!this.J.sinReloj && (justa || !this.J.robado)) this.lt = Math.min(this.ltM, this.lt + s);
  }
  /** Imagen residual para la finta y el tiempo lento. */
  sombra() {
    if (this.som.length > 6) this.som.shift();
    this.som.push({ t: 1, j: this.c.j.map((p) => p.clone()), yaw: this.c.yaw });
  }
  /** Tiempo real (no el del mundo): gasta o recarga el reloj. */
  reloj(dt) {
    if (this.lento) {
      this.lt -= dt;
      this.tic -= dt;
      if (this.tic <= 0) {
        this.tic = this.lt < 1 ? 0.25 : 0.5;
        this.ta = !this.ta;
        S.tictac(this.ta);
      }
      if (this.lt <= 0) {
        this.lt = 0;
        this.lento = false;
        S.lentoNo();
      }
    } else if (this.lt < this.ltM && !this.J.sinReloj && !this.J.robado) {
      this.lt = Math.min(this.ltM, this.lt + (dt * this.ltM) / (JUG.lentoR * (this.J.m.cuerda ? 0.7 : 1)));
      if (this.lt >= this.ltM && !this.lleno) {
        this.lleno = true;
        S.lleno();
      }
    }
    for (const s of this.som) s.t -= dt * 3.4;
    this.som = this.som.filter((s) => s.t > 0);
  }
  /** `falta`: lo que queda para el último paso; la posición y el giro ya vienen puestos de `Partida.interpola`. */
  pose(dt, falta = 0) {
    const c = this.c,
      b = this.b;
    if (this.lento) {
      dt *= JUG.lentoJug;
      falta *= JUG.lentoJug;
    }
    c.vel.copy(b.v);
    c.aire = amor(c.aire, this.tir ? 1 : this.dash > 0 ? 0.55 : 0, 20, dt);
    /* la habilidad puede mandar en la postura: dice cuánto se agacha y coloca pies, manos y cabeza */
    const ag = this.J.loc?.pose?.(c);
    c.agacha = amor(c.agacha, ag ?? (this.agachado ? 0.85 : this.dash > 0 ? 0.6 : 0), 16, dt);
    c.sigue = this.tira;
    c.at = this.atT > 0 ? Math.min(1, (this.atT + falta) / this.atD) : this.tira && c.at > 0 ? 1e-3 : 0;
    c.pata = this.patT > 0 ? Math.min(1, (this.patT + falta) / 0.34) : 0;
    c.apunta = amor(c.apunta, this.J.lanza > 0 ? 1 : 0, 12, dt);
    c.posa(dt, this.J.w);
  }
}

export { JUG, Jugador };
