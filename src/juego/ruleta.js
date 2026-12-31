/** La ruleta del modo historia: 10 segundos con una habilidad loca, 5 sin nada, y otra vez. */
import { LOCURAS, TODAS, ponLoc, quitaLoc, sobre } from './locuras.js';
import { S } from '../nucleo/audio.js';
import { $, TI, baraja, clamp, pon, rng } from '../nucleo/util.js';
import { tecla } from '../nucleo/entrada.js';

const LOCAS = Object.keys(LOCURAS),
  /** Las que pueden salir en Riesgo. */
  LOCAS_RIE = Object.keys(TODAS);
/** Ritmo, en segundos del mundo: el tiempo lento también alarga la habilidad, y es a propósito. */
const RULETA = { activa: 10, pausa: 5, primera: 3, avisa: 1 };
const ICO_LOCA = {
  reloj: '<circle cx="20" cy="23" r="13" fill="#fffdf4"/><path d="M20 15v8l6 4M20 10V5M15 5h10" fill="none" stroke-width="3.2"/>',
  cerveza:
    '<path d="M9 13h16v21H9z" fill="#ffb52e"/><path d="M25 18h6v11h-6" fill="none"/><path d="M8 14q0-7 6-6 4-4 7 0 6-1 5 6z" fill="#fff"/>',
  libro:
    '<path d="M20 11q-8-5-15-2v22q8-3 15 2 7-5 15-2V9q-7-3-15 2z" fill="#fff"/><path d="M20 11v22M9 15l7 1M9 21l7 1M31 15l-7 1M31 21l-7 1" fill="none"/>',
  conga:
    '<path d="M12 8h14l-3 26h-8z" fill="#e2323a"/><ellipse cx="19" cy="9" rx="8" ry="3.5" fill="#fff"/><path d="m31 6 4-3M33 13l5-1M12 20h13" fill="none"/>',
  marioneta:
    '<path d="M6 7h28M20 3v8M10 7l4 12M30 7l-4 12M20 11v6" fill="none"/><circle cx="20" cy="20" r="5" fill="#ffd21f"/><path d="M14 27h12l2 9H12z" fill="#5b7cff"/>',
  gravedad: '<path d="M20 35V13M11 20l9-11 9 11" fill="none" stroke-width="5"/><path d="M6 35h28" fill="none"/>',
  estampida:
    '<path d="M14 35q-3-12 6-16 9 4 6 16z" fill="#a8653a"/><path d="M15 20Q6 17 8 6M12 13 6 12M25 20q9-3 7-14M28 13l6-1" fill="none"/><circle cx="20" cy="31" r="3" fill="#e2323a"/>',
  grito: '<path d="M4 8h32v18H20l-8 9v-9H4z" fill="#ffd21f"/><path d="M20 12v7M20 22.5v.5" fill="none" stroke-width="4"/>',
  trineo: '<path d="M6 14h22v9H8z" fill="#e2323a"/><path d="M4 31h26q6 0 6-7M11 23v8M25 23v8" fill="none" stroke-width="3.5"/>',
};
const icoLoca = (k) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${ICO_LOCA[k]}</svg>`;

class Ruleta {
  constructor(J) {
    this.J = J;
    /* azar propio: no gasta el del mapa. `giro` cambia el orden en cada intento; en el reto no hay, y sale igual para todos */
    this.r = rng(Math.imul((J.def.sem + 1) ^ Math.imul((J.def.giro || 0) + 1, 0x9e3779b1), 0x85ebca6b));
    this.est = 'pausa';
    this.t = this.tM = RULETA.primera;
    this.bolsa = [];
    this.saca();
  }
  /** Bolsa barajada: no se repite ninguna hasta que han salido las ocho, ni la última de una con la primera de la siguiente. */
  saca() {
    const b = this.bolsa;
    if (!b.length) {
      b.push(...LOCAS);
      baraja(this.r, b);
      if (b[0] === this.sig) b.push(b.shift());
    }
    this.sig = b.shift();
  }
  paso(dt) {
    if ((this.t -= dt) > 0) return;
    const J = this.J,
      on = this.est === 'pausa';
    this.est = on ? 'activa' : 'pausa';
    /* lo que se pase de un tramo se descuenta del siguiente: el compás no se va */
    this.tM = RULETA[this.est];
    this.t += this.tM;
    if (on) {
      ponLoc(J, this.sig);
      S.lleno();
      S.coge();
      J.texto(LOCURAS[this.sig].n, sobre(J.jug.b.p));
    } else {
      quitaLoc(J);
      this.saca();
      S.lentoNo();
    }
  }
  /** Marcador. En la pausa pasan todas por delante; el último segundo ya dice cuál toca. */
  pinta() {
    const J = this.J,
      e = $('rul'),
      on = this.est === 'activa',
      fija = on || this.t < RULETA.avisa,
      id = fija ? this.sig : LOCAS[Math.floor(TI.value * 9) % LOCAS.length],
      cd = on && J.locCd > 0 && !(J.locD.apaga && J.loc.activa()),
      k = `${id}${on}${fija}${tecla('loco')}`;
    e.hidden = !J.vivo || !!J.fin;
    pon(e, '--k', (Math.round(clamp(this.t / this.tM, 0, 1) * 200) / 200).toFixed(3));
    if (this.pk !== k) {
      this.pk = k;
      e.innerHTML = `<div class="ico">${icoLoca(id)}<kbd>${tecla('loco')}</kbd></div><div class="tx"><b>${fija ? LOCURAS[id].n : 'Barajando'}</b><span>${on ? LOCURAS[id].co : fija ? 'Prepárate' : 'Descansa, si puedes'}</span></div><em></em>`;
    }
    pon(e.lastElementChild, '', Math.ceil(Math.max(0, this.t)));
    e.classList.toggle('on', on);
    e.classList.toggle('cd', cd);
    $('bts').classList.toggle('loca', on && !cd);
  }
}

export { LOCAS, LOCAS_RIE, RULETA, Ruleta, icoLoca };
