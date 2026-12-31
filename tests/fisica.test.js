import test from 'node:test';
import assert from 'node:assert/strict';
import { monta, montaRiesgo } from './ayuda.js';
import { PASO, mueve, rayo, tapa } from '../src/mundo/fisica.js';
import { rng, v3 } from '../src/nucleo/util.js';

test('el rayo por la rejilla da lo mismo que mirando todos los obstáculos', () => {
  const r = rng(7);
  let dan = 0;
  for (const j of [monta(1, 41), monta(8, 41), monta(13, 41), montaRiesgo(3, 5)]) {
    const { w } = j,
      M = w.tam / 2 - 4,
      /* el mismo mundo, pero con todo en cada casilla. Los dos marcan los mismos obstáculos: cada uno con su cuenta */
      todo = { h: (x, z) => w.h(x, z), sello: 1e9, rej: { get: () => w.cols } };
    w.cols[3].no = true;
    for (let i = 0; i < 2500; i++) {
      const x = (r() * 2 - 1) * M,
        z = (r() * 2 - 1) * M,
        o = v3(x, w.h(x, z) + r() * 7, z),
        a = r() * 6.283,
        d = v3(Math.sin(a), i % 3 ? 0 : r() * 2 - 1, Math.cos(a));
      /* también de frente a los ejes, en vertical y desde el borde de una casilla */
      if (i % 11 === 0) d.x = 0;
      if (i % 13 === 0) d.z = 0;
      if (i % 17 === 0) o.x = Math.round(o.x / 4) * 4;
      if (d.length() < 0.01) d.y = -1;
      d.normalize();
      const L = [0.3, 2, 13, 30, 60][i % 5],
        ig = i % 7 ? null : w.cols[(r() * w.cols.length) | 0],
        p = rayo(w, o, d, L, ig),
        q = rayo(todo, o, d, L, ig);
      if (q?.c) dan++;
      assert.equal(p?.c, q?.c, `rayo ${i}`);
      assert.equal(p?.d, q?.d, `rayo ${i}`);
      assert.deepEqual(p?.n, q?.n, `rayo ${i}`);
    }
  }
  assert.ok(dan > 2000, `solo ${dan} dan en algo`);
});

test('poner y quitar obstáculos deja la rejilla de rutas como si se hiciera entera', () => {
  const r = rng(3);
  for (const { w } of [monta(8, 41), montaRiesgo(1, 5)]) {
    w.rejilla();
    for (let i = 0; i < 60; i++) {
      if (i % 3) w.saca(w.cols[(r() * w.cols.length) | 0]);
      else {
        const x = r() * 80 - 40,
          z = r() * 80 - 40,
          y = w.h(x, z);
        w.rehaz(i % 2 ? w.cil(x, z, 1 + r(), y - 1, y + 2) : w.caja(x, z, 1 + r() * 3, 0.4, r() * 6, y - 1, y + 2));
      }
      if (i % 10 === 9) {
        const a = w.cg;
        w.rejilla();
        assert.deepEqual(a, w.cg, `cambio ${i}`);
      }
    }
  }
});

/** Una rampa suelta en claro, girada `yaw`, que sube 3 m en 10 por su eje z local. */
const conRampa = (yaw) => {
  const w = monta(8, 41).w,
    X = -14,
    Z = -6;
  for (const c of w.cols) c.no = true;
  const c = w.caja(X, Z, 1.5, 5, yaw, 1.3, 1.5, { inc: 0.3 }),
    /* punto del suelo a `a` de lado y `l` a lo largo de la rampa */
    en = (a, l) => v3(X + a * Math.cos(yaw) + l * Math.sin(yaw), 0, Z - a * Math.sin(yaw) + l * Math.cos(yaw));
  return { w, c, en };
};
const cuerpo = (p) => ({ p, v: v3(), r: 0.34, h: 1.5, suelo: true });

test('un murete que no se sube andando se rodea: quien persigue no se queda empujándolo', () => {
  for (const alto of [0.3, PASO + 0.03, PASO + 0.1, 1.2]) {
    const { w } = monta(8, 41),
      X = -14,
      Z = -6;
    for (const c of w.cols) c.no = true;
    const y = Math.max(...[-4, -2, 0, 2, 4].map((l) => w.h(X, Z + l)));
    w.caja(X, Z, 0.3, 4, 0, y - 2, y + alto);
    w.cg = null;
    w.rejilla();
    const m = w.mapa([[X - 4, Z]]),
      b = cuerpo(v3(X + 4, w.h(X + 4, Z), Z)),
      o = v3();
    let d = 99,
      lado = 0;
    for (let i = 0; i < 120 * 6 && d > 1; i++) {
      if (w.baja(b.p.x, b.p.z, o, m)) b.v.set(o.x * 4, b.v.y, o.z * 4);
      mueve(w, b, 1 / 120);
      d = Math.hypot(b.p.x - (X - 4), b.p.z - Z);
      lado = Math.max(lado, Math.abs(b.p.z - Z));
    }
    assert.ok(d <= 1, `con ${alto.toFixed(2)} m de alto se queda a ${d.toFixed(1)} m`);
    assert.equal(lado > 3, alto > PASO, `con ${alto.toFixed(2)} m: ${alto > PASO ? 'se rodea' : 'se pasa por encima'}`);
  }
});

test('rampa: se sube y se baja andando sin saltos; de lado es una pared y por debajo se pasa', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, 0.6]) {
    const { w, c, en } = conRampa(yaw);
    for (const s of [1, -1]) {
      const b = cuerpo(en(0, -6.5 * s)),
        d = en(0, 1)
          .sub(en(0, 0))
          .multiplyScalar(7.9 * s);
      b.p.y = s < 0 ? 3 : 0;
      if (s < 0) b.p.copy(en(0, 4.8)).setY(tapa(c, 0, 4.8));
      let y = b.p.y;
      for (let i = 0; i < 165; i++) {
        b.v.x = d.x;
        b.v.z = d.z;
        b.v.y -= 24 / 120;
        mueve(w, b, 1 / 120);
        assert.ok(b.suelo, `giro ${yaw}: despega a ${b.p.y}`);
        assert.ok(Math.abs(b.p.y - y) < 0.12 || i < 2, `giro ${yaw}: salta de ${y} a ${b.p.y}`);
        y = b.p.y;
      }
      s > 0 ? assert.ok(b.p.y > 2.5, `giro ${yaw}: solo llega a ${b.p.y}`) : assert.ok(b.p.y < 0.05);
    }
    /* de lado, donde ya es alta */
    const l = cuerpo(en(3, -1)),
      a = en(-1, 0).sub(en(0, 0)).multiplyScalar(7.9);
    const q = cuerpo(en(3, 4.6));
    for (let i = 0; i < 90; i++)
      for (const b of [l, q]) {
        b.v.x = a.x;
        b.v.z = a.z;
        b.v.y -= 24 / 120;
        mueve(w, b, 1 / 120);
      }
    assert.ok(l.p.distanceTo(en(1.84, -1)) < 0.15, `giro ${yaw}: la atraviesa de lado`);
    assert.ok(q.p.distanceTo(en(3, 4.6)) > 5 && q.p.y < 0.05, `giro ${yaw}: por debajo no se pasa`);
  }
});

test('rampa: los rayos dan donde está, no donde estaría una caja recta', () => {
  for (const yaw of [0, Math.PI / 2, 0.6]) {
    const { w, c, en } = conRampa(yaw);
    for (const l of [-4, -1, 2, 4.5]) {
      const o = en(0.4, l).setY(9),
        r = rayo(w, o, v3(0, -1, 0), 20);
      assert.equal(r.c, c);
      assert.ok(Math.abs(o.y - r.d - tapa(c, 0.4, l)) < 1e-3);
    }
    /* por encima del pie de la rampa y contra ella más arriba */
    const o = en(0, -7).setY(1.5),
      r = rayo(w, o, en(0, 1).sub(en(0, 0)), 30);
    assert.ok(Math.abs(r.d - 7) < 0.02, `giro ${yaw}: da a ${r.d}`);
  }
});
