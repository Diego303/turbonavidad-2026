import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { anda, calma, monta, montaRiesgo } from './ayuda.js';
import { H } from '../src/juego/partida.js';
import { E, olvida } from '../src/nucleo/entrada.js';
import { JUG } from '../src/actores/jugador.js';
import { RIE } from '../src/juego/riesgo.js';
import { TRAVESURAS } from '../src/juego/travesuras.js';
import { v3 } from '../src/nucleo/util.js';

/** Avanza como el bucle real, a `fps`, y devuelve lo que se mueve en pantalla cada fotograma. */
function filma(j, q, ts, n, fps = 60) {
  const l = [];
  let a = null;
  for (let i = 0; i < n; i++) {
    j.acc += ts / fps;
    while (j.acc >= H) {
      j.acc -= H;
      j.paso(H);
    }
    j.interpola(j.acc / H);
    const p = q().clone();
    if (a) l.push(Math.hypot(p.x - a.x, p.z - a.z));
    a = p;
  }
  return l;
}
/** Un salto es que un fotograma avance mucho más o mucho menos que la media. */
const suave = (l, id) => {
  const m = l.reduce((a, b) => a + b) / l.length;
  assert.ok(m > 0, `${id}: no se mueve`);
  for (const d of l) assert.ok(Math.abs(d - m) < m * 0.12, `${id}: avanza ${d.toFixed(4)} cuando la media es ${m.toFixed(4)}`);
};
const despeja = (n = 1) => {
  const j = monta(n, 41);
  j.vivo = true;
  j.malos.forEach((m, i) => i && (m.ko = true));
  return j;
};

test('Cardo se dibuja sin saltos, en tiempo normal y en lento, a 60 y a 144 Hz', () => {
  for (const [lento, fps] of [
    [false, 60],
    [false, 144],
    [true, 60],
    [true, 144],
  ]) {
    olvida();
    const j = despeja();
    j.malos[0].ko = true;
    j.jug.lento = lento;
    E.k.ad = 1;
    const ts = lento ? JUG.lentoMundo : 1;
    filma(j, () => j.jug.c.p, ts, fps / 2, fps);
    suave(
      filma(j, () => j.jug.c.p, ts, 24, fps),
      `lento ${lento}, ${fps} Hz`,
    );
  }
  olvida();
});

test('un enemigo que anda se dibuja sin saltos con el tiempo lento', () => {
  const j = despeja(),
    m = j.malos[0],
    p = j.jug.b.p;
  m.piensa = (d) => (m.b.p.x += 3 * d);
  m.b.p.set(p.x - 4, p.y, p.z);
  filma(j, () => m.c.p, JUG.lentoMundo, 20);
  suave(
    filma(j, () => m.c.p, JUG.lentoMundo, 60),
    'enemigo',
  );
});

test('un cuerpo que sale volando se dibuja sin saltos con el tiempo lento', () => {
  const j = despeja(),
    c = j.malos[0].c;
  c.suelta(new Vector3(1, 0, 0), 9, 4);
  const l = [];
  let a = null;
  for (let i = 0; i < 40; i++) {
    c.verlet(j.w, JUG.lentoMundo / 60);
    if (a !== null && i > 6) l.push(Math.abs(c.jv[0].x - a));
    a = c.jv[0].x;
  }
  assert.ok(l.filter((d) => d < 0.004).length === 0, 'hay fotogramas en los que el cuerpo no avanza');
});

test('una explosión vuelve a mover a un caído que ya estaba quieto', () => {
  const j = despeja(),
    m = j.malos[0];
  m.cae(new Vector3(1, 0, 0));
  for (let i = 0; i < 360; i++) m.c.verlet(j.w, 1 / 60);
  assert.equal(m.c.jv, null);
  const p = m.c.j[0].clone();
  j.empuja(m, p.clone().add(new Vector3(1, 0, 0)), 5);
  for (let i = 0; i < 20; i++) m.c.verlet(j.w, 1 / 60);
  assert.ok(m.c.jv && m.c.j[0].distanceTo(p) > 0.3);
});

test('nadie llega a media etapa sin tener ya hecho su cuerpo', () => {
  const traje = (j) => {
    const trae = j.tropa.trae.bind(j.tropa),
      l = [];
    j.tropa.trae = (t) => {
      if (!j.tropa.mi[t]) l.push(t);
      trae(t);
    };
    return () => {
      for (const m of j.malos) if (!m.c.mallas && !j.tropa.mi[m.c.tipo]) l.push(m.c.tipo);
      return [...new Set(l)];
    };
  };
  for (const [etapa, sem, tra] of [
    [1, 5],
    [5, 8],
    [2, 3, ['bando']],
    [3, 4, ['bando']],
    [6, 7, Object.keys(TRAVESURAS)],
  ]) {
    const j = montaRiesgo(etapa, sem, 'dura', { tra }),
      r = j.rie,
      falta = traje(j),
      p = j.jug.b.p;
    j.pupa = () => {};
    r.R.t = 900; // que ya manden a todos
    /* lo que trae gente: el desafío, el cencerro, los jefes y el director */
    r.desafio({ p, az: () => 0.99 });
    r.refuerzo();
    r.mont = true;
    r.jefe(p.x, p.z);
    anda(j, 6, () => (r.cred = 200));
    assert.deepEqual(falta(), [], `etapa ${etapa}, semilla ${sem}, ${tra || 'sin travesuras'}`);
  }
});

test('cada aviso del suelo se coloca una sola vez, aunque acaben otros antes', () => {
  const j = calma(),
    s = j.rie.senal,
    p = j.jug.b.p;
  let n = 0;
  for (const o of s.discos) {
    const f = o.geometry.posa;
    o.geometry.posa = (...a) => (n++, f(...a));
  }
  for (let i = 0; i < 8; i++) j.avisa(v3(p.x + i, p.y, p.z), 0.2 + i * 0.1, () => {}, 2);
  s.dibuja(0.016);
  assert.equal(n, 8);
  anda(j, 0.45, () => s.dibuja(0.008));
  const quedan = j.marcas.filter((q) => q.r).length;
  assert.ok(quedan > 2 && quedan < 8, `quedan ${quedan}`);
  assert.equal(n, 8, 'los que siguen no se recolocan');
  assert.equal(s.discos.filter((o) => o.visible).length, quedan);
  /* el siguiente no reutiliza el que se acaba de soltar: puede estar aún en la gráfica */
  const suelto = s.discos.findIndex((o) => !o.q);
  j.avisa(v3(p.x, p.y, p.z), 1, () => {}, 3);
  s.dibuja(0.016);
  assert.equal(n, 9);
  assert.equal(s.discos[suelto].q, null);
  /* con más avisos que discos no falla, y al acabar todos no queda ninguno */
  for (let i = 0; i < 40; i++) j.avisa(v3(p.x, p.y, p.z), 0.1, () => {}, 1);
  s.dibuja(0.016);
  assert.ok(s.discos.every((o) => o.visible));
  anda(j, 1.2);
  s.dibuja(0.016);
  assert.ok(!s.discos.some((o) => o.visible));
});

test('en una matanza no se amontonan los caídos, y se va antes el que más tiempo lleva', () => {
  const j = calma(),
    r = j.rie,
    p = j.jug.b.p,
    caidos = () => j.malos.filter((m) => m.ko);
  for (let i = 0; i < 60; i++) {
    const m = r.nace('pala', p.x + 5, p.z + (i % 7));
    m.piensa = () => {};
    m.vida = 1;
    m.cae(v3(1, 0, 0), 5, 3, 'fuego', 1);
    for (const q of caidos()) q.c.rag.t += 0.05; // sin dibujar no les pasa el tiempo
    anda(j, 0.05);
    assert.ok(caidos().length <= RIE.caidos + 1, `${caidos().length} caídos`);
    assert.ok(j.malos.includes(m), 'el recién tumbado sigue ahí');
  }
  assert.ok(caidos().length >= RIE.caidos - 1);
});
