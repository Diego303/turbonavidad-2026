/** Mejoras del roguelike. `n` se acumula en run.mej[id]; `max` limita cuántas veces sale. */

const MEJORAS = {
  vida: { n: 'Chaleco de lana', d: 'Aguantas un golpe más en cada nivel', max: 2 },
  bast: { n: 'Cartuchera', d: 'Llevas dos bastones más', max: 2 },
  per: { n: 'Punta de acero', d: 'El bastón atraviesa a un enemigo y sigue', max: 2 },
  rebote: { n: 'Caramelo duro', d: 'El bastón rebota una vez y busca a otro', max: 1 },
  pata: { n: 'Botas de herrero', d: 'La patada llega más lejos y empuja más', max: 2 },
  sil: { n: 'Suelas de fieltro', d: 'Tus pasos se oyen a la mitad de distancia', max: 1 },
  balas: { n: 'Doble carga', d: 'Los lanzabrasas que recoges traen dos tiros más', max: 2 },
  metralla: { n: 'Brasa viva', d: 'Tus brasas explotan al dar', max: 1 },
  petardo: { n: 'Orejeras', d: 'Las explosiones ya no te hacen daño', max: 1 },
  dash: { n: 'Aliento frío', d: 'La finta se recarga un 40 % antes', max: 1 },
  reloj: { n: 'Reloj de cuco', d: 'El tiempo lento dura un segundo más', max: 2 },
  cuerda: { n: 'Muelle nuevo', d: 'El tiempo lento se recarga un 30 % antes', max: 1 },
  segundo: { n: 'Segundero', d: 'Cada baja con el tiempo lento te devuelve medio segundo', max: 1 },
  larga: { n: 'Cuerda larga', d: 'El gancho llega cuatro metros más lejos', max: 2 },
  resorte: { n: 'Carrete engrasado', d: 'El gancho se recarga un 40 % antes', max: 1 },
  plomo: { n: 'Cinturón de plomo', d: 'Ahora pesas más que un bruto: vienen ellos', max: 1 },
  bolsillo: { n: 'Bolsillo hondo', d: 'Llevas un objeto más', max: 2 },
  piernas: { n: 'Piernas de reno', d: 'Corres un 10 % más', max: 2 },
};
/** Tres opciones distintas que aún se puedan llevar. Con `r` de semilla salen siempre las mismas. */
const ofrece = (mej, n = 3, r = Math.random) =>
  Object.keys(MEJORAS)
    .filter((k) => (mej[k] || 0) < MEJORAS[k].max)
    .map((k) => [r(), k])
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((q) => q[1]);

export { MEJORAS, ofrece };
