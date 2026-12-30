/** Cardo: bastones, gancho y tiempo lento. Es el de la historia. */
import { GANCHO } from '../gancho.js';
import { RIE } from '../riesgo.js';
import { S } from '../../nucleo/audio.js';
import { EFE } from '../efectos.js';
import { v3 } from '../../nucleo/util.js';
import { Heroe } from './heroe.js';

class Cardo extends Heroe {
  get bast() {
    return RIE.bastones;
  }
  movil(o, f) {
    this.J.gancho.lanza(o, f);
  }
  especial() {
    this.j.alterna();
  }
  /** Recién lanzado no lleva otro en la mano: aparece cuando el brazo vuelve atrás. */
  arma() {
    return super.arma() || (this.J.bast > 0 && !(this.j.c.at > 0.55) ? 'baston' : null);
  }
  repite(d) {
    const J = this.J,
      b = this.j.b.p,
      o = v3(b.x + d.x * 0.3, b.y + 1.05, b.z + d.z * 0.3);
    J.bala('baston', o, J.apuntaA(o, d, 34, 0.13, 46).multiplyScalar(46), J, { eco: 1, como: 'baston' });
    S.lanza();
  }
  rebote(o, d, e) {
    this.J.bala('baston', o, d.multiplyScalar(EFE.rebote.vel), this.J, e);
  }
  verE() {
    const g = this.J.gancho;
    return { k: g.est !== 'libre' ? 0 : 1 - g.cd / GANCHO.recarga };
  }
  verQ() {
    const { lt, ltM, lento } = this.j;
    return { k: lt / ltM, on: lento, t: lt.toFixed(1).replace('.', ',') };
  }
  verB() {
    const J = this.J;
    let s = '';
    for (let i = 0; i < J.bastM; i++) s += `<i class="${i < J.bast ? '' : 'no'}"></i>`;
    return s;
  }
}

export { Cardo };
