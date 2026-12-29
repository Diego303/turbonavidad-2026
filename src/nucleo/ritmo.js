/**
 * Resolución que aguanta el equipo. Mira lo que tarda cada fotograma y dice a qué escala dibujar.
 * Baja en cuanto hace falta. Subir da un tirón, así que espera a que haya una carga (`sube`); y si luego no llega, vuelve y tarda
 * más en intentarlo otra vez.
 */
const PASOS = [1, 0.87, 0.75, 0.65, 0.57, 0.5];
/** `lento` y `bien`: milisegundos de media a partir de los que baja y por debajo de los que puede subir. */
const RITMO = { n: 40, lento: 18.5, bien: 17.2, corte: 250, espera: 6, tope: 90 };

class Ritmo {
  /** `i`: paso con el que se empieza; el que se quedó la última vez que se jugó. */
  constructor(i = 0) {
    this.i = Math.min(PASOS.length - 1, Math.max(0, i | 0));
    this.espera = RITMO.espera;
    this.buenas = this.prueba = 0;
    this.sobra = false; // va tan suelto que se podría subir
    this.limpia();
  }
  get escala() {
    return PASOS[this.i];
  }
  /** Olvida lo medido: tras una carga, los fotogramas de antes no dicen nada. */
  limpia() {
    this.l = [];
  }
  /** Apunta un fotograma de `ms`. Devuelve true si ha bajado la escala. */
  mira(ms) {
    if (ms > RITMO.corte) return false;
    if (this.l.push(ms) < RITMO.n) return false;
    /* los cuatro peores no cuentan: un tirón suelto no es un equipo lento */
    const l = this.l.sort((a, b) => a - b).slice(0, -4),
      m = l.reduce((s, v) => s + v, 0) / l.length,
      i = this.i;
    this.limpia();
    if (m > RITMO.lento) {
      if (this.prueba) this.espera = Math.min(RITMO.tope, this.espera * 2.5);
      this.i = Math.min(PASOS.length - 1, i + (m > 28 ? 2 : 1));
      this.buenas = this.prueba = 0;
      this.sobra = false;
    } else {
      if (this.prueba) this.prueba--;
      if (m > RITMO.bien || !i) this.buenas = 0;
      else if (++this.buenas >= this.espera) this.sobra = true;
    }
    return this.i !== i;
  }
  /** En una carga: sube un paso si sobra equipo. Devuelve true si ha subido. */
  sube() {
    if (!this.sobra) return false;
    this.i--;
    this.sobra = false;
    this.buenas = 0;
    this.prueba = 3;
    return true;
  }
}

export { PASOS, RITMO, Ritmo };
