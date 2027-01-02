import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { monta, montaRiesgo } from './ayuda.js';
import { ponEstilo } from '../src/estilos/pon.js';
import { DE, HORAS } from '../src/estilos/horas.js';
import { NIVELES } from '../src/juego/niveles.js';
import { NEVADOS, OTROS } from '../src/mundo/mapaRiesgo.js';
import { G } from '../src/nucleo/util.js';
import { LUCES, MAT, UM } from '../src/mundo/materiales.js';
import { FX, cam } from '../src/nucleo/render.js';
import { Tanda } from '../src/actores/rig.js';
import { masa } from '../src/actores/modelo.js';
import { ROCA } from '../src/mundo/geo.js';

/** Pone la cámara a mirar a un punto, a la distancia de juego. */
const mira = (x, y, z, d = 26) => {
  cam.position.set(x + d * 0.5, y + d * 0.7, z + d * 0.5);
  cam.lookAt(x, y, z);
  cam.updateMatrixWorld();
};

test('todos los materiales salen de cuatro programas: compilar es lo que hacía esperar medio minuto', () => {
  assert.equal(new Set(Object.values(MAT).map((m) => m.vertexShader + m.fragmentShader + JSON.stringify(m.defines ?? 0))).size, 4);
  const w = monta(1).w;
  w.esc.traverse((o) => assert.ok(!o.isPointLight, 'las luces puntuales van en la tabla: una de Three obliga a compilar todo otra vez'));
});

test('a la gráfica solo van las luces que se ven, y caben siempre', () => {
  const w = monta(1).w,
    p = new T.Vector3(0, 2, 0);
  w.luces.length = 0;
  mira(0, 0, 0);
  w.luzP(0, 2, 0, '#fff', 10, 8);
  w.luzP(300, 2, 300, '#fff', 10, 8);
  w.luces.push({ p, c: new T.Color('#f00'), i: 0, d: 26, fija: true });
  w.alumbra(cam, p);
  assert.equal(UM.lzN.value, 1, 'ni la que no se ve ni la apagada');
  w.luces.at(-1).i = 60;
  w.alumbra(cam, p);
  assert.equal(UM.lzN.value, 2);
  assert.equal(UM.lzC.value[4], 60);
  for (let i = 0; i < 40; i++) w.luzP(i * 0.1, 1, 0, '#fff', 5, 6);
  w.alumbra(cam, p);
  assert.equal(UM.lzN.value, LUCES);
});

test('cada casilla del tablero sabe qué luces le llegan', () => {
  const w = monta(1).w;
  w.luces.length = 0;
  mira(0, 0, 0);
  for (const [x, z] of [
    [-7, 2],
    [5, 4],
    [0, -9],
  ])
    w.luzP(x, 2, z, '#fff', 10, 8);
  w.alumbra(cam, new T.Vector3());
  const a = UM.lzT.value.image.data;
  for (let x = -20; x < 20; x += 0.7)
    for (let z = -20; z < 20; z += 0.7) {
      const k = ((Math.floor(z / 3) & 63) * 64 + (Math.floor(x / 3) & 63)) * 4,
        hay = new Set(a.slice(k, k + 4));
      w.ve.forEach((q, i) => Math.hypot(q.p.x - x, q.p.z - z) < 4 && assert.ok(hay.has(i + 1), `falta la luz ${i} en ${x}, ${z}`));
    }
});

test('los pinos que se ven se dibujan; los que no, no', () => {
  const w = monta(1).w;
  const total = w.pinos.reduce((s, q) => s + q.ve.length, 0),
    f = new T.Frustum();
  assert.ok(total > 60);
  for (const [x, z] of [
    [0, 0],
    [30, -30],
    [-36, 10],
  ]) {
    mira(x, 0, z);
    w.alumbra(cam, new T.Vector3(x, 0, z));
    w.poda();
    f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let hay = 0;
    for (const { I, m, ve } of w.pinos) {
      /* 2, se ve; 1, solo entra su sombra: va detrás y la escena no lo dibuja */
      const n = ve.filter((v) => v > 1).length,
        som = ve.filter((v) => v > 0).length;
      hay += som;
      assert.equal(I.count, n);
      assert.equal(I.visible, som > 0);
      I.onBeforeShadow();
      assert.equal(I.count, som);
      I.onAfterShadow();
      assert.equal(I.count, n);
      for (let i = 0; i < ve.length; i++)
        for (const y of [1, 4, 8])
          if (f.containsPoint(new T.Vector3(m[i * 16 + 12], m[i * 16 + 13] + y * m[i * 16 + 5], m[i * 16 + 14])))
            assert.equal(ve[i], 2, 'falta un pino a la vista');
    }
    assert.ok(hay < total * 0.6, `${hay} de ${total}`);
  }
});

test('lo que se mueve nunca se escribe en la copia que la gráfica está leyendo', () => {
  const w = { esc: new T.Scene() },
    t = new Tanda(w, new T.BoxGeometry(), MAT.liso, 4),
    m = new T.Matrix4(),
    ya = [];
  const cuadro = (c) => {
    t.z();
    t.put(m.makeTranslation(ya.length, 0, 0), c);
    t.f();
    ya.push(t.m.instanceMatrix);
    return t.m.instanceColor.version;
  };
  const v = [1, 2, 3, 4, 5, 6].map(() => cuadro('#f00'));
  for (let i = 2; i < 6; i++) assert.equal(new Set(ya.slice(i - 2, i + 1)).size, 3);
  assert.deepEqual(v.slice(3), v.slice(0, 3), 'un color que no cambia no se vuelve a mandar');
  assert.equal(cuadro('#0f0'), v[0] + 1);
});

test('lo que trae un mapa, suelo, luz y partículas, no pasa al siguiente', () => {
  const foto = (w) => {
      ponEstilo(w);
      return JSON.stringify([
        Object.entries(UM).map(([k, u]) => (/^(lz|jugP|camP|somb|rayo|medio)/.test(k) ? 0 : u.value)),
        FX.suelo,
        FX.tono,
        [G.polvo, G.humo, G.pisa],
        [w.hemi, w.sol].map((l) => [l.color, l.intensity]),
        w.esc.fog.color,
        w.uN?.c.value,
      ]);
    },
    casa = foto(montaRiesgo(1, 12, 'media', { mapa: NEVADOS[0].n }).w);
  for (const { n } of OTROS) {
    assert.notEqual(foto(montaRiesgo(1, 12, 'media', { mapa: n }).w), casa, n);
    assert.equal(foto(montaRiesgo(1, 12, 'media', { mapa: NEVADOS[0].n }).w), casa, `después de ${n}`);
  }
});

test('a cualquier hora la nieve es clara, se lee de sombra a luz y no es del color de los conos', () => {
  for (const { mision, nom } of NIVELES) assert.ok(HORAS[DE[mision]], `«${nom}» no tiene hora`);
  for (const { n, hora } of NEVADOS) assert.ok(HORAS[hora], `«${n}» no tiene hora`);
  for (const [k, { suelo }] of Object.entries(HORAS)) {
    if (!suelo) continue;
    const [so, me, lu] = suelo.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)),
      cl = ([r, g, b]) => 0.3 * r + 0.55 * g + 0.15 * b;
    assert.ok(cl(me) > 0.62 && cl(me) - cl(so) > 0.2 && cl(lu) - cl(me) > 0.04, `${k}: los tres tonos no se separan`);
    assert.ok(me[0] - me[2] < 0.13, `${k}: la nieve tira a naranja y se come los conos`);
  }
});

/** Cuántas aristas de una malla no comparten dos caras: por ahí se ve a través. */
const abiertas = (g) => {
  const p = g.attributes.position,
    id = (i) => [0, 1, 2].map((k) => Math.round(p.array[(g.index ? g.index.array[i] : i) * 3 + k] * 1e4)).join(),
    n = g.index ? g.index.count : p.count,
    l = new Map();
  for (let i = 0; i < n; i += 3) {
    const t = [id(i), id(i + 1), id(i + 2)];
    if (new Set(t).size < 3) continue;
    for (const [a, b] of [
      [t[0], t[1]],
      [t[1], t[2]],
      [t[2], t[0]],
    ]) {
      const k = a < b ? a + '|' + b : b + '|' + a;
      l.set(k, (l.get(k) || 0) + 1);
    }
  }
  return [...l.values()].filter((v) => v % 2).length;
};

test('lo que acaba en punta por los dos lados queda cerrado: una bota no tiene agujeros', () => {
  const bota = [
    [-0.13, 0.05, 0.03],
    [0, 0.08, 0.06],
    [0.2, 0.09, 0.05],
    [0.27, 0.03, 0.02],
  ];
  assert.equal(abiertas(masa(bota, { n: 12, sub: 1 })), 0);
  /* una manga, en cambio, va abierta por abajo */
  assert.equal(
    abiertas(
      masa(
        [
          [0, 0.2, 0.2],
          [0.3, 0.1, 0.1],
          [0.35, 0.03, 0.03],
        ],
        { n: 12, sub: 1 },
      ),
    ),
    12,
  );
});

test('las rocas están enteras, miran hacia fuera y no se salen de donde chocan', () => {
  for (const sem of [1, 77, 4096, 913377]) {
    const g = ROCA(1, sem),
      p = g.attributes.position,
      n = g.attributes.normal;
    assert.equal(abiertas(g), 0, `semilla ${sem}`);
    for (let i = 0; i < p.count; i++) {
      assert.ok(Math.hypot(p.getX(i), p.getZ(i)) < 1.5, 'no se sale');
      assert.ok(p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i) > 0, 'hacia fuera');
    }
  }
});
