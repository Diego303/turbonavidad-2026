import test from 'node:test';
import assert from 'node:assert/strict';
import { monta } from './ayuda.js';
import { E, olvida } from '../src/nucleo/entrada.js';
import { LAB, defLab } from '../src/juego/laboratorio.js';
import { LOCURAS, ponLoc, quitaLoc, usaLoc } from '../src/juego/locuras.js';
import { Partida } from '../src/juego/partida.js';
import { crea } from '../src/actores/especiales.js';
import { v3 } from '../src/nucleo/util.js';

const H = 1 / 120;
/** Partida en marcha con la habilidad puesta. */
const con = (id, n = 1, sem = 41) => {
  const j = monta(n, sem);
  olvida();
  j.vivo = true;
  /* aquí no se prueba a los guardias: que un tiro al azar no corte la prueba */
  j.pupa = () => {};
  j.rul = null; // la habilidad la pone la prueba
  j.mir.set(j.jug.b.p.x, 1, j.jug.b.p.z - 8);
  ponLoc(j, id);
  return j;
};
const anda = (j, s, f) => {
  for (let i = 0; i < s * 120; i++) {
    f?.(i);
    j.paso(H);
    if (i % 2) (j.frame0 ||= dibuja)(j);
  }
};
/** Lo mismo que hace `frame` sin navegador: colocar, posar y dibujar lo de la habilidad. */
function dibuja(j) {
  j.interpola(0.5);
  for (const m of j.malos) {
    if (m.preso && !m.ko) j.loc.poseM?.(m);
    m.ko ? m.c.verlet(j.w, 1 / 60) : m.c.posa(1 / 60, j.w);
  }
  j.jug.c.rag ? j.jug.c.verlet(j.w, 1 / 60) : j.jug.pose(1 / 60);
  j.loc?.dibuja?.(1 / 60);
  for (const l of j.restos) l.dibuja?.(1 / 60);
}
const frente = (j) => v3(0, 0, -1);
/** Un guardia de cara a Cardo, a `d` metros por delante. */
const pon = (j, tipo, d = 4, x = 0) => {
  const p = j.jug.b.p,
    m = crea(j, p.x + x, p.z - d, tipo);
  m.yaw = m.py = 0;
  m.c.posa(0.016, j.w);
  return m;
};
const limpio = (j, id) => {
  const c = j.jug.c;
  assert.equal(j.loc, null, `${id}: sigue puesta`);
  assert.equal(j.oculto, false, `${id}: Cardo sigue sin verse`);
  assert.deepEqual([j.kPata, j.kAlc, j.kVel, j.kZoom, j.borr], [0, 0, 1, 1, 0], `${id}: queda algún efecto`);
  assert.ok(!c.sentado && !c.ma && !c.pitch && !c.giraC, `${id}: se queda en la postura`);
  assert.ok(!j.malos.some((m) => m.preso || m.c.ma), `${id}: hay guardias sin soltar`);
  assert.equal(j.titere, null, id);
  assert.equal(j.w.g ?? 1, 1, `${id}: sin gravedad`);
};
const bien = (j, id) => {
  for (const q of [j.jug, ...j.malos]) assert.ok(Number.isFinite(q.b.p.x + q.b.p.y + q.b.p.z + q.c.j[0].y), `${id}: posición rota`);
};

test('las ocho se usan, se cortan a la mitad y no dejan rastro', () => {
  assert.equal(Object.keys(LOCURAS).length, 8);
  for (const id in LOCURAS)
    for (const corte of [0.05, 0.9, 2.5]) {
      const j = con(id),
        n = j.w.esc.children.length;
      pon(j, 'pala', 5);
      pon(j, 'tira', 7, 1);
      assert.equal(usaLoc(j, frente(j)), true, `${id}: no se deja usar`);
      E.jy = corte > 1 ? -1 : 0;
      anda(j, corte);
      bien(j, id);
      quitaLoc(j);
      limpio(j, id);
      /* lo que quedara por el aire termina solo y se retira */
      olvida();
      anda(j, 8.5);
      assert.equal(j.restos.length, 0, `${id}: algo no termina nunca`);
      assert.equal(j.utiles.size, 0, `${id}: se deja cosas por medio`);
      assert.ok(j.w.esc.children.length <= n + 1, `${id}: mallas sin recoger`);
      bien(j, id);
    }
});

test('ganar o caer con una habilidad en marcha también la retira', () => {
  for (const id in LOCURAS)
    for (const fin of ['gana', 'muere']) {
      const j = con(id);
      pon(j, 'pala', 4);
      usaLoc(j, frente(j));
      anda(j, 0.6);
      j[fin]();
      limpio(j, `${id}, ${fin}`);
      anda(j, 1);
      bien(j, id);
    }
});

test('la recarga no deja repetir, pero sí apagar', () => {
  const j = con('trineo');
  usaLoc(j, frente(j));
  assert.ok(j.locCd > 0 && j.loc.activa());
  assert.equal(usaLoc(j, frente(j)), true, 'otra X baja del trineo');
  assert.equal(j.loc.activa(), false);
  assert.equal(usaLoc(j, frente(j)), false, 'aún recarga');
});

test('cerveza: cada jarra pega más y a la cuarta se duerme', () => {
  const j = con('cerveza');
  usaLoc(j, frente(j));
  anda(j, 1);
  const una = j.kPata;
  usaLoc(j, frente(j));
  anda(j, 1);
  assert.ok(j.kPata > una && una > 0);
  assert.notEqual(j.loc.gira(), 0);
  for (let i = 0; i < 2; i++) {
    usaLoc(j, frente(j));
    anda(j, 0.9);
  }
  const p = j.jug.b.p.clone();
  E.jy = -1;
  anda(j, 0.5);
  assert.ok(j.jug.b.p.distanceTo(p) < 1.5, 'dormido no anda');
  anda(j, 2.4);
  assert.ok(j.jug.b.p.distanceTo(p) > 1, 'se despierta');
  olvida();
});

test('libro: quien te perseguía lo deja, y respeta que falte el reloj', () => {
  const j = con('libro', 2),
    m = pon(j, 'tira', 6);
  m.alerta(false);
  anda(j, 0.2);
  usaLoc(j, frente(j));
  j.jug.lt = 0;
  anda(j, 3);
  assert.equal(m.est, 'ronda');
  assert.ok(j.oculto && !m.los);
  const q = con('libro', 10);
  assert.equal(q.sinReloj, true);
  usaLoc(q, frente(q));
  anda(q, 3);
  assert.equal(q.jug.lt, 0, 'sin reloj, leer no lo recarga');
});

test('libro: lanzado, tumba al primero', () => {
  const j = con('libro'),
    m = pon(j, 'tira', 5);
  m.piensa = () => {};
  usaLoc(j, frente(j));
  anda(j, 0.5);
  E.b.b0 = performance.now();
  anda(j, 0.6);
  assert.ok(m.ko);
  assert.equal(m.como, 'libro');
});

test('conga: se suman, siguen a Cardo y al acabar vuelven a lo suyo', () => {
  const j = con('conga'),
    l = [pon(j, 'pala', 5), pon(j, 'tira', 6, 2), pon(j, 'escudo', 7, -2)];
  usaLoc(j, frente(j));
  assert.ok(l.every((m) => m.preso));
  E.jy = -1;
  anda(j, 1.2);
  olvida();
  anda(j, 0.8);
  assert.ok(
    l.every((m) => m.b.p.distanceTo(j.jug.b.p) < 5.5),
    'van detrás',
  );
  assert.ok(
    l.every((a) => l.every((b) => a === b || a.b.p.distanceTo(b.b.p) > 0.5)),
    'no van unos encima de otros',
  );
  j.locCd = 0;
  usaLoc(j, frente(j));
  assert.ok(l.every((m) => !m.preso && m.est === 'caza' && !m.ko));
});

test('marioneta: pega a los suyos con lo que lleva y al soltarlo cae', () => {
  const j = con('marioneta'),
    m = pon(j, 'pala', 5),
    o = pon(j, 'tira', 6.4);
  j.mir.set(m.b.p.x, 1, m.b.p.z);
  j.mirE = m;
  usaLoc(j, frente(j));
  assert.equal(j.titere, m);
  assert.ok(j.oculto);
  j.mir.set(o.b.p.x, 1, o.b.p.z);
  anda(j, 0.3);
  E.b.b0 = performance.now();
  anda(j, 0.2);
  assert.ok(o.ko && !m.ko);
  const p = j.jug.b.p.clone();
  E.jx = 1;
  anda(j, 0.5);
  assert.ok(j.jug.b.p.distanceTo(p) < 0.1, 'Cardo no se mueve');
  olvida();
  j.locCd = 0;
  usaLoc(j, frente(j));
  assert.ok(m.ko);
});

test('sin gravedad: solo flotan los de cerca, y caen', () => {
  const j = con('gravedad'),
    m = pon(j, 'tira', 5),
    y = m.b.p.y,
    lejos = j.malos.filter((q) => q.b.p.distanceTo(j.jug.b.p) > 20);
  assert.ok(lejos.length > 1);
  usaLoc(j, frente(j));
  anda(j, 2);
  assert.ok(m.b.p.y > y + 0.8 && m.preso);
  assert.ok(!lejos.some((q) => q.preso || q.ko));
  anda(j, 3);
  assert.ok(m.ko);
  assert.ok(!lejos.some((q) => q.ko), 'no se gana el nivel de una pulsación');
});

test('estampida: arrolla de frente, también al del escudo, y respeta a Cardo', () => {
  const j = con('estampida'),
    /* uno pegado a Cardo, otro justo donde apunta y otro a un lado */
    l = [pon(j, 'tira', 1.4), pon(j, 'escudo', 6), pon(j, 'bruto', 9, 2.5)];
  for (const m of l) m.piensa = () => {};
  let toca = 9;
  usaLoc(j, frente(j));
  anda(j, 3.8, () => {
    for (const m of j.utiles) toca = Math.min(toca, m.position.distanceTo(j.jug.b.p));
  });
  assert.ok(
    l.every((m) => m.ko),
    l.map((m) => m.ko).join(),
  );
  assert.ok(toca > 0.9, `pasan a ${toca.toFixed(2)} m de Cardo`);
  assert.ok(j.vivo && !j.fin);
});

test('grito: la palabra se clava, hace de muro y se va', () => {
  const j = con('grito'),
    n = j.w.cols.length,
    m = pon(j, 'pala', 3);
  m.piensa = () => {};
  usaLoc(j, frente(j));
  anda(j, 2);
  assert.ok(m.ko);
  const c = j.w.cols.at(-1);
  assert.equal(j.w.cols.length, n + 1);
  assert.ok(!c.no && c.hx > 1);
  quitaLoc(j);
  assert.ok(!c.no, 'el muro aguanta aunque cambie la habilidad');
  anda(j, 6);
  assert.ok(c.no);
});

test('trineo: con carrerilla atropella y se conduce', () => {
  const j = con('trineo'),
    p0 = j.jug.b.p.clone(),
    m = pon(j, 'bruto', 9);
  usaLoc(j, frente(j));
  E.jx = 0;
  E.jy = -1;
  let v = 0;
  anda(j, 1.4, () => (v = Math.max(v, Math.hypot(j.jug.b.v.x, j.jug.b.v.z))));
  assert.ok(v > 9, `corre: ${v}`);
  assert.ok(j.jug.b.p.distanceTo(p0) > 5);
  olvida();
  bien(j, 'trineo');
  assert.ok(m);
});

test('a Krampus no se le coge, y los golpes le cuentan solo cuando toca', () => {
  for (const id of ['conga', 'marioneta', 'gravedad']) {
    const j = con(id, 15),
      k = j.jefe;
    k.b.p.set(j.jug.b.p.x, j.jug.b.p.y, j.jug.b.p.z - 4);
    j.mir.set(k.b.p.x, 1, k.b.p.z);
    j.mirE = k;
    usaLoc(j, frente(j));
    anda(j, 0.2);
    assert.equal(k.preso, false, id);
  }
  const j = con('estampida', 15),
    k = j.jefe,
    v = k.vida;
  usaLoc(j, frente(j));
  anda(j, 3.6, () => k.b.p.set(j.jug.b.p.x, j.jug.b.p.y, j.jug.b.p.z - 5));
  assert.equal(k.vida, v, 'en la fase 1 solo le duele su carbón');
});

test('en la torre no afectan a los de otra plataforma', () => {
  const j = con('conga', 8),
    alto = j.malos.filter((m) => m.plat && m.b.p.y > j.jug.b.p.y + 3);
  assert.ok(alto.length > 2);
  usaLoc(j, frente(j));
  anda(j, 1);
  assert.ok(!alto.some((m) => m.preso));
  /* y los que se cogen arriba no se caen de su sitio */
  const m = alto[0],
    c = m.plat;
  j.jug.b.p.set((c[0] + c[1]) / 2, m.b.p.y, (c[2] + c[3]) / 2);
  ponLoc(j, 'conga');
  usaLoc(j, frente(j));
  const suyos = alto.filter((q) => q.preso);
  assert.ok(suyos.length);
  E.jx = 1;
  anda(j, 1.5);
  olvida();
  assert.ok(suyos.every((q) => q.ko || q.b.p.y > c[4] - 1 || !c[4]));
  bien(j, 'torre');
});

test('en la torre y en el convoy, sin gravedad solo flotan los de la misma altura', () => {
  const j = con('gravedad', 8),
    c = j.w.plats[0];
  j.jug.b.p.set(c.x, c.y1 + 0.1, c.z);
  anda(j, 0.2);
  usaLoc(j, frente(j));
  const l = j.malos.filter((m) => m.preso);
  assert.ok(l.length > 0);
  assert.ok(l.every((m) => m.plat && Math.abs(m.b.p.y - c.y1) < 1));
  /* los demás ni se enteran, y al caer no sale nadie de su sitio */
  const otros = j.malos.filter((m) => !m.preso && m.plat);
  anda(j, 5);
  assert.ok(otros.length > 4 && otros.every((m) => !m.ko));
  /* de remolque a remolque sí: están a la misma altura */
  const k = con('gravedad', 13),
    r = k.w.plats[0];
  k.jug.b.p.set(r.x, r.y1 + 0.1, r.z);
  anda(k, 0.2);
  usaLoc(k, frente(k));
  assert.ok(k.malos.filter((m) => m.preso).every((m) => Math.abs(m.b.p.y - k.jug.b.p.y) < 2.2));
  anda(k, 5);
  assert.equal(k.fin, undefined);
  bien(k, 'convoy');
});

test('el laboratorio: trece mecánicas, nadie cae y se repone', () => {
  assert.equal(Object.keys(LAB).length, 13);
  for (const id in LAB) {
    const d = defLab(id),
      j = new Partida(d, { niv: 3, mej: {}, sem: 77, lab: id });
    j.monta();
    olvida();
    j.vivo = true;
    assert.equal(j.locId, id);
    assert.ok(LAB[id].como && LAB[id].d);
    j.mir.set(j.jug.b.p.x + 1, 1, j.jug.b.p.z - 6);
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    anda(j, 9, (i) => {
      if (i % 40 === 0) {
        E.jx = r() * 2 - 1;
        E.jy = r() * 2 - 1;
        E.k.loco = r() < 0.6;
        E.b.loco = performance.now();
        if (r() < 0.6) E.b.b0 = performance.now();
        if (r() < 0.3) E.b.pata = performance.now();
        j.mir.set(j.jug.b.p.x + (r() - 0.5) * 16, 1, j.jug.b.p.z + (r() - 0.5) * 16);
      }
    });
    olvida();
    bien(j, id);
    j.pupa(1, j.jug.b.p);
    assert.ok(j.vivo && !j.fin, `${id}: en el laboratorio no se cae`);
    /* pueden haber caído todos a la vez: tienen unos segundos para volver */
    const quedan = () => j.malos.some((m) => !m.ko);
    for (let i = 0; i < 8 && !quedan(); i++) anda(j, 1);
    assert.ok(quedan(), `${id}: no se repone nadie`);
    j.cierra();
  }
});
