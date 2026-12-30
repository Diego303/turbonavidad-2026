/** Caldero, tienda y el paso de una etapa a otra. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { alcanza, anda, calma, cerca, da, junto, patea } from './ayuda.js';
import { BOTIN } from '../src/juego/botin.js';
import { LADO } from '../src/mundo/mapaTienda.js';
import { Partida } from '../src/juego/partida.js';
import { RIE, defDe, defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { hyp, v3 } from '../src/nucleo/util.js';

/** La tienda, montada. `mas`: cómo viene la partida. */
const tienda = (mas = {}) => {
  const run = { ...nuevaRiesgo('media', 5), lugar: 'tienda', oro: 500, ...mas },
    j = new Partida(defDe(run), run);
  j.monta();
  j.vivo = true;
  return j;
};
/** Patada a una cosa poniéndose delante de lo que tiene en `x`. */
const pide = (j, c, x = 0) => {
  j.jug.b.p.set(c.p.x + x, c.p.y, c.p.z + 1.6);
  j.pataH = new Set();
  return j.pataHaz(v3(0, 0, -1));
};

test('la tienda: sin enemigos, con todo a mano, el reloj parado y el trineo esperando', () => {
  const j = tienda({ t: 600, etapa: 3 }),
    r = j.rie,
    ok = alcanza(j.w, j.jug.b.p.x, j.jug.b.p.z);
  assert.equal(j.malos.length, 0);
  assert.equal(r.oro, 500);
  assert.equal(r.R.oro, 0, 'las galletas no se cuentan dos veces');
  for (const k of ['ollas', 'surtido', 'cara', 'pacto', 'trineo']) assert.equal(r.cosas.de(k).length, 1, k);
  for (const c of r.cosas.l) {
    assert.ok(
      [0, 1, 2, 3, 4, 5, 6, 7].some((a) => ok(c.p.x + Math.cos(a) * (c.r + 0.9), c.p.z + Math.sin(a) * (c.r + 0.9))),
      c.k,
    );
    assert.ok(Math.max(Math.abs(c.p.x), Math.abs(c.p.z)) < LADO);
    for (const o of r.cosas.l) if (o !== c) assert.ok(hyp(o.p.x - c.p.x, o.p.z - c.p.z) > c.r + o.r + 1, `${c.k} y ${o.k}`);
  }
  const k = r.coef;
  anda(j, 20);
  assert.equal(r.coef, k);
  assert.equal(r.R.t, 600);
  assert.equal(j.malos.length, 0);
  assert.equal(j.mis.guia(j)[0], r.cosas.tri.p);
  patea(j, r.cosas.de('trineo')[0].p, 2);
  assert.equal(j.fin, 'bien');
  r.sale(); // una patada toca varias veces: solo cuenta la primera
  assert.deepEqual([r.R.etapa, r.R.lugar, r.R.oro], [4, null, 0]);
});

test('en la tienda se compra todo lo que se pueda pagar, cada cosa por separado', () => {
  const j = tienda({ oro: 1e5 }),
    r = j.rie;
  for (const [k, px] of [
    ['surtido', 1],
    ['cara', 2.4],
  ]) {
    const [c] = r.cosas.de(k),
      l = c.g.map((g) => g.id);
    if (k === 'cara') assert.ok(l.every((id) => BOTIN[id].r > 0));
    for (let i = 0; i < 3; i++) {
      const o = r.oro;
      assert.ok(pide(j, c, c.g[0].x) > 0);
      assert.equal(o - r.oro, Math.round(r.precio(px)));
    }
    assert.ok(!c.viva);
    anda(j, 3);
    for (const id of l) assert.ok(r.n(id) >= 1, id);
  }
});

test('caldero: gasta tres normales y da el raro que enseñaba; primero, aquello de lo que hay menos', () => {
  const j = tienda(),
    r = j.rie,
    [c] = r.cosas.de('ollas');
  da(j, 'jengibre', 4);
  da(j, 'hucha', 1);
  da(j, 'boton', 1);
  const g = c.g[0],
    v = r.vidaM;
  assert.equal(BOTIN[g.id].r, 1);
  j.jug.b.p.set(c.p.x + g.x, c.p.y, c.p.z + 1.6);
  const l = r.cosas.letrero(c);
  assert.match(l.s, /Hucha, Ojo de botón y Galleta de jengibre$/);
  assert.ok(!l.no);
  assert.ok(pide(j, c, g.x) > 0);
  assert.deepEqual([r.n('hucha'), r.n('boton'), r.n('jengibre')], [0, 0, 3]);
  assert.deepEqual(r.R.orden, ['jengibre']);
  cerca(r.vidaM, v - 25);
  anda(j, 3);
  assert.equal(r.n(g.id), 1);
  /* se puede repetir, con otro a la vista */
  assert.ok(c.viva && c.g[0] !== g);
  assert.ok(pide(j, c, g.x) > 0);
  assert.equal(r.n('jengibre'), 0);
  assert.equal(pide(j, c, g.x), 0);
  assert.ok(r.cosas.letrero(c).no);
  assert.ok(r.vida >= 1);
});

test('caldero: cinco raros dan un legendario, y los legendarios no se gastan', () => {
  const j = tienda(),
    r = j.rie,
    [c] = r.cosas.de('ollas'),
    g = c.g[1];
  assert.equal(BOTIN[g.id].r, 2);
  da(j, 'ponche', 4);
  da(j, 'traca', 2);
  assert.equal(pide(j, c, g.x), 0);
  assert.equal(r.n('ponche'), 4, 'si no llega, no gasta nada');
  da(j, 'pluma');
  assert.ok(pide(j, c, g.x) > 0);
  assert.deepEqual([r.n('ponche'), r.n('pluma'), r.n('traca')], [0, 0, 2]);
});

test('la puerta sale al acabar la etapa, lleva a la tienda con las galletas y de ahí a la siguiente', () => {
  let n = 0;
  for (let sem = 0; sem < 12 && !n; sem++) {
    const j = calma(1, sem),
      r = j.rie;
    if (!j.def.puerta) continue;
    n++;
    r.listo();
    const [c] = r.cosas.de('puerta');
    assert.ok(c);
    anda(j, 2);
    const [t] = r.cosas.de('trineo');
    assert.ok(hyp(t.p.x - c.p.x, t.p.z - c.p.z) > 6);
    j.w.campo(j.jug.b.p.x, j.jug.b.p.z);
    r.oro = 77;
    assert.match(r.cosas.letrero(c).s, /77 galletas/);
    patea(j, c.p, 2.2);
    assert.equal(j.fin, 'bien');
    assert.deepEqual([r.R.lugar, r.R.oro, r.R.etapa], ['tienda', 77, 1]);
    const q = new Partida(defDe(r.R), r.R);
    q.monta();
    assert.equal(q.def.tienda, true);
    assert.equal(q.rie.oro, 77);
    q.vivo = true;
    q.rie.sale();
    assert.deepEqual([r.R.lugar, r.R.oro, r.R.etapa], [null, 0, 2]);
    assert.ok(!defDe(r.R).tienda);
  }
  assert.ok(n);
});

test('la tienda sale cuatro de cada diez veces, y nunca falta más de dos etapas seguidas', () => {
  let si = 0;
  const N = 600;
  for (let sem = 0; sem < N; sem++) if (defRiesgo(nuevaRiesgo('media', sem)).puerta) si++;
  assert.ok(Math.abs(si / N - RIE.tienda.sale) < 0.07, `${si / N}`);
  for (let sem = 0; sem < 20; sem++) assert.ok(defRiesgo({ ...nuevaRiesgo('media', sem), sinT: 2 }).puerta);
  const j = calma(1, 5);
  j.rie.hayT = false;
  j.def.puerta = false;
  j.rie.listo();
  assert.equal(j.run.sinT, 1);
});

test('el caldero de las etapas solo hace raros, y se llega a él', () => {
  let n = 0;
  for (let sem = 1; sem < 9 && n < 2; sem++) {
    const j = calma(2, sem),
      [c] = j.rie.cosas.de('caldero');
    if (!c) continue;
    n++;
    assert.equal(c.g.length, 1);
    da(j, 'cafe', 3);
    assert.ok(junto(j, c.p, 1.8));
    assert.ok(patea(j, c.p, 1.8) > 0);
    assert.equal(j.rie.n('cafe'), 0);
  }
  assert.equal(n, 2);
});
