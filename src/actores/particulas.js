/** Partículas (humo, nieve levantada, chispas) y trozos con rebote. */
import * as T from 'three';
import { HALO, MAT } from '../mundo/materiales.js';
import { SIN_N, cam, render } from '../nucleo/render.js';
import { Tanda, _m, _q, _x, pinta } from './rig.js';
import { CAJA } from '../mundo/geo.js';
import { rnd, v3 } from '../nucleo/util.js';

class Motas {
  constructor(w, n, luz) {
    this.N = n;
    this.i = 0;
    this.d = Array.from({ length: n }, () => ({ l: 0 }));
    this.p = new Float32Array(n * 3);
    this.c = new Float32Array(n * 4);
    this.s = new Float32Array(n);
    const g = (this.g = new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage));
    g.setAttribute('co', new T.BufferAttribute(this.c, 4).setUsage(T.DynamicDrawUsage));
    g.setAttribute('s', new T.BufferAttribute(this.s, 1).setUsage(T.DynamicDrawUsage));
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
    this.o = new T.Points(g, m);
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
    for (let i = 0; i < this.N; i++) {
      const q = this.d[i];
      if (q.l <= 0) {
        this.s[i] = 0;
        continue;
      }
      q.l -= dt;
      const f = Math.pow(q.fr, dt);
      q.vx *= f;
      q.vz *= f;
      q.vy = q.vy * f - q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.g > 3 && q.y < w.h(q.x, q.z) + 0.03) {
        q.y = w.h(q.x, q.z) + 0.03;
        q.vy *= -0.35;
        q.vx *= 0.6;
        q.vz *= 0.6;
      }
      const e = Math.max(0, q.l / q.m);
      this.p[i * 3] = q.x;
      this.p[i * 3 + 1] = q.y;
      this.p[i * 3 + 2] = q.z;
      this.c[i * 4] = q.r;
      this.c[i * 4 + 1] = q.gg;
      this.c[i * 4 + 2] = q.b;
      this.c[i * 4 + 3] = q.a * Math.min(1, e * 2);
      this.s[i] = q.s * (1 + q.cr * (1 - e));
    }
    for (const k of ['position', 'co', 's']) this.g.attributes[k].needsUpdate = true;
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
        q.v.y -= 21 * dt;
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

export { Motas, Trozos };
