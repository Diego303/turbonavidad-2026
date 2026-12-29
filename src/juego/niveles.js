/**
 * Los 15 niveles, en cuatro actos. Las misiones están en `misiones.js` y los mapas a mano, en `mundo/planos.js`.
 */
import { lerp } from '../nucleo/util.js';

/** `voz`: conversación antes de empezar; `vozFin`: la de después de ganarlo. */
const N = (acto, nom, mision, voz, vozFin) => ({ acto, nom, mision, voz, vozFin });
const ACTOS = ['La casa vacía', 'La voz', 'Krampus', 'Nochebuena'];
const NIVELES = [
  N(1, 'El corral', 'corral', [
    ['Pipa', 'Tienen a los renos en jaulas. Tres, repartidas por el pueblo.'],
    ['Voz', 'Escucho todo lo que decís. Por si no lo sabíais.'],
    ['Cardo', 'Lo sabíamos. Cierra bien la puerta esta noche.'],
    ['Voz', '¿Por qué?'],
    ['Cardo', 'Para que me haga ilusión abrirla.'],
  ]),
  N(1, 'Antenas', 'antenas'),
  N(1, 'Vecinos', 'vecinos'),
  N(1, 'Correo perdido', 'correo'),
  N(2, 'La aduana', 'aduana', [
    ['Voz', 'Once inviernos jubilado. Y sigues entrando por la puerta principal.'],
    ['Cardo', 'Es la única que tiene felpudo.'],
  ]),
  N(2, 'Pan de jengibre', 'cantina'),
  N(2, 'El afinador', 'afinador', [
    ['Pipa', 'El Afinador fue de los nuestros. Ahora afina las antenas.'],
    ['Cardo', 'Lo quiero vivo.'],
    ['Pipa', 'Pues usa la cuerda. Corre mucho.'],
  ]),
  N(2, 'Quién habla', 'torre', [
    ['Voz', 'Has roto mis antenas, mis jaulas y mi paciencia.'],
    ['Cardo', 'Me quedaba la tarde libre.'],
    ['Voz', 'Nunca me has preguntado cómo me llamo.'],
    ['Cardo', 'No quería ser maleducado.'],
    ['Krampus', 'Krampus. Y tengo a tu jefe sentado delante.'],
  ]),
  N(3, 'Cazador', 'cazador'),
  N(3, 'Lo que se llevó', 'reloj', [
    ['Krampus', 'Mírate la muñeca, Cardo.'],
    ['Lumbre', 'El reloj. Ese reloj no era tuyo.'],
    ['Cardo', 'Es suyo. Me lo dejó el día que me fui.'],
    ['Krampus', 'Así reparte el mundo en una noche. Ahora es mío.'],
  ]),
  N(3, 'Pueblo sin luces', 'farolas'),
  N(3, 'Ventisca', 'ventisca'),
  N(4, 'El convoy', 'convoy', [
    ['Pipa', 'Cinco remolques, camino del monte. No van a parar.'],
    ['Cardo', '¿Dónde está el enganche?'],
    ['Pipa', 'En el primero. Tú estás en el último.'],
  ]),
  N(4, 'La jaula', 'jaula', null, [
    ['Noel', 'Has tardado.'],
    ['Cardo', 'Once inviernos. ¿Por qué no has salido? Esa jaula la abres tú con un suspiro.'],
    ['Noel', 'Mientras yo esté aquí, él está aquí. Y no en las casas.'],
    ['Cardo', 'Eras el cebo.'],
    ['Noel', 'Y tú el que siempre viene.'],
  ]),
  N(
    4,
    'Nochebuena',
    'jefe',
    [
      ['Krampus', 'Podrías haberte quedado en la cama.'],
      ['Cardo', 'Me despertaste.'],
    ],
    [
      ['Krampus', 'Solo quería una noche. Una entera.'],
      ['Cardo', 'Haber llamado a la puerta.'],
      ['Noel', 'Se me ha hecho tarde. ¿Tienes mi reloj?'],
      ['Cardo', 'Toma. Atrasa un poco.'],
      ['Noel', '¿Vienes? Queda medio mundo.'],
      ['Cardo', 'Estoy jubilado.'],
    ],
  ),
];
/** Misiones que piden acabar con todos: llevan dos guardias más. */
const LLENOS = ['plaza', 'vecinos', 'cantina', 'cazador', 'ventisca'];
/** En un remolque no cabe tanta gente, y Krampus ya da trabajo solo. */
const TOPE = { convoy: 14, jefe: 9 };
/** Todo lo que cambia con el nivel. La dificultad sale de aquí y de ningún otro sitio. `ruta`: el camino elegido (rutas.js). */
function nivel(n, sem, ruta = {}) {
  const q = NIVELES[(n - 1) % NIVELES.length],
    k = Math.min(1, (n - 1) / (NIVELES.length - 1));
  return {
    ...q,
    niv: n,
    sem: (sem + n * 7919) | 0,
    enemigos: Math.min(TOPE[q.mision] ?? 26, 8 + Math.round((n - 1) * 1.15) + (LLENOS.includes(q.mision) ? 2 : 0)) + (ruta.en || 0),
    cad: lerp(1.15, 0.72, k) * (ruta.cad || 1),
    oido: ruta.oido || 1,
    bast: ruta.bast || 0,
    turnos: Math.min(5, 2 + ((n / 4) | 0)),
    rangos: [45, 75, 120].map((t) => t * (1 + k * 0.7)),
  };
}

export { ACTOS, NIVELES, nivel };
