import assert from 'node:assert/strict';
import { Partida } from '../src/juego/partida.js';
import { nivel } from '../src/juego/niveles.js';
import { defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { NEVADOS } from '../src/mundo/mapaRiesgo.js';
import { E, olvida } from '../src/nucleo/entrada.js';
import { rng, v3 } from '../src/nucleo/util.js';

/** Monta una partida real sin navegador: mismo generador, mismas colisiones, sin dibujar. */
export function monta(n, sem) {
  const j = new Partida(nivel(n, sem), { niv: n, mej: {}, sem });
  j.monta();
  return j;
}

/** Celdas de 1 m alcanzables andando desde (x, z). Usa la misma rejilla que la IA. */
export function alcanza(w, x, z) {
  w.cg = null;
  w.campo(x, z);
  return (a, b) => w.dist(a, b) < 65535;
}

/** Una etapa de Riesgo de Nieve, lista para jugar. Si no se dice en qué mapa, uno de nieve: siempre el mismo para la misma semilla. */
export function montaRiesgo(etapa, sem, dif = 'media', mas) {
  const mapa = NEVADOS[(etapa - 1 + sem) % NEVADOS.length].n,
    run = { ...nuevaRiesgo(dif, sem, null, { mapa, ...mas }), etapa },
    j = new Partida(defRiesgo(run), run);
  j.monta();
  olvida();
  j.vivo = true;
  return j;
}

/** Etapa tranquila: nadie llega, nadie piensa y Cardo no recibe si no se pide. */
export function calma(etapa = 1, sem = 5, dif, mas) {
  const j = montaRiesgo(etapa, sem, dif, mas);
  j.rie.director = () => {};
  for (const m of j.malos) m.piensa = () => {};
  return j;
}
/** Deja pasar `s` segundos. `f` se llama en cada paso. */
export function anda(j, s, f) {
  for (let i = 0; i < s * 120; i++) {
    f?.(i);
    j.paso(1 / 120, 1 / 120);
  }
}
/** Empuja la palanca hacia (x, z) del mundo, como lo haría quien juega: pasa por el giro de la cámara. Sin nada, la suelta. */
export function palanca(j, x, z) {
  if (x === undefined) return void (E.jx = E.jy = 0);
  const a = x - j.jug.b.p.x,
    b = z - j.jug.b.p.z,
    l = Math.hypot(a, b) || 1,
    s = Math.sin(Math.PI * 1.25),
    c = Math.cos(Math.PI * 1.25);
  E.jx = (-c * a + s * b) / l;
  E.jy = (-s * a - c * b) / l;
}
export function da(j, k, n = 1) {
  for (let i = 0; i < n; i++) j.rie.coge(k);
}
/** Un enemigo quieto, con vida de sobra, a `x`, `z` metros de Cardo. */
export function saco(j, x, z, tipo = 'bruto', vida = 5000) {
  const p = j.jug.b.p,
    m = j.rie.nace(tipo, p.x + x, p.z + z);
  m.piensa = () => {};
  m.vida = m.vidaM = vida;
  return m;
}
/** Con el azar de siempre pero repetible: la misma semilla da la misma partida. */
export function conSemilla(sem, f) {
  const a = Math.random;
  Math.random = rng(sem);
  try {
    return f();
  } finally {
    Math.random = a;
  }
}
/** Con el azar fijo: `v` es lo que devuelve siempre. */
export function conAzar(v, f) {
  const a = Math.random;
  Math.random = () => v;
  try {
    return f();
  } finally {
    Math.random = a;
  }
}
/** Pone a Cardo a `d` metros de algo, sin meterlo dentro de nada, y dice hacia dónde queda. */
export function junto(j, q, d) {
  const p = j.jug.b.p;
  for (let a = 0; a < 24; a++) {
    const x = q.x + Math.cos(a / 3.8) * d,
      z = q.z + Math.sin(a / 3.8) * d;
    if (!j.w.libre(x, z, 0.4)) continue;
    p.set(x, j.w.h(x, z), z);
    j.jug.b.v.set(0, 0, 0);
    return v3(q.x - x, 0, q.z - z).normalize();
  }
  assert.fail('no hay sitio al lado');
}
/** Patada de verdad: por la partida, no por dentro. */
export function patea(j, q, d = 1.6) {
  const f = junto(j, q, d);
  j.pataH = new Set();
  return j.pataHaz(f);
}
/** Remata a un jefe aunque ahora mismo no le duela nada. */
export function acaba(m) {
  m.cubre = () => false;
  m.vida = 1;
  m.cae(v3(1, 0, 0), 9, 3, 'patada', 0);
  assert.ok(m.ko);
}
/** Los jefes que se pidan, ya dentro y solos con Cardo en un sitio despejado. */
export function conJefe(k, etapa = 1, sem = 5) {
  const j = montaRiesgo(etapa, sem),
    r = j.rie,
    [b] = r.cosas.de('baliza');
  j.def.jefe = k;
  r.director = () => {};
  junto(j, b.p, 6);
  j.malos.length = 0;
  r.jefe(b.p.x, b.p.z);
  return { j, r, m: r.jefes[0], b };
}
export const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} no es ${b}`);
