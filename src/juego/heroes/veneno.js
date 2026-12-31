/**
 * El veneno de Skup. Va por dosis y se apaga solo: quien cae pasa la mitad de las suyas y quien aún aguanta solo contagia a los sanos.
 * Los charcos mantienen a quien los pisa con unas pocas dosis.
 */
import * as T from 'three';
import { calco } from '../../mundo/senales.js';
import { SIN_N } from '../../nucleo/render.js';
import { S } from '../../nucleo/audio.js';
import { TAU, TI, hyp, lerp, rnd, v3 } from '../../nucleo/util.js';

const VEN = {
  tope: 5,
  /** Daño por segundo de cada dosis, en múltiplos del base, y cada cuánto se nota. */
  d: 0.28,
  t: 5,
  cada: 0.5,
  /** Al caer: a cuántos pasa la mitad y hasta dónde. */
  salta: { n: 3, r: 5 },
  /** Con tantas dosis, tose cada tanto y contagia a un sano. */
  tose: { con: 3, cada: 2, r: 4 },
  /** Los objetos solo se activan con el que pasa cerca de Skup, y poco. */
  activa: { r: 8, a: 0.2 },
  charco: { pide: 3, en: 4, junto: 2.2, r: 2.3, t: 10, cada: 1.5, hasta: 3, tope: 3 },
};
const CERCA = Object.freeze({ n: 1, ya: [], a: VEN.activa.a }),
  VERDE = [1.3, 3.4, 0.25];
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  FS =
    SIN_N +
    `varying vec2 u;uniform float k,ti,s;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+s)*43758.5);}
void main(){vec2 q=(u-.5)*2.;float a=atan(q.y,q.x),d=length(q),b=(.88+.07*sin(a*5.+s)+.04*sin(a*9.-s*2.))*k;
if(d>b)discard;
vec3 c=d>b-.075?vec3(.13,.36,.02):d>b-.13?vec3(1.5,2.3,.5):sin(d*17.-ti*2.6+sin(a*3.+s)*1.3)>.55?vec3(.72,1.55,.1):vec3(.95,1.9,.16);
vec2 g=q*3.4,i=floor(g);float r=h1(i),f=fract(ti*(.35+.4*r)+r),l=length(fract(g)-.5-.2*vec2(cos(r*40.),sin(r*40.)));
if(r>.45&&d<b-.16&&l<.3*f)c=l>.3*f-.07?vec3(.13,.36,.02):vec3(1.7,2.4,.75);
gl_FragColor=vec4(c,1.);gN=vec4(.5,.5,1.,1.);}`;

class Veneno {
  constructor(J) {
    this.J = J;
    this.cae = []; // dónde han caído los últimos escupitajos
    this.ch = []; // charcos
    this.mallas = Array.from({ length: VEN.charco.tope }, (_, i) => {
      const m = new T.Mesh(
        calco(new T.RingGeometry(0, 1, 40, 5).rotateX(-Math.PI / 2)),
        new T.ShaderMaterial({ uniforms: { k: { value: 0 }, ti: TI, s: { value: i * 2.1 } }, vertexShader: VS, fragmentShader: FS }),
      );
      m.frustumCulled = m.visible = false;
      J.w.esc.add(m);
      return m;
    });
  }
  /** Mete dosis, sin pasar de `tope`. Las nuevas renuevan el tiempo de todas. */
  pon(m, n = 1, tope = VEN.tope) {
    if (m.ko || m.duerme || m.cubre?.()) return;
    const q = (m.ven ??= { n: 0, t: 0, s: VEN.cada, tos: VEN.tose.cada });
    q.n = Math.max(q.n, Math.min(tope, q.n + n));
    q.t = VEN.t;
  }
  de(m) {
    return m.ven?.n || 0;
  }
  /** Contagia al sano más cercano. */
  tose(m) {
    const J = this.J,
      e = J.rie.ef.cerca(m.b.p, VEN.tose.r, (q) => q !== m && !q.ven && !q.duerme);
    J.ono('cof', m.b.p, 'p');
    S.tos();
    this.nube(m.ojo(v3()), 5, 0.5);
    if (!e) return;
    this.pon(e, 1);
    this.hilo(m, e);
  }
  /** Al caer, la mitad de sus dosis pasa a los de al lado. */
  muere(m) {
    const q = m.ven,
      n = Math.floor((q?.n || 0) / 2);
    m.ven = null;
    if (!n) return;
    const l = this.J.malos
      .filter((e) => !e.ko && !e.duerme && e.b.p.distanceTo(m.b.p) < VEN.salta.r)
      .sort((a, b) => a.b.p.distanceTo(m.b.p) - b.b.p.distanceTo(m.b.p))
      .slice(0, VEN.salta.n);
    this.nube(m.ojo(v3()), 14, 1.1);
    for (const e of l) {
      this.pon(e, n);
      this.hilo(m, e);
    }
  }
  /** Un escupitajo más en el suelo, dé o no a alguien. Tres juntos hacen charco. */
  apunta(p) {
    const C = VEN.charco,
      t = this.J.t;
    this.cae = this.cae.filter((q) => t - q.t < C.en);
    this.cae.push({ p: p.clone(), t });
    const l = this.cae.filter((q) => q.p.distanceTo(p) < C.junto);
    if (l.length < C.pide) return;
    this.cae = this.cae.filter((q) => !l.includes(q));
    const m = v3();
    for (const q of l) m.addScaledVector(q.p, 1 / l.length);
    this.charco(m);
  }
  charco(p) {
    const C = VEN.charco,
      /* encima de otro, lo renueva */
      ya = this.ch.find((q) => q.p.distanceTo(p) < C.r * 0.7);
    if (ya) {
      ya.t = Math.min(ya.t, 0.4);
      return;
    }
    if (this.ch.length >= C.tope) this.ch.shift().m.visible = false;
    const m = this.mallas.find((q) => !this.ch.some((c) => c.m === q));
    m.geometry.posa(this.J.w, p.x, p.z, C.r, C.r, rnd(TAU), p.y);
    this.ch.push({ p: p.clone(), t: 0, en: new Map(), m });
    this.J.ono('¡CHOF!', p, 'p');
    S.plof();
  }
  paso(dt) {
    const { J } = this,
      r = J.rie,
      C = VEN.charco,
      j = J.jug.b.p;
    for (const c of this.ch) {
      c.t += dt;
      for (const m of J.malos) {
        if (m.ko || Math.abs(m.b.p.y - c.p.y) > 1.6 || hyp(m.b.p.x - c.p.x, m.b.p.z - c.p.z) > C.r) continue;
        if (J.t < (c.en.get(m) || 0)) continue;
        c.en.set(m, J.t + C.cada);
        this.pon(m, 1, C.hasta);
      }
    }
    if (this.ch.some((c) => c.t >= C.t))
      this.ch = this.ch.filter((c) => {
        if (c.t < C.t) return true;
        c.m.visible = false;
      });
    for (const m of J.malos) {
      const q = m.ven;
      if (!q || m.ko) continue;
      if ((q.t -= dt) <= 0) {
        m.ven = null;
        continue;
      }
      if (q.n >= VEN.tose.con && (q.tos -= dt) <= 0) {
        q.tos = VEN.tose.cada;
        this.tose(m);
      }
      if (Math.random() < dt * (1.5 + q.n)) {
        const p = m.ojo(v3());
        J.lz.pon(
          p.x + rnd(-0.35, 0.35),
          p.y + rnd(-0.8, 0.3),
          p.z + rnd(-0.35, 0.35),
          0,
          rnd(0.6, 1.5),
          0,
          rnd(0.4, 0.7),
          rnd(0.07, 0.15),
          VERDE,
          0.9,
          -1,
        );
      }
      if ((q.s -= dt) > 0) continue;
      q.s += VEN.cada;
      r.sec(m, r.dano * VEN.d * VEN.cada * q.n, 'veneno', m.b.p.distanceTo(j) < VEN.activa.r ? CERCA : undefined);
    }
  }
  /* ── lo que se ve ── */
  nube(p, n, k = 1) {
    for (let i = 0; i < n; i++)
      this.J.hu.pon(
        p.x + rnd(-0.3, 0.3) * k,
        p.y + rnd(-0.3, 0.2) * k,
        p.z + rnd(-0.3, 0.3) * k,
        rnd(-1.4, 1.4) * k,
        rnd(0.2, 1.4) * k,
        rnd(-1.4, 1.4) * k,
        rnd(0.4, 0.9),
        rnd(0.2, 0.5) * k,
        i % 3 ? [0.34, 0.62, 0.06] : [0.6, 0.86, 0.16],
        0.75,
        -0.2,
        1.5,
        0.2,
      );
  }
  /** Goterón que va de uno a otro. */
  hilo(a, b) {
    const p = a.ojo(v3()),
      q = b.ojo(v3());
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      this.J.lz.pon(
        lerp(p.x, q.x, k),
        lerp(p.y, q.y, k) + Math.sin(k * Math.PI) * 0.9,
        lerp(p.z, q.z, k),
        0,
        0,
        0,
        0.16 + 0.22 * k,
        0.17,
        VERDE,
        1,
      );
    }
  }
  dibuja() {
    const C = VEN.charco;
    for (const c of this.ch) {
      c.m.visible = true;
      /* se abre de golpe y al final se seca */
      c.m.material.uniforms.k.value = Math.min(1, 0.3 + c.t * 5, (C.t - c.t) * 1.4);
    }
  }
}

export { VEN, Veneno };
