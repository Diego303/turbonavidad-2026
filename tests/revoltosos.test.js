/** Los seis enemigos que se añaden a Riesgo de Nieve. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { anda, calma, cerca, conAzar, junto, montaRiesgo, saco } from './ayuda.js';
import { RIE } from '../src/juego/riesgo.js';
import { REV } from '../src/actores/revoltosos.js';
import { BORDE } from '../src/mundo/mapaRiesgo.js';
import { hyp, v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0);
/** Sitio despejado para que nada estorbe: el que tenga más metros libres alrededor. */
const claro = (j, r = 5) => {
  for (let i = 0; i < 4000; i++) {
    const x = ((i * 37) % 90) - 45,
      z = ((i * 53) % 90) - 45;
    let ok = true;
    for (let d = 0; d <= r && ok; d++)
      for (let a = 0; a < 8 && ok; a++) ok = j.w.libre(x + Math.cos(a * 0.785) * d, z + Math.sin(a * 0.785) * d, 0.8);
    if (!ok) continue;
    for (const m of j.malos) m.b.p.y = -99;
    j.malos.length = 0;
    j.sueltos.length = 0;
    j.jug.b.p.set(x, j.w.h(x, z), z);
    return j.jug.b.p;
  }
  assert.fail('no hay ningún claro');
};

test('los seis tienen vida, daño, paga y precio en Riesgo, y crecen con la dificultad', () => {
  for (const k of ['escudo', 'cencerro', 'perro', 'petardero', 'tambor', 'falso']) {
    const j = calma(3, 5),
      r = j.rie,
      m = r.nace(k, j.jug.b.p.x + 6, j.jug.b.p.z, 'ascua');
    for (const v of [m.vida, m.kd, RIE.dMalo[k], RIE.vMalo[k], RIE.oro[k]]) assert.ok(Number.isFinite(v) && v > 0, k);
    if (k !== 'falso') assert.ok(RIE.coste[k] > 0 && RIE.desde[k] >= 0, k);
    r.pupa(m, m.b.p);
    assert.ok(Number.isFinite(r.vida), k);
    m.vida = 1;
    m.cae(v3(Math.sin(m.yaw), 0, Math.cos(m.yaw)), 5, 3, 'boom', 1);
    assert.ok(m.ko, k);
    assert.ok(Number.isFinite(r.oro) && r.oro > 0, k);
  }
});

test('petardero: corre, avisa en el suelo y revienta; a los suyos también les da', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    m = r.nace('petardero', p.x + 7, p.z),
    q = saco(j, 2.4, 1.2),
    v = r.vida;
  let aviso = 0;
  for (let i = 0; i < 120 * 6 && !m.ko; i++) {
    j.paso(1 / 120, 1 / 120);
    if (m.arde && !aviso) {
      aviso = j.t;
      assert.ok(
        j.marcas.some((a) => a.r === REV.petardero.r),
        'el suelo lo dice',
      );
      assert.equal(r.vida, r.vidaM, 'primero avisa');
    }
  }
  assert.ok(m.ko && aviso);
  cerca(j.t - aviso, REV.petardero.mecha, 0.05);
  assert.ok(v - r.vida > RIE.dMalo.petardero * 0.9);
  anda(j, 0.2);
  assert.ok(q.vida < q.vidaM);
  assert.equal(r.oro, 0, 'si revienta solo, no paga');
});

test('petardero: apartarse lo esquiva', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    m = r.nace('petardero', p.x + 5, p.z);
  for (let i = 0; i < 120 * 6 && !m.arde; i++) j.paso(1 / 120, 1 / 120);
  p.x -= 4;
  const v = r.vida;
  for (let i = 0; i < 120 && !m.ko; i++) j.paso(1 / 120, 1 / 120);
  assert.ok(m.ko && r.vida >= v);
});

test('petardero: una patada lo manda contra los suyos, y eso es daño de la patada', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    m = r.nace('petardero', p.x + 1.6, p.z),
    q = saco(j, 7, 1);
  m.prende();
  assert.equal(j.marcas.length, 1);
  j.pataH = new Set();
  assert.ok(j.pataHaz(DE) > 0);
  assert.ok(m.va && !m.arde);
  assert.equal(j.marcas.length, 0, 'el aviso se borra');
  const v = r.vida;
  anda(j, 1);
  assert.ok(m.ko);
  assert.ok(q.vidaM - q.vida >= r.dano * REV.petardero.golpe - 1e-6);
  assert.ok(r.vida >= v, 'a Cardo no le hace nada');
  assert.ok(r.R.por.pata > 0 && r.oro > 0);
});

test('petardero: tumbado de lejos, su carga les estalla a los de al lado, y uno prende a otro', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    a = r.nace('petardero', p.x + 9, p.z),
    b = r.nace('petardero', p.x + 10.5, p.z),
    q = saco(j, 11.5, 0);
  a.piensa = b.piensa = () => {};
  a.vida = b.vida = 1;
  a.cae(DE, 5, 3, 'baston', 1);
  assert.ok(a.ko && !b.ko);
  anda(j, 1);
  assert.ok(b.ko);
  cerca(q.vidaM - q.vida, 2 * r.dano * REV.petardero.resto, 0.01);
});

test('tamborilero: los de cerca corren y pegan más mientras toca; al caer, se acaba', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    t = r.nace('tambor', p.x + 9, p.z),
    m = saco(j, 7, 1, 'pala'),
    l = saco(j, -20, 0, 'pala');
  anda(j, 1, () => (j.inv = 1));
  assert.equal(m.kv, REV.tambor.vel);
  assert.equal(l.kv, 1, 'el que está lejos no lo oye');
  assert.equal(t.kv, 1, 'él no se anima solo');
  const pega = () => {
    r.vida = r.vidaM * 0.85;
    const v = r.vida;
    r.pupa(m, m.b.p);
    return v - r.vida;
  };
  const con = pega();
  t.vida = 1;
  t.cae(DE, 9, 3, 'boom', 1);
  assert.ok(t.ko);
  anda(j, REV.tambor.dura + 0.1, () => (j.inv = 1));
  assert.equal(m.kv, 1);
  cerca(con / pega(), REV.tambor.dano, 1e-6);
});

test('tamborilero: huye de Cardo, pero ni sale del mapa ni se queda sin alcance', () => {
  const j = calma(1, 77),
    r = j.rie,
    p = claro(j),
    t = r.nace('tambor', p.x + 3, p.z);
  anda(j, 14, () => {
    j.inv = 1;
    assert.ok(Math.max(Math.abs(t.b.p.x), Math.abs(t.b.p.z)) < BORDE);
  });
  const d = hyp(t.b.p.x - p.x, t.b.p.z - p.z);
  assert.ok(d > 6 && d < 26, `${d}`);
  assert.ok(!t.pesa, 'el gancho lo trae');
});

test('muñeco falso: quieto y sin cono hasta que te acercas; despierto, sus bolas frenan', () => {
  const j = montaRiesgo(1, 5),
    r = j.rie;
  r.director = () => {};
  const l = j.malos.filter((m) => m.tipo === 'falso');
  assert.ok(l.length >= 2, 'hay varios por el mapa');
  assert.ok(l.every((m) => m.duerme && m.est === 'ronda'));
  const [m] = l;
  for (const q of j.malos) if (q !== m) q.piensa = () => {};
  junto(j, m.b.p, 9);
  m.oye(j.jug.b.p, true);
  m.alerta();
  anda(j, 1);
  assert.ok(m.duerme, 'ni los ruidos ni los gritos lo despiertan');
  junto(j, m.b.p, 4);
  anda(j, 0.1);
  assert.ok(!m.duerme && m.est === 'caza');
  j.inv = 0;
  r.fri = 0;
  j.pupa(1, m.b.p, m);
  anda(j, 0.05);
  assert.equal(j.kVel, 0.6);
  let bolas = 0;
  for (let i = 0; i < 120 * 8 && !bolas; i++) {
    j.inv = 1;
    j.paso(1 / 120, 1 / 120);
    bolas = j.balas.filter((b) => b.nieve).length;
  }
  assert.equal(bolas, REV.falso.bolas);
});

test('muñeco falso: pegarle dormido es golpe crítico, y lo despierta', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j, 6),
    crea = () => {
      const m = r.nace('falso', p.x + 1.4, p.z);
      Object.assign(m, { duerme: true, est: 'ronda' });
      m.piensa = () => {};
      return m;
    },
    a = crea();
  conAzar(0.99, () => a.cae(DE, 5, 3, 'puño', 1));
  cerca(a.vidaM - a.vida, r.dano * RIE.golpe['puño'] * 2);
  assert.ok(!a.duerme);
  const v = a.vida;
  conAzar(0.99, () => a.cae(DE, 5, 3, 'puño', 1));
  cerca(v - a.vida, r.dano * RIE.golpe['puño']);
});

test('escudo: de frente para el golpe; por la espalda, con el gancho o con un objeto, no', () => {
  const j = calma(1, 5),
    r = j.rie,
    p = claro(j),
    m = saco(j, 3, 0, 'escudo');
  m.yaw = -Math.PI / 2; // mira a Cardo
  m.cae(DE, 5, 3, 'baston', 1);
  assert.equal(m.vida, m.vidaM);
  r.sec(m, 10, 'cohete');
  cerca(m.vidaM - m.vida, 10);
  const v = m.vida;
  m.cae(DE.clone().negate(), 5, 3, 'baston', 1);
  assert.ok(m.vida < v);
  delete m.piensa;
  m.tirado = 0.1;
  m.piensa(1 / 60);
  assert.ok(!m.c.escudo, 'el gancho se lo quita');
  assert.ok(p);
});

test('cencerro: los que pide llegan con números de Riesgo y no pasan del tope', () => {
  const j = calma(2, 5),
    r = j.rie,
    p = claro(j),
    c = r.nace('cencerro', p.x + 9, p.z);
  j.w.campo(p.x, p.z);
  anda(j, 6, () => (j.inv = 1));
  const l = j.malos.filter((m) => m !== c);
  assert.ok(l.length >= 1 && l.length <= 2, `${l.length}`);
  for (const m of l) assert.ok(m.vidaM > 0 && m.kd >= 1 && m.est === 'caza');
  assert.ok(c.vidaM > 0);
});

test('el director trae a toda la gente de la etapa, sin pasarse con los que apoyan', () => {
  const vistos = new Set();
  for (const sem of [3, 8, 21]) {
    const j = montaRiesgo(4, sem),
      r = j.rie;
    j.pupa = () => {};
    r.R.t = 700;
    for (const m of j.malos) m.piensa = () => {};
    anda(j, 60, (i) => {
      if (i % 60) return;
      for (const k in RIE.apoyo) assert.ok(j.malos.filter((m) => !m.ko && m.tipo === k && m.est === 'caza').length <= RIE.apoyo[k] + 1, k);
      for (const m of j.malos) {
        assert.ok(Number.isFinite(m.vida) && Number.isFinite(m.b.p.x), m.tipo);
        if (m.est !== 'caza' || m.ko) continue;
        vistos.add(m.tipo);
        m.piensa = () => {};
        if ((m.dura = (m.dura || 0) + 1) > 6) {
          m.vida = 0;
          m.cae(DE, 1, 1, 'fuego', 1);
        }
      }
    });
    for (const k of vistos) assert.ok(k in RIE.coste || k === 'falso', k);
  }
  assert.ok(vistos.size >= 7, [...vistos].join());
});
