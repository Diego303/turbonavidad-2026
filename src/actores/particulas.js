/** Partículas (humo, nieve levantada, chispas) y trozos con rebote. */
import * as T from 'three';
import { HALO, MAT, brilla } from '../mundo/materiales.js';
import { SIN_N, cam, render } from '../nucleo/render.js';
import { Tanda, _m, _q, _x, pinta } from './rig.js';
import { TURNOS, Turnos, sube } from './turnos.js';
import { CAJA } from '../mundo/geo.js';
import { TAU, rnd, v3 } from '../nucleo/util.js';

class Motas {
  constructor(w, n, luz) {
    this.N = n;
    this.i = 0;
    this.d = Array.from({ length: n }, () => ({ l: 0 }));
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
    this.u = { px: { value: 1 }, m: { value: HALO() } };
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: luz ? T.AdditiveBlending : T.NormalBlending,
      uniforms: this.u,
      vertexShader:
        'attribute vec4 co;attribute float s;uniform float px;varying vec4 k;void main(){vec4 e=modelViewMatrix*vec4(position,1.);gl_PointSize=min(px*s/max(-e.z,.15),260.);k=co;gl_Position=projectionMatrix*e;}',
      fragmentShader: luz
        ? SIN_N +
          'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(k.rgb*(a*a*.6+smoothstep(.45,.1,d)),k.a);gN=vec4(0.);}'
        : SIN_N +
          'varying vec4 k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k.rgb,k.a*smoothstep(1.,.25,d));gN=vec4(0.);}',
    });
    this.o = new T.Points(l[0].g, m);
    this.tu = new Turnos(this.o, l);
    this.o.frustumCulled = false;
    this.o.renderOrder = luz ? 7 : 6;
    w.esc.add(this.o);
  }
  pon(x, y, z, vx, vy, vz, l, s, c, a = 1, g = 0, cr = 0, fr = 0.4) {
    const q = this.d[(this.i = (this.i + 1) % this.N)];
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
  act(dt, w) {
    this.u.px.value = render.alto / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const l = this.b,
      t = this.tu;
    let n = 0;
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
      l[n++] = q.x;
      l[n++] = q.y;
      l[n++] = q.z;
      l[n++] = q.s * (1 + q.cr * (1 - e));
      l[n++] = q.r;
      l[n++] = q.gg;
      l[n++] = q.b;
      l[n++] = q.a * Math.min(1, e * 2);
    }
    this.o.visible = n > 0;
    if (!n) return;
    t.pasa();
    t.t.g.setDrawRange(0, n / 8);
    sube(t.t.b, n);
  }
}

/** Astillas y tablones: cajas pequeñas que saltan, giran y rebotan. */
class Trozos {
  constructor(w, n = 150) {
    this.d = Array.from({ length: n }, () => ({ l: 0 }));
    this.i = 0;
    this.t = new Tanda(
      w,
      pinta(CAJA(1, 1, 1, 0.04), () => '#fff'),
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

/** Capas planas una sobre otra: [radio exterior, radio interior o 0, color]. `pu`: puntas de estrella; sin él, un aro. */
const pegatina = (capas, pu) => {
  const p = [],
    c = [];
  capas.forEach(([a, b, k], i) => {
    const n = pu ? pu * 2 : 22,
      z = i * 0.03,
      en = (r, j) => {
        const g = ((j % n) / n) * TAU,
          q = pu && j % 2 ? 0.46 : pu ? [1, 0.78, 0.92][((j % n) / 2) % 3] : 1;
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
const Z = v3(0, 0, 1);
/** Donde choca algo: una estrella de tinta que mira a la cámara y un aro pegado a la superficie. Dura 0,2 s y no pasa de `n` a la vez. */
class Golpes {
  constructor(w, n = 24) {
    const tinta = [0.02, 0.015, 0.05],
      crema = [2.6, 2.45, 2];
    this.d = Array.from({ length: n }, () => ({ l: 0, p: v3(), n: v3(), q: new T.Quaternion(), c: new T.Color() }));
    this.i = 0;
    this.e = new Tanda(
      w,
      pegatina(
        [
          [1, 0, tinta],
          [0.8, 0, [2.5, 1.75, 0.2]],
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
    this.e.m.userData.comun = this.a.m.userData.comun = false;
  }
  /** `p`: dónde; `n`: hacia dónde mira lo golpeado; `s`: radio de la estrella; `c`: tinte. */
  pon(p, n, s, c = '#fff') {
    const q = this.d[(this.i = (this.i + 1) % this.d.length)];
    q.p.copy(p);
    q.n.copy(n).normalize();
    q.q.setFromUnitVectors(Z, q.n);
    q.c.set(c);
    q.s = s;
    q.r = rnd(TAU);
    q.l = 1;
  }
  act(dt) {
    this.e.z();
    this.a.z();
    for (const q of this.d) {
      if (q.l <= 0) continue;
      const t = 1 - q.l,
        /* entra de golpe y se cierra */
        k = q.s * (t < 0.25 ? 0.55 + 1.8 * t : t < 0.55 ? 1 : 1 - (t - 0.55) * 2.1);
      _x.copy(cam.position).sub(q.p).normalize().multiplyScalar(0.35).add(q.p).addScaledVector(q.n, 0.12);
      _m.compose(_x, _q.setFromAxisAngle(Z, q.r).premultiply(cam.quaternion), _v.set(k, k, k));
      this.e.put(_m, q.c);
      const a = q.s * (0.5 + 1.5 * Math.sqrt(t));
      if (t < 0.8) this.a.put(_m.compose(_x.copy(q.p).addScaledVector(q.n, 0.05), q.q, _v.set(a, a, 1)), q.c);
      q.l -= dt / 0.2;
    }
    this.e.f();
    this.a.f();
  }
}
const _v = v3();

export { Golpes, Motas, Trozos };
