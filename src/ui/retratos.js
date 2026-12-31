/** Retratos de los diálogos, sacados de las láminas de `docs/personajes.jpg`. Pipa y Lumbre aún no tienen. */
const de = (n) => new URL(`./retratos/${n}.webp`, import.meta.url).href;
const RETRATOS = {
  Cardo: de('cardo'),
  Noel: de('noel'),
  Krampus: de('krampus'),
  Voz: de('voz'),
  Skup: de('skup'),
  'Lord Chupón': de('chupon'),
  Tragaperras: de('tragaperras'),
  'El cabr*n de las ocas': de('ocas'),
};

export { RETRATOS };
