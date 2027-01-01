/**
 * Calidad que aguanta el equipo. Mira lo que tarda cada fotograma y dice a qué escala dibujar.
 * Lo primero que se quita no es nitidez: es la sombra de contacto (`ligera`), que es un décimo del fotograma. El resplandor se queda:
 * sin él se apagan los visores de los guardias, y por ahí se les ve venir.
 * Baja en cuanto hace falta. Subir da un tirón, así que espera a que haya una carga (`sube`); y si luego no llega, vuelve y tarda
 * más en intentarlo otra vez.
 */
const PASOS = [1, 1, 0.87, 0.75, 0.65, 0.57, 0.5];
/** Entre qué pasos se mueve cada ajuste de calidad. La ligera empieza en el 75 %. */
const CALIDAD = { auto: [0, PASOS.length - 1], alta: [0, 0], baja: [3, PASOS.length - 1] };
/** `lento` y `bien`: milisegundos de media a partir de los que baja y por debajo de los que puede subir. */
const RITMO = { n: 40, lento: 18.5, bien: 17.2, corte: 250, espera: 6, tope: 90 };

class Ritmo {
  /** `i`: paso con el que se empieza; el que se quedó la última vez que se jugó. `cal`: el ajuste de calidad. */
  constructor(i = 0, cal) {
    this.i = i | 0;
    this.limita(cal);
    this.espera = RITMO.espera;
    this.buenas = this.prueba = 0;
    this.sobra = false; // va tan suelto que se podría subir
    this.limpia();
  }
  get escala() {
    return PASOS[this.i];
  }
  /** Sin sombra de contacto. */
  get ligera() {
    return this.i > 0;
  }
  /** Cambia el ajuste de calidad. Devuelve true si hay que volver a montar la imagen. */
  limita(cal) {
    const i = this.i,
      [a, b] = CALIDAD[cal] || CALIDAD.auto;
    this.a = a;
    this.b = b;
    this.i = Math.min(b, Math.max(a, i));
    return this.i !== i;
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
      /* si va muy lento, dos tallas de golpe; quitar solo la sombra de contacto no cuenta como una */
      this.i = Math.min(this.b, m > 28 ? Math.max(1, i) + 2 : i + 1);
      this.buenas = this.prueba = 0;
      this.sobra = false;
    } else {
      if (this.prueba) this.prueba--;
      if (m > RITMO.bien || i <= this.a) this.buenas = 0;
      else if (++this.buenas >= this.espera) this.sobra = true;
    }
    return this.i !== i;
  }
  /** En una carga: sube un paso si sobra equipo. Devuelve true si ha subido. */
  sube() {
    if (!this.sobra || this.i <= this.a) return false;
    this.i--;
    this.sobra = false;
    this.buenas = 0;
    this.prueba = 3;
    return true;
  }
}

export { CALIDAD, PASOS, RITMO, Ritmo };
