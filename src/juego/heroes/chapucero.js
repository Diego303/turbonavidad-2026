/** Cardo en Riesgo de Nieve: en la Q, en vez del reloj, monta algo con lo que lleva en los bolsillos. */
import * as T from 'three';
import { S, rui, ton } from '../../nucleo/audio.js';
import { TAU, clamp, pick, rnd, v3 } from '../../nucleo/util.js';
import { olvidaAcc } from '../../nucleo/entrada.js';
import { brilla } from '../../mundo/materiales.js';
import { cromo, quitaCromo } from '../../mundo/cromos.js';
import { sacaBotin } from '../botin.js';
import { Cardo } from './cardo.js';

const CHAPU = {
  t: 0.7,
  /** Cuándo cae cada martillazo. El último es el bueno: con otra Q a menos de `justo` de él, sube una rareza. */
  golpes: [0.16, 0.36, 0.56],
  justo: 0.1,
  bajas: 12,
  dura: 45,
  /** Probabilidad de raro y de legendario. */
  sale: [0.21, 0.04],
  sube: 0.75, // lo que tarda en meterse lo montado en el bolsillo
};
let _aro;
class Chapucero extends Cardo {
  constructor(J) {
    super(J);
    this.t = -1; // desde que empezó a martillear; -1, si no está en ello
    this.n = 0; // martillazos dados
    this.tino = 0; // 1, clavado; -1, a destiempo
    this.sale = null; // lo que acaba de montar, subiendo de la mesa
    /* el aro que se cierra hasta el último martillazo, y el que marca dónde */
    _aro ??= new T.RingGeometry(0.93, 1, 40).rotateX(-Math.PI / 2);
    this.aros = ['#ffd21f', '#fff8e0'].map((c) => {
      const m = new T.Mesh(_aro, brilla(new T.Color(c).multiplyScalar(2.3), { side: T.DoubleSide }));
      m.userData.comun = true;
      m.visible = false;
      J.w.esc.add(m);
      return m;
    });
  }
  get R() {
    return this.J.run.chap;
  }
  get bajas() {
    return Math.max(1, Math.round(CHAPU.bajas * (this.J.rie?.kQ ?? 1)));
  }
  especial() {
    const { J, j } = this;
    if (this.t >= 0) return this.clava();
    if (this.R.falta > 0) {
      S.tic();
      return J.texto(this.R.falta > 1 ? `Faltan ${this.R.falta} bajas` : 'Falta una baja', j.c.j[2]);
    }
    if (j.tir || j.dash > 0) return;
    if (J.gancho.est !== 'libre') J.gancho.suelta();
    this.t = this.n = this.tino = 0;
    J.pata = 0;
    J.rie.ef.q();
    rui(0.2, 0.16, 1400, 'bandpass', 500);
  }
  /** Otra Q con el martillo en marcha: solo vale la primera. */
  clava() {
    if (this.tino) return;
    this.tino = Math.abs(this.t - CHAPU.golpes[2]) <= CHAPU.justo ? 1 : -1;
    if (this.tino < 0) return S.tic();
    const p = this.mesa();
    this.J.ono('¡CLAVADO!', v3(p.x, p.y + 1.6, p.z), 'g');
    this.J.chispa(p, 34, [9, 7, 2]);
    this.J.frena(0.05, 0.12);
    ton(880, 0.25, 0.14, 'triangle');
    ton(1320, 0.4, 0.12, 'triangle', 0, 0.06, 0.3);
  }
  /** Dónde martillea: el suelo, delante. */
  mesa() {
    const { yaw, b } = this.j;
    return v3(b.p.x + Math.sin(yaw) * 0.75, b.p.y + 0.35, b.p.z + Math.cos(yaw) * 0.75);
  }
  mando(x, z, f, dt, dj) {
    if (this.t < 0) return false;
    const { J, j } = this;
    this.t += dj;
    while (this.n < 3 && this.t >= CHAPU.golpes[this.n]) {
      const p = this.mesa(),
        fin = ++this.n === 3;
      /* a un lado y a otro, que no tape los golpes */
      const l = this.n % 2 ? 1 : -1;
      J.ono(fin ? '¡TOC!' : 'toc', v3(p.x + l, p.y - 0.7, p.z - l), 'p');
      ton(fin ? 620 : 430 + this.n * 50, 0.09, 0.2, 'square', 180);
      rui(0.07, 0.28, 2600, 'bandpass', 900);
      J.chispa(p, fin ? 14 : 7);
      J.sacude(fin ? 0.22 : 0.12);
      for (let i = 0; i < 4; i++)
        J.tr.pon(
          p,
          v3(rnd(-3, 3), rnd(2.5, 5.5), rnd(-3, 3)),
          [rnd(0.06, 0.16), 0.04, rnd(0.08, 0.2)],
          pick(['#9aa4b5', '#c98a4b', '#e2323a', '#ffcf3a']),
          2,
        );
    }
    if (this.t >= CHAPU.t) this.monta();
    olvidaAcc('lento');
    j.paso(dt, 0, 0);
    return true;
  }
  monta() {
    const { J } = this,
      R = this.R,
      id = sacaBotin(Math.random, CHAPU.sale, this.tino > 0 ? 1 : 0),
      dura = R.etapa !== J.run.etapa;
    this.t = -1;
    R.falta = this.bajas;
    const p = this.mesa();
    this.sale = { id, dura, p, t: 0, m: cromo(J, id, 1) };
    if (dura) R.etapa = J.run.etapa;
    S.muelle();
    J.polvo(p, 12);
  }
  baja() {
    if (this.R.falta > 0 && --this.R.falta === 0) {
      S.lleno();
      this.J.texto('Chapuza lista', this.j.b.p);
    }
  }
  justa() {
    this.baja();
  }
  paso(dt, dj) {
    super.paso(dt, dj);
    const s = this.sale;
    if (!s || (s.t += dj) < CHAPU.sube) return;
    const r = this.J.rie;
    quitaCromo(this.J, s.m);
    this.sale = null;
    s.dura ? r.coge(s.id) : r.presta(s.id, CHAPU.dura);
    this.J.texto(s.dura ? 'Este aguanta' : `${CHAPU.dura} s`, this.j.b.p);
  }
  arma() {
    return this.t >= 0 ? 'martillo' : super.arma();
  }
  /** De rodillas, con el martillo arriba entre golpe y golpe. */
  pose(c) {
    if (this.t < 0) {
      if (this.arr) c.golpeA = this.arr = 0;
      return;
    }
    this.arr = 1;
    const i = Math.min(2, CHAPU.golpes.findIndex((g) => g > this.t - 0.06) + 3 * !(this.t - 0.06 < CHAPU.golpes[2])),
      a = i ? CHAPU.golpes[i - 1] : 0,
      k = clamp((this.t - a) / (CHAPU.golpes[i] - a), 0, 1.15);
    /* `golpeA` baja de 1 a 0 y la mano llega abajo pasado el 0,3 */
    c.golpeA = Math.max(0.02, 1 - k * 0.74);
    return 0.9;
  }
  dibuja() {
    const [a, b] = this.aros,
      p = this.j.c.p,
      on = this.t >= 0 && !this.tino;
    a.visible = b.visible = on;
    if (on) {
      const k = clamp(this.t / CHAPU.golpes[2], 0, 1.3);
      a.position.set(p.x, p.y + 0.09, p.z);
      b.position.copy(a.position).setY(p.y + 0.08);
      a.scale.setScalar(Math.max(0.6, 2.6 - 1.7 * k));
      b.scale.setScalar(0.9);
    }
    const s = this.sale;
    if (!s) return;
    const k = clamp(s.t / CHAPU.sube, 0, 1),
      h = this.j.c.p;
    s.m.position.lerpVectors(s.p, h, k * k).setY(s.p.y + Math.sin(k * Math.PI * 0.72) * 2.3);
    s.m.scale.setScalar(k > 0.8 ? (1 - k) * 5 : Math.min(1.25, 0.3 + k * 5));
    s.m.rotation.z = Math.sin(k * TAU) * 0.25;
  }
  verQ() {
    const n = this.bajas,
      q = this.R.falta;
    return { k: 1 - q / n, on: this.t >= 0, t: q > 0 ? String(q) : '' };
  }
}

export { CHAPU, Chapucero };
