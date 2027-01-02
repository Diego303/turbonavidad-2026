/**
 * Señales de Riesgo de Nieve en la escena: barras de vida, avisos en el suelo, cúpulas, el haz de la baliza, migas y hielo.
 * Solo dibuja: lee las marcas de `J.marcas`, lo que hacen los jefes y la cúpula abierta. Qué pasa y cuándo lo decide `Riesgo`.
 */
import * as T from 'three';
import { Tanda, _a, _k, _m, _x, _y, pinta } from '../actores/rig.js';
import { CAJA, CIL, Lote, M4 } from './geo.js';
import { MAT, brilla } from './materiales.js';
import { SIN_N, cam } from '../nucleo/render.js';
import { TI, amor, clamp } from '../nucleo/util.js';

const VS = 'varying vec2 u;varying vec3 q;void main(){u=uv;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
/* rojo que se llena: el borde dice hasta dónde llega y el relleno, cuánto falta.
   Borde y relleno van opacos y marcados como luz: mezclados con la nieve, el pase los deja en rosa o los toma por sombra */
const LUZ = 'gN=s>.5?vec4(.5,.5,1.,1.):vec4(0.);}',
  ROJO = 'gl_FragColor=b>.5?vec4(2.1,.13,.13,1.):f>.5?vec4(1.95,.5,.42,1.):vec4(1.05,.1,.06,.3);float s=max(b,f);' + LUZ,
  DISCO = 'varying vec2 u;uniform float k,g;void main(){float d=length(u-.5)*2.;float b=step(1.-g,d),f=step(d,k);' + ROJO,
  FRANJA = 'varying vec2 u;uniform float k;void main(){float b=step(.46,abs(u.x-.5)),f=step(1.-u.y,k);' + ROJO,
  /* azul mientras carga, verde llena, rojo si Cardo se ha salido */
  TONO = 'vec3 c=mix(vec3(.13,.64,2.4),vec3(.13,1.8,.53),step(1.,k));if(d<.5)c=vec3(2.1,.13,.13);',
  CERCO = 'uniform float k,d;void main(){' + TONO + 'gl_FragColor=vec4(c,1.);gN=vec4(.5,.5,1.,1.);}',
  CUPULA =
    'varying vec2 u;varying vec3 q;uniform float k,ti,d;void main(){vec2 g=vec2(u.x*90.,q.y*26.-ti*.8);float p=step(length(fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5),.17+.1*(1.-q.y));float a=p*.5*(gl_FrontFacing?0.:1.)*(1.-q.y*.75);' +
    TONO +
    'gl_FragColor=vec4(c,a);gN=vec4(0.);}',
  HAZ =
    'varying vec2 u;uniform float ti;uniform vec3 c;void main(){gl_FragColor=vec4(c,.34*(1.-u.y)*(.7+.3*sin(u.y*90.-ti*5.)));gN=vec4(0.);}';
const AZUL = new T.Vector3(0.3, 0.7, 1.8),
  VERDE = new T.Vector3(0.3, 1.8, 0.6);

/** Forma llana que se amolda al terreno: plana, se hundiría en cuanto el suelo sube. */
function calco(g) {
  const p = g.attributes.position,
    b = p.array.slice();
  return Object.assign(g, {
    posa(w, x, z, sx, sz = sx, yaw = 0, y = -99) {
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (let i = 0; i < p.count; i++) {
        const u = b[i * 3] * sx,
          v = b[i * 3 + 2] * sz,
          X = x + u * c + v * s,
          Z = z - u * s + v * c;
        p.setXYZ(i, X, Math.max(y, w.h(X, Z)) + 0.17, Z);
      }
      p.needsUpdate = true;
    },
  });
}
/* las formas se guardan de una etapa a otra */
const G = {};
const forma = (k, f) => (G[k] ??= f());
/** Puntas de hielo en corona: suben hasta el pecho y dejan ver a quién sujetan. */
const CARAMBANOS = () => {
  const L = new Lote();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + (i % 2) * 0.2,
      h = [1.25, 0.7, 0.95][i % 3],
      r = 0.5 + (i % 2) * 0.12;
    L.add(CIL(0.01, 0.17, h, 5), M4(Math.sin(a) * r, h * 0.42, Math.cos(a) * r, a, 0.22), '#fff');
  }
  return L.geo();
};
class Senales {
  constructor(rie) {
    this.rie = rie;
    const w = rie.J.w,
      barra = (orden) => {
        const t = new Tanda(
          w,
          forma('cuadro', () => pinta(new T.PlaneGeometry(1, 1), () => '#fff')),
          brilla('#fff', { vertexColors: true, depthTest: false }),
          60,
          false,
        );
        t.m.renderOrder = orden;
        return t;
      },
      capa = (g, uniforms, fs, orden) => {
        const m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            forceSinglePass: true,
            uniforms,
            vertexShader: VS,
            fragmentShader: SIN_N + fs,
          }),
        );
        m.userData.comun = !g.posa; // los calcos son de cada etapa
        m.frustumCulled = false;
        m.renderOrder = orden;
        m.visible = false;
        w.esc.add(m);
        return m;
      };
    this.marco = barra(10);
    this.lleno = barra(11);
    this.discos = Array.from({ length: 24 }, () =>
      capa(calco(new T.RingGeometry(0, 1, 40, 6).rotateX(-Math.PI / 2)), { k: { value: 0 }, g: { value: 0 } }, DISCO, 4),
    );
    this.iD = 0; // por qué disco se empieza a buscar
    this.franjas = Array.from({ length: 4 }, () =>
      capa(calco(new T.PlaneGeometry(1, 1, 2, 16).rotateX(-Math.PI / 2).translate(0, 0, 0.5)), { k: { value: 0 } }, FRANJA, 4),
    );
    const u = { k: { value: 0 }, ti: TI, d: { value: 1 } };
    this.cup = capa(
      forma('media', () => new T.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      u,
      CUPULA,
      5,
    );
    this.cerco = capa(calco(new T.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2)), u, CERCO, 4);
    this.radio = 0;
    const suelta = (k, g, n) =>
      new Tanda(
        w,
        forma(k, () => pinta(g(), () => '#fff')),
        MAT.jugL,
        n,
      );
    this.migas = suelta('miga', () => CAJA(0.26, 0.17, 0.22, 0.04).clone(), 24);
    this.hielo = suelta('hielo', CARAMBANOS, 24);
    /* en la tienda se ve todo: no hay baliza ni haz */
    const b = (rie.cosas.de('baliza')[0] || rie.cosas.tri).p;
    this.haz = capa(
      forma('haz', () => new T.CylinderGeometry(0.7, 0.7, 60, 14, 1, true)),
      { ti: TI, c: { value: AZUL } },
      HAZ,
      5,
    );
    this.haz.position.set(b.x, b.y + 33, b.z);
    this.haz.visible = rie.fase !== 'tienda';
    this.haz.frustumCulled = true;
  }
  dibuja(dt) {
    const r = this.rie,
      J = r.J,
      w = J.w;
    this.barras();
    this.sueltos();
    this.avisos();
    /* por dónde va a embestir */
    this.franjas.forEach((o, i) => {
      const m = r.jefes[i],
        F = m?.franja;
      o.visible = !!F;
      if (!F) return;
      /* las vías del tren no se mueven: con una vez basta */
      if (o.x !== F.x || o.z !== F.z || o.yaw !== F.yaw || o.largo !== F.largo) {
        o.geometry.posa(w, F.x, F.z, F.ancho, F.largo, F.yaw);
        ({ x: o.x, z: o.z, yaw: o.yaw, largo: o.largo } = F);
      }
      o.material.uniforms.k.value = clamp(F.k, 0, 1);
    });
    const c = r.cen;
    if (c) this.ult = c;
    const ra = amor(this.radio, c ? r.abarca(c) : 0, 6, dt);
    this.cup.visible = this.cerco.visible = ra > 0.1;
    if (this.cup.visible) {
      /* con la cúpula ya abierta no hay nada que recolocar */
      if (Math.abs(ra - this.radio) > 1e-3) this.cerco.geometry.posa(w, this.ult.p.x, this.ult.p.z, ra);
      this.cup.position.copy(this.ult.p);
      this.cup.scale.setScalar(this.radio);
      this.cup.material.uniforms.k.value = this.ult.car;
      this.cup.material.uniforms.d.value = r.den || !c ? 1 : 0;
    }
    this.radio = ra;
    if (r.fase === 'listo') this.haz.material.uniforms.c.value = VERDE;
  }
  /** Círculos de aviso. Cada uno conserva su disco hasta que acaba: colocarlo son 287 alturas y un envío a la gráfica. */
  avisos() {
    const l = this.rie.J.marcas,
      D = this.discos;
    for (const o of D) {
      if (o.q && !l.includes(o.q)) o.q = null;
      o.visible = !!o.q;
      if (o.q) o.material.uniforms.k.value = o.q.t / o.q.fin;
    }
    for (const q of l) {
      if (!q.r || D.some((o) => o.q === q)) continue;
      /* por turno: el que se acaba de soltar puede estar aún en la gráfica */
      for (let i = 0; i < D.length && D[this.iD].q; i++) this.iD = (this.iD + 1) % D.length;
      const o = D[this.iD];
      if (o.q) break;
      this.iD = (this.iD + 1) % D.length;
      o.q = q;
      o.visible = true;
      o.geometry.posa(this.rie.J.w, q.marca.x, q.marca.z, q.r);
      o.material.uniforms.g.value = 0.3 / q.r;
      o.material.uniforms.k.value = q.t / q.fin;
    }
  }
  /** Migas de mazapán y el hielo que sujeta a los congelados. */
  sueltos() {
    const { ef, J } = this.rie,
      t = TI.value;
    this.migas.z();
    for (const q of ef.mig) {
      _a.lerpVectors(q.a, q.p, J.al);
      this.migas.put(_m.makeRotationY(t * 3 + q.p.x).setPosition(_a.x, _a.y + 0.12 + Math.sin(t * 4 + _a.x) * 0.06, _a.z), '#f2d49a');
    }
    this.migas.f();
    this.hielo.z();
    for (const m of J.malos)
      if (m.hiel && !m.ko)
        this.hielo.put(
          _m
            .makeRotationY(m.b.p.x * 7)
            .scale(_x.setScalar(m.c.esc))
            .setPosition(m.c.p),
          '#a8e4ff',
        );
    this.hielo.f();
  }
  /** Solo sobre quien acaba de recibir y sobre los de élite. */
  barras() {
    const Q = cam.quaternion;
    this.marco.z();
    this.lleno.z();
    for (const m of this.rie.J.malos) {
      if (m.ko || m.jefe || !(m.barra > 0 || m.el)) continue;
      const k = clamp(m.vida / m.vidaM, 0, 1),
        W = m.el ? 1.5 : 1.1,
        p = _a.set(m.c.p.x, m.c.p.y + 2.25 * m.c.esc, m.c.p.z);
      this.marco.put(_m.compose(p, Q, _x.set(W + 0.12, 0.24, 1)), '#14101f');
      p.addScaledVector(_y.set(1, 0, 0).applyQuaternion(Q), (-W * (1 - k)) / 2);
      this.lleno.put(_m.compose(p, Q, _x.set(Math.max(0.01, W * k), 0.13, 1)), _k.set(m.colEl || '#e2323a').multiplyScalar(2.3));
    }
    this.marco.f();
    this.lleno.f();
  }
}

export { Senales, calco };
