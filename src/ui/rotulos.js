/** Textos que flotan sobre la partida: cuánto ocupan y dónde caben. Solo cuentas, sin tocar la página. */
/** Lo que mide la letra de cada texto flotante, en píxeles. Lo mismo que en el CSS. */
const LETRA = { nu: 28, 'nu cr': 40, 'nu gu': 31, 'nu ma': 33, tx: 27, re: 32, ru: 24, 'ru a': 32, sg: 46, 'sg a': 58 };
/** Ancho y alto de un texto sin preguntárselo a la página. `ono`: con su estrella detrás. */
const mide = (s, k, ono) => (ono ? { w: (s.length * 0.42 + 1.5) * k, h: 1.7 * k } : { w: (String(s).length * 0.43 + 0.25) * k, h: k });
/** Cuánto hay que subir un texto nuevo para que no pise a los que ya están. Si arriba no cabe, baja. */
function acomoda(f, x, y, otros) {
  for (const va of [-1, 1]) {
    let b = y;
    for (let i = 0; i < 6; i++) {
      const o = otros.find((o) => !o.x && Math.abs(o.px - x) < (o.w + f.w) / 2 && Math.abs(o.py - b) < (o.h + f.h) / 2 - 1);
      if (!o) return b > 40 || va > 0 ? b - y : 0;
      b = o.py + (va * (o.h + f.h)) / 2;
      if (b < 40) break;
    }
  }
  return 0;
}

export { LETRA, acomoda, mide };
