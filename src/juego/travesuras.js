/** Lo que se elige antes de salir a Riesgo de Nieve: las travesuras, que cambian una regla, y las ocho noches, que se suman. */

const TRAVESURAS = {
  cristal: { n: 'Cristal', d: 'El triple de daño, pero un cuarto de la vida' },
  enjambre: { n: 'Enjambre', d: 'El doble de enemigos, con la mitad de vida' },
  elites: { n: 'Solo élites', d: 'Todos los enemigos son élites' },
  aguinaldo: { n: 'Aguinaldo', d: 'Los enemigos sueltan objetos. No hay cofres' },
  bando: { n: 'Un solo bando', d: 'En cada etapa, un único tipo de enemigo' },
  rencor: { n: 'Rencor', d: 'Los enemigos dejan un petardo encendido al caer' },
  prisa: { n: 'Con prisa', d: 'El frío sube el doble de rápido y los enemigos pagan el doble' },
  carta: { n: 'A la carta', d: 'Cada cofre te deja elegir uno de tres' },
};
/** Cada noche lleva también lo de las anteriores. La primera se abre al volver a casa en Ventisca, y cada una, al ganar la de antes. */
const NOCHES = [
  'Empiezas cada etapa a media vida',
  'Las cúpulas son más pequeñas',
  'Todo es más caro',
  'Los enemigos corren más',
  'Te curas la mitad',
  'Ganas menos galletas',
  'Los enemigos atacan más a menudo',
  'Cada golpe te quita vida máxima hasta la etapa siguiente',
];
/** Los números de unas y de otras. */
const REG = {
  cristal: { dano: 3, vida: 0.25 },
  /** `tope`: cuántos puede haber a la vez como mucho. */
  enjambre: { n: 2, vida: 0.5, tope: 40 },
  /** Siendo todos, aguantan, cuestan y pagan menos que un élite suelto. */
  elites: { vida: 1.7, por: 1.6 },
  aguinaldo: { sale: 0.13, elite: 0.4 },
  rencor: { av: 1, r: 2.1, dano: 0.7, suyo: 1.5 },
  prisa: { frio: 2, oro: 2 },
  noche: { vida: 0.5, cupula: 0.75, caro: 1.3, corre: 1.15, cura: 0.5, oro: 0.75, cad: 0.8, mella: 0.3, minimo: 0.3, desde: 5 },
};
/** Las que valen de una lista, sin repetir. */
const limpia = (l) => (Array.isArray(l) ? Object.keys(TRAVESURAS).filter((k) => l.includes(k)) : []);

export { NOCHES, REG, TRAVESURAS, limpia };
