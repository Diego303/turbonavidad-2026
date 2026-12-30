/** Frases sueltas de la radio. Una por final de nivel. */
import { E, clic, tecla } from '../nucleo/entrada.js';
import { OP } from '../nucleo/util.js';

const FRASES = {
  mal: [
    ['Voz', 'Ese ha sonado a cadera.'],
    ['Voz', 'Once inviernos quieto. Se nota.'],
    ['Voz', '¿Te traigo una silla?'],
    ['Pipa', 'Eso no estaba en el plano.'],
    ['Lumbre', 'Respira. Otra vez.'],
    ['Voz', 'Lo he oído desde aquí.'],
  ],
};
/** Lo último que se oye al terminar cada nivel, en orden. */
const CIERRE = [
  ['Cardo', 'Tres renos. Cero preguntas.'],
  ['Pipa', 'He visto cosas menos delicadas en una serrería.'],
  ['Lumbre', 'Y eso que venías solo a mirar.'],
  ['Cardo', 'Pues ya no estoy jubilado.'],
  ['Voz', 'Tengo más guardias.'],
  ['Cardo', 'Les he dejado la cena a medias.'],
  ['Pipa', 'Ya canta. La voz sale de la torre.'],
  ['Lumbre', 'Krampus. Creía que era un cuento para asustar.'],
  ['Pipa', 'Ese de ahí arriba no era un guardia.'],
  ['Cardo', 'Se lo guardo. Hasta que se lo devuelva.'],
  ['Lumbre', 'Se han asomado tres ventanas.'],
  ['Cardo', 'Que se abriguen.'],
  ['Pipa', 'La leña se queda. Tú sigue subiendo.'],
  ['Noel', 'Baja tú primero. Te está esperando.'],
  ['Cardo', 'Feliz Navidad. Y ahora, a la cama.'],
];
/** Krampus por los altavoces, desde que dice quién es: [segundo, frase]. `jefe`: una por fase. */
const VOCES = {
  8: [
    [14, 'Sube, sube. Las vistas son bonitas.'],
    [45, 'Se me oye peor. ¿Has tocado algo?'],
  ],
  9: [[9, 'He salido a estirar las piernas. Mira hacia arriba.']],
  10: [[16, 'Tic, tac. Perdona, es que ahora lo oigo yo.']],
  11: [[18, 'He apagado las luces. Los niños duermen mejor así.']],
  12: [[22, 'No te veo. Pero te oigo las rodillas.']],
  13: [[14, 'Se te escapa el autobús, Cardo.']],
  14: [[20, 'Llevo semanas guardándolo. No me lo despiertes.']],
  hola: ['Acércate. Hoy regalo.', 'Nada de galletas. Solo una firma.', 'Dos cosas buenas, con su letra pequeña.', 'Tú otra vez. Elige.'],
  trato: ['Trato hecho.', 'No admito devoluciones.', 'Que lo disfrutes. Casi todo.', 'Firmado. Ya no hay vuelta.'],
  jefe: ['Ven. Tengo carbón para ti.', 'Basta de juegos.', 'Dame eso. Es mío.'],
};
/** Lo que enseñan los carteles de los primeros niveles: [tecla, qué hace]. Uno o dos verbos por nivel; el 1, los de moverse. */
function lecciones(niv) {
  const T = (k, tac) => (E.tac ? tac : tecla(k));
  return (
    {
      1: [
        [E.tac ? (OP.zurdo ? 'Dedo der.' : 'Dedo izq.') : [tecla('ad'), tecla('iz'), tecla('at'), tecla('de')].join(' '), 'moverte'],
        [E.tac ? 'Patada' : clic(2).replace('derecho', 'der.'), 'patada: vuela todo'],
        [T('gancho', 'Gancho'), 'gancho: tira', 'y luego patea'],
        [T('agacha', 'Agachar'), 'agáchate y', 'no te oyen'],
      ],
      2: [
        [T('lento', 'Lento'), 'frena el tiempo'],
        [T('finta', 'Finta'), 'atraviesa', 'los disparos'],
      ],
      3: [[T('objeto', 'Objeto'), 'usa lo que salga', 'de los regalos']],
    }[niv] || []
  );
}
/** Créditos, después del último nivel. */
const CREDITOS = [
  ['TurboNavidad 2026', 'Una noche de trabajo de un duende jubilado'],
  ['Con', 'Cardo, Pipa, Lumbre y Papá Noel'],
  ['Y', 'Krampus, que venía a por el reloj'],
  ['Los carboneros', 'Ya están en casa. Con agujetas'],
  ['Música', 'Villancicos de siempre, a 160 por minuto'],
  ['Hecho con', 'Three.js, código y nada de nieve de verdad'],
];
/** La frase suelta tras el nivel. Desde el 8 ya se sabe quién es la Voz. */
function frase(niv, bien, bajas) {
  if (bien) return CIERRE[(niv - 1) % CIERRE.length];
  const [q, s] = FRASES.mal[(niv + bajas) % FRASES.mal.length];
  return [q === 'Voz' && niv >= 8 ? 'Krampus' : q, s];
}
const TONO = { Noel: 74, Cardo: 92, Voz: 64, Krampus: 52, Lumbre: 150, Pipa: 210 };

/** Al volver a casa desde Riesgo de Nieve, por la chimenea. La última, tras las ocho noches. */
const CASA = [
  [
    ['Krampus', '¿Te vas? Ahora que empezaba a nevar.'],
    ['Cardo', 'Se me enfría la cena.'],
    ['Krampus', 'Volveré el año que viene.'],
    ['Cardo', 'Llama antes.'],
  ],
  [
    ['Noel', '¿Queda alguno ahí fuera?'],
    ['Cardo', 'Los que corrían más que yo.'],
    ['Noel', 'Entonces quedan muchos.'],
    ['Cardo', 'Ponme sopa.'],
  ],
  [
    ['Krampus', 'De mi noche no se va nadie.'],
    ['Cardo', 'Yo. Por la chimenea.'],
    ['Krampus', 'Eso es cosa del otro.'],
    ['Cardo', 'Me debe una.'],
  ],
  [
    ['Krampus', 'Ocho noches. Eso no lo había hecho nadie.'],
    ['Cardo', 'Tampoco lo había pedido nadie.'],
    ['Krampus', '¿Y ahora qué?'],
    ['Cardo', 'Ahora, a dormir. Hasta Reyes.'],
  ],
];

export { CASA, CIERRE, CREDITOS, TONO, VOCES, frase, lecciones };
