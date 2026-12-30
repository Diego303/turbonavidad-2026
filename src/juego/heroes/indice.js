/** Qué clase lleva cada personaje. */
import { Cardo } from './cardo.js';
import { Chapucero } from './chapucero.js';
import { Skup } from './skup.js';

const CLASES = { cardo: Cardo, skup: Skup };
/** En Riesgo, Cardo cambia el reloj por el martillo. */
const creaHeroe = (J) => new (J.quien === 'cardo' && J.run.modo === 'riesgo' ? Chapucero : CLASES[J.quien])(J);

export { creaHeroe };
