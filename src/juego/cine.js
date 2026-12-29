/** Conversación por radio: palabra a palabra sobre un plano lento del nivel. Clic o espacio para seguir. */
import { $, TAU } from '../nucleo/util.js';
import { S } from '../nucleo/audio.js';
import { FX } from '../nucleo/render.js';
import { TONO } from './guion.js';
import { RETRATOS } from '../ui/retratos.js';

class Cine {
  constructor(J, lin, cb) {
    this.J = J;
    this.l = lin;
    this.i = -1;
    this.cb = cb;
    this.T0 = 0;
    J.cine = this;
    for (const [q] of lin) if (RETRATOS[q]) new Image().src = RETRATOS[q];
    $('cine').hidden = false;
    document.body.classList.add('encine');
    this.a = J.r() * TAU;
    this.sig();
  }
  sig() {
    this.i++;
    if (this.i >= this.l.length) return this.acaba();
    const [q, s] = this.l[this.i],
      e = $('cTxt');
    $('cQ').textContent = q;
    this.retrato(q);
    $('cine').className = q === 'Voz' || q === 'Krampus' ? 'malo' : '';
    e.innerHTML = '';
    this.pal = s.split(' ').map((w) => {
      const b = document.createElement('span');
      b.textContent = w;
      e.append(b, ' ');
      return b;
    });
    this.n = 0;
    this.t = 0;
    this.pp = 0;
    S.radio();
    this.T0 = 0;
  }
  /** Viñeta de quien habla. Si es otro, entra de golpe; si no tiene retrato, no hay viñeta. */
  retrato(q) {
    const r = $('cR');
    if (this.q === q) return;
    this.q = q;
    r.hidden = !RETRATOS[q];
    if (r.hidden) return;
    r.src = RETRATOS[q];
    r.dataset.q = q;
    r.classList.remove('va');
    void r.offsetWidth;
    r.classList.add('va');
  }
  sigue() {
    if (this.n < this.pal.length) while (this.n < this.pal.length) this.pal[this.n++].classList.add('v');
    else this.sig();
  }
  acaba() {
    if (this.J.cine !== this) return;
    $('cine').hidden = true;
    document.body.classList.remove('encine');
    this.J.cine = null;
    FX.neg = 0.6;
    this.cb();
  }
  cam(dt) {
    this.T0 += dt;
    this.t -= dt;
    if (this.n < this.pal.length && this.t <= 0) {
      const w = this.pal[this.n++];
      w.classList.add('v');
      this.t = 0.085 + w.textContent.length * 0.017 + (/[.,:…?!]$/.test(w.textContent) ? 0.22 : 0);
      S.voz(TONO[this.l[this.i][0]] || 90);
    } else if (this.n >= this.pal.length) {
      this.pp += dt;
      if (this.pp > 1.3 + this.pal.length * 0.13) this.sig();
    }
    if (!this.J.cine) return;
    const J = this.J,
      o = J.vistas[this.i % J.vistas.length];
    J.planoA(o[0], o[1] + this.T0 * 0.035, o[2] * (1 - 0.03 * Math.min(4, this.T0)), o[3] ?? 1);
  }
}

export { Cine };
