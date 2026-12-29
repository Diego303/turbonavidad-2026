/**
 * Guardias con reglas propias, sobre la base de `Malo`:
 *   escudo    solo cae por detrás; el gancho le arranca el escudo          (desde el acto 2)
 *   cencerro  no pelea: huye, despierta a todos y pide refuerzos           (desde el acto 3)
 *   perro     sigue tus huellas; agachado no las dejas                     (acto 4)
 *   afin      el Afinador: no se le puede tumbar, solo atar con el gancho  (nivel 7)
 */
import { Krampus } from './krampus.js';
import { Malo } from './enemigo.js';
import { S, ton } from '../nucleo/audio.js';
import { TAU, amor, ang, hyp, rnd, v3 } from '../nucleo/util.js';
import { mueve } from '../mundo/fisica.js';
import { _c } from './rig.js';

/** Golpes que no miran por dónde vienen. */
const DE_LLENO = new Set(['boom', 'bola', 'sorpresa', 'domino', 'torre', 'pared', 'reno', 'trineo', 'caida', 'suelta', 'fuego', 'tacha']);
class Escudo extends Malo {
  constructor(...a) {
    super(...a);
    this.c.escudo = true;
  }
  /** ¿Para lo que llega en la dirección `d`? */
  tapa(d) {
    return this.c.escudo && this.atur <= 0 && !this.ko && Math.sin(this.yaw) * d.x + Math.cos(this.yaw) * d.z < -0.25;
  }
  piensa(dt) {
    if (this.tirado > 0 && this.c.escudo) {
      this.c.escudo = false;
      this.J.texto('Sin escudo', this.b.p);
      this.J.tr.pon(v3(this.b.p.x, this.b.p.y + 1.2, this.b.p.z), v3(rnd(-3, 3), 6, rnd(-3, 3)), [0.9, 1.3, 0.07], '#4a4c54', 5);
      S.golpe();
    }
    super.piensa(dt);
  }
  cae(dir, f, ar, como = '', pt) {
    if (!DE_LLENO.has(como) && this.tapa(dir)) {
      const J = this.J;
      S.rebota();
      S.golpe();
      J.chispa(this.ojo(v3()), 10);
      J.texto('Por detrás', this.b.p);
      this.b.v.x += dir.x * 5;
      this.b.v.z += dir.z * 5;
      if (this.est !== 'caza') this.alerta();
      return;
    }
    super.cae(dir, f, ar, como, pt);
    if (this.ko) this.c.escudo = false;
  }
}
class Cencerro extends Malo {
  constructor(...a) {
    super(...a);
    this.toque = 0.6;
    this.refuerzos = 2;
  }
  piensa(dt) {
    const J = this.J;
    super.piensa(dt);
    if (this.ko || this.est !== 'caza' || this.tirado > 0 || this.atur > 0) return;
    if ((this.toque -= dt) > 0) {
      this.c.golpeA = Math.max(0, this.toque - 3.4) * 1.6;
      return;
    }
    this.toque = 4;
    S.cascabel(1.4);
    ton(320, 0.7, 0.16, 'square', 250, 0, 0.5);
    J.ono('¡TOLÓN!', this.b.p, 'p');
    for (const m of J.malos) if (m !== this && !m.ko && m.b.p.distanceTo(this.b.p) < 26) m.alerta(false);
    if (this.refuerzos > 0) {
      this.refuerzos--;
      J.refuerzo();
    }
  }
  /** Se aleja de Cardo por donde pueda. */
  huida() {
    return huye(this, 13);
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
      if (!w.libre(X, Z, 0.4) || Math.abs(X) > 36 || Math.abs(Z) > 36) break;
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
class Perro extends Malo {
  constructor(...a) {
    super(...a);
    this.b.h = 1;
    this.c.posa = (dt) => posaPerro(this.c, dt);
    this.c.posa(0.016);
  }
  piensa(dt) {
    const J = this.J,
      p = this.b.p;
    if (!this.ko && this.est !== 'caza' && !(this.tirado > 0) && !J.oculto) {
      /* la huella más fresca que tenga a mano */
      let me = null;
      for (const q of J.rastro) if (J.t - q.t < 16 && hyp(q.x - p.x, q.z - p.z) < 5.5 && (!me || q.t > me.t)) me = q;
      if (me && me.t > (this.huella || -1)) {
        this.huella = me.t;
        if (this.est === 'ronda') {
          J.signo(this, '?');
          ton(420, 0.1, 0.08, 'sawtooth', 240);
        }
        this.est = 'sospecha';
        this.sus = v3(me.x, p.y, me.z);
        this.t = 0.6;
      }
    }
    super.piensa(dt);
  }
}
/** Cuatro patas con las mismas 15 articulaciones: los brazos son las patas de delante. */
function posaPerro(c, dt) {
  const s = c.esc,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    j = c.j,
    sp = hyp(c.vel.x, c.vel.z),
    mv = Math.min(1, sp / 2.5);
  c.fase += sp * dt * 2.1;
  const f = c.fase,
    bote = Math.abs(Math.sin(f)) * 0.12 * mv,
    muerde = c.golpeA > 0 ? Math.sin(c.golpeA * Math.PI) : 0,
    L = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s);
  L(0, 0.6 + bote - muerde * 0.1, -0.36, j[0]);
  L(0, 0.64 + bote * 0.6 + muerde * 0.2, 0.2 + muerde * 0.15, j[1]);
  L(0, 0.86 + bote * 0.4 + muerde * 0.12, 0.5 + muerde * 0.4, j[2]);
  for (const [h, r, t, k, z, o] of [
    [3, 4, 5, -1, 0.2, 0],
    [6, 7, 8, 1, 0.2, 0.5],
    [9, 10, 11, -1, -0.36, Math.PI],
    [12, 13, 14, 1, -0.36, Math.PI + 0.5],
  ]) {
    const a = Math.sin(f + o) * 0.36 * mv,
      le = Math.max(0, Math.cos(f + o)) * 0.2 * mv,
      del = z > 0 ? muerde : 0;
    L(k * 0.13, 0.55 + bote * 0.6 + del * 0.15, z, j[h]);
    L(k * 0.14, 0.07 + le + del * 0.45, z + a + del * 0.35, j[t]);
    L(k * 0.14, 0.32 + le * 0.5 + bote * 0.4 + del * 0.3, z + a * 0.45 + (z > 0 ? 0.05 : -0.1), j[r]);
  }
}
class Afinador extends Malo {
  constructor(...a) {
    super(...a);
    this.canta = 3;
    this.est = 'caza'; // no vigila: sin cono de visión
  }
  alerta() {
    this.est = 'caza';
  }
  piensa(dt) {
    const J = this.J,
      b = this.b,
      c = this.c,
      j = J.jug.b.p,
      d = hyp(j.x - b.p.x, j.z - b.p.z);
    if (this.tirado > 0) {
      this.cogido = true;
      return super.piensa(dt);
    }
    this.atur -= dt;
    if (this.cogido && !this.atado) {
      this.cogido = false;
      if (d < 3) {
        this.atado = true;
        J.ono('¡ZAS!', b.p);
        J.texto('Atado', b.p);
        J.cumple(0);
      }
    }
    let wx = 0,
      wz = 0,
      vel = 0;
    if (this.atado) {
      /* va a remolque: cuanto más se estira la cuerda, más corre */
      if (d > 2.3) {
        const q = (d < 5 && this.J.w.libre(b.p.x, b.p.z, 0.5)) || !J.w.baja(b.p.x, b.p.z, _c) ? null : _c;
        wx = q ? q.x : (j.x - b.p.x) / d;
        wz = q ? q.z : (j.z - b.p.z) / d;
        vel = Math.min(16, 3 + (d - 2.3) * 4);
      }
    } else if (this.atur <= 0) {
      const h = huye(this, 12);
      if (h) {
        [wx, wz] = h;
        vel = 6.3;
      }
    }
    /* cada poco hace sonar el diapasón: los guardias van a mirar */
    if (d < 20 && (this.canta -= dt) < 0) {
      this.canta = this.atado ? 7 : 5;
      ton(880, 1.4, 0.1, 'sine', 0, 0, 0.9);
      ton(1108, 1.4, 0.06, 'sine', 0, 0.02, 0.9);
      J.ono('diiing', b.p, 'p');
      J.oyen(b.p, 15, true);
    }
    b.v.x = amor(b.v.x, wx * vel, 9, dt);
    b.v.z = amor(b.v.z, wz * vel, 9, dt);
    b.v.y -= 24 * dt;
    mueve(J.w, b, dt, { pega: 0.7 });
    const mira = vel > 0.5 ? Math.atan2(wx, wz) : Math.atan2(j.x - b.p.x, j.z - b.p.z);
    this.yaw += ang(this.yaw, mira) * Math.min(1, dt * 9);
    c.aire = amor(c.aire, 0, 12, dt);
    c.p.copy(b.p);
    c.vel.copy(b.v);
    c.yaw = this.yaw;
  }
  /** Lo quieres vivo: los golpes solo lo aturden. */
  cae(dir, f = 9) {
    this.atur = 1.4;
    this.b.v.x += dir.x * Math.min(9, f);
    this.b.v.z += dir.z * Math.min(9, f);
    S.golpe();
    this.J.texto(this.atado ? 'Ya está atado' : 'Vivo: con el gancho', this.b.p);
  }
}
const CLASES = { krampus: Krampus, escudo: Escudo, cencerro: Cencerro, perro: Perro, afin: Afinador };
/** Crea un enemigo del tipo dado con la clase que le toca. */
const crea = (J, x, z, tipo, ruta = null) => new (CLASES[tipo] || Malo)(J, x, z, tipo, ruta);

export { crea, huye };
