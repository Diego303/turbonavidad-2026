/**
 * Los cuerpos con los que se puede jugar. Cardo está en `trajes.js`; los demás, cada uno en su archivo, se registran aquí.
 *   HEROES           tipos que se dibujan como quien juega: con su material y sin silueta a través de las paredes
 *   EXTRA[tipo]      lo que lleva aparte del cuerpo: { piezas(), n, luz, pon(tandas, c, torso, cabeza, rx, entre) }
 * Quien no anda como una persona trae su propia `posa`: sustituye a la de `Cuerpo`.
 */
import { JUEGO, JUEGOS } from './miembros.js';
import { CHUPON } from './chupon.js';
import { OCAS } from './ocas.js';
import { SKUP } from './skup.js';
import { TRAGAPERRAS } from './tragaperras.js';
import { CABEZAS, FORMAS, TORSOS, TRAJE, forma } from './trajes.js';

const HEROES = new Set(['cardo']);
const EXTRA = {};
for (const [k, H] of Object.entries({ skup: SKUP, chupon: CHUPON, tragaperras: TRAGAPERRAS, ocas: OCAS })) {
  HEROES.add(k);
  TRAJE[k] = JUEGO[k] = k;
  JUEGOS[k] = H.juego;
  TORSOS[k] = H.torso;
  CABEZAS[k] = H.cabeza;
  FORMAS[k] = { ...forma(H.forma), posa: H.posa, medio: H.medio, patas: H.patas };
  EXTRA[k] = H.extra;
}

export { EXTRA, HEROES };
