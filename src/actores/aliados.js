/**
 * Caídos que se levantan y pelean por Cardo un rato (Máscara de Krampus). No son `Malo`: los guardias no los ven ni les pegan.
 * Van a por el más cercano en línea recta y golpean de cerca. Se tiñen de verde, el color de Cardo, para no confundirlos.
 */
import { Cuerpo } from './cuerpo.js';
import { S, rui } from '../nucleo/audio.js';
import { TIPOS } from './enemigo.js';
import { amor, ang, hyp, rnd, v3 } from '../nucleo/util.js';
import { mueve } from '../mundo/fisica.js';

const ALI = { dura: 14, tope: 5, vel: 7.6, ve: 24, al: 1.9, golpe: 0.5, cada: 0.35, dano: 1.7, tarda: 0.7 };
const VERDE = '#35d06a';
class Aliados {
  constructor(ef) {
    this.ef = ef;
    this.J = ef.J;
    this.l = [];
    this.faltan = 0; // los que se están levantando
  }
  /** ¿Cabe otro? */
  get cabe() {
    return this.l.length + this.faltan < Math.min(ALI.tope, 1 + this.ef.rie.n('mascara'));
  }
  /** Se levanta el que acaba de caer. */
  levanta(m) {
    const J = this.J;
    this.faltan++;
    J.luego(ALI.tarda, () => {
      this.faltan--;
      const q = m.c.j[0];
      if (J.fin || !J.malos.includes(m)) return;
      const p = v3(q.x, J.w.piso(q.x, q.z, q.y + 0.5), q.z);
      if (!J.w.libre(p.x, p.z, 0.4)) return;
      J.rie.retira(m);
      const T = TIPOS[m.tipo],
        c = new Cuerpo({ esc: T.esc, tipo: m.tipo, arma: T.arma });
      c.tinta(VERDE);
      c.ojo.setRGB(0.5, 7, 1.4);
      c.p.copy(p);
      this.l.push({ c, b: { p, v: v3(), r: 0.36, h: 1.8, suelo: true }, a: p.clone(), t: ALI.dura, yaw: m.yaw, gA: 0, cd: 0.2, lado: 1 });
      (J.extras ??= []).push(c);
      J.polvo(p, 20, 1.4);
      J.ono('¡ARRIBA!', p, 'p');
      S.muelle();
    });
  }
  paso(dt) {
    const J = this.J,
      j = J.jug.b.p;
    for (const q of this.l) {
      const b = q.b,
        e = this.ef.cerca(b.p, ALI.ve, (m) => m.tipo !== 'vigia'),
        o = e ? e.b.p : j,
        x = o.x - b.p.x,
        z = o.z - b.p.z,
        d = hyp(x, z) || 0.01,
        al = e ? ALI.al * (e.jefe ? 1.4 : 1) : 3;
      q.t -= dt;
      q.cd -= dt;
      q.a.copy(b.p);
      let v = d > al * 0.8 ? ALI.vel : 0;
      if (q.gA > 0) {
        q.gA -= dt;
        v = 0;
        if (!q.da && q.gA < ALI.golpe * 0.4) {
          q.da = true;
          rui(0.12, 0.12, 900, 'bandpass', 2400);
          if (e && d < al + 0.4) this.ef.rie.sec(e, this.ef.rie.dano * ALI.dano, 'mascara');
        }
        if (q.gA <= 0) q.cd = ALI.cada;
      } else if (e && d < al && q.cd <= 0) {
        q.gA = ALI.golpe;
        q.da = false;
      }
      b.v.x = amor(b.v.x, (x / d) * v, 9, dt);
      b.v.z = amor(b.v.z, (z / d) * v, 9, dt);
      b.v.y -= 24 * dt;
      mueve(J.w, b, dt, { pega: 0.7 });
      /* contra una pared, la rodea */
      if (b.pared && b.pared.v > 1.2) {
        b.v.x += b.pared.z * q.lado * 4;
        b.v.z -= b.pared.x * q.lado * 4;
        if ((q.tope = (q.tope || 0) + dt) > 1) ((q.lado *= -1), (q.tope = 0));
      }
      q.yaw += ang(q.yaw, Math.atan2(x, z)) * Math.min(1, dt * 10);
      if (q.t > 0) continue;
      J.polvo(b.p, 26, 1.6);
      for (let i = 0; i < 5; i++)
        J.tr.pon(v3(b.p.x, b.p.y + 1, b.p.z), v3(rnd(-3, 3), rnd(2, 6), rnd(-3, 3)), [0.2, 0.14, 0.2], '#2f6b45', 3);
      J.extras = J.extras.filter((c) => c !== q.c);
    }
    if (this.l.some((q) => q.t <= 0)) this.l = this.l.filter((q) => q.t > 0);
  }
  dibuja(dt) {
    for (const { c, b, a, yaw, gA } of this.l) {
      c.p.lerpVectors(a, b.p, this.J.al);
      c.vel.copy(b.v);
      c.yaw = yaw;
      c.golpeA = Math.max(0, gA / ALI.golpe);
      c.posa(dt, this.J.w);
    }
  }
}

export { ALI, Aliados };
