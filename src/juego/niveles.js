/**
 * Los 15 niveles, en cuatro actos. Hoy hay tres tipos de misión y todos los niveles usan uno de ellos;
 * `idea` guarda la misión propia que le toca en el plan (docs/PLAN.md, fase 3).
 */
import { lerp } from '../nucleo/util.js';

const N = (acto, nom, mision, idea, voz) => ({ acto, nom, mision, idea, voz });
const ACTOS = ['La casa vacía', 'La voz', 'Krampus', 'Nochebuena'];
const NIVELES = [
  N(1, 'El corral', 'corral', '', [
    ['Pipa', 'Tienen a los renos en jaulas. Tres, repartidas por el pueblo.'],
    ['Voz', 'Escucho todo lo que decís. Por si no lo sabíais.'],
    ['Cardo', 'Lo sabíamos. Cierra bien la puerta esta noche.'],
    ['Voz', '¿Por qué?'],
    ['Cardo', 'Para que me haga ilusión abrirla.'],
  ]),
  N(1, 'Antenas', 'antenas', 'Cortar la señal que escucha tu cabaña'),
  N(1, 'Vecinos', 'plaza', 'Defender tu propia casa hasta que amanezca'),
  N(1, 'Correo perdido', 'corral', 'Recuperar tres sacas de cartas antes de que las quemen'),
  N(2, 'La aduana', 'antenas', 'Cruzar sin dejar a nadie en pie, o sin que nadie te vea', [
    ['Voz', 'Once inviernos jubilado. Y sigues entrando por la puerta principal.'],
    ['Cardo', 'Es la única que tiene felpudo.'],
  ]),
  N(2, 'Pan de jengibre', 'plaza', 'Vaciar la cantina de los guardias, a oscuras'),
  N(2, 'El afinador', 'corral', 'Atrapar vivo con el gancho a un viejo compañero'),
  N(2, 'Quién habla', 'antenas', 'Subir a la torre desde la que habla la voz', [
    ['Voz', 'Has roto mis antenas, mis jaulas y mi paciencia.'],
    ['Cardo', 'Me quedaba la tarde libre.'],
    ['Voz', 'Nunca me has preguntado cómo me llamo.'],
    ['Cardo', 'No quería ser maleducado.'],
    ['Krampus', 'Krampus. Y tengo a tu jefe sentado delante.'],
  ]),
  N(3, 'Cazador', 'plaza', 'Ahora te buscan a ti: sobrevivir a tres oleadas'),
  N(3, 'Lo que se llevó', 'corral', 'Recuperar el reloj sin tiempo lento', [
    ['Lumbre', 'Ese reloj que llevas no es tuyo.'],
    ['Cardo', 'Es suyo. Me lo dejó el día que me fui.'],
    ['Krampus', 'Así reparte el mundo en una noche. Lo quiero de vuelta.'],
  ]),
  N(3, 'Pueblo sin luces', 'antenas', 'Encender las farolas una a una'),
  N(3, 'Ventisca', 'plaza', 'No se ve nada: hay que oír'),
  N(4, 'El convoy', 'corral', 'Saltar de camión en camión con el gancho'),
  N(4, 'La jaula', 'antenas', 'Llegar hasta Papá Noel, que no quiere salir', [
    ['Noel', 'Has tardado.'],
    ['Cardo', 'Once inviernos. ¿Por qué no has salido? Esa jaula la abres tú con un suspiro.'],
    ['Noel', 'Mientras yo esté aquí, él está aquí. Y no en las casas.'],
    ['Cardo', 'Eras el cebo.'],
    ['Noel', 'Y tú el que siempre viene.'],
  ]),
  N(4, 'Nochebuena', 'plaza', 'Krampus, cara a cara', [
    ['Krampus', 'Podrías haberte quedado en la cama.'],
    ['Cardo', 'Me despertaste.'],
  ]),
];
const MISION = {
  corral: { t: 'Abre las jaulas de los renos', n: 3, fin: 'Vuelve a la entrada' },
  antenas: { t: 'Derriba las antenas', n: 3, fin: 'Vuelve a la entrada' },
  plaza: { t: 'No dejes a nadie en pie', n: 0 },
};
/** Todo lo que cambia con el nivel. La dificultad sale de aquí y de ningún otro sitio. */
function nivel(n, sem) {
  const q = NIVELES[(n - 1) % NIVELES.length],
    k = Math.min(1, (n - 1) / (NIVELES.length - 1));
  return {
    ...q,
    niv: n,
    sem: (sem + n * 7919) | 0,
    enemigos: Math.min(26, 8 + Math.round((n - 1) * 1.15) + (q.mision === 'plaza' ? 2 : 0)),
    cad: lerp(1.15, 0.72, k),
    turnos: Math.min(5, 2 + ((n / 4) | 0)),
    rangos: [45, 75, 120].map((t) => t * (1 + k * 0.7)),
  };
}

export { ACTOS, MISION, NIVELES, nivel };
