/**
 * Mapas de Riesgo de Nieve: 7×7 celdas con un hito en el centro. Se empieza en un borde y la baliza queda lejos: el camino es la exploración.
 * El trazado es el mismo para todos. Lo que cambia de un sitio a otro es un dato (`TEMAS`), y los que no son de nieve van en `mapas/`.
 */
import { baraja, hyp, pick2, rng, ruido, suave, v3 } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import { CELDA, celda, patrulla, vigias } from './celdas.js';
import { arbolon, bidon, farola, fuente, luces, muneco, petardos, pieza, pisadas, reloje, valla } from './piezas.js';
import { CIL } from './geo.js';
import { CASTILLO } from './mapas/castillo.js';
import { CIUDAD } from './mapas/ciudad.js';
import { LUNA } from './mapas/luna.js';
import { PLAYA } from './mapas/playa.js';
import { TANQUES } from './mapas/tanques.js';
import { VAQUERIA } from './mapas/vaqueria.js';
import { crateres } from './mapas/obra.js';
import { Jugador } from '../actores/jugador.js';
import { crea } from '../actores/especiales.js';

/** Cuánto mide el mapa desde el centro hasta la empalizada. */
const BORDE = 53;
/**
 * Ambientes de nieve. `mez`: qué hay en las celdas, repetido según lo frecuente que es. `tono`: tinte de la página.
 * Un mapa de otro sitio puede traer, además: `celdas` (cómo se levanta cada una), `hito(w, r)`, `amb` (luz, suelo y partículas, `ponEstilo`),
 * `alto(n, x, z, k, b)` (el relieve: `k` sube del centro hacia fuera y `b`, pasado el borde), `mancha(n, x, z, hoyo)` (dónde hay segundo suelo; `hoyo.l`, los cráteres), `crater`, `flora(sem)` (sus tres árboles), `farola`, `lumbre` (en vez de bidones), `cerca`, `cuerda` (lo que cuelga
 * entre postes; `null`, nada), `peso` (cuánto tira el suelo de los caídos y los trozos: 1, lo normal), `remata(J, r, cel)` (lo último que se pone), `sobria` (sin adornos de Navidad), `tinRoca`, `nevado` (si hay muñecos)
 * y `fuera` (cuántos árboles pasado el borde).
 */
const NEVADOS = [
  { n: 'El pueblo', mez: ['casa', 'casa', 'casa', 'puestos', 'cajas', 'tiendas', 'bosque'], hito: 'arbol', tono: [1, 1, 1] },
  { n: 'El bosque', mez: ['bosque', 'bosque', 'bosque', 'rocas', 'tiendas', 'cajas', 'casa'], hito: 'fuente', tono: [0.8, 0.92, 1.02] },
  {
    n: 'El muelle de carga',
    mez: ['conte', 'conte', 'cajas', 'conte', 'tiendas', 'cajas', 'torre'],
    hito: 'reloj',
    tono: [1.05, 0.92, 0.8],
  },
  { n: 'La feria', mez: ['puestos', 'puestos', 'casa', 'puestos', 'bosque', 'cajas'], hito: 'arbol', tono: [0.76, 0.82, 1.02] },
  { n: 'El cuartel', mez: ['conte', 'tiendas', 'torre', 'cajas', 'casa', 'tiendas'], hito: 'reloj', tono: [1.06, 0.8, 0.76] },
];
const OTROS = [TANQUES, CASTILLO, LUNA, CIUDAD, VAQUERIA, PLAYA];
const TEMAS = [...NEVADOS, ...OTROS];
/**
 * Dónde se juega cada etapa: se turnan los de nieve y los demás, cada grupo barajado con la semilla. No se repite ninguno hasta verlos todos.
 * @param {number} sem @param {number} e etapa, desde 1
 */
function temaDe(sem, e) {
  const r = rng(sem ^ 0x51ed270b),
    a = baraja(r, [...NEVADOS]),
    b = baraja(r, [...OTROS]),
    l = [];
  let q = r() < 0.5;
  while (a.length || b.length) {
    /* si un grupo se acaba antes, el otro sigue solo */
    l.push(q ? a.shift() || b.shift() : b.shift() || a.shift());
    q = !q;
  }
  return l[(e - 1) % l.length];
}

/**
 * Llena J.w, J.jug, J.malos y J.plan: lo que hay que colocar, [qué, x, z]. Las reglas de cada cosa las pone `Riesgo`.
 * @param {{sem:number, etapa:number, tema:object, meta:'baliza'|'totems', ronda:string[]}} d
 */
function mapaRiesgo(J, d) {
  const r = rng(d.sem),
    n = ruido(d.sem),
    { tema, ronda } = d,
    /* cruces de los pasillos, donde nunca hay nada levantado. El del centro es del hito */
    cruces = [];
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) cruces.push([(i - 2.5) * CELDA, (k - 2.5) * CELDA]);
  const hoyo = tema.crater && crateres(rng(d.sem ^ 0x3b9aca07), cruces, tema.crater),
    h = (x, z) => {
      const k = suave(8, 22, hyp(x, z)),
        b = suave(BORDE + 1, BORDE + 26, Math.max(Math.abs(x), Math.abs(z)));
      if (tema.alto) return tema.alto(n, x, z, k, b) + (hoyo ? hoyo(x, z) : 0);
      let y = k && (n.fbm(x * 0.028, z * 0.028, 3) * 2 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 2.2) * k;
      if (b) y += b * (5 + n.fbm(x * 0.05, z * 0.05, 3) * 9);
      if (hoyo) y += hoyo(x, z);
      return y;
    },
    w = (J.w = new Mundo({ tam: 130, sem: d.sem, alto: h, rs: 27, trozo: 30 }));
  w.margen = 12.5;
  w.lim = BORDE - 2; // hasta dónde huye un guardia
  w.humos = [];
  w.tono = tema.tono;
  w.amb = tema.amb;
  w.sobria = !!tema.sobria;
  w.tinRoca = tema.tinRoca;
  w.flora = tema.flora;
  w.g = w.peso = tema.peso ?? 1;
  J.r = r;
  J.ag = [];
  J.torres = [];
  w.suelo(190, tema.mancha && ((x, z) => tema.mancha(n, x, z, hoyo)));
  const cel = [];
  for (let i = 0; i < 7; i++) for (let k = 0; k < 7; k++) cel.push({ x: (i - 3) * CELDA, z: (k - 3) * CELDA, i, k });
  const en = (i, k) => cel[i * 7 + k],
    lejos = (c, q) => hyp(c.x - q.x, c.z - q.z);
  if (tema.hito.call) tema.hito(w, r, J);
  else if (tema.hito === 'arbol') arbolon(w, 0, 0);
  else if (tema.hito === 'reloj') J.ag = reloje(w, 0, -1);
  else fuente(w, 0, 0);
  const ini = pick2(r, [en(3, 6), en(6, 3), en(3, 0), en(0, 3)]);
  en(3, 3).u = ini.u = 1;
  const bal = pick2(
    r,
    cel.filter((c) => !c.u && lejos(c, ini) > 52),
  );
  bal.u = 1;
  const tot = [];
  if (d.meta === 'totems')
    for (const c of baraja(
      r,
      cel.filter((q) => !q.u && q.i % 6 && q.k % 6),
    ))
      if (tot.length < 3 && [...tot, ini].every((q) => lejos(q, c) > 26)) {
        tot.push(c);
        c.u = 1;
      }
  const resto = cel.filter((c) => !c.u);
  for (const c of resto) {
    const k = pick2(r, tema.mez),
      a = [c.x + (r() - 0.5) * 2, c.z + (r() - 0.5) * 2, ((r() * 4) | 0) * (Math.PI / 2)];
    tema.celdas?.[k] ? tema.celdas[k](J, r, ...a) : celda(J, r, k, ...a);
  }

  /* luz: seis farolas de verdad, el resto solo brilla */
  let nl = 0;
  for (const c of cel) {
    const [x, z] = w.hueco(r, c.x + 6, c.z + 5.6, 1, 0.5);
    if (Math.max(Math.abs(x), Math.abs(z)) > BORDE - 1 || r() < 0.25) continue;
    const l = (c.i * 2 + c.k) % 5 === 0 && nl < 6;
    if (l) nl++;
    (tema.farola || farola)(w, x, z, r() < 0.6 ? '#ffa552' : '#ff8436', l ? 24 : 0, 3.3, 14);
  }
  for (let i = 0; i < 4; i++) {
    const c = pick2(r, cel);
    (tema.lumbre || bidon)(w, ...w.hueco(r, c.x - 6, c.z + 6, 1.5), i < 2);
  }
  const cu = tema.cuerda === undefined ? { alto: 4.2, col: '#4a3222', f: (w, a, b) => luces(w, a, b, 0.45) } : tema.cuerda;
  for (let i = 0; i < 16 && cu; i++) {
    const v = r() < 0.5,
      k = (((r() * 6) | 0) - 2.5) * CELDA,
      m = (r() - 0.5) * 70,
      a = v ? [k - 3.6, m] : [m, k - 3.6],
      b = v ? [k + 3.6, m + r() * 3] : [m + r() * 3, k + 3.6],
      P = [a, b].map(([x, z]) => {
        const [X, Z] = w.hueco(r, x, z, 0.6, 0.3),
          y = w.h(X, Z);
        pieza(w, 'madera', CIL(0.06, 0.08, cu.alto + 0.2, 6), X, y + cu.alto / 2, Z, 0, cu.col);
        w.cil(X, Z, 0.1, y - 1, y + cu.alto);
        return v3(X, y + cu.alto, Z);
      });
    cu.f(w, ...P);
  }
  for (let i = 0; i < 22; i++) {
    const a = pick2(r, cel),
      b = pick2(r, cel);
    if (a !== b && lejos(a, b) < 45) pisadas(w, r, [a.x + 7, a.z + 7 * (r() - 0.3)], [b.x + 7, b.z + 7 * (r() - 0.3)]);
  }
  for (const s of [-1, 1]) {
    (tema.cerca || valla)(w, -BORDE, s * BORDE, BORDE, s * BORDE);
    (tema.cerca || valla)(w, s * BORDE, -BORDE, s * BORDE, BORDE);
  }
  tema.remata?.(J, r, cel, cruces);
  w.claros.push([ini.x, ini.z, 5], [bal.x, bal.z, 9]);
  w.bosque(tema.fuera ?? 150, (x, z) => Math.max(-x, -z) > BORDE + 1.8 || Math.max(x, z) > BORDE + 9);
  J.jug = new Jugador(J, ini.x, ini.z, Math.atan2(-ini.x, -ini.z));
  J.sal = { p: v3(bal.x, 0, bal.z), toca: () => false, abre() {} };

  /* qué hay y dónde: siempre a mano y sin nada alto que lo tape de cara a la cámara */
  w.campo(ini.x, ini.z);
  J.plan = [];
  const sitio = (min) => {
      for (let i = 0; i < 90; i++) {
        const c = pick2(r, resto),
          [x, z] = w.hueco(r, c.x, c.z, 6, 1.05);
        if (
          w.libre(x, z, 1.7) &&
          w.dist(x, z) < 65535 &&
          [1.6, 3.2, 4.8].every((q) => w.libre(x + q, z + q, 1.3)) &&
          hyp(x - ini.x, z - ini.z) > min &&
          !J.plan.some((q) => hyp(q[1] - x, q[2] - z) < 6)
        )
          return [x, z];
      }
      return null;
    },
    pon = (k, min) => {
      const s = sitio(min);
      if (s) J.plan.push([k, ...s]);
    };
  for (let i = 0; i < 6; i++) pon('cofre', 6);
  pon('cofreG', 25);
  if (r() < 0.5) pon('cofreG', 25);
  pon('equipo', 10);
  if (r() < 0.6) pon('equipo', 20);
  pon('puesto', 15);
  pon('azar', 15);
  pon('reto', 20);
  pon('montana', 18);
  if (r() < 0.5) pon('caldero', 12);
  for (let i = 0; i < 7; i++) pon('tarro', 4);
  J.plan.push(['baliza', bal.x, bal.z]);
  for (const c of tot) J.plan.push(['totem', c.x, c.z]);
  for (let i = 0; i < 9; i++) {
    const c = pick2(r, resto),
      [x, z] = w.hueco(r, c.x, c.z, 6, 0.8);
    if (hyp(x - ini.x, z - ini.z) > 9 && !J.plan.some((q) => hyp(q[1] - x, q[2] - z) < 2.5)) petardos(J, x, z);
  }

  /* muñecos de nieve: unos son de verdad y otros, no */
  for (let i = 0; i < 6 + Math.min(4, d.etapa) && (tema.nevado ?? !tema.amb); i++) {
    const c = pick2(r, resto),
      [x, z] = w.hueco(r, c.x, c.z, 6.5, 1);
    if (hyp(x - ini.x, z - ini.z) < 14 || J.plan.some((q) => hyp(q[1] - x, q[2] - z) < 3)) continue;
    if (i % 2) crea(J, x, z, 'falso');
    else muneco(w, x, z, r() * Math.PI * 2);
  }
  /* guardias de ronda. El resto los manda el director */
  vigias(J);
  for (let i = 0; i < 11; i++) {
    const c = pick2(r, resto),
      [x, z] = w.hueco(r, c.x, c.z, 6, 0.9);
    if (hyp(x - ini.x, z - ini.z) < 17) continue;
    crea(
      J,
      x,
      z,
      pick2(r, ronda),
      patrulla(r, x, z, 5.5).map((q) => w.hueco(r, q[0], q[1], 1.5, 0.7)),
    );
  }
  w.cg = null;
  return [{ x: bal.x, z: bal.z }];
}

export { BORDE, NEVADOS, OTROS, TEMAS, mapaRiesgo, temaDe };
