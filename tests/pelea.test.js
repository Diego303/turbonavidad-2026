/** Cómo se pelea en Riesgo de Nieve: ritmo de los bastones, cuándo se enteran los guardias, cuánto se cura uno y la flecha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { anda, calma, cerca, conJefe, junto, monta, montaRiesgo, saco } from './ayuda.js';
import { Tropa } from '../src/actores/rig.js';
import { DIFICIL, RIE } from '../src/juego/riesgo.js';
import { rumboEn } from '../src/juego/partida.js';
import { E } from '../src/nucleo/entrada.js';
import { hyp, v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0);
/** Mantiene pulsado lanzar durante `s` segundos y apunta cuándo sale cada bastón. */
const manten = (j, s) => {
  const l = [],
    bala = j.bala;
  j.bala = function (k, ...a) {
    if (k === 'baston') l.push(j.t);
    return bala.call(this, k, ...a);
  };
  E.bot[0] = 1;
  anda(j, s);
  E.bot[0] = 0;
  j.bala = bala;
  return l;
};

test('manteniendo pulsado sale un bastón cada tanto, sin huecos, y el brazo acaba el gesto justo entonces', () => {
  for (const cafe of [0, 3]) {
    const j = calma(),
      r = j.rie;
    for (const m of j.malos) m.ko = true;
    for (let i = 0; i < cafe; i++) r.coge('cafe');
    anda(j, 0.1);
    let mal = 0;
    const at = j.ataca;
    j.ataca = function (...a) {
      if (j.jug.atT > 1 / 60) mal++;
      return at.apply(this, a);
    };
    const l = manten(j, 5),
      T = RIE.cad / j.kCad;
    assert.ok(l.length >= Math.floor(5 / (T + 1 / 60)), `${l.length} en 5 s`);
    for (let i = 1; i < l.length; i++) cerca(l[i] - l[i - 1], T, 0.025);
    assert.equal(mal, 0, 'nunca lanza con el brazo a medias');
  }
});

test('sin bastones y sin nadie a mano no hay gesto; con alguien delante, puñetazo', () => {
  const j = calma(),
    o = () => j.jug.b.p.clone().setY(1);
  for (const m of j.malos) m.ko = true;
  j.bast = 0;
  assert.equal(j.ataca(o(), DE), false);
  assert.ok(!(j.jug.atT > 0));
  const m = saco(j, 1.3, 0);
  assert.equal(j.ataca(o(), DE), true);
  assert.ok(m.vida < m.vidaM && j.jug.atT > 0);
  /* en la historia el puñetazo al aire sigue ahí */
  const h = monta(1, 5);
  h.bast = 0;
  assert.equal(h.ataca(h.jug.b.p.clone().setY(1), DE), true);
});

test('un enemigo de los de siempre aguanta varios bastones, también a nivel 8', () => {
  for (const [niv, min] of [
    [1, 0],
    [5, 2],
    [8, 6],
    [11, 14],
  ]) {
    const j = calma(),
      r = j.rie;
    r.R.nivel = niv;
    r.R.t = min * 60;
    r.stats();
    for (const t of ['tira', 'pala', 'escudo', 'bruto']) {
      const m = r.nace(t, 0, 0);
      assert.ok(m.vida > r.dano * RIE.golpe.cabeza, `${t}, nivel ${niv}: cae de uno a la cabeza`);
      const n = Math.ceil(m.vida / (r.dano * RIE.golpe.baston));
      assert.ok(n >= 2 && n <= (t === 'bruto' ? 14 : 7), `${t}, nivel ${niv}: ${n} bastones`);
    }
  }
});

test('te notan por cercanía, mires donde mires; agachado, a la mitad; y el que se entera avisa a los suyos', () => {
  const V = RIE.vig,
    prueba = (d, agachado) => {
      const j = montaRiesgo(1, 5),
        p = j.jug.b.p;
      j.rie.director = () => {};
      j.malos.length = 0;
      const m = j.rie.nace('pala', p.x + d, p.z);
      m.est = 'ronda';
      m.yaw = Math.PI / 2; // de espaldas
      j.w.rej.clear(); // campo abierto
      j.pupa = () => {};
      const x = m.b.p.x;
      let t = 0;
      for (; t < 1.2 && m.est !== 'caza'; t += 1 / 60) {
        m.b.p.x = x;
        j.jug.agachado = agachado;
        m.piensa(1 / 60);
      }
      return t;
    };
  assert.ok(prueba(V.ve - 2, false) < V.tarda + 0.2);
  assert.ok(prueba(V.ve + 2, false) >= 1.2);
  assert.ok(prueba(V.ve - 2, true) >= 1.2);
  assert.ok(prueba(V.ve * V.agacha - 1, true) < V.tarda + 0.2);
});

test('el primer golpe, venga de donde venga, despierta a todo el grupo; solo ese es crítico', () => {
  for (const de of ['baston', 'objeto']) {
    const j = calma(),
      r = j.rie;
    j.malos.length = 0;
    const [a, b, lejos] = [3, 9, 3 + RIE.vig.grito + 5].map((x) => saco(j, x, 0));
    for (const m of [a, b, lejos]) m.est = 'ronda';
    r.crit = 0;
    if (de === 'baston') a.cae(DE, 5, 3, 'baston', 0);
    else r.sec(a, 10, 'cohete');
    assert.equal(a.est, 'caza', de);
    anda(j, 0.3);
    assert.equal(b.est, 'caza', 'el de al lado');
    assert.equal(lejos.est, 'ronda', 'el de lejos, no');
    const v = a.vida;
    a.cae(DE, 5, 3, 'puño', 0);
    cerca(v - a.vida, r.dano * RIE.golpe.puño, 0.5);
  }
});

test('la vida vuelve despacio, y en Ventisca más', () => {
  const r = calma().rie,
    en30 = (dif, niv) => {
      const q = calma(1, 5, dif).rie;
      q.R.nivel = niv;
      q.stats(true);
      return (30 * q.regen) / q.vidaM;
    };
  cerca(r.regen, RIE.regen);
  for (const niv of [1, 5, 10, 15]) {
    assert.ok(en30('media', niv) < 0.18, `nivel ${niv}: ${en30('media', niv)}`);
    cerca(en30('dura', niv), en30('media', niv) * DIFICIL.dura.cura);
  }
});

test('quien va a por ti rodea un murete aunque te vea por encima, sea guardia, bruto o jefe', () => {
  for (const tipo of ['pala', 'bruto', 'jefe']) {
    const { j, r, m: jefe } = conJefe('capataz'),
      { w } = j,
      X = -14,
      Z = -6,
      p = j.jug.b.p,
      m = tipo === 'jefe' ? jefe : r.nace(tipo, X + 3, Z);
    for (const q of j.malos) if (q !== m) q.piensa = () => {};
    for (const c of w.cols) c.no = true;
    /* solo se mira cómo anda: sin embestidas ni pisotones */
    m.espera = 99;
    w.caja(X, Z, 0.3, 4, 0, w.h(X, Z) - 2, w.h(X, Z) + 1);
    w.cg = null;
    p.set(X - 3, w.h(X - 3, Z), Z);
    m.b.p.set(X + 3, w.h(X + 3, Z), Z);
    m.est = 'caza';
    let d = 99;
    anda(j, 8, () => {
      j.inv = 1;
      d = Math.min(d, hyp(m.b.p.x - p.x, m.b.p.z - p.z));
    });
    assert.ok(d < 3, `${tipo}: se queda a ${d.toFixed(1)} m, al otro lado`);
  }
});

test('subirse a algo no es un refugio: siguen llegando y siguen pegando', () => {
  const j = montaRiesgo(5, 21, 'dura'),
    { w } = j,
    p = j.jug.b.p,
    X = -14,
    Z = -6;
  for (const m of j.malos) m.piensa = () => {};
  j.malos.length = 0;
  for (const c of w.cols) if (hyp(c.x - X, c.z - Z) < 9) c.no = true;
  w.caja(X, Z, 1.9, 1.1, 0, w.h(X, Z) - 1, w.h(X, Z) + 0.9);
  w.cg = null;
  p.set(X, w.h(X, Z) + 0.95, Z);
  let golpes = 0;
  j.pupa = () => golpes++;
  anda(j, 30);
  assert.ok(p.y > w.h(X, Z) + 0.8, 'sigue encima');
  assert.ok(j.malos.length > 0, 'no viene nadie');
  assert.ok(golpes > 3, `solo ${golpes} golpes`);
});

test('la flecha señala bien también cuando el objetivo queda detrás de la cámara', () => {
  const c = new PerspectiveCamera(34, 16 / 9, 0.1, 400),
    o = v3(0, 1, 0);
  c.position.set(14, 22, 14);
  c.lookAt(o);
  c.updateMatrixWorld();
  const e = c.matrixWorld.elements,
    f = v3(-e[8], 0, -e[10]).normalize();
  for (const d of [20, 30, 45, 60, 90])
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        p = v3(Math.sin(a) * d, 1.4, Math.cos(a) * d),
        q = rumboEn(c, o, p),
        bien = Math.atan2(p.x * e[0] + p.z * e[2], p.x * f.x + p.z * f.z),
        mal = Math.abs(Math.atan2(Math.sin(q.a - bien), Math.cos(q.a - bien)));
      assert.ok(q.f, 'está fuera de cuadro');
      assert.ok(mal < 0.45, `a ${d} m, vuelta ${i}: ${((mal * 180) / Math.PI).toFixed(0)}° de error`);
      assert.ok(Math.abs(q.x) <= 0.9201 && Math.abs(q.y) <= 0.8401, 'en el borde');
    }
  assert.equal(rumboEn(c, o, v3(1, 1, 1)).f, false, 'si se ve, no hace falta');
});

test('a través de las paredes solo se marca a los que siguen en pie', () => {
  const esc = { add() {}, remove() {} },
    t = new Tropa({ esc }),
    j = calma();
  t.t && t.dibuja(j.malos[0].c);
  t.dibuja(j.malos[1].c);
  t.corta();
  const l = Object.values(t.piel.b).filter((b) => b.s),
    suma = (f) => l.reduce((s, b) => s + f(b), 0),
    n = suma((b) => b.n);
  assert.ok(n > 0);
  for (const m of j.malos.slice(2)) t.dibuja(m.c);
  t.f();
  assert.equal(
    suma((b) => b.s.geometry.instanceCount),
    n,
    'los primeros sí',
  );
  assert.ok(suma((b) => b.m.geometry.instanceCount) > n, 'los demás se dibujan, pero sin silueta');
});

test('El Tren: una patada le da una vez, los vagones no se atraviesan y a ellos no les hace nada', () => {
  const { j, r, m } = conJefe('tren', 1, 5);
  j.pupa = () => {};
  for (let i = 0; i < 60 * 40 && m.est2 !== 'para'; i++) anda(j, 1 / 60);
  assert.equal(m.est2, 'para');
  anda(j, 0.3);
  const c = m.coches[1],
    p = j.jug.b.p;
  p.set(c.p.x, j.w.h(c.p.x, c.p.z), c.p.z);
  m.empuja();
  assert.ok(hyp(p.x - c.p.x, p.z - c.p.z) > 0.9, 'lo saca del vagón');
  /* patada entera al furgón: toda la ventana, no un paso */
  let n = 0,
    toc = 0;
  const h = r.hiere;
  r.hiere = function (...a) {
    n++;
    return h.apply(this, a);
  };
  for (const q of m.chapas) {
    const g = q.golpe;
    q.golpe = (...a) => (toc++, g(...a));
  }
  const d = junto(j, m.b.p, 2.4);
  j.pataH = new Set();
  j.pata = 0.09;
  let dados = 0;
  for (let i = 0; i < 11; i++) dados += j.pataHaz(d);
  assert.equal(n, 1);
  assert.ok(dados <= 1 && toc <= m.chapas.length, `${dados} aciertos, ${toc} toques`);
});
