/** Lo que se ve al pegar: cada golpe deja su marca, el estallido se acaba solo y los textos no se pisan. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { _m } from '../src/actores/rig.js';
import { rng, v3 } from '../src/nucleo/util.js';
import { LETRA, acomoda, mide } from '../src/ui/rotulos.js';
import { anda, calma, patea, saco } from './ayuda.js';

const pisa = (a, b) => Math.abs(a.px - b.px) < (a.w + b.w) / 2 - 1 && Math.abs(a.py - b.py) < (a.h + b.h) / 2 - 1.5;

test('veinte cifras en el mismo sitio: ninguna pisa a otra', () => {
  const r = rng(7),
    l = [];
  for (let i = 0; i < 20; i++) {
    const f = mide(String(10 + i * 7), LETRA[i % 4 ? 'nu' : 'nu cr']),
      x = 600 + r() * 300,
      y = 500 + r() * 200;
    f.px = x;
    f.py = y + acomoda(f, x, y, l);
    /* con seis intentos puede quedarse alguna donde estaba, pero no en este caso */
    for (const q of l) assert.ok(!pisa(f, q), `la ${i} pisa a otra`);
    l.push(f);
  }
});

test('un texto con sitio no se mueve, uno arriba del todo baja, y una cifra suelta también ocupa', () => {
  const o = { ...mide(120, 28), px: 400, py: 60 };
  assert.ok(o.w > 20, 'un número mide lo mismo que escrito');
  assert.equal(acomoda(mide('8', 28), 700, 300, [o]), 0);
  assert.ok(acomoda(mide('8', 28), 400, 60, [o]) > 20, 'arriba se saldría');
});

test('las medidas de los textos son las del CSS', () => {
  const css = readFileSync(new URL('../src/ui/estilos.css', import.meta.url), 'utf8');
  for (const [k, px] of Object.entries(LETRA)) {
    const b = css.match(new RegExp(`\\n\\.fl\\.${k.replace(' ', '\\.')} \\{([^}]*)\\}`))[1];
    assert.ok(b.includes(`${px}px`), `${k} no mide ${px}`);
  }
});

test('una patada deja su estrella con cuñas, y a las dos décimas ya no está', () => {
  const j = calma(),
    m = saco(j, j.jug.b.p.x + 1.3, j.jug.b.p.z);
  patea(j, m.b.p);
  const q = j.go.d.filter((q) => q.l > 0 && q.lin);
  assert.equal(q.length, 1);
  assert.ok(q[0].p.distanceTo(m.b.p) < 2);
  for (let i = 0; i < 20; i++) j.go.act(1 / 60);
  assert.ok(j.go.d.every((q) => q.l <= 0));
});

test('de estallidos a la vez, un tope; y cada uno se acaba solo', () => {
  const j = calma();
  for (let i = 0; i < 30; i++) j.go.bum(v3(i, 1, 0), 2.6);
  assert.equal(j.go.bu.filter((q) => q.l > 0).length, j.go.bu.length);
  for (let i = 0; i < 25; i++) j.go.act(1 / 60);
  assert.ok(j.go.bu.every((q) => q.l <= 0));
  j.explota({ p: j.jug.b.p.clone().setX(j.jug.b.p.x + 9) });
  assert.equal(j.go.bu.filter((q) => q.l > 0).length, 1);
  anda(j, 0.2, () => {});
});

test('una brasa lleva su línea de tinta y la llama se va hacia atrás', () => {
  const J = calma(),
    { position: p, color: c } = J.tropa.t.brasa.m.geometry.attributes,
    hay = { tinta: 0, nucleo: 0 };
  let cola = 0,
    cara = 0;
  for (let i = 0; i < p.count; i++) {
    if (c.getX(i) < 0.01) hay.tinta++;
    if (c.getX(i) === 1) hay.nucleo++;
    cola = Math.max(cola, p.getY(i));
    cara = Math.min(cara, p.getY(i));
  }
  assert.ok(hay.tinta && hay.nucleo);
  assert.ok(cola > 0.5 && cara > -0.25, 'la parte que llega primero no se alarga');
  /* va hacia x: lo de atrás queda en -x. Quieta, arde hacia arriba */
  J.ejeFuego(v3(5, 1, 5), v3(20, 0, 0), 1, 1);
  assert.ok(v3(0, 1, 0).applyMatrix4(_m).x < 4.01);
  for (const v of [v3(), v3(0, -12, 0), v3(0, 12, 0)]) {
    J.ejeFuego(v3(5, 1, 5), v, 1.9, 1);
    assert.ok(_m.elements.every(Number.isFinite), 'sin rumbo no puede perderse');
  }
  J.ejeFuego(v3(5, 1, 5), v3(), 1, 1);
  assert.ok(v3(0, 1, 0).applyMatrix4(_m).y > 1.99);
});

test('las brasas que vuelan no se paran ni se salen por llevar rastro', () => {
  const J = calma(),
    j = J.jug.b.p,
    b = J.bala('brasa', v3(j.x, j.y + 9, j.z), v3(11, 0, 0), { ojo: () => v3() });
  anda(J, 0.25);
  assert.ok(Math.abs(b.p.x - j.x - 11 * 0.25) < 0.1);
  assert.ok(
    J.hu.d.some((q) => q.l > 0 && q.y > j.y + 8),
    'deja nubecillas',
  );
});
