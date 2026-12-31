/** El cabr*n de las ocas: a quién van, cómo se enfadan, el único salto por su cuenta, el susto, el vuelo, la garrota y el Silbido. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { OCAS } from '../src/juego/heroes/ocas.js';
import { BOTIN, delBotin } from '../src/juego/botin.js';
import { RIE } from '../src/juego/riesgo.js';
import { v3 } from '../src/nucleo/util.js';
import { alcanza, anda, calma, cerca, conAzar, da, montaRiesgo, saco } from './ayuda.js';

const mesa = (sem = 5) => {
  const j = calma(1, sem, 'media', { per: 'ocas' });
  j.malos.length = 0;
  j.rie.crit = 0;
  return { j, h: j.per, r: j.rie, l: j.per.l, p: j.jug.b.p };
};
/** Uno quieto justo a (x, z) metros de él. */
const pone = (j, x, z, vida = 5000, tipo = 'bruto') => {
  const p = j.jug.b.p,
    q = saco(j, x, z, tipo, vida);
  q.b.p.set(p.x + x, p.y, p.z + z);
  q.b.v.set(0, 0, 0);
  q.est = 'caza';
  return q;
};
/** Lo lleva a un llano sin nada: 4 m por detrás y 19 hacia +x. */
const aClaro = (sacos = [], vida) => {
  for (let sem = 1; sem < 40; sem++) {
    const t = mesa(sem),
      { j, p } = t;
    for (let x = -36; x < 24; x += 2)
      for (let z = -40; z < 40; z += 2) {
        let ok = true;
        for (let k = -4; ok && k <= 19; k++)
          ok = [-2.4, 0, 2.4].every((q) => j.w.libre(x + k, z + q, 0.6) && Math.abs(j.w.h(x + k, z + q) - j.w.h(x, z)) < 0.6);
        if (!ok) continue;
        p.set(x, j.w.h(x, z), z);
        j.w.campo(x, z);
        t.m = sacos.map(([a, b]) => pone(j, a, b, vida));
        return t;
      }
  }
  assert.fail('no hay sitio');
};
const X = v3(1, 0, 0),
  hacia = (j, m) => {
    const p = j.jug.b.p;
    return v3(m.b.p.x - p.x, 0, m.b.p.z - p.z).normalize();
  },
  lanza = (j, m) => {
    const p = j.jug.b.p,
      f = m ? hacia(j, m) : X;
    j.mirE = m || null;
    j.cdA = 0;
    return j.per.dispara(v3(p.x + f.x * 0.3, p.y + 1.05, p.z + f.z * 0.3), f);
  },
  garrotazo = (j, m) => {
    j.pataH = new Set();
    j.per.golpea(hacia(j, m));
    return j.pataHaz(hacia(j, m));
  },
  /** Vida que quita `f`, en múltiplos del base. */
  quita = (j, m, f) => {
    const v = m.vida;
    f();
    return (v - m.vida) / j.rie.dano;
  },
  est = (l) => l.map((o) => o.est).join(' '),
  /** La deja ya picando a `m`. */
  pega = (h, o, m) => {
    o.est = 'pica';
    o.o = m;
    o.p.copy(m.b.p);
    o.tP = OCAS.pica.cada;
    o.a = o.i;
  };

test('sale con cinco, en fila detrás de él y con La Jefa la primera', () => {
  const { j, h, l, p } = mesa();
  assert.equal(l.length, 5);
  assert.deepEqual(
    l.map((o) => o.jefa),
    [true, false, false, false, false],
  );
  anda(j, 0.6);
  const d = l.map((o) => Math.hypot(o.p.x - p.x, o.p.z - p.z));
  for (let i = 1; i < 5; i++) assert.ok(d[i] > d[i - 1], `${d}`);
  assert.ok(d[4] < 5);
  cerca(h.coraza, 1 - 5 * OCAS.guarda, 1e-9);
});

test('cada una que lleva al lado le quita un 5 % del daño', () => {
  const golpe = (fuera) => {
    const { j, r, l } = mesa();
    r.vida = r.vidaM = 1e6;
    for (let i = 0; i < fuera; i++) l[4 - i].est = 'susto';
    j.pupa(10, v3(1, 0, 0), null);
    return 1e6 - r.vida;
  };
  conAzar(0.99, () => cerca(golpe(0) / golpe(5), 0.75, 0.02));
});

test('lanzada quita 0,6 y luego se queda picando, 0,35 cada 0,4 s', () => {
  const { j, l, m } = aClaro([[7, 0]]);
  conAzar(0.99, () => {
    cerca(
      quita(j, m[0], () => {
        assert.ok(lanza(j, m[0]));
        anda(j, 0.3);
      }),
      OCAS.lanza.d,
      0.01,
    );
    assert.equal(l.filter((o) => o.est === 'pica').length, 1);
    cerca(
      quita(j, m[0], () => anda(j, OCAS.pica.cada * 4)),
      OCAS.pica.d * 4,
      0.01,
    );
  });
});

test('no eligen: con alguien al lado y sin que él las mande, no se mueven', () => {
  const { j, l, m } = aClaro([
    [3, 0],
    [4, 1.5],
  ]);
  anda(j, 3);
  assert.equal(est(l), 'mano mano mano mano mano');
  assert.ok(m.every((q) => q.vida === q.vidaM));
});

test('La Jefa sale la última y pega un 50 % más', () => {
  const { j, l, m } = aClaro([[7, 0]]);
  conAzar(0.99, () => {
    for (let i = 0; i < 4; i++) {
      lanza(j, m[0]);
      assert.equal(l[0].est, 'mano');
      anda(j, 0.05);
    }
    anda(j, 0.4);
    lanza(j, m[0]);
    assert.equal(l[0].est, 'bala');
    anda(j, 0.35);
    assert.equal(l[0].est, 'pica');
    for (const o of l) o.tP = 9;
    l[0].tP = 0.001;
    cerca(
      quita(j, m[0], () => anda(j, 0.05)),
      OCAS.pica.d * OCAS.jefa,
      0.01,
    );
  });
});

test('mala leche: un enfado cada 2 s, hasta tres, y al volver se le pasa', () => {
  const { j, h, l, m } = aClaro([[7, 0]]);
  pega(h, l[1], m[0]);
  conAzar(0.99, () => {
    for (const n of [1, 2, 3, 3]) {
      anda(j, OCAS.enfado.cada + 0.01);
      assert.equal(l[1].enf, n);
    }
    l[1].tP = 0.001;
    cerca(
      quita(j, m[0], () => anda(j, 0.03)),
      OCAS.pica.d * (1 + 3 * OCAS.enfado.mas),
      0.01,
    );
  });
  l[1].est = 'vuelve';
  anda(j, 1.5);
  assert.equal(l[1].est, 'mano');
  assert.equal(l[1].enf, 0);
});

test('si el suyo cae salta a otro a menos de 5 m, una vez, y luego vuelve', () => {
  const { j, h, l, m } = aClaro([
    [7, 0],
    [10, 0],
    [13, 0],
  ]);
  pega(h, l[1], m[0]);
  m[0].cae(X, 5, 2, 'fuego', 0);
  m[0].ko || ((m[0].vida = 1), m[0].cae(X, 5, 2, 'fuego', 0));
  assert.ok(m[0].ko);
  anda(j, 0.6);
  assert.equal(l[1].o, m[1]);
  assert.equal(l[1].est, 'pica');
  m[1].vida = 1;
  anda(j, 0.6);
  assert.ok(m[1].ko);
  anda(j, 2);
  assert.equal(l[1].est, 'mano');
  assert.equal(m[2].vida, m[2].vidaM);
});

test('sin ninguna en la mano, el clic manda a la más cercana a por quien señala', () => {
  const { j, h, l, m } = aClaro([
    [6, 2],
    [12, -2],
  ]);
  for (const o of l) pega(h, o, m[0]);
  l[3].p.copy(m[1].b.p);
  assert.ok(lanza(j, m[1]));
  assert.equal(l.filter((o) => o.o === m[1]).length, 1);
  assert.equal(l[3].o, m[1]);
  assert.equal(j.balas.length, 0);
  anda(j, 0.5);
  assert.equal(l[3].est, 'pica');
});

test('si él se aleja más de 22 m, vuelven', () => {
  const { j, h, l, m, p } = aClaro([[7, 0]]);
  pega(h, l[1], m[0]);
  p.x = m[0].b.p.x - OCAS.correa - 1;
  j.jug.b.v.set(0, 0, 0);
  anda(j, 0.05);
  assert.equal(l[1].est, 'vuelve');
});

test('una explosión o el pisotón de un jefe las deja fuera 2 s', () => {
  for (const f of [(j, q) => j.explota({ p: q.clone() }, 3.3, 0), (j, q) => j.rie.zona(q, 3, null)]) {
    const { j, h, l, m, p } = aClaro([[9, 0]]);
    pega(h, l[1], m[0]);
    pega(h, l[2], m[0]);
    l[2].p.x = p.x + 3;
    f(j, m[0].b.p);
    assert.equal(l[1].est, 'susto');
    assert.notEqual(l[2].est, 'susto');
    assert.equal(l[3].est, 'mano');
    anda(j, OCAS.susto - 0.1);
    assert.equal(l[1].est, 'susto');
    anda(j, 3);
    assert.equal(l[1].est, 'mano');
  }
});

test('los picotazos casi no activan objetos: un 10 %', () => {
  const { j, h, r, l, m } = aClaro([[7, 0]]),
    sec = r.sec.bind(r),
    v = [];
  r.sec = (q, d, de, cad) => (v.push([de, cad?.a]), sec(q, d, de, cad));
  pega(h, l[1], m[0]);
  anda(j, 1);
  assert.ok(v.length >= 2);
  for (const [de, a] of v) assert.deepEqual([de, a], ['pico', 0.1]);
  for (const k of ['oca', 'uve', 'culo']) assert.ok(RIE.activa[k] < 1, k);
});

test('garrotazo: 1,8, y todas las sueltas van a por ese y pican un 30 % más deprisa', () => {
  const { j, h, l, m } = aClaro([
    [1.5, 0],
    [9, 1],
  ]);
  for (const i of [1, 2, 3]) pega(h, l[i], m[1]);
  conAzar(0.99, () => {
    cerca(
      quita(j, m[0], () => garrotazo(j, m[0])),
      OCAS.garrota.d,
      0.01,
    );
    m[0].b.v.set(0, 0, 0);
    anda(j, 0.8);
    assert.deepEqual(
      [1, 2, 3].map((i) => l[i].o === m[0] && l[i].est),
      ['pica', 'pica', 'pica'],
    );
    assert.equal(l[4].est, 'mano');
    for (const i of [2, 3]) l[i].est = 'mano';
    l[1].enf = OCAS.enfado.tope;
    let n = 0;
    const sec = j.rie.sec.bind(j.rie);
    j.rie.sec = (...a) => (n++, sec(...a));
    l[1].tP = 0.001;
    anda(j, 2.45);
    assert.equal(n, Math.floor((2.45 * OCAS.garrota.prisa) / OCAS.pica.cada) + 1);
    anda(j, 1);
    assert.equal(h.mk, null);
  });
});

test('vuelo regional: 15 m con las cinco, 7 con ninguna, por encima de todo y sin que le den', () => {
  for (const [n, L] of [
    [5, 15],
    [2, 10.2],
    [0, 7],
  ]) {
    const { j, h, l, p } = aClaro(),
      x = p.x;
    for (let i = n; i < 5; i++) ((l[i].est = 'susto'), (l[i].t = 9));
    h.movil(v3(), X, 1, 0);
    let alto = 0;
    anda(j, 1.3, () => {
      alto = Math.max(alto, p.y);
      if (h.vue) assert.ok(h.aSalvo);
    });
    assert.equal(h.vue, null);
    assert.ok(alto - p.y > 2, `sube ${alto - p.y}`);
    cerca(p.x - x, L, 1);
    assert.ok(h.cdE > 0);
  }
});

test('pasa por encima de una casa y cae donde se puede andar', () => {
  let n = 0;
  for (const sem of [2, 7, 13, 21]) {
    const { j, h, p } = mesa(sem),
      { w } = j,
      va = alcanza(w, p.x, p.z);
    for (let i = 0; i < 400 && n < 12; i++) {
      const a = i * 2.4,
        r = 3 + (i % 40),
        x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      if (!w.libre(x, z, 0.6) || !va(x, z)) continue;
      const u = v3(Math.sin(i), 0, Math.cos(i));
      if (w.techo(x + u.x * 5, z + u.z * 5) - w.h(x, z) < 2.5) continue;
      n++;
      p.set(x, w.h(x, z), z);
      w.campo(x, z);
      h.cdE = 0;
      h.movil(v3(), u, u.x, u.z);
      anda(j, 1.5, () => {
        const v = h.vue;
        if (!v) return;
        const k = v.s / v.l,
          tope = v.a.y + (v.b.y - v.a.y) * k + OCAS.vuelo.tope;
        if (k > 0.3 && k < 0.64)
          assert.ok(p.y > Math.min(w.techo(p.x, p.z), tope) - 0.4, `semilla ${sem}, ${k}: ${p.y} y ${w.techo(p.x, p.z)}`);
      });
      assert.ok(w.libre(p.x, p.z, 0.3), `semilla ${sem}: cae dentro de algo`);
      assert.ok(va(p.x, p.z), `semilla ${sem}: cae donde no se llega`);
    }
  }
  assert.ok(n >= 8, `solo ${n} casos`);
});

test('en el aire puede seguir lanzando, y cada una le acorta el vuelo', () => {
  const vuela = (tira) => {
    const { j, h, p, m } = aClaro([[16, 2]]),
      x = p.x;
    h.movil(v3(), X, 1, 0);
    let n = 0;
    anda(j, 1.3, (i) => {
      if (tira && h.vue && i && i % 20 === 0 && n < 2) (lanza(j, m[0]), n++);
    });
    return p.x - x;
  };
  const a = vuela(false),
    b = vuela(true);
  assert.ok(a - b > 2, `${a} y ${b}`);
});

test('silbido: vuelven arrasando el pasillo, enfadadas pegan más, y La Jefa remata tarde', () => {
  const { j, h, l, m } = aClaro([
    [8, 0],
    [17, 0],
    [8, 7],
  ]);
  for (const i of [1, 2, 3, 4]) pega(h, l[i], m[1]);
  l[1].enf = 3;
  conAzar(0.99, () => {
    j.mirE = m[0];
    const v = m.map((q) => q.vida),
      pico = j.rie.sec;
    j.rie.sec = () => {};
    h.especial(X);
    assert.ok(l.every((o) => o.est === 'uve'));
    anda(j, OCAS.silbido.forma + OCAS.silbido.pasa + 0.05);
    const Q = OCAS.silbido,
      uno = (v[0] - m[0].vida) / j.rie.dano;
    /* las del centro lo cogen; las de fuera pasan a los lados */
    assert.ok(uno >= Q.d * 2 - 0.01 && uno <= Q.d * 4 + Q.mas * 3 + 0.01, `${uno}`);
    assert.ok(m[1].vida < v[1]);
    assert.equal(m[2].vida, v[2]);
    assert.equal(est(l.slice(1)), 'mano mano mano mano');
    assert.equal(l[1].enf, 0);
    assert.equal(l[0].est, 'uve');
    const w = m[0].vida;
    anda(j, Q.culo.tarda + 0.05);
    cerca((w - m[0].vida) / j.rie.dano, Q.d * OCAS.jefa, 0.01);
    j.rie.sec = pico;
    anda(j, 1.5);
    assert.equal(est(l), 'mano mano mano mano mano');
    assert.ok(h.cdQ > 5);
  });
});

test('silbar con una oca aún en el aire no la pierde', () => {
  const { j, h, l, m } = aClaro([[14, 0]]);
  lanza(j, m[0]);
  anda(j, 0.1);
  h.especial(X);
  anda(j, 2.6);
  assert.equal(est(l), 'mano mano mano mano mano');
  assert.equal(j.balas.filter((b) => b.k === 'oca' && !b.f).length, 0);
});

test('un Bastón de repuesto es una oca más, hasta ocho; luego, daño', () => {
  const { j, h, r, l } = mesa();
  da(j, 'baston', 2);
  anda(j, 0.1);
  assert.equal(l.length, 7);
  assert.equal(h.mas, 1);
  da(j, 'baston', 4);
  anda(j, 0.1);
  assert.equal(l.length, OCAS.tope);
  cerca(h.mas, 1 + 3 * OCAS.sobra, 1e-9);
  r.R.inv.baston = 0;
  anda(j, 0.1);
  assert.equal(l.length, OCAS.n);
  assert.notEqual(delBotin('baston', 'ocas').d, BOTIN.baston.d);
  assert.equal(delBotin('baston', 'cardo'), BOTIN.baston);
});

test('pase lo que pase, ninguna se queda fuera para siempre', () => {
  for (const sem of [3, 11, 24]) {
    const j = montaRiesgo(1 + (sem % 4), sem, 'media', { per: 'ocas' }),
      h = j.per,
      fuera = new Map();
    j.rie.vida = j.rie.vidaM = 1e9;
    anda(j, 25, (i) => {
      const a = i * 0.013,
        f = v3(Math.sin(a), 0, Math.cos(a));
      if (i % 40 === 0)
        lanza(
          j,
          j.malos.find((m) => !m.ko && m.b.p.distanceTo(j.jug.b.p) < 15),
        );
      if (i % 530 === 90) h.movil(v3(), f, f.x, f.z);
      if (i % 1150 === 700) h.especial(f);
      if (i % 90 === 45) j.patea(f);
      if (i % 700 === 350) j.explota({ p: j.jug.b.p.clone() }, 5, 1);
      for (const o of h.l) {
        assert.ok(Number.isFinite(o.p.x + o.p.y + o.p.z + o.yaw), `semilla ${sem}, paso ${i}: ${o.est}`);
        const n = ['vuelve', 'va', 'bala', 'uve', 'susto'].includes(o.est) ? (fuera.get(o) || 0) + 1 : 0;
        fuera.set(o, n);
        assert.ok(n < 120 * 6, `semilla ${sem}: ${o.i} lleva 6 s en «${o.est}»`);
      }
    });
    for (const m of j.malos) m.ko = true;
    anda(j, 4);
    assert.ok(
      h.l.every((o) => o.est === 'mano'),
      est(h.l),
    );
  }
});
