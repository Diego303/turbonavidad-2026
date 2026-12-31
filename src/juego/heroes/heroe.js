/**
 * Lo que un personaje hace a su manera. `Partida` llama a estos ganchos y no sabe quién es:
 *   dispara(o, f) / movil(o, f) / especial(f)   clic, E y Q, al pulsarlas. `o`: de dónde sale; `f`: hacia dónde apunta
 *   mando(x, z, f, dt, dj)                      si devuelve true, lleva él el cuerpo en este paso
 *   paso(dt, dj)                                cada paso, con el tiempo del mundo y con el suyo
 *   fuerza(m, como) / acierta(m, como, d)       en Riesgo: cuánto pega, en múltiplos del base, y qué más pasa al dar
 *   repite(d) / rebote(o, d, e)                 otro disparo igual (Bastón de repuesto) y uno que salta de un enemigo a otro (Caramelo duro)
 *   dibuja(dt)                                  lo suyo que haya por el aire o por el suelo
 *   verE() / verQ() / verB()                    lo que enseña el marcador: { k: de 0 a 1, on: en marcha, t: texto }
 * El golpe de cerca no se reescribe: siempre es `Partida.patea`, y así abre, paga, enciende y devuelve brasas con cualquiera.
 */
import { $, clamp, hayDOM, pon, v3 } from '../../nucleo/util.js';
import { tecla } from '../../nucleo/entrada.js';
import { PERSONAJES, icoHab } from '../personajes.js';

class Heroe {
  constructor(J) {
    this.J = J;
    this.j = J.jug;
    this.d = PERSONAJES[J.quien];
    this.cdP = 0; // hasta el siguiente golpe de cerca
  }
  /** Lo que multiplica a la velocidad. */
  get vel() {
    return 1;
  }
  /** Alcance de más del golpe de cerca. */
  get alcance() {
    return 0;
  }
  /** Cuánto manda por los aires el golpe de cerca, respecto a la patada de Cardo. */
  get lejos() {
    return 1;
  }
  /** Bastones que lleva. Solo Cardo. */
  get bast() {
    return 0;
  }
  dispara(o, f) {
    return this.J.ataca(o, f);
  }
  movil() {}
  especial() {}
  mando() {
    return false;
  }
  paso(dt, dj) {
    this.cdP -= dj;
  }
  /** Qué lleva en la mano. */
  arma() {
    return this.J.lanza ? 'lanza' : null;
  }
  fuerza() {}
  acierta() {}
  /** Un enemigo ha caído. */
  baja() {}
  /** Una esquiva en el último momento: adelanta la Q. */
  justa() {}
  /** Lo que se agacha, si la postura es suya; y de paso coloca lo que haga falta. */
  pose() {}
  /** Se acaba de dar un golpe de cerca, acierte o no. */
  golpea() {}
  /** Ha devuelto una brasa. */
  devuelve() {}
  /** Lo que sigue la cámara, si no es a él. */
  centro() {}
  /** Lo que sube la cámara por encima de eso. */
  get alza() {
    return 0;
  }
  repite() {}
  rebote() {}
  dibuja() {}
  /** Le acaban de hacer daño. */
  herido() {}
  /** Segundos hasta el siguiente gancho. `q`: a qué se había enganchado; nada, si ha fallado. */
  recarga(cd) {
    return cd;
  }
  /** El gancho acaba de tirar de un enemigo. */
  tensa() {}
  /** Un golpe lo mataría: true si sigue en pie por su cuenta. */
  aguanta() {
    return false;
  }
  /** Lo que lleva el gancho en la punta y el color de la cuerda. */
  get punta() {
    return 'baston';
  }
  get soga() {
    return '#fff';
  }
  /** Nada le da mientras tanto. */
  get aSalvo() {
    return false;
  }
  /** Por cuánto se multiplica el daño que recibe. */
  get coraza() {
    return 1;
  }
  /** Algo ha reventado, o un jefe ha golpeado el suelo, en `p` y con radio `r`. */
  asusta() {}
  /** Punto libre y al que se llegue andando, lo más lejos que se pueda en esa dirección, entre `L` y `min` metros. Nada, si no lo hay. */
  sitio(dx, dz, L, min = 1) {
    const w = this.J.w,
      p = this.j.b.p;
    if (!w.cd) w.campo(p.x, p.z);
    for (let l = L; l > min; l -= 0.75)
      for (const k of [0, 0.8, -0.8, 1.7, -1.7]) {
        const x = p.x + dx * l + dz * k,
          z = p.z + dz * l - dx * k;
        if (w.libre(x, z, 0.55) && w.dist(x, z) < 65535) return v3(x, w.piso(x, z, p.y + 1), z);
      }
    return null;
  }
  verE() {
    return { k: 1 };
  }
  verQ() {
    return { k: 1 };
  }
  verB() {
    return '';
  }
  /** Iconos y nombres del marcador, y los de los botones táctiles. */
  rotula() {
    const rie = this.J.run.modo === 'riesgo',
      H = rie ? this.d.hab : { ...this.d.hab, ...this.d.his };
    for (const [id, k] of [
      ['hG', 'gancho'],
      ['hR', 'lento'],
    ]) {
      const e = $(id),
        s = `${this.J.quien} ${rie} ${tecla(k)}`;
      if (e.dataset.s === s) continue;
      e.dataset.s = s;
      e.title = H[k].n;
      e.innerHTML = `${k === 'gancho' || rie ? icoHab(H[k]) : ''}<b></b>${k === 'gancho' || rie ? `<kbd>${tecla(k)}</kbd>` : ''}`;
    }
    for (const k in H) {
      const b = document.querySelector(`#bts [data-k=${k}]`);
      if (b) pon(b, '', H[k].b);
    }
  }
  /** Cuánto les falta a la E y a la Q. En cada fotograma: solo toca la página si cambia. */
  marca() {
    if (!hayDOM) return;
    for (const [id, v] of [
      ['hG', this.verE()],
      ['hR', this.verQ()],
    ]) {
      const e = $(id),
        k = clamp(v.k, 0, 1);
      pon(e, '--k', k.toFixed(id === 'hG' ? 2 : 3));
      pon(e, 'class', v.on ? 'on' : k >= 1 ? 'si' : '');
      pon(e.querySelector('b'), '', v.t ?? '');
    }
  }
}

export { Heroe };
