/**
 * La hora de cada sitio: el mismo pueblo nevado, de mañana, al caer el sol o con luna. Es solo luz y color de la nieve, y lo pone `ponEstilo`.
 * Dos reglas: la nieve siempre es lo más claro de la viñeta, también de noche, para que los guardias se recorten contra ella; y nunca es amarilla
 * ni naranja, que es el color de lo que ven los guardias.
 */
const HORAS = {
  /** La de la portada: sol bajo y sombra azul. */
  manana: {},
  /** Mañana de helada: todo tira a verde agua. */
  helada: {
    luz: { alto: '#1f6f8f', bajo: '#bfeee2', niebla: '#a9dbe0', hc: '#6fb3cf', hs: '#2f5f78', sol: '#f6fbe6', dir: [0.42, 0.7, 0.5] },
    um: { nie: '#ecfbf8' },
    suelo: ['#5aa3cb', '#cdeff2', '#fbfffa'],
  },
  /** Media tarde: la luz se pone amarilla y las sombras, largas. */
  oro: {
    luz: {
      alto: '#4a6fc0',
      bajo: '#ffd27a',
      niebla: '#f0cf9c',
      hc: '#8f93d6',
      hs: '#8a5a3c',
      sol: '#ffdf9a',
      dir: [-0.66, 0.5, 0.42],
      claro: 1.2,
    },
    um: { nie: '#fff3da' },
    suelo: ['#8a90da', '#f5ecdc', '#fffdf0'],
  },
  /** El sol se va: sombra morada y todo lo demás, naranja. */
  ocaso: {
    luz: {
      alto: '#3b2f7d',
      bajo: '#ff9a4d',
      niebla: '#eda183',
      hc: '#8a74cc',
      hs: '#7a3a5a',
      sol: '#ffbe86',
      dir: [-0.68, 0.42, 0.44],
      halos: 0.6,
      puntos: 1,
    },
    um: { nie: '#ffe6d6' },
    suelo: ['#7a6ccc', '#f0d6e2', '#fff3ec'],
  },
  /** Justo después: ya no hay sol y se encienden las farolas. */
  violeta: {
    luz: {
      alto: '#251c5c',
      bajo: '#c77bc4',
      niebla: '#a98fd0',
      hc: '#7a78d2',
      hs: '#5a3a78',
      sol: '#f2d6ff',
      dir: [0.5, 0.56, 0.5],
      halos: 0.8,
      puntos: 1.15,
      estr: 0.5,
    },
    um: { nie: '#efe4ff', alb: 1 },
    suelo: ['#6560c4', '#cdc4f4', '#f1eaff'],
  },
  /** Luna llena: azul entero, y lo cálido son las ventanas. */
  noche: {
    luz: {
      alto: '#0a1038',
      bajo: '#33479a',
      niebla: '#4c62b0',
      hc: '#5d74cc',
      hs: '#2c2c6a',
      sol: '#d8e6ff',
      dir: [0.46, 0.64, 0.5],
      halos: 1,
      puntos: 1.3,
      estr: 1,
      som: 0.78,
    },
    um: { nie: '#d3e1ff', alb: 0.95 },
    suelo: ['#4258b8', '#98b1f0', '#cfdfff'],
  },
  /** Arriba, en el monte: noche con aurora. */
  aurora: {
    luz: {
      alto: '#07193a',
      bajo: '#1f8f84',
      niebla: '#3f8f9c',
      hc: '#4f90bd',
      hs: '#1f4a5a',
      sol: '#dcfff0',
      dir: [-0.4, 0.66, 0.5],
      halos: 0.9,
      puntos: 1.2,
      estr: 1,
      aurora: 1,
      som: 0.78,
    },
    um: { nie: '#d2f6ee', alb: 0.96 },
    suelo: ['#3f78b4', '#a2dbe2', '#dafbee'],
  },
  /** Amanece: rosa sobre azul. */
  alba: {
    luz: {
      alto: '#4f6fc4',
      bajo: '#ffc2c8',
      niebla: '#f2c6d6',
      hc: '#8497e4',
      hs: '#7a4a78',
      sol: '#ffe2d2',
      dir: [0.64, 0.48, 0.46],
      halos: 0.4,
    },
    um: { nie: '#fff0f2' },
    suelo: ['#7c90e4', '#fbdde6', '#fff8f4'],
  },
  /** Cielo cerrado, a punto de nevar: luz plana y fría. Manda el rojo de lo que avisa. */
  plomo: {
    luz: {
      alto: '#4b5670',
      bajo: '#b9c3d4',
      niebla: '#a4b0c6',
      hc: '#8492bd',
      hs: '#4c4a66',
      sol: '#eef2f6',
      dir: [-0.2, 0.84, 0.46],
      halos: 0.6,
      puntos: 1,
      copos: 1.3,
    },
    um: { nie: '#e6ecf6', satu: 1.1 },
    suelo: ['#7488c0', '#cad7ee', '#f3f7fd'],
  },
};
/** La de cada misión de la historia: los cuatro actos van de la mañana a la Nochebuena. */
const DE = {
  corral: 'manana',
  antenas: 'helada',
  vecinos: 'violeta',
  correo: 'ocaso',
  aduana: 'plomo',
  cantina: 'noche',
  afinador: 'oro',
  torre: 'ocaso',
  cazador: 'violeta',
  reloj: 'helada',
  farolas: 'noche',
  ventisca: 'plomo',
  convoy: 'alba',
  jaula: 'aurora',
  jefe: 'noche',
};

export { DE, HORAS };
