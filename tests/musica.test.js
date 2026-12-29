import test from 'node:test';
import assert from 'node:assert/strict';
import { CANCIONES } from '../src/musica/canciones.js';
import { Mesa, graba, sortea } from '../src/musica/estudio.js';
import { CABINA, Cabina, PISTAS } from '../src/musica/cabina.js';

/* a baja calidad: lo que se mira aquí no depende de los agudos, y se graba en la cuarta parte de tiempo */
const SR = 12000,
  ids = Object.keys(CANCIONES),
  G = new Map();
const cinta = (id) => {
  if (!G.has(id)) G.set(id, graba(id, SR));
  const c = G.get(id);
  return { ...c, pistas: { ...c.pistas } };
};
/** Pone una canción y deja la cabina en el estado que se pida. */
const pincha = (id, e = {}) => {
  const c = new Cabina(SR);
  c.sigue({ k: 1, ten: 0, vivo: true, ...e });
  c.carga(cinta(id));
  c.pon(id);
  return c;
};
/** Deja sonar `s` segundos y devuelve lo que ha salido. */
const oye = (c, s) => {
  const L = new Float32Array(s * SR),
    R = new Float32Array(s * SR);
  c.mezcla(L, R);
  return L;
};
const fuerza = (l) => Math.sqrt(l.reduce((s, x) => s + x * x, 0) / l.length);

test('hay seis canciones y no se parecen: ni nombre, ni villancico, ni velocidad', () => {
  assert.equal(ids.length, 6);
  for (const k of ['n', 'v', 'bpm']) assert.equal(new Set(ids.map((i) => CANCIONES[i][k])).size, 6, k);
  for (const i of ids) assert.ok(CANCIONES[i].bpm >= 140, 'todas van deprisa');
});

test('salen al azar, las seis antes de repetir y nunca dos veces seguidas', () => {
  let ant = null;
  const o = new Set();
  for (let v = 0; v < 40; v++) {
    const l = Array.from({ length: 6 }, sortea);
    assert.equal(new Set(l).size, 6);
    assert.notEqual(l[0], ant);
    ant = l[5];
    o.add(l.join());
  }
  assert.ok(o.size > 20, 'el orden cambia');
});

for (const id of ids)
  test(`${id}: se graba entera, sin costuras y a su volumen`, () => {
    const c = cinta(id),
      usa = new Set([...Object.values(c.forma).join('')].filter((x) => /[a-z]/i.test(x)));
    for (const k of usa) assert.ok(c.pistas[k], `la forma pide «${k}» y no está grabada`);
    for (const [k, p] of Object.entries(c.pistas)) {
      assert.ok(Number.isFinite(p.k) && p.k > 0, k);
      assert.ok(
        p.L.some((x) => Math.abs(x) > 3000),
        `${k} está muda`,
      );
      if (k === 'x') continue;
      const com = (p.n * p.q) / c.com;
      assert.ok(Math.abs(com - Math.round(com)) < 0.001, `${k} no dura compases enteros`);
      /* al dar la vuelta no hay un salto mayor que los que ya tiene dentro */
      let m = 0;
      for (let i = 1; i < p.n; i++) m = Math.max(m, Math.abs(p.L[i] - p.L[i - 1]));
      assert.ok(Math.abs(p.L[0] - p.L[p.n - 1]) <= m, `${k} hace un clic al repetirse`);
    }
    const ron = fuerza(oye(pincha(id), 20)),
      caz = fuerza(oye(pincha(id, { ten: 1 }), 20)),
      esp = fuerza(oye(pincha(id, { vivo: false }), 12));
    assert.ok(caz > 0.17 && caz < 0.32, `persecución a ${caz.toFixed(2)}`);
    assert.ok(ron < caz * 1.1 && ron > caz * 0.6, `ronda a ${ron.toFixed(2)}`);
    assert.ok(esp < ron * 0.7 && esp > 0.03, `espera a ${esp.toFixed(2)}`);
    for (const x of oye(pincha(id, { ten: 1 }), 8)) assert.ok(Math.abs(x) <= 1);
  });

test('una melodía a la que le falta una nota no se graba', () => {
  const m = new Mesa({ bpm: 150, raiz: 40 }, SR),
    p = m.pista(2),
    n = [];
  m.canta(p, '0:4 3:4 .:4 7:4', 1, (x, t, d) => n.push([x, t, d]));
  assert.deepEqual(n.slice(0, 4), [
    [0, 0, 4],
    [3, 4, 4],
    [7, 12, 4],
    [0, 16, 4],
  ]);
  assert.throws(() => m.canta(p, '0:4 3:4 7:4', 1, () => {}), /dura/);
});

test('la persecución entra en medio compás y no se va hasta cerrar la frase', () => {
  const c = pincha('acero'),
    com = 240 / CANCIONES.acero.bpm;
  oye(c, 3);
  assert.equal(c.act.e, 'ronda');
  c.sigue({ k: 1, ten: 0.9, vivo: true });
  oye(c, com / 2 + 0.02);
  assert.equal(c.act.e, 'caza');
  c.sigue({ k: 1, ten: 0.4, vivo: true });
  oye(c, com * 5);
  assert.equal(c.act.e, 'caza', 'con la tensión a medias, sigue');
  c.sigue({ k: 1, ten: 0.1, vivo: true });
  oye(c, com * 4.1);
  assert.equal(c.act.e, 'ronda');
  c.sigue({ k: 1, ten: 0, vivo: false });
  oye(c, com);
  assert.equal(c.act.e, 'espera');
});

test('con el tiempo lento el plato gira más despacio', () => {
  const pos = (k) => {
    const c = pincha('fum', { k });
    oye(c, 2);
    return c.act.pos;
  };
  assert.ok(Math.abs(pos(0.55) / pos(1) - 0.55) < 0.02);
});

test('repetir vuelve al golpe de entrada, y cambiar no deja dos sonando', () => {
  const c = pincha('acero');
  oye(c, 5);
  c.pon('acero');
  assert.equal(c.act.pos, 0);
  assert.equal(c.act.x, 0, 'con su golpe');
  oye(c, 0.2);
  assert.equal(c.va, null);
  c.pon('reyes');
  assert.equal(c.act.c.id, 'acero', 'si la otra no ha llegado, sigue la de antes');
  c.carga(cinta('reyes'));
  assert.equal(c.act.c.id, 'reyes');
  oye(c, CABINA.sale + 0.1);
  assert.equal(c.va, null);
  c.carga(cinta('fum'));
  assert.deepEqual([...c.dis.keys()].sort(), ['fum', 'reyes'], 'no guarda las que ya no hacen falta');
  c.oye({ quita: 1 });
  oye(c, 1);
  assert.equal(fuerza(oye(c, 0.5)), 0);
});

test('puede empezar con la primera tanda, y la persecución se suma al llegar', () => {
  const t = [];
  graba('carbon', SR, (c) => t.push(c));
  assert.deepEqual(
    t.map((c) => c.ya),
    [true, false],
  );
  const c = new Cabina(SR);
  c.sigue({ k: 1, ten: 1, vivo: true });
  c.carga(t[0]);
  c.pon('carbon');
  const a = fuerza(oye(c, 4));
  c.carga(t[1]);
  c.pon('carbon');
  assert.ok(a > 0.05 && fuerza(oye(c, 4)) > a);
  assert.ok(c.act.t.every(Boolean) && c.act.t.length === PISTAS.length);
});
