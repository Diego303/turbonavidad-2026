/**
 * Enemigos. Tipos:
 *   tira     lanzabrasas, mantiene distancia         pala     corre y golpea
 *   bruto    blindado, aguanta un golpe              mortero  lanza bombas en arco: marca el suelo
 *   vigia    en lo alto de una torre, con foco
 * Los que tienen reglas propias (escudo, cencerro, perro, el Afinador) están en especiales.js, los de Riesgo en revoltosos.js y Krampus en krampus.js.
 * Estados: ronda → sospecha → caza → (ko)
 */
import * as T from 'three';
import { Cuerpo } from './cuerpo.js';
import { G, TAU, amor, ang, clamp, hyp, pick, rnd, v3 } from '../nucleo/util.js';
import { S, rui } from '../nucleo/audio.js';
import { mueve, seVen } from '../mundo/fisica.js';
import { _a, _b, _c } from './rig.js';

const TIPOS = {
  tira: { esc: 1.06, arma: 'lanza', hp: 1, pt: 100 },
  pala: { esc: 1.04, arma: 'pala', hp: 1, pt: 100 },
  bruto: { esc: 1.3, arma: 'maza', hp: 2, pt: 250, vel: 4.6, al: 2.4, golpe: 0.72 },
  escudo: { esc: 1.12, arma: null, hp: 1, pt: 200, vel: 4.3, gira: 3.2 },
  cencerro: { esc: 1.05, arma: 'cencerro', hp: 1, pt: 200 },
  perro: { esc: 1.15, arma: null, hp: 1, pt: 150, vel: 8.4, al: 1.7, golpe: 0.5 },
  afin: { esc: 0.98, arma: 'diapason', hp: 1, pt: 0 },
  krampus: { esc: 1.62, arma: 'baculo', hp: 9, pt: 1000 },
  mortero: { esc: 1.1, arma: 'tubo', hp: 1, pt: 150 },
  vigia: { esc: 1.04, arma: 'lanza', hp: 1, pt: 150 },
  /* solo en Riesgo de Nieve */
  petardero: { esc: 1, arma: null, hp: 1, pt: 150, vel: 7.7, al: 0.01 },
  tambor: { esc: 1.1, arma: 'palillo', hp: 1, pt: 200 },
  falso: { esc: 1, arma: null, hp: 1, pt: 200, tira: true },
  paje: { esc: 0.78, arma: 'tenedor', hp: 1, pt: 50, vel: 7.4, al: 1.6, golpe: 0.5 },
  /* jefes: el tamaño lo pone `JEFES`. `bulto`, los que son mallas */
  gato: { esc: 1, arma: null, hp: 1, pt: 0 },
  befana: { esc: 1, arma: 'escoba', hp: 1, pt: 0 },
  raton: { esc: 1, arma: 'sable', hp: 1, pt: 0 },
  bulto: { esc: 1, arma: null, hp: 1, pt: 0 },
};
const IA = {
  vista: 15.5,
  cono: 0.64,
  oido: 1,
  tiro: 20,
  dist: 8.5,
  aviso: 0.46,
  grito: 11,
  bala: 21,
  punteria: 0.03,
  anticipa: 0.55,
  cad: [1.1, 2.1],
};

class Malo {
  constructor(J, x, z, tipo = 'tira', ruta = null) {
    const t = TIPOS[tipo];
    this.J = J;
    this.tipo = tipo;
    this.T = t;
    this.c = new Cuerpo({ esc: t.esc, tipo, arma: t.arma });
    this.b = { p: v3(x, J.w.piso(x, z), z), v: v3(), r: tipo === 'bruto' ? 0.5 : 0.36, h: 1.8, suelo: true };
    this.est = 'ronda';
    this.ruta = ruta;
    this.ri = 0;
    this.yaw = J.r() * TAU;
    this.det = 0;
    this.cd = rnd(0.5, 1.2);
    this.t = rnd(3);
    this.hp = t.hp;
    this.ap = 0;
    this.lado = pick([-1, 1]);
    this.ko = false;
    this.vt = rnd(0.2);
    this.espera = 0;
    this.atur = 0;
    this.vis = new Set();
    /* lo lleva una habilidad (conga, hilos, sin gravedad): ni ve, ni oye, ni piensa */
    this.preso = false;
    /* ritmo al andar: lo sube el tamborilero */
    this.kv = 1;
    J.malos.push(this);
    this.c.p.copy(this.b.p);
    this.c.yaw = this.yaw;
    this.c.posa(0.016, J.w);
  }
  /** Para el gancho: ¿pesa más que Cardo? */
  get pesa() {
    return this.tipo === 'bruto' || this.tipo === 'krampus';
  }
  ojo(o) {
    return o.set(this.b.p.x, this.b.p.y + 1.65 * this.c.esc, this.b.p.z);
  }
  /** Límites de la plataforma que tiene debajo, o null si está en el suelo. */
  donde() {
    const p = this.b.p,
      c = this.J.w.plats.find((q) => q.lim && Math.abs(p.x - q.x) < q.hx && Math.abs(p.z - q.z) < q.hz && Math.abs(p.y - q.y1) < 0.6);
    return c ? [c.x - c.hx + 0.4, c.x + c.hx - 0.4, c.z - c.hz + 0.4, c.z + c.hz - 0.4] : null;
  }
  /** Los que van subidos a algo no se bajan solos. */
  sujeta() {
    const p = this.b.p;
    let P = this.plat;
    if (P && (p.x < P[0] - 0.6 || p.x > P[1] + 0.6 || p.z < P[2] - 0.6 || p.z > P[3] + 0.6)) P = this.plat = this.donde();
    if (!P) return;
    p.x = clamp(p.x, P[0], P[1]);
    p.z = clamp(p.z, P[2], P[3]);
  }
  /** Pasa a perseguir; si grita, avisa a los que estén cerca. `J.vig`: los modos en los que aquí nadie se esconde, con sus números. */
  alerta(grita = true) {
    if (this.ko || this.preso || this.est === 'caza') return;
    const J = this.J,
      V = J.vig;
    this.est = 'caza';
    this.cd = Math.max(this.cd, V ? rnd(...V.cd) : rnd(0.3, 0.8));
    J.vistos++;
    if (grita) {
      S.alerta();
      J.signo(this, '!');
      for (const m of J.malos)
        if (m !== this && !m.ko && !m.meta && m.b.p.distanceTo(this.b.p) < (V ? V.grito : IA.grito))
          J.luego(V ? rnd(0.05, 0.2) : rnd(0.12, 0.4), () => m.alerta(false));
    }
  }
  oye(p, fijo) {
    if (this.preso) return;
    /* sin sigilo no hay nada que investigar: quien oye algo, viene */
    if (this.J.vig) return this.alerta();
    if (fijo && !this.ko && this.est === 'sospecha') {
      this.sus = p.clone();
      this.t = Math.min(this.t, 0.5);
      return;
    }
    if (this.ko || this.est === 'caza') return;
    if (this.est !== 'sospecha') {
      this.J.signo(this, '?');
      S.duda();
    }
    this.est = 'sospecha';
    this.sus = p.clone();
    this.t = 0;
  }
  piensa(dt) {
    if (this.ko) return;
    const J = this.J,
      b = this.b,
      j = J.jug,
      w = J.w,
      V = this.tipo === 'vigia',
      T1 = this.tipo === 'tira' || V || !!this.T.tira,
      M = this.tipo === 'mortero';
    this.t += dt;
    this.atur -= dt;
    const dx = j.b.p.x - b.p.x,
      dz = j.b.p.z - b.p.z,
      dy = j.b.p.y - b.p.y,
      d = hyp(dx, dz) || 0.01,
      aj = Math.atan2(dx, dz);
    this.vt -= dt;
    if (this.vt < 0) {
      this.vt = 0.11;
      const al = V ? 34 : Math.max(IA.vista * J.vistaK * (this.est === 'caza' ? 1.7 : 1), J.vig?.ve || 0);
      this.los = !J.oculto && d < al && seVen(w, this.ojo(_a).clone(), _b.set(j.b.p.x, j.b.p.y + j.b.h * 0.75, j.b.p.z).clone());
      if (this.est === 'ronda' && !V)
        for (const m of J.malos)
          if (m.ko && !this.vis.has(m) && m.c.rag && m.c.rag.t > 0.8) {
            const p = m.c.j[0],
              e = hyp(p.x - b.p.x, p.z - b.p.z);
            if (
              e < 11 &&
              Math.abs(ang(this.yaw, Math.atan2(p.x - b.p.x, p.z - b.p.z))) < 1 &&
              seVen(
                w,
                this.ojo(_a).clone(),
                _b
                  .copy(p)
                  .setY(p.y + 0.4)
                  .clone(),
              )
            ) {
              this.vis.add(m);
              this.oye(p);
            }
          }
    }
    /* enganchado: solo vuela, no piensa */
    if (this.tirado > 0) {
      this.tirado -= dt;
      b.v.y -= 24 * dt;
      mueve(w, b, dt, { vuela: 1 });
      this.c.p.copy(b.p);
      this.c.vel.copy(b.v);
      this.c.aire = 1;
      this.yaw = aj;
      this.c.yaw = aj;
      this.c.apunta = 0;
      this.det = 0;
      return;
    }
    this.c.aire = amor(this.c.aire, 0, 12, dt);
    let wx = 0,
      wz = 0,
      vel = 0,
      mira = null;
    const c = this.c;
    if (this.est !== 'caza' && J.vig && !V) {
      /* en cualquier dirección: el que se acerca a la vista, se nota */
      if (this.los && d < J.vig.ve * (j.agachado ? J.vig.agacha : 1)) (this.det += dt / J.vig.tarda) > 1 && this.alerta();
      else this.det = 0;
    } else if (this.est !== 'caza') {
      const ve = V
        ? this.los && hyp(j.b.p.x - this.foco.x, j.b.p.z - this.foco.z) < 2.9
        : this.los && (Math.abs(ang(this.yaw, aj)) < IA.cono || d < 1.9);
      if (ve) {
        this.det += dt * clamp((V ? 14 : 9) / Math.max(d, 1.5), 0.6, 4) * (j.agachado ? 0.5 : 1);
        if (this.det > 1) this.alerta();
      } else this.det = Math.max(0, this.det - dt * 0.5);
    }
    if (this.est === 'ronda') {
      if (V) mira = Math.atan2(this.foco.x - b.p.x, this.foco.z - b.p.z);
      else if (this.meta) [wx, wz, vel, mira] = this.asedia(dt);
      else if (this.ruta) {
        const q = this.ruta[this.ri],
          a = q[0] - b.p.x,
          e = q[1] - b.p.z,
          l = hyp(a, e);
        if (this.espera > 0) {
          this.espera -= dt;
          mira = this.yaw + Math.sin(this.t * 1.1) * 0.014;
        } else if (l < 0.7 || this.t > 9) {
          this.ri = (this.ri + 1) % this.ruta.length;
          this.espera = rnd(0.6, 2.2);
          this.t = 0;
        } else {
          wx = a / l;
          wz = e / l;
          vel = 1.9;
        }
      }
    } else if (this.est === 'sospecha') {
      const a = this.sus.x - b.p.x,
        e = this.sus.z - b.p.z,
        l = hyp(a, e);
      if (this.t < 0.5) mira = Math.atan2(a, e);
      else if (l > 1.6 && this.t < 7 && !V) {
        wx = a / l;
        wz = e / l;
        vel = 3.6;
      } else if (this.t < 9) mira = this.yaw + Math.sin(this.t * 3) * 0.04;
      else this.est = 'ronda';
    } else {
      mira = aj;
      const h = this.huida?.();
      if (this.huida) {
        if (h && this.atur <= 0) {
          [wx, wz] = h;
          vel = 5.6;
          mira = Math.atan2(wx, wz);
        }
      } else if (T1 || M) {
        if (this.los && d < (V ? 34 : IA.tiro * (M ? 1.2 : 1))) {
          const D = IA.dist + (M ? 4 : 0),
            r = V ? 0 : d > D + 4 ? 1 : d < D - 3.5 ? -1 : 0;
          if (!V) {
            wx = (dx / d) * r + (dz / d) * this.lado * 0.75;
            wz = (dz / d) * r - (dx / d) * this.lado * 0.75;
            vel = this.ap > 0 ? 1.1 : 4;
          }
          if (this.t > 1.7) {
            this.t = 0;
            this.lado = pick([-1, 1]);
          }
          this.cd -= dt;
          if (this.ap > 0) {
            this.ap -= dt;
            const k = 1 - this.ap / this.apT;
            c.boca = new T.Color(1 + k * 9, 0.25 + k * 2.2, 0.05 + k * 0.25);
            if (this.ap <= 0) {
              M ? this.bombea() : this.dispara();
              this.cd = rnd(...IA.cad) * (M ? 1.6 : 1) * J.dif.cad;
            }
          } else if (this.cd <= 0 && J.turnos > 0 && this.atur <= 0) {
            J.turnos--;
            this.ap = this.apT = IA.aviso * (M ? 1.5 : 1);
            S.carga(clamp(1.3 - d / 26, 0.2, 1));
          }
        } else {
          this.ap = 0;
          c.boca = null;
          if (!V) {
            if (w.baja(b.p.x, b.p.z, _c)) {
              wx = _c.x;
              wz = _c.z;
              vel = 4.8;
              mira = Math.atan2(wx, wz);
            } else {
              wx = dx / d;
              wz = dz / d;
              vel = 3;
            }
          }
        }
      } else {
        const al = this.T.al || 2;
        if (this.gA > 0) {
          this.gA -= dt;
          const k = this.gA / this.gT;
          c.golpeA = k;
          mira = this.gA > this.gT * 0.55 ? aj : this.yaw;
          if (!this.gd && k < 0.36) {
            this.gd = 1;
            rui(0.14, 0.16, 900, 'bandpass', 2400);
            if (d < al + 0.3 && Math.abs(dy) < 1.7 && Math.abs(ang(this.yaw, aj)) < 1) J.pupa(1, b.p, this);
          }
          if (this.gA <= 0) {
            c.golpeA = 0;
            this.cd = rnd(0.45, 0.9);
          }
        } else {
          this.cd -= dt;
          if (d < al && Math.abs(dy) < 1.7 && this.cd <= 0 && this.atur <= 0) {
            this.gA = this.gT = this.T.golpe || 0.58;
            this.gd = 0;
          } else if (d > 1.35) {
            const o = this.hacia(dx, dz, d, this.los && d < 8);
            wx = o.x;
            wz = o.z;
            vel = this.T.vel || 6.9;
          }
        }
      }
      if (this.atur > 0) vel = 0;
    }
    if (!V)
      for (const m of J.malos)
        if (m !== this && !m.ko && m.tipo !== 'vigia') {
          const a = b.p.x - m.b.p.x,
            e = b.p.z - m.b.p.z,
            q = hyp(a, e);
          if (q < 1.3 && q > 0.01) {
            wx += (a / q) * (1.3 - q);
            wz += (e / q) * (1.3 - q);
            if (vel < 1) vel = 1;
          }
        }
    const l = hyp(wx, wz);
    if (l > 1) {
      wx /= l;
      wz /= l;
    }
    b.v.x = amor(b.v.x, wx * vel * this.kv, 9, dt);
    b.v.z = amor(b.v.z, wz * vel * this.kv, 9, dt);
    if (!V) {
      b.v.y -= 24 * dt;
      mueve(w, b, dt, { pega: 0.7 });
      this.empu = (this.empu || 0) - dt;
      if (this.empu > 0 && b.pared && b.pared.v > 3) {
        this.hp = 1;
        this.empu = 0;
        return this.cae(v3(-b.pared.x, 0, -b.pared.z), 4, 3, 'pared', 1);
      }
      if (b.pared && b.pared.v > 1.2 && vel > 2) {
        b.v.x += b.pared.z * this.lado * 3;
        b.v.z -= b.pared.x * this.lado * 3;
      }
      if (!(this.empu > 0)) this.sujeta();
    } else b.v.set(0, 0, 0);
    if (mira === null && vel > 0.3) mira = Math.atan2(wx, wz);
    if (mira !== null) this.yaw += clamp(ang(this.yaw, mira), -1, 1) * Math.min(1, dt * (this.est === 'caza' ? this.T.gira || 10 : 4));
    c.p.copy(b.p);
    c.vel.copy(b.v);
    c.yaw = this.yaw;
    c.apunta = amor(c.apunta, this.est === 'caza' && (T1 || M) ? 1 : V ? 0.7 : 0, 8, dt);
    c.pitch = this.est === 'caza' || V ? Math.atan2((V && this.est !== 'caza' ? this.foco.y - b.p.y : dy) + (M ? 5 : -0.2), d) : 0;
    const o = this.est === 'caza' ? (this.ap > 0 ? 14 : 7) : this.est === 'sospecha' ? 5 : 3.4;
    c.ojo.setRGB(o, o * (this.est === 'caza' ? 0.07 : 0.24), o * 0.03);
    this.ps = (this.ps || 0) + hyp(b.v.x, b.v.z) * dt;
    if (this.ps > 1 && b.suelo) {
      this.ps = 0;
      if (J.ruidos) J.ruido(this);
      w.ras.pon(b.p.x + rnd(-0.12, 0.12), b.p.z, 0.32, 0.44, this.yaw, 0.85);
    }
  }
  /** Por dónde se va a por Cardo: derecho si está a la vista y, si algo bajo corta el paso, un rato por el mapa de rutas. */
  hacia(dx, dz, d, derecho) {
    const { J, b } = this;
    if (b.pared) this.rodea = J.t + 1.2;
    if ((derecho && !(this.rodea > J.t)) || !J.w.baja(b.p.x, b.p.z, _c)) _c.set(dx / d, 0, dz / d);
    return _c;
  }
  /** Va a por un sitio en vez de a por Cardo (la casa, por ejemplo) hasta que lo ve. Devuelve hacia dónde, a qué ritmo y qué mira. */
  asedia(dt) {
    const M = this.meta,
      w = this.J.w,
      c = M.col,
      p = this.b.p,
      a = p.x - c.x,
      e = p.z - c.z,
      lx = a * c.c - e * c.s,
      lz = a * c.s + e * c.c,
      d = hyp(Math.max(0, Math.abs(lx) - c.hx), Math.max(0, Math.abs(lz) - c.hz)),
      lejos = this.tipo === 'tira' ? 7 : this.tipo === 'mortero' ? 11 : 1.3,
      mira = Math.atan2(-a, -e);
    if (this.gA > 0) {
      this.gA -= dt;
      this.c.golpeA = this.gA / this.gT;
      if (!this.gd && this.c.golpeA < 0.36) {
        this.gd = 1;
        M.da(this);
      }
      if (this.gA <= 0) this.c.golpeA = 0;
      return [0, 0, 0, mira];
    }
    if (d < lejos) {
      this.cd -= dt;
      if (this.cd <= 0) {
        this.cd = rnd(1.6, 2.6);
        if (lejos > 2) {
          const o = this.boca3(),
            D = v3(c.x - o.x, 0.5, c.z - o.z).normalize();
          this.J.bala('brasa', o, D.multiplyScalar(IA.bala), this);
          S.disparo(0.5);
        } else {
          this.gA = this.gT = 0.7;
          this.gd = 0;
        }
      }
      this.c.apunta = lejos > 2 ? 1 : 0;
      return [0, 0, 0, mira];
    }
    if (!M.mapa || M.ver !== w.ver) {
      M.mapa = w.mapa(M.desde);
      M.ver = w.ver;
    }
    if (w.baja(p.x, p.z, _c, M.mapa)) return [_c.x, _c.z, this.tipo === 'bruto' ? 3.4 : 4.4, null];
    return [-a / hyp(a, e), -e / hyp(a, e), 3, null];
  }
  boca3() {
    const o = this.c.j[8].clone();
    o.x += Math.sin(this.yaw) * 0.6;
    o.z += Math.cos(this.yaw) * 0.6;
    o.y += 0.1;
    return o;
  }
  dispara() {
    const J = this.J,
      j = J.jug,
      o = this.boca3(),
      v = IA.bala,
      t = v3(j.b.p.x, j.b.p.y + j.b.h * 0.6, j.b.p.z),
      d = o.distanceTo(t),
      k = (d / v) * IA.anticipa;
    t.x += j.b.v.x * k;
    t.z += j.b.v.z * k;
    const e = IA.punteria * d;
    t.x += rnd(-e, e);
    t.z += rnd(-e, e);
    const D = t.sub(o).normalize();
    J.bala('brasa', o, D.multiplyScalar(v), this);
    this.c.boca = null;
    this.c.encaja(-Math.sin(this.yaw), -Math.cos(this.yaw), 0.3, false);
    this.c.culatazo();
    S.disparo(clamp(1.3 - d / 34, 0.25, 1));
    J.destello(o, '#ff8a3a', 22, 0.08);
    for (let i = 0; i < 9; i++)
      J.lz.pon(
        o.x,
        o.y,
        o.z,
        D.x * 0.3 + rnd(-2, 2),
        D.y * 0.3 + rnd(-1, 2),
        D.z * 0.3 + rnd(-2, 2),
        rnd(0.15, 0.4),
        rnd(0.06, 0.16),
        [7, 2, 0.4],
        1,
        6,
      );
  }
  /** Tiro parabólico: el suelo avisa de dónde cae. */
  bombea() {
    const J = this.J,
      j = J.jug,
      o = this.boca3(),
      t = v3(j.b.p.x + j.b.v.x * 0.45, 0, j.b.p.z + j.b.v.z * 0.45);
    t.y = J.w.piso(t.x, t.z, j.b.p.y);
    const T0 = 1.15,
      g = 17,
      v = v3((t.x - o.x) / T0, (t.y - o.y) / T0 + (g * T0) / 2, (t.z - o.z) / T0);
    J.bala('bomba', o, v, this, { g, fin: T0, marca: t });
    this.c.boca = null;
    this.c.encaja(-Math.sin(this.yaw), -Math.cos(this.yaw), 0.3, false);
    this.c.culatazo();
    S.disparo(0.6);
    S.silba(0.6);
  }
  /** Recibe un golpe. `como`: baston, patada, bola, boom, cabeza, objeto. */
  cae(dir, f = 9, ar = 3.4, como = '', pt = 1) {
    if (this.ko) return;
    const J = this.J;
    /* un efecto puede haberlo tumbado mientras tanto */
    if (J.rie?.golpe(this, dir, f, como) || this.ko) return;
    if (this.hp > 1 && como !== 'boom') {
      this.hp--;
      this.atur = 0.9;
      this.ap = 0;
      this.gA = 0;
      this.c.golpeA = 0;
      const em = como === 'patada' ? 13 : 6;
      this.empu = 0.4;
      this.b.v.x += dir.x * em;
      this.b.v.z += dir.z * em;
      S.golpe();
      J.chispa(this.ojo(_a), 12);
      J.marca();
      if (this.est !== 'caza') this.alerta();
      J.texto('Blindado', this.ojo(_a));
      return;
    }
    this.ko = true;
    const sig = this.est !== 'caza',
      arma = this.c.arma;
    this.c.vel.copy(this.b.v);
    this.c.suelta(dir, f, ar, pt);
    this.c.arma = null;
    S.golpe();
    S.baja();
    const p = this.ojo(v3());
    /* humo claro: oscuro se confundía con ellos */
    for (let i = 0; i < 9; i++)
      J.hu.pon(
        p.x,
        p.y - 0.4,
        p.z,
        dir.x * rnd(5) + rnd(-2, 2),
        rnd(3),
        dir.z * rnd(5) + rnd(-2, 2),
        rnd(0.4, 0.9),
        rnd(0.25, 0.6),
        G.polvo || [0.6, 0.6, 0.74],
        0.75,
        1,
        1.6,
        0.1,
      );
    J.chispa(p, 16);
    if ((arma === 'lanza' || arma === 'tubo') && !this.jefe && Math.random() < J.kLanza)
      J.sueltas.push({
        k: 'lanza',
        p: p.clone(),
        v: v3(dir.x * -1.6 + rnd(-1, 1), 6.4, dir.z * -1.6 + rnd(-1, 1)),
        r: rnd(TAU),
        w: rnd(7, 12) * pick([-1, 1]),
        n: 4,
        t: 0,
      });
    J.baja(this, como, sig);
  }
}

/** Dirección que más aleja de Cardo sin meterse en un rincón; null si ya está lejos. */
function huye(m, lejos) {
  const w = m.J.w,
    p = m.b.p,
    j = m.J.jug.b.p,
    d = hyp(p.x - j.x, p.z - j.z);
  if (d > lejos) return null;
  let me = null,
    mm = -1e9;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU,
      x = Math.sin(a),
      z = Math.cos(a);
    let n = 0;
    for (const k of [1.2, 2.6, 4.2, 6]) {
      const X = p.x + x * k,
        Z = p.z + z * k;
      if (!w.libre(X, Z, 0.4) || Math.max(Math.abs(X), Math.abs(Z)) > (w.lim ?? 36)) break;
      n = hyp(X - j.x, Z - j.z) - d + k * 0.35;
    }
    n += (m.hx || 0) * x + (m.hz || 0) * z;
    if (n > mm) {
      mm = n;
      me = [x, z];
    }
  }
  [m.hx, m.hz] = me;
  return me;
}

export { IA, Malo, TIPOS, huye };
