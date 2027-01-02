/** Personajes de Riesgo de Nieve: lo que comparten todos y lo propio de cada uno. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONAJES } from '../src/juego/personajes.js';
import { HISTORIAS } from '../src/juego/historias.js';
import { RETRATOS } from '../src/ui/retratos.js';
import { GESTOS } from '../src/actores/gestos.js';
import { Escaparate } from '../src/ui/escaparate.js';
import { Cuerpo } from '../src/actores/cuerpo.js';
import { RIE, nuevaRiesgo } from '../src/juego/riesgo.js';
import { EFE } from '../src/juego/efectos.js';
import { FUENTE } from '../src/juego/cuenta.js';
import { HEROES } from '../src/actores/trajes-heroes.js';
import { JUEGO } from '../src/actores/miembros.js';
import { FORMAS, TRAJE } from '../src/actores/trajes.js';
import '../src/actores/rig.js';
import { CHAPU } from '../src/juego/heroes/chapucero.js';
import { BOTIN } from '../src/juego/botin.js';
import { usaLoc } from '../src/juego/locuras.js';
import { v3 } from '../src/nucleo/util.js';
import { anda, calma, cerca, conAzar, da, patea, saco } from './ayuda.js';

const TODOS = Object.keys(PERSONAJES);
/** Una etapa tranquila con el personaje que se pida. */
const con = (per, etapa = 1, sem = 5) => calma(etapa, sem, 'media', { per });

test('lo que cada uno pone en el marcador no lo esconde', () => {
  /* con el cartel de nivel (`.car`) a la vista, el marcador desaparece */
  for (const k of TODOS) assert.doesNotMatch(con(k).per.verB(), /class="[^"]*\bcar\b/, k);
});

test('cada personaje tiene ficha, cuatro habilidades y cuerpo propio', () => {
  for (const k of TODOS) {
    const p = PERSONAJES[k];
    for (const c of ['n', 'de', 'f', 'juego', 'col']) assert.ok(p[c]?.length > 2, `${k}: falta ${c}`);
    assert.deepEqual(Object.keys(p.hab), ['b0', 'pata', 'gancho', 'lento'], k);
    for (const h of Object.values(p.hab)) {
      assert.ok(h.n && h.b.length <= 9 && h.i.includes('<'), `${k}: ${h.n}`);
      assert.ok(h.d.length <= 140, `${k}: ${h.n} se alarga`);
    }
    assert.ok(HEROES.has(k) && TRAJE[k] && FORMAS[k] && JUEGO[k], k);
    assert.ok(FUENTE[p.golpe.de], `${k}: su golpe no sale en la cuenta`);
  }
  assert.equal(nuevaRiesgo('media', 1).per, 'cardo');
  assert.equal(nuevaRiesgo('media', 1, null, { per: 'toString' }).per, 'cardo', 'uno que no existe');
});

test('cada uno sale con sus números', () => {
  for (const k of TODOS) {
    const r = con(k).rie,
      n = PERSONAJES[k].num;
    assert.equal(r.vidaM, n.vida ?? RIE.vida, k);
    assert.equal(r.dano, n.dano ?? RIE.dano, k);
    r.R.nivel = 4;
    r.stats();
    cerca(r.vidaM, (n.vida ?? RIE.vida) + 3 * (n.vidaNiv ?? RIE.vidaNiv));
    cerca(r.dano, (n.dano ?? RIE.dano) + 3 * (n.danoNiv ?? RIE.danoNiv));
  }
});

test('el golpe de cerca de cualquiera abre, enciende, tumba al vigía y devuelve las brasas', () => {
  for (const k of TODOS) {
    const j = con(k),
      r = j.rie,
      c = r.cosas.de('cofre')[0];
    r.oro = 999;
    patea(j, c.p, 1.4);
    assert.ok(c.ab || c.fuera || c.gas, `${k}: no abre el cofre`);
    const b = { k: 'brasa', p: v3(j.jug.b.p.x, j.jug.b.p.y + 1, j.jug.b.p.z + 1.2), v: v3(0, 0, -15), t: 0, n: 0 };
    j.balas.push(b);
    j.pataH = new Set();
    j.pataHaz(v3(0, 0, 1));
    assert.ok(b.v.z > 0, `${k}: no devuelve la brasa`);
    const [z] = r.cosas.de('baliza');
    patea(j, z.p, 2);
    assert.ok(r.cen, `${k}: no enciende la baliza`);
  }
});

test('los golpes en área activan los objetos la mitad', () => {
  const j = con('cardo'),
    r = j.rie,
    m = saco(j, 6, 0);
  da(j, 'ponche', 4);
  const cura = (como) => {
    r.vida = 10;
    m.toca = 0;
    m.roz = {};
    conAzar(0.99, () => m.cae(v3(1, 0, 0), 1, 1, como, 0));
    return r.vida - 10;
  };
  cerca(cura('baston'), 4 * EFE.ponche);
  cerca(cura('boom'), 2 * EFE.ponche);
});

test('historias: la de Cardo se juega; las demás esperan', () => {
  assert.deepEqual(
    Object.entries(HISTORIAS)
      .filter(([, h]) => h.niveles)
      .map(([k]) => k),
    ['cardo'],
  );
  for (const h of Object.values(HISTORIAS)) assert.ok(h.n && h.per);
});

test('elegir a cada personaje: se puede dibujar desde el primer fotograma, antes de que se mueva', () => {
  const J = calma(),
    e = new Escaparate(J);
  for (const k of [...TODOS, ...TODOS.toReversed()]) {
    e.pon(k);
    const [c] = J.extras;
    assert.ok(c.j[2].distanceTo(e.p) < 12, `${k} no está en la peana`);
    J.tropa.z();
    J.tropa.dibuja(c);
    for (const p of c.visto || []) assert.ok(Number.isFinite(p.x + p.y + p.z), k);
  }
  /* y cualquiera recién creado, sin postura ninguna */
  for (const k of TODOS) J.tropa.dibuja(new Cuerpo({ jug: 1, tipo: k, esc: 1 }));
});

test('cada personaje tiene retrato y gesto en el escaparate', () => {
  for (const k of TODOS) {
    assert.ok(RETRATOS[PERSONAJES[k].n], `${k}: sin retrato`);
    assert.equal(typeof GESTOS[k], 'function', k);
    assert.equal(PERSONAJES[k].pip.length, 4);
    /* posarlo no puede dar números raros en ningún momento */
    const c = new Cuerpo({ jug: 1, tipo: k, esc: 1 });
    for (let t = -0.4; t < 14; t += 0.05) {
      c.at = c.pata = 0;
      GESTOS[k](c, t, 0.05);
      c.posa(0.05, null);
      for (const p of c.j) assert.ok(Number.isFinite(p.x + p.y + p.z), `${k} a los ${t.toFixed(2)} s`);
    }
  }
});

/** Martillea entero. `tino`: con otra Q en el último martillazo. */
const monta = (j, azar, tino) =>
  conAzar(azar, () => {
    j.per.especial();
    if (tino !== undefined) {
      anda(j, tino);
      j.per.especial();
    }
    anda(j, CHAPU.t + CHAPU.sube + 0.05);
  });
const lleva = (r) => Object.values(r.R.inv).reduce((a, b) => a + b, 0);

test('Chapuza: el primero de la etapa se queda, los demás se rompen, y se recarga con bajas', () => {
  const j = con('cardo'),
    r = j.rie;
  const antes = j.jug.b.p.clone();
  monta(j, 0.5);
  assert.equal(lleva(r), 1);
  assert.equal(r.R.prest.length, 0);
  assert.ok(antes.distanceTo(j.jug.b.p) < 0.3, 'se para a martillear');
  /* sin bajas no hay otra */
  monta(j, 0.5);
  assert.equal(lleva(r), 1);
  for (let i = 0; i < CHAPU.bajas; i++) j.per.baja();
  monta(j, 0.7);
  assert.equal(lleva(r), 2);
  assert.equal(r.R.prest.length, 1);
  const id = r.R.prest[0].id;
  assert.equal(r.fijo(id), r.n(id) - 1);
  anda(j, CHAPU.dura - 1);
  assert.equal(lleva(r), 2);
  anda(j, 1.2);
  assert.equal(lleva(r), 1);
  assert.equal(r.R.prest.length, 0);
});

test('Chapuza: otra Q en el último martillazo sube una rareza; a destiempo, no', () => {
  const sale = (tino) => {
    const j = con('cardo');
    monta(j, 0.5, tino);
    return BOTIN[j.rie.R.orden[0]].r;
  };
  assert.equal(sale(), 0);
  assert.equal(sale(CHAPU.golpes[2]), 1);
  assert.equal(sale(0.2), 0);
});

test('lo prestado no vale para el caldero ni se lo lleva Krampus', () => {
  const j = con('cardo'),
    r = j.rie;
  r.presta('polvoron', 20);
  assert.equal(r.fijo('polvoron'), 0);
  const m = saco(j, 5, 0);
  r.roba(m);
  assert.ok(!m.saco?.length);
  da(j, 'polvoron');
  r.quita('polvoron', 1, true);
  assert.equal(r.R.prest.length, 1);
  r.quita('polvoron');
  assert.equal(r.R.prest.length + r.n('polvoron'), 0);
});

test('el tiempo lento de Riesgo es una habilidad de la X', () => {
  const j = con('cardo');
  j.jug.alterna();
  assert.ok(!j.jug.lento);
  da(j, 'reloj');
  assert.ok(usaLoc(j, v3(0, 0, 1)));
  assert.ok(j.jug.lento);
  for (let i = 0; i < 200; i++) j.jug.reloj(1 / 60);
  assert.ok(!j.jug.lento, 'a los tres segundos se acaba');
  anda(j, 0.1);
  assert.equal(j.jug.lt, 0);
  assert.ok(j.locCd > 15);
});
