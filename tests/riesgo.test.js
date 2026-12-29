import test from 'node:test';
import assert from 'node:assert/strict';
import { alcanza, montaRiesgo } from './ayuda.js';
import { v3 } from '../src/nucleo/util.js';
import { DIFICIL, RIE, defRiesgo, nuevaRiesgo } from '../src/juego/riesgo.js';
import { JEFES } from '../src/actores/jefes.js';
import { TEMAS } from '../src/mundo/mapaRiesgo.js';

const anda = (j, s, f) => {
  for (let i = 0; i < s * 120; i++) {
    f?.(i);
    j.paso(1 / 120);
  }
};
const cerca = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) < t, `${a} y no ${b}`);
const DE = v3(1, 0, 0);

for (const sem of [1, 5, 77, 2026, 31337])
  test(`mapa grande: se llega a todo, semilla ${sem}`, () => {
    for (let e = 1; e <= 5; e++) {
      const j = montaRiesgo(e, sem),
        p = j.jug.b.p,
        ve = alcanza(j.w, p.x, p.z),
        id = `etapa ${e}, semilla ${sem}`,
        hay = (k) => j.plan.filter((q) => q[0] === k).length;
      assert.ok(j.w.libre(p.x, p.z, 0.4), `${id}: se nace dentro de algo`);
      for (const [k, x, z] of j.plan) {
        let ok = false;
        for (let a = 0; a < 16 && !ok; a++) ok = ve(x + Math.cos(a / 2.55) * 3, z + Math.sin(a / 2.55) * 3);
        assert.ok(ok, `${id}: ${k} encerrado`);
      }
      for (const m of j.malos) if (m.tipo !== 'vigia') assert.ok(ve(m.b.p.x, m.b.p.z), `${id}: ${m.tipo} encerrado`);
      assert.equal(hay('totem'), e % 2 ? 0 : 3, id);
      assert.ok(hay('cofre') >= 4 && hay('equipo') >= 1 && hay('puesto') === 1, `${id}: faltan cosas`);
      const b = j.plan.find((q) => q[0] === 'baliza');
      assert.ok(Math.hypot(b[1] - p.x, b[2] - p.z) > 45, `${id}: la baliza está al lado`);
    }
  });

test('misma semilla, misma etapa; cinco ambientes seguidos', () => {
  const pinta = (j) => JSON.stringify([j.plan, j.malos.map((m) => [m.tipo, m.b.p.x, m.b.p.z])]);
  assert.equal(pinta(montaRiesgo(2, 77)), pinta(montaRiesgo(2, 77)));
  assert.notEqual(pinta(montaRiesgo(2, 77)), pinta(montaRiesgo(2, 78)));
  assert.equal(new Set([1, 2, 3, 4, 5].map((e) => montaRiesgo(e, 9).def.nom)).size, TEMAS.length);
});

test('la dificultad sigue la fórmula y no para', () => {
  const j = montaRiesgo(3, 5, 'dura'),
    r = j.rie;
  r.R.t = 600;
  cerca(r.coef, (1 + 10 * 0.2 * DIFICIL.dura.k) * 1.15 ** 2);
  cerca(r.nivM, 1 + (r.coef - 1) / 0.4);
  const m = r.nace('pala', j.jug.b.p.x + 4, j.jug.b.p.z);
  cerca(m.vidaM, RIE.vMalo.pala * (1 + 0.36 * (r.nivM - 1)));
  cerca(m.kd, 1 + 0.25 * (r.nivM - 1));
  const t = r.R.t;
  anda(j, 1);
  cerca(r.R.t, t + 1, 1e-3);
});

test('un golpe quita vida y tumba al que se queda sin ella; el bruto no tiene blindaje aparte', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie,
    p = j.jug.b.p,
    m = r.nace('bruto', p.x + 3, p.z);
  let n = 0;
  while (!m.ko && n++ < 30) {
    const v = m.vida;
    m.cae(DE, 8, 3, 'baston', 1);
    if (!m.ko) cerca(v - m.vida, r.dano * RIE.golpe.baston * (v - m.vida > r.dano * 2 ? 2 : 1));
  }
  assert.ok(m.ko && n >= 3 && n <= Math.ceil(RIE.vMalo.bruto / (r.dano * RIE.golpe.baston)));
  assert.equal(r.R.bajas, 1);
  assert.ok(r.oro >= RIE.oro.bruto && r.R.xp > 0);
});

test('los de las torres caen de una patada al pie por mucho que haya subido la dificultad', () => {
  const j = [1, 2, 3, 4, 5].map((e) => montaRiesgo(e, 2026)).find((q) => q.torres.length),
    m = j.malos.find((q) => q.tipo === 'vigia');
  m.vida = m.vidaM = 1e6;
  m.cae(DE, 8, 4, 'torre', 0);
  assert.ok(m.ko);
});

test('a Cardo los golpes le quitan vida según quién y no le reinician; sin vida, se acaba', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie,
    m = r.nace('pala', j.jug.b.p.x + 2, j.jug.b.p.z),
    v = r.vida;
  j.pupa(1, m.b.p, m);
  cerca(v - r.vida, RIE.dMalo.pala);
  assert.equal(j.fin, undefined);
  j.pupa(1, m.b.p, m);
  cerca(v - r.vida, RIE.dMalo.pala, 1e-6);
  while (!j.fin) {
    j.inv = 0;
    j.pupa(1, m.b.p, m);
  }
  assert.equal(j.fin, 'mal');
  assert.equal(r.vida, 0);
});

test('de casi lleno no se cae de un golpe, y la vida vuelve poco a poco', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie;
  r.R.t = 6000;
  j.pupa(1, j.jug.b.p, r.nace('bruto', j.jug.b.p.x + 2, j.jug.b.p.z));
  assert.ok(r.vida > 0 && r.vida < r.vidaM * 0.13);
  const v = r.vida;
  r.paso(1);
  cerca(r.vida - v, RIE.regen);
});

test('subir de nivel da vida, daño y cura', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie;
  r.vida = 50;
  r.gana(0, 26);
  assert.equal(r.R.nivel, 2);
  assert.equal(r.vidaM, RIE.vida + RIE.vidaNiv);
  cerca(r.dano, RIE.dano + RIE.danoNiv);
  cerca(r.vida, 50 + RIE.vidaNiv + r.vidaM * 0.25);
});

test('el director manda gente sin pasarse, siempre donde se puede llegar', () => {
  const j = montaRiesgo(4, 77),
    r = j.rie;
  j.pupa = () => {};
  r.R.t = 1200;
  const antes = j.malos.length;
  let max = 0,
    n = 0;
  anda(j, 40, (i) => {
    if (i % 240) return;
    max = Math.max(max, j.malos.filter((m) => !m.ko && m.est === 'caza').length);
    /* los que se van cayendo dejan sitio: no se acumulan cuerpos sin fin */
    for (const m of j.malos) if (!m.ko && m.est === 'caza' && n++ % 3 === 0) m.cae(DE, 9, 3, 'torre', 1);
    assert.ok(j.malos.length < j.tropa.n);
  });
  assert.ok(max > 3 && max <= RIE.tope + 14, `${max}`);
  assert.ok(r.R.bajas > 10 && j.malos.length < antes + 24);
});

/** Pone a Cardo a `d` metros de algo, sin meterlo dentro de nada, y mirando hacia allí. */
const junto = (j, q, d) => {
  const p = j.jug.b.p;
  for (let a = 0; a < 24; a++) {
    const x = q.x + Math.cos(a / 3.8) * d,
      z = q.z + Math.sin(a / 3.8) * d;
    if (!j.w.libre(x, z, 0.4)) continue;
    p.set(x, j.w.h(x, z), z);
    j.jug.b.v.set(0, 0, 0);
    return v3(q.x - x, 0, q.z - z).normalize();
  }
  assert.fail('no hay sitio al lado');
};
/** Patada de verdad: por la partida, no por dentro. */
const patea = (j, q, d) => {
  const f = junto(j, q, d);
  j.pataH = new Set();
  return j.pataHaz(f);
};
/** Remata a los jefes que haya. */
const remata = (j) => {
  for (const m of [...j.rie.jefes]) {
    m.vida = 1;
    m.cae(DE, 9, 3, 'patada', 0);
  }
};
/* el jefe se hace daño solo al embestir contra lo que haya: aquí se le mantiene entero */
const cargar = (j, c, s, d = 4) =>
  anda(j, s, (i) => {
    if (i % 20 === 0) junto(j, c.p, d);
    j.inv = 1;
    for (const m of j.rie.jefes) m.vida = m.vidaM;
  });

test('etapa de baliza: cúpula y jefe, las dos cosas; luego el trineo lleva a la siguiente', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie,
    [b] = r.cosas.de('baliza');
  assert.equal(r.fase, 'busca');
  assert.ok(patea(j, b.p, 2.8) > 0);
  assert.equal(r.fase, 'carga');
  assert.ok(r.jefes.length > 0);
  /* fuera de la cúpula no carga */
  cargar(j, b, 2, 14);
  assert.equal(b.car, 0);
  assert.equal(r.den, false);
  cargar(j, b, RIE.cupula - 1);
  assert.ok(b.car > 0.9 && b.car < 1);
  cargar(j, b, 1.5);
  assert.equal(b.car, 1);
  assert.equal(r.fase, 'carga', 'con el jefe en pie no baja el trineo');
  assert.equal(r.cosas.tri, undefined);
  remata(j);
  assert.equal(r.fase, 'listo');
  anda(j, 2, () => (j.inv = 1));
  const t = r.cosas.de('trineo')[0];
  assert.ok(alcanza(j.w, j.jug.b.p.x, j.jug.b.p.z)(t.p.x + 1.8, t.p.z), 'no se llega al trineo');
  r.oro = 45;
  assert.match(t.D.dice(r), /45 galletas/);
  assert.ok(patea(j, t.p, 2.6) > 0);
  assert.equal(j.fin, 'bien');
});

test('el jefe antes que la carga: también vale', () => {
  const j = montaRiesgo(3, 5),
    r = j.rie,
    [b] = r.cosas.de('baliza');
  patea(j, b.p, 2.8);
  remata(j);
  assert.equal(r.fase, 'carga');
  cargar(j, b, RIE.cupula + 2 * RIE.cupulaMas + 0.5);
  assert.equal(r.fase, 'listo');
});

test('etapa de tótems: tres cúpulas, luego el jefe, luego el trineo', () => {
  const j = montaRiesgo(2, 77),
    r = j.rie,
    tot = r.cosas.de('totem'),
    [b] = r.cosas.de('baliza');
  patea(j, b.p, 2.8);
  assert.equal(r.fase, 'busca', 'la baliza no se enciende antes que los tótems');
  tot.forEach((t, i) => {
    assert.ok(patea(j, t.p, 2.2) > 0);
    assert.equal(r.cen, t);
    assert.equal(r.jefes.length, 0);
    r.vida = 40;
    cargar(j, t, RIE.totem + 0.3, 3);
    assert.equal(t.car, 1);
    assert.ok(r.vida > 40 + r.vidaM * 0.29, 'encender un tótem cura');
    assert.equal(j.obj[0].v, i === 2 ? 3 : i + 1);
  });
  assert.equal(r.fase, 'jefe');
  assert.ok(r.jefes.length > 0);
  remata(j);
  assert.equal(r.fase, 'listo');
  /* a partir de aquí no llega nadie más */
  const n = j.malos.length;
  r.cred = 500;
  anda(j, 12, () => (j.inv = 1));
  assert.ok(j.malos.length <= n);
});

test('cada jefe usa sus ataques, avisa antes y se mueve hacia Cardo; ninguno se deja coger', () => {
  for (const k of Object.keys(JEFES)) {
    const j = montaRiesgo(1, 5),
      r = j.rie,
      [b] = r.cosas.de('baliza'),
      ata = new Set();
    j.def.jefe = k;
    junto(j, b.p, 6);
    r.jefe(b.p.x, b.p.z);
    assert.equal(r.jefes.length, JEFES[k].dos ? 2 : 1);
    j.rie.director = () => {};
    let golpes = 0;
    j.pupa = () => golpes++;
    anda(j, 40, () => {
      for (const m of r.jefes) {
        if (m.hace) ata.add(m.hace.k);
        assert.ok(m.pesa && Number.isFinite(m.b.p.x));
      }
    });
    assert.deepEqual([...ata].sort(), [...JEFES[k].ata].sort(), k);
    assert.ok(golpes > 0, `${k} no acierta ni a uno quieto`);
    assert.ok(Math.hypot(r.jefes[0].b.p.x - j.jug.b.p.x, r.jefes[0].b.p.z - j.jug.b.p.z) < 26, `${k} se ha perdido`);
  }
});

test('si embiste contra una pared se aturde y le duele, pero no se mata solo', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie;
  j.def.jefe = 'capataz';
  r.jefe(j.jug.b.p.x, j.jug.b.p.z - 5);
  const [m] = r.jefes;
  /* contra la empalizada */
  m.b.p.set(0, j.w.h(0, 45), 48);
  m.vida = 10;
  m.hace = { k: 'carga', t: 1, n: 0, yaw: 0, av: 0.8 };
  anda(j, 1);
  assert.ok(m.grogui > 0);
  assert.ok(!m.ko && m.vida >= 1 && m.vida < 10);
});

test('élites: aguantan y pagan más; la ascua explota al caer y la escarcha frena', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie,
    p = j.jug.b.p,
    a = r.nace('tira', p.x + 2, p.z, 'ascua'),
    n = r.nace('tira', p.x + 3, p.z);
  cerca(a.vidaM, n.vidaM * RIE.elite.vida, 1e-3);
  a.vida = 1;
  a.b.p.copy(p);
  a.cae(DE, 5, 3, 'baston', 1);
  assert.ok(a.ko);
  const v = r.vida;
  for (const m of j.malos) m.piensa = () => {};
  r.director = () => {};
  anda(j, 0.7);
  assert.ok(r.vida >= v, 'primero avisa');
  anda(j, 0.4);
  assert.ok(r.vida < v - 5);
  j.inv = 0;
  j.pupa(1, p, r.nace('pala', p.x + 2, p.z, 'escarcha'));
  r.paso(1 / 120);
  assert.equal(j.kVel, 0.6);
  r.paso(2);
  r.paso(1 / 120);
  assert.equal(j.kVel, 1);
});

test('cada cinco etapas toca Krampus; las demás rotan los otros tres', () => {
  const run = nuevaRiesgo('media', 1234),
    l = Array.from({ length: 15 }, (_, i) => defRiesgo({ ...run, etapa: i + 1 }).jefe);
  for (const i of [4, 9, 14]) assert.equal(l[i], 'krampus');
  assert.equal(new Set(l.filter((k) => k !== 'krampus')).size, 3);
  assert.equal(l.filter((k) => k === 'krampus').length, 3);
});
