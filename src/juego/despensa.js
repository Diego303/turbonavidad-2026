/** Lo único que se conserva entre partidas: galletas, y lo que se compra con ellas. Nada de aquí hace el juego más fácil a la larga. */
import { OP, mem } from '../nucleo/util.js';
import { OBJETOS } from './objetos.js';

/** `t`: objeto con el que se empieza, o gorro. Solo se lleva uno de cada. */
const DESPENSA = {
  turron: { t: 'objeto', p: 6 },
  cascabel: { t: 'objeto', p: 6 },
  bola: { t: 'objeto', p: 8 },
  sorpresa: { t: 'objeto', p: 8 },
  lana: { t: 'gorro', p: 5, n: 'Gorro de lana', d: 'Lo tejió Lumbre. Con pezuñas' },
  copa: { t: 'gorro', p: 10, n: 'Chistera', d: 'Va con el traje' },
  astas: { t: 'gorro', p: 14, n: 'Astas', d: 'Prestadas' },
  corona: { t: 'gorro', p: 24, n: 'Corona', d: 'De roscón. Aún huele' },
};
for (const k in OBJETOS) Object.assign(DESPENSA[k], { n: OBJETOS[k].n, d: 'Empiezas cada partida con uno' });

const num = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
/** Lee la despensa y tira lo que no entienda. */
function despensa() {
  const q = mem.get('desp', null) || {},
    tiene = Array.isArray(q.tiene) ? q.tiene.filter((k) => Object.hasOwn(DESPENSA, k)) : [],
    lleva = (t) => (tiene.includes(q[t]) && DESPENSA[q[t]].t === t ? q[t] : null);
  return { g: num(q.g), tiene, objeto: lleva('objeto'), gorro: lleva('gorro'), dia: num(q.dia), mejor: num(q.mejor * 1000) / 1000 || null };
}
const anota = (q) => {
  mem.set('desp', q);
  OP.gorro = q.gorro;
  return q;
};
const suma = (n) => {
  const q = despensa();
  q.g += n;
  return anota(q);
};
/** Compra lo que no se tiene; lo que ya se tiene, se pone o se quita. Devuelve si ha podido. */
function toca(k) {
  const q = despensa(),
    a = DESPENSA[k];
  if (!q.tiene.includes(k)) {
    if (q.g < a.p) return false;
    q.g -= a.p;
    q.tiene.push(k);
    q[a.t] = k;
  } else q[a.t] = q[a.t] === k ? null : k;
  anota(q);
  return true;
}
/** Galletas por ganar un nivel: una por acabarlo, y más por hacerlo bien. */
const premio = (nota, visto, ruta) => 1 + (nota === 'S' ? 2 : nota === 'A' ? 1 : 0) + (visto ? 0 : 1) + (ruta?.galletas || 0);
/** Apunta el tiempo del reto. La primera victoria del día da 3 galletas. */
function apuntaReto(dia, t) {
  const q = despensa(),
    nuevo = q.dia !== dia;
  if (nuevo) q.g += 3;
  const nueva = nuevo || !q.mejor || t < q.mejor;
  if (nueva) q.mejor = t;
  q.dia = dia;
  anota(q);
  return { galletas: nuevo ? 3 : 0, nueva, mejor: q.mejor };
}

export { DESPENSA, apuntaReto, despensa, premio, suma, toca };
