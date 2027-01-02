/** Lo que se ve al pegar: cada golpe deja su marca, el estallido se acaba solo y los textos no se pisan. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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
