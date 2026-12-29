import test from 'node:test';
import assert from 'node:assert/strict';
import { alcanza, montaRiesgo } from './ayuda.js';
import { v3 } from '../src/nucleo/util.js';
import { DIFICIL, RIE } from '../src/juego/riesgo.js';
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
