/**
 * Jefes de Riesgo de Nieve. Todos avisan en el suelo antes de pegar y, por debajo de media vida, van más deprisa.
 *   pisoton  círculo a su alrededor        carga    línea recta; si da contra una pared, se aturde y le duele
 *   lluvia   bombas donde vas a estar      abanico  tandas de brasas
 * Los cuatro primeros son un guardia grande con dos o cuatro de esos ataques. Los seis siguientes tienen reglas propias: `jefazos.js`.
 * No se les coge con ninguna habilidad y el gancho te lleva a ellos, menos a la Befana mientras vuela.
 */
import { Malo } from './enemigo.js';
import { S } from '../nucleo/audio.js';
import { TAU, amor, ang, hyp, pick, rnd, v3 } from '../nucleo/util.js';
import { mueve } from '../mundo/fisica.js';
import { Bulto } from './bultos.js';
import { _c } from './rig.js';

/**
 * `tipo`: con qué cuerpo va; sin él, son mallas (`bultos.js`) con el centro a `alto`. `esc`: tamaño para pintarlo y para acertarle.
 * `v`: vida. `trae`: a quién llama. `mod`: lo que cambia de `ATA`.
 */
const JEFES = {
  capataz: { n: 'El Capataz', s: 'Pisa fuerte y embiste', tipo: 'bruto', esc: 2.1, v: 760, vel: 5.2, ata: ['pisoton', 'carga'] },
  artillera: { n: 'La Artillera', s: 'Bombardea desde lejos', tipo: 'mortero', esc: 1.8, v: 640, vel: 3.6, ata: ['lluvia', 'abanico'] },
  mellizos: { n: 'Los Mellizos', s: 'Dos a la vez', tipo: 'tira', esc: 1.55, v: 400, vel: 5.4, ata: ['abanico', 'carga'], dos: true },
  krampus: {
    n: 'Krampus',
    s: 'No venía por ti. Ahora sí',
    tipo: 'krampus',
    esc: 2.1,
    v: 1250,
    vel: 5.2,
    ata: ['pisoton', 'carga', 'lluvia', 'abanico'],
  },
  tio: {
    n: 'El Tió',
    s: 'Cuanto más le pegas, más cosas suelta',
    esc: 2.1,
    alto: 1.05,
    v: 820,
    vel: 3.4,
    ata: ['rueda', 'pisoton', 'lluvia'],
    mod: { pisoton: { r: 2.3 } },
  },
  gato: { n: 'El Gato de Yule', s: 'No se ve. Mira las huellas', tipo: 'gato', esc: 2.3, v: 620, vel: 8.6, ata: ['salto'] },
  befana: {
    n: 'La Befana',
    s: 'Bájala con el gancho o devuélvele el carbón',
    tipo: 'befana',
    esc: 1.5,
    v: 640,
    vel: 6.4,
    ata: ['carbon', 'abanico', 'carga'],
    mod: { carga: { av: 1, vel: 17, dura: 1.15, largo: 19 } },
  },
  raton: {
    n: 'El Rey Ratón',
    s: 'Primero, acaba con su corte',
    tipo: 'raton',
    esc: 1.9,
    v: 600,
    vel: 4.6,
    ata: ['abanico', 'carga', 'pisoton'],
    trae: ['paje'],
    mod: { pisoton: { r: 2.4 } },
  },
  muneco: {
    n: 'El Muñeco',
    s: 'Tres bolas, tres peleas',
    esc: 2.3,
    alto: 1.9,
    v: 860,
    vel: 3.8,
    ata: ['pisoton', 'nevada', 'come'],
    mod: { pisoton: { r: 2.1 } },
  },
  tren: { n: 'El Tren', s: 'Pégale al último vagón', esc: 2, alto: 1.5, v: 700, vel: 20, ata: [] },
};
/** Los que se reparten las etapas. Krampus va aparte: viene cada cinco. */
const TURNO = Object.keys(JEFES).filter((k) => k !== 'krampus');
/** Tiempos y medidas de los ataques. `fija`: lo que falta para salir cuando deja de girar hacia ti. */
const ATA = {
  carga: { av: 0.85, fija: 0.25, vel: 19, dura: 0.95, largo: 17, pausa: 1.6, grogui: 2 },
  pisoton: { av: 0.9, r: 3.1, pausa: 1.3, brasas: 10 },
  lluvia: { dura: 1.5, cada: 0.17, r: 2.4, av: 0.95, pausa: 1.9 },
  abanico: { dura: 1.1, desde: 0.35, cada: 0.22, vel: 15, pausa: 1.9 },
};

class Jefe extends Malo {
  /** `i`: cuál de los dos es, si vienen dos. */
  constructor(J, x, z, clave, i = 0) {
    const d = JEFES[clave];
    super(J, x, z, d.tipo || 'bulto');
    if (!d.tipo) {
      this.c = new Bulto(J, clave, d.esc, d.alto);
      this.c.p.copy(this.b.p);
    }
    this.jefe = clave;
    this.d = d;
    this.c.esc = d.esc;
    this.b.h = 1.8 * d.esc;
    /* para las paredes abulta como un bruto: si no, no cabría por donde le lleva el mapa de rutas */
    this.b.r = 0.5;
    this.radio = 0.42 * d.esc;
    this.est = 'caza';
    this.hace = null;
    this.espera = 1.5 + i;
    this.bolsa = [];
    this.grogui = 0;
    this.pasos = 0;
    this.A = { ...ATA };
    for (const k in d.mod) this.A[k] = { ...ATA[k], ...d.mod[k] };
  }
  /** Por dónde va a pasar, para pintarlo en el suelo: { x, z, yaw, largo, ancho, k }. */
  get franja() {
    const H = this.hace;
    if (H?.k !== 'carga' || H.va) return null;
    return { x: this.b.p.x, z: this.b.p.z, yaw: H.yaw, largo: this.A.carga.largo, ancho: (this.radio + 0.9) * 2, k: H.t / H.av };
  }
  get pesa() {
    return true;
  }
  /** Por debajo de media vida todo va más rápido. */
  get ira() {
    return this.vida < this.vidaM * 0.5;
  }
  alerta() {
    this.est = 'caza';
  }
  piensa(dt) {
    if (this.ko) return;
    const J = this.J,
      b = this.b,
      c = this.c,
      j = J.jug.b.p,
      dx = j.x - b.p.x,
      dz = j.z - b.p.z,
      l = hyp(dx, dz) || 0.01,
      aj = Math.atan2(dx, dz),
      H = this.hace;
    this.los = true;
    this.atur = 0;
    this.ojos();
    c.agacha = amor(c.agacha, this.grogui > 0 ? 0.9 : 0, 10, dt);
    if (this.grogui > 0) {
      this.grogui -= dt;
      return this.anda(dt, 0, 0, this.yaw);
    }
    if (H) {
      H.t += dt;
      return this[H.k](H, dt, aj, l);
    }
    this.ronda(dt, dx, dz, l, aj);
    this.espera -= dt;
    if (this.espera > 0 || l > 26) return;
    this.ataca(this.elige(l > 8), aj);
  }
  ojos() {
    this.c.ojo.setRGB(14, 1, 0.4);
  }
  ataca(k, aj) {
    this.hace = { k, t: 0, n: 0, yaw: aj, av: (this.A[k].av || 0) * (this.ira ? 0.65 : 1) };
    this['empieza_' + k]?.(this.hace);
  }
  /** Entre ataque y ataque se acerca; los que disparan guardan distancia. */
  ronda(dt, dx, dz, l, aj) {
    const J = this.J,
      b = this.b,
      tira = this.d.tipo === 'tira' || this.d.tipo === 'mortero',
      v = this.d.vel;
    let vx = 0,
      vz = 0;
    if (l > (tira ? 9 : 2.6)) {
      const o = (tira || l > 7) && J.w.baja(b.p.x, b.p.z, _c);
      vx = (o ? o.x : dx / l) * v;
      vz = (o ? o.z : dz / l) * v;
    } else if (tira && l < 6) {
      vx = (-dx / l) * v;
      vz = (-dz / l) * v;
    }
    this.anda(dt, vx, vz, aj);
  }
  /** El ataque siguiente, de una bolsa: no repite hasta haberlos usado todos. De `lejos` no hay pisotón. */
  elige(lejos) {
    const vale = () => this.bolsa.filter((k) => !lejos || k !== 'pisoton');
    let l = vale();
    if (!l.length) {
      this.bolsa = [...this.d.ata];
      l = vale();
    }
    const k = pick(l);
    this.bolsa.splice(this.bolsa.indexOf(k), 1);
    return k;
  }
  acaba(k) {
    this.hace = null;
    this.c.golpeA = 0;
    this.espera = this.A[k].pausa * (this.ira ? 0.65 : 1);
  }
  anda(dt, vx, vz, yaw) {
    const b = this.b,
      c = this.c,
      J = this.J;
    b.v.x = amor(b.v.x, vx, 10, dt);
    b.v.z = amor(b.v.z, vz, 10, dt);
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    this.yaw += ang(this.yaw, yaw) * Math.min(1, dt * 9);
    c.vel.copy(b.v);
    c.apunta = amor(c.apunta, this.hace?.k === 'lluvia' || this.hace?.k === 'abanico' ? 1 : 0, 9, dt);
    this.arrasa(v3(Math.sin(this.yaw), 0, Math.cos(this.yaw)));
    this.pasos += hyp(b.v.x, b.v.z) * dt;
    if (this.pasos > 2.4) {
      this.pasos = 0;
      J.tiembla(0.22);
      J.w.ras.pon(b.p.x, b.p.z, 0.9, 1.2, this.yaw, 1);
      S.boom(0.12);
    }
  }
  /** Lo que pilla por el camino: los cajones se rompen y los petardos estallan. Así no se queda atascado. */
  arrasa(d) {
    const p = this.b.p;
    for (const s of this.J.sueltos)
      if (!s.no && !s.coge && hyp(s.p.x - p.x, s.p.z - p.z) < this.radio + 0.8)
        s.tipo === 'cajon' ? this.J.rompe(s, d) : s.tipo === 'petardo' && this.J.explota(s);
  }

  /* ── ataques ── */
  empieza_carga() {
    S.carga(1);
    this.J.ono('¡GRRR!', this.b.p, 'p');
  }
  carga(H, dt, aj, l) {
    const J = this.J,
      b = this.b,
      A = this.A.carga;
    if (H.t < H.av) {
      if (H.t < H.av - A.fija) H.yaw = aj;
      return this.anda(dt, 0, 0, H.yaw);
    }
    H.va = true;
    const d = v3(Math.sin(H.yaw), 0, Math.cos(H.yaw));
    this.arrasa(d);
    b.v.x = d.x * A.vel;
    b.v.z = d.z * A.vel;
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    this.yaw = H.yaw;
    this.c.vel.copy(b.v);
    J.polvo(b.p, 1, 1.6);
    if (l < this.radio + 0.9) J.pupa(1, b.p, this);
    const pared = b.pared?.v > 8;
    if (!pared && H.t < H.av + A.dura) return;
    this.acaba('carga');
    if (!pared) return;
    this.choca(A.grogui);
  }
  /** Se ha dado contra una pared: queda aturdido y le duele, pero no se remata solo. */
  choca(t) {
    const J = this.J,
      b = this.b;
    this.grogui = t;
    b.v.set(0, 0, 0);
    J.ono('¡CRAC!', b.p);
    J.sacude(0.7);
    S.boom(0.7);
    J.texto('Aturdido', this.ojo(v3()));
    J.rie.hiere(this, Math.min(J.rie.dano * 4, this.vida - 1), 'choque');
  }
  empieza_pisoton(H) {
    const J = this.J,
      p = this.b.p.clone(),
      r = this.A.pisoton.r * this.c.esc;
    S.carga(1);
    J.avisa(
      p,
      H.av,
      () => {
        if (this.ko) return;
        J.ono('¡PATAM!', p, 'g');
        S.boom(0.8);
        J.sacude(0.8);
        J.polvo(p, 46, 2.6);
        J.rie.zona(p, r, this);
        const n = this.ira ? ATA.pisoton.brasas : 0;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU,
            d = v3(Math.sin(a), 0, Math.cos(a));
          J.bala('brasa', v3(p.x + d.x, p.y + 0.9, p.z + d.z), d.multiplyScalar(11), this);
        }
      },
      r,
    );
  }
  pisoton(H, dt) {
    this.anda(dt, 0, 0, this.yaw);
    this.c.golpeA = Math.max(0.01, 1 - H.t / H.av);
    if (H.t >= H.av) this.acaba('pisoton');
  }
  lluvia(H, dt, aj) {
    const J = this.J,
      A = ATA.lluvia,
      n = this.ira ? 9 : 6;
    this.anda(dt, 0, 0, aj);
    while (H.n < n && H.t >= H.n * A.cada) {
      const q = J.jug.b,
        abre = H.n++ ? 4.5 : 0,
        x = q.p.x + q.v.x * 0.5 + rnd(-abre, abre),
        z = q.p.z + q.v.z * 0.5 + rnd(-abre, abre),
        p = v3(x, J.w.h(x, z), z);
      S.silba(0.5);
      J.avisa(
        p,
        A.av,
        () => {
          J.rie.estalla(p, A.r);
          J.rie.zona(p, A.r, this);
        },
        A.r,
      );
    }
    if (H.t >= Math.max(A.dura, n * A.cada)) this.acaba('lluvia');
  }
  abanico(H, dt, aj) {
    const J = this.J,
      A = ATA.abanico,
      n = this.ira ? 4 : 3;
    this.anda(dt, 0, 0, aj);
    while (H.n < n && H.t >= A.desde + H.n * A.cada) {
      const o = this.boca3(),
        a0 = Math.atan2(J.jug.b.p.x - o.x, J.jug.b.p.z - o.z) + (H.n++ % 2) * 0.1;
      /* a la altura del pecho de Cardo, venga de donde venga */
      o.y = J.jug.b.p.y + 1;
      S.disparo(0.9);
      for (let i = -3; i < 4; i++) {
        const a = a0 + i * 0.2;
        J.bala('brasa', o, v3(Math.sin(a) * A.vel, 0, Math.cos(a) * A.vel), this);
      }
    }
    if (H.t >= Math.max(A.dura, A.desde + n * A.cada)) this.acaba('abanico');
  }
}

export { ATA, JEFES, Jefe, TURNO };
