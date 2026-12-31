/** Tragaperras: las monedas que no se pierden, el Empujón, el rebote, la riñonera que pesa y la vuelta de todas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pinceles } from '../src/juego/heroes/pinceles.js';
import { TRAGA } from '../src/juego/heroes/tragaperras.js';
import { v3 } from '../src/nucleo/util.js';
import { alcanza, anda, calma, cerca, conAzar, da, montaRiesgo, saco } from './ayuda.js';

/** Etapa vacía con él en un claro y un saco en cada `[x, z, tipo]`, en metros. */
const mesa = (sacos = [], vida, sem = 5) => {
  const j = calma(1, sem, 'media', { per: 'tragaperras' });
  j.malos.length = 0;
  const m = sacos.map(([x, z, tipo]) => {
    const q = saco(j, x, z, tipo, vida);
    q.b.p.set(j.jug.b.p.x + x, j.jug.b.p.y, j.jug.b.p.z + z);
    q.b.v.set(0, 0, 0);
    q.est = 'caza';
    return q;
  });
  j.rie.crit = 0;
  return { j, h: j.per, r: j.rie, m, p: j.jug.b.p };
};
/** Lo lleva a un sitio con el paso libre hacia +x: 3 m por detrás y 17 por delante. */
const aClaro = (sacos, vida) => {
  for (let sem = 1; sem < 30; sem++) {
    const t = mesa([], vida, sem),
      { j, p } = t;
    for (let x = -30; x < 30; x += 2)
      for (let z = -40; z < 40; z += 2) {
        let ok = true;
        for (let k = -4; ok && k <= 17; k++)
          ok = [-1.2, 0, 1.2].every((q) => j.w.libre(x + k, z + q, 0.7) && Math.abs(j.w.h(x + k, z + q) - j.w.h(x, z)) < 0.6);
        if (!ok) continue;
        p.set(x, j.w.h(x, z), z);
        t.m = sacos.map(([a, b, tipo]) => {
          const q = saco(j, a, b, tipo, vida);
          q.b.p.set(x + a, p.y, z + b);
          q.est = 'caza';
          return q;
        });
        return t;
      }
  }
  assert.fail('no hay sitio');
};
const X = v3(1, 0, 0),
  tira = (j, f = X) => {
    const p = j.jug.b.p;
    j.cdA = 0;
    return j.per.dispara(v3(p.x, p.y + 1.05, p.z), f);
  },
  empuja = (j, x, z = 0) => j.per.movil(v3(), X, x, z),
  todas = (j) => j.per.bol + j.per.mon.length + j.balas.filter((b) => b.mia && !b.f).length,
  /** Vida que quita `f`, en múltiplos del base. */
  quita = (j, m, f) => {
    const v = m.vida;
    f();
    return (v - m.vida) / j.rie.dano;
  },
  /** Una moneda ya posada a (x, z) metros de él. */
  pon = (j, x, z) => {
    const p = j.jug.b.p,
      m = j.per.deja(p.clone(), v3(p.x + x, p.y, p.z + z));
    j.per.bol--;
    Object.assign(m, { est: 'suelo', t: 0 });
    m.b.set(p.x + x, p.y, p.z + z);
    m.p.copy(m.b);
    return m;
  };

test('calderilla: 0,75 de golpe, bota hacia él y se recoge al pasar', () => {
  const { j, h, m, p } = mesa([[7, 0]]);
  conAzar(0.99, () => {
    cerca(
      quita(j, m[0], () => {
        assert.ok(tira(j));
        anda(j, 0.7);
      }),
      TRAGA.moneda.d,
      0.01,
    );
  });
  assert.equal(h.bol, TRAGA.bolsa - 1);
  assert.equal(h.mon.length, 1);
  assert.equal(h.mon[0].est, 'suelo');
  assert.ok(h.mon[0].b.distanceTo(m[0].b.p) < TRAGA.moneda.bota + 0.8);
  assert.ok(h.mon[0].b.distanceTo(p) < m[0].b.p.distanceTo(p) - 1.5, 'se queda a sus pies');
  p.x = h.mon[0].b.x - 0.6;
  p.z = h.mon[0].b.z;
  anda(j, 0.05);
  assert.equal(h.mon.length, 0);
  assert.equal(h.bol, TRAGA.bolsa);
});

test('sin monedas no tira', () => {
  const { j, h } = mesa();
  h.bol = 0;
  for (let i = 0; i < TRAGA.bolsa; i++) h.mon.push({ ...pon(j, 20, 0), lejos: false });
  h.mon.length = TRAGA.bolsa;
  h.bol = 0;
  assert.equal(tira(j), false);
  assert.equal(j.balas.length, 0);
});

test('siempre hay doce, pase lo que pase, y la que queda donde no se llega andando lo sabe', () => {
  for (const sem of [3, 11, 24]) {
    const j = montaRiesgo(1 + (sem % 4), sem, 'media', { per: 'tragaperras' }),
      h = j.per;
    j.rie.vida = j.rie.vidaM = 1e9;
    const va = alcanza(j.w, j.jug.b.p.x, j.jug.b.p.z),
      mal = new Map();
    anda(j, 20, (i) => {
      const a = i * 0.013;
      if (i % 20 === 0) tira(j, v3(Math.sin(a), 0, Math.cos(a)));
      if (i % 170 === 90) empuja(j, Math.cos(a), Math.sin(a));
      if (i % 600 === 599) h.especial();
      if (i % 90 === 45) j.patea(v3(Math.sin(a), 0, Math.cos(a)));
      if (i % 40 === 0) assert.equal(todas(j), TRAGA.bolsa, `semilla ${sem}, paso ${i}`);
      for (const m of h.mon) if (m.est === 'suelo' && !m.lejos) mal.set(m, va(m.b.x, m.b.z) ? 0 : (mal.get(m) || 0) + 1);
      for (const n of mal.values()) assert.ok(n < 3, `semilla ${sem}: moneda donde no se llega`);
    });
    anda(j, 1);
    assert.equal(todas(j), TRAGA.bolsa);
  }
});

test('la que cae donde no se llega vuelve sola a los 8 s', () => {
  const { j, h } = mesa(),
    m = pon(j, 14, 0);
  m.lejos = true;
  anda(j, TRAGA.vuelve - 0.5);
  assert.equal(h.mon.length, 1);
  anda(j, 2.5);
  assert.equal(h.mon.length, 0);
  assert.equal(h.bol, TRAGA.bolsa);
});

test('empujón: sale 9 m hacia donde se mueve, suelta una moneda y gasta una de dos cargas', () => {
  const { j, h, p } = aClaro([]),
    a = p.clone();
  empuja(j, 1);
  assert.equal(h.aSalvo, true);
  anda(j, 0.32);
  assert.equal(h.vue, null);
  assert.ok(Math.abs(p.x - a.x - TRAGA.empujon.lejos) < 1.6, `ha ido a ${(p.x - a.x).toFixed(1)}`);
  assert.equal(h.cg, 1);
  assert.equal(h.mon.length, 1);
  assert.equal(h.car, 1);
  empuja(j, -1);
  assert.equal(h.cg, 0);
  anda(j, 0.05);
  const x = p.x;
  empuja(j, 1);
  assert.ok(p.x === x, 'sin cargas no sale');
});

test('empujón: con algo que pese detrás llega más lejos', () => {
  const lejos = (s) => {
    const { j, p } = aClaro(s),
      x = p.x;
    empuja(j, 1);
    anda(j, 0.42);
    return p.x - x;
  };
  const a = lejos([]),
    b = lejos([[-1.8, 0, 'bruto']]);
  assert.ok(b > a + 3, `${a.toFixed(1)} y ${b.toFixed(1)}`);
});

test('empujón: al ligero de detrás lo lanza al otro lado; al pesado, no lo mueve', () => {
  const { j, m } = aClaro([
      [-1.6, 0, 'tira'],
      [-2, 0.6, 'bruto'],
    ]),
    [a, b] = m.map((q) => q.b.p.x);
  delete m[0].piensa;
  empuja(j, 1);
  anda(j, 0.3);
  assert.ok(m[0].b.p.x < a - 2, `ligero: ${(m[0].b.p.x - a).toFixed(1)}`);
  assert.ok(Math.abs(m[1].b.p.x - b) < 0.6);
});

test('rebote: caer en una moneda la recoge y devuelve la carga; el rumbo se corrige hacia ella', () => {
  const { j, h, p } = aClaro([]),
    m = pon(j, 9, 1.3);
  assert.equal(h.blanco(1, 0, 9), m);
  empuja(j, 1);
  anda(j, 0.4);
  assert.equal(h.cg, TRAGA.empujon.cargas);
  assert.equal(h.car, 2);
  assert.ok(!h.mon.includes(m));
  assert.ok(Math.hypot(p.x - m.b.x, p.z - m.b.z) < 3);
});

test('las cargas vuelven de una en una', () => {
  const { j, h } = mesa();
  h.cg = 0;
  h.cdE = h.maxE = TRAGA.empujon.cd;
  anda(j, TRAGA.empujon.cd + 0.1);
  assert.equal(h.cg, 1);
  anda(j, TRAGA.empujon.cd);
  assert.equal(h.cg, 2);
});

test('carrerilla: sube velocidad y daño, se pierde de dos en dos con cada golpe y se acaba', () => {
  const { j, h, r } = mesa(),
    v = h.vel;
  for (let i = 0; i < 9; i++) h.corre();
  assert.equal(h.car, TRAGA.carrerilla.tope);
  cerca(h.vel / v, 1 + TRAGA.carrerilla.vel * 5);
  cerca(h.brio, 1 + TRAGA.carrerilla.d * 5);
  r.pupa(5);
  assert.equal(h.car, 3);
  anda(j, TRAGA.carrerilla.t + 0.1);
  assert.equal(h.car, 0);
});

test('riñonazo: pega y empuja según lo llena que vaya', () => {
  const con = (n) => {
    const { j, h, m } = mesa([[1.5, 0]]);
    for (let i = n; i < TRAGA.bolsa; i++) pon(j, 30, 0);
    assert.equal(h.bol, n);
    j.mir.copy(m[0].b.p);
    return [
      h.lejos,
      conAzar(0.99, () =>
        quita(j, m[0], () => {
          j.patea(X.clone());
          anda(j, 0.05);
        }),
      ),
    ];
  };
  const [l0, d0] = con(0),
    [l1, d1] = con(TRAGA.bolsa);
  cerca(d0, TRAGA.golpe.d, 0.02);
  cerca(d1, TRAGA.golpe.d + TRAGA.golpe.mas * TRAGA.bolsa, 0.02);
  assert.deepEqual([l0, l1], TRAGA.golpe.lejos);
});

test('lo mío es mío: vuelven todas, cada una da una vez a cada uno y sin monedas fuera no gasta', () => {
  const { j, h, m } = mesa([
    [5, 0],
    [8, 0.2],
  ]);
  h.especial();
  assert.ok(h.cdQ <= 0, 'no gasta');
  for (const z of [-0.2, 0, 0.2]) pon(j, 13, z);
  conAzar(0.99, () => {
    const v = m.map((q) => q.vida);
    h.especial();
    anda(j, 1);
    for (const [i, q] of m.entries()) cerca((v[i] - q.vida) / j.rie.dano, 3 * TRAGA.cobro.d, 0.02);
  });
  assert.equal(h.bol, TRAGA.bolsa);
  assert.ok(h.cdQ > TRAGA.cobro.cd - 1.2);
});

test('las de los objetos no salen de la bolsa ni se quedan en el suelo', () => {
  const { j, h } = mesa([[6, 0]]);
  da(j, 'baston', 3);
  h.repite(X);
  assert.equal(h.bol, TRAGA.bolsa);
  anda(j, 0.6);
  assert.equal(h.mon.length, 0);
  assert.equal(h.bol, TRAGA.bolsa);
});

test('el camino hasta cada moneda va por el suelo, a trozos y apagado en las puntas', () => {
  const { j, p } = aClaro([]),
    P = new Pinceles(j, { guiones: true }),
    lee = (l) => {
      P.z();
      P.camino(v3(p.x + l, j.w.h(p.x + l, p.z), p.z), p, '#ff9416');
      const q = P.t.guion;
      return Array.from({ length: q.n }, (_, i) => Array.from(q.tu.t.m.array.slice(i * 16, i * 16 + 16)));
    },
    g = lee(12);
  assert.ok(g.length > 8 && g.length < 15, `${g.length} guiones en 12 m`);
  const x = g.map((e) => e[12] - p.x);
  for (const [i, e] of g.entries()) {
    const alto = e[13] - j.w.h(e[12], e[14]);
    assert.ok(alto > 0.04 && alto < 0.6, `a ${alto.toFixed(2)} m del suelo`);
    /* cuánto se ve va en el alto del guion */
    assert.ok(e[5] > 0 && e[5] < 1, 'nunca opaco');
    if (i) assert.ok(x[i - 1] - x[i] > 2 * Math.hypot(e[8], e[10]) * 0.5 + 0.2, 'entre uno y otro queda hueco');
  }
  const ve = g.map((e) => e[5]);
  assert.ok(ve[0] < Math.max(...ve) && ve.at(-1) < Math.max(...ve));
  assert.equal(lee(1.2).length, 0, 'pegada a él no hace falta camino');
  assert.equal(new Pinceles(j).t.guion, undefined, 'el material, solo para quien lo pide');
});
