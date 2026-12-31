/** Los mapas de Riesgo que no son de nieve (`mundo/mapas/`): que se pueda jugar en todos y lo propio de cada uno. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { conSemilla, alcanza, anda, junto, montaRiesgo, palanca } from './ayuda.js';
import { v3 } from '../src/nucleo/util.js';
import { crea } from '../src/actores/especiales.js';
import { ponLoc, quitaLoc, usaLoc } from '../src/juego/locuras.js';
import { BORDE, OTROS, TEMAS } from '../src/mundo/mapaRiesgo.js';
import { COCHE } from '../src/mundo/mapas/ciudad.js';
import { AGUA } from '../src/mundo/mapas/playa.js';
import { VACA } from '../src/mundo/mapas/vaqueria.js';

const DE = v3(1, 0, 0);

for (const { n: mapa } of OTROS)
  test(`${mapa}: se llega a todo y no falta nada`, () => {
    for (const [e, sem] of [
      [1, 4],
      [2, 19],
      [3, 733],
      [4, 90210],
    ]) {
      const j = montaRiesgo(e, sem, 'media', { mapa }),
        p = j.jug.b.p,
        ve = alcanza(j.w, p.x, p.z),
        id = `etapa ${e}, semilla ${sem}`,
        hay = (k) => j.plan.filter((q) => q[0] === k).length;
      assert.equal(j.def.nom, mapa);
      assert.ok(j.w.libre(p.x, p.z, 0.4), `${id}: se nace dentro de algo`);
      for (const [k, x, z] of j.plan) {
        let ok = false;
        for (let a = 0; a < 16 && !ok; a++) ok = ve(x + Math.cos(a / 2.55) * 3, z + Math.sin(a / 2.55) * 3);
        assert.ok(ok, `${id}: ${k} encerrado`);
      }
      for (const m of j.malos) if (m.tipo !== 'vigia') assert.ok(ve(m.b.p.x, m.b.p.z), `${id}: ${m.tipo} encerrado`);
      assert.equal(hay('totem'), e % 2 ? 0 : 3, id);
      assert.ok(hay('cofre') >= 4 && hay('equipo') >= 1 && hay('puesto') === 1 && hay('tarro') >= 5, `${id}: faltan cosas`);
      /* con lo que se lanza y se rompe, que es media pelea */
      assert.ok(j.sueltos.filter((s) => s.tipo === 'cajon').length >= 12, `${id}: sin cajones`);
      assert.ok(j.sueltos.filter((s) => s.tipo === 'petardo').length >= 3, `${id}: sin petardos`);
    }
  });

for (const { n: mapa } of OTROS)
  test(`${mapa}: con enemigos y jefe, nadie se sale ni se atasca nada`, () =>
    conSemilla(7, () => {
      const j = montaRiesgo(1, 21, 'media', { mapa }),
        r = j.rie,
        [b] = r.cosas.de('baliza'),
        p = j.jug.b.p;
      j.pupa = () => {};
      junto(j, b.p, 5);
      r.enciende(b);
      for (const m of j.malos) m.alerta();
      const a = p.clone(),
        [jefe] = r.jefes;
      let d = 99;
      anda(j, 12, (i) => {
        d = Math.min(d, jefe.b.p.distanceTo(p));
        /* da vueltas al hito del jefe y va pegando */
        palanca(j, b.p.x + Math.cos(i / 160) * 9, b.p.z + Math.sin(i / 160) * 9);
        if (i % 60 === 0) j.patea(DE.clone());
        for (const m of j.malos) if (!m.ko) assert.ok(Math.max(Math.abs(m.b.p.x), Math.abs(m.b.p.z)) < BORDE + 1, `${m.tipo} fuera`);
      });
      palanca(j);
      assert.ok(p.distanceTo(a) > 1);
      assert.ok(d < 9, `el jefe no pasa de ${d.toFixed(1)} m`);
      assert.ok(
        j.malos.some((m) => !m.ko && m.b.p.distanceTo(p) < 22),
        'llegan hasta él',
      );
    }));

for (const { n: mapa } of TEMAS)
  test(`${mapa}: subido a lo que sea, hay camino hasta él`, () => {
    const { w, jug } = montaRiesgo(1, 21, 'media', { mapa }),
      { x, z } = jug.b.p,
      L = w.limite - 0.1,
      hasta = (v) => Math.max(-L, Math.min(L, v));
    let n = 0;
    for (const c of w.cols) {
      if (c.no || (c.t === 'c' ? c.r : Math.min(c.hx, c.hz)) < 0.4) continue;
      w.campo(hasta(c.x), hasta(c.z));
      assert.ok(w.dist(x, z) < 65535, `sobre lo que hay en ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`);
      n++;
    }
    assert.ok(n > 40, `${n}`);
  });

test('en la Luna, a quien sale volando le cuesta más caer, y la gravedad vuelve a ser la de allí', () => {
  const vuela = (mapa) =>
    conSemilla(5, () => {
      const j = montaRiesgo(1, 12, 'media', { mapa }),
        m = crea(j, j.jug.b.p.x + 1, j.jug.b.p.z, 'tira');
      m.c.suelta(DE, 7, 6);
      let t = 0;
      const h = () => m.c.j[0].y - j.w.h(m.c.j[0].x, m.c.j[0].z);
      for (let i = 0; i < 260; i++) {
        m.c.verlet(j.w, 1 / 60);
        if (h() > 0.6) t = i / 60;
      }
      assert.ok(h() < 0.6, `${mapa}: se queda en el aire`);
      return t;
    });
  assert.ok(vuela('La Luna') > vuela('El pueblo') * 1.4);

  const j = montaRiesgo(1, 12, 'media', { mapa: 'La Luna' });
  assert.equal(j.w.g, j.w.peso);
  j.rie.R.equipo = 'gravedad';
  ponLoc(j, 'gravedad');
  usaLoc(j);
  assert.ok(j.w.g < 0.1);
  quitaLoc(j);
  assert.equal(j.w.g, j.w.peso);
});

test('en la ciudad, un golpe hace saltar la alarma de un coche y acuden los que lo oyen', () =>
  conSemilla(9, () => {
    const j = montaRiesgo(1, 12, 'media', { mapa: 'La ciudad' }),
      c = j.vivos[0],
      m = crea(j, c.p.x + 9, c.p.z, 'tira'),
      l = crea(j, c.p.x + (c.p.x > 0 ? -1 : 1) * (COCHE.oye + 9), c.p.z, 'tira');
    assert.ok(j.vivos.length >= 4, 'hay coches');
    j.jug.b.p.set(-400, 0, -400);
    assert.notEqual(m.est, 'caza');
    assert.notEqual(c.golpe(DE), false);
    assert.equal(c.golpe(DE), false, 'mientras suena, pegarle no cuenta');
    c.act(1 / 120);
    assert.equal(m.est, 'caza');
    assert.notEqual(l.est, 'caza');
    for (let i = 0; i < COCHE.dura * 120 + 2; i++) c.act(1 / 120);
    assert.notEqual(c.golpe(DE), false, 'al callarse, vuelve a valer');
  }));

test('en la vaquería, a las vacas no se les hace nada: mugen y las oyen', () =>
  conSemilla(9, () => {
    const j = montaRiesgo(1, 12, 'media', { mapa: 'La vaquería' }),
      v = j.vivos[0],
      m = crea(j, v.p.x + 6, v.p.z, 'tira'),
      l = crea(j, v.p.x + (v.p.x > 0 ? -1 : 1) * (VACA.oye + 8), v.p.z, 'tira');
    assert.ok(j.vivos.length >= 6, 'hay vacas');
    assert.equal(v.golpe(DE), false);
    assert.ok(v.viva);
    assert.equal(m.est, 'caza');
    assert.notEqual(l.est, 'caza');
    /* de frente no se atraviesan, y rodeándolas se pasa */
    assert.ok(!j.w.libre(v.p.x, v.p.z, 0.3));
  }));

test('en la playa, la isla llega hasta la cerca y pasada la orilla no crece nada en el agua', () => {
  for (const s of [3, 12, 77, 2026]) {
    const w = montaRiesgo(1, s, 'media', { mapa: 'La playa del naufragio' }).w;
    for (let u = -BORDE; u <= BORDE; u += 1.5)
      for (const [x, z] of [
        [u, -BORDE],
        [u, BORDE],
        [-BORDE, u],
        [BORDE, u],
      ])
        assert.ok(w.h(x, z) > AGUA + 0.3, `semilla ${s}: el mar entra en ${x}, ${z}`);
    assert.ok(w.h(75, 0) < AGUA + 0.05 && w.h(0, -75) < AGUA + 0.05, 'alrededor hay mar');
    const fuera = w.arb.flat().filter(([x, , z]) => Math.max(Math.abs(x), Math.abs(z)) > BORDE + 1);
    assert.ok(fuera.length < 12, 'solo las palmeras de los islotes');
  }
});

test('en ningún mapa hay huecos donde esconderse de los refuerzos', () => {
  const P = 0.5,
    N = 212,
    h = (N * P) / 2;
  for (const q of TEMAS) {
    const { w, jug } = montaRiesgo(1, 12, 'media', { mapa: q.n }),
      p = jug.b.p,
      ya = new Uint8Array(N * N),
      en = (x, z) => Math.floor((x + h) / P) * N + Math.floor((z + h) / P),
      cola = [en(p.x, p.z)],
      malos = [];
    w.cg = null;
    w.campo(p.x, p.z);
    ya[cola[0]] = 1;
    while (cola.length) {
      const c = cola.pop(),
        x = ((c / N) | 0) * P - h + P / 2,
        z = (c % N) * P - h + P / 2;
      if (w.dist(x, z) >= 65535) malos.push([x, z]);
      for (const k of [c + N, c - N, c + 1, c - 1]) {
        if (k < 0 || k >= N * N || ya[k]) continue;
        ya[k] = 1;
        if (w.libre(((k / N) | 0) * P - h + P / 2, (k % N) * P - h + P / 2, 0.38)) cola.push(k);
      }
    }
    for (const [x, z] of malos) {
      w.campo(x, z);
      assert.ok(w.dist(p.x, p.z) < 65535, `${q.n}: nadie llega a ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});
