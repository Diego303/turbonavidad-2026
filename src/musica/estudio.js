/**
 * Estudio: graba una canción por pistas, cada una en un trozo que se repite sin costura. La cabina las mezcla mientras se juega.
 * Corre en su propio hilo: tarda un par de segundos y no puede quitarle ni un fotograma al juego.
 */
import { CANCIONES } from './canciones.js';
import { Filtro, Pista, bombo, caja, impacto, metal, voz, hz } from './sinte.js';

const ACORDE = { m: [0, 3, 7], M: [0, 4, 7], d: [0, 3, 6, 9], q: [0, 7, 12] };

/** Lo que tiene a mano quien graba: el compás, la tónica y cómo leer una partitura. */
class Mesa {
  constructor(q, sr) {
    this.sr = sr;
    this.pc = q.pc || 16;
    this.com = Math.round((sr * 240) / q.bpm);
    this.raiz = q.raiz;
    this.golpe = this.pc / 4;
    this.hecho = new Map();
  }
  pista(compases, canales) {
    return new Pista(this, compases, canales);
  }
  /** Segundos que duran unos pasos. */
  s(pasos) {
    return (pasos * this.com) / this.pc / this.sr;
  }
  /** Acordes: un compás por palabra, partido con barras. m menor, M mayor, d disminuido y los semitonos desde la tónica. */
  acordes(txt) {
    const l = txt
      .trim()
      .split(/\s+/)
      .map((c) => c.split('/').map((a) => ({ r: +a.slice(1), t: ACORDE[a[0]] })));
    return (paso) => {
      const c = l[Math.floor(paso / this.pc) % l.length];
      return c[Math.floor(((paso % this.pc) / this.pc) * c.length)];
    };
  }
  /**
   * Melodía: `nota:pasos`, con el punto de silencio. `u`: cuánto dura cada paso escrito. Se repite hasta llenar la pista.
   * Si le falta o le sobra una nota, todo lo de detrás entraría corrido: mejor que se queje.
   */
  canta(p, txt, u, f) {
    const l = txt
        .trim()
        .split(/\s+/)
        .map((x) => x.split(':')),
      T = p.compases * this.pc,
      dura = l.reduce((s, [, d = 1]) => s + +d, 0) * u;
    if (T % dura && dura % T) throw new Error(`la melodía dura ${dura} pasos y la pista, ${T}`);
    for (let t = 0; t < T;)
      for (const [n, d = 1] of l) {
        if (t >= T) break;
        if (n !== '.') f(+n, t, d * u);
        t += d * u;
      }
    return p;
  }
  /** Notas de una línea de bajo, un paso por palabra: semitonos sobre el acorde, `!` fuerte, `~` ligada. El 3 es la tercera que toque. */
  sigue(p, txt, ac, oct = 0, largo = 0.72) {
    const l = txt.replace(/\|/g, ' ').trim().split(/\s+/),
      T = p.compases * this.pc,
      o = [];
    for (let k = 0; k < T; k++) {
      const x = l[k % l.length];
      if (x === '.') continue;
      const c = ac(k),
        n = parseInt(x, 10),
        liga = x.includes('~'),
        lig2 = l[(k + 1) % l.length].includes('~');
      o.push({
        i: p.en(k),
        n: this.s(lig2 ? 1.1 : largo) * this.sr,
        f: hz(this.raiz + oct + c.r + (n === 3 ? c.t[1] : n)),
        v: x.includes('!') ? 1 : 0.6,
        liga,
      });
    }
    return o;
  }
  /** Redoble de cuatro compases que sube hasta el golpe. */
  redoble({ f = 190, sirena = 24, v = 1 } = {}) {
    const p = this.pista(4),
      g = this.golpe,
      T = 4 * this.pc,
      C = [0, 1, 2, 3, 4, 5].map((k) => caja(this, { f: f * 2 ** (k / 7), d: 0.05, dr: 0.07, ruido: 0.7 }));
    for (let k = 0; k < T - g;) {
      const x = k / T;
      p.pon(C[Math.min(5, (x * 6) | 0)], p.en(k), v * (0.25 + 0.6 * x));
      k += x < 0.25 ? g : x < 0.5 ? g / 2 : x < 0.75 ? g / (g === 3 ? 3 : 4) : g / (g === 3 ? 6 : 8);
    }
    /* el viento y la sirena se callan un tiempo antes: ese hueco es lo que hace que el golpe caiga */
    const vi = this.pista(4),
      n = vi.en(T - g),
      s = n / this.sr,
      ru = metal(this, { d: 1e3, f: 300, ruido: 1, s });
    vi.pon(ru, 0, 0.5);
    for (let i = 0; i < vi.n; i++) {
      const e = i < n ? (i / n) ** 2 : 0;
      vi.L[i] *= e;
      vi.R[i] *= e;
    }
    vi.filtra('banda', (x) => 350 * 2 ** (x * 5), 1.4);
    p.suma(vi, 1.5);
    const si = this.pista(4).pon(
      voz(this, hz(this.raiz + sirena), s, { n: 5, det: 22, desl: -12, tdesl: s * 0.5, a: s * 0.9, d: 9, sos: 1, corte: 9000, hp: 400 }),
      0,
      0.5,
    );
    p.suma(
      si.filtra('bajo', (x) => 400 * 2 ** (x * 4.2), 1.6),
      0.4,
    );
    return p.sala(0.16, 1.2);
  }
  /** Relleno de un compás para cerrar una vuelta. Suena sobre todo en la segunda mitad. */
  relleno(patron, f = 150, { v = 0.9 } = {}) {
    const p = this.pista(1),
      C = [1, 0.84, 0.7, 0.56].map((k) => bombo(this, { f: f * k, alto: f * 2.6 * k, cae: 0.03, d: 0.1, s: 0.24, sat: 1.6, clic: 0.4 })),
      S = caja(this, { f: 210, dr: 0.08 });
    p.toca(patron, (i, x, k) => {
      p.pon(C[Math.min(3, ((k / this.pc) * 4) | 0)], i, x * v, ((k % 4) - 1.5) * 0.25);
      p.pon(S, i, x * v * 0.55);
    });
    return p.sala(0.14, 0.7);
  }
}

/** Pasa una pista a 16 bits, con el volumen puesto. `mitad`: a media resolución, para lo que no tiene agudos. */
function pasa16(p, db, mitad, una) {
  const mono = p.R === p.L,
    k = 10 ** ((db - (una ? 0 : p.volumen())) / 20),
    q = mitad ? 2 : 1,
    n = Math.floor(p.n / q);
  let pk = 1e-6;
  const can = (mono ? [p.L] : [p.L, p.R]).map((l) => {
    if (mitad) {
      const F = [new Filtro(p.c.sr, p.c.sr * 0.19, 0.54), new Filtro(p.c.sr, p.c.sr * 0.19, 1.3)],
        o = new Float32Array(n);
      for (let i = una ? 0 : -4000; i < p.n; i++) {
        const y = F[1].bajo(F[0].bajo(l[(i + p.n) % p.n]));
        if (i >= 0 && i % 2 === 0 && i / 2 < n) o[i / 2] = y;
      }
      l = o;
    }
    for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(l[i]));
    return l;
  });
  const [L, R] = can.map((l) => {
    const o = new Int16Array(n);
    for (let i = 0; i < n; i++) o[i] = Math.round((l[i] / pk) * 32767);
    return o;
  });
  return { L, R: R || L, n, q, k: (k * pk) / 32767, pico: k * pk };
}

/** Lo que hace falta para empezar. Lo demás llega después: en un móvil son unos segundos menos de silencio. */
const ANTES = 'bhcgawrf';

/** Graba la canción `id` a `sr` muestras por segundo. `entrega` recibe las pistas en dos tandas. */
function graba(id, sr, entrega) {
  const q = CANCIONES[id],
    m = new Mesa(q, sr),
    x = impacto(m),
    toda = {};
  for (const ya of [true, false]) {
    const pistas = ya ? { x: pasa16({ c: m, L: x.l, R: x.r, n: x.l.length }, -3, false, true) } : {};
    for (const [k, [db, f, mitad]] of Object.entries(q.pistas))
      if (ANTES.includes(k) === ya) {
        pistas[k] = pasa16(f(m), db, mitad);
        m.hecho.clear();
      }
    Object.assign(toda, pistas);
    entrega?.({ ya, id, n: q.n, v: q.v, forma: q.forma, sr, com: m.com, pc: m.pc, pistas });
  }
  return { id, n: q.n, v: q.v, forma: q.forma, sr, com: m.com, pc: m.pc, pistas: toda };
}

let bolsa = [],
  ult = null;
/** La siguiente, al azar. No se repite ninguna hasta que han salido todas, ni la última de una vuelta con la primera de la otra. */
function sortea() {
  if (!bolsa.length) bolsa = Object.keys(CANCIONES);
  const l = bolsa.filter((k) => k !== ult);
  ult = l[Math.floor(Math.random() * l.length)];
  bolsa.splice(bolsa.indexOf(ult), 1);
  return ult;
}

/* en su hilo: le piden otra (o una concreta) y contesta con ella */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  self.onmessage = ({ data }) =>
    graba(data.id || sortea(), data.sr, (c) =>
      self.postMessage(c, [...new Set(Object.values(c.pistas).flatMap((p) => [p.L.buffer, p.R.buffer]))]),
    );

export { Mesa, graba, sortea };
