/**
 * Lo que un cuerpo hace de más al dibujarse: respira, carga el peso, encaja los golpes y se echa hacia donde pega. Las articulaciones de verdad
 * (`c.j`) no se tocan, que las reglas las leen: esto es solo dibujo.
 */
import { OP, TI, clamp, ik, lerp, rnd, suave, v3 } from '../nucleo/util.js';

const Q = Array.from({ length: 15 }, () => v3()),
  /** Cuánto acompaña cada articulación al tronco: los pies, nada; la cabeza, más que nadie. */
  VA = [0.3, 0.92, 1.25, 0.95, 0.85, 0.8, 0.95, 0.85, 0.8, 0.3, 0.12, 0, 0.3, 0.12, 0],
  /** Encajar un golpe: muelle rápido que se pasa de largo una vez. `tope`, en metros; `blanco`, lo que dura el fogonazo, y `cada`, lo que tarda en poder repetirse. */
  GOLPE = { w: 14, z: 0.34, k: 9, tope: 0.42, blanco: 0.055, cada: 0.16 };

/**
 * La patada, en partes de lo que dura: encoge, suelta, aguanta y recoge. El golpe de las reglas entra en el primer paso, así que la bota sale
 * ya: con anticipación, el fogonazo llegaba antes que el pie. Lo que se ve es el latigazo de después.
 */
const PATADA = { carga: 0.001, suelta: 0.045, aguanta: 0.5, recoge: 0.8 };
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
    de = 1 + 0.16 * Math.exp(-(((t - 0.1) * 10) ** 2)),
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
/** Hombro de cada brazo y a qué lado cae. */
const BRA = [
  [3, -1],
  [6, 1],
];

/** Las 15 articulaciones tal como se dibujan. La lista se reutiliza: vale hasta la siguiente llamada. */
function pesa(c) {
  const j = c.j,
    s = c.esc,
    q = (c.peso ??= { x: 0, z: 0, vx: 0, vz: 0, t: TI.value, f: rnd(6.28), b: -1, n: 0 }),
    dt = Math.min(0.033, TI.value - q.t),
    T = TI.value + q.f,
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
    suyo = !c.f.posa; // los que no andan como una persona solo encajan
  let lado = 0,
    eco = 0, // hacia delante
    baja = 0;
  if (suyo) {
    const sp = Math.hypot(c.vel.x, c.vel.z),
      mv = clamp(sp / 2.5, 0, 1) * (1 - c.aire),
      qui = (1 - mv) * (1 - c.aire) * (1 - c.kS);
    lado = Math.sin(c.fase) * 0.035 * mv + Math.sin(T * 0.62) * 0.032 * qui;
    if (c.at > 0) eco += 0.13 * Math.sin(clamp((1 - c.at) * 1.5, 0, 1) * Math.PI);
    if (c.golpeA > 0) {
      const k = 1 - c.golpeA;
      eco += (suave(0.45, 0.72, k) * 0.38 - 0.15) * Math.min(1, k * 6, (1 - k) * 5);
    }
    q.al = Math.sin(c.fase) * 0.034 * mv; // hombros y cadera, al contrario
    q.re = Math.sin(T * 2.1) * 0.012 * qui;
  } else q.al = q.re = 0;
  const X = q.x + (sy * eco + cy * lado) * s,
    Z = q.z + (cy * eco - sy * lado) * s;
  for (let i = 0; i < 15; i++) {
    const k = VA[i],
      p = Q[i].copy(j[i]);
    p.x += X * k;
    p.z += Z * k;
    p.y -= baja * k * s;
  }
  if (suyo) {
    for (const [i, k] of HOM) Q[i].y += (q.al * k + q.re * Math.abs(k)) * s;
    Q[1].y += q.re * 0.7 * s;
    Q[2].y += q.re * 0.9 * s;
    Q[9].y -= q.al * 0.8 * s;
    Q[12].y += q.al * 0.8 * s;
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
    if (c.kM > 0.01) for (const i of [5, 8]) Q[i].copy(j[i]);
  }
  return Q;
}
/** Lo que baja al ceder las rodillas: todo menos piernas y manos. */
const TRONCO = [0, 1, 2, 3, 6, 9, 12];
/** Hombro, codo y mano de cada lado, y cuánto suben al respirar o al correr. */
const HOM = [
  [3, 1],
  [4, 0.7],
  [5, 0.4],
  [6, -1],
  [7, -0.7],
  [8, -0.4],
];

export { GOLPE, PATADA, pesa };
