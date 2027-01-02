/**
 * Partículas (humo, nieve levantada, chispas) y trozos con rebote. El humo y el polvo son nubes de tebeo: borde de bultos, dos tonos y, al
 * irse, encogen hasta nada. El contorno se lo pone el pase, que las toma por luz.
 */
import * as T from 'three';
import { MAT, brilla } from '../mundo/materiales.js';
import { SIN_N, cam, render } from '../nucleo/render.js';
import { Tanda, _m, _q, _x, pinta } from './rig.js';
import { TURNOS, Turnos, sube } from './turnos.js';
import { TAU, clamp, hyp, rnd, v3 } from '../nucleo/util.js';

const _mi = v3(),
  _v = v3();
class Motas {
  constructor(w, n, luz) {
    this.N = n;
    this.i = this.vivas = 0;
    this.luz = luz;
    this.d = Array.from({ length: n }, (_, i) => ({ l: 0, k: luz ? 0 : i % 8 }));
    /* sitio, tamaño y color seguidos en una sola lista, con las vivas al principio: un envío por fotograma, y ninguno si no hay */
    this.b = new Float32Array(n * 8);
    const l = Array.from({ length: TURNOS }, () => {
      const g = new T.BufferGeometry(),
        b = new T.InterleavedBuffer(this.b, 8);
      g.setAttribute('position', new T.InterleavedBufferAttribute(b, 3, 0));
      g.setAttribute('s', new T.InterleavedBufferAttribute(b, 1, 3));
      g.setAttribute('co', new T.InterleavedBufferAttribute(b, 4, 4));
      return { g, b };
    });
    this.u = { px: { value: 1 }, esc: { value: 1 } };
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      /* ni las chispas se suman: sobre la nieve se quemaban en blanco. Van encima, de un color plano */
      blending: T.NormalBlending,
      uniforms: this.u,
      vertexShader:
        'attribute vec4 co;attribute float s;uniform float px;varying vec4 k;varying float g;void main(){vec4 e=modelViewMatrix*vec4(position,1.);g=gl_PointSize=min(px*s/max(-e.z,.15),260.);k=co;gl_Position=projectionMatrix*e;}',
      fragmentShader: luz
        ? SIN_N +
          /* destello de cuatro puntas, sin halo */
          'varying vec4 k;varying float g;void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=pow(q.x,.62)+pow(q.y,.62),w=1.6/g;float a=smoothstep(1.+w,1.-w,d);gl_FragColor=vec4(k.rgb*(.55+.45*step(d,.72)),a*min(1.,k.a*1.4));gN=vec4(0.);}'
        : SIN_N +
          /* siempre entera y con su tinta: para irse, encoge (`act`) */
          `varying vec4 k;varying float g;uniform float esc;
void main(){vec2 q=(gl_PointCoord-.5)*2.;float s=floor(k.a),d=length(q),an=atan(q.y,q.x)+s*.9,b=.72+.26*abs(sin(an*(2.+mod(s,2.)*.5)+s));
if(d>b)discard;
vec3 c=pow(clamp(k.rgb,0.,1.)*.84+vec3(.13,.115,.16),vec3(.62));float l=dot(q,vec2(-.5,-.86))+.16*sin(an*3.+s),fu=smoothstep(.25,.45,c.r-c.b);
/* la sombra del humo es azul; la del fuego, naranja: en azul salía caqui. Y por dentro, un rizo de tinta que no llega a cerrarse */
vec3 c0=c;c=l<-.12?c*mix(vec3(.66,.72,.88),vec3(1.,.56,.34),fu):l>.46?min(c*1.14+vec3(.05,.05+.1*fu,.05+.14*fu),vec3(1.)):c;
if(g>34.*esc&&abs(l+.12)<2.2*esc/g&&sin(an*2.+s*1.7)>.1)c=c0*mix(vec3(.45,.47,.62),vec3(.78,.28,.16),fu);
bool en=g>9.*esc;gl_FragColor=vec4(en?pow(c,vec3(1.25))*2.38:c,1.);gN=vec4(.5,.5,0.,en?1.:0.);}`,
    });
    this.o = new T.Points(l[0].g, m);
    this.tu = new Turnos(this.o, l);
    this.o.frustumCulled = false;
    this.o.renderOrder = luz ? 7 : 6;
    w.esc.add(this.o);
  }
  pon(x, y, z, vx, vy, vz, l, s, c, a = 1, g = 0, cr = 0, fr = 0.4) {
    const q = this.d[(this.i = (this.i + 1) % this.N)];
    /* con la pantalla ya llena de humo, el que se añade es menor y dura menos: el golpe grande se ve, los demás acompañan */
    if (!this.luz && this.vivas > 60) ((l *= 0.6), (s *= 0.78));
    q.x = x;
    q.y = y;
    q.z = z;
    q.vx = vx;
    q.vy = vy;
    q.vz = vz;
    q.l = q.m = l;
    q.s = s;
    q.r = c[0];
    q.gg = c[1];
    q.b = c[2];
    q.a = a;
    q.g = g;
    q.cr = cr;
    q.fr = fr;
  }
  /** `yo`: dónde está Cardo. El humo que quedaría entre él y la cámara se encoge: a él se le ve siempre. */
  act(dt, w, yo) {
    this.u.px.value = render.alto / (2 * Math.tan((cam.fov * Math.PI) / 360));
    this.u.esc.value = render.trazo;
    const l = this.b,
      t = this.tu;
    let n = 0;
    if (yo) cam.getWorldDirection(_mi).negate();
    for (const q of this.d) {
      if (q.l <= 0) continue;
      q.l -= dt;
      const f = Math.pow(q.fr, dt);
      q.vx *= f;
      q.vz *= f;
      q.vy = q.vy * f - q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      /* solo al bajar: la altura del suelo es lo más caro de una mota */
      if (q.g > 3 && q.vy < 0) {
        const y = w.h(q.x, q.z) + 0.03;
        if (q.y < y) {
          q.y = y;
          q.vy *= -0.35;
          q.vx *= 0.6;
          q.vz *= 0.6;
        }
      }
      const e = Math.max(0, q.l / q.m);
      let k = 1;
      if (yo) {
        const a = q.x - yo.x,
          b = q.y - yo.y - 0.9,
          c = q.z - yo.z,
          t = a * _mi.x + b * _mi.y + c * _mi.z;
        if (t > -1.5) k = clamp((hyp(a - t * _mi.x, b - t * _mi.y, c - t * _mi.z) - 0.5) / 1.3, 0, 1);
      }
      l[n++] = q.x;
      l[n++] = q.y;
      l[n++] = q.z;
      /* lo tenue es más pequeño, no más transparente */
      const va = Math.min(1, e * 1.8);
      l[n++] = q.s * (1 + q.cr * (1 - e)) * (this.luz ? 1 : k * (0.5 + 0.5 * Math.min(1, q.a * 1.3)) * va * (2 - va));
      l[n++] = q.r;
      l[n++] = q.gg;
      l[n++] = q.b;
      /* la parte entera dice qué forma tiene la nube */
      l[n++] = Math.min(0.999, (this.luz ? q.a : 1) * Math.min(1, e * 2)) + q.k;
    }
    this.vivas = n / 8;
    this.o.visible = n > 0;
    if (!n) return;
    t.pasa();
    t.t.g.setDrawRange(0, n / 8);
    sube(t.t.b, n);
  }
}

/** Una esquirla de un metro: cinco esquinas desiguales y la cara de arriba más pequeña. Con cajas, todo lo que se rompía era el mismo ladrillito. */
const ESQUIRLA = () => {
  const B = [
      [-0.5, -0.3],
      [0.08, -0.5],
      [0.5, 0.02],
      [0.16, 0.5],
      [-0.42, 0.24],
    ],
    p = [],
    n = B.length,
    a = (i, y) => [B[i % n][0] * (y > 0 ? 0.82 : 1), y, B[i % n][1] * (y > 0 ? 0.82 : 1)];
  for (let i = 0; i < n; i++) {
    p.push(...a(i, -0.5), ...a(i, 0.5), ...a(i + 1, 0.5), ...a(i, -0.5), ...a(i + 1, 0.5), ...a(i + 1, -0.5));
    if (i > 0 && i < n - 1) p.push(...a(0, 0.5), ...a(i + 1, 0.5), ...a(i, 0.5), ...a(0, -0.5), ...a(i, -0.5), ...a(i + 1, -0.5));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
};
/** Astillas y tablones: trozos pequeños que saltan, giran y rebotan. */
class Trozos {
  constructor(w, n = 150) {
    this.d = Array.from({ length: n }, () => ({ l: 0 }));
    this.i = 0;
    this.t = new Tanda(
      w,
      pinta(ESQUIRLA(), () => '#fff'),
      MAT.liso,
      n,
    );
    this.t.m.userData.comun = false;
  }
  pon(p, v, s, c, l = 5) {
    const q = this.d[(this.i = (this.i + 1) % this.d.length)];
    q.p = p.clone();
    q.v = v.clone();
    q.s = s;
    q.c = new T.Color(c);
    q.l = l;
    q.r = new T.Quaternion().random();
    q.w = v3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
    q.g = rnd(4, 14);
    q.q = 0;
  }
  act(dt, w) {
    this.t.z();
    for (const q of this.d) {
      if (q.l <= 0) continue;
      q.l -= dt;
      if (!q.q) {
        q.v.y -= 21 * (w.peso ?? 1) * dt;
        q.p.addScaledVector(q.v, dt);
        q.r.premultiply(_q.setFromAxisAngle(q.w, q.g * dt));
        const y = w.h(q.p.x, q.p.z) + q.s[1] * 0.5;
        if (q.p.y < y) {
          q.p.y = y;
          if (q.v.y < -2.5) {
            q.v.y *= -0.36;
            q.v.x *= 0.6;
            q.v.z *= 0.6;
            q.g *= 0.55;
          } else {
            q.q = 1;
          }
        }
      }
      const k = Math.min(1, q.l * 2);
      _m.compose(q.p, q.r, _x.set(q.s[0] * k, q.s[1] * k, q.s[2] * k));
      this.t.put(_m, q.c);
    }
    this.t.f();
  }
}

/** Capas planas una sobre otra: [radio exterior, radio interior o 0, color]. `pu`: puntas de estrella; sin él, un aro. `va`: hasta dónde entran los valles. */
const pegatina = (capas, pu, va = 0.46) => {
  const p = [],
    c = [];
  capas.forEach(([a, b, k], i) => {
    const n = pu ? pu * 2 : 22,
      z = i * 0.03,
      en = (r, j) => {
        const g = ((j % n) / n) * TAU,
          q = pu && j % 2 ? va : pu ? [1, 0.78, 0.92][((j % n) / 2) % 3] : 1;
        return [Math.sin(g) * r * q, Math.cos(g) * r * q, z];
      };
    for (let j = 0; j < n; j++) {
      const t = [en(a, j + 1), en(a, j), en(b, j), en(a, j + 1), en(b, j), en(b, j + 1)];
      for (const v of b ? t : t.slice(0, 3)) {
        p.push(...v);
        c.push(...k);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
const Z = v3(0, 0, 1),
  BLANCO = new T.Color('#fff'),
  AMBAR = new T.Color(1, 0.74, 0.1),
  BRASA = new T.Color(1, 0.32, 0.05);
/** Cuña de tinta con el corazón claro, de un metro y con la punta hacia fuera: lo que sale disparado de un golpe. */
const cuna = (tinta, clara) => {
  const p = [],
    c = [];
  for (const [a, b0, b1, z, k] of [
    [0.085, 0, 1, 0, tinta],
    [0.045, 0.14, 0.82, 0.02, clara],
  ])
    for (const v of [
      [-a, b0 + 0.28, z],
      [0, b0, z],
      [a, b0 + 0.28, z],
      [-a, b0 + 0.28, z],
      [a, b0 + 0.28, z],
      [0, b1, z],
    ]) {
      p.push(...v);
      c.push(...k);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      p.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
/** Cuántas cuñas salen de un golpe y cuántos estallidos caben a la vez. */
const CUNAS = 7,
  BUMS = 6,
  PICOS = 11;
/**
 * Donde choca algo: una estrella de tinta que mira a la cámara, un aro pegado a la superficie y cuñas que salen hacia fuera. Dura 0,2 s y no
 * pasa de `n` a la vez. Un estallido (`bum`) es lo mismo en grande: se llena, se rompe en picos sueltos y se va. El humo llega después.
 */
class Golpes {
  constructor(w, n = 24) {
    const tinta = [0.02, 0.015, 0.05],
      crema = [2.6, 2.45, 2],
      ambar = [2.5, 1.75, 0.2],
      brasa = [2.3, 0.72, 0.1];
    this.d = Array.from({ length: n }, () => ({ l: 0, p: v3(), n: v3(), q: new T.Quaternion(), c: new T.Color() }));
    this.i = 0;
    this.e = new Tanda(
      w,
      pegatina(
        [
          [1, 0, tinta],
          [0.8, 0, ambar],
          [0.42, 0, crema],
        ],
        9,
      ),
      brilla('#fff', { vertexColors: true }),
      n,
      false,
    );
    this.a = new Tanda(
      w,
      pegatina([
        [1, 0.72, tinta],
        [0.94, 0.79, crema],
      ]),
      this.e.m.material,
      n,
      false,
    );
    this.l = new Tanda(w, cuna(tinta, crema), this.e.m.material, n * CUNAS + BUMS * PICOS, false);
    this.b = new Tanda(
      w,
      pegatina(
        [
          [1, 0, tinta],
          [0.94, 0, brasa],
          [0.76, 0, ambar],
          [0.5, 0, crema],
        ],
        13,
        0.64,
      ),
      this.e.m.material,
      BUMS,
      false,
    );
    this.bu = Array.from({ length: BUMS }, () => ({ l: 0, p: v3() }));
    this.ib = 0;
    for (const t of [this.e, this.a, this.l, this.b]) t.m.userData.comun = false;
  }
  /** Estallido de radio `s`. */
  bum(p, s) {
    const q = this.bu[(this.ib = (this.ib + 1) % BUMS)];
    q.p.copy(p);
    q.s = s;
    q.r = rnd(TAU);
    q.l = 1;
  }
  /** `p`: dónde; `n`: hacia dónde mira lo golpeado; `s`: radio de la estrella; `c`: tinte; `lin`: si salen cuñas. */
  pon(p, n, s, c = '#fff', lin = false) {
    const q = this.d[(this.i = (this.i + 1) % this.d.length)];
    q.p.copy(p);
    q.n.copy(n).normalize();
    q.q.setFromUnitVectors(Z, q.n);
    q.c.set(c);
    q.s = s;
    q.r = rnd(TAU);
    q.lin = lin;
    q.l = 1;
  }
  act(dt) {
    for (const t of [this.e, this.a, this.l, this.b]) t.z();
    for (const q of this.d) {
      if (q.l <= 0) continue;
      const t = 1 - q.l,
        /* entra de golpe y se cierra */
        k = q.s * (t < 0.25 ? 0.55 + 1.8 * t : t < 0.55 ? 1 : 1 - (t - 0.55) * 2.1);
      _x.copy(cam.position).sub(q.p).normalize().multiplyScalar(0.35).add(q.p).addScaledVector(q.n, 0.12);
      _m.compose(_x, _q.setFromAxisAngle(Z, q.r).premultiply(cam.quaternion), _v.set(k, k, k));
      this.e.put(_m, q.c);
      const a = q.s * (0.5 + (q.lin ? 1.1 : 1.5) * Math.sqrt(t));
      if (t < 0.8) this.a.put(_m.compose(_x.copy(q.p).addScaledVector(q.n, 0.05), q.q, _v.set(a, a, 1)), q.c);
      if (q.lin) {
        /* cada cuña arranca en el borde de la estrella, se estira y se acaba por detrás */
        _mi.copy(cam.position).sub(q.p).normalize().multiplyScalar(0.3).add(q.p);
        for (let i = 0; i < CUNAS; i++) {
          const g = q.r + (i / CUNAS) * TAU + ((i * 37) % 5) * 0.09,
            d = q.s * (0.75 + 1.5 * Math.sqrt(t)),
            L = q.s * (i % 2 ? 1.05 : 1.6) * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.8));
          _q.setFromAxisAngle(Z, g).premultiply(cam.quaternion);
          _x.set(0, 1, 0).applyQuaternion(_q);
          this.l.put(_m.compose(_x.multiplyScalar(d).add(_mi), _q, _v.set(q.s * 1.5 * (1 - 0.6 * t), L, 1)), q.c);
        }
      }
      q.l -= dt / 0.2;
    }
    for (const q of this.bu) {
      if (q.l <= 0) continue;
      const t = (1 - q.l) * 0.3;
      _q.setFromAxisAngle(Z, q.r + t * 0.9).premultiply(cam.quaternion);
      if (t < 0.13) {
        const k = q.s * (t < 0.04 ? 0.45 + 16 * t : 1.09 - (t - 0.04) * 0.9);
        this.b.put(_m.compose(q.p, _q, _v.set(k, k, k)), BLANCO);
      } else {
        /* se rompe: cada pico sale por su lado y se acaba. Ahuecada, la estrella parecía un relámpago */
        const u = (t - 0.13) / 0.17;
        for (let i = 0; i < PICOS; i++) {
          const d = q.s * (0.72 + 0.75 * Math.sqrt(u)),
            L = q.s * (i % 2 ? 0.5 : 0.78) * (1 - u * u);
          _q.setFromAxisAngle(Z, q.r + ((i + ((i * 7) % 5) * 0.1) / PICOS) * TAU).premultiply(cam.quaternion);
          _x.set(0, 1, 0).applyQuaternion(_q);
          this.l.put(_m.compose(_x.multiplyScalar(d).add(q.p), _q, _v.set(q.s * 1.5 * (1 - 0.7 * u), L, 1)), i % 3 ? AMBAR : BRASA);
        }
      }
      q.l -= dt / 0.3;
    }
    for (const t of [this.e, this.a, this.l, this.b]) t.f();
  }
}

export { Golpes, Motas, Trozos };
