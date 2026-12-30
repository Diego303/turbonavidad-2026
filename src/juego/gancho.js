/** Cuerda por Verlet: cuelga y ondea al volar, se tensa al tirar. Solo es dibujo: no decide nada. */
import * as T from 'three';
import { junto } from './mejoras.js';
import { OP, TAU, TI, amor, clamp, hyp, v3 } from '../nucleo/util.js';
import { Tanda, _c, _k, _m, _x, _y, _z, pinta } from '../actores/rig.js';
import { MAT } from '../mundo/materiales.js';
import { ESF } from '../mundo/geo.js';
import { ID, conId } from '../nucleo/render.js';
import { rayo } from '../mundo/fisica.js';
import { S } from '../nucleo/audio.js';

class Soga {
  constructor(J, n = 15) {
    this.J = J;
    this.n = n;
    this.p = null;
    this.t0 = 0;
    const cara = (x, y, z) => ((((Math.atan2(z, x) / TAU) * 2 + y * 2) % 1) + 1) % 1 < 0.5;
    this.tr = new Tanda(
      J.w,
      pinta(new T.CylinderGeometry(1, 1, 1, 8, 6, true).translate(0, 0.5, 0), (x, y, z) => (cara(x, y, z) ? '#ffe3ad' : '#c8975a')),
      MAT.cuerda,
      n,
      true,
    );
    this.nu = new Tanda(
      J.w,
      pinta(ESF(0.15, 8, 6), () => '#e0b06c'),
      MAT.cuerda,
      2,
      true,
    );
    for (const t of [this.tr, this.nu]) t.m.userData.comun = false;
  }
  quita() {
    this.p = null;
  }
  /** a: mano, b: punta, h: cuerda que sobra (1 = tensa). */
  pon(a, b, h) {
    const n = this.n,
      w = this.J.w,
      dt = clamp(TI.value - this.t0, 0, 1 / 30);
    this.t0 = TI.value;
    if (!this.p) {
      this.p = Array.from({ length: n + 1 }, (_, i) => v3().lerpVectors(a, b, i / n));
      this.v = this.p.map((q) => q.clone());
    }
    const P = this.p,
      V = this.v,
      L = (a.distanceTo(b) * h) / n;
    for (let i = 1; i < n; i++) {
      const q = P[i],
        o = V[i],
        x = q.x,
        y = q.y,
        z = q.z;
      q.x += (x - o.x) * 0.94;
      q.y += (y - o.y) * 0.94 - 26 * dt * dt;
      q.z += (z - o.z) * 0.94;
      o.set(x, y, z);
    }
    for (let k = 0; k < 14; k++) {
      P[0].copy(a);
      P[n].copy(b);
      for (let i = 0; i < n; i++) {
        const p = P[i],
          q = P[i + 1];
        _x.subVectors(q, p);
        const d = _x.length() || 0.001;
        _x.multiplyScalar(((d - L) / d) * 0.5);
        if (i) p.add(_x);
        if (i < n - 1) q.sub(_x);
      }
    }
    P[0].copy(a);
    P[n].copy(b);
    for (let i = 1; i < n; i++) P[i].y = Math.max(P[i].y, w.h(P[i].x, P[i].z) + 0.06);
    for (let i = 0; i < n; i++) {
      _y.subVectors(P[i + 1], P[i]);
      const d = _y.length() || 0.01;
      _y.multiplyScalar(1 / d);
      this.J.ejeY(P[i]);
      _m.scale(_z.set(0.08, d * 1.04, 0.08));
      this.tr.put(_m, '#fff');
    }
    for (const q of [P[0], P[n]]) {
      _m.makeTranslation(q.x, q.y, q.z);
      this.nu.put(_m, '#fff');
    }
  }
  z() {
    this.tr.z();
    this.nu.z();
  }
  f() {
    this.tr.f();
    this.nu.f();
  }
}
/**
 * Gancho de cuerda. Una sola regla: lo que pesa menos que Cardo viene; a lo que pesa más, va él.
 * `est`: libre → sale → trae | lleva | vuelve → libre
 */
const GANCHO = { alcance: 13, vel: 58, tira: 23, lleva: 27, recarga: 0.65, cono: 0.2, impulso: 0.4, aturde: 0.95 };
class Gancho {
  constructor(J) {
    this.J = J;
    this.est = 'libre';
    this.cd = 0;
    this.tp = v3();
    this.ta = v3();
    this.tv = v3();
    this.q = null;
    this.al = GANCHO.alcance + 4 * (J.m.larga || 0) + (J.m.barco ? 6 : 0);
    this.soga = new Soga(J);
    this.rec = null;
    /* tres flechas que dicen hacia dónde va a tirar */
    const s = new T.Shape();
    [
      [-0.34, -0.2],
      [0, 0.14],
      [0.34, -0.2],
      [0.34, 0.04],
      [0, 0.38],
      [-0.34, 0.04],
    ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    this.fl = new Tanda(
      J.w,
      pinta(new T.ShapeGeometry(s).rotateX(Math.PI / 2), () => '#fff'),
      new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, side: T.DoubleSide, toneMapped: false }),
      3,
      false,
    );
    this.fl.m.renderOrder = 9;
    conId(this.fl.m.material, ID.luz);
    this.fl.m.userData.comun = false;
  }
  get listo() {
    return this.est === 'libre' && this.cd <= 0;
  }
  /** Lo más centrado que haya delante, a la vista y a tiro. Si no hay nada suelto, la pared. */
  busca(o, f) {
    const J = this.J;
    let me = null,
      mm = 9;
    const mira = (p, r, x) => {
      const a = p.x - o.x,
        b = p.z - o.z,
        l = hyp(a, b);
      if (l < 1.3 || l > this.al) return;
      const c = Math.acos(clamp((a * f.x + b * f.z) / l, -1, 1)),
        lim = GANCHO.cono * (OP.ayuda ?? 1) + Math.atan2(r, l);
      if (c > lim) return;
      const n = c / lim + l * 0.03 + (x.peor || 0);
      if (n >= mm) return;
      const d = v3(a, p.y - o.y, b),
        L = d.length(),
        q = rayo(J.w, o, d.multiplyScalar(1 / L), Math.max(0.1, L - 0.35), x.col);
      if (q && q.c && !q.c.torre) return;
      if (q && !q.c && L - q.d > 0.8) return;
      mm = n;
      me = { ...x, l };
    };
    for (const m of J.malos)
      if (!m.ko)
        mira(_x.set(m.b.p.x, m.b.p.y + 1, m.b.p.z).clone(), 0.5, {
          t: 'malo',
          o: m,
          pesa: m.pesa && !(J.m.plomo && m.tipo === 'bruto'),
          p: () => _y.set(m.b.p.x, m.b.p.y + 1, m.b.p.z),
        });
    for (const s of J.sueltos)
      if (!s.no && !s.mov)
        mira(v3(s.p.x, s.p.y + 0.5, s.p.z), s.r, { t: 'suelto', o: s, col: s.col, peor: 0.15, p: () => _y.set(s.p.x, s.p.y + 0.5, s.p.z) });
    /* a lo que está muy arriba o muy abajo no se llega volando en llano */
    for (const v of J.vivos)
      if (v.viva && Math.abs(v.p.y - o.y) < 2.5) mira(v.p, v.r * 0.8, { t: 'vivo', o: v, col: v.col, pesa: true, p: () => v.p });
    /* argollas para subir: se ven desde abajo y no hay nada que las tape */
    for (const q of J.anclas) {
      const a = q.p.x - o.x,
        b = q.p.z - o.z,
        l = hyp(a, b),
        c = Math.acos(clamp((a * f.x + b * f.z) / (l || 1), -1, 1)),
        lim = GANCHO.cono * 1.6 * (OP.ayuda ?? 1) + Math.atan2(0.6, l);
      if (l < 1.3 || l > this.al || c > lim || Math.abs(q.p.y - o.y) > 6.5 || !q.mira()) continue;
      const n = c / lim + l * 0.03 + 0.1;
      if (n < mm) {
        mm = n;
        me = { t: 'ancla', o: q, pesa: true, p: () => q.p, l };
      }
    }
    if (!J.lanza) for (const s of J.sueltas) if (!s.vac && !s.f) mira(s.p, 0.4, { t: 'arma', o: s, peor: 0.1, p: () => s.p });
    if (J.bast < J.bastM) for (const c of J.clav) mira(c.p, 0.3, { t: 'baston', o: c, peor: 0.35, p: () => c.p });
    if (J.carta) mira(J.carta.p, 0.5, { t: 'carta', o: J.carta, p: () => J.carta.p });
    if (me) return me;
    const q = rayo(J.w, o, f, this.al);
    if (!q || !q.c || q.d < 1.6) return null;
    const p = o.clone().addScaledVector(f, q.d - 0.1);
    return { t: 'pared', o: q.c, pesa: true, p: () => p, l: q.d };
  }
  lanza(o, f) {
    if (!this.listo) return false;
    const J = this.J;
    this.q = this.busca(o, f);
    this.fin = this.q ? null : o.clone().addScaledVector(f, this.al);
    this.est = 'sale';
    this.rec = null;
    this.soga.quita();
    this.tp.copy(o);
    this.ta.copy(o);
    this.t = 0;
    S.gancho();
    J.jug.atT = J.jug.atD = 0.3;
    J.usado('gancho');
    return true;
  }
  suelta(cd = GANCHO.recarga) {
    if (this.est !== 'vuelve') this.rec = { p: this.tp.clone(), t: 0.16 };
    this.est = 'libre';
    this.cd = cd * this.J.kGan * (this.J.m.resorte ? 0.6 : 1) * (this.J.m.barco ? 1.6 : 1);
    this.q = null;
    this.J.jug.tir = null;
  }
  /** ¿Sigue existiendo lo enganchado? */
  vale() {
    const { t, o } = this.q;
    return t === 'malo'
      ? !o.ko
      : t === 'suelto'
        ? !o.no
        : t === 'arma'
          ? !o.f
          : t === 'vivo'
            ? o.viva
            : t === 'baston'
              ? !o.f
              : t === 'carta'
                ? this.J.carta === o
                : true;
  }
  /** dj: tiempo de Cardo, para que el gancho no se arrastre durante el tiempo lento. */
  paso(dt, dj) {
    const J = this.J,
      j = J.jug,
      b = j.b;
    this.cd -= dj;
    this.ta.copy(this.tp);
    if (this.est === 'libre') return;
    this.t += dj;
    const o = _c.set(b.p.x, b.p.y + 1, b.p.z).clone();
    if (this.est === 'sale') {
      const q = this.q && this.vale() ? this.q.p().clone() : this.fin || (this.fin = this.tp.clone()),
        d = q.clone().sub(this.tp),
        l = d.length(),
        s = GANCHO.vel * dj;
      if (l > s) {
        this.tp.addScaledVector(d, s / l);
        return;
      }
      this.tp.copy(q);
      if (!this.q || !this.vale()) {
        this.est = 'vuelve';
        S.tic();
        return;
      }
      this.agarra(o);
      return;
    }
    if (this.est === 'vuelve') {
      const d = o.sub(this.tp),
        l = d.length(),
        s = GANCHO.vel * dj;
      if (l < s) return this.suelta(0.25);
      this.tp.addScaledVector(d, s / l);
      return;
    }
    if (!this.vale() || this.t > 1) {
      if (this.q.t === 'malo') this.q.o.tirado = 0;
      return this.suelta();
    }
    const p = this.q.p();
    this.tp.copy(p);
    if (this.est === 'trae') {
      const m = this.q.o,
        dx = b.p.x - p.x,
        dz = b.p.z - p.z,
        l = hyp(dx, dz) || 0.01,
        k = dj / dt;
      if (this.q.t === 'malo') {
        if (l < 1.55 || (this.t > 0.18 && m.b.pared && m.b.pared.v > 6)) {
          m.tirado = 0;
          m.atur = GANCHO.aturde;
          m.b.v.multiplyScalar(0.08);
          if (!junto(J.m, 'pesca')) m.alerta(false);
          J.polvo(m.b.p, 8);
          return this.suelta();
        }
        m.tirado = 0.1;
        m.b.v.x = (dx / l) * GANCHO.tira * k;
        m.b.v.z = (dz / l) * GANCHO.tira * k;
        J.w.ras.pon(m.b.p.x, m.b.p.z, 0.6, 0.6, 0, 0.8);
        for (const e of J.malos)
          if (e !== m && !e.ko && e.tipo !== 'vigia' && hyp(e.b.p.x - m.b.p.x, e.b.p.z - m.b.p.z) < 0.95) {
            e.cae(v3(dx / l, 0, dz / l), 9, 3.4, 'domino', 0);
            J.sacude(0.2);
          }
      } else {
        const q = this.q.t === 'carta' ? m.p : m.p,
          s = Math.min(l, 21 * dj);
        q.x += (dx / l) * s;
        q.z += (dz / l) * s;
        q.y = amor(q.y, b.p.y + 0.9, 10, dj);
        if (this.q.t === 'arma') {
          m.q = 0;
          m.v.set(0, 0, 0);
          m.t = Math.max(m.t, 0.2);
        }
        if (l < 1.2) return this.suelta(0.2);
      }
    } else {
      const dx = p.x - b.p.x,
        dz = p.z - b.p.z,
        l = hyp(dx, dz) || 0.01,
        tope = this.q.t === 'malo' ? 1.5 : this.q.t === 'vivo' ? this.q.o.r + 0.4 : 0.75;
      if (l < tope || (this.t > 0.12 && b.pared && b.pared.v > 9)) {
        if (this.q.t === 'malo') {
          this.q.o.atur = Math.max(this.q.o.atur, 0.6);
          this.q.o.gA = 0;
          this.q.o.c.golpeA = 0;
        }
        j.vuelo = GANCHO.impulso;
        b.v.x *= 0.3;
        b.v.z *= 0.3;
        J.polvo(b.p, 12);
        J.sacude(0.12);
        return this.suelta();
      }
      j.tir = { x: dx / l, z: dz / l, y: J.w.piso(b.p.x, b.p.z, b.p.y) + 0.75 * Math.min(1, l / 3) };
    }
  }
  /** La punta ha llegado: decide quién se mueve. */
  agarra(o) {
    const J = this.J,
      q = this.q,
      p = this.tp;
    this.t = 0;
    S.engancha(q.pesa);
    J.chispa(p, 7, [5, 4, 1]);
    J.ono(q.pesa ? '¡TOC!' : '¡ZIP!', p, 'p');
    const dir = v3(o.x - p.x, 0, o.z - p.z),
      l = dir.length() || 1;
    dir.multiplyScalar(1 / l);
    if (q.t === 'ancla') {
      const b = J.jug.b,
        a = b.p.clone(),
        d = q.o.sube.clone();
      J.jug.dash = 0;
      J.jug.arco = { a, b: d, t: 0, T: Math.max(0.22, a.distanceTo(d) / GANCHO.lleva) };
      return this.suelta(0.45);
    }
    if (q.t === 'malo') J.mis.engancha?.(J, q.o);
    if (q.pesa) {
      this.est = 'lleva';
      J.jug.dash = 0;
      return;
    }
    this.est = 'trae';
    if (q.t === 'malo') {
      const m = q.o;
      m.ap = 0;
      m.gA = 0;
      m.c.golpeA = 0;
      m.c.boca = null;
      if (m.tipo === 'vigia') {
        m.cae(dir, 11, 3, 'torre', 1);
        return this.suelta();
      }
      if (m.b.suelo) m.b.v.y = 3;
      m.tirado = 0.1;
    }
    if (q.t === 'suelto') {
      const s = q.o;
      if (s.tipo === 'petardo') {
        J.lanzaPetardo(s, dir, Math.min(17, 5 + l * 1.25));
        s.t = 2.2;
        s.trae = true;
      } else {
        if (s.col) J.w.saca(s.col);
        s.col = null;
        s.mov = true;
        const T0 = 0.42;
        s.v.set((dir.x * Math.max(0.2, l - 1.1)) / T0, 20 * T0 * 0.5 + (J.jug.b.p.y - s.p.y) / T0, (dir.z * Math.max(0.2, l - 1.1)) / T0);
        if (s.sobre && !s.sobre.no) {
          s.sobre.mov = true;
          J.w.saca(s.sobre.col);
        }
      }
      return this.suelta();
    }
    if (q.t === 'baston') {
      for (const c of J.clav)
        if (hyp(c.p.x - p.x, c.p.z - p.z) < 3) {
          c.e = null;
          c.t = 99;
        }
      return this.suelta(0.25);
    }
  }
  /** Flechas de aviso y cuerda. `ver`: hay que enseñar la ayuda de puntería. */
  dibuja(o, f, ver) {
    const J = this.J,
      a = J.jug.c.j[5],
      so = this.soga;
    so.z();
    this.fl.z();
    const punta = (b, h) => {
      so.pon(a, b, h);
      _y.subVectors(b, a).normalize();
      J.ejeY(b);
      J.tropa.t.baston.put(_m, '#fff');
    };
    if (this.rec) {
      const d = clamp(TI.value - (this.rt || TI.value), 0, 0.05);
      if ((this.rec.t -= d) <= 0) {
        this.rec = null;
        so.quita();
      } else punta(_c.lerpVectors(a, this.rec.p, this.rec.t / 0.16).clone(), 1.25);
    }
    this.rt = TI.value;
    this.tv.lerpVectors(this.ta, this.tp, J.al ?? 1);
    if (this.est !== 'libre') punta(this.tv, this.est === 'sale' ? 1.1 : this.est === 'vuelve' ? 1.2 : 1.005);
    else if (ver && this.cd <= 0) {
      const q = this.busca(o, f);
      this.ve = q;
      if (q && q.t !== 'pared') {
        const p = q.p().clone(),
          dx = p.x - o.x,
          dz = p.z - o.z,
          l = hyp(dx, dz),
          a = Math.atan2(dx, dz) + (q.pesa ? Math.PI : 0),
          k = (TI.value * 2.2) % 1;
        for (let i = 0; i < 3; i++) {
          const u = q.pesa ? i + k : 3 - i - k,
            d = l - 0.9 - (3 - u) * 0.42;
          if (d < 0.8) continue;
          const x = o.x + (dx / l) * d,
            z = o.z + (dz / l) * d;
          _m.makeRotationY(a)
            .scale(_z.setScalar(1.15))
            .setPosition(x, J.w.piso(x, z, o.y) + 0.25, z);
          this.fl.put(_m, _k.set(q.pesa ? '#ff6a10' : '#12c85e').multiplyScalar(2.8));
        }
      }
    }
    so.f();
    this.fl.f();
  }
}

export { GANCHO, Gancho, Soga };
