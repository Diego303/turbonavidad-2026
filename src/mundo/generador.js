/** Monta un pueblo jugable a partir de una semilla. Funciona también en Node (lo usan las pruebas). */
import { TAU, hyp, pick2, rng, ruido, suave, v3 } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import { arbolon, bidon, carta, farola, fuente, luces, petardos, pieza, pisadas, reloje, rodadas, salida, valla } from './piezas.js';
import { CELDA, celda, patrulla, vigias } from './celdas.js';
import { CIL } from './geo.js';
import { MISION } from '../juego/misiones.js';
import { PLANOS } from './planos.js';
import { Jugador } from '../actores/jugador.js';
import { crea } from '../actores/especiales.js';
import { regalo } from '../juego/objetos.js';

const MURO = 38.5,
  ENTRADA = 34;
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
  vigias(J);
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
/**
 * Cómo se viste el pueblo detrás del menú (`d.plaza`). Los niveles no lo dicen: van siempre de Navidad.
 * `sobria`: sin árbol, guirnaldas ni coronas, y la fuente en el centro. `luz`: encima de la del estilo.
 */
const PLAZAS = {
  navidad: {},
  normal: {
    sobria: true,
    luz: {
      alto: '#3b2f7d',
      bajo: '#ff9a4d',
      niebla: '#e79a7a',
      hc: '#8f7fd0',
      hs: '#5a3560',
      sol: '#ffb070',
      dir: [-0.62, 0.46, 0.5],
      halos: 0.7,
      puntos: 1.1,
    },
  },
};
/** El pueblo de siempre: cuadrícula de 5×5 alrededor de la plaza. */
function pueblo(J, d, M) {
  const r = rng(d.sem),
    n = ruido(d.sem),
    h = (x, z) => {
      /* lo que vale cero no se calcula: esto se llama en cada paso, por cada cosa que se mueve */
      const k = suave(8, 22, hyp(x, z)),
        b = suave(MURO + 1, MURO + 26, Math.max(Math.abs(x), Math.abs(z)));
      let y = k && (n.fbm(x * 0.03, z * 0.03, 3) * 1.5 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 1.2) * k;
      if (b) y += b * (4 + n.fbm(x * 0.05, z * 0.05, 3) * 9) * (Math.abs(x) < 6 && z > 0 ? 0.15 : 1);
      return y;
    };
  const w = (J.w = new Mundo({ tam: 98, sem: d.sem, alto: h, rs: 27 }));
  w.margen = 4;
  w.humos = [];
  w.apagado = !!M.apagado;
  const { sobria, luz } = PLAZAS[d.plaza] || PLAZAS.navidad;
  w.sobria = sobria;
  w.noche = luz;
  J.r = r;
  w.suelo(170);
  const cel = [];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) cel.push({ x: (i - 2) * CELDA, z: (k - 2) * CELDA, i, k });
  const en = (i, k) => cel[i * 5 + k];
  /* plaza en el centro: árbol, reloj y fuente en celdas fijas; el resto, al azar */
  M.centro ? M.centro(J) : sobria ? fuente(w, 0, 0) : arbolon(w, 0, 0);
  J.ag = reloje(w, en(2, 1).x, en(2, 1).z - 2);
  const izq = r() < 0.5;
  if (!sobria) fuente(w, en(izq ? 1 : 3, 2).x + (izq ? 1 : -1), en(2, 2).z);
  en(2, 2).u = en(2, 1).u = 1;
  en(izq ? 1 : 3, 2).u = 1;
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
  const resto = cel.filter((c) => !c.u),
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
    celda(J, r, k, x, z, y);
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
  for (let i = 0; i < 6 && !sobria; i++) {
    const a = (i / 6) * TAU + 0.3,
      x = Math.cos(a) * 9.5,
      z = Math.sin(a) * 9.5,
      [px, pz] = w.hueco(r, x, z, 0.8, 0.4),
      y = w.h(px, pz);
    pieza(w, 'madera', CIL(0.06, 0.09, 4.6, 7), px, y + 2.2, pz, 0, '#4a3222');
    w.cil(px, pz, 0.12, y - 1, y + 4.4);
    luces(w, v3(0, w.h(0, 0) + 7.4, 0), v3(px, y + 4.4, pz), 0.7);
  }
  for (let i = 0; i < 17 && !sobria; i++) {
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

export { ENTRADA, MURO, PLAZAS, genera, puebla };
