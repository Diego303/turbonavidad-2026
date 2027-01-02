/**
 * Fluidez. Decide a qué escala se dibuja y cada cuántos refrescos de la pantalla, para que los fotogramas salgan siempre al mismo compás.
 *
 * Lo que más se nota no es cuántos hay: es que no vayan a trompicones. Una pantalla de 144 Hz con una gráfica justa daba uno cada dos refrescos,
 * luego cada tres y vuelta a dos. Se elige un compás que el equipo aguante (`cada`) y la imagen se ajusta para llegar siempre a tiempo.
 * Ajustarla no cuesta nada (`render.escalaA`), así que se hace poco a poco y en cualquier momento.
 *
 * Cuando el navegador deja cronometrar la gráfica se usa ese dato. Así, si lo que va justo es el procesador, no se pierde nitidez para nada.
 */
/** Entre qué escalas se mueve cada ajuste de calidad. Por encima de 1 solo si hay gráfica de sobra: la línea sale más fina. */
const CALIDAD = { auto: [0.5, 1.5], alta: [1, 1.5], baja: [0.5, 0.75] };
const RITMO = {
  /** Fotogramas por decisión. */
  n: 14,
  /**
   * Qué parte del compás puede ocupar la gráfica. El escritorio y el resto del navegador se llevan lo demás, y cuánto depende del equipo: con una
   * Intel, al 79 % se escapaba uno de cada diez fotogramas y al 65 %, ninguno. Se empieza en `quiere`, y va de `suelo` a `cima` según se llegue.
   */
  quiere: 0.74,
  suelo: 0.5,
  cima: 0.84,
  /** Cuánto hay que pasarse o quedarse corto para tocar la escala. */
  sobra: 0.08,
  falta: 0.06,
  /** Parte del tiempo de la gráfica que no depende de la escala. */
  fijo: 0.22,
  /** El compás más largo que se busca, en milisegundos: 60 por segundo. */
  largo: 17.4,
  /** Escala mínima con la que merece la pena ir al doble de fotogramas. */
  digna: 0.85,
  /** A todo lo que da la pantalla: qué parte de fotogramas tarde se aguanta. Uno de cada diez no se nota; ir a la mitad para siempre, sí. */
  pierde: 0.3,
  /** Un fotograma tan largo es una carga o una pestaña oculta. */
  corte: 250,
  /** Segundos que espera antes de volver a probar algo que no salió bien, y el máximo. */
  espera: 8,
  tope: 90,
  /**
   * Bajar la imagen tiene que acelerar la gráfica: al menos esta parte de lo que tocaría, mirado durante `juicio` decisiones. Una integrada baja de
   * marcha si va desahogada, y entre el 75 y el 50 % tardaba lo mismo: era perder nitidez a cambio de nada.
   */
  gana: 0.35,
  juicio: 4,
  /** Parte del compás a partir de la que una imagen que no puede bajar más deja de esperar al refresco que toca, y con la que vuelve a esperarlo. */
  suelta: 0.88,
  junta: 0.78,
  /** De cuánto en cuánto se mueve la escala: con pasos más finos la trama estaría siempre bailando. */
  paso: 1 / 32,
};
const cuantos = (v) => Math.round(v / RITMO.paso) * RITMO.paso;

class Ritmo {
  /** `e`: escala con la que se empieza, la última de la otra vez. `cal`: el ajuste de calidad. `max`: hasta dónde deja subir la gráfica. */
  constructor(e = 1, cal = 'auto', max = 1) {
    this.escala = e > 0 ? e : 1;
    this.max = max;
    this.T = 0; // lo que tarda la pantalla en refrescarse
    this.libres = [];
    this.rapido = false; // a tantos fotogramas como dé la pantalla
    this.t = this.no = this.noR = 0;
    this.esp = this.espR = RITMO.espera;
    this.espT = RITMO.espera / 2;
    this.techo = RITMO.quiere;
    this.noT = 0;
    this.suelto = false; // no llega al compás ni puede bajar la imagen: dibuja en cuanto puede
    this.piso = this.noP = 0; // por debajo de esta escala no se gana nada, y hasta cuándo se da por bueno
    this.espP = RITMO.espera;
    this.olvida();
    this.limita(cal);
    this.limpia();
  }
  /** Sin sombra de contacto: solo en la calidad ligera. */
  get ligera() {
    return this.cal === 'baja';
  }
  /** Cada cuántos refrescos se dibuja. */
  get cada() {
    if (!this.T || this.rapido) return 1;
    return Math.max(1, Math.floor(RITMO.largo / this.T));
  }
  /** Cambia el ajuste de calidad. Devuelve true si cambia algo. */
  limita(cal) {
    const a = this.escala,
      l = this.ligera;
    this.cal = CALIDAD[cal] ? cal : 'auto';
    const [x, y] = CALIDAD[this.cal];
    this.a = x;
    this.b = Math.max(x, Math.min(y, this.max));
    this.escala = Math.min(this.b, Math.max(x, this.escala));
    return this.escala !== a || this.ligera !== l;
  }
  /** Olvida lo medido: tras una carga, los fotogramas de antes no dicen nada. */
  limpia() {
    this.l = [];
    this.g = [];
    this.c = [];
    this.cu = [];
    this.cA = 0;
  }
  /** Lo que tarda la gráfica a esta escala, y a la de antes de bajar. */
  olvida() {
    this.ant = null;
    this.gs = this.gn = 0;
  }
  /**
   * Apunta lo que ha pasado entre dos refrescos sin dibujar nada entre medias: es lo que tarda la pantalla. `quieto`: está en pausa.
   * Jugando, la gráfica puede seguir con el fotograma anterior y parecer que la pantalla es más lenta: eso solo se cree en pausa.
   */
  refresco(ms, quieto = false) {
    if (ms < 2 || ms > 60) return;
    if (quieto !== this.quieto) this.libres = [];
    this.quieto = quieto;
    if (this.libres.push(ms) < 24) return;
    const l = this.libres.sort((a, b) => a - b),
      m = l[l.length >> (quieto ? 1 : 2)];
    if (!this.T || m < this.T - 0.6 || (quieto && m > this.T + 0.6)) {
      this.T = m;
      this.limpia();
    }
    this.libres = [];
  }
  /** ¿Toca dibujar? `ms`: lo que ha pasado desde el último fotograma dibujado. */
  toca(ms) {
    return ms >= ((this.suelto ? 1 : this.cada) - 0.5) * this.T;
  }
  /** Apunta un fotograma: lo que ha durado y lo que han tardado la gráfica y el procesador. Devuelve true si cambia la escala. */
  mira(ms, gpu = 0, cpu = 0) {
    if (ms > RITMO.corte) return false;
    this.t += ms / 1e3;
    this.l.push(ms);
    this.g.push(gpu);
    this.c.push(cpu);
    /* el retraso de un fotograma lo causa el anterior, o él mismo. Si el procesador iba cargado, la gráfica no tiene la culpa */
    this.cu.push(Math.max(cpu, this.cA));
    this.cA = cpu;
    if (this.l.length < RITMO.n) return false;
    const T = this.T || 1000 / 60,
      B = T * this.cada,
      tarde = this.l.filter((v) => v > B + T * 0.5 + 1).length / this.l.length,
      /* por poco: lo que se retrasa mucho es una carga, no la gráfica */
      poco = this.l.filter((v, i) => v > B + T * 0.5 + 1 && v < B + T * 2.6 && this.cu[i] < B * 0.62).length / this.l.length,
      med = (l) => l.sort((a, b) => a - b)[l.length >> 1],
      g = med(this.g),
      c = med(this.c),
      e = this.escala;
    this.limpia();
    if (g) {
      this.aprende(g, poco, B);
      this.conGPU(g, c, tarde, T, B);
    } else this.sinGPU(tarde);
    this.escala = Math.min(this.b, Math.max(this.a, cuantos(this.escala)));
    if (g) this.juzga(g, e, B);
    return this.escala !== e;
  }
  /** Qué escala haría falta para que la gráfica tarde `q` si ahora tarda `g`. */
  para(q, g) {
    const f = RITMO.fijo * g;
    return this.escala * Math.sqrt(Math.max(0.1, (q - f) / (g - f)));
  }
  /** Mira si bajar la imagen ha servido de algo y, si no, lo deshace. `e`: la escala con que se ha medido `g`. */
  juzga(g, e, B) {
    const fondo = this.escala <= this.a + 1e-6;
    if (this.cada < 2 || !fondo || g < B * RITMO.junta) this.suelto = false;
    else if (g > B * RITMO.suelta) this.suelto = true;
    this.gs += g;
    this.gn++;
    if (this.escala > e) return this.olvida();
    if (this.escala < e) {
      this.ant ??= { e, g: this.gs / this.gn };
      this.gs = this.gn = 0;
      return;
    }
    const q = this.ant;
    if (!q || this.gn < RITMO.juicio) return;
    const baja = q.g * (1 - RITMO.fijo) * (1 - (e / q.e) ** 2);
    if (q.g - this.gs / this.gn < baja * RITMO.gana) {
      this.escala = this.piso = q.e;
      this.noP = this.t + this.espP;
      this.espP = Math.min(RITMO.tope, this.espP * 2);
    }
    this.olvida();
  }
  /** Aprende cuánto puede ocupar la gráfica en este equipo: si se llega tarde, menos; si pasa un rato bien, un poco más. */
  aprende(g, tarde, B) {
    /* un tropiezo suelto no cuenta: tiene que repetirse un segundo entero */
    this.tar = (this.tar || 0) * 0.78 + tarde * 0.22;
    if (this.tar > 0.05 && g > B * RITMO.suelo) {
      this.tar = 0;
      /* si ya se había subido y no ha salido bien, se tarda más en volver a probar */
      if (this.subio) this.espT = Math.min(RITMO.tope, this.espT * 2);
      this.subio = false;
      this.techo = Math.max(RITMO.suelo, Math.min(this.techo, g / B) - 0.025);
      this.noT = this.t + this.espT;
    } else if (this.t > this.noT && this.techo < RITMO.cima) {
      this.techo += 0.01;
      this.subio = true;
      this.noT = this.t + 0.5;
    }
  }
  conGPU(g, c, tarde, T, B) {
    const Q = this.techo;
    /* con una pantalla rápida y equipo de sobra, a todo lo que dé. Si luego no llega, se vuelve y se tarda más en probar otra vez */
    if (!this.rapido && this.cada > 1 && this.t > this.noR && c < T * 0.95 && this.para(T * Q, g) > Math.max(this.a, RITMO.digna)) {
      this.rapido = true;
      this.espR = Math.min(RITMO.tope, this.espR * 2);
      this.escala = Math.min(this.escala, this.para(T * Q, g));
      return;
    }
    if (this.rapido && Math.floor(RITMO.largo / T) > 1) {
      /* manda si se llega o no: el procesador puede gastar de media casi un refresco entero y llegar, porque la gráfica trabaja a la vez */
      const falta = this.para(T * Math.max(Q, RITMO.cima), g) < Math.max(this.a * 0.96, RITMO.digna * 0.92);
      this.mal = (this.mal || 0) * 0.8 + (falta ? 0.25 : 0) + (tarde > RITMO.pierde ? 0.25 : 0);
      if (this.mal > 0.9) {
        this.rapido = false;
        this.noR = this.t + this.espR;
        this.mal = 0;
        return;
      }
    }
    if (g > B * (Q + RITMO.falta) || (tarde > 0.1 && g > B * Q)) {
      /* si aún cabe en el compás, antes de seguir bajando se mira si lo último ha servido */
      if (g < B && this.ant) return;
      const s = Math.max(this.escala * 0.75, this.para(B * Q, g));
      this.escala = g < B && this.t < this.noP ? Math.max(s, Math.min(this.escala, this.piso)) : s;
    } else if (g < B * (Q - RITMO.sobra)) this.escala = Math.min(this.escala + 2 * RITMO.paso, this.para(B * Q, g));
  }
  /** Sin cronómetro solo se sabe si se llega o no: baja si no se llega y prueba a subir de vez en cuando. Por encima de 1, ni probarlo. */
  sinGPU(tarde) {
    if (tarde > 0.3) {
      if (this.prueba) this.esp = Math.min(RITMO.tope, this.esp * 2);
      this.escala *= tarde > 0.8 ? 0.85 : 0.94;
      this.no = this.t + this.esp;
      this.prueba = false;
    } else if (this.t > this.no && this.escala < Math.min(1, this.b)) {
      this.escala += RITMO.paso;
      this.prueba = true;
      this.no = this.t + 1.5;
    }
  }
}

export { CALIDAD, RITMO, Ritmo };
