/**
 * Pactos con Krampus: en su puesto de la tienda ofrece dos y te llevas uno, gratis. No se pagan con galletas: el precio es lo malo que traen,
 * y no se pueden dejar. Van aparte de los objetos: ni el caldero ni los ladrones los tocan. `b`: lo bueno. `m`: lo malo.
 * Cada uno se aplica donde manda su número: casi todos en `Riesgo`.
 */
const PACTO_COL = '#b48cff';
const PACTOS = {
  cuernos: {
    n: 'Cuernos de cristal',
    b: 'El doble de daño',
    m: 'La mitad de vida',
    i: '<path d="M17 34Q3 25 7 4q3 11 13 16zM23 34q14-9 10-30-3 11-13 16z" fill="#a8ecff"/><path d="M10 14l5 3M9 21l6 2M30 14l-5 3M31 21l-6 2" fill="none"/><path d="M13 33h14v4H13z" fill="#5a4f70"/>',
  },
  plomo: {
    n: 'Botas de plomo',
    b: 'El doble de vida',
    m: 'Vas un 35 % más lento',
    i: '<path d="M11 4h13v17l9 4q4 2 4 8H11z" fill="#8a93a5"/><path d="M9 32h29v5H9z" fill="#4a5265"/><path d="M11 10h13M15 21h8" fill="none"/>',
  },
  corona: {
    n: 'Corona astillada',
    b: 'La mitad de tus golpes dan galletas',
    m: 'Cada golpe que recibes te quita un 12 % de las que llevas',
    i: '<path d="M5 32 3 11l9 8 5-13 4 9 4-7 4 11 8-8-3 21z" fill="#ffcf3a"/><path d="m20 15-3 6 5 4-3 7" fill="none"/><circle cx="11" cy="27" r="2" fill="#e2323a"/><circle cx="29" cy="27" r="2" fill="#e2323a"/>',
  },
  vela: {
    n: 'Vela negra',
    b: 'La habilidad de la X se recarga en la mitad de tiempo',
    m: 'Se usa sola en cuanto está lista',
    i: '<path d="M14 17h12v18H14z" fill="#3a3148"/><path d="M14 17h12v5q-3 5-5 0-2 8-4 1-2 2-3-1z" fill="#6a5a88"/><path d="M20 15q-6-4 0-13 6 9 0 13z" fill="#b48cff"/><path d="M8 35h24v3H8z" fill="#ffcf3a"/>',
  },
  impaciente: {
    n: 'Baliza impaciente',
    b: 'Las cúpulas cargan el doble de rápido',
    m: 'Miden la mitad',
    i: '<path d="M7 31a13 13 0 0 1 26 0z" fill="#7fe8ff"/><path d="M4 31h32v5H4z" fill="#4a5265"/><path d="M22 6 13 21h6l-2 9 10-15h-6z" fill="#ffd21f"/>',
  },
  espejo: {
    n: 'Espejo egoísta',
    b: 'Cada minuto, otra copia del objeto que más llevas',
    m: 'A cambio de otro cualquiera',
    i: '<ellipse cx="20" cy="15" rx="12" ry="13" fill="#ffcf3a"/><ellipse cx="20" cy="15" rx="8" ry="9" fill="#cfeaff"/><path d="m16 17 6-8M20 20l5-7" stroke="#fff" fill="none"/><path d="M17 27h6v11h-6z" fill="#ffcf3a"/>',
  },
  corazon: {
    n: 'Corazón de carbón',
    b: 'Cada enemigo que cae te cura un 5 %',
    m: 'Nada más te cura',
    i: '<path d="M20 35Q3 24 5 13q2-7 9-6 4 1 6 5 2-4 6-5 7-1 9 6 2 11-15 22z" fill="#2f2b38"/><path d="m12 15 6 4-2 6 7 3M27 12l-3 6" stroke="#ff7a1a" fill="none"/>',
  },
  robado: {
    n: 'Reloj robado',
    b: 'Atacas un 50 % más rápido',
    m: 'La Q cuesta el doble de recargar',
    i: '<circle cx="20" cy="23" r="13" fill="#ffcf3a"/><circle cx="20" cy="23" r="9" fill="#fffdf4"/><path d="M16 4h8v6h-8z" fill="#ffcf3a"/><path d="M20 17v6l5 3" fill="none"/><path d="M6 36 34 8" stroke="#e2323a" stroke-width="4"/>',
  },
};
/** Los números de cada uno. `ofrece`: cuántos enseña el puesto. */
const PAC = {
  ofrece: 2,
  cuernos: { dano: 2, vida: 0.5 },
  plomo: { vida: 2, vel: 0.65 },
  /** `da`: galletas por golpe, que suben con el frío como las demás. `quita`: parte de las que se llevan. */
  corona: { da: 1, sale: 0.5, quita: 0.12 },
  vela: { recarga: 0.5, cada: 0.5 },
  impaciente: { carga: 2, radio: 0.5 },
  espejo: { cada: 60 },
  corazon: { cura: 0.05 },
  robado: { cad: 1.5, q: 2 },
};
/** Los que enseña el puesto esta vez, con el azar `r`. La vela, solo si se lleva algo en la X. */
function ofrece(R, r) {
  const l = Object.keys(PACTOS).filter((k) => !R.pac.includes(k) && (k !== 'vela' || R.equipo)),
    o = [];
  while (l.length && o.length < PAC.ofrece) o.push(...l.splice(Math.floor(r() * l.length), 1));
  return o;
}

export { PAC, PACTOS, PACTO_COL, ofrece };
