/**
 * Riesgo de Nieve: partida sin final, con vida, daño, galletas y objetos que se acumulan. Números y reglas, en `docs/MODOS.md`.
 * Es una misión más: `Partida` la llama por los ganchos de `RIESGO` y guarda el estado en `J.rie`. Lo que pasa de etapa en etapa es `run`.
 * Nada de aquí dibuja: las señales del suelo están en `mundo/senales.js` y el marcador, en `ui/marcador.js`.
 */
import { BORDE, TEMAS } from '../mundo/mapaRiesgo.js';
import { TAU, clamp, hyp, rng, rnd, v3 } from '../nucleo/util.js';
import { FX } from '../nucleo/render.js';
import { JUG } from '../actores/jugador.js';
import { S } from '../nucleo/audio.js';
import { crea } from '../actores/especiales.js';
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
  /** Lo que cambia respecto a la historia: aquí se pega sin parar. */
  vuelve: 3,
  bastones: 4,
  porBaja: 0.25,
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
  },
  /** Los que repiten contacto: como mucho un golpe cada tantos segundos. */
  roce: { domino: 0.5, objeto: 0.5, reno: 0.45, trineo: 0.4, grito: 0.5 },
  dMalo: { tira: 13, pala: 17, bruto: 30, mortero: 24, vigia: 15, boom: 22, jefe: 34 },
  vMalo: { tira: 42, pala: 56, mortero: 50, vigia: 40, bruto: 170 },
  oro: { tira: 6, pala: 6, mortero: 8, vigia: 8, bruto: 18 },
  coste: { tira: 8, pala: 8, mortero: 12, bruto: 26 },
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
/** Partida nueva. */
const nuevaRiesgo = (dif = 'media', sem = (Math.random() * 1e6) | 0) => ({
  modo: 'riesgo',
  dif,
  sem,
  etapa: 1,
  t: 0,
  nivel: 1,
  xp: 0,
  bajas: 0,
  dano: 0,
  mej: {},
});
/** Definición de la etapa a partir del estado de la partida. */
const defRiesgo = (R) => {
  const e = R.etapa,
    tema = TEMAS[(e - 1 + R.sem) % TEMAS.length];
  return {
    niv: 0,
    mision: 'riesgo',
    etapa: e,
    nom: tema.n,
    tema,
    meta: e % 2 ? 'baliza' : 'totems',
    sem: (R.sem + e * 7919) | 0,
    enemigos: 28,
    cad: 1,
    turnos: 3,
  };
};
/** Lo que pide cada nivel de Cardo. */
const pideXp = (n) => 26 * Math.pow(1.42, n - 1);

class Riesgo {
  constructor(J) {
    this.J = J;
    this.R = J.run;
    /* azar del director, aparte del mapa: misma semilla, misma partida mientras se juegue igual */
    this.r = rng(J.def.sem ^ 0x5bd1e995);
    this.fase = 'busca'; // busca → carga | jefe → listo
    this.oro = 0;
    this.cred = 6;
    this.tw = 5;
    this.tD = 9;
    J.vuelve = RIE.vuelve;
    J.porBaja = RIE.porBaja;
    J.kPlano = 1.1;
    J.floM = 40;
    J.hp = J.hpM = 1; // aquí manda la vida
    this.stats();
    this.vida = this.vidaM;
    J.bast = J.bastM;
    for (const m of J.malos) this.dota(m);
    this.senal = new Senales(this);
    this.marc = null; // el marcador lo pone la página
  }
  /* ── números ── */
  /** Lo que depende del nivel. Subir la vida máxima también cura lo que sube. */
  stats() {
    const J = this.J,
      l = this.R.nivel - 1,
      a = this.vidaM;
    this.vidaM = RIE.vida + RIE.vidaNiv * l;
    if (a) this.vida += this.vidaM - a;
    this.dano = RIE.dano + RIE.danoNiv * l;
    this.crit = 0.03;
    J.bast += RIE.bastones - J.bastM;
    J.bastM = RIE.bastones;
    J.jug.ltM = JUG.lentoT;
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
  gana(oro, xp) {
    const R = this.R,
      J = this.J;
    this.oro += Math.round(oro * Math.pow(this.coef, 0.95));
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
  /** Vida y daño según el momento de la partida. */
  dota(m) {
    const n = this.nivM - 1;
    m.hp = 1; // el blindaje aquí es vida
    m.vida = m.vidaM = RIE.vMalo[m.tipo] * (1 + 0.36 * n);
    m.kd = 1 + 0.25 * n;
    m.roce = {};
    return m;
  }
  /** Uno más, ya alerta. Si no caben más cuerpos, no entra. */
  nace(tipo, x, z) {
    const J = this.J;
    if (J.malos.length > J.tropa.n - 3 && !this.barre()) return null;
    const m = this.dota(crea(J, x, z, tipo));
    m.yaw = m.py = Math.atan2(J.jug.b.p.x - x, J.jug.b.p.z - z);
    m.pp = m.b.p.clone();
    m.est = 'caza';
    m.cd = 0.8 + this.r() * 0.8;
    J.polvo(m.b.p, 18, 1.4);
    return m;
  }
  /** Quita de la escena al que lleve más tiempo en el suelo. Los bastones que tuviera clavados vuelven. */
  barre(t = 0) {
    const J = this.J,
      i = J.malos.findIndex((m) => m.ko && !(m.c.rag?.t < t));
    if (i < 0) return false;
    const [m] = J.malos.splice(i, 1);
    for (const c of J.clav) if (c.e === m) ((c.e = null), (c.t = 99));
    return true;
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
      prisa = this.fase === 'carga' || this.fase === 'jefe';
    this.cred += dt * (1.1 + 0.75 * k) * (prisa ? 1.5 : 1) * this.dif;
    if ((this.tw -= dt) > 0 || this.fase === 'listo') return;
    this.tw = (3.5 + this.r() * 3.5) * (prisa ? 0.7 : 1);
    const pie = J.malos.filter((m) => !m.ko),
      cerca = pie.filter((m) => m.est === 'caza' || hyp(m.b.p.x - p.x, m.b.p.z - p.z) < 26).length,
      vivos = Math.max(pie.length - 14, cerca),
      tope = Math.min(RIE.tope, 9 + k * 2.4 + (prisa ? 4 : 0)),
      l = ['tira', 'pala', 'mortero', ...(k > 1.25 ? ['bruto'] : [])],
      tipo = l[(this.r() * l.length) | 0],
      c = RIE.coste[tipo],
      q = this.punto();
    if (!q) return;
    for (let i = 0; i < 4 && this.cred >= c && vivos + i < tope; i++) {
      this.cred -= c;
      this.nace(tipo, ...J.w.hueco(this.r, q[0], q[1], 2.6, 0.7));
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
      const d = this.dano * (RIE.golpe[como] ?? 2) * (como === 'patada' ? 1 + J.kPata / 8 : 1);
      this.hiere(m, d, { proc: true, cab: como === 'cabeza' });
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
  /** Resta vida y enseña cuánta. `proc`: golpe directo, el que dispara efectos. Quien llama se encarga de tumbarlo si llega a cero. */
  hiere(m, d, { proc, cab } = {}) {
    if (m.ko || m.vida <= 0) return;
    /* por sorpresa, siempre crítico */
    const c = proc && (m.est === 'ronda' || Math.random() < this.crit);
    if (c) d *= 2;
    m.vida -= d;
    m.barra = 3;
    this.R.dano += d;
    this.num(m, d, c || cab ? 'cr' : '');
  }
  /** Número que salta del golpe. */
  num(m, d, cl) {
    const p = v3(m.b.p.x + rnd(-0.5, 0.5), m.b.p.y + 1.9 * m.c.esc + rnd(0.5), m.b.p.z);
    this.J.flota(d >= 1000 ? (d / 1000).toFixed(1).replace('.', ',') + 'k' : Math.max(1, Math.round(d)), () => p, 0.55, 'nu ' + cl);
  }
  baja(m) {
    const J = this.J;
    this.R.bajas++;
    this.gana(RIE.oro[m.tipo], m.tipo === 'bruto' ? 14 : 5);
    this.migas(m.ojo(v3()), 5);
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
    let d = base * (m?.kd ?? 1 + 0.25 * (this.nivM - 1)) * Math.pow(this.dif, 0.4);
    J.inv = 0.14;
    /* de casi lleno no se cae de un solo golpe */
    if (this.vida > this.vidaM * 0.9) d = Math.min(d, this.vidaM * 0.88);
    this.vida -= d;
    this.tD = 0;
    const k = d / this.vidaM;
    FX.dano = Math.max(FX.dano, clamp(k * 2.4, 0.15, 0.9));
    J.sacude(clamp(k * 2, 0.15, 0.6));
    S.dano();
    this.num(J.jug, d, 'ma');
    if (this.vida <= 0) {
      this.vida = 0;
      J.muere(de);
    }
  }
  /* ── cada paso ── */
  paso(dt) {
    const J = this.J;
    this.R.t += dt;
    this.tD += dt;
    this.cura(dt * (RIE.regen + 0.25 * (this.R.nivel - 1)));
    J.dif.cad = Math.max(0.55, 1.15 - 0.05 * this.coef);
    J.def.turnos = Math.min(8, 3 + Math.floor(this.coef * 0.7));
    this.director(dt);
    for (const m of J.malos) if (m.barra > 0) m.barra -= dt;
    if (J.malos.length > 24) this.barre(3);
  }
  guia() {
    return [this.J.sal.p];
  }
}
/** Golpes que apenas interrumpen. */
const LEVE = new Set(['baston', 'bola', 'duende']);
const CERO = v3();
/** La misión. */
const RIESGO = {
  t: 'Busca la baliza',
  n: 1,
  plano: 'riesgo',
  bpm: 126,
  sola: true,
  seguida: true,
  empieza: (J) => (J.rie = new Riesgo(J)),
  paso: (J, dt) => J.rie.paso(dt),
  frame(J, dt) {
    J.rie.senal.dibuja();
    J.rie.marc?.pinta(dt);
  },
  baja: (J, m, como) => J.rie.baja(m, como),
  guia: (J) => J.rie.guia(),
  pupa(J, n, de, m) {
    J.rie.pupa(m, de);
    return true;
  },
};

export { DIFICIL, FRIO, RIE, RIESGO, Riesgo, defRiesgo, nuevaRiesgo, pideXp };
