import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOTIN } from '../src/juego/botin.js';
import { AZAR, COSAS, OLLA, SUERTE } from '../src/juego/cosas.js';
import { EFE } from '../src/juego/efectos.js';
import { LOCURAS } from '../src/juego/locuras.js';
import { DIFICIL, FRIO, RIE } from '../src/juego/riesgo.js';
import { RULETA } from '../src/juego/ruleta.js';
import { JEFES } from '../src/actores/jefes.js';

/* Las reglas están escritas en docs/MODOS.md: si un número cambia en un sitio y no en el otro, esto lo dice. */
const doc = readFileSync(new URL('../docs/MODOS.md', import.meta.url), 'utf8');
/** Filas de la tabla que empieza por la cabecera `t`. */
const tabla = (t, desde = 0) => {
  const l = doc.slice(doc.indexOf(`| ${t} `, desde)).split('\n'),
    o = [];
  for (const f of l.slice(2)) {
    if (!f.startsWith('|')) break;
    o.push(
      f
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim()),
    );
  }
  return o;
};
const num = (s) => {
  const n = s.replace(',', '.').match(/[\d.]+/)?.[0];
  return n && +n;
};
const dice = (s) => assert.ok(doc.includes(s), `MODOS.md no dice «${s}»`);

test('las habilidades de MODOS.md son las del juego, con sus recargas', () => {
  const t = tabla('Habilidad');
  assert.equal(t.length, 8);
  assert.equal(Object.keys(LOCURAS).length, 8);
  for (const [n, d, h, r, dura] of t) {
    const L = Object.values(LOCURAS).find((q) => q.n === n);
    assert.ok(L, n);
    assert.equal(L.co, d, n);
    assert.deepEqual([L.cd, L.cdR, L.dur || 0], [num(h), num(r), dura === 'un uso' ? 0 : num(dura)], n);
  }
  dice(`**${RULETA.activa} segundos con una habilidad al azar, ${RULETA.pausa} segundos sin nada**`);
  dice(`La primera llega a los ${RULETA.primera} segundos`);
});

test('los 40 objetos de MODOS.md son los del juego, con su rareza y su texto', () => {
  let i = 0,
    n = 0;
  for (const [r, t] of ['**Normales**', '**Raros**', '**Legendarios**'].entries()) {
    i = doc.indexOf(t);
    for (const [nom, d, s] of tabla('Objeto', i)) {
      const B = Object.values(BOTIN).find((q) => q.n === nom);
      assert.ok(B, nom);
      assert.deepEqual([B.r, B.d, B.s], [r, d, s], nom);
      n++;
    }
  }
  assert.equal(n, 40);
  assert.equal(Object.keys(BOTIN).length, 40);
});

test('precios, suertes, cúpulas, dificultad y jefes de MODOS.md son los del juego', () => {
  const px = Object.fromEntries(tabla('Cosa').map(([n, p, d]) => [n, [p, d]]));
  for (const [n, k] of [
    ['Cofre', 'cofre'],
    ['Cofre grande', 'cofreG'],
    ['Tenderete', 'puesto'],
    ['Mostrador caro', 'cara'],
    ['Saco de locuras', 'equipo'],
    ['Altar de la suerte', 'azar'],
  ])
    assert.equal(RIE.cofre * COSAS[k].px, num(px[n][0]), n);
  const por = (v) => `${Math.round(v * 100)} %`;
  for (const k of ['cofre', 'cofreG'])
    assert.equal(px[COSAS[k].n][1], `Un objeto: ${por(SUERTE[k][0])} raro, ${por(SUERTE[k][1])} legendario`);
  assert.equal(px['Altar de la suerte'][0], `18, sube un ${por(AZAR.sube - 1)} por uso`);
  assert.ok(px['Altar de la suerte'][1].startsWith(por(AZAR.sale)));
  dice(`${RIE.cupula} s, y ${RIE.cupulaMas} más por etapa`);
  dice(`cúpula de ${RIE.cupulaR} m`);
  dice(`**${OLLA[0].pide} normales dan un raro y ${OLLA[1].pide} raros, un legendario**`);
  dice(`Sale un ${por(RIE.tienda.sale)} de las veces, y seguro si llevas ${RIE.tienda.falta === 2 ? 'dos' : '?'} etapas sin verla`);
  for (const D of Object.values(DIFICIL)) dice(`${D.n} (${String(D.k).replace('.', ',')})`);
  dice(`tres cúpulas de ${RIE.totemR} m y ${RIE.totem} s cada una`);
  dice(`(1 + minutos × ${RIE.minuto.toFixed(2).replace('.', ',')} × dificultad) × ${String(RIE.etapa).replace('.', ',')}^(etapa − 1)`);
  dice(`desde ${String(RIE.elite.desde).replace('.', ',')}, los enemigos de élite`);
  const de = { Tirador: 'tira', 'Perro de nieve': 'perro', Tamborilero: 'tambor', 'Muñeco falso': 'falso' },
    en = tabla('Enemigo');
  assert.equal(en.length, Object.keys(RIE.coste).length + 1);
  for (const [n, v, d, c] of en) {
    const k = de[n] || n.toLowerCase();
    assert.deepEqual([num(v), num(d), num(c)], [RIE.vMalo[k], RIE.dMalo[k], k === 'falso' ? undefined : RIE.desde[k] || 1], n);
  }
  dice(`Se dan ${EFE.cadena.paso} golpes de rebote por paso`);
  const f = FRIO.map(([, n]) => n);
  dice(`Tramos: ${f.slice(0, -1).join(', ')} y ${f.at(-1)}`);
  assert.deepEqual(
    tabla('Jefe').map(([n]) => n.split(',')[0]),
    Object.values(JEFES).map((q) => q.n),
  );
});
