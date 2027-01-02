/** El personaje que se está eligiendo, y Cardo en el menú: en grande y en la plaza. Solo es dibujo: aquí no se juega. */
import * as T from 'three';
import { S, rui } from '../nucleo/audio.js';
import { amor, ang, clamp, rnd, suave, v3 } from '../nucleo/util.js';
import { FX, cam } from '../nucleo/render.js';
import { CIL, Lote, M4 } from '../mundo/geo.js';
import { MAT, UM, brilla } from '../mundo/materiales.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { PERSONAJES } from '../juego/personajes.js';
import { GESTOS } from '../actores/gestos.js';

/** Dónde gusta la peana, desde qué ángulo se mira y cuánto levanta. */
const SITIO = { x: -2.6, z: 8, a: 0.7, alto: 0.3 },
  /* en el menú, sobre la nieve y con el abeto detrás */
  MENU = { x: 11.4, z: 7.6, a: 0.95, alto: 0 },
  DE3 = 0.42, // a tres cuartos y de cara al sol: de frente parecían muñecos en su caja
  CAE = 0.34; // lo que tarda en caer del cielo
let _peana, _aro;
/** El hueco más cercano a `Q` sin nada encima ni entre él y la cámara. Cada plaza tiene sus trastos en un sitio. */
function hueco(J, Q) {
  const w = J.w,
    s = Math.sin(Q.a),
    c = Math.cos(Q.a),
    limpio = (x, z, r) => w.libre(x, z, r) && J.sueltos.every((q) => Math.abs(q.p.x - x) > r + q.r || Math.abs(q.p.z - z) > r + q.r);
  for (let r = 0; r < 12; r += 0.8)
    for (let i = 0; i < 12; i++) {
      const x = Q.x + Math.sin(i * 0.524) * r,
        z = Q.z + Math.cos(i * 0.524) * r;
      if (limpio(x, z, 1.8) && [1, 2, 3, 4, 5, 6].every((d) => limpio(x + s * d, z + c * d, 1))) return [x, z];
    }
  return [Q.x, Q.z];
}
class Escaparate {
  constructor(J) {
    const w = J.w;
    this.J = J;
    this.p = v3();
    this.pc = null; // desde dónde se mira: va detrás del sitio, para que al cambiar la cámara viaje
    this.qc = new T.Quaternion();
    _peana ??= new Lote()
      .add(CIL(1.32, 1.46, 0.5, 28), M4(0, -0.27, 0), '#3a3547')
      .add(CIL(1.2, 1.24, 0.06, 28), M4(0, -0.01, 0), '#5b556d')
      .geo();
    _aro ??= new T.TorusGeometry(1.29, 0.045, 8, 48).rotateX(Math.PI / 2);
    this.g = new T.Group();
    const m = new T.Mesh(_peana, MAT.objeto);
    this.aro = new T.Mesh(_aro, brilla('#fff'));
    m.castShadow = m.receiveShadow = true;
    m.userData.comun = this.aro.userData.comun = true;
    this.g.add(m, this.aro);
    this.g.visible = false;
    w.esc.add(this.g);
    /* un foco de su color por detrás y otro cálido de frente */
    this.luz = { p: v3(), c: new T.Color('#fff'), i: 0, d: 9, fija: true };
    this.cara = { p: v3(), c: new T.Color('#ffd9a8'), i: 0, d: 9, fija: true };
    w.luces.push(this.luz, this.cara);
    this.k = 0; // 0, la plaza; 1, el personaje
    this.on = false;
    this.fx = this.fy = 0.5; // en qué parte de la pantalla queda
    this.giro = this.gira = 0;
  }
  /** Se coloca en la peana o, en el menú, en la nieve. */
  coloca(Q) {
    const w = this.J.w,
      [x, z] = (Q.en ??= new WeakMap()).get(w) || Q.en.set(w, hueco(this.J, Q)).get(w);
    this.Q = Q;
    this.p.set(x, w.h(x, z) + Q.alto, z);
    this.g.position.copy(this.p);
    this.luz.p.set(x - 2.6, this.p.y + 2.8, z - 1.2);
    this.cara.p.set(x + 2.6, this.p.y + 2.6, z + 3);
    this.quien = null; // cae otra vez
  }
  /** Enseña a `quien`. `vista`: `menu`, `elige`, con la ficha al lado, o `riesgo`, con la ventana de la dificultad. */
  pon(quien, vista = 'elige') {
    const J = this.J,
      Q = vista === 'menu' ? MENU : SITIO;
    this.vista = vista;
    this.on = true;
    if (this.Q !== Q) this.coloca(Q);
    this.g.visible = Q !== MENU;
    if (Q === MENU && !this.pc) this.k = 1; // al abrir el juego ya está ahí
    if (this.quien === quien) return;
    this.quien = quien;
    J.tropa.trae(quien);
    this.c = new Cuerpo({ jug: 1, tipo: quien, esc: 1 });
    this.c.yaw = Q.a - DE3;
    this.c.p.copy(this.p);
    J.extras = [this.c];
    this.t = 0;
    this.giro = this.gira = 0;
    this.luz.c.set(PERSONAJES[quien].luz || PERSONAJES[quien].col);
    this.aro.material.color.set(PERSONAJES[quien].luz || PERSONAJES[quien].col).multiplyScalar(1.6);
    this.cuerpo(0); // se dibuja antes de que le toque moverse: sin su primera postura, el chupón rompía el juego
  }
  fuera() {
    this.on = false;
  }
  /** Arrastrar lo gira. */
  arrastra(dx) {
    this.giro += dx * 0.011;
    this.gira = clamp(dx * 0.6, -9, 9);
  }
  /** En cada fotograma, después de colocar la cámara de la plaza. */
  frame(dt) {
    this.k = amor(this.k, this.on ? 1 : 0, 5.5, dt);
    if (!this.on && this.k < 0.004) {
      if (!this.quien) return;
      this.g.visible = false;
      this.quien = null;
      this.J.extras = null;
      this.luz.i = this.cara.i = 0;
      return;
    }
    this.cuerpo(dt);
    this.camara(dt);
  }
  cuerpo(dt) {
    const { c, p, J } = this,
      t0 = this.t;
    this.t += dt;
    this.giro += this.gira * dt;
    this.gira = amor(this.gira, 0, 4, dt);
    /* vuelve solo a mirar al frente, despacio */
    if (Math.abs(this.gira) < 0.05) this.giro = amor(ang(0, this.giro), 0, 0.6, dt);
    const q = clamp(this.t / CAE, 0, 1);
    c.p.set(p.x, p.y + 6 * (1 - q * q), p.z);
    c.yaw = this.Q.a - DE3 + this.giro;
    c.vel.set(0, q < 1 ? -18 : 0, 0);
    c.aire = q < 1 ? 1 : amor(c.aire, 0, 16, dt);
    c.agacha = q < 1 ? 0.2 : Math.max(0, 0.9 - (this.t - CAE) * 3.2);
    c.at = c.pata = 0;
    GESTOS[this.quien]?.(c, this.t - CAE - 0.45, dt);
    c.posa(dt, null);
    if (t0 < CAE && this.t >= CAE) {
      S.golpe();
      rui(0.18, 0.3, 180, 'lowpass', 60);
      this.bote = 1;
      for (let i = 0; i < 26; i++) {
        const a = rnd(Math.PI * 2);
        J.hu.pon(
          p.x + Math.sin(a) * 1.1,
          p.y + 0.05,
          p.z + Math.cos(a) * 1.1,
          Math.sin(a) * rnd(1.5, 4),
          rnd(0.2, 1.4),
          Math.cos(a) * rnd(1.5, 4),
          rnd(0.4, 0.8),
          rnd(0.2, 0.5),
          G_POLVO,
          0.7,
          0.4,
          1.4,
          0.1,
        );
      }
    }
    this.bote = Math.max(0, (this.bote || 0) - dt * 3.5);
    this.luz.i = 26 * this.k;
    this.cara.i = 15 * this.k;
    this.g.scale.y = 1 - 0.25 * Math.sin(this.bote * Math.PI) * this.bote;
  }
  camara(dt) {
    const asp = innerWidth / innerHeight,
      alta = asp < 0.8, // el móvil de pie
      /* de pie hace falta ver más alto: se abre el plano en vez de alejarse, que detrás hay casas */
      fov = alta ? 48 : 30,
      [fx, fy, alto] =
        this.vista === 'menu'
          ? alta
            ? [0.8, 0.23, 5.6]
            : [asp > 1.5 ? 0.62 : 0.72, 0.56, 3.3]
          : alta
            ? [0.5, 0.3, 5.4]
            : this.vista === 'riesgo'
              ? [asp > 1.5 ? 0.85 : 0.88, 0.5, 3.3]
              : [asp > 1.5 ? 0.3 : 0.26, 0.5, 3],
      menu = this.Q === MENU,
      a = this.Q.a + (menu ? 0.05 * Math.sin(this.t * 0.16) : 0);
    this.fx = amor(this.fx, fx, 7, dt);
    this.fy = amor(this.fy, fy, 7, dt);
    this.al = amor(this.al ?? alto, alto, 7, dt);
    const th = Math.tan((fov * Math.PI) / 360),
      d = this.al / 2 / th,
      e = suave(0, 1, this.k),
      s = this.bote * this.bote * 0.06;
    _d.set(Math.sin(a) * 0.985, menu ? 0.1 : 0.17, Math.cos(a) * 0.985).normalize();
    _r.set(Math.cos(a), 0, -Math.sin(a));
    /* se mueve la cámara de lado, no se gira: así se le ve siempre de frente */
    _p.copy(this.p)
      .addScaledVector(_r, (0.5 - this.fx) * this.al * asp)
      .add(_u.set(0, 0.98 + (this.fy - 0.5) * this.al + Math.sin(this.t * 60) * s, 0));
    _m.lookAt(_d, _o, ARRIBA);
    _q.setFromRotationMatrix(_m);
    _p.addScaledVector(_d, d);
    /* de un sitio a otro, la cámara va volando */
    const v = this.pc ? 1 - Math.exp(-5.5 * dt) : 1;
    (this.pc ??= _p.clone()).lerp(_p, v);
    this.qc.slerp(_q, v);
    cam.position.lerp(this.pc, e);
    cam.quaternion.slerp(this.qc, e);
    cam.fov += (fov - cam.fov) * e;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    UM.camP.value.copy(cam.position);
    if (e > 0.5) this.J.focoC = this.p;
    FX.foco.set(this.fx, 1 - this.fy, d);
  }
}
const G_POLVO = [0.85, 0.9, 1],
  ARRIBA = v3(0, 1, 0),
  _d = v3(),
  _r = v3(),
  _p = v3(),
  _u = v3(),
  _o = v3(),
  _m = new T.Matrix4(),
  _q = new T.Quaternion();

export { Escaparate };
