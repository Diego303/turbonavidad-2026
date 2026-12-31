/**
 * Épocas del año: cambian el menú de inicio, nunca lo que se puede jugar.
 * Para añadir una: su entrada aquí y, si su plaza es nueva, otra en `PLAZAS` (`mundo/generador.js`).
 */

/** `de` y `a`: primer y último día, [mes, día], los dos incluidos. Puede cruzar el fin de año. */
const EPOCAS = {
  navidad: { n: 'Navidad', de: [12, 1], a: [1, 6], plaza: 'navidad' },
};

/** La época de ese día, o `null`. El año es el del día en que empezó: el 3 de enero sigue siendo la Navidad anterior. */
function epocaDe(f = new Date()) {
  const hoy = (f.getMonth() + 1) * 100 + f.getDate();
  for (const k in EPOCAS) {
    const e = EPOCAS[k],
      de = e.de[0] * 100 + e.de[1],
      a = e.a[0] * 100 + e.a[1],
      cruza = de > a;
    if (cruza ? hoy >= de || hoy <= a : hoy >= de && hoy <= a) return { k, ...e, anio: f.getFullYear() - (cruza && hoy <= a ? 1 : 0) };
  }
  return null;
}
/** La que toca ahora. Con `?epoca=navidad` o `?epoca=normal` en la dirección se ve cualquiera sin esperar a su fecha. */
function epocaHoy(busca = globalThis.location?.search || '', f = new Date()) {
  const k = new URLSearchParams(busca).get('epoca');
  if (k === 'normal') return null;
  if (!k || !Object.hasOwn(EPOCAS, k)) return epocaDe(f);
  const q = epocaDe(f);
  return q?.k === k ? q : { k, ...EPOCAS[k], anio: f.getFullYear() };
}
const edicion = (e) => (e ? `Edición ${e.n} ${e.anio}` : '');

export { EPOCAS, edicion, epocaDe, epocaHoy };
