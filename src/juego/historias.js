/** Las historias que se pueden jugar. `per`: con quién. Las que aún no están escritas no llevan niveles. */
import { NIVELES } from './niveles.js';

const HISTORIAS = {
  cardo: {
    per: 'cardo',
    n: 'La historia de Cardo',
    t: 'El último encargo',
    d: 'Krampus se ha llevado a Papá Noel. Cardo estaba jubilado.',
    niveles: NIVELES.length,
  },
  skup: { per: 'skup', n: 'La historia de Skup' },
  chupon: { per: 'chupon', n: 'La historia de Lord Chupón' },
  tragaperras: { per: 'tragaperras', n: 'La historia de Tragaperras' },
  ocas: { per: 'ocas', n: 'La historia de las ocas' },
};

export { HISTORIAS };
