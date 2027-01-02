/**
 * Riesgo de Nieve: partida sin final, con vida, daño, galletas y objetos que se acumulan. Números y reglas, en `docs/MODOS.md`.
 * Es una misión más: `Partida` la llama por los ganchos de `RIESGO` y guarda el estado en `J.rie`. Lo que pasa de etapa en etapa es `run`.
 * Nada de aquí dibuja: las señales del suelo están en `mundo/senales.js` y el marcador, en `ui/marcador.js`.
 */
import { BORDE, TEMAS, temaDe } from '../mundo/mapaRiesgo.js';
import { TAU, amor, baraja, clamp, hyp, pick2, rng, rnd, v3 } from '../nucleo/util.js';
import { FX } from '../nucleo/render.js';
import { JUG } from '../actores/jugador.js';
import { S, ton } from '../nucleo/audio.js';
import { crea } from '../actores/especiales.js';
import { JEFES, TURNO } from '../actores/jefes.js';
import { bultos } from '../actores/bultos.js';
import { creaJefe } from '../actores/jefazos.js';
import { REV } from '../actores/revoltosos.js';
import { BOTIN, sacaBotin } from './botin.js';
import { Cosas, SUERTE, galletas } from './cosas.js';
import { EFE, Efectos } from './efectos.js';
import { TODAS, ponLoc, usaLoc } from './locuras.js';
import { CASA, VOCES } from './guion.js';
import { REG, limpia } from './travesuras.js';
import { PAC, PACTOS } from './pactos.js';
import { deGolpe } from './cuenta.js';
import { PERSONAJES, quienVale } from './personajes.js';
import { REMATE, REMATES, remate } from './remates.js';
import { ve } from './cuaderno.js';
import { Senales } from '../mundo/senales.js';

const RIE = {
  vida: 110,
  vidaNiv: 32,
  dano: 20,
  danoNiv: 4.2,
  /** Vida por segundo, y lo que suma cada nivel. */
  regen: 0.6,
  regenNiv: 0.12,
  /** Caldo: segundos sin recibir y vida por segundo de cada copia. */
  caldo: { tras: 7, da: 2 },
  minuto: 0.2,
  etapa: 1.15,
  /** Enemigos a la vez, como mucho. Sube en los cuatro últimos tramos del frío: [desde qué coeficiente, cuántos]. */
  tope: 20,
  topes: [
    [4.6, 22],
    [6.6, 24],
    [9.5, 26],
    [14, 28],
  ],
  /** Caídos en el suelo, como mucho: cada uno se dibuja igual que uno en pie. */
  caidos: 24,
  /** Cúpulas: segundos dentro para cargarlas y radio. La baliza tarda `cupulaMas` más por etapa. */
  cupula: 45,
  cupulaMas: 4,
  cupulaR: 11,
  totem: 13,
  totemR: 7,
  /** Enemigos de élite: desde qué coeficiente, y cuánto más aguantan, pegan, cuestan y dan. */
  elite: {
    desde: 1.9,
    vida: 3.2,
    dano: 1.4,
    por: 4,
    radio: 2.8,
    aviso: 0.9,
    frio: 1.4,
    /** Muérdago: cada cuánto cura, a qué distancia y qué parte de la vida. */
    cura: { cada: 2, r: 7.5, k: 0.09 },
    /** Dorado: qué parte de las galletas se lleva con cada golpe. */
    roba: 0.15,
    /** Trueno: cada cuánto deja una chispa, lo que tarda en estallar, su radio y su daño. */
    chispa: { cada: 1.5, av: 1.1, r: 1.8, k: 0.55 },
    /** Turbio: segundos sin que nada te cure. */
    turbio: 4,
  },
  /** Krampus se queda con parte de los objetos: desde qué etapa, cuántos y en qué parte de su vida los devuelve. */
  robo: { desde: 10, parte: 0.3, min: 2, max: 8, vida: 0.7 },
  /** Precio base de un cofre y lo que paga acabar con los cinco del desafío. */
  cofre: 25,
  desafio: 12,
  /** Tótem encendido: galletas y parte de la vida que devuelve. */
  pagaTotem: 12,
  curaTotem: 0.15,
  /**
   * Lo que cambia respecto a la historia: aquí se lanza sin parar. `cad`: segundos entre bastón y bastón. `vuelve`: lo que tarda cada uno
   * desde que sale de la mano. Con cuatro, siempre hay uno a punto y manteniendo pulsado no hay huecos.
   */
  cad: 0.36,
  vuelve: 1.35,
  bastones: 4,
  /**
   * Aquí no hay conos: quien patrulla te nota si te acercas a `ve` metros a la vista, mires por donde mires; agachado, a la mitad.
   * `tarda`: lo que tarda en reaccionar. `grito`: hasta dónde avisa a los suyos. `cd`: lo que tarda en atacar después.
   */
  vig: { ve: 17, agacha: 0.5, tarda: 0.35, grito: 15, cd: [0.2, 0.6] },
  porBaja: 0.25,
  lanza: 0.25,
  /** Daño de cada golpe, en múltiplos del daño base. */
  golpe: {
    baston: 0.85,
    cabeza: 1.3,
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
    rebote: 0.7,
    nevada: 1,
  },
  /**
   * Cuánta suerte dan a los objetos los golpes que no son limpios. Los que pillan a varios, la mitad: si no, cuantos más enemigos, más
   * objetos saltarían por cada uno.
   */
  activa: {
    escupe: 0.5,
    aguja: 0.35,
    sierra: 0.5,
    moneda: 0.4,
    cobro: 0.3,
    oca: 0.5,
    uve: 0.3,
    culo: 0.5,
    boom: 0.5,
    grito: 0.5,
    reno: 0.5,
    trineo: 0.5,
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
    paje: 9,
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
    paje: 24,
  },
  oro: {
    tira: 3,
    pala: 3,
    mortero: 4,
    vigia: 4,
    bruto: 9,
    escudo: 4,
    cencerro: 5,
    perro: 2,
    petardero: 3,
    tambor: 6,
    falso: 5,
    paje: 0,
  },
  /** Exponente del frío en lo que pagan. En los precios es 1,25: cuanto más tarde, menos cunde cada baja. */
  paga: 0.85,
  /** Hucha: con qué frecuencia lleva cada uno una bolsa, por copia, y cuántas galletas trae. */
  bolsa: { sale: 0.05, da: 15 },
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
/** `k`: lo deprisa que sube el frío. `cura`: cuánto cuenta la vida que vuelve sola. */
const DIFICIL = {
  suave: { n: 'Nevadita', d: 'Para aprender cómo va', k: 0.65, cura: 1.5 },
  media: { n: 'Nevada', d: 'Como está pensado', k: 1, cura: 1 },
  dura: { n: 'Ventisca', d: 'Todo sube más deprisa y te recuperas más despacio', k: 1.5, cura: 0.6 },
};
/**
 * Partida nueva. `equipo`: habilidad con la que se sale en la X, si se elige alguna. `noche`: cuál de las ocho, 0 si ninguna; todas son
 * en Ventisca. `tra`: travesuras puestas.
 */
const nuevaRiesgo = (dif = 'media', sem = (Math.random() * 1e6) | 0, equipo = null, { noche = 0, tra = [], per, mapa } = {}) => ({
  modo: 'riesgo',
  /* solo en pruebas: todas las etapas en este sitio */
  mapa,
  /* con quién se juega */
  per: quienVale(per),
  /* objetos que se rompen solos ({ id, t }), bajas que faltan para otra Chapuza y en qué etapa se montó la última que no se rompe */
  prest: [],
  chap: { falta: 0, etapa: 0 },
  dif: noche ? 'dura' : dif,
  noche,
  tra: limpia(tra),
  /* ha vuelto a casa: partida ganada */
  casa: false,
  /* pactos con Krampus, y segundos que lleva el espejo */
  pac: [],
  esp: 0,
  sem,
  etapa: 1,
  t: 0,
  nivel: 1,
  xp: 0,
  bajas: 0,
  remates: 0,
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
  /* jefes que ya han venido en esta vuelta, y qué vuelta es */
  jefV: [],
  vueltaJ: 0,
});
/** Los jefes que quedan por venir, en orden. No se repite ninguno hasta haberlos visto todos. */
const quedanJ = (R) => {
  const orden = (v) => baraja(rng((R.sem ^ 0x7f4a7c15) + v * 977), [...TURNO]),
    l = orden(R.vueltaJ).filter((k) => !R.jefV.includes(k));
  /* si solo queda uno, el que lo acompañe es de la vuelta siguiente */
  return l.length > 1 ? l : [...l, ...orden(R.vueltaJ + 1).filter((k) => !l.includes(k))];
};
/** Quién puede venir en una etapa: los dos de siempre y cuatro más. Así cada una tiene su gente. */
const gente = (r) => {
  const l = [pick2(r, ['mortero', 'perro']), pick2(r, ['bruto', 'petardero'])],
    q = Object.keys(RIE.coste).filter((k) => k !== 'tira' && k !== 'pala' && !l.includes(k));
  return ['tira', 'pala', ...l, ...baraja(r, q).slice(0, 2)];
};
/** Con «Un solo bando», de cuáles puede ser la etapa: los que apoyan no valen solos. */
const BANDOS = Object.keys(RIE.coste).filter((k) => !RIE.apoyo[k]);
/** Los números de un personaje: los de Cardo y, encima, los suyos. */
const numeros = (quien) => {
  const { vida, vidaNiv, dano, danoNiv, regen, regenNiv } = RIE;
  return { vida, vidaNiv, dano, danoNiv, regen, regenNiv, ...PERSONAJES[quien].num };
};
/** Definición de la etapa a partir del estado de la partida. */
const defRiesgo = (R) => {
  const e = R.etapa,
    tema = TEMAS.find((t) => t.n === R.mapa) || temaDe(R.sem, e),
    sem = (R.sem + e * 7919) | 0,
    r = rng(sem ^ 0x2545f491),
    quien = R.tra.includes('bando') ? [pick2(r, BANDOS)] : gente(r),
    kr = e % 5 === 0,
    q = quedanJ(R),
    jefe = kr ? 'krampus' : q[0],
    /* el que se le junta si se patea el altar de la montaña */
    jefe2 = q[kr ? 0 : 1];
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
    ronda:
      quien.length < 2
        ? quien
        : ['tira', 'pala', 'tira', ...quien.slice(2).filter((k) => RIE.desde[k] <= Math.pow(RIE.etapa, e - 1) * (e > 1 ? 1.4 : 1))],
    /* lo que se deja preparado al montar la etapa: a media partida no se crea nada */
    vienen: [...quien, 'pala', 'falso', ...[jefe, jefe2].flatMap((k) => [JEFES[k].tipo, ...(JEFES[k].trae || [])]).filter(Boolean)],
    enemigos: 56,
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
    this.pj = numeros(J.quien);
    ve('h.' + J.quien);
    /* azar del director, aparte del mapa: misma semilla, misma partida mientras se juegue igual */
    this.r = rng(J.def.sem ^ 0x5bd1e995);
    this.rem = { k: null, n: 0, t: -99 }; // último remate, racha y cuándo fue
    /* busca → carga (baliza en marcha) o jefe (tótems encendidos) → listo (ha bajado el trineo) */
    this.fase = J.def.tienda ? 'tienda' : 'busca';
    this.cen = null; // cúpula abierta: la baliza o un tótem
    this.den = false; // Cardo está dentro
    this.tF = 0; // segundos desde que entró o salió
    this.jefes = [];
    for (const k of [J.def.jefe, J.def.jefe2]) if (k && !JEFES[k].tipo) bultos(J, k);
    this.fri = 0;
    this.tur = 0; // segundos sin poder curarse
    this.mella = 0; // vida máxima perdida hasta la etapa siguiente
    this.tP = 0; // hasta que la vela negra lo vuelva a intentar
    this.tV = 0;
    /* las galletas solo pasan de la etapa a la tienda */
    this.oro = J.def.tienda ? this.R.oro : 0;
    this.R.oro = 0;
    this.cred = 6;
    this.tw = 5;
    this.tD = 9;
    J.vuelve = RIE.vuelve;
    J.cad = RIE.cad;
    J.vig = RIE.vig;
    J.porBaja = RIE.porBaja;
    J.kLanza = RIE.lanza;
    J.kPlano = 1.1;
    J.floM = 40;
    J.hp = J.hpM = 1; // aquí manda la vida
    this.ef = new Efectos(this);
    this.stats();
    this.vida = this.vidaM * (this.noche(1) && !J.def.tienda ? REG.noche.vida : 1);
    J.bast = J.bastM;
    for (const m of J.malos) this.dota(m);
    /* lo que suelta el jefe, decidido desde el principio */
    const r = rng(J.def.sem ^ 0x1b873593);
    this.premio = Array.from({ length: RIE.montana }, () =>
      J.def.jefe === 'krampus' ? [sacaBotin(r, SUERTE.krampus), sacaBotin(r, SUERTE.extra)] : [sacaBotin(r, SUERTE.jefe)],
    );
    this.mont = false; // se ha pateado el altar de la montaña
    this.hayT = false; // ha salido la puerta de la tienda
    this.hayC = false; // y la chimenea para volver a casa
    this.visto = null; // lo último que ha cogido, para el marcador
    this.tL = 0;
    if (this.R.equipo) ponLoc(J, this.R.equipo);
    this.cosas = new Cosas(this);
    this.senal = new Senales(this);
    this.marc = null; // el marcador lo pone la página
    this.objetivo();
  }
  /* ── números ── */
  /** Si está puesta una travesura. */
  hay(k) {
    return this.R.tra.includes(k);
  }
  pacto(k) {
    return this.R.pac.includes(k);
  }
  /** Si ya cuenta lo de la noche `n`: cada una lleva lo de las anteriores. */
  noche(n) {
    return this.R.noche >= n;
  }
  /** Copias que lleva de un objeto. */
  n(k) {
    return this.R.inv[k] || 0;
  }
  /** Lo que depende del nivel y de los objetos. Un objeto que da vida la da llena; `sube`: subir de nivel, solo deja más sitio. */
  stats(sube) {
    const J = this.J,
      l = this.R.nivel - 1,
      a = this.vidaM;
    this.vidaT =
      (this.pj.vida + this.pj.vidaNiv * l + 25 * this.n('jengibre')) *
      (this.hay('cristal') ? REG.cristal.vida : 1) *
      (this.pacto('cuernos') ? PAC.cuernos.vida : 1) *
      (this.pacto('plomo') ? PAC.plomo.vida : 1);
    this.vidaM = this.vidaT - this.mella;
    if (a && !sube) this.vida = Math.max(1, this.vida + this.vidaM - a);
    this.dano =
      (this.pj.dano + this.pj.danoNiv * l) *
      (1 + 0.1 * this.n('polvoron')) *
      (1 + 0.2 * this.n('cuco')) *
      (this.hay('cristal') ? REG.cristal.dano : 1) *
      (this.pacto('cuernos') ? PAC.cuernos.dano : 1);
    this.crit = 0.03 + 0.1 * this.n('boton');
    J.bastM = J.per.bast;
    /** Lo que cuesta recargar la Q, sobre lo que dice su ficha. */
    this.kQ = 0.85 ** this.n('arena') * (this.pacto('robado') ? PAC.robado.q : 1);
    /* aquí el reloj solo lo tiene quien lo lleve en la X */
    if (!J.sinReloj) {
      J.sinReloj = true;
      J.jug.lento = false;
      J.jug.lt = 0;
    }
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
    return (1 + (this.R.t / 60) * RIE.minuto * this.dif * (this.hay('prisa') ? REG.prisa.frio : 1)) * Math.pow(RIE.etapa, this.R.etapa - 1);
  }
  /** Nivel de los enemigos. */
  get nivM() {
    return 1 + (this.coef - 1) / 0.4;
  }
  /** Lo que vale algo de `k` cofres. Sube con el frío. */
  precio(k = 1) {
    return RIE.cofre * k * Math.pow(this.coef, 1.25) * (this.noche(3) ? REG.noche.caro : 1);
  }
  /** Vida que vuelve sola cada segundo. En Ventisca, menos. */
  get regen() {
    const C = RIE.caldo;
    return (
      (this.pj.regen + this.pj.regenNiv * (this.R.nivel - 1) + (this.tD > C.tras ? C.da * this.n('caldo') : 0)) * DIFICIL[this.R.dif].cura
    );
  }
  /** Segundos que tarda en recargar la habilidad de la X. */
  get recarga() {
    return TODAS[this.R.equipo].cdR * Math.pow(0.5, this.n('saco')) * (this.pacto('vela') ? PAC.vela.recarga : 1);
  }
  mete(id) {
    if (!this.R.inv[id]) this.R.orden.push(id);
    this.R.inv[id] = this.n(id) + 1;
  }
  /** Guarda un objeto o cambia la habilidad de la X. `o`: lo que había en el suelo. */
  coge(id, o) {
    const R = this.R,
      J = this.J;
    if (BOTIN[id]) {
      this.mete(id);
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
    ve('o.' + id);
    S.lleno();
    S.coge();
  }
  /** Firma un pacto. No se puede deshacer. */
  firma(id) {
    const J = this.J;
    if (this.pacto(id)) return;
    this.R.pac.push(id);
    this.stats();
    this.visto = { id, n: 1 };
    ve('p.' + id);
    J.ono('¡TRATO!', J.jug.b.p, 'g');
    S.lentoSi();
    S.lleno();
    J.dice('Krampus', VOCES.trato[(this.R.sem + this.R.pac.length) % VOCES.trato.length]);
  }
  /** El espejo: una copia más del que más se lleva, a cambio de otro cualquiera. */
  refleja() {
    const R = this.R,
      l = R.orden.filter((k) => this.fijo(k));
    if (l.length < 2) return;
    const a = l.reduce((m, k) => (this.n(k) > this.n(m) ? k : m)),
      o = l.filter((k) => k !== a),
      b = o[Math.floor(Math.random() * o.length)];
    this.mete(a);
    this.quita(b, 1, true);
    this.visto = { id: a, n: this.n(a) };
    this.J.texto(`Espejo: adiós, ${BOTIN[b].n}`, this.J.jug.b.p);
    S.cristal();
  }
  /** Mira si ha caído con gracia y lleva la cuenta de la racha. true si es así: lo que se lee encima lo pone `premia`. */
  remata(m, como) {
    const q = this.rem,
      t = this.J.t,
      k = m.jefe || m.sinPaga || !RIE.oro[m.tipo] ? null : remate(this.J, m, como);
    q.va = k;
    if (!k) return false;
    /* los que caen a la vez del mismo golpe no se estorban */
    if (t - q.t > REMATE.dura || (k === q.k && t - q.t > 1)) q.n = 1;
    else if (k !== q.k) q.n = Math.min(REMATE.tope, q.n + 1);
    q.k = k;
    q.t = t;
    ve('r.' + k);
    return true;
  }
  /** Lo que se lleva de más por un remate. */
  premia(m, oro, xp) {
    const { va, n } = this.rem,
      a = this.oro,
      p = m.ojo(v3());
    this.gana(Math.max(1, oro * REMATE.mas * n), xp * REMATE.mas * n);
    this.R.remates++;
    p.y += 0.7;
    this.J.flota(`${REMATES[va].n}${n > 1 ? ` ×${n}` : ''}  +${this.oro - a}`, () => p, 1.1, 're');
    S.remate(n);
  }
  /** Hucha: el que cae llevaba una bolsa encima. */
  bolsa(m) {
    const a = this.oro,
      p = m.ojo(v3());
    this.gana(RIE.bolsa.da, 0);
    this.migas(p, 16);
    this.J.texto(`Bolsa: +${this.oro - a}`, p);
    S.cristal();
  }
  /** Copias que no se van a romper solas. */
  fijo(id) {
    return this.n(id) - this.R.prest.filter((q) => q.id === id).length;
  }
  /** Un objeto que dura `t` segundos. */
  presta(id, t) {
    this.coge(id);
    this.R.prest.push({ id, t });
    this.visto.t = t;
  }
  /** Quita copias. Primero las prestadas, salvo si se pide que sean de las `fijas`. */
  quita(id, n = 1, fijas) {
    const R = this.R;
    for (let i = 0; i < n && !fijas; i++) {
      const q = R.prest.findIndex((p) => p.id === id);
      if (q >= 0) R.prest.splice(q, 1);
    }
    R.inv[id] = Math.max(0, this.n(id) - n);
    if (!R.inv[id]) R.orden = R.orden.filter((k) => k !== id);
    this.stats();
  }
  gana(oro, xp) {
    const R = this.R,
      J = this.J;
    const k = (this.hay('prisa') ? REG.prisa.oro : 1) * (this.noche(6) ? REG.noche.oro : 1);
    this.oro += Math.round(oro * k * Math.pow(this.coef, RIE.paga));
    R.xp += xp;
    const antes = R.nivel;
    for (let q; R.xp >= (q = pideXp(R.nivel));) {
      R.xp -= q;
      R.nivel++;
      this.stats(true);
      S.meta();
    }
    if (R.nivel > antes) {
      /* por encima de la cabeza: encima de él no se le veía */
      const { x, y, z } = J.jug.b.p;
      J.texto(`Nivel ${R.nivel}`, v3(x, y + 2.5, z));
    }
  }
  /** `de`: quién cura. Con el Corazón de carbón, solo él. */
  cura(n, de) {
    if (this.tur > 0 || (this.pacto('corazon') && de !== 'corazon')) return;
    this.vida = Math.min(this.vidaM, this.vida + n * (this.noche(5) ? REG.noche.cura : 1));
  }
  /* ── enemigos ── */
  /** Vida y daño según el momento de la partida. `el`: qué élite es, si lo es (`ELITE`). */
  dota(m, el) {
    const n = this.nivM - 1,
      e = RIE.elite,
      todos = this.hay('elites'),
      suelto = !m.jefe && m.tipo !== 'paje';
    if (todos && suelto) el ||= pick2(this.r, elites(this.R.etapa));
    m.hp = 1; // el blindaje aquí es vida
    m.vida = m.vidaM = (m.d?.v ?? RIE.vMalo[m.tipo]) * (1 + 0.36 * n) * (el ? (todos ? REG.elites.vida : e.vida) : 1);
    if (suelto && this.hay('enjambre')) m.vida = m.vidaM *= REG.enjambre.vida;
    m.kd = (1 + 0.25 * n) * (el ? e.dano : 1);
    m.roce = {};
    if (el) {
      m.el = el;
      m.c.esc *= 1.14;
      m.colEl = BARRA[el] || ELITE[el];
      /* el turbio va casi en negro: un gris no se distinguiría */
      m.c.tinta(ELITE[el], el === 'turbio' ? 0.88 : undefined);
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
        const m = this.llega(this.dota(creaJefe(J, X, Z, k, i + a)));
        this.jefes.push(m);
        if (k === 'krampus' && this.R.etapa >= RIE.robo.desde) J.luego(1.4, () => this.roba(m));
        J.polvo(m.b.p, 40, 2.4);
      }
    this.jefeV = this.jefes.reduce((s, m) => s + m.vidaM, 0);
    for (const k of this.turno) ve('j.' + k);
    S.boom();
    J.sacude(0.8);
    /* apunta quién ha venido: hasta que no estén todos no repite */
    const R = this.R;
    for (const k of this.turno) {
      if (k !== 'krampus' && !R.jefV.includes(k)) R.jefV.push(k);
      if (R.jefV.length >= TURNO.length) ((R.jefV = []), R.vueltaJ++);
    }
  }
  /** Krampus se queda con parte de lo que llevas. Lo suelta a golpes, y todo al acabar. */
  roba(m) {
    const J = this.J,
      B = RIE.robo,
      l = this.R.orden.flatMap((k) => Array(this.fijo(k)).fill(k)),
      n = Math.min(l.length, clamp(Math.round(l.length * B.parte), B.min, B.max));
    if (m.ko || !n) return;
    m.saco = baraja(this.r, l).slice(0, n);
    m.saldo = 0;
    m.cada = (m.vidaM * B.vida) / n;
    for (const id of m.saco) this.quita(id, 1, true);
    J.ono('¡MÍO!', J.jug.b.p, 'g');
    J.texto(n > 1 ? `Te roba ${n} objetos` : 'Te roba un objeto', J.jug.b.p);
    J.sacude(0.5);
    S.finta();
  }
  /** Devuelve uno de los robados, o todos. */
  devuelve(m, todos) {
    if (!m.saco?.length) return;
    if (todos) {
      for (const id of m.saco.splice(0)) this.mete(id);
      return this.stats();
    }
    const id = m.saco.pop();
    this.coge(id);
    this.J.texto(`Recuperas ${BOTIN[id].n}`, this.J.jug.b.p);
  }
  /** El cencerro pide gente: uno más, si cabe. */
  refuerzo() {
    const q = this.fase !== 'listo' && this.J.malos.filter((m) => !m.ko).length < this.tope + 8 && this.punto();
    if (q) this.nace('pala', ...q);
  }
  /** Cuántos manda el director a la vez. */
  get tope() {
    const k = this.coef,
      n = this.R.noche - REG.noche.desde + 1,
      t = Math.min(
        (RIE.topes.findLast(([c]) => k >= c)?.[1] ?? RIE.tope) + Math.max(0, n),
        9 + k * 2.4 + (this.prisa ? 4 : 0) + Math.max(0, n),
      );
    return this.hay('enjambre') ? Math.min(REG.enjambre.tope, t * REG.enjambre.n) : t;
  }
  /** Con la cúpula o el jefe en marcha llega más gente. */
  get prisa() {
    return this.fase === 'carga' || this.fase === 'jefe';
  }
  /** Quita de la escena al que lleve más tiempo en el suelo, si lleva al menos `t`. Los bastones que tuviera clavados vuelven. */
  barre(t = 0) {
    let m = null,
      mm = -1;
    for (const q of this.J.malos) {
      const s = q.ko ? (q.c.rag?.t ?? 99) : -1;
      if (s >= t && s > mm) {
        mm = s;
        m = q;
      }
    }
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
      l = J.def.gente.filter((t) => (k >= RIE.desde[t] || this.hay('bando')) && !sobra(t)),
      tipo = l[(this.r() * l.length) | 0],
      base = RIE.coste[tipo],
      todos = this.hay('elites'), // los pone `dota`
      n = this.hay('enjambre') ? REG.enjambre.n : 1,
      el =
        !todos && k > RIE.elite.desde && this.r() < 0.18 + 0.03 * k && this.cred > base * RIE.elite.por
          ? pick2(this.r, elites(this.R.etapa))
          : null,
      q = this.punto();
    if (!q) return;
    for (let i = 0; i < (el ? 1 : 4) * n && vivos + i < tope; i++) {
      /* los que apoyan no vienen en grupo: traen compañía */
      const t = i && RIE.apoyo[tipo] ? 'pala' : tipo,
        c = (RIE.coste[t] * (el ? RIE.elite.por : todos ? REG.elites.por : 1)) / n;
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
    if (m.cubre?.()) return true;
    if (G) {
      if (J.t < (m.roce[como] || 0)) return true;
      m.roce[como] = J.t + G;
    }
    /* los de las torres caen siempre de una patada al pie o de un tirón: que nadie se quede fuera de alcance */
    if (como === 'torre') m.vida = 0;
    else {
      const k = como === 'patada' ? (1 + J.kPata / 8) * (1 + 0.3 * this.n('clavos')) : como === 'nevada' ? 1 + this.n('nevada') : 1,
        d = this.dano * (J.per.fuerza(m, como) ?? RIE.golpe[como] ?? 2) * k;
      this.hiere(m, d, deGolpe(J, m, como), {
        cad: DE_OBJETO[como] || (como in RIE.activa ? PARTE[como] : DIRECTO),
        cab: como === 'cabeza',
        como,
      });
      J.per.acierta(m, como, d);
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
    m.c.dado?.();
    m.alerta();
    return true;
  }
  /**
   * Resta vida y enseña cuánta. `de`: quién lo ha hecho, para la cuenta del final. `cad`: por dónde va la cadena; sin ella no salta nada.
   * Quien llama se encarga de tumbarlo si llega a cero.
   */
  hiere(m, d, de, { cad, cab, como } = {}) {
    if (m.ko || m.vida <= 0 || m.cubre?.()) return;
    const R = this.R,
      /* por sorpresa, siempre crítico */
      c = cad && ((!cad.n && m.est === 'ronda') || this.ef.suerte(this.crit, cad));
    if (c) d *= 2;
    if (cad && m.vida > m.vidaM * 0.9) d *= 1 + 0.5 * this.n('peladilla');
    m.barra = 3;
    {
      const p = this.J.jug.b.p,
        x = m.b.p.x - p.x,
        z = m.b.p.z - p.z,
        l = hyp(x, z) || 1;
      m.c.encaja(x / l, z / l, (c || cab ? 1.5 : 0.9) * (m.jefe ? 0.5 : 1));
    }
    const espera = cad && this.ef.calla && this.n('medianoche');
    if (espera) this.ef.aparta(m, d, de);
    else {
      m.vida -= d;
      R.dano += d;
      R.por[de] = (R.por[de] || 0) + d;
      m.duele?.(d);
      if (m.saco?.length && m.vida > 0) for (m.saldo += d; m.saco.length && m.saldo > m.cada; m.saldo -= m.cada) this.devuelve(m);
    }
    if (cad && !cad.n && this.pacto('corona') && this.ef.suerte(PAC.corona.sale, cad)) this.gana(PAC.corona.da, 0);
    this.num(m, d, espera ? 'gu' : c || cab ? 'cr' : '');
    /* venga de donde venga el daño, él y los de al lado dejan de estar tranquilos en el acto */
    if (m.est !== 'caza' && !m.jefe) m.alerta();
    if (cad && cad.n < EFE.cadena.saltos) this.ef.directo(m, c, como, cad);
  }
  /** Daño de rebote: el de los objetos. Con `cad`, puede activar otros. Remata si hace falta. */
  sec(m, d, de, cad) {
    if (m.ko || m.vida <= 0 || this.ef.espera(m, d, de, cad)) return;
    this.hiere(m, d, de, { cad });
    if (m.vida > 0) return;
    m.ult = de;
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
    if ((l[cl] = this.J.flota(cifra(d), () => p, 0.55, 'nu ' + cl))) Object.assign(l[cl], { d, ap: 84 });
  }
  baja(m) {
    const J = this.J,
      k = m.jefe ? 6 : m.el ? (this.hay('elites') ? REG.elites.por : RIE.elite.por) * (m.el === 'dorado' ? 2 : 1) : 1,
      gordo = m.tipo === 'bruto' || !(m.tipo in RIE.oro);
    this.R.bajas++;
    if (!m.sinPaga) {
      const oro = (gordo ? RIE.oro.bruto : RIE.oro[m.tipo]) * k,
        xp = (gordo ? 14 : 5) * k;
      this.gana(oro, xp);
      this.migas(m.ojo(v3()), 5 * k);
      if (this.rem.va) this.premia(m, oro, xp);
      if (oro && this.n('hucha') && this.ef.suerte(RIE.bolsa.sale * this.n('hucha'))) this.bolsa(m);
      if (this.pacto('corazon')) this.cura(this.vidaM * PAC.corazon.cura, 'corazon');
    }
    if (m.robo) this.oro += m.robo; // lo que se había llevado un dorado
    m.alCaer?.();
    this.devuelve(m, true);
    this.ef.cae(m);
    if (!m.jefe && !m.sinPaga && this.hay('aguinaldo') && this.r() < (m.el ? REG.aguinaldo.elite : REG.aguinaldo.sale))
      this.cosas.suelta(sacaBotin(this.r, SUERTE.cofre), m.b.p);
    if (!m.jefe && this.hay('rencor')) this.rencor(m);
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
    J.grande('Jefe vencido', 1.6);
    J.frena(0.6, 0.12);
    S.meta();
    if (this.fase === 'jefe' || this.cosas.de('baliza')[0].car >= 1) this.listo();
    this.objetivo();
  }
  /** El petardo que deja quien cae. A los suyos también les da. */
  rencor(m) {
    const J = this.J,
      E = REG.rencor,
      p = m.b.p.clone();
    p.y = J.w.h(p.x, p.z);
    if (J.marcas.length > 20) return;
    J.avisa(
      p,
      E.av,
      () => {
        this.ef.revienta(p, E.r, E.suyo, 'petardo');
        this.zona(p, E.r, { tipo: 'boom', kd: (m.kd || 1) * E.dano });
      },
      E.r,
    );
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
    let d = base * (m?.kd ?? 1 + 0.25 * (this.nivM - 1)) * Math.pow(this.dif, 0.4) * (J.t < m?.brio ? REV.tambor.dano : 1) * J.per.coraza;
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
    if (this.pacto('corona') && this.oro) {
      this.oro -= Math.ceil(this.oro * PAC.corona.quita);
      this.migas(J.jug.b.p.clone().setY(J.jug.b.p.y + 1), 6);
    }
    if (this.noche(8)) {
      this.mella = Math.min(this.vidaT * (1 - REG.noche.minimo), this.mella + d * REG.noche.mella);
      this.vidaM = this.vidaT - this.mella;
      this.vida = Math.min(this.vida, this.vidaM);
    }
    this.tD = 0;
    J.per.herido();
    const k = d / this.vidaM;
    FX.dano = Math.max(FX.dano, clamp(k * 2.4, 0.15, 0.9));
    J.sacude(clamp(k * 2, 0.15, 0.6));
    S.dano();
    this.num(J.jug, d, 'ma');
    if (m?.el === 'dorado' && this.oro > 0) {
      const g = Math.min(this.oro, Math.ceil(this.oro * RIE.elite.roba) + 2);
      this.oro -= g;
      m.robo = (m.robo || 0) + g;
      J.texto(`Te roba ${galletas(g)}`, J.jug.b.p);
      this.migas(J.jug.ojo?.(v3()) || J.jug.b.p, 6);
    } else if (m?.el === 'turbio') {
      if (this.tur <= 0) J.texto('Sin curación', J.jug.b.p);
      this.tur = RIE.elite.turbio;
    }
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
    if (J.per.aguanta()) return;
    if (!this.n('rosco')) {
      this.vida = 0;
      for (const q of this.jefes) this.devuelve(q, true);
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
    this.J.per.asusta(p, r);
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
    this.den = true;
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
    return (
      (c.k === 'baliza' ? RIE.cupulaR : RIE.totemR) *
      (this.noche(2) ? REG.noche.cupula : 1) *
      (this.pacto('impaciente') ? PAC.impaciente.radio : 1)
    );
  }
  /** Solo carga con Cardo dentro. */
  pasoCupula(dt) {
    const c = this.cen,
      p = this.J.jug.b.p;
    if (!c) return;
    const bal = c.k === 'baliza',
      T = bal ? RIE.cupula + RIE.cupulaMas * (this.R.etapa - 1) : RIE.totem;
    const den = hyp(p.x - c.p.x, p.z - c.p.z) < this.abarca(c);
    if (den !== this.den) {
      this.den = den;
      this.tF = 0;
      den ? S.dentro() : S.fuera();
    }
    this.tF += dt;
    if (!den) return;
    const a = Math.floor(c.car * T);
    c.car = Math.min(1, c.car + (dt * (this.pacto('impaciente') ? PAC.impaciente.carga : 1)) / T);
    if (Math.floor(c.car * T) !== a) ton(520 + 500 * c.car, 0.08, 0.05, 'triangle');
    if (c.car < 1) return;
    this.cen = null;
    S.meta();
    if (bal) {
      if (!this.jefes.length) this.listo();
    } else {
      c.viva = false;
      this.gana(RIE.pagaTotem, 10);
      this.cura(this.vidaM * RIE.curaTotem);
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
    /* con Krampus fuera de combate se puede volver a casa */
    this.hayC = this.J.def.jefe === 'krampus' && this.cosas.abreCasa();
    this.objetivo();
  }
  /** Por la chimenea: partida ganada. */
  aCasa(c) {
    const R = this.R,
      J = this.J,
      p = J.jug.b.p;
    if (J.fin) return;
    R.casa = true;
    /* la despedida se ve desde la chimenea */
    J.vistas = [
      [v3(c.p.x, c.p.y + 1.6, c.p.z), 0.95, 7.5],
      [v3(p.x, p.y + 1.3, p.z), 0.5, 5.5, 0.6],
      [v3(c.p.x, c.p.y + 2.4, c.p.z), 0.7, 14],
    ];
    J.def.vozFin = R.noche === 8 ? CASA.at(-1) : CASA[R.sem % (CASA.length - 1)];
    J.gana();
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
        listo: this.hayC
          ? 'Vuelve a casa por la chimenea o sigue en el trineo'
          : this.hayT
            ? 'Patea el trineo o entra en la tienda'
            : 'Patea el trineo para escapar',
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
    this.cura(dt * this.regen);
    const az = this.ef.az > 0 ? 1.15 + 0.15 * this.n('azucar') : 1;
    J.kCad = (1 + 0.15 * this.n('cafe')) * az * (this.pacto('robado') ? PAC.robado.cad : 1);
    J.vuelve = RIE.vuelve / J.kCad;
    J.dif.cad = Math.max(0.55, 1.15 - 0.05 * this.coef) * (this.noche(7) ? REG.noche.cad : 1);
    J.def.turnos = Math.min(8, 3 + Math.floor(this.coef * 0.7));
    this.fri -= dt;
    this.tur -= dt;
    J.kVel = J.per.vel * (1 + 0.12 * this.n('zapas')) * az * (this.fri > 0 ? 0.6 : 1) * (this.pacto('plomo') ? PAC.plomo.vel : 1);
    this.pasoLoca(dt);
    if (!fuera) {
      this.pasoPrest(dt);
      this.pasoPactos(dt);
      this.director(dt);
    }
    this.pasoCupula(dt);
    this.cosas.paso(dt);
    this.ef.paso(dt);
    const corre = this.noche(4) ? REG.noche.corre : 1,
      mira = (this.tV -= dt) < 0,
      p = J.jug.b.p;
    if (mira) this.tV = 0.5;
    let caidos = 0;
    for (const m of J.malos) {
      if (m.ko) caidos++;
      if (m.barra > 0) m.barra -= dt;
      m.kv = (J.t < m.brio ? REV.tambor.vel : 1) * corre;
      /* al cuaderno, en cuanto se le tiene cerca */
      if (mira && !m.jefe && !m.duerme && hyp(m.b.p.x - p.x, m.b.p.z - p.z) < 16) {
        ve('e.' + m.tipo);
        if (m.el) ve('l.' + m.el);
      }
      if (m.el) this.pasoElite(m, dt);
    }
    if (caidos > RIE.caidos) this.barre();
    else if (J.malos.length > 30) this.barre(3);
  }
  /** Lo prestado se rompe al acabarse el tiempo. Unos segundos antes, avisa. */
  pasoPrest(dt) {
    for (const q of [...this.R.prest]) {
      const a = q.t;
      if ((q.t -= dt) > 0) {
        if (a > 3 && q.t <= 3) S.tic();
        continue;
      }
      this.quita(q.id);
      S.madera(0.5);
      const p = this.J.jug.b.p;
      this.J.texto(`Adiós, ${BOTIN[q.id].n}`, p);
      for (let i = 0; i < 6; i++)
        this.J.tr.pon(v3(p.x, p.y + 1.1, p.z), v3(rnd(-3, 3), rnd(2, 5), rnd(-3, 3)), [0.12, 0.05, 0.14], '#9aa4b5', 3);
    }
  }
  /** Lo que hacen por su cuenta dos de los élites. */
  pasoElite(m, dt) {
    const J = this.J,
      p = m.b.p,
      { cura: C, chispa: H } = RIE.elite,
      cura = m.el === 'muerdago';
    if ((!cura && m.el !== 'trueno') || m.ko || m.est !== 'caza' || (m.tE = (m.tE ?? 1) - dt) > 0) return;
    if (cura) {
      m.tE = C.cada;
      for (const q of J.malos) {
        if (q === m || q.ko || q.jefe || q.vida >= q.vidaM || q.b.p.distanceTo(p) > C.r) continue;
        q.vida = Math.min(q.vidaM, q.vida + q.vidaM * C.k);
        q.barra = 1.5;
        for (let i = 0; i < 8; i++) {
          const k = i / 7;
          J.lz.pon(
            p.x + (q.b.p.x - p.x) * k,
            p.y + 1.1 + (q.b.p.y - p.y) * k,
            p.z + (q.b.p.z - p.z) * k,
            0,
            0.8,
            0,
            0.4,
            0.13,
            [1, 7, 2],
            0.9,
          );
        }
      }
      return;
    }
    m.tE = H.cada;
    const j = J.jug.b.p;
    if (hyp(j.x - p.x, j.z - p.z) > 16 || J.marcas.length > 14) return;
    const q = p.clone();
    J.avisa(
      q,
      H.av,
      () => {
        this.estalla(q, H.r, 0.18, ELITE.trueno);
        this.zona(q, H.r, { tipo: 'boom', kd: m.kd * H.k });
      },
      H.r,
    );
  }
  /** Los que hacen algo por su cuenta. En la tienda, quietos. */
  pasoPactos(dt) {
    const J = this.J,
      R = this.R;
    if (this.pacto('espejo') && (R.esp += dt) >= PAC.espejo.cada) {
      R.esp = 0;
      this.refleja();
    }
    if (!this.pacto('vela') || !J.loc || J.locCd > 0 || !J.vivo || J.fin || (this.tP -= dt) > 0) return;
    /* la que no puede en ese momento, lo vuelve a intentar enseguida */
    this.tP = PAC.vela.cada;
    if (J.loc.puede?.() === false) return;
    const p = J.jug.b.p,
      f = v3(J.mir.x - p.x, 0, J.mir.z - p.z);
    if (f.lengthSq() < 0.01) f.set(Math.sin(J.jug.yaw), 0, Math.cos(J.jug.yaw));
    usaLoc(J, f.normalize());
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
    if (this.fase === 'listo' || this.fase === 'tienda') return [l.tri.p, ...l.de('casa').map((c) => c.p)];
    /* al que se esconde no lo delata la flecha */
    if (this.jefes.length) return this.jefes.filter((m) => !m.duerme).map((m) => m.b.p);
    const t = l.de('totem').filter((c) => c.viva);
    return t.length ? t.map((c) => c.p) : [l.de('baliza')[0].p];
  }
}
/** Golpes que apenas interrumpen. */
const LEVE = new Set(['baston', 'bola', 'duende', 'rebote', 'escupe', 'aguja', 'sierra', 'moneda', 'cobro', 'oca', 'uve']);
const CERO = v3();
/** El golpe de Cardo: de aquí salen todas las cadenas. */
const DIRECTO = Object.freeze({ n: 0, ya: [] });
/** Los que solo activan en parte. */
const PARTE = Object.fromEntries(Object.entries(RIE.activa).map(([k, a]) => [k, Object.freeze({ n: 0, ya: [], a })]));
/** Golpes que dan los propios objetos: ya van un salto adelante. */
const DE_OBJETO = { rebote: Object.freeze({ n: 1, ya: ['caramelo'] }), nevada: Object.freeze({ n: 1, ya: ['nevada'] }) };
const BRASA = [8, 3, 0.6],
  HIELO = [2, 5, 8];
/** Segundos en los que varios golpes al mismo se suman en un solo número. */
const JUNTA = 0.14;
const cifra = (d) => (d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + 'k' : Math.max(1, Math.round(d)));
const juntos = (l) => l.join(' y ');
/**
 * Color de cada élite. Ascua explota al caer; escarcha te frena; muérdago cura a los demás; dorado te roba galletas y paga el doble;
 * trueno deja chispas que estallan; turbio corta tu curación.
 */
const ELITE = { ascua: '#ff5a14', escarcha: '#4fd2ff', muerdago: '#4fd05a', dorado: '#ffcf2e', trueno: '#b58cff', turbio: '#2b2140' };
/** El de su barra de vida, si con el suyo no se lee. */
const BARRA = { ascua: '#ff8a2e', escarcha: '#6fd8ff', turbio: '#a9a3b8' };
/** Los que pueden venir en una etapa: el turbio, más tarde. */
const elites = (e) => Object.keys(ELITE).filter((k) => k !== 'turbio' || e >= 6);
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
    const r = J.rie,
      va = r.cen && !r.den && J.vivo && !J.fin;
    /* de golpe al salir; pasado un momento ya está visto, y baja para dejar pelear */
    FX.fuera = amor(FX.fuera, va ? (r.tF < 2.5 ? 1 : 0.6) : 0, va ? 9 : 6, dt);
    J.rie.cosas.dibuja(J.al, dt);
    J.rie.ef.dibuja(dt);
    J.rie.senal.dibuja(dt);
    J.rie.marc?.pinta(dt);
  },
  baja: (J, m, como) => J.rie.baja(m, como),
  remate: (J, m, como) => J.rie.remata(m, como),
  guia: (J) => J.rie.guia(),
  refuerzo: (J) => J.rie.refuerzo(),
  lanza: (J, d) => J.rie.ef.repuesto(d),
  patea(J, d, ya) {
    J.rie.ef.patea(d, ya);
    return J.rie.cosas.patea(d, ya);
  },
  /* imán y cuerda elástica */
  engancha(J, m) {
    m.enT = J.t;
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

export { DIFICIL, ELITE, FRIO, RIE, RIESGO, Riesgo, TIENDA, defDe, defRiesgo, defTienda, elites, nuevaRiesgo, numeros, pideXp };
