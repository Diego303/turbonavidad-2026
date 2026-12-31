/** Qué clase lleva cada personaje. */
import { Cardo } from './cardo.js';
import { Chapucero } from './chapucero.js';
import { Chupon } from './chupon.js';
import { Ocas } from './ocas.js';
import { Skup } from './skup.js';
import { Tragaperras } from './tragaperras.js';

const CLASES = { cardo: Cardo, skup: Skup, chupon: Chupon, tragaperras: Tragaperras, ocas: Ocas };
/** En Riesgo, Cardo cambia el reloj por el martillo. */
const creaHeroe = (J) => new (J.quien === 'cardo' && J.run.modo === 'riesgo' ? Chapucero : CLASES[J.quien])(J);

export { creaHeroe };
