/**
 * Krampus, en tres fases. Cada una tiene una sola manera de hacerle daño:
 *   1  lanza carbón: devolvérselo a patadas
 *   2  se blinda y embiste: explosivos y trastos (los petardos se reponen solos)
 *   3  se queda el tiempo lento: ganarlo con esquivas justas y pegarle mientras dure
 */
import { Malo } from './enemigo.js';
import { S, ton } from '../nucleo/audio.js';
import { amor, ang, hyp, rnd, v3 } from '../nucleo/util.js';
import { mueve, seVen } from '../mundo/fisica.js';
import { petardos } from '../mundo/piezas.js';
import { VOCES } from '../juego/guion.js';

const JEFE = {
  vida: 3,
  carbon: 15,
  cadencia: 2,
  aviso: 0.6,
  barrido: 3.4,
  embiste: 15,
  repone: 6,
  petardos: 4,
  casi: 3.2,
  regalo: 0.6,
  tropieza: 1.2,
  busca: 2,
};
const TRASTOS = new Set(['boom', 'bola', 'objeto', 'domino']);
const PISTA = ['', 'Devuélvele el carbón', 'Blindado: usa explosivos', 'Solo en tiempo lento'];

class Krampus extends Malo {
  constructor(...a) {
    super(...a);
    this.jefe = true;
    this.fase = 1;
    this.vida = JEFE.vida;
    this.cd = 2;
    this.inm = 0;
    this.rep = 0;
    this.hace = null;
    this.n = 0;
    this.nada = 0;
    this.arco = null;
    this.est = 'caza';
  }
  alerta() {
    this.est = 'caza';
  }
  /** ¿Le duele esto en la fase en la que está? */
  duele(como) {
    if (this.fase === 1) return !!this.por?.carbon;
    if (this.fase === 2) return TRASTOS.has(como);
    return this.J.jug.lento;
  }
  cae(dir, f, ar, como = '', pt) {
    const J = this.J,
      si = this.duele(como);
    this.por = null;
    if (this.ko || this.inm > 0 || this.arco) return;
    this.b.v.x += dir.x * (si ? 7 : 2);
    this.b.v.z += dir.z * (si ? 7 : 2);
    J.chispa(this.ojo(v3()), si ? 26 : 8);
    S.golpe();
    if (!si) {
      S.rebota();
      this.inm = 0.25;
      if (J.t - (this.dicho ?? -9) > 2) {
        this.dicho = J.t;
        J.texto(PISTA[this.fase], this.ojo(v3()));
      }
      return;
    }
    this.vida--;
    this.inm = 0.7;
    this.hace = null;
    this.c.golpeA = 0;
    this.cd = 1.1;
    this.atur = 0.7;
    J.ono('¡CRAC!', this.b.p, 'g');
    J.impacto(this.b.p, 1.4);
    J.sacude(0.5);
    J.frena(0.14, 0.12);
    J.marca();
    if (this.vida <= 0) {
      if (this.fase < 3) this.cambia(this.fase + 1);
      else {
        this.hp = 1;
        super.cae(dir, 13, 6, 'boom', 1);
      }
    }
    this.barra();
  }
  barra() {
    this.J.barra = { v: this.ko ? 0 : (3 - this.fase) * JEFE.vida + this.vida, m: JEFE.vida * 3, txt: 'Krampus' };
  }
  cambia(f) {
    const J = this.J,
      j = J.jug;
    this.fase = J.run.fase = f;
    this.vida = JEFE.vida;
    /* cada fase se empieza entero */
    if (J.hp < J.hpM) {
      J.hp = J.hpM;
      J.hud();
    }
    this.barra();
    this.inm = 1.6;
    this.cd = 2.2;
    ton(70, 1.2, 0.3, 'sawtooth', 40);
    /* aparta a Cardo: deja sitio para leer lo que viene */
    const dx = j.b.p.x - this.b.p.x,
      dz = j.b.p.z - this.b.p.z,
      l = hyp(dx, dz) || 1;
    if (l < 8) {
      j.b.v.x += (dx / l) * 14;
      j.b.v.z += (dz / l) * 14;
    }
    J.polvo(this.b.p, 40);
    J.sacude(0.8);
    J.dice('Krampus', VOCES.jefe[f - 1]);
    J.refuerzo('tira');
    J.refuerzo('pala');
    if (f === 3) {
      j.lento = false;
      j.lt = 0;
      j.lleno = false;
      J.robado = true;
      J.grande('Te ha quitado el tiempo', 1.8);
    }
  }
  /** En la fase 2 nunca faltan petardos: caen cerca, con aviso en el suelo. */
  repone(dt) {
    const J = this.J;
    if ((this.rep -= dt) > 0) return;
    this.rep = JEFE.repone;
    const hay = J.sueltos.filter((s) => s.tipo === 'petardo' && !s.no && hyp(s.p.x - J.jug.b.p.x, s.p.z - J.jug.b.p.z) < 16).length;
    for (let i = hay; i < JEFE.petardos; i++) {
      const [x, z] = J.w.hueco(Math.random, this.b.p.x, this.b.p.z, 11, 0.9);
      if (!J.w.libre(x, z, 0.9) || Math.max(Math.abs(x), Math.abs(z)) > 34) continue;
      J.avisa(v3(x, J.w.h(x, z), z), 0.9, () => {
        petardos(J, x, z);
        J.polvo(v3(x, J.w.h(x, z), z), 10);
      });
    }
  }
  /** Cardo le ha esquivado por los pelos: en la fase 3 vale por más tiempo lento. */
  casi() {
    const J = this.J,
      j = J.jug;
    if (j.esq) return;
    J.esquiva();
    if (this.fase === 3) j.suma(JEFE.regalo, true);
  }
  /** Salta cerca de Cardo, con aviso en el suelo. Es también su salida si se queda encajado o le pierde de vista. */
  salta() {
    const J = this.J,
      w = J.w,
      j = J.jug.b.p;
    for (let i = 0; i < 40; i++) {
      const a = rnd(6.2832),
        l = rnd(4.5, 7),
        x = j.x + Math.sin(a) * l,
        z = j.z + Math.cos(a) * l;
      if (Math.max(Math.abs(x), Math.abs(z)) > 33 || !w.libre(x, z, 1.1) || w.dist(x, z) > 60000) continue;
      const b = v3(x, w.h(x, z), z);
      this.arco = { a: this.b.p.clone(), b, t: 0 };
      this.hace = null;
      this.nada = 0;
      this.c.golpeA = 0;
      J.avisa(b, 1, () => {});
      ton(110, 0.6, 0.2, 'sawtooth', 220);
      return true;
    }
    return false;
  }
  vuela(dt) {
    const J = this.J,
      A = this.arco,
      p = this.b.p,
      c = this.c,
      j = J.jug.b.p,
      k = Math.min(1, (A.t += dt));
    p.lerpVectors(A.a, A.b, k);
    p.y += Math.sin(k * Math.PI) * 5;
    this.b.v.subVectors(A.b, A.a).setY(0);
    this.yaw += ang(this.yaw, Math.atan2(j.x - p.x, j.z - p.z)) * Math.min(1, dt * 7);
    c.aire = 1;
    c.p.copy(p);
    c.vel.copy(this.b.v);
    c.yaw = this.yaw;
    if (k < 1) return;
    this.arco = null;
    this.b.v.set(0, 0, 0);
    this.cd = Math.max(this.cd, 0.7);
    J.ono('¡PUM!', p, 'g');
    J.polvo(p, 30);
    J.sacude(0.6);
    S.boom(0.4);
    const d = hyp(j.x - p.x, j.z - p.z);
    if (d < JEFE.casi && J.jug.casi > 0) this.casi();
    else if (d < 2.2) J.pupa(1, p);
  }
  piensa(dt) {
    if (this.ko) return super.piensa(dt);
    if (this.arco) {
      this.inm -= dt;
      return this.vuela(dt);
    }
    const J = this.J,
      b = this.b,
      c = this.c,
      j = J.jug.b.p,
      dx = j.x - b.p.x,
      dz = j.z - b.p.z,
      d = hyp(dx, dz) || 0.01;
    this.inm -= dt;
    this.atur -= dt;
    this.cd -= dt;
    if (this.fase === 2) this.repone(dt);
    let wx = 0,
      wz = 0,
      vel = 0,
      mira = Math.atan2(dx, dz),
      ag = 7;
    const h = this.hace;
    if (h) {
      h.t += dt;
      if (h.k === 'embiste' && h.t > h.av) {
        wx = h.x;
        wz = h.z;
        vel = JEFE.embiste;
        ag = 14;
        mira = Math.atan2(h.x, h.z);
        if (!h.dio && d < JEFE.casi && J.jug.casi > 0) {
          h.dio = h.falla = true;
          this.casi();
        } else if (!h.dio && d < 1.7) {
          h.dio = true;
          J.pupa(1, b.p);
        }
        if (b.pared && b.pared.v > 6 && h.t > h.av + 0.15) {
          this.hace = null;
          this.atur = 1.3;
          this.cd = 1.8;
          J.sacude(0.6);
          J.ono('¡PUMBA!', b.p, 'g');
          J.polvo(b.p, 24);
          S.madera();
        } else if (h.t > h.av + (h.falla ? 0.6 : 0.95)) {
          /* si le han esquivado, tropieza: es el hueco para pegarle */
          if (h.falla) {
            this.atur = JEFE.tropieza;
            J.polvo(b.p, 14);
          }
          this.acaba();
        }
      } else {
        c.golpeA = Math.max(0.36, 1 - (h.t / h.av) * 0.64);
        if (h.k === 'embiste') {
          /* fija la dirección un poco antes de salir: se puede esquivar */
          if (h.t < h.av - 0.18) {
            h.x = dx / d;
            h.z = dz / d;
          }
        } else if (h.t >= h.av) {
          this[h.k](d);
          this.acaba();
        }
      }
    } else {
      c.golpeA = Math.max(0, c.golpeA - dt * 3);
      if (this.atur <= 0) {
        const ve = seVen(J.w, this.ojo(v3()), v3(j.x, j.y + 1.2, j.z));
        if (d > 9 || !ve || (this.fase > 1 && d > 5)) {
          /* baja por el mapa de distancias: rodea casas y árbol */
          if (J.w.baja(b.p.x, b.p.z, _q)) [wx, wz] = [_q.x, _q.z];
          else [wx, wz] = [dx / d, dz / d];
          vel = 3.6;
        } else if (this.fase === 1 && d < 6) {
          [wx, wz] = [-dx / d, -dz / d];
          vel = 2.6;
        }
        if (this.cd <= 0 && ve && J.vivo && !J.fin) this.elige(d);
        /* encajado, o sin verte un rato: salta */
        const quieto = vel > 0 && hyp(b.v.x, b.v.z) < 0.7;
        this.nada = quieto || !ve || d > 18 ? this.nada + dt : Math.max(0, this.nada - dt * 2);
        if (this.nada > JEFE.busca && !this.hace && !this.salta()) this.nada = 0;
      }
    }
    b.v.x = amor(b.v.x, wx * vel, ag, dt);
    b.v.z = amor(b.v.z, wz * vel, ag, dt);
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    this.yaw += ang(this.yaw, mira) * Math.min(1, dt * 7);
    c.p.copy(b.p);
    c.vel.copy(b.v);
    c.yaw = this.yaw;
    c.aire = amor(c.aire, 0, 12, dt);
    c.ojo.setRGB(14, this.fase === 3 ? 1 : 8, 0.4);
  }
  acaba() {
    this.hace = null;
    this.c.golpeA = 0;
    this.cd = JEFE.cadencia * (this.fase === 3 ? 0.7 : 1);
  }
  elige(d) {
    this.n++;
    const k = d < 3.6 ? 'barre' : this.fase === 1 ? 'lanza' : this.fase === 2 ? 'embiste' : this.n % 2 ? 'embiste' : 'lanza';
    this.hace = { k, t: 0, av: JEFE.aviso + (k === 'embiste' ? 0.2 : 0), x: 0, z: 1 };
    this.J.signo(this, '!');
    ton(k === 'embiste' ? 90 : 140, 0.4, 0.16, 'sawtooth', 60);
  }
  lanza() {
    const J = this.J,
      o = this.ojo(v3()),
      j = J.jug.b,
      n = this.fase === 1 && this.vida < 3 ? 3 : 1,
      a0 = Math.atan2(j.p.x - o.x, j.p.z - o.z),
      l = hyp(j.p.x - o.x, j.p.z - o.z) || 1;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - (n - 1) / 2) * 0.26;
      J.bala(
        'brasa',
        o,
        v3(Math.sin(a) * l, j.p.y + 1 - o.y, Math.cos(a) * l)
          .normalize()
          .multiplyScalar(JEFE.carbon),
        this,
        { carbon: 1 },
      );
    }
    S.petardo();
    J.destello(o, '#ff7a30', 60, 0.25);
  }
  barre(d) {
    const J = this.J,
      j = J.jug.b.p;
    J.ono('¡FUSS!', this.b.p, 'g');
    J.polvo(this.b.p, 20);
    J.sacude(0.3);
    if (d < JEFE.barrido + 1 && J.jug.casi > 0) return this.casi();
    const de = Math.abs(ang(this.yaw, Math.atan2(j.x - this.b.p.x, j.z - this.b.p.z)));
    if (d < JEFE.barrido && de < 1.3) J.pupa(1, this.b.p);
  }
}
const _q = v3();

export { JEFE, Krampus };
