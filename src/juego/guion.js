/** Frases sueltas de la radio. Una por final de nivel. */

const FRASES = {
  mal: [
    ['Voz', 'Ese ha sonado a cadera.'],
    ['Voz', 'Once inviernos quieto. Se nota.'],
    ['Voz', '¿Te traigo una silla?'],
    ['Pipa', 'Eso no estaba en el plano.'],
    ['Lumbre', 'Respira. Otra vez.'],
    ['Voz', 'Lo he oído desde aquí.'],
  ],
  bien: [
    ['Cardo', 'Pues ya no estoy jubilado.'],
    ['Cardo', 'Tres renos. Cero preguntas.'],
    ['Pipa', 'He visto cosas menos delicadas en una serrería.'],
    ['Lumbre', 'Y eso que venías solo a mirar.'],
    ['Voz', 'Tengo más guardias.'],
    ['Cardo', 'Que se abriguen.'],
  ],
};
/** Lo último que se oye al terminar el nivel 15. */
const FINAL = ['Cardo', 'Feliz Navidad. Y ahora, a la cama.'];
const TONO = { Noel: 74, Cardo: 92, Voz: 64, Krampus: 52, Lumbre: 150, Pipa: 210 };

export { FINAL, FRASES, TONO };
