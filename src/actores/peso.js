/**
 * El cuerpo tal como se dibuja: la postura (`poses.js`) y, encima, la patada y los golpes que encaja. Las articulaciones de verdad (`c.j`) no se
 * tocan, que las reglas las leen: esto es solo dibujo.
 */
import { OP, TI, clamp, ik, lerp, rnd, suave, v3 } from '../nucleo/util.js';
import { coloca } from './poses.js';
import { roza } from './roce.js';

const Q = Array.from({ length: 15 }, () => v3()),
  /** Cuánto acompaña cada articulación al tronco: los pies, nada; la cabeza, más que nadie. */
  VA = [0.3, 0.92, 1.25, 0.95, 0.85, 0.8, 0.95, 0.85, 0.8, 0.3, 0.12, 0, 0.3, 0.12, 0],
  /** Encajar un golpe: muelle rápido que se pasa de largo una vez. `tope`, en metros; `blanco`, lo que dura el fogonazo, y `cada`, lo que tarda en poder repetirse. */
  GOLPE = { w: 14, z: 0.34, k: 9, tope: 0.42, blanco: 0.055, cada: 0.16 };

/**
 * La patada, en partes de lo que dura: encoge, suelta, aguanta y recoge. El golpe de las reglas entra en el primer paso, así que la bota sale
 * ya: con anticipación, el fogonazo llegaba antes que el pie. Lo que se ve es el latigazo de después.
 */
const PATADA = { carga: 0.001, suelta: 0.045, aguanta: 0.24, recoge: 0.78 };
const _p = v3(),
  _t = v3();

/** Los dos huesos de una pierna hasta su pie, con la rodilla hacia delante. */
const pierna = (c, h, sy, cy, k, l = 0.45) =>
  ik(Q[h], Q[h + 2], l * c.f.alto * c.esc, l * c.f.alto * c.esc, _p.set(sy + cy * k * 0.14, 0, cy - sy * k * 0.14), Q[h + 1]);
/**
 * La patada de verdad: la cadera va detrás de la bota, el tronco se echa atrás, los hombros giran al revés y los brazos hacen de contrapeso.
 * Deja en `c.bota` cuánto está fuera, que al dibujarla la agranda.
 */
function patea(c, sy, cy) {
  const s = c.esc,
    t = 1 - clamp(c.pata, 0, 1),
    P = PATADA,
    ca = suave(0, P.carga, t) * (1 - suave(P.carga, P.suelta, t)),
    ex = suave(P.carga, P.suelta, t) * (1 - suave(P.aguanta, P.recoge, t)),
    W = Math.min(1, t * 24, (1 - t) * 5),
    /* da un poco de más y vuelve: es lo que hace que pegue */
    de = 1 + 0.18 * Math.exp(-(((t - 0.08) * 9) ** 2)) - 0.1 * suave(0.16, 0.45, t),
    en = (x, y, z, o) => o.set(c.p.x + (x * cy + z * sy) * s, c.p.y + y * s, c.p.z + (z * cy - x * sy) * s),
    /* mueve a un lado, arriba y adelante */
    va = (i, x, y, z) => ((Q[i].x += (x * cy + z * sy) * s), (Q[i].y += y * s), (Q[i].z += (z * cy - x * sy) * s));
  c.bota = ex;
  /* cadera y hombros giran en contra */
  const g = (0.1 * ex - 0.05 * ca) * 1.5,
    h = 0.17 * ex - 0.12 * ca;
  va(0, -0.03 * ex, 0.02 * ex - 0.07 * ca, 0.1 * ex - 0.06 * ca);
  va(9, 0, 0.02 * ex - 0.07 * ca, 0.1 * ex - 0.06 * ca - g);
  va(12, 0, 0.07 * ex - 0.03 * ca, 0.1 * ex - 0.06 * ca + g);
  va(1, -0.05 * ex, -0.05 * ex - 0.1 * ca, -0.24 * ex + 0.1 * ca);
  va(2, -0.05 * ex, -0.05 * ex - 0.12 * ca, -0.2 * ex + 0.14 * ca);
  va(3, -0.04 * ex, -0.08 * ex - 0.1 * ca, -0.24 * ex + 0.1 * ca + h);
  va(6, -0.02 * ex, 0.03 * ex - 0.1 * ca, -0.24 * ex + 0.1 * ca - h);
  /* la bota: recogida contra el pecho y luego a fondo */
  const r = Math.max(ca, ex) < 1e-3 ? 0 : ex / (ca + ex);
  Q[14].lerp(en(lerp(0.13, 0.03, r), lerp(0.5, 1.04, r), lerp(0.1, 1.08 * de, r), _t), W * Math.min(1, ca + ex));
  pierna(c, 12, sy, cy, 1, 0.45 * (1 + 0.14 * ex));
  pierna(c, 9, sy, cy, -1);
  /* los brazos abren: uno guarda delante y el otro sale despedido atrás */
  const b = W * Math.max(ex, ca * 0.8);
  Q[5].lerp(en(-0.4, lerp(0.95, 1.12, r), lerp(-0.05, 0.42, r), _t), b);
  Q[8].lerp(en(lerp(0.34, 0.6, r), lerp(1, 1.16, r), lerp(0.3, -0.42, r), _t), b);
  for (const [i, k] of BRA)
    ik(Q[i], Q[i + 2], 0.29 * c.f.bra * s, 0.28 * c.f.bra * s, _p.set(cy * k * 0.9 - sy * 0.6, -0.55, -sy * k * 0.9 - cy * 0.6), Q[i + 1]);
}
/**
 * Las piernas de todos, y encima el tronco que trae él: sube y baja con la cadera, se echa adelante y gira los hombros al andar. `k`: cuánto.
 */
function monta(c, an, sy, cy, k) {
  const { j, f } = c,
    s = c.esc,
    mv = clamp(Math.hypot(c.vel.x, c.vel.z) / 2.5, 0, 1) * (1 - c.aire),
    /* la cadera de las reglas, sin lo que él le añada al atacar */
    al = (0.915 * f.alto - 0.42 * c.agacha) * s + Math.abs(Math.sin(c.fase)) * 0.05 * mv * s,
    ex = j[0].x - c.p.x,
    ey = j[0].y - c.p.y - al,
    ez = j[0].z - c.p.z,
    dx = Q[0].x - c.p.x,
    dy = Q[0].y - c.p.y - al,
    dz = Q[0].z - c.p.z,
    li = 1 - Math.max(c.kS, c.desl ? 1 : 0),
    lx = (an.lx * cy + an.lz * sy) * 0.49 * s * k * li,
    lz = (an.lz * cy - an.lx * sy) * 0.49 * s * k * li,
    w = an.tu * k * li,
    ct = Math.cos(w),
    st = Math.sin(w);
  for (const i of [0, 9, 12]) {
    Q[i].x += ex;
    Q[i].y += ey;
    Q[i].z += ez;
  }
  for (let i = 1; i < 9; i++) {
    let x = j[i].x,
      z = j[i].z;
    if (i > 2) {
      const a = x - j[1].x,
        b = z - j[1].z;
      x = j[1].x + a * ct + b * st;
      z = j[1].z - a * st + b * ct;
    }
    const e = i === 2 ? 1.12 : 1;
    Q[i].set(x + dx + lx * e, j[i].y + dy, z + dz + lz * e);
  }
  if (f.patas) f.patas(c, Q, an);
  else if (ex * ex + ey * ey + ez * ez > 1e-5)
    for (const [i, l] of [
      [9, -1],
      [12, 1],
    ])
      pierna(c, i, sy, cy, l);
}
/** Hombro de cada brazo y a qué lado cae. */
const BRA = [
  [3, -1],
  [6, 1],
];

/** Las 15 articulaciones tal como se dibujan. La lista se reutiliza: vale hasta la siguiente llamada. */
function pesa(c) {
  const j = c.j,
    s = c.esc,
    q = (c.peso ??= { x: 0, z: 0, vx: 0, vz: 0, t: TI.value, f: rnd(6.28), b: -1, n: 0, an: null }),
    dt = Math.min(0.033, TI.value - q.t),
    e = c.enca;
  q.t = TI.value;
  if (e && e.k) {
    q.vx += e.x * GOLPE.k;
    q.vz += e.z * GOLPE.k;
    if (e.luz && OP.tiembla && TI.value > q.n) ((q.b = TI.value + GOLPE.blanco), (q.n = TI.value + GOLPE.cada));
    e.x = e.z = e.k = 0;
    e.luz = false;
  }
  if (dt > 0) {
    const a = GOLPE.w * GOLPE.w,
      r = Math.exp(-2 * GOLPE.z * GOLPE.w * dt);
    q.vx = (q.vx - q.x * a * dt) * r;
    q.vz = (q.vz - q.z * a * dt) * r;
    const l = Math.hypot((q.x += q.vx * dt), (q.z += q.vz * dt));
    if (l > GOLPE.tope) ((q.x *= GOLPE.tope / l), (q.z *= GOLPE.tope / l));
  }
  c.blanco = TI.value < q.b;
  const sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    /* los que no andan como una persona traen su postura y solo encajan; los de `medio`, solo de cintura para arriba */
    suyo = c.gente || !Object.hasOwn(c, 'posa'),
    medio = !suyo && c.f.medio;
  /* va con el reloj del cuerpo: con el tiempo lento, también se posa despacio */
  if (suyo || medio) coloca(c, Q, q, Math.min(0.05, c.pasa));
  if (medio) monta(c, q.an, sy, cy, medio);
  c.pasa = 0;
  for (let i = 0; i < 15; i++) {
    const p = suyo || medio ? Q[i] : Q[i].copy(j[i]),
      /* a cuatro patas, las manos también pisan */
      k = !suyo && (i === 5 || i === 8) && p.y - c.p.y < 0.3 * s ? 0 : VA[i];
    p.x += q.x * s * k;
    p.z += q.z * s * k;
  }
  if (suyo) {
    c.bota = 0;
    if (c.pata > 0 && !c.kS) patea(c, sy, cy);
    /* al encajar, la cabeza da el latigazo, las rodillas ceden y los brazos se quedan atrás */
    const h = Math.min(1, Math.hypot(q.x, q.z) / GOLPE.tope);
    if (h > 0.04 && !c.aire && !c.pata) {
      Q[2].x += q.vx * 0.014 * s;
      Q[2].z += q.vz * 0.014 * s;
      for (const i of TRONCO) Q[i].y -= 0.11 * h * s;
      Q[2].y -= 0.05 * h * s;
      for (const [i, k] of BRA) {
        Q[i + 2].x += (cy * k * 0.16 * h - q.x * 0.9) * s;
        Q[i + 2].y += 0.2 * h * s;
        Q[i + 2].z += (-sy * k * 0.16 * h - q.z * 0.9) * s;
      }
      if (c.kS < 0.01)
        for (const [i, k] of [
          [9, -1],
          [12, 1],
        ])
          pierna(c, i, sy, cy, k);
    }
    /* lo que llevan en las manos no se mueve de sitio */
    if (c.kM > 0.5) for (const i of [5, 8]) Q[i].copy(j[i]);
    roza(c, Q, q.an);
  }
  /* el rastro de la finta repite lo que se ha visto */
  if (c.jug) (c.visto ??= Q.map(() => v3())).forEach((p, i) => p.copy(Q[i]));
  return Q;
}
/** Lo que baja al ceder las rodillas: todo menos piernas y manos. */
const TRONCO = [0, 1, 2, 3, 6, 9, 12];
export { GOLPE, PATADA, pesa };
