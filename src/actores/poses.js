/**
 * Cómo se mueve cada uno al dibujarse: andar, correr, pararse, saltar, llevar el arma y pegar. Postura entera a partir de posturas clave, no de
 * las articulaciones de las reglas (`c.j`), que siguen donde estaban y solo mandan en la mano que lanza o apunta.
 *
 * Se trabaja visto desde él: `x` a su derecha, `y` arriba y `z` hacia donde mira. Al final pasa al mundo.
 *
 * Lo que hace que no parezca un muñeco: el pie que pisa va clavado al suelo y se mueve justo lo que anda el cuerpo; entre paso y paso hay un
 * momento en el aire; las caderas miran hacia donde se corre aunque el pecho apunte a otro lado; los hombros giran al revés que las caderas; y
 * al parar, los pies se recolocan de uno en uno.
 */
import { TAU, TI, amor, clamp, ik, lerp, suave, v3 } from '../nucleo/util.js';

/**
 * La manera de andar de cada uno. `alto` y `corre`: altura de la cadera quieto y a la carrera; `bote`: lo que sube y baja al correr; `cae`: el
 * pisotón; `cont`: cuánto se bambolea; `incl`: cuánto se echa adelante corriendo, y `encorva`, siempre; `giro`: hombros; `cad`: caderas;
 * `braz`: vaivén de los brazos; `codo`; `abre`: brazos separados del cuerpo; `pies`: piernas abiertas; `alza`: lo que levanta los pies; `cojo`.
 */
const BASE = {
  alto: 0.945,
  corre: 0.885,
  bote: 0.045,
  cae: 0.01,
  cont: 0.03,
  incl: 0.26,
  encorva: 0.05,
  giro: 0.34,
  cad: 0.2,
  braz: 1,
  codo: 1.35,
  abre: 0.2,
  pies: 1,
  alza: 1,
  cojo: 0,
};
const e = (o) => ({ ...BASE, ...o });
const ANDAR = {
  cardo: e({ alto: 0.925, corre: 0.865, bote: 0.055, cont: 0.055, incl: 0.36, encorva: 0.1, giro: 0.5, abre: 0.4, pies: 1.15, codo: 1.25 }),
  tira: e({ alto: 0.955, bote: 0.04, incl: 0.24, giro: 0.24, alza: 0.78 }),
  vigia: e({ alto: 0.955, bote: 0.04, incl: 0.24, giro: 0.24, alza: 0.78 }),
  pala: e({ alto: 0.9, corre: 0.87, encorva: 0.16, incl: 0.2, bote: 0.065, cont: 0.05, alza: 1.1, abre: 0.28 }),
  bruto: e({ alto: 0.94, corre: 0.91, bote: 0.03, cae: 0.055, cont: 0.085, encorva: 0.14, giro: 0.55, abre: 0.46, pies: 1.35, alza: 0.85 }),
  mortero: e({ bote: 0.03, cae: 0.03, cont: 0.085, incl: 0.14, abre: 0.42, pies: 1.2, alza: 0.75 }),
  escudo: e({ alto: 0.93, cont: 0.04, encorva: 0.12 }),
  noel: e({ cont: 0.07, incl: 0.16, abre: 0.38, cae: 0.03, pies: 1.1 }),
  krampus: e({ alto: 0.9, corre: 0.87, encorva: 0.3, cont: 0.08, giro: 0.5, abre: 0.46, pies: 1.25, cae: 0.05 }),
  befana: e({ alto: 0.9, encorva: 0.34, cojo: 0.5, cont: 0.05 }),
  paje: e({ bote: 0.075, alza: 1.3, incl: 0.34, encorva: 0.14 }),
  raton: e({ bote: 0.06, alza: 1.2, encorva: 0.2 }),
  gato: e({ alto: 0.9, encorva: 0.26, cont: 0.02, incl: 0.4 }),
  petardero: e({ bote: 0.07, cont: 0.05, alza: 1.2 }),
  tambor: e({ cont: 0.06, abre: 0.36, alza: 1.3, incl: 0.1 }),
  chupon: e({ alto: 0.9, corre: 0.86, incl: 0.3, bote: 0.06, cont: 0.04, giro: 0.4 }),
  tragaperras: e({ alto: 0.935, corre: 0.875, incl: 0.34, bote: 0.055, cont: 0.045, giro: 0.3 }),
  ocas: e({ incl: 0.04, encorva: 0, bote: 0.032, cae: 0.02, cont: 0.07, giro: 0.22, pies: 1.15, alza: 0.8 }),
};

/**
 * Cómo se lleva el arma cuando no se está usando. `d`: la mano derecha; `v`: hacia dónde apunta el arma; `a`: a qué distancia la coge la
 * izquierda. `c`: lo mismo cuando corre a por alguien. Con `pega`, es de las de dos manos que caen desde arriba.
 */
const PORTE = {
  lanza: { d: [0.25, 0.93, 0.17], v: [-0.5, 0.4, 0.77], a: 0.44 },
  tubo: { d: [0.24, 0.98, 0.08], v: [-0.5, 0.3, 0.81], a: 0.44 },
  pala: { d: [0.25, 1.06, 0.2], v: [-0.02, 0.72, -0.69], a: 0, c: { d: [0.3, 1.06, 0.22], v: [0.4, 0.72, -0.56], a: -0.26 }, pega: 1 },
  tenedor: { d: [0.25, 1.06, 0.2], v: [-0.02, 0.72, -0.69], a: 0, c: { d: [0.24, 0.98, 0.2], v: [-0.2, 0.5, 0.84], a: 0.3 }, pega: 1 },
  maza: { d: [0.36, 0.76, 0.04], v: [0.1, -0.16, -0.98], a: 0, c: { d: [0.3, 0.92, 0.1], v: [0.05, 0.7, -0.7], a: -0.26 }, pega: 1 },
};
for (const q of Object.values(PORTE)) for (const k of [q, q.c]) if (k) k.v = v3(...k.v).normalize();

/** El pie en el aire, en cinco momentos desde que despega hasta que pisa: por dónde va (0 atrás, 1 delante), a qué altura y cuánto cae la punta. */
const VUELA = {
  anda: { z: [0, 0.2, 0.58, 0.93, 1], y: [0.15, 0.2, 0.17, 0.13, 0.09], p: [0.55, 0.5, 0.15, -0.15, -0.28] },
  corre: { z: [0, -0.04, 0.44, 1.03, 1], y: [0.2, 0.49, 0.47, 0.27, 0.09], p: [0.7, 1.2, 0.75, 0.1, -0.18] },
};
/** Curva suave que pasa por los cinco valores. `t` de 0 a 1. */
const pasa = (l, t) => {
  const i = Math.min(3, Math.floor(t * 4)),
    x = t * 4 - i,
    b = l[i],
    c = l[i + 1],
    m = (c - (l[i - 1] ?? b)) * (i ? 0.5 : 1),
    n = ((l[i + 2] ?? c) - b) * (i < 3 ? 0.5 : 1),
    x2 = x * x,
    x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * b + (x3 - 2 * x2 + x) * m + (3 * x2 - 2 * x3) * c + (x3 - x2) * n;
};
const frac = (x) => x - Math.floor(x);

/**
 * Dónde va un pie en el momento `u` del paso (0, pisa): lo adelantado que está, a qué altura y cuánto cae la punta. `S`: qué parte del paso
 * está en el suelo; `lar`: lo que recorre pisando; `r`: de andar (0) a correr (1).
 */
const PIE = { z: 0, y: 0, p: 0 };
function pisada(u, S, lar, r, he = 1, alza = 1) {
  const A = lar * 0.43;
  if (u < S) {
    const t = u / S,
      ta = suave(0.6, 1, t);
    PIE.z = lerp(A, A - lar, t);
    PIE.y = 0.09 + ta * lerp(0.06, 0.11, r);
    PIE.p = ta * lerp(0.55, 0.7, r) - 0.24 * (1 - suave(0, 0.16, t));
  } else {
    const t = (u - S) / (1 - S),
      a = VUELA.anda,
      b = VUELA.corre;
    PIE.z = lerp(A - lar, A, lerp(pasa(a.z, t), pasa(b.z, t), r));
    PIE.y = 0.09 + (lerp(pasa(a.y, t), pasa(b.y, t) * he + 0.09 * (1 - he), r) - 0.09) * alza;
    PIE.p = lerp(pasa(a.p, t), pasa(b.p, t) * he, r);
  }
  return PIE;
}

const _p = v3(),
  _a = v3(),
  _h = [v3(), v3()],
  /** Cada brazo: su hombro y de qué lado cae. Cada pierna: su cadera. */
  BRA = [
    [3, -1],
    [6, 1],
  ],
  MUS = [
    [9, -1],
    [12, 1],
  ];
/** Lo que se recuerda de cada cuerpo entre un fotograma y el siguiente. */
const nuevo = (c) => ({
  mv: 0,
  r: 0,
  dx: 0,
  dz: 1,
  gp: 0, // hacia dónde miran las caderas, respecto al pecho
  y: 0, // muelle de caer de pie
  vy: 0,
  va: 0,
  cu: 0, // culatazo
  sp: 0,
  fr: 0, // cuánto está frenando
  ix: 0, // la inclinación, con un muelle que se pasa de largo
  iz: 0,
  ux: 0,
  uz: 0,
  caza: 0,
  fp: [
    { x: 0, z: 0, x0: 0, z0: 0, t: 1, hay: false },
    { x: 0, z: 0, x0: 0, z0: 0, t: 1, hay: false },
  ],
  pie: [v3(0, 1, 0), v3(0, 1, 0)], // hacia dónde mira el empeine
  wd: v3(0, 0, 1), // hacia dónde apunta el arma, y cuánto manda
  wk: 0,
  f: c.fase,
});

/**
 * Coloca las 15 articulaciones en `Q`. `q`: lo suyo (`c.peso`), `dt`: lo que ha pasado en pantalla. Devuelve lo que recuerda de él, con los pies
 * y el arma ya orientados.
 */
function coloca(c, Q, q, dt) {
  const n = (q.an ??= nuevo(c)),
    E = ANDAR[c.tipo] || BASE,
    F = c.f,
    s = c.esc,
    j = c.j,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    X = (x, z) => c.p.x + x * cy + z * sy,
    Z = (x, z) => c.p.z - x * sy + z * cy,
    vx = c.vel.x * cy - c.vel.z * sy,
    vz = c.vel.x * sy + c.vel.z * cy,
    sp = Math.hypot(vx, vz),
    ag = c.agacha,
    ai = clamp(c.aire, 0, 1),
    T = TI.value + q.f;
  n.mv = amor(n.mv, clamp(sp / 2.4, 0, 1), 16, dt);
  n.r = amor(n.r, suave(2.6, 6.4, sp), 12, dt);
  const mv = n.mv * (1 - ai),
    r = n.r;
  /* hacia dónde se mueve, visto desde él. Al cambiar de sentido pasa por cero: las zancadas se encogen y vuelven a crecer */
  if (sp > 0.3) ((n.dx = amor(n.dx, vx / sp, 13, dt)), (n.dz = amor(n.dz, vz / sp, 13, dt)));
  const rum = Math.atan2(n.dx, n.dz),
    atras = Math.abs(rum) > 1.85;
  n.gp = amor(n.gp, clamp((atras ? rum - Math.sign(rum) * Math.PI : rum) * 0.62, -0.85, 0.85) * clamp(sp / 2.4, 0, 1), 11, dt);

  /* frenar en seco: se clava un talón, el cuerpo se queda atrás y luego se pasa */
  if (dt > 0) {
    const de = (n.sp - sp) / dt;
    n.sp = sp;
    n.fr = de > 14 && ai < 0.5 ? Math.max(n.fr, clamp(de / 45, 0, 1)) : amor(n.fr, 0, 7, dt);
    const a = 150 * dt,
      q = Math.exp(-11 * dt);
    n.ux = (n.ux + (c.inc.x * cy - c.inc.z * sy - n.ix) * a) * q;
    n.uz = (n.uz + (c.inc.x * sy + c.inc.z * cy - n.iz) * a) * q;
    n.ix += n.ux * dt;
    n.iz += n.uz * dt;
  }
  const fr = n.fr * (1 - ai);

  /* ── en qué punto del paso va ── */
  const zan = clamp(sp * 0.105, 0, 0.62) * s,
    D = 2.174 * (2 * zan + 0.22), // metros que anda en un ciclo: sale de cómo avanza `c.fase`
    lar = Math.min(lerp(0.6, 0.36, r) * D, 1.04 * F.alto * s),
    S = clamp(lar / D, 0.26, 0.64), // qué parte del ciclo está cada pie en el suelo
    uL = frac(c.fase / TAU - 0.25),
    on = Math.cos(uL * TAU),
    apo = Math.cos((uL - S / 2) * TAU); // 1, todo el peso en la izquierda

  /* ── golpes: cargar, soltar y recoger ── */
  const ar = c.rag ? null : PORTE[c.arma],
    gE = c.golpeA > 0 ? 1 - c.golpeA : -1,
    gC = gE >= 0 ? suave(0, 0.38, gE) * (1 - suave(0.46, 0.63, gE)) : 0,
    gD = gE >= 0 ? suave(0.46, 0.63, gE) * (1 - suave(0.8, 1, gE)) : 0,
    lE = c.at > 0 ? 1 - c.at : -1,
    lA = lE >= 0 ? (c.sigue ? 1 : 1 - suave(0.5, 1, lE)) : 0,
    lV = lE >= 0 ? suave(0, 0.2, lE) * (c.sigue ? 1 - suave(0.45, 0.95, lE) : 1) : 0,
    lS = lE >= 0 ? suave(0.12, 0.5, lE) * lV * lA : 0, // ya ha soltado: el cuerpo sigue el giro
    ap = c.apunta;
  n.cu *= Math.exp(-11 * dt);
  n.caza = amor(n.caza, sp > 3.4 || gE >= 0 ? 1 : 0, 9, dt);

  /* ── caer de pie: las rodillas ceden ── */
  const yV = c.vel.y;
  if (n.va < -3 && yV > -0.6) n.vy -= Math.min(2.4, -n.va * 0.24);
  n.va = yV;
  if (dt > 0) {
    n.vy = (n.vy - n.y * 210 * dt) * Math.exp(-15 * dt);
    n.y = clamp(n.y + n.vy * dt, -0.24, 0.1);
  }

  /* ── cadera ── */
  const qui = (1 - n.mv) * (1 - ai),
    pes = Math.sin(T * 0.62) * qui, // el peso pasa de una pierna a otra
    bo = Math.cos((uL - (S + 0.5) / 2) * 2 * TAU) * lerp(-0.018, E.bote, r) * mv,
    pis = -E.cae * Math.exp(-(((frac(uL * 2) - 0.16) / 0.13) ** 2)) * mv,
    coj = -E.cojo * 0.07 * Math.max(0, Math.cos((uL - 0.5 - S / 2) * TAU)) * mv,
    hy =
      (lerp(E.alto, E.corre, n.mv * lerp(0.45, 1, r)) * F.alto -
        0.42 * ag +
        bo +
        pis +
        coj +
        n.y -
        0.05 * gC -
        0.17 * gD -
        0.02 * lA -
        0.04 * lS -
        0.07 * fr +
        0.06 * ai) *
      s,
    hx = (-E.cont * apo * mv + 0.034 * pes) * s,
    hz = (0.1 * gD - 0.06 * gC + 0.05 * lA * lV + 0.05 * lS - 0.02 * n.cu) * s,
    ca = n.gp + E.cad * on * mv * lerp(0.6, 1, r) - 0.28 * gC + 0.3 * gD + 0.2 * lA * (lV - 0.5),
    cc = Math.cos(ca),
    cs = Math.sin(ca),
    rol = (0.028 * apo * mv + 0.02 * pes) * s;
  n.ca = ca;
  Q[0].set(X(hx, hz), c.p.y + hy, Z(hx, hz));
  for (const [i, k] of MUS) {
    const w = 0.1 * F.cad * k * s;
    Q[i].set(X(hx + cc * w, hz - cs * w), c.p.y + hy - 0.03 * s - k * rol, Z(hx + cc * w, hz - cs * w));
  }

  /* ── pecho y cabeza ── */
  const ix = n.ix,
    iz = n.iz,
    ech = E.incl * r * (1 - ai) + 0.5 * ai * clamp(sp / 8, 0, 1);
  let lx = n.dx * (ech * 0.75 - 0.16 * fr) + ix * 0.55 - hx * 0.9 + 0.1 * (gC - gD),
    lz =
      n.dz * (ech * (atras ? 0.3 : 1) - 0.16 * fr) +
      iz * 0.55 +
      E.encorva +
      0.36 * ag * (c.desl ? -1 : 1) -
      0.2 * gC +
      0.42 * gD +
      0.34 * lA * (lV - 0.4) +
      0.1 * lS -
      0.1 * n.cu +
      0.06 * ap +
      0.03 * on * on * mv;
  n.lx = n.dx * ech * 0.75;
  n.lz = n.dz * ech * (atras ? 0.3 : 1);
  /* más tumbado que esto parece que vuela */
  const ll = Math.hypot(lx, lz),
    lm = 0.56 + 0.08 * gD + 0.2 * ag;
  if (ll > lm) ((lx *= lm / ll), (lz *= lm / ll));
  const re = Math.sin(T * 2.1) * 0.012 * (1 - 0.6 * n.mv), // respira
    lt = (0.49 - 0.03 * ag + re * 0.5) * s,
    ly = Math.sqrt(1 - lx * lx - lz * lz),
    px = hx + lx * lt,
    py = hy + ly * lt,
    pz = hz + lz * lt + F.enc * s;
  Q[1].set(X(px, pz), c.p.y + py, Z(px, pz));
  /* la cabeza se endereza sola: mira al frente aunque el cuerpo vaya tumbado */
  const kx = px + lx * 0.09 * s + 0.01 * pes * s,
    kz = pz + (0.03 + F.enc * 0.6 + lz * 0.11 + 0.03 * gD) * s,
    ky = py + (0.2 - F.enc * 0.35 + re * 0.4 - 0.012 * bo * 20 * r) * s;
  Q[2].set(X(kx, kz), c.p.y + ky, Z(kx, kz));

  /* ── hombros: al revés que las caderas ── */
  const tu =
      n.gp * 0.2 -
      E.giro * on * lerp(0.45, 0.75, r) * mv -
      (ar && !ar.pega ? 0.22 * (1 - ap) : 0) -
      0.5 * ap +
      (lerp(-0.85, 0.62, lV) + 0.24 * lS) * lA -
      0.75 * gC +
      0.62 * gD,
    tc = Math.cos(tu),
    ts = Math.sin(tu),
    hr = (0.03 * on * mv - 0.022 * pes) * s + 0.06 * s * (gC - gD);
  for (const [i, k] of BRA) {
    const w = 0.2 * F.hom * k * s,
      u = -0.055 * s + k * hr + re * s;
    Q[i].set(X(px + tc * w, pz - ts * w), c.p.y + py + u, Z(px + tc * w, pz - ts * w));
  }

  /* ── pies ── */
  const he = 0.35 + 0.65 * clamp(n.dz, 0, 1); // de lado y de espaldas no se dan talonazos
  for (let i = 0; i < 2; i++) {
    const [h, k] = MUS[i],
      o = n.fp[i],
      u = frac(uL + (k > 0 ? 0.5 : 0));
    let { z, y, p } = pisada(u, S, lar, r, he, E.alza);
    /* corriendo, las pisadas van casi en línea */
    const jun = k * (lerp(0.1, 0.075, r) * F.cad + F.pie * 0.35) * E.pies * s,
      ax = jun * cc + n.dx * z,
      az = -jun * cs + n.dz * z;
    /* quieto: clavado en el suelo hasta que queda lejos de su sitio, y entonces da un pasito */
    const ta = k > 0 ? -0.05 * fr : 0.22 * fr, // el talón que frena
      qx = k * (0.112 * F.cad + F.pie + 0.05 * ag) * E.pies * s + n.dx * ta * s,
      qz =
        ((k > 0 ? -0.07 : 0.085) + (k > 0 ? -0.1 * gC - 0.16 * gD : 0.05 * gC + 0.32 * gD) + (k > 0 ? -0.05 : 0.16) * lA + n.dz * ta) * s,
      wx = X(qx, qz),
      wz = Z(qx, qz),
      m = suave(0.2, 0.75, n.mv);
    let fx = X(ax, az),
      fz = Z(ax, az),
      al = 0;
    if (m < 1) {
      const far = Math.hypot(o.x - wx, o.z - wz);
      if (!o.hay || far > 1.3 * s)
        ((o.x = o.x0 = o.hay ? wx : m > 0.01 ? fx : wx), (o.z = o.z0 = o.hay ? wz : m > 0.01 ? fz : wz), (o.t = 1));
      o.hay = true;
      if (o.t >= 1 && far > (gE >= 0 || lE >= 0 ? 0.05 : 0.15) * s && (n.fp[1 - i].t >= 1 || n.fp[1 - i].t > 0.7))
        ((o.x0 = o.x), (o.z0 = o.z), (o.t = 0));
      if (o.t < 1) {
        o.t = Math.min(1, o.t + dt / (gE >= 0 || lE >= 0 ? 0.11 : 0.19));
        const t = o.t * o.t * (3 - 2 * o.t);
        o.x = lerp(o.x0, wx, t);
        o.z = lerp(o.z0, wz, t);
        al = Math.sin(o.t * Math.PI) * 0.085;
      }
      fx = lerp(o.x, fx, m);
      fz = lerp(o.z, fz, m);
      y = lerp(0.09 + al + (k > 0 ? 0.05 * gD : 0), y, m);
      p = lerp(al * 3 + (k > 0 ? 0.5 * gD + 0.35 * lS : -0.5 * fr), p, m);
    } else o.hay = false;
    /* en cuestas y escalones, lo que diga el suelo: entero al pisar y a medias en el aire */
    let fy = c.p.y + y * s;
    const de = c.mu ? c.mu.h(fx, fz) - c.p.y : 0;
    if (de > -0.3 && de < 0.45) fy = Math.max(fy + de * (u < S || m < 0.5 ? 1 : 0.5), c.p.y + de + 0.09 * s);
    if (ai > 0) {
      /* en el aire: una rodilla arriba y la otra pierna detrás, hacia donde se vuela */
      const d = clamp(sp / 7, 0.25, 1),
        zz = (k > 0 ? 0.3 : -0.58) * d,
        ex = k * 0.1 * F.cad * s + n.dx * zz * s,
        ez = (k > 0 ? 0.06 : 0) * s + n.dz * zz * s;
      fx = lerp(fx, X(ex, ez), ai);
      fz = lerp(fz, Z(ex, ez), ai);
      fy = lerp(fy, c.p.y + ((k > 0 ? 0.42 : 0.3) + clamp(-yV * 0.012, -0.12, 0.14)) * s, ai);
      p = lerp(p, k > 0 ? 0.25 : 1, ai);
      o.hay = false;
    }
    Q[h + 2].set(fx, fy, fz);
    /* el empeine: la punta cae hacia donde miran las caderas */
    const g = c.yaw + ca;
    n.pie[i].set(Math.sin(g) * Math.sin(p), Math.cos(p), Math.cos(g) * Math.sin(p));
    _p.set(Math.sin(g) + k * 0.16 * Math.cos(g), 0, Math.cos(g) - k * 0.16 * Math.sin(g));
    ik(Q[h], Q[h + 2], 0.45 * F.alto * s, 0.45 * F.alto * s, _p, Q[h + 1]);
  }

  /* ── brazos ── */
  const a1 = 0.29 * F.bra * s,
    a2 = 0.28 * F.bra * s,
    ix0 = Q[1].x - j[1].x,
    iy0 = Q[1].y - j[1].y,
    iz0 = Q[1].z - j[1].z,
    an = Math.cos(uL * TAU - 0.3);
  n.wk = n.dos = 0;
  for (let i = 0; i < 2; i++) {
    const [h, k] = BRA[i],
      w = 0.5 + 0.5 * an * k,
      /* hombro adelante, codo y brazo hacia fuera, según ande o corra */
      te = lerp(lerp(0.06 + 0.02 * pes * k, lerp(-0.42, 0.4, w), n.mv), lerp(-1.02, 0.52, w), r) * (n.mv > 0.1 ? E.braz : 1),
      /* al lanzar, el otro brazo apunta y luego se recoge atrás: es el que tira del giro */
      ho = lerp(lerp(te, -0.75 - 0.2 * k, ai * 0.9), lerp(0.85, -0.7, lV), k < 0 ? lA * 0.85 : 0),
      co = lerp(lerp(lerp(0.42, lerp(0.2, 0.55, w), n.mv), E.codo + 0.45 * w, r), 0.7, ai),
      ab = E.abre + 0.13 * (F.hom - 1) + 0.1 * ag + 0.45 * ai + 0.05 * Math.abs(pes),
      den = lerp(0.1, 0.42, w) * r, // la mano que va delante cruza hacia el medio
      sb = Math.sin(ab) * k,
      cb = Math.cos(ab),
      t2 = ho + co;
    let x1 = sb,
      y1 = -cb * Math.cos(ho),
      z1 = cb * Math.sin(ho),
      x2 = sb * 0.45 - den * k,
      y2 = -Math.cos(t2),
      z2 = Math.sin(t2);
    const l2 = 1 / Math.hypot(x2, y2, z2);
    /* giran con los hombros */
    const gi = (x, zz) => x * tc + zz * ts,
      gz = (x, zz) => -x * ts + zz * tc,
      cX = gi(x1, z1) * a1,
      cZ = gz(x1, z1) * a1,
      mX = cX + gi(x2, z2) * a2 * l2,
      mZ = cZ + gz(x2, z2) * a2 * l2,
      H = Q[h],
      M = _h[i].set(H.x + mX * cy + mZ * sy, H.y + (y1 * a1 + y2 * a2 * l2), H.z - mX * sy + mZ * cy);
    Q[h + 1].set(H.x + cX * cy + cZ * sy, H.y + y1 * a1, H.z - cX * sy + cZ * cy);
    /* la mano que lanza o apunta la ponen las reglas: de ahí sale lo que vuela */
    const man = Math.max(ap, k > 0 ? lA : 0, k > 0 && gE >= 0 && !ar?.pega ? 1 : 0);
    if (man > 0.001) {
      const J = j[h + 2],
        su = ap > 0.5 || lA > 0 ? 0.35 : 1;
      M.lerp(_a.set(J.x + ix0 * su, J.y + iy0 * su, J.z + iz0 * su), man);
      if (lS > 0) ((M.x -= cy * 0.2 * lS * s), (M.z += sy * 0.2 * lS * s), (M.y -= 0.2 * lS * s));
      /* el culatazo */
      M.x -= sy * 0.1 * n.cu * s;
      M.y += 0.035 * n.cu * s;
      M.z -= cy * 0.1 * n.cu * s;
    }
    n['m' + i] = man;
  }
  /* ── el arma, con las dos manos ── */
  if (ar) {
    const o = ar.c || ar,
      kc = n.caza,
      bob = bo * 0.7,
      li = 1 - ap,
      W = n.wd,
      mezcla = (i) => lerp(ar.d[i], o.d[i], kc);
    let dx = mezcla(0),
      dy = mezcla(1) + 0.93 * (F.alto - 1),
      dz = mezcla(2),
      ag2 = lerp(ar.a, o.a, kc);
    W.copy(ar.v).lerp(o.v, kc);
    if (ar.pega && gE >= 0) {
      /* arriba y atrás, y de golpe al suelo */
      const v = suave(0.46, 0.63, gE),
        su = suave(0, 0.32, gE) * (1 - suave(0.82, 1, gE)),
        pi = lerp(2.25, -0.42 - 0.2 * Math.exp(-(((gE - 0.66) / 0.05) ** 2)), v),
        gx = lerp(0.34, -0.02, v),
        gy = lerp(1.6, 0.86, v) + 0.93 * (F.alto - 1),
        gz = lerp(-0.1, 0.56, v);
      dx = lerp(dx, gx, su);
      dy = lerp(dy, gy, su);
      dz = lerp(dz, gz, su);
      ag2 = lerp(ag2, -0.26, su);
      _a.set(lerp(0.4, -0.1, v), Math.sin(pi), Math.cos(pi)).normalize();
      W.lerp(_a, su);
    }
    W.normalize();
    n.wk = ar.pega ? 1 : li;
    const su = ar.pega ? 1 : li,
      /* va con los hombros: si giran, gira */
      gt = tu * 0.6 + (ar.pega ? 0 : 0.12),
      ct = Math.cos(gt),
      st = Math.sin(gt),
      ox = px + (dx * ct + dz * st) * s,
      oy = py + (dy - 1.42 + bob) * s,
      oz = pz + (dz * ct - dx * st) * s,
      Wx = W.x * ct + W.z * st,
      Wz = W.z * ct - W.x * st;
    _a.set(X(ox, oz), c.p.y + oy, Z(ox, oz));
    _h[1].lerp(_a, su);
    /* de la vista de él a la del mundo */
    W.set(Wx * cy + Wz * sy, W.y, Wz * cy - Wx * sy);
    if (ag2) {
      _a.copy(_h[1]).addScaledVector(W, ag2 * s);
      _h[0].lerp(_a, su * Math.min(1, Math.abs(ag2) * 5));
      n.m0 = n.dos = 1;
    }
    n.m1 = 1;
  }
  for (let i = 0; i < 2; i++) {
    const [h, k] = BRA[i];
    Q[h + 2].copy(_h[i]);
    if (c.kM > 0.01) (Q[h + 2].lerp(j[h + 2], c.kM), (n['m' + i] = 1));
    if (n['m' + i] < 0.001) continue;
    _p.set(-sy, -0.75, -cy);
    _p.x += cy * k * 0.7;
    _p.z -= sy * k * 0.7;
    ik(Q[h], Q[h + 2], a1, a2, _p, Q[h + 1]);
  }
  /* sentado o deslizándose mandan las reglas */
  const ma = Math.max(c.kS, c.desl ? 1 : 0);
  if (ma > 0.001) for (let i = 0; i < 15; i++) Q[i].lerp(j[i], ma);
  n.pies = ma < 0.5;
  ((n.uL = uL), (n.S = S), (n.lar = lar), (n.tu = -E.giro * on * lerp(0.45, 0.75, r) * mv));
  return n;
}

/** Las cuatro patas: articulaciones, lado, de dónde salen y en qué momento pisa cada una al trote y al galope. */
const PATAS = [
  [3, 4, 5, -1, 0.2, 0.5, 0.44],
  [6, 7, 8, 1, 0.2, 0, 0.57],
  [9, 10, 11, -1, -0.36, 0, 0],
  [12, 13, 14, 1, -0.36, 0.5, 0.11],
];
/**
 * Cuatro patas con las mismas 15 articulaciones: los brazos son las de delante. Al trote van en cruz; al galope, primero las de atrás y luego
 * las de delante, y el lomo se recoge y se estira.
 */
function posaPerro(c, dt) {
  const s = c.esc,
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    j = c.j,
    sp = Math.hypot(c.vel.x, c.vel.z),
    mv = Math.min(1, sp / 2.2),
    g = (c.galope = amor(c.galope || 0, suave(3, 5.5, sp), 9, dt)),
    D = lerp(1.35, 2.9, g) * s; // metros por ciclo
  c.fase += ((sp * dt) / D) * TAU;
  const u = frac(c.fase / TAU),
    S = lerp(0.56, 0.3, g),
    lar = (S * D) / s,
    re = Math.cos((u - 0.9) * TAU) * g * mv, // 1, recogido; −1, estirado
    bo = (lerp(0.02 * Math.cos(u * 2 * TAU), 0.085 * Math.sin((u - 0.02) * TAU), g) + 0.02 * g) * mv,
    ca = 0.07 * Math.sin((u - 0.3) * TAU) * g * mv,
    T = TI.value * 2.6 + c.p.x,
    ja = (1 - mv) * Math.sin(T) * 0.008,
    e = c.golpeA > 0 ? 1 - c.golpeA : 0,
    /* agazaparse, saltar con las zarpas por delante y volver */
    aga = suave(0, 0.35, e) * (1 - suave(0.42, 0.6, e)),
    mu = suave(0.42, 0.62, e) * (1 - suave(0.78, 1, e)),
    L = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (-x * sy + z * cy) * s),
    cad = [0, 0.6 + bo + ca - 0.05 * aga - 0.04 * mu, -0.36 + 0.09 * re - 0.1 * aga + 0.1 * mu],
    pec = [0, 0.64 + bo - ca + 0.03 * re - 0.16 * aga + 0.26 * mu + ja, 0.2 - 0.05 * re - 0.12 * aga + 0.24 * mu];
  L(...cad, j[0]);
  L(...pec, j[1]);
  L(0, pec[1] + 0.22 - 0.05 * g * mv - 0.06 * aga - ca * 0.5, pec[2] + 0.3 + 0.05 * g * mv + 0.18 * mu, j[2]);
  for (const [h, r, t, k, z0, tr, ga] of PATAS) {
    const del = z0 > 0,
      b = del ? pec : cad,
      v = frac(u - lerp(tr, ga, g)),
      z1 = b[2] + (del ? 0.02 : 0.02);
    let z, y;
    if (v < S) ((z = lar * (0.46 - v / S)), (y = 0.07));
    else {
      const q = (v - S) / (1 - S);
      z = lar * lerp(-0.54, 0.46, suave(0.05, 0.95, q));
      y = 0.07 + Math.sin(q * Math.PI) ** 1.3 * lerp(0.1, 0.24, g);
    }
    z = z0 + z * mv + (del ? 0.04 : -0.02) * (1 - mv);
    y = lerp(0.07, y, mv);
    if (del) ((y = lerp(y, 0.5, mu)), (z = lerp(z, pec[2] + 0.42, mu)));
    L(k * 0.13, b[1] - 0.09, z1, j[h]);
    L(k * lerp(0.14, 0.1, g * mv), y, z, j[t]);
    /* las de delante doblan hacia atrás y las de atrás, hacia delante */
    _p.set((del ? -1 : 1) * sy, 0.1, (del ? -1 : 1) * cy);
    ik(j[h], j[t], 0.31 * s, 0.31 * s, _p, j[r]);
  }
}

export { ANDAR, PORTE, coloca, frac, pasa, pisada, posaPerro };
