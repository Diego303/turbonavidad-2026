/**
 * Los cuerpos con los que se puede jugar. Cardo está en `trajes.js`; los demás se registran aquí al importarlo.
 *   HEROES           tipos que se dibujan como quien juega: con su material y sin silueta a través de las paredes
 *   EXTRA[tipo]      lo que lleva aparte del cuerpo: { piezas(), n, mat, pon(tandas, c, torso, cabeza, rx) }
 */
const HEROES = new Set(['cardo']);
const EXTRA = {};

export { EXTRA, HEROES };
