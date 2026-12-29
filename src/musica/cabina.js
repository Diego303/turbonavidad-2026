/**
 * Cabina: mezcla las pistas de una canción en directo, según lo que pase en la partida.
 * Corre en el hilo del sonido, así que ni un tirón del juego ni una carga la cortan. Aquí no se crea nada mientras suena.
 */
const PISTAS = [...'bhcgGatswrf'],
  BOMBO = PISTAS.indexOf('b'),
  RELLENO = PISTAS.indexOf('f'),
  CORTA = PISTAS.map((k) => 'Gats'.includes(k)), // las que tartamudean al cerrar un bloque
  TROZO = 128;
/** `sube` y `baja`: tensión con la que empieza la persecución y con la que se da por acabada. `vol`: cuánto suena cada estado. */
const CABINA = { sube: 0.5, baja: 0.22, vol: { espera: 1.15, ronda: 0.9, caza: 1 }, entra: 0.02, sale: 0.35, empuje: 0.62 };

/** 'bhg:8 wr:4' → los bloques, con sus pistas y sus compases. */
const lee = (t) =>
  t
    .trim()
    .split(/\s+/)
    .map((x) => x.split(':'))
    .map(([p, n]) => ({ n: +n, si: PISTAS.map((k) => p.includes(k)) }));

/** Una canción puesta a sonar. */
class Plato {
  constructor(c, sr, est) {
    this.c = c;
    this.v = c.sr / sr;
    this.f = { espera: lee(c.forma.espera), ronda: lee(c.forma.ronda), caza: lee(c.forma.caza) };
    this.t = PISTAS.map((k) => c.pistas[k]); // las que aún no han llegado se saltan
    this.g = new Float64Array(PISTAS.length);
    this.va = 1 - Math.exp(-1 / (0.004 * sr));
    this.x = -1; // por dónde va el golpe de entrada; -1, callado
    this.vol = 0;
    this.kv = CABINA.vol[est];
    this.obj = 1; // a cero, se está yendo, y tarda `sale` segundos
    this.sale = CABINA.sale;
    this.b = null;
    this.pon(est, 0);
  }
  /** Salta al bloque `i` del estado `e`. */
  pon(e, i) {
    const antes = this.b;
    this.e = e;
    this.i = i % this.f[e].length;
    this.b = this.f[e][this.i];
    this.pos = 0;
    this.lim = this.c.com / this.c.pc;
    this.atras = 0;
    /* golpe al entrar el bombo tras un hueco y al empezar la persecución */
    if (this.b.si[BOMBO] && (!antes?.si[BOMBO] || (e === 'caza' && !i))) this.x = 0;
  }
  /** Al acabar cada paso. Cada medio compás se decide si se cambia. */
  corte(ten, vivo) {
    const { com, pc } = this.c,
      paso = Math.round((this.pos * pc) / com),
      medio = (paso * 2) / pc,
      fal = this.b.n * pc - paso;
    this.lim = ((paso + 1) * com) / pc;
    /* cierre: lo que canta se queda atascado, de dos en dos pasos y luego de uno en uno */
    const k = pc / 2 - fal;
    this.atras = this.b.n > 4 && this.b.si[BOMBO] && k >= 0 ? (fal > 2 ? k - (k % 2) : k) : 0;
    if (medio % 1) return;
    const quiere = !vivo ? 'espera' : ten > (this.e === 'caza' ? CABINA.baja : CABINA.sube) ? 'caza' : 'ronda';
    /* a más, enseguida. A menos, al cerrar una frase de cuatro compases */
    if (quiere !== this.e && (this.e !== 'caza' || !vivo || medio % 8 === 0)) this.pon(quiere, 0);
    else if (medio >= this.b.n * 2) this.pon(this.e, this.i + 1);
  }
  /** Suma `n` muestras a `L` y `R`. `k`: a qué velocidad gira el plato. */
  suma(L, R, n, k, ten, vivo) {
    const { t, g, va } = this,
      { com, pc, pistas } = this.c,
      paso = this.v * k;
    for (let i0 = 0; i0 < n;) {
      const m = Math.min(n - i0, Math.max(1, Math.ceil((this.lim - this.pos) / paso))),
        /* el último medio compás de un bloque largo es del relleno: el bombo se aparta */
        cierra = this.b.n > 4 && this.b.si[BOMBO] && this.pos > (this.b.n - 0.5) * com - 2;
      for (let q = 0; q < t.length; q++) {
        const p = t[q];
        if (!p) continue;
        const o = q === RELLENO ? (cierra ? p.k : 0) : this.b.si[q] && !(cierra && q === BOMBO) ? p.k : 0;
        let y = g[q];
        if (!o && y < 1e-8) continue;
        const a = p.L,
          b = p.R,
          N = p.n,
          v = paso / p.q;
        let x = ((this.pos - (CORTA[q] ? (this.atras * com) / pc : 0)) / p.q) % N;
        for (let i = i0; i < i0 + m; i++) {
          const j = x | 0,
            f = x - j,
            j2 = j + 1 >= N ? 0 : j + 1;
          y += (o - y) * va;
          L[i] += (a[j] + (a[j2] - a[j]) * f) * y;
          R[i] += (b[j] + (b[j2] - b[j]) * f) * y;
          if ((x += v) >= N) x -= N;
        }
        g[q] = o || y > 1e-8 ? y : 0;
      }
      if (this.x >= 0) {
        const p = pistas.x;
        for (let i = i0; i < i0 + m && this.x < p.n; i++, this.x += paso) {
          L[i] += p.L[this.x | 0] * p.k;
          R[i] += p.R[this.x | 0] * p.k;
        }
        if (this.x >= p.n) this.x = -1;
      }
      this.pos += m * paso;
      i0 += m;
      if (this.pos >= this.lim) this.corte(ten, vivo);
    }
  }
}

class Cabina {
  constructor(sr) {
    this.sr = sr;
    this.dis = new Map(); // canciones grabadas
    this.act = this.va = null; // la que suena y la que se va
    this.quiere = null; // la pedida, si aún se está grabando
    this.k = this.kO = 1;
    this.ten = 0;
    this.vivo = false;
    this.l = new Float32Array(TROZO);
    this.r = new Float32Array(TROZO);
  }
  /** Llega una canción grabada. Se sueltan las que ya no hacen falta: cada una ocupa unos 20 MB. */
  carga(c) {
    const ya = this.dis.get(c.id);
    if (ya) {
      /* segunda tanda de pistas de una que ya estaba */
      Object.assign(ya.pistas, c.pistas);
      for (const p of [this.act, this.va]) if (p?.c === ya) p.t = PISTAS.map((k) => ya.pistas[k]);
      return;
    }
    this.dis.set(c.id, c);
    if (this.quiere === c.id) this.pon(c.id);
    for (const id of this.dis.keys()) if (id !== c.id && id !== this.act?.c.id && id !== this.quiere) this.dis.delete(id);
  }
  /** Pone una canción. Si es la que suena, vuelve a entrar desde el golpe. */
  pon(id) {
    const c = this.dis.get(id);
    this.quiere = id;
    if (!c) return;
    if (this.act?.c === c) this.act.sale = 0.04;
    this.quita();
    this.act = new Plato(c, this.sr, this.vivo ? 'ronda' : 'espera');
    this.k = this.kO;
  }
  quita() {
    if (!this.act) return;
    this.va = this.act;
    this.va.obj = 0;
    this.act = null;
  }
  /** Lo que pasa en la partida: velocidad, tensión y si se está jugando. */
  sigue({ k, ten, vivo }) {
    this.kO = k;
    this.ten = ten;
    this.vivo = vivo;
  }
  /** Órdenes que llegan del juego. */
  oye(d) {
    if (d.c) this.carga(d.c);
    if (d.sigue) this.sigue(d.sigue);
    if (d.pon) this.pon(d.pon);
    if (d.quita) {
      this.quita();
      this.quiere = null;
    }
  }
  mezcla(L, R) {
    for (let i0 = 0; i0 < L.length; i0 += TROZO) this.trozo(L, R, i0, Math.min(TROZO, L.length - i0));
  }
  trozo(L, R, i0, n) {
    if (!this.act && !this.va) return;
    const { l, r, sr } = this;
    this.k += (this.kO - this.k) * (1 - Math.exp(-n / (0.07 * sr)));
    for (const p of [this.va, this.act]) {
      if (!p) continue;
      l.fill(0);
      r.fill(0);
      p.suma(l, r, n, this.k, this.ten, this.vivo);
      const dv = (p.obj ? 1 / CABINA.entra : -1 / p.sale) / sr;
      for (let i = 0; i < n; i++) {
        p.vol = Math.min(1, Math.max(0, p.vol + dv));
        p.kv += (CABINA.vol[p.e] - p.kv) * 0.0002;
        const v = p.vol * p.kv * CABINA.empuje;
        L[i0 + i] += l[i] * v;
        R[i0 + i] += r[i] * v;
      }
    }
    if (this.va && !this.va.vol) this.va = null;
    /* tope suave: la suma de todo no llega nunca a recortarse */
    for (let i = i0; i < i0 + n; i++) {
      const a = Math.min(3, Math.max(-3, L[i])),
        b = Math.min(3, Math.max(-3, R[i]));
      L[i] = (a * (27 + a * a)) / (27 + 9 * a * a);
      R[i] = (b * (27 + b * b)) / (27 + 9 * b * b);
    }
  }
}

if (typeof registerProcessor !== 'undefined')
  registerProcessor(
    'cabina',
    class extends AudioWorkletProcessor {
      constructor() {
        super();
        const c = (this.c = new Cabina(sampleRate));
        this.port.onmessage = (e) => c.oye(e.data);
      }
      process(_, [[L, R]]) {
        this.c.mezcla(L, R);
        return true;
      }
    },
  );

export { CABINA, Cabina, PISTAS };
