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
  /* con contrapartida: más de una cosa a cambio de menos de otra */
  cristal: { n: 'Caramelo de cristal', d: 'El bastón atraviesa a dos más, pero llevas uno menos', max: 1, pero: true },
  prisa: { n: 'Café de madrugada', d: 'Corres un 18 % más, pero el tiempo lento dura un segundo menos', max: 1, pero: true },
  abrigo: { n: 'Abrigo de oso', d: 'Aguantas dos golpes más, pero corres un 12 % menos', max: 1, pero: true },
  campana: { n: 'Cascabel en el gorro', d: 'La finta se recarga en la mitad de tiempo, pero se te oye mucho más', max: 1, pero: true },
  barco: { n: 'Soga de barco', d: 'El gancho llega seis metros más lejos, pero tarda más en recargarse', max: 1, pero: true },
  mecha: { n: 'Mecha corta', d: 'Las explosiones abarcan un 40 % más. También para ti', max: 1, pero: true },
};
/** Parejas que juntas hacen algo más. */
const PAREJAS = {
  yunque: { de: ['plomo', 'pata'], n: 'Yunque', d: 'patear a uno aturdido tumba también a los de al lado' },
  billar: { de: ['rebote', 'per'], n: 'Billar', d: 'el bastón rebota dos veces más' },
  horas: { de: ['reloj', 'segundo'], n: 'Horas extra', d: 'cada baja devuelve casi un segundo' },
  traca: { de: ['metralla', 'petardo'], n: 'Traca', d: 'tus brasas explotan el doble de grande' },
  pesca: { de: ['larga', 'sil'], n: 'Pesca furtiva', d: 'a quien traes por sorpresa no le da tiempo a avisar' },
};
/** ¿Lleva las dos mitades de la pareja `id`? */
const junto = (mej, id) => PAREJAS[id].de.every((k) => mej[k]);
/** Pareja que se completa al coger `k`, si la hay. */
const completa = (mej, k) => Object.values(PAREJAS).find((q) => q.de.includes(k) && !mej[k] && q.de.every((o) => o === k || mej[o]));
/** Tres opciones distintas que aún se puedan llevar. Con `r` de semilla salen siempre las mismas. */
const ofrece = (mej, n = 3, r = Math.random) =>
  Object.keys(MEJORAS)
    .filter((k) => (mej[k] || 0) < MEJORAS[k].max)
    .map((k) => [r(), k])
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((q) => q[1]);

export { MEJORAS, PAREJAS, completa, junto, ofrece };
