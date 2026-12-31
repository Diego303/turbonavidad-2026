/** Skup: el veneno que salta y se apaga, los charcos, el salto y el croac. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VEN } from '../src/juego/heroes/veneno.js';
import { Pinceles } from '../src/juego/heroes/pinceles.js';
import { SKUP } from '../src/juego/heroes/skup.js';
import { E } from '../src/nucleo/entrada.js';
import { OP, v3 } from '../src/nucleo/util.js';
import { anda, calma, cerca, conAzar, da, saco } from './ayuda.js';

/** Etapa vacía con Skup en un claro y una rejilla de sacos a `x`, `z` metros. */
const sapo = (sacos = [], sem = 5, vida) => {
  const j = calma(1, sem, 'media', { per: 'skup' });
  j.malos.length = 0;
  const m = sacos.map(([x, z, tipo]) => {
    const q = saco(j, x, z, tipo, vida);
    q.b.p.set(j.jug.b.p.x + x, j.jug.b.p.y, j.jug.b.p.z + z);
    q.b.v.set(0, 0, 0);
    return q;
  });
  return { j, h: j.per, m, p: j.jug.b.p };
};
const mata = (m) => {
  m.vida = 1;
  m.cae(v3(1, 0, 0), 1, 1, 'fuego', 0);
  assert.ok(m.ko);
};

test('veneno: cinco dosis como mucho, 0,2 × base por segundo cada una y cinco segundos', () => {
  const { j, h, m } = sapo([[12, 0]]);
  h.ven.pon(m[0], 9);
  assert.equal(h.ven.de(m[0]), VEN.tope);
  /* sin sanos cerca a los que toser */
  const v = m[0].vida;
  anda(j, 6);
  assert.equal(h.ven.de(m[0]), 0, 'se pasa solo');
  const s = (v - m[0].vida) / (j.rie.dano * VEN.d * VEN.tope);
  assert.ok(s > 4 && s <= 5.01, `${s} s de veneno`);
});

test('veneno: al caer pasa la mitad a tres, y de uno ya no salta', () => {
  const { h, m } = sapo([
    [6, 0],
    [7, 0],
    [6, 1],
    [7, 1],
    [8, 0],
    [14, 0],
  ]);
  h.ven.pon(m[0], 5);
  mata(m[0]);
  assert.deepEqual(
    m
      .slice(1)
      .map((q) => h.ven.de(q))
      .sort(),
    [0, 0, 2, 2, 2],
  );
  assert.equal(h.ven.de(m[5]), 0, 'el de lejos se libra');
  const b = m.slice(1).find((q) => h.ven.de(q) === 2);
  for (const q of m) if (q !== b) q.ven = null;
  mata(b);
  const c = m.filter((q) => h.ven.de(q));
  assert.ok(c.length && c.every((q) => h.ven.de(q) === 1));
  for (const q of m) if (q !== c[0]) q.ven = null;
  mata(c[0]);
  assert.ok(!m.some((q) => h.ven.de(q)));
});

test('veneno: sin nadie que lo alimente se apaga solo, por apretados que estén', () => {
  const l = [];
  for (let i = 0; i < 25; i++) l.push([5 + (i % 5), -2 + Math.floor(i / 5)]);
  const { j, h, m } = sapo(l);
  for (const q of m.slice(0, 4)) h.ven.pon(q, 5);
  let pico = 0;
  anda(j, 13, () => (pico = Math.max(pico, m.filter((q) => q.ven).length)));
  assert.ok(pico > 4, 'algo contagia');
  assert.ok(!m.some((q) => q.ven), `quedan ${m.filter((q) => q.ven).length}`);
});

test('escupitajo: vuela, pega en su sitio y envenena a los que pilla', () => {
  const { j, h, m } = sapo([
    [6, 0],
    [7, 0],
    [9, 0],
  ]);
  const b = m[0].b.p.clone(),
    v = m[0].vida;
  h.escupe(b);
  anda(j, SKUP.baba.vuela - 0.05);
  assert.equal(m[0].vida, v, 'todavía va por el aire');
  anda(j, 0.1);
  assert.ok(m[0].vida < v && m[1].vida < v);
  assert.deepEqual(
    m.map((q) => h.ven.de(q)),
    [1, 1, 0],
  );
});

test('escupitajo: contra una casa cae al pie, siempre en sitio libre', () => {
  const { j, h, p } = sapo();
  let n = 0;
  for (let a = 0; a < 64; a++) {
    j.mirE = null;
    j.mir.set(p.x + Math.cos(a / 10) * 30, 0, p.z + Math.sin(a / 10) * 30);
    const d = h.destino(),
      l = Math.hypot(d.x - p.x, d.z - p.z);
    assert.ok(l <= SKUP.baba.lejos + 0.01);
    assert.ok(l < 1 || j.w.libre(d.x, d.z, 0.25), `ángulo ${a}`);
    if (l < SKUP.baba.lejos - 0.5) n++;
  }
  assert.ok(n, 'alguno tendría que toparse con algo');
});

test('charco: tres escupitajos juntos, den o no a alguien; tres charcos como mucho', () => {
  const { j, h, p, m } = sapo([[4, 0]]);
  const en = (x, z) => v3(p.x + x, p.y, p.z + z);
  /* separados, no */
  for (let i = 0; i < 3; i++) h.ven.apunta(en(i * 6, 0));
  assert.equal(h.ven.ch.length, 0);
  h.ven.cae.length = 0;
  h.ven.apunta(en(4, 0));
  h.ven.apunta(en(4.5, 0.5));
  anda(j, VEN.charco.en + 0.5);
  h.ven.apunta(en(4, 0.5));
  assert.equal(h.ven.ch.length, 0, 'el primero ya se ha secado');
  h.ven.apunta(en(4, 0));
  h.ven.apunta(en(4.4, 0));
  assert.equal(h.ven.ch.length, 1);
  /* al lado de otro, lo renueva */
  h.ven.charco(en(4.5, 0));
  assert.equal(h.ven.ch.length, 1);
  anda(j, 0.1);
  assert.equal(h.ven.de(m[0]), 1);
  let tope = 0;
  anda(j, 8, () => (tope = Math.max(tope, h.ven.de(m[0]))));
  assert.equal(tope, VEN.charco.hasta, 'el charco solo no pasa de tres');
  for (const x of [-6, -12, 12]) h.ven.charco(en(x, 0));
  assert.equal(h.ven.ch.length, VEN.charco.tope);
  anda(j, VEN.charco.t + 0.5);
  assert.equal(h.ven.ch.length, 0);
});

test('salto: cae siempre en sitio libre y al que se llega andando, en cualquier dirección', () => {
  for (const sem of [3, 5, 9, 14]) {
    const { j, h, p } = sapo([], sem);
    for (let a = 0; a < 24; a++) {
      const b = h.sitio(Math.cos(a / 3.8), Math.sin(a / 3.8), SKUP.salto.lejos);
      assert.ok(Math.hypot(b.x - p.x, b.z - p.z) <= SKUP.salto.lejos + 1);
      if (b.distanceTo(p) > 0.5) assert.ok(j.w.libre(b.x, b.z, 0.5) && j.w.dist(b.x, b.z) < 65535, `semilla ${sem}, ángulo ${a}`);
    }
  }
});

test('salto: en el aire no le da nada; deja una nube al salir y veneno al caer', () => {
  const { j, h, p } = sapo(),
    a = p.clone();
  j.mir.set(a.x + 9, 0, a.z);
  h.movil(null, v3(1, 0, 0), 0, 0);
  const b = h.sal.b.clone(),
    q = saco(j, 1, 0),
    m = saco(j, 0, 0);
  q.b.p.copy(a).add(v3(0.6, 0, 0));
  m.b.p.copy(b).add(v3(0.8, 0, 0));
  assert.ok(h.aSalvo);
  let alto = 0;
  anda(j, SKUP.salto.t + 0.05, () => (alto = Math.max(alto, p.y - a.y)));
  assert.ok(alto > 2.3, `sube ${alto} m`);
  assert.ok(!h.aSalvo && Math.hypot(p.x - b.x, p.z - b.z) < 0.6);
  assert.equal(h.ven.de(q), 1, 'la nube');
  assert.equal(h.ven.de(m), 1, 'el planchazo');
  /* recarga, y la cuerda elástica la acorta */
  h.movil(null, v3(1, 0, 0), 0, 0);
  assert.ok(!h.sal);
  cerca(h.maxE, SKUP.salto.cd * j.kGan);
});

test('el salto de la pantalla: uno de cada cinco, con descanso, y se puede quitar', () => {
  const { j, h } = sapo(),
    cuenta = (n, dt) => {
      const l = [];
      for (let i = 0; i < n; i++) {
        j.t += dt;
        if (h.toca()) l.push(j.t);
      }
      return l;
    };
  assert.equal(cuenta(50, 40).length, 10);
  const l = cuenta(100, 3.5);
  for (let i = 1; i < l.length; i++) assert.ok(l[i] - l[i - 1] >= SKUP.gracia.cada);
  OP.pirueta = false;
  assert.equal(cuenta(50, 40).length, 0);
  OP.pirueta = true;
});

test('croac: cuanto más hinchado, más lejos y más rato; todos los envenenados tosen', () => {
  const suelta = (s) => {
    const { j, h, m } = sapo([
      [3, 0],
      [8, 0],
      [9.5, 6],
      [10.5, 6],
    ]);
    h.ven.pon(m[2], 1);
    const v = m.map((q) => q.b.p.clone());
    E.k.lento = 1;
    h.especial();
    anda(j, s);
    E.k.lento = 0;
    anda(j, 1 / 60);
    return { j, h, m, v };
  };
  const a = suelta(0.1),
    b = suelta(1);
  assert.ok(a.m[0].atur > 0.5 && a.m[1].atur <= 0);
  assert.ok(b.m[0].atur > 1.4 && b.m[1].atur > 1.4);
  assert.equal(b.h.ven.de(b.m[3]), 1, 'contagia aunque esté fuera del grito');
  assert.ok(b.m[0].b.p.distanceTo(b.v[0]) < 0.2, 'no empuja');
  assert.equal(b.m[0].vida, 5000);
  assert.ok(b.h.cdQ > 9);
  /* sin tecla que soltar, sale solo */
  const { j, h } = sapo();
  h.especial();
  anda(j, SKUP.croac.t + 0.1);
  assert.ok(h.hin < 0 && h.cdQ > 0);
});

test('garra: pega más a quien lleva veneno y lo devuelto va envenenado', () => {
  const { h, m } = sapo([[2, 0]]);
  cerca(h.fuerza(m[0], 'patada'), SKUP.garra.d);
  h.ven.pon(m[0], 4);
  cerca(h.fuerza(m[0], 'patada'), SKUP.garra.d * 2);
  m[0].ven = null;
  const b = {};
  h.devuelve(b);
  m[0].por = b;
  h.acierta(m[0], 'brasa');
  assert.equal(h.ven.de(m[0]), 1);
});

test('el veneno activa objetos solo de cerca, y poco', () => {
  const { j, m } = sapo([
    [3, 0],
    [14, 0],
  ]);
  const con = (q) => {
    let n = 0;
    const d = j.rie.ef.directo;
    j.per.ven.pon(q, 1);
    const v = j.rie.sec;
    j.rie.sec = function (e, x, como, cad) {
      if (como === 'veneno' && cad) n = cad.a;
      return v.call(this, e, x, como, cad);
    };
    anda(j, 0.6);
    j.rie.sec = v;
    j.rie.ef.directo = d;
    q.ven = null;
    return n;
  };
  cerca(con(m[0]), VEN.activa.a);
  assert.equal(con(m[1]), 0);
});

test('el caramelo hace rebotar el escupitajo hacia otro', () => {
  const { j, h, m } = sapo([
    [6, 0],
    [9, 2],
  ]);
  da(j, 'caramelo', 8);
  conAzar(0, () => {
    h.escupe(m[0].b.p.clone());
    anda(j, 0.5);
    assert.ok(h.esc.length, 'sale otro');
    anda(j, 0.6);
  });
  assert.ok(h.ven.de(m[1]) > 0);
});

test('los aros del suelo siguen el relieve en vez de hundirse', () => {
  const j = calma(1, 5, 'media', { per: 'skup' }),
    P = new Pinceles(j),
    alturas = (t) => Array.from({ length: t.n }, (_, i) => Array.from(t.tu.t.m.array.slice(i * 16, i * 16 + 16)));
  let cuesta = 0;
  for (const [x, z] of [
    [0, 0],
    [20, -14],
    [-30, 25],
  ]) {
    P.z();
    P.aro(x, z, 9, '#a8e022');
    const l = alturas(P.t.tira);
    assert.ok(l.length >= 40, 'un aro grande va en muchos tramos');
    for (const e of l) {
      const d = e[13] - j.w.h(e[12], e[14]);
      assert.ok(d > 0.05 && d < 0.5, `a ${d.toFixed(2)} m del suelo`);
      assert.ok(e[5] > 0.5, 'boca arriba');
    }
    const ys = l.map((e) => e[13]);
    cuesta = Math.max(cuesta, Math.max(...ys) - Math.min(...ys));
    P.suelo('disco', x, j.w.h(x, z), z, 1.5, '#fff');
    const [e] = alturas(P.t.disco);
    for (const [u, v] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const X = e[12] + u * e[0] + v * e[8],
        Y = e[13] + u * e[1] + v * e[9],
        Z = e[14] + u * e[2] + v * e[10];
      assert.ok(Math.abs(Y - j.w.h(X, Z) - 0.16) < 0.14, 'el disco se inclina con la cuesta');
    }
  }
  assert.ok(cuesta > 0.3, 'había cuesta que seguir');
});
