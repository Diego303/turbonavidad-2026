/** Qué clase lleva cada personaje. */
import { Cardo } from './cardo.js';

const CLASES = { cardo: Cardo };
const creaHeroe = (J) => new CLASES[J.quien](J);

export { creaHeroe };
