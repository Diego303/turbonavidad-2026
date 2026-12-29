/** Objetos, tienda y habilidad fija de Riesgo de Nieve. Números de `docs/MODOS.md`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTIN, LOCAS, sacaBotin } from '../src/juego/botin.js';
import { AZAR, SUERTE } from '../src/juego/cosas.js';
import { LOCURAS, usaLoc } from '../src/juego/locuras.js';
import { RIE } from '../src/juego/riesgo.js';
import { JUG } from '../src/actores/jugador.js';
import { rng, v3 } from '../src/nucleo/util.js';
import { montaRiesgo } from './ayuda.js';

const DE = v3(0, 0, 1),
  cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} no es ${b}`);
/** Etapa tranquila: nadie llega, nadie piensa y Cardo no recibe si no se pide. */
const calma = (etapa = 1, sem = 5) => {
  const j = montaRiesgo(etapa, sem);
  j.rie.director = () => {};
  for (const m of j.malos) m.piensa = () => {};
  return j;
};
const anda = (j, s, f) => {
  for (let i = 0; i < s * 120; i++) {
    f?.(i);
    j.paso(1 / 120, 1 / 120);
  }
};
const da = (j, k, n = 1) => {
  for (let i = 0; i < n; i++) j.rie.coge(k);
};
/** Un enemigo quieto, con vida de sobra, a `x`, `z` metros de Cardo. */
const saco = (j, x, z, tipo = 'bruto') => {
  const p = j.jug.b.p,
    m = j.rie.nace(tipo, p.x + x, p.z + z);
  m.piensa = () => {};
  m.vida = m.vidaM = 5000;
  return m;
};
/** Con el azar fijo: `v` es lo que devuelve siempre. */
const conAzar = (v, f) => {
  const a = Math.random;
  Math.random = () => v;
  try {
    return f();
  } finally {
    Math.random = a;
  }
};
const golpea = (m, como = 'puño') => m.cae(DE, 1, 1, como, 0);
/** Lleva a Cardo junto a algo y le da una patada de verdad. */
const patea = (j, q, d = 1.6) => {
  const p = j.jug.b.p;
  for (let a = 0; a < 24; a++) {
    const x = q.x + Math.cos(a / 3.8) * d,
      z = q.z + Math.sin(a / 3.8) * d;
    if (!j.w.libre(x, z, 0.4)) continue;
    p.set(x, j.w.h(x, z), z);
    j.pataH = new Set();
    return j.pataHaz(v3(q.x - x, 0, q.z - z).normalize());
  }
  assert.fail('no hay sitio al lado');
};

test('son 25: doce normales, ocho raros y cinco legendarios, con nombre, texto e icono', () => {
  const l = Object.values(BOTIN);
  assert.deepEqual(
    [0, 1, 2].map((r) => l.filter((b) => b.r === r).length),
    [12, 8, 5],
  );
  for (const b of l) assert.ok(b.n && b.d && b.s && b.i.startsWith('<'));
});

test('el reparto respeta las probabilidades', () => {
  const r = rng(9),
    N = 20000,
    c = [0, 0, 0];
  for (let i = 0; i < N; i++) c[BOTIN[sacaBotin(r, SUERTE.cofre)].r]++;
  cerca(c[1] / N, 0.2, 0.015);
  cerca(c[2] / N, 0.01, 0.004);
  for (let i = 0; i < 50; i++) assert.equal(BOTIN[sacaBotin(r, SUERTE.krampus)].r, 2);
});

test('objetos que cambian números fijos', () => {
  const j = calma(),
    r = j.rie,
    v = r.vidaM,
    d = r.dano;
  r.vida = 50;
  da(j, 'jengibre', 2);
  assert.equal(r.vidaM, v + 50);
  assert.equal(r.vida, 100);
  da(j, 'polvoron', 3);
  cerca(r.dano, d * 1.3);
  da(j, 'boton', 2);
  cerca(r.crit, 0.23);
  da(j, 'baston', 2);
  assert.equal(j.bastM, RIE.bastones + 2);
  assert.equal(j.bast, RIE.bastones + 2);
  da(j, 'arena');
  assert.equal(j.jug.ltM, JUG.lentoT + 1);
  da(j, 'elastico', 2);
  cerca(j.kGan, 0.5625);
  da(j, 'zapas');
  da(j, 'cafe', 2);
  anda(j, 0.05);
  cerca(j.kVel, 1.12);
  cerca(j.kCad, 1.3);
  cerca(j.vuelve, RIE.vuelve / 1.3);
  r.oro = 0;
  da(j, 'hucha', 2);
  r.R.t = 0;
  r.gana(100, 0);
  assert.equal(r.oro, 130);
});

test('caldo: solo si llevas cinco segundos sin que te peguen', () => {
  const j = calma(),
    r = j.rie;
  da(j, 'caldo', 2);
  r.vida = 20;
  r.tD = 0;
  anda(j, 1);
  cerca(r.vida, 20 + RIE.regen, 0.05);
  r.tD = 6;
  anda(j, 1);
  cerca(r.vida, 20 + 2 * RIE.regen + 8, 0.1);
});

test('lo que quita daño: tirita y cazuela; y el roscón devuelve a la vida una vez', () => {
  const j = calma(),
    r = j.rie,
    p = j.jug.b.p.clone(),
    m = saco(j, 4, 0),
    pega = (azar) =>
      conAzar(azar, () => {
        const v = r.vida;
        j.inv = 0;
        j.pupa(1, p, m);
        return v - r.vida;
      });
  r.vida = 90;
  const d = pega(0.99);
  assert.ok(d > 10);
  da(j, 'cazuela', 2);
  r.vida = 90;
  cerca(pega(0.99), d - 8);
  da(j, 'cazuela', 40);
  r.vida = 90;
  assert.equal(pega(0.99), 1, 'siempre duele algo');
  r.R.inv.cazuela = 0;
  da(j, 'tirita');
  assert.equal(pega(0.1), 0);
  assert.ok(pega(0.2) > 0);
  da(j, 'rosco');
  r.vida = 1;
  assert.ok(pega(0.99) < 0);
  assert.equal(r.vida, r.vidaM);
  assert.equal(r.n('rosco'), 0);
  assert.ok(!j.fin && j.inv > 2);
  r.vida = 1;
  pega(0.99);
  assert.equal(j.fin, 'mal');
});

test('lo que salta al golpear: ponche, cerilla, espumillón, villancico y cohete', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 2, 0),
    v = saco(j, 4, 0),
    w = saco(j, 6, 0);
  for (const q of j.malos) if (![m, v, w].includes(q)) q.ko = true;
  r.vida = 50;
  da(j, 'ponche', 2);
  conAzar(0.99, () => golpea(m));
  assert.equal(r.vida, 54);
  /* fuego: sigue quitando vida solo */
  da(j, 'cerilla');
  conAzar(0.1, () => golpea(m));
  assert.ok(m.que);
  const a = m.vida;
  anda(j, 3.2);
  cerca(a - m.vida, r.dano * 0.55 * 6, 0.5);
  assert.equal(m.que, null);
  da(j, 'espumillon');
  conAzar(0.05, () => golpea(m));
  assert.ok(m.atur >= 1.2);
  m.que = null;
  r.R.inv = { villancico: 1 };
  const [b, c] = [v.vida, w.vida];
  conAzar(0.2, () => golpea(m));
  cerca(b - v.vida, r.dano * 0.8);
  cerca(c - w.vida, r.dano * 0.8);
  r.R.inv = { cohete: 1 };
  conAzar(0.1, () => golpea(m));
  assert.equal(r.ef.co.length, 1);
  const e = m.vida;
  anda(j, 3);
  assert.equal(r.ef.co.length, 0);
  cerca(e - m.vida, r.dano * 3);
});

test('explosiones: traca una por patada, carbón al caer y estrella con los críticos', () => {
  const j = calma(),
    r = j.rie,
    l = [saco(j, 1, 0), saco(j, 1, 1), saco(j, 1, -1)];
  for (const q of j.malos) if (!l.includes(q)) q.ko = true;
  r.R.inv = { traca: 1 };
  j.pataH = new Set();
  const a = l.map((m) => m.vida);
  conAzar(0.99, () => l.forEach((m) => golpea(m, 'patada')));
  anda(j, 0.1);
  l.forEach((m, i) => cerca(a[i] - m.vida, r.dano * (RIE.golpe.patada + 3), 0.01));
  /* el carbón de uno pilla a los demás */
  r.R.inv = { carbon: 1 };
  const t = saco(j, 1, 0.3, 'tira'),
    b = l[0].vida;
  t.vida = 1;
  conAzar(0.99, () => golpea(t));
  assert.ok(t.ko);
  anda(j, 0.3);
  cerca(b - l[0].vida, r.dano * 2.5, 0.01);
  r.R.inv = { estrella: 1 };
  r.crit = 1;
  const c = l[1].vida;
  golpea(l[1]);
  assert.equal(r.ef.ast.length, 1);
  r.crit = 0;
  anda(j, 0.6);
  cerca(c - l[1].vida, r.dano * (RIE.golpe['puño'] * 2 + 6), 0.01);
});

test('subidón de azúcar: tras una baja, más velocidad y ataque durante cuatro segundos', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 2, 0, 'tira');
  da(j, 'azucar');
  m.vida = 1;
  golpea(m);
  anda(j, 0.1);
  cerca(j.kVel, 1.3);
  cerca(j.kCad, 1.3);
  anda(j, 4);
  assert.equal(j.kVel, 1);
  assert.ok(r.ef.az <= 0);
});

test('pluma: una finta seguida más, y se recupera', () => {
  const j = calma(),
    g = j.jug,
    f = () => g.finta(1, 0, DE);
  assert.ok(f());
  g.dash = 0;
  assert.ok(!f(), 'sin pluma no hay segunda');
  g.fd = 0;
  da(j, 'pluma');
  g.fx = 1;
  assert.ok(f());
  g.dash = 0;
  assert.ok(f());
  g.dash = 0;
  assert.ok(!f());
  anda(j, 1.5);
  assert.equal(g.fx, 1);
});

test('cuerda elástica: enganchar hace daño, también a quien no se puede traer', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 5, 0),
    v = m.vida,
    o = v3(j.jug.b.p.x, j.jug.b.p.y + 1, j.jug.b.p.z);
  da(j, 'elastico');
  j.gancho.q = { t: 'malo', o: m, pesa: true, p: () => m.ojo(v3()) };
  j.gancho.tp.copy(m.b.p);
  j.gancho.agarra(o);
  cerca(v - m.vida, r.dano * 2);
});

test('ayudantes: siguen a Cardo y disparan solos', () => {
  const j = calma(),
    r = j.rie,
    m = saco(j, 6, 0);
  m.los = true;
  da(j, 'becario', 9);
  const v = m.vida;
  anda(j, 3, () => (m.los = true));
  assert.equal(r.ef.bec.length, 7, 'los que se ven tienen tope');
  assert.ok(m.vida < v);
  for (const q of r.ef.bec) assert.ok(q.p.distanceTo(j.jug.b.p) < 3);
});

test('cofre: cobra lo que marca, suelta lo suyo y llega solo a Cardo', () => {
  const j = calma(),
    r = j.rie,
    c = r.cosas.de('cofre')[0];
  r.R.t = 0;
  r.oro = RIE.cofre - 1;
  assert.equal(patea(j, c.p), 0);
  assert.ok(c.viva, 'sin galletas no se abre');
  assert.ok(r.cosas.letrero(c).no);
  r.oro = 40;
  assert.ok(patea(j, c.p) > 0);
  assert.equal(r.oro, 15);
  assert.ok(!c.viva);
  anda(j, 3);
  assert.equal(r.n(c.da), 1);
  assert.equal(r.cosas.orbes.length, 0);
  /* cuanto más frío, más caro */
  const a = r.precio();
  r.R.t = 600;
  assert.ok(r.precio() > a * 2);
});

test('tenderete: se elige uno de los tres y se acaban los otros', () => {
  const j = calma(),
    r = j.rie,
    c = r.cosas.de('puesto')[0],
    p = j.jug.b.p;
  r.oro = 999;
  for (const [x, i] of [
    [-1.4, 0],
    [0, 1],
    [1.4, 2],
  ]) {
    p.set(c.p.x + x, c.p.y, c.p.z + 1.5);
    assert.equal(r.cosas.elige(c), c.g[i]);
  }
  assert.match(r.cosas.letrero(c).n, new RegExp(BOTIN[c.g[2].id].n));
  j.pataH = new Set();
  assert.ok(j.pataHaz(v3(0, 0, -1)) > 0);
  anda(j, 3);
  assert.equal(r.n(c.g[2].id), 1);
  assert.equal(r.R.orden.length, 1);
});

test('altar de la suerte: cada intento sube, y con dos aciertos se acaba', () => {
  const j = calma(),
    r = j.rie,
    c = r.cosas.de('azar')[0];
  r.R.t = 0;
  assert.equal(r.cosas.coste(c), 18);
  let n = 0;
  while (c.viva && n < 60) {
    r.oro = 1e9;
    patea(j, c.p);
    n++;
    if (n === 1) assert.equal(r.cosas.coste(c), c.viva ? Math.round(18 * AZAR.sube) : r.cosas.coste(c));
  }
  assert.equal(c.aci, 2);
  assert.ok(n >= 2);
});

test('altar del desafío: cinco a la vez, y paga cuando caen todos', () => {
  const j = calma(),
    r = j.rie,
    c = r.cosas.de('reto')[0],
    antes = new Set(j.malos);
  r.oro = 0;
  patea(j, c.p);
  const l = j.malos.filter((m) => !antes.has(m));
  assert.equal(l.length, 5);
  assert.equal(r.oro, 0);
  l.forEach((m, i) => {
    m.vida = 1;
    const o = r.oro;
    golpea(m);
    if (i === 4) assert.ok(r.oro - o >= RIE.desafio);
    else assert.ok(r.oro - o < RIE.desafio);
  });
});

test('tarro: entre cinco y diez galletas, y desaparece', () => {
  const j = calma(),
    r = j.rie;
  for (const c of r.cosas.de('tarro')) {
    r.oro = 0;
    r.R.t = 0;
    patea(j, c.p, 1);
    assert.ok(r.oro >= 5 && r.oro <= 10, `${r.oro} galletas`);
    assert.ok(!c.viva && !c.m.visible);
  }
});

test('misma semilla: los cofres llevan lo mismo, se abran en el orden que se abran', () => {
  const l = [calma(3, 77), calma(3, 77)].map((j) => [j.rie.premio, ...j.rie.cosas.l.map((c) => [c.k, c.da, c.g?.map((g) => g.id)])]);
  assert.deepEqual(l[0], l[1]);
  assert.notDeepEqual(l[0], [calma(3, 78).rie.premio, ...calma(3, 78).rie.cosas.l.map((c) => [c.k, c.da, c.g?.map((g) => g.id)])]);
});

test('saco de locuras: la habilidad se queda en la X y pasa de etapa; cambiarla pide una patada', () => {
  const j = calma(),
    r = j.rie,
    c = r.cosas.de('equipo')[0];
  r.oro = 999;
  assert.equal(j.loc, null);
  patea(j, c.p);
  anda(j, 2, () => {
    const o = r.cosas.orbes[0];
    if (o?.q) j.jug.b.p.set(o.p.x, j.w.h(o.p.x, o.p.z), o.p.z);
  });
  assert.ok(LOCAS.includes(r.R.equipo));
  assert.equal(j.locId, r.R.equipo);
  /* con una en la X, pasar por encima de otra no la cambia */
  const a = r.R.equipo,
    b = LOCAS.find((k) => k !== a),
    p = j.jug.b.p;
  j.locCd = 9;
  const o = r.cosas.suelta(b, p.clone());
  anda(j, 1.5, () => p.set(o.p.x, j.w.h(o.p.x, o.p.z), o.p.z));
  assert.equal(r.R.equipo, a);
  p.x -= 0.8;
  j.pataH = new Set();
  j.pataHaz(v3(1, 0, 0));
  assert.equal(r.R.equipo, b);
  assert.equal(j.locId, b);
  /* la otra queda en el suelo, con la recarga que le faltaba */
  const q = r.cosas.orbes[0];
  assert.equal(q.id, a);
  assert.ok(q.cd > 6);
  assert.equal(j.locCd, 0);
});

test('en Riesgo cada habilidad dura y recarga lo suyo; el saco sin fondo lo parte por la mitad', () => {
  for (const k of LOCAS) {
    const j = calma(),
      r = j.rie,
      D = LOCURAS[k];
    da(j, k);
    j.pupa = () => {};
    const m = saco(j, 0, 5, 'tira');
    assert.ok(usaLoc(j, DE), k);
    cerca(j.locCd, D.cdR, 0.01);
    if (!D.dur) continue;
    let t = 0;
    anda(j, D.dur + 2, () => (t += j.loc.activa() ? 1 / 120 : 0));
    assert.ok(t <= D.dur + 0.1, `${k} ha durado ${t.toFixed(1)}`);
    assert.ok(!j.loc.activa() && !m.preso, k);
    assert.ok(j.locCd > 0 && j.locCd <= D.cdR);
    j.locCd = 0;
    da(j, 'saco', 2);
    cerca(r.recarga, D.cdR / 4);
  }
});

test('al irse en el trineo se lleva lo que quedaba por el suelo', () => {
  const j = calma(),
    r = j.rie;
  r.cosas.suelta('rosco', v3(20, 0, 20));
  r.sale();
  assert.equal(r.n('rosco'), 1);
  assert.equal(j.fin, 'bien');
});
