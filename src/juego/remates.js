/**
 * Remates de Riesgo de Nieve: acabar con alguien de una forma vistosa paga más. Cada remate distinto del anterior sube la racha, y la racha
 * multiplica el premio; repetir el mismo o tardar demasiado la deja en uno. Lo paga `Riesgo.baja`. Dibujos, en `ui/fichas.js`.
 */
const REMATE = {
  /** Parte de lo que paga el caído que se añade por cada punto de racha, y hasta dónde sube. */
  mas: 0.5,
  tope: 3,
  /** Segundos para encadenar el siguiente y segundos desde el tirón del gancho en los que la patada cuenta. */
  dura: 8,
  gancho: 2,
};
const REMATES = {
  gancho: { n: 'Gancho y patada', d: 'Tráelo con el gancho y acaba con él de una patada' },
  cajon: { n: 'Aplastado', d: 'Tráete un cajón con el gancho y que lo pille por el camino' },
  pared: { n: 'Contra la pared', d: 'Mándalo de una patada contra un muro' },
  domino: { n: 'Dominó', d: 'Que lo derribe otro cuerpo, pateado o a rastras del gancho' },
  petardo: { n: 'Petardazo', d: 'Que le estalle un petardo, o el petardero que le mandas de vuelta' },
  vuelta: { n: 'Devuelto', d: 'Devuélvele una brasa de una patada' },
  vuelo: { n: 'Al vuelo', d: 'Patéalo en plena finta o llegando con el gancho' },
  hielo: { n: 'Hecho añicos', d: 'Congélalo y dale una patada' },
  torre: { n: 'Torre abajo', d: 'Patea el pie de su torre' },
};
/** Qué remate ha sido, o null si ha caído sin más. */
function remate(J, m, como) {
  const j = J.jug;
  if (J.t - m.ani < 0.3) return 'hielo';
  if (como === 'patada') return J.t - m.enT < REMATE.gancho ? 'gancho' : j.dash > 0 || j.vuelo > 0 || j.tir ? 'vuelo' : null;
  if (como === 'brasa' || (como === 'cabeza' && m.por?.k === 'brasa')) return 'vuelta';
  if (como === 'boom' || (como === 'fuego' && m.ult === 'pata')) return 'petardo';
  return { objeto: 'cajon', pared: 'pared', domino: 'domino', torre: 'torre' }[como] || null;
}

export { REMATE, REMATES, remate };
