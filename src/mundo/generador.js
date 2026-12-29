/** Monta un pueblo jugable a partir de una semilla. Funciona también en Node (lo usan las pruebas). */
import { TAU, hyp, pick2, rng, ruido, suave, v3 } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import {
  L2,
  arbolon,
  bidon,
  cajones,
  carta,
  casa,
  conte,
  farola,
  fuente,
  luces,
  muneco,
  petardos,
  pieza,
  pisadas,
  puesto,
  reloje,
  rodadas,
  salida,
  tienda,
  torre,
  valla,
} from './piezas.js';
import { CIL } from './geo.js';
import { MISION } from '../juego/misiones.js';
import { PLANOS } from './planos.js';
import { Jugador } from '../actores/jugador.js';
import { crea } from '../actores/especiales.js';
import { regalo } from '../juego/objetos.js';

const CELDA = 14.5,
  MURO = 38.5,
  ENTRADA = 34;
const patrulla = (r, x, z, a) => {
  const k = r() * TAU,
    n = 3 + ((r() * 2) | 0);
  return Array.from({ length: n }, (_, i) => [
    x + Math.cos(k + (i / n) * TAU) * a * (0.6 + r() * 0.5),
    z + Math.sin(k + (i / n) * TAU) * a * (0.6 + r() * 0.5),
  ]);
};
/** Qué guardia toca en el puesto `i`. */
const quien = (i, niv) =>
  niv >= 13 && i % 7 === 3
    ? 'perro'
    : niv >= 9 && i % 12 === 8
      ? 'cencerro'
      : niv >= 5 && i % 9 === 7
        ? 'escudo'
        : niv > 1 && i % (niv > 5 ? 6 : 7) === 5
          ? 'bruto'
          : niv > 1 && i % 6 === 4
            ? 'mortero'
            : i % 4 === 2
              ? 'pala'
              : 'tira';
/** Reparte guardias: los vigías a sus torres, dos por zona importante y el resto por `cel`. Nunca pegados a la entrada. */
function puebla(J, d, n, zona, cel, a = 5.5) {
  const r = J.r,
    w = J.w,
    j = J.jug.b.p;
  for (const t of J.torres) {
    const m = crea(J, t[0], t[1], 'vigia');
    m.b.p.y = t[2];
    m.base = [t[0], t[1], t[2]];
    m.c.p.copy(m.b.p);
    m.foco = v3(t[0], 0, t[1] + 9);
    m.fv3 = m.foco.clone();
    m.fa = r() * TAU;
    m.fv = r() < 0.5 ? 0.45 : -0.45;
  }
  let k = 0;
  while (J.malos.length < n && k++ < 400) {
    const i = J.malos.length,
      c = i < zona.length * 2 ? zona[i % zona.length] : cel[(r() * cel.length) | 0],
      [x, z] = w.hueco(r, c.x, c.z + (i % 2 ? 4 : -4), a, 0.9);
    if (hyp(x - j.x, z - j.z) <= 15 || J.malos.some((m) => hyp(m.b.p.x - x, m.b.p.z - z) < 3)) continue;
    const t = quien(i, d.niv);
    crea(
      J,
      x,
      z,
      t,
      patrulla(r, x, z, 5.5).map((q) => w.hueco(r, q[0], q[1], 1.5, 0.7)),
    );
  }
}
/**
 * Llena J.w, J.jug, J.malos, J.vivos y J.sueltos.
 * @param J partida
 * @param {{sem:number, mision:string, enemigos:number, niv:number}} d
 */
function genera(J, d) {
  const M = MISION[d.mision];
  J.lumbres = [];
  const o = M.plano ? PLANOS[M.plano](J, d, M) : pueblo(J, d, M);
  J.w.cierra();
  return o;
}
/** El pueblo de siempre: cuadrícula de 5×5 alrededor de la plaza. */
function pueblo(J, d, M) {
  const r = rng(d.sem),
    n = ruido(d.sem),
    h = (x, z) => {
      const k = suave(8, 22, hyp(x, z));
      return (
        (n.fbm(x * 0.03, z * 0.03, 3) * 1.5 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 1.2) * k +
        suave(MURO + 1, MURO + 26, Math.max(Math.abs(x), Math.abs(z))) *
          (4 + n.fbm(x * 0.05, z * 0.05, 3) * 9) *
          (Math.abs(x) < 6 && z > 0 ? 0.15 : 1)
      );
    };
  const w = (J.w = new Mundo({ tam: 98, sem: d.sem, alto: h, rs: 27 }));
  w.margen = 4;
  w.humos = [];
  w.apagado = !!M.apagado;
  J.r = r;
  w.suelo(170);
  const cel = [];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) cel.push({ x: (i - 2) * CELDA, z: (k - 2) * CELDA, i, k });
  const en = (i, k) => cel[i * 5 + k];
  /* plaza en el centro: árbol, reloj y fuente en celdas fijas; el resto, al azar */
  M.centro ? M.centro(J) : arbolon(w, 0, 0);
  J.ag = reloje(w, en(2, 1).x, en(2, 1).z - 2);
  fuente(w, ...(r() < 0.5 ? [en(1, 2).x + 1, en(1, 2).z] : [en(3, 2).x - 1, en(3, 2).z]));
  en(2, 2).u = en(2, 1).u = 1;
  (w.cols.find((c) => c.r === 2.45).x < 0 ? en(1, 2) : en(3, 2)).u = 1;
  en(2, 4).u = 1;
  const libres = cel.filter((c) => !c.u && c.k < 4).sort(() => r() - 0.5),
    obj = [],
    nc = M.celdas ?? 3;
  if (nc) {
    const lej = libres.filter((c) => c.k <= 3 && (c.k <= 1 || c.i === 0 || c.i === 4));
    for (const c of lej) if (obj.length < nc && obj.every((q) => Math.abs(q.i - c.i) + Math.abs(q.k - c.k) > 2)) obj.push(c);
    for (const c of lej) if (obj.length < nc && !obj.includes(c)) obj.push(c);
    obj.forEach((c) => (c.u = 1));
  }
  const J2 = J,
    resto = cel.filter((c) => !c.u),
    tipos = [];
  const nt = Math.min(3, 1 + ((d.niv / 3) | 0));
  for (let i = 0; i < resto.length; i++)
    tipos.push(
      i < nt && d.niv > 1 ? 'torre' : i < nt + 6 ? 'casa' : pick2(r, ['conte', 'puestos', 'tiendas', 'cajas', 'bosque', 'conte', 'casa']),
    );
  tipos.sort(() => r() - 0.5);
  J.torres = [];
  resto.forEach((c, q) => {
    const x = c.x + (r() - 0.5) * 2,
      z = c.z + (r() - 0.5) * 2,
      k = tipos[q],
      y = ((r() * 4) | 0) * (Math.PI / 2);
    if (k === 'casa') {
      const g = pick2(r, [0, Math.PI / 2]);
      casa(w, x, z, g, r);
      if (r() < 0.5) muneco(w, ...L2(x, z, g, 2.6, 4.6), r() * TAU);
      else cajones(J2, ...L2(x, z, g, -2.6, 4.3), r);
    } else if (k === 'conte') {
      conte(w, x, z - 1.6, y, pick2(r, ['#5a1a1c', '#26402f', '#33394a', '#5b4522']), r() < 0.35 ? 2 : 1);
      if (r() < 0.7) conte(w, ...L2(x, z - 1.6, y, 1.2, 4), y, pick2(r, ['#5a1a1c', '#26402f', '#33394a']));
    } else if (k === 'tiendas') {
      tienda(w, x - 2, z, y);
      cajones(J2, x + 3, z + 2, r);
    } else if (k === 'puestos') {
      const t = r() * 0.5 - 0.25;
      puesto(w, x - 1.8, z - 2.6, t, r);
      puesto(w, x + 2.2, z + 2.6, t + Math.PI, r);
    } else if (k === 'cajas') {
      cajones(J2, x - 2.4, z - 2, r);
      cajones(J2, x + 2.2, z + 1.6, r);
      cajones(J2, x + 3.4, z - 3, r);
    } else if (k === 'torre') J.torres.push([x, z, torre(w, x, z, 4.4)]);
    else {
      w.arbol(x - 2, z, 1.1);
      w.arbol(x + 2.6, z - 2, 1.3);
      w.arbol(x + 0.4, z + 3.2, 0.9);
      w.roca(x + 2.6, z + 2.4, 1);
    }
  });
  /* luz: unas pocas farolas con luz real, el resto solo brilla */
  let nl = 0;
  for (const c of cel) {
    const [x, z] = w.hueco(r, c.x + 6, c.z + 5.6, 1, 0.5),
      l = (c.i + c.k) % 3 === 0 && nl < 6;
    if (Math.max(Math.abs(x), Math.abs(z)) > MURO - 1) continue;
    if (l) nl++;
    farola(w, x, z, r() < 0.6 ? '#ffa552' : '#ff8436', l ? 24 : 0, 3.3, 14);
  }
  for (let i = 0; i < 4; i++) {
    const c = cel[(i * 6 + ((r() * 4) | 0)) % 25];
    bidon(w, ...w.hueco(r, c.x - 6, c.z + 6, 1.5), i < 3);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3,
      x = Math.cos(a) * 9.5,
      z = Math.sin(a) * 9.5,
      [px, pz] = w.hueco(r, x, z, 0.8, 0.4),
      y = w.h(px, pz);
    pieza(w, 'madera', CIL(0.06, 0.09, 4.6, 7), px, y + 2.2, pz, 0, '#4a3222');
    w.cil(px, pz, 0.12, y - 1, y + 4.4);
    luces(w, v3(0, w.h(0, 0) + 7.4, 0), v3(px, y + 4.4, pz), 0.7);
  }
  for (let i = 0; i < 17; i++) {
    const v = r() < 0.5,
      k = ((r() * 4) | 0) - 1.5,
      m = (r() - 0.5) * 44,
      a = v ? [k * CELDA - 3.6, m] : [m, k * CELDA - 3.6],
      b = v ? [k * CELDA + 3.6, m + r() * 3] : [m + r() * 3, k * CELDA + 3.6];
    if (hyp(...a) < 12) continue;
    const P = [a, b].map(([x, z]) => {
      const [X, Z] = w.hueco(r, x, z, 0.6, 0.3),
        y = w.h(X, Z);
      pieza(w, 'madera', CIL(0.06, 0.08, 4.4, 6), X, y + 2.1, Z, 0, '#4a3222');
      w.cil(X, Z, 0.1, y - 1, y + 4.2);
      return v3(X, y + 4.2, Z);
    });
    luces(w, P[0], P[1], 0.45);
  }
  /* huellas de antes */
  rodadas(w, [
    [0, 48],
    [0, 34],
    [-7.2, 24],
    [-7.2, 7.2],
    [7.2, -7.2],
    [7.2, -22],
    [-7, -35],
  ]);
  rodadas(w, [
    [-36, 7.2],
    [-7.2, 7.4],
    [8, 7.6],
    [36, -7.2],
  ]);
  for (let i = 0; i < 16; i++) {
    const a = cel[(r() * 25) | 0],
      b = cel[(r() * 25) | 0];
    if (a !== b) pisadas(w, r, [a.x + 7, a.z + 7 * (r() - 0.3)], [b.x + 7, b.z + 7 * (r() - 0.3)]);
  }
  const B = MURO;
  for (const [a, b, c, e] of [
    [-B, -B, B, -B],
    [-B, -B, -B, B],
    [B, -B, B, B],
    [-B, B, -3.4, B],
    [3.4, B, B, B],
  ])
    valla(w, a, b, c, e);
  for (const s of [-1, 1]) farola(w, s * 3.2, B + 0.9, '#ffb060', s < 0 ? 22 : 0, 3.6, 14);
  luces(w, v3(-3.2, w.h(-3.2, B) + 3.6, B + 0.9), v3(3.2, w.h(3.2, B) + 3.6, B + 0.9), 0.3);
  w.claros.push([0, 44, 9], [0, ENTRADA, 7]);
  w.bosque(150, (x, z) => Math.max(-x, -z) > MURO + 1.8 || (Math.max(x, z) > MURO + 10 && !(Math.abs(x) < 6 && z > 0)));
  /* jugador, objetivos y enemigos */
  J.jug = new Jugador(J, 0, ENTRADA, Math.PI);
  J.sal = salida(J, 0, ENTRADA + 1);
  const zona = nc ? obj : [en(1, 1), en(3, 1), en(1, 3), en(3, 3), en(2, 3)];
  M.pone?.(J, obj);
  puebla(J, d, M.de ? M.de(d) : d.enemigos, zona, cel);
  for (let i = 0; i < 10; i++) {
    const c = cel[(r() * 25) | 0],
      [x, z] = w.hueco(r, c.x, c.z, 6, 0.8);
    if (hyp(x, z - ENTRADA) > 7) petardos(J, x, z);
  }
  {
    const c = pick2(
        r,
        resto.filter((q) => q.k < 3),
      ),
      [x, z] = w.hueco(r, c.x + 5, c.z - 5, 2.5, 0.7);
    carta(J, x, z);
  }
  /* regalos: uno a la entrada para aprender, el resto repartidos */ const K = ['bola', 'cascabel', 'turron', 'sorpresa'].sort(
    () => r() - 0.5,
  );
  if (d.niv === 1) K.sort((a, b) => (b === 'bola') - (a === 'bola'));
  regalo(J, ...w.hueco(r, r() < 0.5 ? 3.5 : -3.5, ENTRADA - 6, 1.5, 0.7), K[0]);
  for (let i = 1; i < 4; i++) {
    const c = resto[(r() * resto.length) | 0];
    regalo(J, ...w.hueco(r, c.x + 5.5, c.z + 5.5, 2.5, 0.7), K[i]);
  }
  return obj;
}

export { CELDA, ENTRADA, MURO, genera, puebla };
