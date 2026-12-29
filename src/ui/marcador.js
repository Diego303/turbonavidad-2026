/** Marcador de Riesgo de Nieve. Lee el estado de `Riesgo` y lo pinta; no decide nada. Solo toca la página cuando algo cambia. */
import { FRIO, pideXp } from '../juego/riesgo.js';
import { $, clamp } from '../nucleo/util.js';
import { S } from '../nucleo/audio.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
class Marcador {
  constructor(rie) {
    this.rie = rie;
    this.ya = {};
    this.tramo = -1;
  }
  /** ¿Ha cambiado `v` desde la última vez? */
  cambia(k, v) {
    if (this.ya[k] === v) return false;
    this.ya[k] = v;
    return true;
  }
  texto(id, v) {
    if (this.cambia(id, v)) $(id).textContent = v;
  }
  /** Porcentaje en una variable de CSS. */
  barra(id, prop, v) {
    const s = (clamp(v, 0, 1) * 100).toFixed(1) + '%';
    if (this.cambia(id + prop, s)) $(id).style.setProperty(prop, s);
  }
  pinta() {
    const r = this.rie,
      R = r.R,
      k = r.coef;
    let i = 0;
    while (i < FRIO.length - 1 && k >= FRIO[i + 1][0]) i++;
    if (i !== this.tramo) {
      if (this.tramo >= 0) {
        r.J.grande(FRIO[i][1], 1.4);
        S.alerta();
      }
      this.tramo = i;
      $('rDn').textContent = FRIO[i][1];
    }
    const a = FRIO[i][0],
      b = FRIO[i + 1]?.[0] ?? a * 1.5;
    this.barra('rD', '--p', (i + clamp((k - a) / (b - a), 0, 1)) / FRIO.length);
    this.texto('rDe', 'Etapa ' + R.etapa);
    this.texto('rDt', mmss(R.t));
    this.barra('rV', '--v', r.vida / r.vidaM);
    this.barra('rV', '--x', R.xp / pideXp(R.nivel));
    $('rV').classList.toggle('mal', r.vida < r.vidaM * 0.3);
    this.texto('rVn', `${Math.ceil(r.vida)} / ${Math.round(r.vidaM)}`);
    this.texto('rN', 'Nivel ' + R.nivel);
    this.texto('rO', r.oro);
  }
}

export { Marcador, mmss };
