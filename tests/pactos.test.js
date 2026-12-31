/** Los pactos con Krampus: el puesto de la tienda y lo que hace cada uno. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { anda, calma, cerca, conAzar, da } from './ayuda.js';
import { BOTIN, LOCAS_RIE as LOCAS } from '../src/juego/botin.js';
import { PAC, PACTOS, ofrece } from '../src/juego/pactos.js';
import { Partida } from '../src/juego/partida.js';
import { RIE, defDe, nuevaRiesgo } from '../src/juego/riesgo.js';
import { CHAPU } from '../src/juego/heroes/chapucero.js';
import { VOCES } from '../src/juego/guion.js';
import { olvidaV, sabe } from '../src/juego/cuaderno.js';
import { rng, v3 } from '../src/nucleo/util.js';

const tienda = (mas = {}) => {
    const run = { ...nuevaRiesgo('media', 5), lugar: 'tienda', oro: 500, ...mas },
      j = new Partida(defDe(run), run);
    j.monta();
    j.vivo = true;
    return j;
  },
  pide = (j, c, x = 0) => {
    j.jug.b.p.set(c.p.x + x, c.p.y, c.p.z + 1.6);
    j.pataH = new Set();
    return j.pataHaz(v3(0, 0, -1));
  },
  /** Etapa tranquila con un pacto firmado. */
  con = (...l) => {
    const j = calma();
    for (const k of l) j.rie.firma(k);
    return j;
  },
  pega = (j, m, como = 'patada') => {
    Object.defineProperty(j.rie, 'crit', { get: () => 0, set() {}, configurable: true });
    j.rie.golpe(m, v3(1, 0, 0), 4, como);
  },
  duro = (j, x = 3) => {
    const m = j.rie.nace('bruto', j.jug.b.p.x + x, j.jug.b.p.z);
    m.piensa = () => {};
    m.est = 'caza';
    m.vida = m.vidaM = 1e5;
    return m;
  };

test('el puesto: dos pactos distintos, gratis; se firma uno con dos patadas y el otro se va', () => {
  olvidaV();
  const j = tienda({ oro: 0 }),
    r = j.rie,
    [c] = r.cosas.de('pacto');
  assert.equal(c.g.length, PAC.ofrece);
  assert.notEqual(c.g[0].id, c.g[1].id);
  assert.equal(r.cosas.coste(c), 0);
  const g = c.g[1];
  pide(j, c, g.x);
  assert.deepEqual(r.R.pac, [], 'la primera patada solo avisa');
  assert.match(r.cosas.letrero(c).s, /No se puede deshacer/);
  /* cambiar de idea vuelve a empezar */
  anda(j, 0.6);
  pide(j, c, c.g[0].x);
  assert.deepEqual(r.R.pac, []);
  pide(j, c, g.x);
  assert.deepEqual(r.R.pac, []);
  pide(j, c, g.x);
  assert.deepEqual(r.R.pac, [], 'ni una ráfaga');
  anda(j, 0.6);
  assert.ok(pide(j, c, g.x) > 0);
  assert.deepEqual(r.R.pac, [g.id]);
  assert.ok(!c.viva && sabe('p.' + g.id) && r.visto.id === g.id);
  anda(j, 0.6);
  pide(j, c, g.x);
  assert.equal(r.R.pac.length, 1, 'uno por visita');
});

test('el puesto no repite, no ofrece la vela sin habilidad y con los ocho firmados no está', () => {
  const K = Object.keys(PACTOS);
  assert.equal(K.length, 8);
  for (let i = 0; i < 200; i++) {
    const l = ofrece({ pac: ['cuernos'], equipo: null }, rng(i));
    assert.ok(l.length === 2 && !l.includes('cuernos') && !l.includes('vela'));
  }
  assert.ok(Array.from({ length: 60 }, (_, i) => ofrece({ pac: [], equipo: 'conga' }, rng(i))).some((l) => l.includes('vela')));
  assert.deepEqual(ofrece({ pac: K.slice(1), equipo: null }, rng(1)), ['cuernos']);
  assert.equal(tienda({ pac: K }).rie.cosas.de('pacto').length, 0);
  assert.equal(tienda({ pac: K.slice(1) }).rie.cosas.de('pacto')[0].g.length, 1);
  assert.deepEqual(
    K.filter((k) => BOTIN[k] || LOCAS.includes(k)),
    [],
    'claves propias: el icono y el color se buscan por ellas',
  );
  assert.ok(VOCES.hola.length && VOCES.trato.length);
});

test('cuernos y plomo: daño, vida y velocidad, y se multiplican entre ellos', () => {
  const a = calma(),
    { dano, vidaM } = a.rie;
  anda(a, 0.1);
  const v = a.kVel;
  let j = con('cuernos');
  cerca(j.rie.dano, dano * 2);
  cerca(j.rie.vidaM, vidaM / 2);
  assert.ok(j.rie.vida <= j.rie.vidaM && j.rie.vida >= 1);
  j = con('plomo');
  anda(j, 0.1);
  cerca(j.rie.vidaM, vidaM * 2);
  cerca(j.kVel, v * 0.65);
  cerca(con('cuernos', 'plomo').rie.vidaM, vidaM);
});

test('corona: la mitad de los golpes da galletas y cada golpe recibido quita una parte; los rebotes no pagan', () => {
  const j = con('corona'),
    r = j.rie,
    m = duro(j);
  r.oro = 0;
  conAzar(PAC.corona.sale + 0.01, () => pega(j, m));
  assert.equal(r.oro, 0);
  conAzar(PAC.corona.sale - 0.01, () => pega(j, m));
  assert.equal(r.oro, 1);
  conAzar(0, () => r.sec(m, 5, 'cohete'));
  assert.equal(r.oro, 1);
  r.oro = 100;
  j.inv = 0;
  j.pupa(1, m.b.p, m);
  assert.equal(r.oro, 88);
  const q = calma();
  pega(q, duro(q));
  assert.equal(q.rie.oro, 0, 'sin el pacto, nada');
});

test('vela negra: recarga en la mitad y se usa sola, con las ocho habilidades; en la tienda, no', () => {
  for (const id of LOCAS) {
    const j = calma(),
      r = j.rie;
    r.coge(id);
    const s = r.recarga;
    r.firma('vela');
    cerca(r.recarga, s / 2);
    /* la marioneta pide apuntar a un guardia: lo reintenta hasta que lo tiene */
    const m = r.nace('tira', j.jug.b.p.x + 4, j.jug.b.p.z);
    m.piensa = () => {};
    let n = 0;
    anda(j, 4, () => {
      j.inv = 1;
      j.mir.copy(m.b.p);
      if (j.locCd > 0) n++;
    });
    assert.ok(n > 0, id);
    assert.ok(Number.isFinite(j.jug.b.p.x), id);
  }
  const t = tienda({ equipo: 'conga', pac: ['vela'] });
  anda(t, 3);
  assert.ok(!(t.locCd > 0));
  /* sin nadie a tiro, la marioneta espera callada */
  const q = calma();
  q.malos.length = 0;
  q.rie.coge('marioneta');
  q.rie.firma('vela');
  let avisos = 0;
  q.texto = () => avisos++;
  anda(q, 3);
  assert.equal(avisos, 0);
  /* sin nada en la X no pasa nada */
  anda(con('vela'), 1);
});

test('baliza impaciente: la mitad de radio y el doble de carga', () => {
  const carga = (j) => {
    const r = j.rie,
      c = r.cosas.de('baliza')[0];
    r.cen = c;
    r.fase = 'carga';
    j.jug.b.p.copy(c.p);
    anda(j, 5, () => (j.inv = 1));
    return [c.car, r.abarca(c)];
  };
  const [a, ra] = carga(calma()),
    [b, rb] = carga(con('impaciente'));
  cerca(b, a * 2, 1e-3);
  cerca(rb, ra / 2);
  assert.equal(ra, RIE.cupulaR);
});

test('espejo: cada minuto cambia un objeto cualquiera por otra copia del que más se lleva', () => {
  const j = con('espejo'),
    r = j.rie;
  da(j, 'cafe', 3);
  da(j, 'boton');
  da(j, 'traca');
  const tot = () => Object.values(r.R.inv).reduce((a, b) => a + b, 0);
  r.R.esp = 59.9;
  anda(j, 0.3);
  assert.deepEqual([r.n('cafe'), tot()], [4, 5]);
  r.R.esp = 59.9;
  anda(j, 0.3);
  assert.deepEqual([r.n('cafe'), tot()], [5, 5]);
  r.R.esp = 59.9;
  anda(j, 0.3);
  assert.equal(r.n('cafe'), 5, 'con uno solo no hay nada que cambiar');
  assert.deepEqual(r.R.orden, ['cafe']);
  assert.ok(r.R.esp < 1);
});

test('corazón de carbón: solo curan los que caen', () => {
  const j = con('corazon'),
    r = j.rie;
  da(j, 'caldo', 3);
  r.vida = 20;
  r.tD = 9;
  anda(j, 2, () => (j.inv = 1));
  assert.equal(r.vida, 20);
  r.cura(50);
  assert.equal(r.vida, 20);
  const m = r.nace('pala', j.jug.b.p.x + 3, j.jug.b.p.z);
  m.vida = 1;
  m.cae(v3(1, 0, 0), 5, 3, 'fuego', 0);
  cerca(r.vida, 20 + r.vidaM * 0.05, 1e-3);
});

test('reloj robado: más ritmo y la Q cuesta el doble, también en la etapa siguiente', () => {
  const a = calma();
  anda(a, 0.1);
  const j = con('robado'),
    r = j.rie;
  anda(j, 0.1);
  cerca(j.kCad, a.kCad * 1.5);
  assert.equal(r.kQ, PAC.robado.q);
  assert.equal(j.per.bajas, CHAPU.bajas * 2);
  const q = new Partida(defDe({ ...r.R, etapa: 2 }), { ...r.R, etapa: 2 });
  q.monta();
  assert.equal(q.rie.kQ, PAC.robado.q);
});

test('los pactos no los toca el caldero ni los roba Krampus, y los ocho juntos aguantan una etapa', () => {
  const j = calma(10, 5),
    r = j.rie;
  for (const k of Object.keys(PACTOS)) r.firma(k);
  r.coge('conga');
  da(j, 'cafe', 5);
  da(j, 'traca', 5);
  const m = r.jefe(j.jug.b.p.x + 4, j.jug.b.p.z);
  assert.equal(r.R.pac.length, 8);
  assert.ok(Object.keys(r.R.inv).every((k) => BOTIN[k]));
  anda(j, 12, () => (j.inv = 1));
  assert.equal(r.R.pac.length, 8);
  assert.ok(Number.isFinite(r.vida) && r.vida > 0, String(m));
});
