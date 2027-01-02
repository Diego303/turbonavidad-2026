/**
 * Con qué gráfica dibuja el navegador. Una página puede pedir la potente, pero en Windows quien decide es el sistema: en un portátil con dos
 * suele tocar la integrada. Aquí se mira cuál ha tocado y se cuenta cómo cambiarla.
 */
const DEDICADA = /nvidia|geforce|quadro|\brtx\b|\bgtx\b|radeon (rx|pro|hd [5-8]\d\d\d|r[79])|radeon.* \d{4}m\b|\barc\b.*\b[ab]\d{3}/i,
  INTEGRADA = /intel|iris|uhd graphics|hd graphics|radeon(\(tm\))? graphics|radeon.*vega|radeon \d{3}m\b/i,
  SIN = /swiftshader|llvmpipe|basic render|software/i;

/** Nombre corto y clase de gráfica a partir de lo que dice el navegador. Clase: `dedicada`, `integrada`, `ninguna` (dibuja el procesador) o nada. */
function clasifica(s = '') {
  const limpio = s.replace(/,? or similar$/, '');
  let n = limpio.match(/^ANGLE \((.*)\)$/)?.[1] ?? limpio;
  /* «NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002520) Direct3D11 vs_5_0 ps_5_0, D3D11» */
  if (n !== limpio) n = n.split(', ').slice(1, 2).join() || n;
  n = n
    .replace(/^ANGLE Metal Renderer: /, '')
    .replace(/\(0x[\da-f]+\)|\((r|tm|c)\)|direct3d.*$|\/pci.*$|opengl engine/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { n, clase: SIN.test(s) ? 'ninguna' : DEDICADA.test(s) ? 'dedicada' : INTEGRADA.test(s) ? 'integrada' : '' };
}
/** Qué hay que tocar para que el navegador use la potente, paso a paso. */
function pasos(ua = '') {
  const nav = /Edg\//.test(ua) ? 'Microsoft Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : 'Google Chrome';
  if (/Windows/.test(ua))
    return [
      'Abre Configuración de Windows › Sistema › Pantalla › Gráficos.',
      `Busca ${nav} en la lista. Si no está, añádelo con «Agregar una aplicación».`,
      'En sus opciones, elige «Alto rendimiento» y guarda.',
      `Cierra ${nav} del todo, con todas sus ventanas, y vuelve a abrir el juego.`,
    ];
  if (/Mac OS/.test(ua))
    return [
      'Abre Ajustes del Sistema › Batería › Opciones.',
      'Quita el cambio automático de gráfica, si tu Mac lo tiene.',
      `Cierra ${nav} y vuelve a abrir el juego.`,
    ];
  return [`Cierra ${nav}.`, 'Ábrelo desde tu escritorio con la opción de usar la tarjeta gráfica dedicada.', 'Vuelve a abrir el juego.'];
}

export { clasifica, pasos };
