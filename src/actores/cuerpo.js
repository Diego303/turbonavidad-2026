/** Animación procedural (IK de dos huesos) y muñecos de trapo por Verlet. Sin clips: todo sale de la velocidad. */
import * as T from 'three';
import { FORMAS } from './trajes.js';
import './trajes-especiales.js';
import { HUESOS, _a, _b, _x, _y, _z } from './rig.js';
import { G, TAU, TI, amor, clamp, hyp, lerp, rnd, suave, v3 } from '../nucleo/util.js';
import { base, tapa } from '../mundo/fisica.js';
/** Altura del suelo bajo cada punto de un cuerpo caído, en el paso en curso. */
const SUELO = new Float64Array(15);

/* rodilla/codo: dos huesos hacia un objetivo */
function ik(a, t, l1, l2, pista, m) {
  _a.subVectors(t, a);
  let d = _a.length();
  const L = l1 + l2 - 0.005;
  if (d > L) {
    t.copy(a).addScaledVector(_a, L / d);
    d = L;
  }
  _a.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _b.copy(pista).addScaledVector(_a, -pista.dot(_a)).normalize();
  m.copy(a).addScaledVector(_a, x).addScaledVector(_b, y);
}
/**
 * Gesto de lanzar; `e` va de 0 a 1. Lo lanzado sale de la mano en 0, así que el latigazo va lo primero: si antes cargara el brazo, llegaría
 * tarde. Devuelve cuánto manda el gesto sobre la postura y dónde va la mano: 0, atrás, y 1, delante. `sigue`: hay otro detrás y vuelve a cargar.
 */
const latigazo = (e, sigue) => (sigue ? [1, suave(0, 0.2, e) * (1 - suave(0.45, 0.95, e))] : [1 - suave(0.5, 1, e), suave(0, 0.2, e)]);
const HIELO = new T.Color(0.6, 1.15, 1.9);
class Cuerpo {
  constructor(o = {}) {
    this.j = Array.from({ length: 15 }, () => v3());
    this.p = v3();
    this.yaw = 0;
    this.giraC = 0;
    this.pitch = 0;
    this.fase = rnd(TAU);
    this.vel = v3();
    this.esc = o.esc || 1;
    this.jug = !!o.jug;
    /* traje y proporciones: solo dibujo */
    this.tipo = o.tipo || (o.jug ? 'cardo' : 'tira');
    this.f = FORMAS[this.tipo] || FORMAS.tira;
    const suya = this.f.posa;
    if (suya) this.posa = (dt, w) => suya(this, dt, w, ik);
    this.ojo = new T.Color(6, 0.5, 0.12);
    this.agacha = 0;
    this.aire = 0;
    this.inc = v3();
    this.at = 0;
    this.sigue = false;
    this.pata = 0;
    this.arma = o.arma || null;
    this.apunta = 0;
    /* posturas forzadas: `sentado`, dónde van los pies desde el cuerpo; `ma`, dónde van las manos en el mundo. Entran y salen poco a poco */
    this.sentado = this.ma = null;
    this.kS = this.kM = 0;
    this.sen = 0;
    this.boca = null;
    this.rag = null;
    this.jv = null;
    this.golpeA = 0;
    this.ult = v3();
    this.res = v3();
    this.tinte = null; // color que tiñe el traje entero
    this.ciego = false; // sin los ojos encendidos
    this.oculto = false; // no se le ve
  }
  /** Tiñe el traje: para distinguir a uno entre iguales. `n`: cuánto. */
  tinta(c, n = 0.55) {
    const k = new T.Color(c);
    this.tinte = new T.Color('#fff').lerp(k, n).multiplyScalar(1.25);
    this.f = { ...this.f, col: this.f.col.map((q) => new T.Color(q).lerp(k, n - 0.15)) };
  }
  /** Acusa un golpe: el cuerpo se dobla hacia (x, z) y vuelve. Solo se ve, no mueve a nadie. `k`: 1 es un golpe normal. `luz`: si se pone en blanco. */
  encaja(x, z, k = 1, luz = true) {
    const e = (this.enca ??= { x: 0, z: 0, k: 0, luz: false });
    e.x += x * k;
    e.z += z * k;
    e.k = k;
    e.luz ||= luz;
  }
  /** De hielo de pies a cabeza, o como estaba. */
  hiela(si) {
    if (si === !!this.antes) return;
    if (si) {
      this.antes = [this.tinte, this.f];
      this.tinte = HIELO;
      this.f = { ...this.f, col: this.f.col.map(() => HIELO) };
    } else {
      [this.tinte, this.f] = this.antes;
      this.antes = null;
    }
  }
  posa(dt, w) {
    const s = this.esc,
      F = this.f,
      sp = hyp(this.vel.x, this.vel.z),
      cy = Math.cos(this.yaw),
      sy = Math.sin(this.yaw),
      j = this.j;
    /* aceleración → inclinación con muelle: da peso */
    const ax = (this.vel.x - this.ult.x) / Math.max(dt, 0.004),
      az = (this.vel.z - this.ult.z) / Math.max(dt, 0.004);
    this.ult.copy(this.vel);
    this.inc.x = amor(this.inc.x, clamp(ax * 0.012, -0.35, 0.35) + this.vel.x * 0.017, 9, dt);
    this.inc.z = amor(this.inc.z, clamp(az * 0.012, -0.35, 0.35) + this.vel.z * 0.017, 9, dt);
    const fz = this.vel.x * sy + this.vel.z * cy,
      fx = this.vel.x * cy - this.vel.z * sy,
      zan = clamp(sp * 0.105, 0, 0.62) * s;
    this.fase += ((sp * dt) / (zan * 2 + 0.22)) * Math.PI * 0.92;
    const f = this.fase,
      mv = clamp(sp / 2.5, 0, 1) * (1 - this.aire),
      ag = this.agacha,
      al = (0.915 * F.alto - 0.42 * ag) * s + Math.abs(Math.sin(f)) * 0.05 * mv * s + Math.sin(TI.value * 2 + this.res.x) * 0.006;
    const L = (x, y, z, o) => o.set(this.p.x + x * cy + z * sy, this.p.y + y, this.p.z - x * sy + z * cy);
    const ix = this.inc.x,
      iz = this.inc.z;
    L(0, al - this.sen * 0.0, 0, j[0]);
    j[1].set(j[0].x + ix * 0.55 * s, j[0].y + (0.49 - 0.06 * ag) * s, j[0].z + iz * 0.55 * s);
    if (ag > 0.3) {
      j[1].x += sy * 0.18 * ag * (this.desl ? -1 : 1) * s;
      j[1].z += cy * 0.18 * ag * (this.desl ? -1 : 1) * s;
    }
    j[1].x += sy * F.enc * s;
    j[1].z += cy * F.enc * s;
    j[2].set(j[1].x + ix * 0.15 * s, j[1].y + (0.2 - F.enc * 0.35) * s, j[1].z + iz * 0.15 * s);
    j[2].x += sy * (0.03 + F.enc * 0.6) * s;
    j[2].z += cy * (0.03 + F.enc * 0.6) * s;
    const [lu, lv] = this.at > 0 ? latigazo(1 - this.at, this.sigue) : [0, 0],
      tw = Math.sin(f) * 0.16 * mv + lerp(-0.8, 0.6, lv) * lu + (this.apunta > 0 ? -0.5 * this.apunta : 0),
      ct = Math.cos(this.yaw + tw),
      st = Math.sin(this.yaw + tw);
    for (const [i, k] of [
      [3, -1],
      [6, 1],
    ])
      j[i].set(j[1].x + ct * 0.2 * F.hom * k * s, j[1].y - 0.055 * s, j[1].z - st * 0.2 * F.hom * k * s);
    const hw = Math.sin(f) * -0.1 * mv,
      ch = Math.cos(this.yaw + hw),
      sh = Math.sin(this.yaw + hw);
    for (const [i, k] of [
      [9, -1],
      [12, 1],
    ])
      j[i].set(j[0].x + ch * 0.1 * F.cad * k * s, j[0].y - 0.03 * s, j[0].z - sh * 0.1 * F.cad * k * s);
    const dx = sp > 0.3 ? fx / sp : 0,
      dz = sp > 0.3 ? fz / sp : 1,
      del = _z.set(sy, 0, cy).clone();
    this.kS = amor(this.kS, this.sentado ? 1 : 0, 14, dt);
    this.kM = amor(this.kM, this.ma ? 1 : 0, 18, dt);
    this.uS = this.sentado || this.uS;
    this.uM = this.ma || this.uM;
    for (const [h, r, t, k, o] of [
      [9, 10, 11, -1, 0],
      [12, 13, 14, 1, Math.PI],
    ]) {
      const q = f + o,
        av = Math.sin(q) * zan * mv,
        le = Math.max(0, Math.cos(q)) * (0.1 + zan * 0.42) * mv;
      let lx = k * (0.105 * F.cad + F.pie * (1 - mv) + 0.05 * ag) * s + dx * av,
        ly = 0.09 * s + le,
        lz = dz * av + (1 - mv) * k * 0.05 * s;
      if (this.aire > 0) {
        const a = this.aire;
        lx = lerp(lx, k * 0.13 * s, a);
        ly = lerp(ly, (k > 0 ? 0.36 : 0.2) * s + clamp(-this.vel.y * 0.012, -0.1, 0.12), a);
        lz = lerp(lz, (k > 0 ? 0.22 : -0.24) * s, a);
      }
      if (this.desl) {
        lz = k > 0 ? 0.72 * s : 0.42 * s;
        ly = k > 0 ? 0.14 * s : 0.2 * s;
        lx = k * 0.14 * s;
      }
      if (this.pata > 0 && k > 0) {
        const e = Math.sin(clamp(this.pata, 0, 1) * Math.PI);
        lz = lerp(lz, 0.92 * s, e);
        ly = lerp(ly, 1.02 * s, e);
        lx = lerp(lx, 0.05 * s, e);
      }
      L(lx, ly, lz, j[t]);
      if (this.kS > 0.01) j[t].lerp(L(...this.uS[k > 0 ? 1 : 0], _a), this.kS);
      else if (!this.aire && w && mv < 0.5 && !this.desl) {
        const g = w.h(j[t].x, j[t].z) + 0.09 * s;
        if (Math.abs(g - this.p.y) < 0.35) j[t].y = Math.max(j[t].y, g);
      }
      ik(
        j[h],
        j[t],
        0.45 * F.alto * s,
        0.45 * F.alto * s,
        _x
          .copy(del)
          .addScaledVector(_y.set(cy, 0, -sy), k * (0.14 + F.pie * 4 * (1 - mv)))
          .clone(),
        j[r],
      );
    }
    for (const [h, r, t, k] of [
      [3, 4, 5, -1],
      [6, 7, 8, 1],
    ]) {
      const q = f + (k > 0 ? 0 : Math.PI);
      let hx = k * 0.3 * s,
        hy = (0.92 - 0.34 * ag) * s + Math.max(0, Math.sin(q)) * 0.24 * mv * s,
        hz = (Math.sin(q) * 0.4 * mv + 0.1) * s;
      if (mv > 0.4) hx = k * (0.27 - 0.05 * Math.sin(q)) * s;
      /* con más hombro o más barriga, las manos se abren */
      hx += k * 0.2 * (F.hom - 1) * s;
      hy += 0.93 * (F.alto - 1) * s;
      if (this.aire > 0) {
        hx = lerp(hx, k * 0.52 * s, this.aire);
        hy = lerp(hy, 1.3 * s, this.aire);
        hz = lerp(hz, 0.05 * s, this.aire);
      }
      const a = this.apunta;
      if (a > 0) {
        const e = Math.sin(this.pitch) * 0.4;
        if (k > 0) {
          hx = lerp(hx, 0.13 * s, a);
          hy = lerp(hy, (1.26 + e * 0.5 + 0.93 * (F.alto - 1)) * s, a);
          hz = lerp(hz, 0.26 * s, a);
        } else {
          hx = lerp(hx, 0.06 * s, a);
          hy = lerp(hy, (1.24 + e + 0.93 * (F.alto - 1)) * s, a);
          hz = lerp(hz, 0.52 * s, a);
        }
      }
      if (lu > 0 && k > 0) {
        hx = lerp(hx, lerp(0.34, 0.02, lv) * s, lu);
        hy = lerp(hy, lerp(1.72, 1.12, lv) * s, lu);
        hz = lerp(hz, lerp(-0.38, 0.72, lv) * s, lu);
      }
      if (this.golpeA > 0 && k > 0) {
        const e = 1 - this.golpeA,
          v = suave(0.45, 0.75, e);
        hx = lerp(0.5 * s, -0.25 * s, v);
        hy = lerp(1.75 * s, 0.8 * s, v);
        hz = lerp(-0.1 * s, 0.75 * s, v);
      }
      L(hx, hy, hz, j[t]);
      j[t].x += ix * 0.4 * s;
      j[t].z += iz * 0.4 * s;
      if (this.kM > 0.01) j[t].lerp(this.uM[k > 0 ? 1 : 0], this.kM);
      ik(
        j[h],
        j[t],
        0.29 * F.bra * s,
        0.28 * F.bra * s,
        _x
          .set(-sy, -0.75, -cy)
          .addScaledVector(_y.set(cy, 0, -sy), k * 0.7)
          .clone(),
        j[r],
      );
    }
  }
  /* cae como un muñeco: verlet con palos */
  suelta(dir, f, arriba = 3, pt = 1) {
    /* `jv`: las articulaciones tal como se dibujan, entre dos pasos de la caída */
    this.jv = this.j.map((p) => p.clone());
    this.rag = {
      v: this.j.map((p) => p.clone()),
      a: this.j.map((p) => p.clone()),
      L: HUESOS.map(([a, b]) => this.j[a].distanceTo(this.j[b])),
      t: 0,
    };
    const d = 1 / 60;
    for (let i = 0; i < 15; i++) {
      const k = i === pt ? 1.5 : i < 9 ? 1 : 0.62,
        q = this.rag.v[i];
      q.x -= (this.vel.x * 0.7 + dir.x * f * k + rnd(-0.8, 0.8)) * d;
      q.y -= (arriba * k + rnd(-0.5, 0.9)) * d;
      q.z -= (this.vel.z * 0.7 + dir.z * f * k + rnd(-0.8, 0.8)) * d;
    }
  }
  verlet(w, dt) {
    const r = this.rag;
    r.t += dt;
    r.ac = (r.ac || 0) + dt;
    if (r.t > 4.5) {
      this.jv = null;
      return;
    }
    /* una explosión puede volver a mover a quien ya estaba quieto */
    this.jv ||= this.j.map((p) => p.clone());
    let n = 0;
    while (r.ac >= 1 / 60 && n++ < 3) {
      r.ac -= 1 / 60;
      const j = this.j,
        v = r.v;
      j.forEach((p, i) => r.a[i].copy(p));
      for (let i = 0; i < 15; i++) {
        const a = j[i],
          b = v[i],
          x = a.x,
          y = a.y,
          z = a.z;
        a.x += (x - b.x) * 0.992;
        a.y += (y - b.y) * 0.992 - (22 / 3600) * (w.g ?? 1);
        a.z += (z - b.z) * 0.992;
        b.set(x, y, z);
      }
      for (let it = 0; it < 5; it++) {
        HUESOS.forEach(([a, b], i) => {
          const p = j[a],
            q = j[b],
            x = q.x - p.x,
            y = q.y - p.y,
            z = q.z - p.z,
            d = Math.sqrt(x * x + y * y + z * z) || 0.001,
            e = ((d - r.L[i]) / d) * 0.5;
          p.x += x * e;
          p.y += y * e;
          p.z += z * e;
          q.x -= x * e;
          q.y -= y * e;
          q.z -= z * e;
        });
        for (const [a, b, m] of [
          [9, 11, 0.4],
          [12, 14, 0.4],
          [3, 5, 0.25],
          [6, 8, 0.25],
          [0, 2, 0.6],
          [10, 13, 0.12],
        ]) {
          const p = j[a],
            q = j[b],
            d = p.distanceTo(q);
          if (d < m * this.esc && d > 0.001) {
            const e = ((d - m * this.esc) / d) * 0.5;
            _a.subVectors(q, p).multiplyScalar(e);
            p.add(_a);
            q.sub(_a);
          }
        }
        for (let i = 0; i < 15; i++) {
          const p = j[i];
          /* entre vuelta y vuelta casi no se mueve: el suelo se mira una vez por paso */
          if (!it) SUELO[i] = w.h(p.x, p.z) + (i === 2 ? 0.13 : i < 2 ? 0.12 : 0.06);
          const y = SUELO[i];
          if (p.y < y) {
            if (!it && i === 0 && v[i].y - p.y > 0.09 && G.J) G.J.polvo(p, 5);
            p.y = y;
            v[i].x = lerp(v[i].x, p.x, 0.34);
            v[i].z = lerp(v[i].z, p.z, 0.34);
          }
        }
      }
      if (r.t < 2.4)
        for (const i of [0, 1, 2, 11, 14]) {
          const p = j[i];
          w.cerca(p.x, p.z, 0.2, (c) => {
            if (c.dos || c.baranda || (!c.inc && p.y < c.y0)) return;
            let nx,
              nz,
              d,
              y1 = c.y1;
            if (c.t === 'c') {
              const a = p.x - c.x,
                e = p.z - c.z;
              d = hyp(a, e) || 0.01;
              if (d > c.r + 0.12) return;
              nx = a / d;
              nz = e / d;
              d = c.r + 0.12 - d;
            } else {
              const a = p.x - c.x,
                e = p.z - c.z,
                lx = a * c.c - e * c.s,
                lz = a * c.s + e * c.c,
                ix = c.hx + 0.12 - Math.abs(lx),
                iz = c.hz + 0.12 - Math.abs(lz);
              if (ix < 0 || iz < 0) return;
              if (c.inc) {
                y1 = tapa(c, lx, lz);
                if (p.y < base(c, lz)) return;
              }
              if (p.y > y1 - 0.3) {
                if (p.y < y1 + 0.1) p.y = y1 + 0.1;
                return;
              }
              if (ix < iz) {
                nx = Math.sign(lx) * c.c;
                nz = -Math.sign(lx) * c.s;
                d = ix;
              } else {
                nx = Math.sign(lz) * c.s;
                nz = Math.sign(lz) * c.c;
                d = iz;
              }
            }
            if (p.y > y1) return;
            p.x += nx * d;
            p.z += nz * d;
          });
        }
    }
    const k = clamp(r.ac * 60, 0, 1);
    for (let i = 0; i < 15; i++) this.jv[i].lerpVectors(r.a[i], this.j[i], k);
  }
}

export { Cuerpo };
