/** Remates de Riesgo de Nieve: qué cuenta como remate, lo que paga y cómo sube la racha. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { calma, monta, saco } from './ayuda.js';
import { REMATE, REMATES } from '../src/juego/remates.js';
import { RIE } from '../src/juego/riesgo.js';
import { olvidaV, sabe } from '../src/juego/cuaderno.js';
import { v3 } from '../src/nucleo/util.js';

const DE = v3(1, 0, 0),
  ORO = RIE.oro.bruto,
  /** Tumba a uno como se diga y devuelve lo que ha pagado. */
  cae = (j, como, antes) => {
    const m = saco(j, 3, 0, 'bruto', 1),
      r = j.rie;
    antes?.(m);
    r.oro = 0;
    m.cae(DE, 5, 3, como, 0);
    assert.ok(m.ko, como);
    return r.oro;
  },
  mas = (n) => ORO + Math.round(ORO * REMATE.mas * n);

test('cada forma de rematar es la suya', () => {
  const casos = {
    gancho: ['patada', (m, j) => (m.enT = j.t)],
    cajon: ['objeto'],
    pared: ['pared'],
    domino: ['domino'],
    petardo: ['boom'],
    vuelta: ['brasa'],
    vuelo: ['patada', (m, j) => (j.jug.dash = 0.1)],
    hielo: ['patada', (m, j) => (m.ani = j.t)],
    torre: ['torre'],
  };
  assert.deepEqual(Object.keys(casos).sort(), Object.keys(REMATES).sort());
  olvidaV();
  for (const [k, [como, antes]] of Object.entries(casos)) {
    const j = calma();
    assert.equal(
      cae(j, como, (m) => antes?.(m, j)),
      mas(1),
      k,
    );
    assert.equal(j.rie.rem.k, k);
    assert.equal(j.rie.R.remates, 1);
    assert.ok(sabe('r.' + k), 'queda apuntado en el cuaderno');
  }
});

test('lo de siempre no es un remate: bastón, puño, fuego, un cohete o una patada a pie firme', () => {
  const j = calma();
  for (const como of ['baston', 'cabeza', 'puño', 'fuego', 'patada']) assert.equal(cae(j, como), ORO, como);
  const m = saco(j, 3, 0, 'bruto', 1);
  j.rie.oro = 0;
  j.rie.sec(m, 50, 'cohete');
  assert.ok(m.ko);
  assert.equal(j.rie.oro, ORO);
  assert.equal(j.rie.R.remates, 0);
  /* el tirón del gancho caduca */
  j.t += 10;
  assert.equal(
    cae(j, 'patada', (q) => (q.enT = j.t - REMATE.gancho - 0.1)),
    ORO,
  );
});

test('la racha sube con remates distintos, tiene tope y se pierde al repetir o al tardar', () => {
  const j = calma();
  j.t = 100;
  assert.equal(cae(j, 'pared'), mas(1));
  assert.equal(cae(j, 'domino'), mas(2));
  assert.equal(cae(j, 'boom'), mas(3));
  assert.equal(cae(j, 'objeto'), mas(REMATE.tope));
  j.t += 2;
  assert.equal(cae(j, 'objeto'), mas(1), 'repetido');
  assert.equal(cae(j, 'pared'), mas(2));
  j.t += REMATE.dura + 1;
  assert.equal(cae(j, 'domino'), mas(1), 'tarde');
  /* dos a la vez de la misma explosión no se la quitan entre ellos */
  assert.equal(cae(j, 'boom'), mas(2));
  assert.equal(cae(j, 'boom'), mas(2));
});

test('ni jefes ni los que no pagan cuentan, y en la historia no hay remates', () => {
  const j = calma();
  assert.equal(
    cae(j, 'pared', (m) => (m.sinPaga = true)),
    0,
  );
  assert.equal(j.rie.R.remates, 0);
  const h = monta(3, 7);
  assert.equal(h.mis.remate, undefined);
  h.malos[0].cae(DE, 5, 3, 'pared', 0);
  assert.ok(h.malos[0].ko);
});
