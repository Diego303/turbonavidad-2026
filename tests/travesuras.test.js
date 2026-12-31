/** Lo que se elige antes de salir a Riesgo (travesuras y noches), la vuelta a casa y el cuaderno. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { acaba, alcanza, anda, calma, cerca, da, montaRiesgo, patea } from './ayuda.js';
import { BOTIN, LOCAS_RIE as LOCAS } from '../src/juego/botin.js';
import { COSAS } from '../src/juego/cosas.js';
import { CASA } from '../src/juego/guion.js';
import { ELITE, FRIO, RIE, defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { JEFES } from '../src/actores/jefes.js';
import { NOCHES, REG, TRAVESURAS, limpia } from '../src/juego/travesuras.js';
import { PERSONAJES } from '../src/juego/personajes.js';
import { SECCION, fichas, vista } from '../src/ui/fichas.js';
import { olvidaV, sabe, ve } from '../src/juego/cuaderno.js';
import { v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0),
  con = (...tra) => calma(1, 5, 'media', { tra }),
  noche = (n, etapa = 1) => calma(etapa, 5, 'media', { noche: n }),
  tumba = (m) => {
    m.vida = 1;
    m.cae(DE, 5, 3, 'fuego', 0);
  };

test('cristal: el triple de daño y un cuarto de vida, también al subir de nivel', () => {
  const a = calma().rie,
    b = con('cristal').rie;
  cerca(b.dano, a.dano * 3);
  cerca(b.vidaM, a.vidaM / 4);
  for (const r of [a, b]) {
    r.R.nivel = 6;
    r.stats();
  }
  cerca(b.vidaM, a.vidaM / 4);
  cerca(b.dano, a.dano * 3);
});

test('enjambre: el doble de gente con la mitad de vida; los jefes, enteros', () => {
  const j = con('enjambre'),
    r = j.rie,
    n = calma().rie,
    p = j.jug.b.p;
  cerca(r.nace('pala', p.x + 3, p.z).vidaM, n.nace('pala', 0, 0).vidaM / 2, 1e-3);
  cerca(r.tope, Math.min(REG.enjambre.tope, n.tope * 2), 0.01);
  r.R.t = 3000;
  assert.equal(r.tope, REG.enjambre.tope);
  j.def.jefe = 'capataz';
  r.R.t = 0;
  r.jefe(p.x, p.z);
  assert.ok(r.jefes[0].vidaM >= JEFES.capataz.v);
});

test('enjambre y noches: no se pasa nunca de los cuerpos que hay', () => {
  const j = montaRiesgo(5, 5, 'media', { noche: 8, tra: ['enjambre'] }),
    r = j.rie;
  r.R.t = 2400;
  let max = 0;
  anda(j, 40, (i) => {
    j.inv = 1;
    r.cred = 900;
    if (i % 30 === 0) max = Math.max(max, j.malos.filter((m) => !m.ko).length);
  });
  assert.ok(max > 30, `${max}`);
  assert.ok(j.malos.length <= j.tropa.n);
});

test('solo élites: lo son todos, desde los que ya estaban', () => {
  const j = con('elites'),
    r = j.rie,
    l = j.malos.filter((m) => m.tipo !== 'paje');
  assert.ok(l.length > 5 && l.every((m) => ELITE[m.el]));
  assert.ok(l.every((m) => m.el !== 'turbio'));
  const m = r.nace('tira', j.jug.b.p.x + 4, j.jug.b.p.z);
  assert.ok(m.el);
  cerca(m.vidaM, RIE.vMalo.tira * (1 + 0.36 * (r.nivM - 1)) * REG.elites.vida, 0.1);
});

test('aguinaldo: no hay cofres y quien cae suelta objetos de vez en cuando', () => {
  const j = con('aguinaldo'),
    r = j.rie;
  assert.equal(r.cosas.de('cofre').length + r.cosas.de('cofreG').length, 0);
  assert.ok(r.cosas.de('baliza').length && r.cosas.de('puesto').length);
  let n = 0;
  for (let i = 0; i < 200; i++) {
    const m = r.nace('pala', j.jug.b.p.x + 3, j.jug.b.p.z);
    const a = r.cosas.orbes.length;
    tumba(m);
    n += r.cosas.orbes.length - a;
  }
  assert.ok(n > 200 * REG.aguinaldo.sale * 0.5 && n < 200 * REG.aguinaldo.sale * 1.7, `${n}`);
  assert.ok(calma().rie.cosas.de('cofre').length > 0);
});

test('un solo bando: un único tipo por etapa, y puede venir desde el principio', () => {
  const vistos = new Set();
  for (let e = 1; e < 14; e++) {
    const d = defRiesgo({ ...nuevaRiesgo('media', 9, null, { tra: ['bando'] }), etapa: e });
    assert.equal(d.gente.length, 1);
    assert.deepEqual(d.ronda, d.gente);
    assert.ok(!RIE.apoyo[d.gente[0]], 'los que apoyan no valen solos');
    vistos.add(d.gente[0]);
  }
  assert.ok(vistos.size > 3);
  const j = montaRiesgo(1, 5, 'media', { tra: ['bando'] }),
    r = j.rie,
    [k] = j.def.gente,
    antes = new Set(j.malos);
  r.cred = 300;
  r.tw = 0;
  anda(j, 12, () => (j.inv = 1));
  const l = j.malos.filter((m) => !antes.has(m));
  assert.ok(l.length > 0 && l.every((m) => m.tipo === k));
});

test('rencor: el petardo avisa, daña a Cardo y también a los suyos', () => {
  const j = con('rencor'),
    r = j.rie,
    p = j.jug.b.p,
    a = r.nace('pala', p.x + 0.8, p.z),
    b = r.nace('bruto', p.x + 1.6, p.z);
  for (const m of [a, b]) m.piensa = () => {};
  j.inv = 0;
  tumba(a);
  const v = r.vida,
    w = b.vida;
  anda(j, REG.rencor.av - 0.1);
  assert.ok(r.vida >= v, 'primero avisa');
  anda(j, 0.3);
  assert.ok(r.vida < v && b.vida < w);
});

test('con prisa: el frío corre el doble y pagan el doble', () => {
  const a = calma().rie,
    b = con('prisa').rie;
  a.R.t = b.R.t = 300;
  cerca(b.coef - 1, 2 * (a.coef - 1));
  a.R.t = b.R.t = 0;
  a.oro = b.oro = 0;
  a.gana(20, 0);
  b.gana(20, 0);
  assert.equal(b.oro, 2 * a.oro);
});

test('a la carta: el cofre se abre, enseña tres distintos y se lleva uno sin volver a pagar', () => {
  const j = con('carta'),
    r = j.rie,
    c = r.cosas.de('cofre')[0],
    px = r.cosas.coste(c);
  r.oro = px;
  assert.ok(patea(j, c.p, 1.8) > 0);
  assert.equal(r.oro, 0);
  assert.ok(c.viva && c.g.length === 3);
  assert.equal(new Set(c.g.map((g) => g.id)).size, 3);
  assert.equal(r.cosas.coste(c), 0);
  assert.equal(r.R.cofres, 1);
  let abre = 0;
  r.ef.abre = () => abre++;
  const g = r.cosas.elige(c);
  assert.ok(r.cosas.letrero(c).n.startsWith(BOTIN[g.id].n));
  const d = v3(c.p.x - j.jug.b.p.x, 0, c.p.z - j.jug.b.p.z).normalize();
  r.cosas.patea(d, new Set());
  assert.ok(!c.viva);
  assert.equal(abre, 0, 'las bengalas ya han saltado al abrirlo');
  assert.deepEqual(
    r.cosas.orbes.map((o) => o.id),
    [g.id],
  );
  /* sin la travesura, como siempre */
  const k = calma(),
    q = k.rie.cosas.de('cofre')[0];
  k.rie.oro = 999;
  patea(k, q.p, 1.8);
  assert.ok(!q.viva && k.rie.cosas.orbes.length === 1);
});

test('las travesuras se pueden juntar todas y la partida anda', () => {
  const tra = Object.keys(TRAVESURAS),
    j = montaRiesgo(2, 5, 'dura', { tra });
  assert.deepEqual(j.run.tra, tra);
  assert.deepEqual(limpia(['carta', 'x', 'carta', 'cristal']), ['cristal', 'carta']);
  assert.deepEqual(limpia('nada'), []);
  anda(j, 20, () => (j.inv = 1));
  assert.ok(Number.isFinite(j.rie.vida) && Number.isFinite(j.rie.coef));
  assert.equal(tra.length, 8);
});

test('las ocho noches se suman, y todas son en Ventisca', () => {
  assert.equal(NOCHES.length, 8);
  const N = REG.noche,
    r = Array.from({ length: 9 }, (_, n) => {
      const j = noche(n);
      j.rie.R.dif = 'dura';
      return j.rie;
    }),
    b = { k: 'baliza' };
  assert.equal(nuevaRiesgo('suave', 1, null, { noche: 3 }).dif, 'dura');
  r.forEach((q, n) => {
    cerca(q.vida / q.vidaM, n >= 1 ? N.vida : 1);
    cerca(q.abarca(b), RIE.cupulaR * (n >= 2 ? N.cupula : 1));
    cerca(q.precio(), r[0].precio() * (n >= 3 ? N.caro : 1), 1e-3);
    q.vida = q.vidaM * 0.2;
    const v = q.vida;
    q.cura(10);
    cerca(q.vida - v, n >= 5 ? 5 : 10);
    q.oro = 0;
    q.gana(100, 0);
    cerca(q.oro, n >= 6 ? 75 : 100, 1.1);
    q.paso(1 / 120);
    assert.equal(
      q.J.malos.every((m) => m.kv === (n >= 4 ? N.corre : 1)),
      true,
    );
    cerca(q.J.dif.cad, (1.15 - 0.05 * q.coef) * (n >= 7 ? N.cad : 1), 1e-6);
    q.R.t = 0;
    cerca(q.tope - r[0].tope, Math.max(0, n - 4), 0.05);
  });
});

test('octava noche: cada golpe quita vida máxima, con suelo, y al cambiar de etapa vuelve', () => {
  const j = noche(8),
    r = j.rie,
    m = r.nace('pala', j.jug.b.p.x + 2, j.jug.b.p.z),
    V = r.vidaM;
  r.vida = V;
  j.inv = 0;
  j.pupa(1, m.b.p, m);
  assert.ok(r.vidaM < V && r.vida <= r.vidaM);
  da(j, 'jengibre');
  assert.ok(r.vidaM < V + 25, 'un objeto no devuelve lo perdido');
  for (let i = 0; i < 60; i++) {
    r.vida = r.vidaM;
    j.inv = 0;
    j.pupa(1, m.b.p, m);
  }
  cerca(r.vidaM, r.vidaT * REG.noche.minimo, 0.01);
  assert.ok(montaRiesgo(2, 5, 'dura', { noche: 8 }).rie.vidaM >= V);
});

test('más enemigos a la vez en los cuatro últimos tramos del frío', () => {
  const r = calma().rie,
    en = (k) => {
      r.R.t = ((k - 1) / RIE.minuto) * 60 + 0.01;
      return r.tope;
    };
  assert.equal(RIE.tope, 20);
  assert.equal(en(4.5) <= 20, true);
  RIE.topes.forEach(([c, n], i) => {
    assert.equal(c, FRIO[4 + i][0], 'cada escalón, en su tramo');
    assert.equal(n, 22 + 2 * i);
    /* al principio del tramo puede no llegar aún: lo da el coeficiente */
    assert.ok(en(c * 1.3) <= n + (i < 3 ? 2 : 0) && en(c * 1.3) > n - 2);
  });
});

/** Deja la etapa de Krampus ganada. */
const ganada = (sem, etapa = 5, mas) => {
  const j = calma(etapa, sem, 'media', mas),
    r = j.rie;
  r.jefe(j.jug.b.p.x + 4, j.jug.b.p.z);
  r.fase = 'jefe';
  for (const m of [...r.jefes]) acaba(m);
  assert.equal(r.fase, 'listo');
  return { j, r };
};

test('al caer Krampus sale la chimenea: siempre cabe, se llega y no estorba al trineo', () => {
  for (const [sem, e] of [
    [5, 5],
    [77, 5],
    [321, 10],
    [9, 15],
    [1234, 5],
    [42, 10],
  ]) {
    const { j, r } = ganada(sem, e),
      [c] = r.cosas.de('casa');
    assert.ok(c, `semilla ${sem}`);
    assert.ok(r.hayC);
    anda(j, 1.6, () => (j.inv = 1));
    const [t] = r.cosas.de('trineo');
    assert.ok(Math.hypot(c.p.x - t.p.x, c.p.z - t.p.z) > 5);
    const va = alcanza(j.w, j.jug.b.p.x, j.jug.b.p.z),
      f = (q, d) => Array.from({ length: 16 }, (_, i) => va(q.x + Math.cos(i / 2.5) * d, q.z + Math.sin(i / 2.5) * d)).some(Boolean);
    assert.ok(f(c.p, 2) && f(t.p, 2.2));
    assert.equal(r.guia().length, 2);
  }
  /* en las demás etapas, no */
  const j = calma(1, 5),
    r = j.rie;
  r.jefe(j.jug.b.p.x + 4, j.jug.b.p.z);
  r.fase = 'jefe';
  for (const m of [...r.jefes]) acaba(m);
  assert.equal(r.cosas.de('casa').length, 0);
});

test('volver a casa pide dos patadas, gana la partida y tiene su escena; el trineo sigue', () => {
  let { j, r } = ganada(5);
  const [c] = r.cosas.de('casa');
  assert.match(r.cosas.letrero(c).s, /volver a casa/);
  assert.equal(patea(j, c.p, 2.2), 0);
  assert.match(r.cosas.letrero(c).s, /Se acaba la partida/);
  patea(j, c.p, 2.2);
  assert.ok(!j.fin, 'una ráfaga de patadas no la acaba');
  anda(j, 7, () => (j.inv = 1));
  assert.match(r.cosas.letrero(c).s, /volver a casa/, 'si no se confirma, se olvida');
  patea(j, c.p, 2.2);
  anda(j, 0.7, () => (j.inv = 1));
  patea(j, c.p, 2.2);
  assert.equal(j.fin, 'bien');
  assert.ok(r.R.casa);
  assert.ok(CASA.includes(j.def.vozFin) && j.def.vozFin !== CASA.at(-1));
  assert.equal(r.R.etapa, 5, 'no se pasa de etapa');
  ({ j, r } = ganada(5));
  anda(j, 1.6, () => (j.inv = 1));
  patea(j, r.cosas.de('trineo')[0].p, 2.4);
  assert.ok(!r.R.casa && r.R.etapa === 6);
  ({ j, r } = ganada(5, 5, { noche: 8 }));
  r.aCasa(r.cosas.de('casa')[0]);
  assert.equal(j.def.vozFin, CASA.at(-1), 'las ocho noches tienen su despedida');
  for (const l of CASA) for (const [q, s] of l) assert.ok(['Cardo', 'Krampus', 'Noel'].includes(q) && s.length < 60);
});

test('cuaderno: se apunta lo que se coge, lo que se acerca y el jefe que viene', () => {
  olvidaV();
  const j = calma(),
    r = j.rie,
    p = j.jug.b.p;
  assert.ok(!sabe('o.cafe'));
  da(j, 'cafe');
  assert.ok(sabe('o.cafe') && !ve('o.cafe'));
  j.malos.length = 0;
  r.nace('bruto', p.x + 4, p.z, 'dorado').piensa = () => {};
  const f = r.nace('falso', p.x + 6, p.z);
  f.duerme = true;
  f.piensa = () => {};
  anda(j, 0.7);
  assert.ok(sabe('e.bruto') && sabe('l.dorado'));
  assert.ok(!sabe('e.falso'), 'el falso, cuando se descubra');
  j.def.jefe = 'tren';
  r.jefe(p.x, p.z);
  assert.ok(sabe('j.tren') && !sabe('j.tio'));
});

test('cuaderno: jugar con alguien enseña todo lo suyo, y nada de los demás', () => {
  olvidaV();
  const l = SECCION.personajes.l();
  assert.equal(l.filter(vista).length, 0);
  calma(1, 5, 'media', { per: 'skup' });
  assert.deepEqual(
    l.filter(vista).map((f) => f.n),
    ['Skup', 'Veneno', 'Charco'],
  );
});

test('el cuaderno tiene ficha de todo, con dibujo y texto', () => {
  const l = fichas(),
    k = new Set(l.map((f) => f.k));
  assert.equal(k.size, l.length);
  for (const q of [
    ...Object.keys(BOTIN).map((x) => 'o.' + x),
    ...LOCAS.map((x) => 'o.' + x),
    ...Object.keys(RIE.coste).map((x) => 'e.' + x),
    'e.falso',
    'e.vigia',
    ...Object.keys(ELITE).map((x) => 'l.' + x),
    ...Object.keys(JEFES).map((x) => 'j.' + x),
    ...Object.keys(PERSONAJES).map((x) => 'h.' + x),
  ])
    assert.ok(k.has(q), q);
  for (const f of l) assert.ok(f.n && f.d && f.g && /^<(svg|img)/.test(f.i) && !/undefined/.test(f.i + f.d + f.g + f.c), f.k);
  assert.ok(COSAS.casa);
});
