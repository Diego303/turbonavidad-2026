/**
 * Lo que un cuerpo hace de más al dibujarse: respira, carga el peso, encaja los golpes y se echa hacia donde pega. Las articulaciones de verdad
 * (`c.j`) no se tocan, que las reglas las leen: esto es solo dibujo.
 */
import { OP, TI, clamp, rnd, suave, v3 } from '../nucleo/util.js';

const Q = Array.from({ length: 15 }, () => v3()),
  /** Cuánto acompaña cada articulación al tronco: los pies, nada; la cabeza, más que nadie. */
  VA = [0.3, 0.92, 1.25, 0.95, 0.85, 0.8, 0.95, 0.85, 0.8, 0.3, 0.12, 0, 0.3, 0.12, 0],
  /** Encajar un golpe: muelle rápido que se pasa de largo una vez. `tope`, en metros; `blanco`, lo que dura el fogonazo, y `cada`, lo que tarda en poder repetirse. */
  GOLPE = { w: 17, z: 0.42, k: 4.6, tope: 0.3, blanco: 0.055, cada: 0.16 };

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
    if (c.pata > 0) {
      const k = Math.sin(clamp(c.pata, 0, 1) * Math.PI);
      eco -= 0.17 * k;
      baja += 0.03 * k;
    }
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
    /* lo que llevan en las manos no se mueve de sitio */
    if (c.kM > 0.01) for (const i of [5, 8]) Q[i].copy(j[i]);
  }
  return Q;
}
/** Hombro, codo y mano de cada lado, y cuánto suben al respirar o al correr. */
const HOM = [
  [3, 1],
  [4, 0.7],
  [5, 0.4],
  [6, -1],
  [7, -0.7],
  [8, -0.4],
];

export { GOLPE, pesa };
