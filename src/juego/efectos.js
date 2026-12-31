/**
 * Lo que hacen en combate los objetos de Riesgo de Nieve. Cada uno mira cuántas copias se llevan con `n('clave')`.
 *   directo(m, crit, como, cad)  al acertar un golpe de Cardo o de uno de sus objetos
 *   cae(m)                       al caer un enemigo
 *   patea(d) / abre(c)           con cada patada que se da / con cada cosa que se abre
 *   engancha(m)                  al agarrar a alguien con el gancho
 *   paso(dt)                     lo que sigue en marcha: fuego, sangre, hielo, cohetes, estrellas, migas, ayudantes y aliados
 * Cadenas: lo que pega un objeto (`Riesgo.sec`) puede activar otro. `cad` dice por dónde va: `n`, saltos que lleva, y `ya`, qué objetos
 * han salido. `a`, si está, dice qué parte de la suerte da ese golpe. Acaban siempre: cada salto tiene menos suerte, son tres como mucho y ninguno se repite. El fuego no lleva `cad`: no encadena.
 */
import { Aliados } from '../actores/aliados.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { S, ton } from '../nucleo/audio.js';
import { TAU, amor, ang, hyp, lerp, rnd, v3 } from '../nucleo/util.js';

const EFE = {
  /** `k`: lo que queda de la suerte en cada salto. `paso`: rebotes por paso; el resto espera al siguiente. `cola`: cuántos pueden esperar. */
  cadena: { k: 0.5, saltos: 3, paso: 12, cola: 160 },
  tirita: 0.14,
  /** Bastón de repuesto: con qué frecuencia sale otro, por copia. */
  repuesto: 0.2,
  /** Ponche: vida por golpe y copia. */
  ponche: 1,
  prende: { t: 3, cada: 0.5, d: 0.55 },
  aturde: 1.2,
  salto: { p: 0.25, r: 9, d: 0.8 },
  cohete: { p: 0.12, vel: 19, dura: 4 },
  estrella: { cada: 0.35, cae: 0.4, r: 3 },
  nuez: { p: 0.08, r: 2.6, d: 2 },
  /** Sangrado: cada golpe suma una herida. `d`: daño de cada una en cada latido. */
  sangra: { p: 0.1, t: 3, cada: 0.5, d: 0.22, tope: 25 },
  prendeA: { r: 3, mas: 1 },
  bengala: { d: 1.5, lejos: 26 },
  miga: { cura: 8, tope: 24, dura: 9, llama: 5, v: 13 },
  hielo: { p: 0.08, t: 2, r: 3.4, tope: 0.6 },
  iman: { r: 2.5, mas: 1.5, t: 0.5, v: 21 },
  rebote: { r: 13, vel: 46 },
  bola: { cada: 3, tope: 4 },
  /** Medianoche: cuánto más pegan los golpes guardados y cuánto se guardan tras la Q. */
  guarda: 0.5,
  eco: 4,
  mascara: 0.25,
  /** Ayudantes: cuántos se ven como mucho. Los que pasen de ahí hacen disparar más deprisa a los demás. */
  ayuda: { tope: 7, cada: 0.85, al: 15, vel: 34, r: 1.7 },
};
/** Los golpes que son el disparo de alguien. */
const DISPARO = new Set(['baston', 'cabeza', 'escupe', 'aguja', 'moneda', 'oca']);
class Efectos {
  constructor(rie) {
    this.rie = rie;
    this.J = rie.J;
    this.co = []; // cohetes en el aire
    this.ast = []; // estrellas que caen
    this.bec = []; // ayudantes
    this.az = 0; // lo que queda de subidón
    this.es = -1;
    this.pat = null;
    this.reb = 0; // rebotes de este paso
    this.cola = []; // los que esperan
    this.mig = []; // migas de mazapán
    this.pie = null; // última patada contada
    this.nPie = 0;
    this.arr = []; // los que arrastra el imán
    this.eco = 0; // lo que queda para que suene Medianoche, tras usar la Q
    this.lenA = false;
    this.gua = new Set(); // enemigos con golpes guardados
    this.ali = new Aliados(this);
  }
  /** Toda la suerte de los objetos pasa por aquí. `cad.a`: parte que activa ese golpe, si no es limpio. */
  suerte(p, cad) {
    const k = p * EFE.cadena.k ** (cad?.n || 0) * (cad?.a ?? 1);
    for (let i = this.rie.n('decimo'); i >= 0; i--) if (Math.random() < k) return true;
    return false;
  }
  /** Un salto más de la cadena, por el objeto `k`. */
  sigue(k, cad) {
    return { n: (cad?.n || 0) + 1, ya: [...(cad?.ya || []), k] };
  }
  /** Reparte los rebotes entre varios pasos: true si este tiene que esperar. */
  espera(m, d, de, cad) {
    const C = EFE.cadena;
    if (this.reb < C.paso) {
      this.reb++;
      return false;
    }
    /* con la cola llena, pega ya, pero sin seguir la cadena */
    if (this.cola.length < C.cola) this.cola.push([m, d, de, cad]);
    else this.rie.hiere(m, d, de);
    return true;
  }
  directo(m, crit, como, cad) {
    const J = this.J,
      r = this.rie,
      n = (k) => (cad.ya.includes(k) ? 0 : r.n(k)),
      va = (k, p) => n(k) && this.suerte(p, cad);
    r.cura(EFE.ponche * n('ponche') * EFE.cadena.k ** cad.n * (cad.a ?? 1));
    if (va('cerilla', 0.15 * n('cerilla'))) this.prende(m, Math.max(1, 0.15 * n('cerilla')), 'cerilla');
    if (va('acebo', EFE.sangra.p * n('acebo'))) {
      m.san ??= { n: 0, t: 0, s: EFE.sangra.cada };
      m.san.n = Math.min(EFE.sangra.tope, m.san.n + 1);
      m.san.t = EFE.sangra.t;
    }
    if (como === 'patada' && m.hiel) this.estallaHielo(m, 3 + n('carambano'), cad);
    else if (!m.jefe && va('carambano', Math.min(EFE.hielo.tope, EFE.hielo.p * n('carambano')))) this.congela(m);
    if (va('nuez', EFE.nuez.p * n('nuez'))) {
      this.astillas(m.ojo(v3()), '#b5763a', 5);
      this.revienta(m.b.p, EFE.nuez.r, EFE.nuez.d, 'nuez', this.sigue('nuez', cad), 0.12);
    }
    /* lo que dispara quien se juega busca a otro. Lo de los ayudantes no */
    const b = m.por;
    if (b && (como === 'rebote' || (!b.eco && DISPARO.has(como)))) this.rebota(m, b.sal ?? r.n('caramelo'));
    if (!m.jefe && va('espumillon', 0.1 * n('espumillon'))) {
      m.atur = Math.max(m.atur, EFE.aturde);
      J.ono('¡BZZ!', m.b.p, 'p');
    }
    if (va('villancico', EFE.salto.p)) this.salta(m, 1 + 2 * n('villancico'), this.sigue('villancico', cad));
    if (va('cohete', EFE.cohete.p)) {
      const p = J.jug.b.p;
      this.co.push({
        p: v3(p.x, p.y + 2, p.z),
        v: v3(rnd(-4, 4), 9, rnd(-4, 4)),
        o: m,
        d: r.dano * (1.5 + 1.5 * n('cohete')),
        t: 0,
        cad: this.sigue('cohete', cad),
      });
      S.silba(0.3);
    }
    /* una explosión por patada, por muchos que pille */
    if (como === 'patada' && n('traca') && this.pat !== J.pataH) {
      this.pat = J.pataH;
      this.revienta(m.b.p, 3 + 0.4 * n('traca'), 1 + 2 * n('traca'), 'traca', this.sigue('traca', cad));
    }
    if (crit && n('estrella') && J.t > this.es) {
      this.es = J.t + EFE.estrella.cada;
      this.ast.push({ p: m.b.p.clone(), t: 0, cad: this.sigue('estrella', cad) });
    }
  }
  cae(m) {
    const n = (k) => this.rie.n(k),
      p = m.b.p.clone();
    if (n('carbon'))
      this.J.luego(0.1, () => this.revienta(p, 3 + 0.7 * n('carbon'), 1 + 1.5 * n('carbon'), 'carbon', this.sigue('carbon')));
    if (n('azucar')) this.az = 2 + 2 * n('azucar');
    if (n('aguardiente')) {
      const R = EFE.prendeA.r + EFE.prendeA.mas * n('aguardiente');
      this.J.chispa(v3(p.x, p.y + 1, p.z), 14, [3, 3.4, 8]);
      for (const q of this.J.malos) if (!q.ko && q !== m && q.b.p.distanceTo(p) < R) this.prende(q, 1, 'aguardiente');
    }
    if (n('mazapan')) this.deja(p, EFE.miga.cura * n('mazapan'));
    if (n('mascara') && !m.jefe && m.tipo !== 'vigia' && this.ali.cabe && this.suerte(EFE.mascara)) this.ali.levanta(m);
  }
  /** Suelta una miga que cura `c` a quien la coja. */
  deja(p, c) {
    if (this.mig.length >= EFE.miga.tope) return;
    const q = v3(p.x, p.y + 1, p.z);
    this.mig.push({ p: q, a: q.clone(), v: v3(rnd(-2.5, 2.5), 5, rnd(-2.5, 2.5)), t: 0, c });
  }
  /** Le mete fuego. Si ya ardía, manda el más fuerte. */
  prende(m, k, de) {
    const d = this.rie.dano * EFE.prende.d * k;
    if (m.que?.d > d) m.que.t = EFE.prende.t;
    else m.que = { t: EFE.prende.t, s: m.que?.s ?? EFE.prende.cada, d, de };
  }
  congela(m) {
    const J = this.J;
    if (!m.hiel) {
      J.ono('¡CRIC!', m.b.p, 'p');
      S.hiela();
    }
    m.hiel = J.t + EFE.hielo.t;
    m.atur = Math.max(m.atur, EFE.hielo.t);
    m.ap = m.gA = m.c.golpeA = 0;
    m.c.boca = null;
    m.c.hiela(true);
  }
  estallaHielo(m, k, cad) {
    this.deshiela(m);
    this.J.ono('¡CRAC!', m.b.p);
    S.cristal();
    this.astillas(m.ojo(v3()), '#bfe9ff', 12);
    this.revienta(m.b.p, EFE.hielo.r, k, 'carambano', this.sigue('carambano', cad), 0, '#9fe0ff');
  }
  deshiela(m) {
    m.hiel = 0;
    m.atur = Math.min(m.atur, 0.3);
    m.c.hiela(false);
  }
  astillas(p, c, n) {
    for (let i = 0; i < n; i++)
      this.J.tr.pon(p, v3(rnd(-6, 6), rnd(2, 7), rnd(-6, 6)), [rnd(0.1, 0.24), rnd(0.08, 0.3), rnd(0.08, 0.16)], c, 2);
  }
  /** Otro disparo que sale de `m` hacia alguien cercano. `n`: rebotes que le quedan. */
  rebota(m, n) {
    if (n <= 0) return;
    const J = this.J,
      e = this.cerca(m.b.p, EFE.rebote.r, (q) => q !== m && q !== m.por.ya?.[0]);
    if (!e) return;
    const o = v3(m.b.p.x, m.b.p.y + 1.1 * m.c.esc, m.b.p.z),
      d = v3(e.b.p.x, e.b.p.y + 1.1 * e.c.esc, e.b.p.z)
        .sub(o)
        .normalize();
    S.rebota();
    J.luego(0.02, () => J.per.rebote(o, d, { eco: 1, como: 'rebote', sal: n - 1, ya: [m], va: e }));
  }
  /** Bastón de repuesto: a veces sale otro detrás. Con cinco copias, siempre; a partir de ahí, a veces salen tres. */
  repuesto(d) {
    const J = this.J,
      p = EFE.repuesto * this.rie.n('baston');
    for (let i = Math.floor(p) + (p % 1 && this.suerte(p % 1) ? 1 : 0); i > 0; i--) J.luego(0.08 * i, () => J.vivo && J.per.repite(d));
  }
  /** Una patada más, acierte o no. `h`: la lista de pateados, que es otra en cada patada. */
  patea(d, h) {
    if (this.pie === h) return;
    this.pie = h;
    if (!this.rie.n('nevada') || ++this.nPie % EFE.bola.cada) return;
    const l = this.J.objs.a.filter((q) => q.k === 'bola');
    if (l.length < EFE.bola.tope) this.J.objs.rueda(this.J.jug.b.p, d, 'nevada');
  }
  /** Bengalas: cohetes desde lo que se acaba de abrir. Sin nadie cerca, suben y estallan arriba. */
  abre(c) {
    const n = this.rie.n('bengalas'),
      N = n && 3 + 3 * n,
      E = EFE.bengala;
    for (let i = 0; i < N; i++)
      this.J.luego(0.12 + i * 0.07, () => {
        const a = (i / N) * TAU;
        this.co.push({
          p: v3(c.p.x, c.p.y + 1.6, c.p.z),
          v: v3(Math.cos(a) * 6, 11, Math.sin(a) * 6),
          o: this.cerca(c.p, E.lejos),
          d: this.rie.dano * E.d,
          t: 0,
          de: 'bengalas',
          cad: this.sigue('bengalas'),
        });
        S.silba(0.25);
      });
  }
  /** Imán de nevera: los de alrededor vienen detrás. */
  engancha(m) {
    const n = this.rie.n('iman'),
      I = EFE.iman;
    if (!n) return;
    for (const q of this.J.malos)
      if (q !== m && !q.ko && !q.jefe && !q.pesa && !q.preso && q.tipo !== 'vigia' && q.b.p.distanceTo(m.b.p) < I.r + I.mas * n) {
        q.despierta?.();
        if (q.b.suelo) q.b.v.y = 3;
        this.arr.push({ m: q, t: I.t });
      }
  }
  arrastra(dt) {
    const J = this.J,
      p = J.jug.b.p;
    for (const a of this.arr) {
      const { m } = a,
        x = p.x - m.b.p.x,
        z = p.z - m.b.p.z,
        l = hyp(x, z) || 0.01;
      if (m.ko || (a.t -= dt) <= 0 || l < 1.9 || m.b.pared?.v > 6) {
        a.x = true;
        if (m.ko) continue;
        m.tirado = 0;
        m.atur = Math.max(m.atur, 0.8);
        m.b.v.multiplyScalar(0.1);
        m.alerta(false);
        continue;
      }
      m.tirado = 0.1;
      m.b.v.x = (x / l) * EFE.iman.v;
      m.b.v.z = (z / l) * EFE.iman.v;
    }
    if (this.arr.some((a) => a.x)) this.arr = this.arr.filter((a) => !a.x);
  }
  /** Se acaba de usar la Q. */
  q() {
    this.eco = EFE.eco;
  }
  /** ¿Se guardan ahora los golpes? Tras la Q y mientras dure el reloj de la X. */
  get calla() {
    return this.eco > 0 || this.J.jug.lento;
  }
  /** Medianoche: el golpe se apunta y espera a la campanada. */
  aparta(m, d, de) {
    (m.gua ??= {})[de] = (m.gua[de] || 0) + d;
    this.gua.add(m);
  }
  suenan() {
    const J = this.J,
      k = 1 + EFE.guarda * this.rie.n('medianoche');
    let n = 0;
    for (const m of this.gua) {
      const g = m.gua;
      m.gua = null;
      if (m.ko) continue;
      n++;
      J.chispa(m.ojo(v3()), 12, [5, 3, 9]);
      for (const de in g) this.rie.sec(m, g[de] * k, de);
    }
    this.gua.clear();
    if (!n) return;
    J.ono('¡DONG!', J.jug.b.p, 'g');
    J.sacude(0.5);
    J.frena(0.12, 0.1);
    for (const f of [196, 247, 392]) ton(f, 1.1, 0.07, 'triangle');
  }
  /** Explosión de Cardo: `k`, daño en múltiplos del base; `de`, quién la ha hecho. A él no le hace nada. */
  revienta(p, r, k, de, cad, son = 0.35, col) {
    const J = this.J,
      q = p.clone();
    this.rie.estalla(q, r, son, col);
    J.luego(0.03, () => {
      for (const m of J.malos) if (!m.ko && m.b.p.distanceTo(q) < r + (m.jefe ? 1 : 0)) this.rie.sec(m, this.rie.dano * k, de, cad);
    });
  }
  /** El villancico: de uno al más cercano, y de ese al siguiente. */
  salta(m, veces, cad) {
    const ya = new Set([m]);
    for (let a = m; ya.size <= veces;) {
      const b = this.cerca(a.b.p, EFE.salto.r, (q) => !ya.has(q));
      if (!b) break;
      this.rayo(a, b);
      ya.add(b);
      this.rie.sec(b, this.rie.dano * EFE.salto.d, 'villancico', cad);
      a = b;
    }
    if (ya.size > 1) S.notas();
  }
  /** El que está en pie más cerca de `p`. */
  cerca(p, r, vale = () => true) {
    let me = null,
      mm = r;
    for (const m of this.J.malos) {
      const d = m.ko || !vale(m) ? r : m.b.p.distanceTo(p);
      if (d < mm) {
        mm = d;
        me = m;
      }
    }
    return me;
  }
  rayo(a, b) {
    const p = a.ojo(v3()),
      q = b.ojo(v3()),
      o = () => rnd(-0.2, 0.2);
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      this.J.lz.pon(lerp(p.x, q.x, k) + o(), lerp(p.y, q.y, k) + o(), lerp(p.z, q.z, k) + o(), 0, 0, 0, 0.22, 0.16, [2, 7, 3], 1);
    }
  }
  paso(dt) {
    this.az -= dt;
    this.reb = 0;
    while (this.cola.length && this.reb < EFE.cadena.paso) this.rie.sec(...this.cola.shift());
    this.fuego(dt);
    this.sangre(dt);
    this.cohetes(dt);
    this.estrellas(dt);
    this.migas(dt);
    if (this.arr.length) this.arrastra(dt);
    this.ayudantes(dt);
    this.ali.paso(dt);
    this.eco -= dt;
    if (this.lenA && !this.calla) this.suenan();
    this.lenA = this.calla;
  }
  sangre(dt) {
    const J = this.J,
      E = EFE.sangra;
    for (const m of J.malos) {
      if (m.hiel && (m.ko || J.t > m.hiel)) m.ko ? (m.hiel = 0) : this.deshiela(m);
      const q = m.san;
      if (!q) continue;
      if (m.ko || (q.t -= dt) <= 0) {
        m.san = null;
        continue;
      }
      if ((q.s -= dt) > 0) continue;
      q.s += E.cada;
      const p = m.ojo(v3());
      for (let i = 0; i < 4; i++)
        J.lz.pon(p.x, p.y - 0.5, p.z, rnd(-1.6, 1.6), rnd(1, 3), rnd(-1.6, 1.6), rnd(0.25, 0.45), rnd(0.08, 0.15), [2.6, 0.1, 0.16], 1, 12);
      this.rie.sec(m, this.rie.dano * E.d * q.n, 'acebo');
    }
  }
  migas(dt) {
    const J = this.J,
      E = EFE.miga,
      j = J.jug.b.p;
    for (const q of this.mig) {
      q.t += dt;
      q.a.copy(q.p);
      const x = j.x - q.p.x,
        z = j.z - q.p.z,
        l = hyp(x, z) || 0.01;
      if (q.t > 0.35 && l < E.llama) {
        const v = Math.min(l, E.v * dt);
        q.p.x += (x / l) * v;
        q.p.z += (z / l) * v;
        q.p.y = amor(q.p.y, j.y + 0.7, 8, dt);
        if (l < 0.8) {
          q.t = 99;
          this.rie.cura(q.c);
          S.coge();
        }
      } else {
        const y = J.w.h(q.p.x, q.p.z) + 0.16;
        q.v.y -= 18 * dt;
        if (q.p.y > y || q.v.y > 0) q.p.addScaledVector(q.v, dt);
        else q.v.set(0, 0, 0);
        q.p.y = Math.max(q.p.y, y);
      }
    }
    if (this.mig.some((q) => q.t > E.dura)) this.mig = this.mig.filter((q) => q.t <= E.dura);
  }
  fuego(dt) {
    const J = this.J;
    for (const m of J.malos) {
      const q = m.que;
      if (!q) continue;
      if (m.ko || q.t <= 0) {
        m.que = null;
        continue;
      }
      q.t -= dt;
      if (Math.random() < dt * 30) {
        const p = m.ojo(v3());
        J.lz.pon(
          p.x + rnd(-0.3, 0.3),
          p.y + rnd(-0.5, 0.4),
          p.z + rnd(-0.3, 0.3),
          0,
          rnd(1, 3),
          0,
          rnd(0.25, 0.5),
          rnd(0.2, 0.42),
          [6, 1.8, 0.3],
          0.9,
          -2,
        );
      }
      if ((q.s -= dt) <= 0) {
        q.s += EFE.prende.cada;
        this.rie.sec(m, q.d, q.de);
      }
    }
  }
  cohetes(dt) {
    const J = this.J,
      E = EFE.cohete;
    for (const c of this.co) {
      c.t += dt;
      if (!c.o) {
        c.v.y -= 3 * dt;
        c.p.addScaledVector(c.v, dt);
        J.lz.pon(c.p.x, c.p.y, c.p.z, 0, 0, 0, 0.3, 0.2, [7, 2, 0.5], 0.9);
        if (c.t < 0.55) continue;
        c.x = true;
        J.chispa(c.p, 22, [rnd(3, 8), rnd(2, 7), rnd(1, 7)]);
        S.petardo();
        continue;
      }
      if (c.o.ko) c.o = this.cerca(c.p, 60) || c.o;
      if (c.o.ko || c.t > E.dura) {
        c.x = true;
        continue;
      }
      const q = v3(c.o.b.p.x, c.o.b.p.y + 1, c.o.b.p.z).sub(c.p),
        l = q.length() || 1;
      c.v.lerp(q.multiplyScalar(E.vel / l), 1 - Math.exp(-4.5 * dt));
      c.p.addScaledVector(c.v, dt);
      J.lz.pon(c.p.x, c.p.y, c.p.z, 0, 0, 0, 0.3, 0.2, [7, 2, 0.5], 0.9);
      if (l > 0.9 + (c.o.jefe ? 0.6 : 0)) continue;
      c.x = true;
      this.rie.sec(c.o, c.d, c.de || 'cohete', c.cad);
      J.chispa(c.p, 14);
      S.petardo();
    }
    if (this.co.some((c) => c.x)) this.co = this.co.filter((c) => !c.x);
  }
  estrellas(dt) {
    const J = this.J,
      E = EFE.estrella;
    for (const a of this.ast) {
      a.t += dt;
      const k = 1 - a.t / E.cae;
      J.lz.pon(a.p.x + 7 * k, a.p.y + 0.5 + 13 * k, a.p.z - 7 * k, 0, 0, 0, 0.28, 0.34, [9, 7, 1.5], 1);
      if (k > 0) continue;
      J.ono('¡CLIN!', a.p, 'p');
      this.revienta(a.p, E.r, 2 + 4 * this.rie.n('estrella'), 'estrella', a.cad, 0.2);
    }
    if (this.ast.some((a) => a.t >= E.cae)) this.ast = this.ast.filter((a) => a.t < E.cae);
  }
  ayudantes(dt) {
    const J = this.J,
      A = EFE.ayuda,
      p = J.jug.b.p,
      n = this.rie.n('becario'),
      v = Math.min(n, A.tope);
    while (this.bec.length > v) {
      const q = this.bec.pop();
      J.extras = J.extras.filter((c) => c !== q.c);
    }
    while (this.bec.length < v) {
      const q = { c: new Cuerpo({ jug: 1, esc: 0.5, arma: 'baston' }), p: p.clone(), a: p.clone(), t: rnd(1), at: 0, yaw: 0 };
      this.bec.push(q);
      (J.extras ??= []).push(q.c);
    }
    this.bec.forEach((q, i) => {
      const g = J.t * 0.7 + (i / v) * TAU;
      q.a.copy(q.p);
      q.p.x = amor(q.p.x, p.x + Math.cos(g) * A.r, 4, dt);
      q.p.z = amor(q.p.z, p.z + Math.sin(g) * A.r, 4, dt);
      q.p.y = J.w.piso(q.p.x, q.p.z, p.y + 0.4);
      const vx = (q.p.x - q.a.x) / dt,
        vz = (q.p.z - q.a.z) / dt;
      q.c.vel.set(vx, 0, vz);
      q.at = Math.max(0, q.at - dt);
      if (q.at <= 0 && hyp(vx, vz) > 0.4) q.yaw = Math.atan2(vx, vz);
      if ((q.t -= (dt * J.kCad * n) / v) > 0) return;
      q.t = 0.25;
      const e = this.cerca(q.p, A.al, (m) => m.los);
      if (!e) return;
      q.t = A.cada;
      q.at = 0.3;
      const o = v3(q.p.x, q.p.y + 0.8, q.p.z),
        d = v3(e.b.p.x, e.b.p.y + 1, e.b.p.z)
          .sub(o)
          .normalize();
      q.yaw = Math.atan2(d.x, d.z);
      J.bala('baston', o, d.multiplyScalar(A.vel), J, { eco: 1, como: 'duende' });
    });
  }
  /** Los ayudantes, entre un paso y el siguiente. */
  dibuja(dt) {
    this.ali.dibuja(dt);
    for (const q of this.bec) {
      q.c.p.lerpVectors(q.a, q.p, this.J.al);
      q.c.yaw += ang(q.c.yaw, q.yaw) * Math.min(1, dt * 16);
      q.c.at = q.at / 0.3;
      q.c.posa(dt, this.J.w);
    }
  }
}

export { EFE, Efectos };
