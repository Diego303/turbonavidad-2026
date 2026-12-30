/**
 * Riesgo de Nieve: partida sin final, con vida, daño, galletas y objetos que se acumulan. Números y reglas, en `docs/MODOS.md`.
 * Es una misión más: `Partida` la llama por los ganchos de `RIESGO` y guarda el estado en `J.rie`. Lo que pasa de etapa en etapa es `run`.
 * Nada de aquí dibuja: las señales del suelo están en `mundo/senales.js` y el marcador, en `ui/marcador.js`.
 */
import { BORDE, TEMAS } from '../mundo/mapaRiesgo.js';
import { TAU, baraja, clamp, hyp, pick2, rng, rnd, v3 } from '../nucleo/util.js';
import { FX } from '../nucleo/render.js';
import { JUG } from '../actores/jugador.js';
import { S, ton } from '../nucleo/audio.js';
import { crea } from '../actores/especiales.js';
import { JEFES, Jefe } from '../actores/jefes.js';
import { REV } from '../actores/revoltosos.js';
import { BOTIN, sacaBotin } from './botin.js';
import { Cosas, SUERTE, galletas } from './cosas.js';
import { EFE, Efectos } from './efectos.js';
import { LOCURAS, ponLoc } from './locuras.js';
import { deGolpe } from './cuenta.js';
import { Senales } from '../mundo/senales.js';

const RIE = {
  vida: 110,
  vidaNiv: 32,
  dano: 20,
  danoNiv: 4.2,
  regen: 1.1,
  minuto: 0.2,
  etapa: 1.15,
  tope: 20,
  /** Cúpulas: segundos dentro para cargarlas y radio. La baliza tarda `cupulaMas` más por etapa. */
  cupula: 45,
  cupulaMas: 4,
  cupulaR: 11,
  totem: 13,
  totemR: 7,
  /** Enemigos de élite: desde qué coeficiente, y cuánto más aguantan, pegan, cuestan y dan. */
  elite: { desde: 1.9, vida: 3.2, dano: 1.4, por: 4, radio: 2.8, aviso: 0.9, frio: 1.4 },
  /** Precio base de un cofre y lo que paga acabar con los cinco del desafío. */
  cofre: 25,
  desafio: 20,
  /** Lo que cambia respecto a la historia: aquí se pega sin parar. */
  vuelve: 3,
  bastones: 4,
  porBaja: 0.25,
  lanza: 0.25,
  /** Daño de cada golpe, en múltiplos del daño base. */
  golpe: {
    baston: 1.7,
    cabeza: 2.6,
    patada: 2.5,
    puño: 1.1,
    bola: 1.6,
    boom: 3,
    domino: 1.6,
    pared: 2,
    objeto: 2.6,
    reno: 4,
    trineo: 2.4,
    grito: 2.2,
    pala: 2.6,
    suelta: 9,
    sorpresa: 4,
    duende: 0.9,
    rebote: 1.4,
    nevada: 1,
  },
  /** Los que repiten contacto: como mucho un golpe cada tantos segundos. */
  roce: { domino: 0.5, objeto: 0.5, reno: 0.45, trineo: 0.4, grito: 0.5, nevada: 0.5 },
  dMalo: {
    tira: 13,
    pala: 17,
    bruto: 30,
    mortero: 24,
    vigia: 15,
    escudo: 16,
    cencerro: 10,
    perro: 12,
    petardero: 28,
    tambor: 10,
    falso: 10,
    boom: 22,
    jefe: 34,
  },
  vMalo: {
    tira: 42,
    pala: 56,
    mortero: 50,
    vigia: 40,
    bruto: 170,
    escudo: 62,
    cencerro: 48,
    perro: 34,
    petardero: 30,
    tambor: 64,
    falso: 70,
  },
  oro: { tira: 6, pala: 6, mortero: 8, vigia: 8, bruto: 18, escudo: 9, cencerro: 10, perro: 5, petardero: 7, tambor: 12, falso: 10 },
  /** Lo que le cuesta al director cada uno y desde qué coeficiente lo manda. */
  coste: { tira: 8, pala: 8, mortero: 12, bruto: 26, escudo: 13, cencerro: 14, perro: 7, petardero: 10, tambor: 18 },
  desde: { tira: 0, pala: 0, mortero: 0, perro: 0, petardero: 1.15, bruto: 1.25, escudo: 1.3, cencerro: 1.45, tambor: 1.6 },
  /** De los que apoyan, cuántos como mucho a la vez. */
  apoyo: { tambor: 2, cencerro: 2 },
  /** Altar de la montaña: cuántas veces suelta el jefe lo suyo. */
  montana: 2,
  /** Tienda: con qué frecuencia sale la puerta y cuántas etapas seguidas puede faltar. */
  tienda: { sale: 0.4, falta: 2 },
};
/** Tramos del medidor de frío: desde qué coeficiente y cómo se llama. */
const FRIO = [
  [1, 'Fresquito'],
  [1.5, 'Rasca'],
  [2.2, 'Helada'],
  [3.2, 'Ventisca'],
  [4.6, 'Bajo cero'],
  [6.6, 'Glaciar'],
  [9.5, 'Cero absoluto'],
  [14, 'Jo, jo, jo'],
];
const DIFICIL = {
  suave: { n: 'Nevadita', d: 'Para enterarte de qué va', k: 0.65 },
  media: { n: 'Nevada', d: 'Como está pensado', k: 1 },
  dura: { n: 'Ventisca', d: 'Todo sube mucho más deprisa', k: 1.5 },
};
/** Partida nueva. `equipo`: habilidad con la que se sale en la X, si se elige alguna. */
const nuevaRiesgo = (dif = 'media', sem = (Math.random() * 1e6) | 0, equipo = null) => ({
  modo: 'riesgo',
  dif,
  sem,
  etapa: 1,
  t: 0,
  nivel: 1,
  xp: 0,
  bajas: 0,
  dano: 0,
  /* daño según quién lo ha hecho: patada, bastón, cada objeto */
  por: {},
  cofres: 0,
  /* objetos: cuántos de cada uno y en qué orden salieron */
  inv: {},
  orden: [],
  equipo,
  mej: {},
  /* la tienda: si se está en ella, las galletas que se traen y cuántas etapas hace que no sale */
  lugar: null,
  oro: 0,
  sinT: 0,
});
const TURNO = ['capataz', 'artillera', 'mellizos'];
/** Quién puede venir en una etapa: los dos de siempre y cuatro más. Así cada una tiene su gente. */
const gente = (r) => {
  const l = [pick2(r, ['mortero', 'perro']), pick2(r, ['bruto', 'petardero'])],
    q = Object.keys(RIE.coste).filter((k) => k !== 'tira' && k !== 'pala' && !l.includes(k));
  return ['tira', 'pala', ...l, ...baraja(r, q).slice(0, 2)];
};
/** Definición de la etapa a partir del estado de la partida. */
const defRiesgo = (R) => {
  const e = R.etapa,
    tema = TEMAS[(e - 1 + R.sem) % TEMAS.length],
    sem = (R.sem + e * 7919) | 0,
    r = rng(sem ^ 0x2545f491),
    quien = gente(r),
    jefe = e % 5 ? TURNO[(e - 1 + (R.sem >> 3)) % TURNO.length] : 'krampus',
    /* el que se le junta si se patea el altar de la montaña */
    jefe2 = pick2(
      r,
      TURNO.filter((k) => k !== jefe),
    );
  return {
    niv: 0,
    mision: 'riesgo',
    etapa: e,
    nom: tema.n,
    tema,
    puerta: R.sinT >= RIE.tienda.falta || rng(sem ^ 0x3c6ef372)() < RIE.tienda.sale,
    meta: e % 2 ? 'baliza' : 'totems',
    jefe,
    jefe2,
    sem,
    gente: quien,
    /* quién patrulla de salida */
    ronda: ['tira', 'pala', 'tira', ...quien.slice(2).filter((k) => RIE.desde[k] <= Math.pow(RIE.etapa, e - 1) * (e > 1 ? 1.4 : 1))],
    /* lo que se deja preparado al montar la etapa: a media partida no se crea nada */
    vienen: [...quien, 'falso', JEFES[jefe].tipo, JEFES[jefe2].tipo],
    enemigos: 42,
    ayudas: EFE.ayuda.tope,
    cad: 1,
    turnos: 3,
  };
};
/** La tienda: entre etapa y etapa, con el reloj parado y sin nadie que moleste. */
const defTienda = (R) => ({
  niv: 0,
  mision: 'tienda',
  tienda: true,
  etapa: R.etapa,
  nom: 'La tienda',
  sem: (R.sem + R.etapa * 7919 + 4177) | 0,
  enemigos: 0,
  ayudas: EFE.ayuda.tope,
  cad: 1,
  turnos: 0,
});
/** Dónde se está ahora mismo. */
const defDe = (R) => (R.lugar === 'tienda' ? defTienda(R) : defRiesgo(R));
/** Lo que pide cada nivel de Cardo. */
const pideXp = (n) => 26 * Math.pow(1.42, n - 1);

class Riesgo {
  constructor(J) {
    this.J = J;
    this.R = J.run;
    /* azar del director, aparte del mapa: misma semilla, misma partida mientras se juegue igual */
    this.r = rng(J.def.sem ^ 0x5bd1e995);
    /* busca → carga (baliza en marcha) o jefe (tótems encendidos) → listo (ha bajado el trineo) */
    this.fase = J.def.tienda ? 'tienda' : 'busca';
    this.cen = null; // cúpula abierta: la baliza o un tótem
    this.den = false; // Cardo está dentro
    this.jefes = [];
    this.fri = 0;
    /* las galletas solo pasan de la etapa a la tienda */
    this.oro = J.def.tienda ? this.R.oro : 0;
    this.R.oro = 0;
    this.cred = 6;
    this.tw = 5;
    this.tD = 9;
    J.vuelve = RIE.vuelve;
    J.porBaja = RIE.porBaja;
    J.kLanza = RIE.lanza;
    J.kPlano = 1.1;
    J.floM = 40;
    J.hp = J.hpM = 1; // aquí manda la vida
    this.ef = new Efectos(this);
    this.stats();
    this.vida = this.vidaM;
    J.bast = J.bastM;
    for (const m of J.malos) this.dota(m);
    /* lo que suelta el jefe, decidido desde el principio */
    const r = rng(J.def.sem ^ 0x1b873593);
    this.premio = Array.from({ length: RIE.montana }, () =>
      J.def.jefe === 'krampus' ? [sacaBotin(r, SUERTE.krampus), sacaBotin(r, SUERTE.extra)] : [sacaBotin(r, SUERTE.jefe)],
    );
    this.mont = false; // se ha pateado el altar de la montaña
    this.hayT = false; // ha salido la puerta de la tienda
    this.visto = null; // lo último que ha cogido, para el marcador
    this.tL = 0;
    if (this.R.equipo) ponLoc(J, this.R.equipo);
    this.cosas = new Cosas(this);
    this.senal = new Senales(this);
    this.marc = null; // el marcador lo pone la página
    this.objetivo();
  }
  /* ── números ── */
  /** Copias que lleva de un objeto. */
  n(k) {
    return this.R.inv[k] || 0;
  }
  /** Lo que depende del nivel y de los objetos. Subir la vida máxima también cura lo que sube. */
  stats() {
    const J = this.J,
      l = this.R.nivel - 1,
      a = this.vidaM;
    this.vidaM = RIE.vida + RIE.vidaNiv * l + 25 * this.n('jengibre');
    if (a) this.vida = Math.max(1, this.vida + this.vidaM - a);
    this.dano = (RIE.dano + RIE.danoNiv * l) * (1 + 0.1 * this.n('polvoron')) * (1 + 0.2 * this.n('cuco'));
    this.crit = 0.03 + 0.1 * this.n('boton');
    const b = RIE.bastones + this.n('baston');
    J.bast = Math.max(0, J.bast + b - J.bastM);
    J.bastM = b;
    J.jug.ltM = JUG.lentoT + this.n('arena');
    J.jug.fxM = this.n('pluma');
    J.jug.fx = Math.min(J.jug.fx, J.jug.fxM);
    J.kLejos = 1 + 0.2 * Math.min(6, this.n('clavos'));
    J.kGan = Math.pow(0.75, this.n('elastico'));
    J.objs && J.hud();
  }
  get dif() {
    return DIFICIL[this.R.dif].k;
  }
  /** Sube siempre, también mientras lo piensas. */
  get coef() {
    return (1 + (this.R.t / 60) * RIE.minuto * this.dif) * Math.pow(RIE.etapa, this.R.etapa - 1);
  }
  /** Nivel de los enemigos. */
  get nivM() {
    return 1 + (this.coef - 1) / 0.4;
  }
  /** Lo que vale algo de `k` cofres. Sube con el frío. */
  precio(k = 1) {
    return RIE.cofre * k * Math.pow(this.coef, 1.25);
  }
  /** Segundos que tarda en recargar la habilidad de la X. */
  get recarga() {
    return LOCURAS[this.R.equipo].cdR * Math.pow(0.5, this.n('saco'));
  }
  /** Guarda un objeto o cambia la habilidad de la X. `o`: lo que había en el suelo. */
  coge(id, o) {
    const R = this.R,
      J = this.J;
    if (BOTIN[id]) {
      if (!R.inv[id]) R.orden.push(id);
      R.inv[id] = this.n(id) + 1;
      this.stats();
    } else {
      const v = R.equipo,
        cd = J.locCd;
      R.equipo = id;
      ponLoc(J, id);
      /* cambiar y volver a cambiar no regala la recarga */
      J.locCd = Math.max(0, o?.cd || 0);
      if (v) this.cosas.suelta(v, J.jug.b.p, null, cd);
    }
    this.visto = { id, n: this.n(id) };
    S.lleno();
    S.coge();
  }
  /** Deja de llevar `n` copias de un objeto. */
  quita(id, n = 1) {
    const R = this.R;
    R.inv[id] = Math.max(0, this.n(id) - n);
    if (!R.inv[id]) R.orden = R.orden.filter((k) => k !== id);
    this.stats();
  }
  gana(oro, xp) {
    const R = this.R,
      J = this.J;
    this.oro += Math.round(oro * (1 + 0.15 * this.n('hucha')) * Math.pow(this.coef, 0.95));
    R.xp += xp;
    for (let q; R.xp >= (q = pideXp(R.nivel));) {
      R.xp -= q;
      R.nivel++;
      this.stats();
      this.cura(this.vidaM * 0.25);
      J.ono(`Nivel ${R.nivel}`, J.jug.b.p, 'g');
      S.meta();
    }
  }
  cura(n) {
    this.vida = Math.min(this.vidaM, this.vida + n);
  }
  /* ── enemigos ── */
  /** Vida y daño según el momento de la partida. `el`: ascua (explota al caer) o escarcha (te frena). */
  dota(m, el) {
    const n = this.nivM - 1,
      e = RIE.elite;
    m.hp = 1; // el blindaje aquí es vida
    m.vida = m.vidaM = (m.d?.v ?? RIE.vMalo[m.tipo]) * (1 + 0.36 * n) * (el ? e.vida : 1);
    m.kd = (1 + 0.25 * n) * (el ? e.dano : 1);
    m.roce = {};
    if (el) {
      m.el = el;
      m.c.esc *= 1.14;
      m.c.tinta(ELITE[el]);
    }
    return m;
  }
  /** Uno más, ya alerta. Si no caben más cuerpos, no entra. */
  nace(tipo, x, z, el) {
    const J = this.J;
    if (J.malos.length > J.tropa.n - 3 && !this.barre()) return null;
    return this.llega(this.dota(crea(J, x, z, tipo), el));
  }
  /** Pone a uno recién llegado mirando a Cardo y a por él. */
  llega(m) {
    const J = this.J,
      { x, z } = m.b.p;
    m.yaw = m.py = Math.atan2(J.jug.b.p.x - x, J.jug.b.p.z - z);
    m.pp = m.b.p.clone();
    m.despierta?.();
    m.est = 'caza';
    m.cd = 0.8 + this.r() * 0.8;
    J.polvo(m.b.p, 18, 1.4);
    return m;
  }
  /** Altar del desafío: cinco a la vez. Al caer el último, paga. */
  desafio(c) {
    const p = this.J.jug.b.p,
      l = ['tira', 'pala', 'pala'];
    c.quedan = 0;
    for (let i = 0; i < 5; i++) {
      const el = !i && this.coef > RIE.elite.desde ? 'ascua' : null,
        m = this.nace(l[(c.az() * l.length) | 0], ...(this.punto(8, 14) || this.J.w.hueco(this.r, p.x, p.z, 7, 0.7)), el);
      if (!m) continue;
      m.reto = c;
      c.quedan++;
    }
  }
  /** Los que tocan en esta etapa: uno, o dos si se ha pateado el altar de la montaña. */
  get turno() {
    const d = this.J.def;
    return !d.jefe ? [] : this.mont ? [d.jefe, d.jefe2] : [d.jefe];
  }
  /** Entra el jefe de la etapa cerca de un punto. */
  jefe(x, z) {
    const J = this.J;
    for (const [a, k] of this.turno.entries())
      for (let i = 0; i < (JEFES[k].dos ? 2 : 1); i++) {
        const [X, Z] = J.w.hueco(this.r, x + (i ? 5 : -4), z + (a ? -6 : 5), 4, 1.4);
        while (J.malos.length > J.tropa.n - 3 && this.barre());
        const m = this.llega(this.dota(new Jefe(J, X, Z, k, i + a)));
        this.jefes.push(m);
        J.polvo(m.b.p, 40, 2.4);
      }
    this.jefeV = this.jefes.reduce((s, m) => s + m.vidaM, 0);
    S.boom();
    J.sacude(0.8);
    J.grande(juntos(this.turno.map((k) => JEFES[k].n)), 1.8);
  }
  /** El cencerro pide gente: uno más, si cabe. */
  refuerzo() {
    const q = this.fase !== 'listo' && this.J.malos.filter((m) => !m.ko).length < this.tope + 8 && this.punto();
    if (q) this.nace('pala', ...q);
  }
  /** Cuántos manda el director a la vez. */
  get tope() {
    return Math.min(RIE.tope, 9 + this.coef * 2.4 + (this.prisa ? 4 : 0));
  }
  /** Con la cúpula o el jefe en marcha llega más gente. */
  get prisa() {
    return this.fase === 'carga' || this.fase === 'jefe';
  }
  /** Quita de la escena al que lleve más tiempo en el suelo. Los bastones que tuviera clavados vuelven. */
  barre(t = 0) {
    const m = this.J.malos.find((q) => q.ko && !(q.c.rag?.t < t));
    if (m) this.retira(m);
    return !!m;
  }
  retira(m) {
    const J = this.J;
    J.malos.splice(J.malos.indexOf(m), 1);
    for (const c of J.clav) if (c.e === m) ((c.e = null), (c.t = 99));
  }
  /** Punto libre y alcanzable alrededor de Cardo; por defecto, fuera de cuadro. */
  punto(a = 15, b = 23) {
    const w = this.J.w,
      p = this.J.jug.b.p;
    for (let i = 0; i < 30; i++) {
      const t = this.r() * TAU,
        d = a + this.r() * (b - a),
        x = p.x + Math.cos(t) * d,
        z = p.z + Math.sin(t) * d;
      if (Math.max(Math.abs(x), Math.abs(z)) < BORDE - 2 && w.libre(x, z, 0.9) && w.dist(x, z) < 65535) return [x, z];
    }
    return null;
  }
  /** Compra enemigos con el crédito que da el tiempo. Las patrullas lejanas no cuentan: si no, un mapa grande lo apagaría. */
  director(dt) {
    const J = this.J,
      k = this.coef,
      p = J.jug.b.p,
      prisa = this.prisa;
    this.cred += dt * (1.1 + 0.75 * k) * (prisa ? 1.5 : 1) * this.dif;
    if ((this.tw -= dt) > 0 || this.fase === 'listo') return;
    this.tw = (3.5 + this.r() * 3.5) * (prisa ? 0.7 : 1);
    const pie = J.malos.filter((m) => !m.ko && !m.duerme),
      cerca = pie.filter((m) => m.est === 'caza' || hyp(m.b.p.x - p.x, m.b.p.z - p.z) < 26).length,
      vivos = Math.max(pie.length - 14, cerca),
      tope = this.tope,
      sobra = (t) => RIE.apoyo[t] && pie.filter((m) => m.tipo === t).length >= RIE.apoyo[t],
      l = J.def.gente.filter((t) => k >= RIE.desde[t] && !sobra(t)),
      tipo = l[(this.r() * l.length) | 0],
      base = RIE.coste[tipo],
      el =
        k > RIE.elite.desde && this.r() < 0.18 + 0.03 * k && this.cred > base * RIE.elite.por
          ? ['ascua', 'escarcha'][(this.r() * 2) | 0]
          : null,
      q = this.punto();
    if (!q) return;
    for (let i = 0; i < (el ? 1 : 4) && vivos + i < tope; i++) {
      /* los que apoyan no vienen en grupo: traen compañía */
      const t = i && RIE.apoyo[tipo] ? 'pala' : tipo,
        c = RIE.coste[t] * (el ? RIE.elite.por : 1);
      if (this.cred < c) break;
      this.cred -= c;
      this.nace(t, ...J.w.hueco(this.r, q[0], q[1], 2.6, 0.7), el);
    }
  }
  /* ── golpes de Cardo ── */
  /** `Malo.cae` pregunta antes de tumbar a nadie: true si ha aguantado. */
  golpe(m, dir, f, como) {
    const J = this.J,
      G = RIE.roce[como];
    if (m.vida <= 0) return false;
    if (G) {
      if (J.t < (m.roce[como] || 0)) return true;
      m.roce[como] = J.t + G;
    }
    /* los de las torres caen siempre de una patada al pie o de un tirón: que nadie se quede fuera de alcance */
    if (como === 'torre') m.vida = 0;
    else {
      const k = como === 'patada' ? (1 + J.kPata / 8) * (1 + 0.3 * this.n('clavos')) : como === 'nevada' ? 1 + this.n('nevada') : 1,
        d = this.dano * (RIE.golpe[como] ?? 2) * k;
      this.hiere(m, d, deGolpe(J, m, como), { cad: DE_OBJETO[como] || DIRECTO, cab: como === 'cabeza', como });
    }
    if (m.vida <= 0) return false;
    const pesa = m.jefe ? 0.06 : m.tipo === 'bruto' ? 0.55 : 1,
      fuerte = como === 'patada' || como === 'pala';
    m.b.v.x += dir.x * f * pesa;
    m.b.v.z += dir.z * f * pesa;
    if (!m.jefe) {
      m.atur = Math.max(m.atur, como === 'patada' ? 0.45 : LEVE.has(como) ? 0.12 : 0.5);
      m.empu = como === 'patada' || como === 'grito' ? 0.35 : 0;
      if (fuerte) {
        m.ap = m.gA = m.c.golpeA = 0;
        m.c.boca = null;
      }
    }
    S.golpe();
    J.chispa(m.ojo(v3()), 5);
    J.marca();
    m.alerta();
    return true;
  }
  /**
   * Resta vida y enseña cuánta. `de`: quién lo ha hecho, para la cuenta del final. `cad`: por dónde va la cadena; sin ella no salta nada.
   * Quien llama se encarga de tumbarlo si llega a cero.
   */
  hiere(m, d, de, { cad, cab, como } = {}) {
    if (m.ko || m.vida <= 0) return;
    const R = this.R,
      /* por sorpresa, siempre crítico */
      c = cad && ((!cad.n && m.est === 'ronda') || this.ef.suerte(this.crit, cad));
    if (c) d *= 2;
    if (cad && m.vida > m.vidaM * 0.9) d *= 1 + 0.5 * this.n('peladilla');
    m.barra = 3;
    const espera = cad && this.J.jug.lento && this.n('medianoche');
    if (espera) this.ef.aparta(m, d, de);
    else {
      m.vida -= d;
      R.dano += d;
      R.por[de] = (R.por[de] || 0) + d;
    }
    this.num(m, d, espera ? 'gu' : c || cab ? 'cr' : '');
    if (cad && cad.n < EFE.cadena.saltos) this.ef.directo(m, c, como, cad);
  }
  /** Daño de rebote: el de los objetos. Con `cad`, puede activar otros. Remata si hace falta. */
  sec(m, d, de, cad) {
    if (m.ko || m.vida <= 0 || this.ef.espera(m, d, de, cad)) return;
    this.hiere(m, d, de, { cad });
    if (m.vida > 0) return;
    const p = this.J.jug.b.p;
    m.cae(v3(m.b.p.x - p.x, 0, m.b.p.z - p.z).normalize(), 6, 3.5, 'fuego', 1);
  }
  /** Número que salta del golpe. */
  num(m, d, cl) {
    const l = (m.nus ??= {}),
      q = l[cl];
    /* lo que recibe casi a la vez se junta en el mismo número: una cadena larga llenaría la pantalla */
    if (q && !q.x && q.m - q.t < JUNTA) {
      q.d += d;
      q.e.textContent = cifra(q.d);
      return;
    }
    const p = v3(m.b.p.x + rnd(-0.5, 0.5), m.b.p.y + 1.9 * m.c.esc + rnd(0.5), m.b.p.z);
    if ((l[cl] = this.J.flota(cifra(d), () => p, 0.55, 'nu ' + cl))) l[cl].d = d;
  }
  baja(m) {
    const J = this.J,
      k = m.jefe ? 6 : m.el ? RIE.elite.por : 1,
      gordo = m.tipo === 'bruto' || m.jefe === 'krampus';
    this.R.bajas++;
    if (!m.sinPaga) {
      this.gana((gordo ? RIE.oro.bruto : RIE.oro[m.tipo]) * k, (gordo ? 14 : 5) * k);
      this.migas(m.ojo(v3()), 5 * k);
    }
    m.alCaer?.();
    this.ef.cae(m);
    if (m.reto && !--m.reto.quedan) {
      J.ono('¡HECHO!', J.jug.b.p, 'g');
      this.gana(RIE.desafio, 6);
    }
    if (m.el === 'ascua') {
      const p = m.b.p.clone(),
        e = RIE.elite;
      J.avisa(
        p,
        e.aviso,
        () => {
          this.estalla(p, e.radio);
          this.zona(p, e.radio, { tipo: 'boom', kd: m.kd });
        },
        e.radio,
      );
    }
    if (!m.jefe) return;
    this.jefes = this.jefes.filter((q) => q !== m);
    if (this.jefes.length) return;
    for (const id of this.premio.slice(0, this.mont ? RIE.montana : 1).flat()) this.cosas.suelta(id, m.b.p);
    J.grande('Abajo', 1.6);
    J.frena(0.6, 0.12);
    S.meta();
    if (this.fase === 'jefe' || this.cosas.de('baliza')[0].car >= 1) this.listo();
    this.objetivo();
  }
  /** Galletas que saltan. */
  migas(p, n, d = CERO) {
    for (let i = 0; i < n; i++)
      this.J.tr.pon(p, v3(rnd(-3, 3) + d.x * 4, rnd(3, 7), rnd(-3, 3) + d.z * 4), [0.2, 0.05, 0.2], '#e0a04e', 2.5);
  }
  /* ── lo que recibe Cardo ── */
  /** `m`: quién ha sido; sin nadie, ha explotado algo. */
  pupa(m, de) {
    const J = this.J,
      base = RIE.dMalo[m?.jefe ? 'jefe' : m?.tipo] ?? RIE.dMalo.boom;
    let d = base * (m?.kd ?? 1 + 0.25 * (this.nivM - 1)) * Math.pow(this.dif, 0.4) * (J.t < m?.brio ? REV.tambor.dano : 1);
    J.inv = 0.14;
    const t = this.n('tirita');
    if (t && this.ef.suerte(1 - 1 / (1 + EFE.tirita * t))) {
      J.texto('Tirita', J.jug.b.p);
      S.madera(0.4);
      return;
    }
    d = Math.max(1, d - 4 * this.n('cazuela'));
    /* de casi lleno no se cae de un solo golpe */
    if (this.vida > this.vidaM * 0.9) d = Math.min(d, this.vidaM * 0.88);
    this.vida -= d;
    this.tD = 0;
    const k = d / this.vidaM;
    FX.dano = Math.max(FX.dano, clamp(k * 2.4, 0.15, 0.9));
    J.sacude(clamp(k * 2, 0.15, 0.6));
    S.dano();
    this.num(J.jug, d, 'ma');
    if (m?.el === 'escarcha') this.fri = RIE.elite.frio;
    else if (m?.tipo === 'falso') this.fri = Math.max(this.fri, REV.falso.frena);
    if (this.vida > 0) {
      if (this.vida < this.vidaM * 0.25 && this.n('cuco')) {
        this.quita('cuco', this.n('cuco'));
        J.ono('¡CUCÚ!', J.jug.b.p);
        J.texto('Cuco roto', J.jug.b.p);
        S.madera();
      }
      return;
    }
    if (!this.n('rosco')) {
      this.vida = 0;
      return J.muere(de);
    }
    this.quita('rosco');
    this.vida = this.vidaM;
    J.inv = 3;
    J.grande('Roscón de Reyes', 1.6);
    S.meta();
    this.ef.revienta(J.jug.b.p, 8, 6, 'rosco');
  }
  /** Golpe a todo lo que haya en un círculo: aquí, Cardo. La finta y el vuelo del gancho lo salvan, como siempre. */
  zona(p, r, m) {
    const q = this.J.jug.b.p;
    if (hyp(q.x - p.x, q.z - p.z) < r) this.J.pupa(1, p, m);
  }
  /** Fogonazo de un tamaño dado. Solo se ve y se oye. */
  estalla(p, r, son = 0.35, col = '#ff9a50') {
    const J = this.J,
      l = col === '#ff9a50' ? BRASA : HIELO;
    if (son) S.boom(son);
    J.destello(v3(p.x, p.y + 1, p.z), col, 50, 0.2);
    for (let i = 0; i < 26; i++) {
      const a = rnd(TAU),
        v = rnd(1.4, 3.6) * r;
      J.lz.pon(p.x, p.y + 0.5, p.z, Math.cos(a) * v, rnd(1, 6), Math.sin(a) * v, rnd(0.25, 0.6), rnd(0.08, 0.2), l, 1, 9, 0, 0.3);
    }
    J.polvo(p, 8, 1.6);
  }
  /* ── la etapa ── */
  /** Patada a la baliza o a un tótem: se abre su cúpula. */
  enciende(c) {
    const J = this.J;
    this.cen = c;
    J.ono('¡FFFSSS!', c.p);
    S.lentoSi();
    if (c.k === 'baliza') {
      this.fase = 'carga';
      this.jefe(c.p.x, c.p.z);
    } else {
      this.cred += 22;
      this.tw = Math.min(this.tw, 0.5);
    }
    this.objetivo();
  }
  /** Radio de la cúpula. */
  abarca(c) {
    return c.k === 'baliza' ? RIE.cupulaR : RIE.totemR;
  }
  /** Solo carga con Cardo dentro. */
  pasoCupula(dt) {
    const c = this.cen,
      p = this.J.jug.b.p;
    if (!c) return;
    const bal = c.k === 'baliza',
      T = bal ? RIE.cupula + RIE.cupulaMas * (this.R.etapa - 1) : RIE.totem;
    this.den = hyp(p.x - c.p.x, p.z - c.p.z) < this.abarca(c);
    if (!this.den) return;
    const a = Math.floor(c.car * T);
    c.car = Math.min(1, c.car + dt / T);
    if (Math.floor(c.car * T) !== a) ton(520 + 500 * c.car, 0.08, 0.05, 'triangle');
    if (c.car < 1) return;
    this.cen = null;
    S.meta();
    if (bal) {
      if (!this.jefes.length) this.listo();
    } else {
      c.viva = false;
      this.gana(18, 10);
      this.cura(this.vidaM * 0.3);
      if (this.cosas.de('totem').every((q) => q.car >= 1)) {
        this.fase = 'jefe';
        this.jefe(...(this.punto(9, 15) || [p.x + 6, p.z]));
      }
    }
    this.objetivo();
  }
  /** Baja el trineo: ya no llega nadie más, pero el reloj sigue. */
  listo() {
    if (this.fase === 'listo') return;
    this.fase = 'listo';
    this.cosas.baja();
    this.hayT = this.J.def.puerta && this.cosas.abrePuerta();
    this.R.sinT = this.hayT ? 0 : this.R.sinT + 1;
    this.objetivo();
  }
  /** Lo que avisa el trineo antes de subir. */
  despedida() {
    const s = this.fase === 'tienda' ? 'Patada para seguir' : 'Patada para irte';
    return this.oro > 0 ? `${s}. Pierdes ${galletas(this.oro)}` : s;
  }
  /** Se acaba la etapa. `lugar`: a la tienda; sin él, a la etapa siguiente. */
  sale(lugar = null) {
    const R = this.R;
    if (this.J.fin) return;
    /* lo que quede por el suelo se viene; las galletas, solo a la tienda */
    for (const o of [...this.cosas.orbes]) if (!o.viva) this.cosas.recoge(o);
    R.lugar = lugar;
    R.oro = lugar ? this.oro : 0;
    if (!lugar) R.etapa++;
    this.J.gana();
  }
  /** Qué toca ahora, arriba a la izquierda. */
  objetivo() {
    const J = this.J,
      o = J.obj[0],
      tot = this.cosas.de('totem'),
      t = {
        busca:
          (J.def.meta === 'baliza' ? 'Busca la baliza' : this.cen ? 'No salgas de la cúpula' : 'Enciende los tótems') +
          (this.mont && !this.cen ? '. Vendrán dos' : ''),
        carga: this.cen ? 'Aguanta dentro de la cúpula' : 'Acaba con ' + this.quien(),
        jefe: 'Acaba con ' + this.quien(),
        listo: this.hayT ? 'Patea el trineo o entra en la tienda' : 'Patea el trineo para escapar',
        tienda: 'Compra lo que quieras',
      }[this.fase];
    o.t = t;
    o.n = this.fase === 'busca' && tot.length ? tot.length : 1;
    o.v = tot.filter((c) => c.car >= 1).length;
    J.pintaObj();
  }
  quien() {
    return juntos(this.turno.map((k) => JEFES[k].n.replace(/^(El|La|Los) /, (c) => c.toLowerCase())));
  }
  /* ── cada paso ── */
  paso(dt) {
    const J = this.J,
      fuera = this.fase === 'tienda'; // en la tienda no pasa el tiempo
    if (!fuera) this.R.t += dt;
    this.tD += dt;
    this.cura(dt * (RIE.regen + 0.25 * (this.R.nivel - 1) + (this.tD > 5 ? 4 * this.n('caldo') : 0)));
    const az = this.ef.az > 0 ? 1.15 + 0.15 * this.n('azucar') : 1;
    J.kCad = (1 + 0.15 * this.n('cafe')) * az;
    J.vuelve = RIE.vuelve / J.kCad;
    J.dif.cad = Math.max(0.55, 1.15 - 0.05 * this.coef);
    J.def.turnos = Math.min(8, 3 + Math.floor(this.coef * 0.7));
    this.fri -= dt;
    J.kVel = (1 + 0.12 * this.n('zapas')) * az * (this.fri > 0 ? 0.6 : 1);
    this.pasoLoca(dt);
    if (!fuera) this.director(dt);
    this.pasoCupula(dt);
    this.cosas.paso(dt);
    this.ef.paso(dt);
    for (const m of J.malos) {
      if (m.barra > 0) m.barra -= dt;
      m.kv = J.t < m.brio ? REV.tambor.vel : 1;
    }
    if (J.malos.length > 30) this.barre(3);
  }
  /** La habilidad de la X: ninguna dura más de lo suyo, y la recarga no empieza hasta que acaba. */
  pasoLoca(dt) {
    const J = this.J,
      d = J.locD;
    if (!d?.dur || !J.loc.activa()) {
      this.tL = 0;
      return;
    }
    J.locCd = this.recarga;
    if ((this.tL += dt) > d.dur) J.loc.corta();
  }
  /** A dónde lleva la flecha. */
  guia() {
    const l = this.cosas;
    if (this.cen) return this.den ? [] : [this.cen.p];
    if (this.fase === 'listo' || this.fase === 'tienda') return [l.tri.p];
    if (this.jefes.length) return this.jefes.map((m) => m.b.p);
    const t = l.de('totem').filter((c) => c.viva);
    return t.length ? t.map((c) => c.p) : [l.de('baliza')[0].p];
  }
}
/** Golpes que apenas interrumpen. */
const LEVE = new Set(['baston', 'bola', 'duende', 'rebote']);
const CERO = v3();
/** El golpe de Cardo: de aquí salen todas las cadenas. */
const DIRECTO = Object.freeze({ n: 0, ya: [] });
/** Golpes que dan los propios objetos: ya van un salto adelante. */
const DE_OBJETO = { rebote: Object.freeze({ n: 1, ya: ['caramelo'] }), nevada: Object.freeze({ n: 1, ya: ['nevada'] }) };
const BRASA = [8, 3, 0.6],
  HIELO = [2, 5, 8];
/** Segundos en los que varios golpes al mismo se suman en un solo número. */
const JUNTA = 0.14;
const cifra = (d) => (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + 'k' : Math.max(1, Math.round(d)));
const juntos = (l) => l.join(' y ');
/** Color de cada élite. */
const ELITE = { ascua: '#ff5a14', escarcha: '#4fd2ff' };
/** La misión. */
const RIESGO = {
  t: 'Busca la baliza',
  n: 1,
  plano: 'riesgo',
  sola: true,
  seguida: true,
  empieza: (J) => (J.rie = new Riesgo(J)),
  paso: (J, dt) => J.rie.paso(dt),
  frame(J, dt) {
    J.rie.cosas.dibuja(J.al, dt);
    J.rie.ef.dibuja(dt);
    J.rie.senal.dibuja(dt);
    J.rie.marc?.pinta(dt);
  },
  baja: (J, m, como) => J.rie.baja(m, como),
  guia: (J) => J.rie.guia(),
  refuerzo: (J) => J.rie.refuerzo(),
  patea(J, d, ya) {
    J.rie.ef.patea(d, ya);
    return J.rie.cosas.patea(d, ya);
  },
  /* imán y cuerda elástica */
  engancha(J, m) {
    J.rie.ef.engancha(m);
    const n = J.rie.n('elastico');
    if (n) J.rie.sec(m, J.rie.dano * (0.5 + 1.5 * n), 'elastico', { n: 1, ya: ['elastico'] });
  },
  pupa(J, n, de, m) {
    J.rie.pupa(m, de);
    return true;
  },
};

/** La tienda es la misma misión en otro sitio. */
const TIENDA = { ...RIESGO, t: 'La tienda', plano: 'tienda' };

export { DIFICIL, FRIO, RIE, RIESGO, Riesgo, TIENDA, defDe, defRiesgo, defTienda, nuevaRiesgo, pideXp };
