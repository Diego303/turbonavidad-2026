/** Los cuerpos de una sola malla: cómo se cosen y cómo llegan sus huesos a la gráfica. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { monta } from './ayuda.js';
import { NH } from '../src/actores/piel.js';
import { Cuerpo } from '../src/actores/cuerpo.js';
import { TRAJE } from '../src/actores/trajes.js';
import { HUESOS_T } from '../src/mundo/materiales.js';
import { cam } from '../src/nucleo/render.js';
import { TI } from '../src/nucleo/util.js';

const SUELTOS = ['chupon', 'tragaperras', 'ocas'],
  TIPOS = Object.keys(TRAJE).filter((t) => !SUELTOS.includes(t)),
  j = monta(1, 41),
  t = j.tropa;
for (const k of TIPOS) t.trae(k);
const mira = (p) => {
  cam.position.set(p.x + 8, p.y + 9, p.z + 8);
  cam.lookAt(p);
};
/** Un cuerpo ya colocado donde lo ve la cámara. */
const cuerpo = (tipo, o = {}) => {
  const c = new Cuerpo({ tipo, jug: tipo === 'cardo' || tipo === 'skup' });
  c.p.copy(j.jug.b.p);
  Object.assign(c, o);
  for (let i = 0; i < 30; i++) c.posa(1 / 60, null);
  mira(c.p);
  return c;
};
/** Dónde acaba un vértice, con la misma cuenta que la gráfica. */
const donde = (g, v, fila, o = new Vector3()) => {
  const { position: p, hue, pes } = g.attributes,
    d = HUESOS_T.value.image.data,
    f = fila * NH * 16;
  o.set(0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const w = pes.array[v * 4 + k] / 255,
      h = f + hue.array[v * 4 + k] * 16;
    if (!w) continue;
    const x = p.getX(v),
      y = p.getY(v),
      z = p.getZ(v);
    o.x += w * (d[h] * x + d[h + 1] * y + d[h + 2] * z + d[h + 3]);
    o.y += w * (d[h + 4] * x + d[h + 5] * y + d[h + 6] * z + d[h + 7]);
    o.z += w * (d[h + 8] * x + d[h + 9] * y + d[h + 10] * z + d[h + 11]);
  }
  return o;
};

test('cada vértice reparte justo el total entre huesos que existen, y su normal mide uno', () => {
  for (const k of TIPOS) {
    const { position, normal, hue, pes } = t.piel.b[k].g.attributes;
    for (let v = 0; v < position.count; v++) {
      const i = v * 4;
      assert.equal(
        pes.array[i] + pes.array[i + 1] + pes.array[i + 2] + pes.array[i + 3],
        255,
        `${k}: una milésima de menos son diez centímetros`,
      );
      assert.ok(Math.max(...hue.array.subarray(i, i + 4)) < NH, k);
      const n = Math.hypot(normal.getX(v), normal.getY(v), normal.getZ(v));
      assert.ok(n > 0.98 && n < 1.02, `${k}: normal de ${n}`);
    }
  }
});

test('cada malla trae dos más sencillas, y las tres ocupan lo mismo', () => {
  const suma = [0, 0, 0];
  for (const k of TIPOS) {
    const g = t.piel.b[k].g,
      p = g.attributes.position,
      [a, b, c] = g.userData.tramo.map(([de, n]) => {
        const q = new Box3();
        for (let i = de; i < de + n; i++) q.expandByPoint(new Vector3().fromBufferAttribute(p, g.index.array[i]));
        return { q, n: n / 3 };
      });
    assert.equal((a.n + b.n + c.n) * 3, g.index.count, k);
    [a, b, c].forEach((x, i) => (suma[i] += x.n));
    for (const [o, m] of [
      [b, 0.06],
      [c, 0.14],
    ])
      assert.ok(o.q.min.distanceTo(a.q.min) < m && o.q.max.distanceTo(a.q.max) < m, `${k}: ha encogido`);
  }
  assert.ok(suma[1] < suma[0] * 0.75 && suma[2] < suma[0] * 0.35, `${suma} triángulos`);
});

test('andando, pegando, cayendo o agachado, ningún vértice se sale del cuerpo', () => {
  const V = new Vector3();
  for (const k of TIPOS)
    for (const o of [{}, { vel: new Vector3(5, 0, 5), fase: 1.3 }, { golpeA: 0.4 }, { pata: 0.6 }, { aire: 1 }, { agacha: 1 }]) {
      const c = cuerpo(k, o);
      TI.value += 1 / 60;
      t.z();
      t.dibuja(c);
      const B = t.piel.b[k];
      assert.equal(B.n, 1, k);
      for (let v = 0; v < B.g.attributes.position.count; v += 7) {
        donde(B.g, v, 0, V);
        const d = Math.hypot(V.x - c.p.x, V.y - c.p.y - 0.9 * c.esc, V.z - c.p.z);
        assert.ok(d < 2.6 * c.esc, `${k} ${JSON.stringify(Object.keys(o))}: un vértice a ${d.toFixed(2)} m`);
      }
    }
});

test('cada cuerpo tiene su fila de huesos, y en el rastro va liso', () => {
  const a = cuerpo('tira'),
    b = cuerpo('tira'),
    c = cuerpo('cardo'),
    d = HUESOS_T.value.image.data;
  t.z();
  for (const q of [a, c, b]) t.dibuja(q);
  t.estela(c);
  t.f();
  const fila = (k) => [...t.piel.b[k].tu.t.g.attributes.fil.array].slice(0, t.piel.b[k].n);
  assert.deepEqual(fila('tira'), [0, 2]);
  assert.deepEqual(fila('cardo'), [1, 3]);
  const dd = HUESOS_T.value.image.data,
    liso = (f) => dd[f * NH * 16 + 15 + 48];
  assert.ok(d.length === dd.length);
  assert.deepEqual([liso(1), liso(3)], [0, 1]);
});

test('quien ha caído se apaga, y a quien se juega se le marca aunque lo tapen', () => {
  const a = cuerpo('tira'),
    b = cuerpo('tira'),
    c = cuerpo('cardo');
  b.rag = { t: 3 };
  c.rag = { t: 3 };
  t.z();
  t.dibuja(a);
  t.corta();
  for (const q of [b, c]) t.dibuja(q);
  t.estela(c);
  t.f();
  const d = HUESOS_T.value.image.data;
  assert.deepEqual(
    [0, 1, 2].map((f) => d[f * NH * 16 + 15 + 64]),
    [0, 1, 0],
  );
  const s = t.piel.b.cardo.s;
  assert.ok(s.visible && s.geometry.instanceCount === 1, 'solo él, sin su rastro');
  assert.equal(t.piel.b.tira.s.geometry.instanceCount, 1, 'de los guardias, solo los que siguen en pie');
});

test('hay sitio para todos los que pueden salir a la vez, y el que sobra no rompe nada', () => {
  const c = cuerpo('tira');
  t.z();
  for (let i = 0; i < t.piel.N + 5; i++) t.dibuja(c);
  assert.ok(t.piel.f0 <= t.piel.N);
  t.f();
});

test('al acabar el nivel se sueltan los huesos: si no, cada repetición deja tres texturas', () => {
  const w = monta(2, 41).w;
  let n = 0;
  for (const q of w.sueltan) for (const x of q.tx) x.addEventListener('dispose', () => n++);
  w.fin();
  assert.equal(n, 3);
});

test('los faldones se apartan de la pierna y vuelven solos', () => {
  const c = cuerpo('noel'),
    pasa = (n) => {
      for (let i = 0; i < n; i++) {
        TI.value += 1 / 60;
        c.posa(1 / 60, null);
        t.z();
        t.dibuja(c);
      }
    };
  pasa(40);
  const q = Math.abs(c.fal.a[1]);
  c.pata = 0.7;
  pasa(20);
  assert.ok(c.fal.a[1] > q + 0.2, 'el delantero derecho se levanta con la patada');
  c.pata = 0;
  pasa(90);
  assert.ok(Math.abs(Math.abs(c.fal.a[1]) - q) < 0.08, 'y cae');
});
