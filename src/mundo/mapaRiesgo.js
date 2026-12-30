/** Mapas de Riesgo de Nieve: 7×7 celdas con un hito en el centro. Se empieza en un borde y la baliza queda lejos: el camino es la exploración. */
import { baraja, hyp, pick2, rng, ruido, suave, v3 } from '../nucleo/util.js';
import { Mundo } from './mundo.js';
import { CELDA, celda, patrulla, vigias } from './celdas.js';
import { arbolon, bidon, farola, fuente, luces, muneco, petardos, pieza, pisadas, reloje, valla } from './piezas.js';
import { CIL } from './geo.js';
import { Jugador } from '../actores/jugador.js';
import { crea } from '../actores/especiales.js';

/** Cuánto mide el mapa desde el centro hasta la empalizada. */
const BORDE = 53;
/** Ambientes. `mez`: qué hay en las celdas, repetido según lo frecuente que es. `tono`: tinte de la página. */
const TEMAS = [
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

/**
 * Llena J.w, J.jug, J.malos y J.plan: lo que hay que colocar, [qué, x, z]. Las reglas de cada cosa las pone `Riesgo`.
 * @param {{sem:number, etapa:number, tema:object, meta:'baliza'|'totems', ronda:string[]}} d
 */
function mapaRiesgo(J, d) {
  const r = rng(d.sem),
    n = ruido(d.sem),
    { tema, ronda } = d,
    h = (x, z) => {
      const k = suave(8, 22, hyp(x, z)),
        b = suave(BORDE + 1, BORDE + 26, Math.max(Math.abs(x), Math.abs(z)));
      let y = k && (n.fbm(x * 0.028, z * 0.028, 3) * 2 + n.fbm(x * 0.012 + 5, z * 0.012, 2) * 2.2) * k;
      if (b) y += b * (5 + n.fbm(x * 0.05, z * 0.05, 3) * 9);
      return y;
    },
    w = (J.w = new Mundo({ tam: 130, sem: d.sem, alto: h, rs: 27, trozo: 30 }));
  w.margen = 12.5;
  w.lim = BORDE - 2; // hasta dónde huye un guardia
  w.humos = [];
  w.tono = tema.tono;
  J.r = r;
  J.ag = [];
  J.torres = [];
  w.suelo(190);
  const cel = [];
  for (let i = 0; i < 7; i++) for (let k = 0; k < 7; k++) cel.push({ x: (i - 3) * CELDA, z: (k - 3) * CELDA, i, k });
  const en = (i, k) => cel[i * 7 + k],
    lejos = (c, q) => hyp(c.x - q.x, c.z - q.z);
  if (tema.hito === 'arbol') arbolon(w, 0, 0);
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
  for (const c of resto) celda(J, r, pick2(r, tema.mez), c.x + (r() - 0.5) * 2, c.z + (r() - 0.5) * 2, ((r() * 4) | 0) * (Math.PI / 2));

  /* luz: seis farolas de verdad, el resto solo brilla */
  let nl = 0;
  for (const c of cel) {
    const [x, z] = w.hueco(r, c.x + 6, c.z + 5.6, 1, 0.5);
    if (Math.max(Math.abs(x), Math.abs(z)) > BORDE - 1 || r() < 0.25) continue;
    const l = (c.i * 2 + c.k) % 5 === 0 && nl < 6;
    if (l) nl++;
    farola(w, x, z, r() < 0.6 ? '#ffa552' : '#ff8436', l ? 24 : 0, 3.3, 14);
  }
  for (let i = 0; i < 4; i++) {
    const c = pick2(r, cel);
    bidon(w, ...w.hueco(r, c.x - 6, c.z + 6, 1.5), i < 2);
  }
  for (let i = 0; i < 16; i++) {
    const v = r() < 0.5,
      k = (((r() * 6) | 0) - 2.5) * CELDA,
      m = (r() - 0.5) * 70,
      a = v ? [k - 3.6, m] : [m, k - 3.6],
      b = v ? [k + 3.6, m + r() * 3] : [m + r() * 3, k + 3.6],
      P = [a, b].map(([x, z]) => {
        const [X, Z] = w.hueco(r, x, z, 0.6, 0.3),
          y = w.h(X, Z);
        pieza(w, 'madera', CIL(0.06, 0.08, 4.4, 6), X, y + 2.1, Z, 0, '#4a3222');
        w.cil(X, Z, 0.1, y - 1, y + 4.2);
        return v3(X, y + 4.2, Z);
      });
    luces(w, P[0], P[1], 0.45);
  }
  for (let i = 0; i < 22; i++) {
    const a = pick2(r, cel),
      b = pick2(r, cel);
    if (a !== b && lejos(a, b) < 45) pisadas(w, r, [a.x + 7, a.z + 7 * (r() - 0.3)], [b.x + 7, b.z + 7 * (r() - 0.3)]);
  }
  for (const s of [-1, 1]) {
    valla(w, -BORDE, s * BORDE, BORDE, s * BORDE);
    valla(w, s * BORDE, -BORDE, s * BORDE, BORDE);
  }
  w.claros.push([ini.x, ini.z, 5], [bal.x, bal.z, 9]);
  w.bosque(150, (x, z) => Math.max(-x, -z) > BORDE + 1.8 || Math.max(x, z) > BORDE + 9);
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
  for (let i = 0; i < 6 + Math.min(4, d.etapa); i++) {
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

export { BORDE, TEMAS, mapaRiesgo };
