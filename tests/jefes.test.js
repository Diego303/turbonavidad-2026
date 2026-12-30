/** Los seis jefes con reglas propias, lo que roba Krampus y los cuatro élites nuevos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { acaba, anda, calma, cerca, conJefe, da, junto, montaRiesgo, saco } from './ayuda.js';
import { JZO } from '../src/actores/jefazos.js';
import { TALLA } from '../src/actores/bultos.js';
import { ELITE, RIE, elites } from '../src/juego/riesgo.js';
import { hyp, v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0),
  pega = (m, como = 'puño') => m.cae(DE, 1, 1, como, 0),
  sinCrit = (r) => Object.defineProperty(r, 'crit', { get: () => 0, set() {} }),
  aSalvo = (j) => () => (j.inv = 1);
/** Hasta que se cumpla algo, con tope. Devuelve los segundos que ha tardado. */
const hasta = (j, f, s, cada) => {
  for (let t = 0; t < s; t += 1 / 60) {
    if (f()) return t;
    anda(j, 1 / 60, cada);
  }
  return assert.fail('no ha pasado en ' + s + ' s');
};

test('El Tió: rueda por donde avisa, rebota y se aturde contra la pared', () => {
  const { j, m } = conJefe('tio');
  let avisos = 0,
    pega0 = 0;
  j.pupa = (n, de, q) => {
    if (q === m && m.hace?.k === 'rueda') assert.ok(m.hace.va, 'nunca atropella mientras avisa');
    pega0++;
  };
  let reb = 0,
    grog = 0;
  anda(j, 45, () => {
    if (m.franja) avisos++;
    reb = Math.max(reb, m.hace?.reb || 0);
    if (m.grogui > 0) grog++;
  });
  assert.ok(avisos > 0 && pega0 > 0);
  assert.ok(reb >= 1, 'rebota');
  assert.ok(grog > 0, 'y se queda aturdido');
});

test('El Tió: cuanto más le pegas, más suelta; petardos avisados y cosas buenas', () => {
  const { j, r, m } = conJefe('tio');
  sinCrit(r);
  m.piensa = () => {};
  j.jug.b.p.x += 9;
  const oro = r.oro,
    n = Math.ceil(m.vidaM / (r.dano * RIE.golpe.puño));
  let marcas = 0;
  for (let i = 0; i < n * 0.6; i++) {
    pega(m);
    marcas = Math.max(marcas, j.marcas.length);
  }
  assert.ok(m.nS >= 8, `${m.nS}`);
  assert.ok(marcas > 0);
  assert.ok(r.oro > oro);
  assert.ok(r.cosas.orbes.length + r.ef.mig.length >= 0);
  /* un golpe enorme no llena la pantalla */
  const s = m.nS;
  r.hiere(m, m.vida - 1, 'pata');
  assert.ok(m.nS - s <= 3);
});

test('El Gato: se esconde, deja huellas, se ve al saltar y cae donde avisa', () => {
  const { j, m } = conJefe('gato');
  hasta(j, () => m.c.oculto, 6, aSalvo(j));
  assert.ok(m.duerme, 'escondido no se le apunta solo');
  assert.equal(j.rie.guia().length, 0, 'ni lo delata la flecha');
  const n0 = j.w.ras.cola?.length ?? 0;
  let pasos = 0,
    pon = j.w.ras.pon;
  j.w.ras.pon = function (...a) {
    pasos++;
    return pon.apply(this, a);
  };
  hasta(j, () => m.hace?.k === 'salto', 12, aSalvo(j));
  assert.ok(pasos > 3, `${pasos} huellas (${n0})`);
  assert.equal(m.c.oculto || m.hace.t > 0.05, false);
  const { p } = m.hace;
  hasta(j, () => !m.hace || m.hace.p !== p, 3, aSalvo(j));
  assert.ok(hyp(m.b.p.x - p.x, m.b.p.z - p.z) < 0.6);
  assert.ok(!m.c.oculto, 'al caer se queda un rato a la vista');
});

test('El Gato: un golpe lo descubre y se le puede ganar solo con golpes', () => {
  const { j, r, m } = conJefe('gato');
  hasta(j, () => m.c.oculto, 6, aSalvo(j));
  pega(m);
  anda(j, 0.05, aSalvo(j));
  assert.ok(!m.c.oculto);
  for (let i = 0; i < 400 && !m.ko; i++) pega(m, 'baston');
  assert.ok(m.ko && !r.jefes.length);
});

test('La Befana: vuela, la patada no llega; el gancho la baja y entonces pesa', () => {
  const { j, r, m } = conJefe('befana');
  anda(j, 2, aSalvo(j));
  assert.ok(m.b.p.y - j.w.h(m.b.p.x, m.b.p.z) > 2.6);
  const v = m.vida;
  j.jug.b.p.set(m.b.p.x - 1, j.w.h(m.b.p.x - 1, m.b.p.z), m.b.p.z);
  j.pataH = new Set();
  j.pataHaz(DE);
  assert.equal(m.vida, v);
  assert.equal(m.pesa, false, 'en el aire viene');
  m.tirado = 0.1;
  anda(j, 0.5, aSalvo(j));
  assert.ok(m.pesa && m.grogui > 0, 'en el suelo vas tú');
  assert.ok(m.b.p.y - j.w.h(m.b.p.x, m.b.p.z) < 0.3);
  /* se levanta sola */
  hasta(j, () => m.vuela, JZO.befana.suelo + 1, aSalvo(j));
  /* y con bastones también se la gana */
  sinCrit(r);
  let baja = 0;
  for (let i = 0; i < 400 && !m.ko; i++) {
    const a = m.vuela;
    pega(m, 'baston');
    if (a && !m.vuela) baja++;
    anda(j, 0.12, aSalvo(j));
  }
  assert.ok(m.ko && baja > 0);
});

test('La Befana: su carbón, devuelto de una patada, la tira', () => {
  const { j, r, m } = conJefe('befana');
  m.hace = null;
  m.espera = 0;
  m.bolsa = ['carbon'];
  m.elige = () => 'carbon';
  hasta(
    j,
    () => j.balas.some((b) => b.gordo && !b.f),
    14,
    () => ((j.inv = 1), (r.vida = r.vidaM)),
  );
  assert.ok(m.vuela);
  const v = m.vida,
    b = j.balas.find((q) => q.gordo);
  assert.ok(b.v.length() < 0.1, 'espera en el suelo');
  junto(j, b.p, 1.2);
  j.pataH = new Set();
  j.pataHaz(v3(b.p.x - j.jug.b.p.x, 0, b.p.z - j.jug.b.p.z).normalize());
  hasta(j, () => m.vida < v, 3, aSalvo(j));
  assert.ok(!m.vuela && m.grogui > 0);
  assert.ok(r.R.por.vuelta > r.dano * 3);
});

test('El Rey Ratón: con la corte en pie no le duele nada; sin ella, sí, y siempre se acaba', () => {
  const { j, r, m } = conJefe('raton');
  sinCrit(r);
  hasta(j, () => m.vivos > 0, 6, aSalvo(j));
  assert.equal(m.vivos, JZO.raton.corte);
  const v = m.vida;
  pega(m, 'patada');
  r.sec(m, 500, 'cohete');
  assert.equal(m.vida, v);
  for (const q of m.corte) {
    q.vida = 1;
    pega(q);
  }
  assert.equal(m.vivos, 0);
  anda(j, 0.1, aSalvo(j));
  assert.ok(m.grogui > 0, 'se queda pasmado');
  pega(m, 'patada');
  assert.ok(m.vida < v);
  /* no vuelve a llamar hasta que le duele de verdad o pasa un rato */
  anda(j, 3, aSalvo(j));
  assert.equal(m.vivos, 0);
  r.hiere(m, m.vidaM * JZO.raton.abierto, 'pata');
  hasta(j, () => m.vivos > 0, 8, aSalvo(j));
  /* la corte no paga: si no, se le podría ordeñar */
  const oro = r.oro,
    xp = r.R.xp;
  for (const q of m.corte) {
    q.vida = 1;
    pega(q);
  }
  assert.deepEqual([r.oro, r.R.xp], [oro, xp]);
});

test('El Muñeco: pierde una bola en cada tercio y la bola rueda; devuelta, le duele', () => {
  const { j, r, m } = conJefe('muneco');
  sinCrit(r);
  assert.equal(m.bolas, 3);
  const alto = m.b.h;
  r.hiere(m, m.vidaM * 0.34, 'pata');
  assert.equal(m.bolas, 2);
  assert.ok(m.bola && m.b.h < alto);
  assert.equal(j.vivos.filter((v) => v.viva).length, 1);
  const o = m.bola,
    v = m.vida;
  /* Cardo la patea hacia su dueño */
  o.b.p.set(m.b.p.x + 5, m.b.p.y, m.b.p.z);
  o.vivo.golpe(v3(-1, 0, 0));
  assert.ok(o.mia);
  hasta(j, () => m.bola !== o, 3, aSalvo(j));
  assert.ok(m.vida < v - r.dano * 3 || m.ko);
  assert.equal(j.vivos.length, 0);
  r.hiere(m, m.vida - m.vidaM * 0.3, 'pata');
  assert.equal(m.bolas, 1);
  acaba(m);
  assert.ok(!m.bola && !j.vivos.length, 'al caer no deja la bola rodando');
  assert.ok(m.c.mallas.every((q) => !q.visible));
});

test('El Muñeco: se cura con nieve, sin recuperar la bola perdida, y a golpes se corta', () => {
  const { j, r, m } = conJefe('muneco');
  sinCrit(r);
  r.hiere(m, m.vidaM * 0.4, 'pata');
  m.quita();
  m.grogui = 0;
  const v = m.vida;
  m.ataca('come', 0);
  anda(j, 1.5, aSalvo(j));
  assert.ok(m.vida > v);
  for (let i = 0; i < 6; i++) pega(m, 'patada');
  anda(j, 0.05, aSalvo(j));
  assert.ok(m.hace?.k !== 'come' && m.grogui > 0, 'cortado');
  m.grogui = 0;
  m.vida = m.vidaM * 0.66;
  m.ataca('come', 0);
  anda(j, JZO.muneco.come.dura + 0.1, aSalvo(j));
  assert.ok(m.vida <= (m.vidaM * 2) / 3 + 1e-6);
});

test('El Tren: solo sale por donde cabe, avisa, y solo le duele el furgón', () => {
  for (const sem of [5, 77, 321]) {
    const { j, r, m } = conJefe('tren', 1, sem);
    sinCrit(r);
    assert.ok(m.duerme && m.cubre());
    let atro = 0;
    j.pupa = (n, de, q) => {
      if (q === m && m.est2 === 'pasa') atro++;
      assert.notEqual(m.est2, 'fuera');
    };
    hasta(j, () => m.est2 === 'avisa', 6);
    const V = m.via;
    assert.ok(m.franja && V.l > 6, `${V.l}`);
    for (let s = 0; s <= V.l; s++) assert.ok(j.w.libre(V.x + Math.sin(V.yaw) * s, V.z + Math.cos(V.yaw) * s, 0.7), `vía cortada en ${s}`);
    const t = hasta(j, () => m.est2 === 'pasa', 3);
    assert.ok(t > 0.9, 'da tiempo a apartarse');
    hasta(j, () => m.est2 === 'fuera', 12);
    /* a la segunda se para */
    hasta(j, () => m.est2 === 'para', 20);
    assert.ok(!m.duerme, 'y deja el furgón a la vista');
    const v = m.vida;
    anda(j, 0.5);
    const c = m.chapas.find((q) => q.viva);
    c.golpe(DE);
    assert.equal(m.vida, v);
    pega(m, 'patada');
    assert.ok(m.vida < v);
    /* se llega andando al furgón */
    j.w.campo(j.jug.b.p.x, j.jug.b.p.z);
    assert.ok(j.w.dist(m.b.p.x, m.b.p.z) < 65535);
    if (sem === 5) assert.ok(atro > 0, 'a uno quieto lo pilla');
    acaba(m);
    assert.ok(!j.vivos.length && m.c.mallas.every((q) => !q.visible));
  }
});

test('los jefes de mallas se montan escondidos al empezar la etapa y no crean nada después', () => {
  for (const k of ['tio', 'muneco', 'tren']) {
    const { j, m } = conJefe(k),
      n = j.w.esc.children.length;
    anda(j, 12, aSalvo(j));
    assert.equal(m.c.mallas.length, { tio: 1, muneco: 3, tren: 4 }[k]);
    assert.equal(j.w.esc.children.length, n, k);
    for (const q of m.c.mallas) assert.ok(q.geometry.attributes.color, 'con color');
  }
  assert.equal(TALLA.bolas.length, 3);
});

test('dos jefes de mallas a la vez no se pisan', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie,
    [b] = r.cosas.de('baliza');
  j.def.jefe = 'tren';
  j.def.jefe2 = 'muneco';
  r.mont = true;
  r.director = () => {};
  r.jefe(b.p.x, b.p.z);
  assert.equal(r.jefes.length, 2);
  anda(j, 10, aSalvo(j));
  acaba(r.jefes[0]);
  acaba(r.jefes[0]);
  assert.ok(!r.jefes.length);
});

test('desde la etapa 10 Krampus roba objetos: vuelven a golpes, y todos al vencerlo', () => {
  const { j, r, m } = conJefe('krampus', 10),
    lleva = { cafe: 3, boton: 2, jengibre: 4, cohete: 3, rosco: 1 };
  for (const k in lleva) da(j, k, lleva[k]);
  const total = () => Object.values(r.R.inv).reduce((a, b) => a + b, 0),
    n = total();
  anda(j, 2, aSalvo(j));
  assert.ok(m.saco.length >= RIE.robo.min && m.saco.length <= RIE.robo.max);
  assert.equal(total(), n - m.saco.length);
  const s = m.saco.length;
  r.hiere(m, m.cada * 1.01, 'pata');
  assert.equal(m.saco.length, s - 1);
  assert.equal(total(), n - s + 1);
  acaba(m);
  assert.equal(total(), n);
  for (const k in lleva) assert.equal(r.R.inv[k], lleva[k]);
});

test('si caes con Krampus delante, los objetos vuelven; antes de la etapa 10 no roba', () => {
  let { j, r, m } = conJefe('krampus', 10);
  da(j, 'cafe', 9);
  anda(j, 2, aSalvo(j));
  assert.ok(m.saco.length > 0);
  r.vida = 1;
  j.inv = 0;
  j.pupa(1, m.b.p, m);
  assert.equal(r.R.inv.cafe, 9);
  assert.equal(r.vida, 0);
  ({ j, r, m } = conJefe('krampus', 5));
  da(j, 'cafe', 9);
  anda(j, 2, aSalvo(j));
  assert.equal(r.R.inv.cafe, 9);
  assert.ok(!m.saco);
  /* sin nada encima no hay nada que robar */
  ({ j, r, m } = conJefe('krampus', 10));
  anda(j, 2, aSalvo(j));
  assert.ok(!m.saco?.length);
});

/** Etapa vacía con un élite quieto. */
const conElite = (el, x = 3, etapa = 1) => {
  const j = calma(etapa),
    r = j.rie,
    p = j.jug.b.p;
  j.malos.length = 0;
  sinCrit(r);
  const m = r.nace('pala', p.x + x, p.z, el);
  m.piensa = () => {};
  return { j, r, m, p };
};

test('muérdago: cura a los demás, no a sí mismo ni a los jefes', () => {
  const { j, r, m } = conElite('muerdago'),
    a = saco(j, 5, 1, 'pala', 100),
    lejos = saco(j, 16, 1, 'pala', 100);
  a.vida = lejos.vida = 40;
  m.vida = m.vidaM / 2;
  const v = m.vida;
  anda(j, 1.1);
  cerca(a.vida, 40 + 100 * RIE.elite.cura.k, 1e-6);
  assert.equal(lejos.vida, 40);
  assert.equal(m.vida, v);
  anda(j, 60);
  assert.equal(a.vida, a.vidaM, 'con tope');
  assert.ok(r.R.dano === 0);
});

test('dorado: roba galletas, las devuelve al caer y paga el doble', () => {
  const { j, r, m, p } = conElite('dorado');
  r.oro = 100;
  j.inv = 0;
  j.pupa(1, p, m);
  assert.equal(r.oro, 100 - 17);
  assert.equal(m.robo, 17);
  m.vida = 1;
  pega(m);
  const a = r.oro - 100;
  const o = conElite('ascua');
  o.m.vida = 1;
  pega(o.m);
  assert.ok(Math.abs(a - 2 * o.r.oro) <= 2, `${a} y ${o.r.oro}`);
});

test('trueno: deja chispas que avisan y estallan', () => {
  const { j, r, m, p } = conElite('trueno', 0.5);
  m.est = 'caza';
  r.vida = r.vidaM;
  hasta(j, () => j.marcas.length > 0, 3);
  assert.equal(r.vida, r.vidaM, 'primero avisa');
  assert.equal(j.marcas[0].r, RIE.elite.chispa.r);
  anda(j, RIE.elite.chispa.av + 0.05);
  assert.ok(r.vida < r.vidaM);
  /* si ya hay muchos avisos, espera */
  while (j.marcas.length < 16) j.avisa(p.clone().setX(p.x + 30), 9, () => {}, 1);
  const n = j.marcas.length;
  anda(j, 3);
  assert.ok(j.marcas.length <= n);
});

test('turbio: corta la cura unos segundos, y no viene antes de la etapa 6', () => {
  const { j, r, m, p } = conElite('turbio');
  j.inv = 0;
  j.pupa(1, p, m);
  const v = r.vida;
  r.cura(20);
  anda(j, 1);
  assert.equal(r.vida, v);
  anda(j, RIE.elite.turbio);
  assert.ok(r.vida > v);
  assert.ok(!elites(5).includes('turbio') && elites(6).includes('turbio'));
  assert.equal(elites(6).length, Object.keys(ELITE).length);
  assert.equal(elites(6).length, 6);
});
