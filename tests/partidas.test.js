/** Partidas de verdad, de principio a fin, con un jugador automático: que con cualquiera se pueda acabar una etapa, jefe incluido. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSONAJES } from '../src/juego/personajes.js';
import { juega } from './jugador.js';

for (const per of Object.keys(PERSONAJES))
  test(`${PERSONAJES[per].n}: dos etapas seguidas, con su jefe y su trineo`, () => {
    for (const sem of [3, 8]) {
      const l = juega(per, sem, { etapas: 2, firme: true });
      assert.equal(l.length, 2);
      for (const q of l) assert.ok(q.fin === 'pasa' && q.tJefe > 0 && q.bajas > 10, JSON.stringify(q));
    }
  });
