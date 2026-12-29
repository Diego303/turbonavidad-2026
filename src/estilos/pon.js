/** Aplica el aspecto de tebeo al render, a la luz del nivel y a los personajes. Las mecánicas no lo miran. */
import { E_COMIC } from './comic.js';
import { UM, siluM } from '../mundo/materiales.js';
import { G } from '../nucleo/util.js';
import { FX, render } from '../nucleo/render.js';

/** Números de material por defecto; `E_COMIC.um` cambia los que le hacen falta. */
const UM0 = {
  nie: '#cdddf8',
  nieK: 1,
  det: 0.4,
  barro: 0,
  rim: 1,
  rimC: '#567ac7',
  alb: 1,
  satu: 1,
  osc: 0,
  ruSu: 0.82,
  bri: 1,
  surco: 1,
  bomb: 1,
  trama: 1,
};
function ponEstilo(w) {
  const e = E_COMIC,
    u = { ...UM0, ...e.um };
  for (const k in u) typeof u[k] === 'string' ? UM[k].value.set(u[k]) : (UM[k].value = u[k]);
  G.estilo = e;
  siluM.uniforms.c.value.set(e.silu || '#ff5a3c');
  siluM.uniforms.k.value = e.siluK ?? 0.7;
  G.polvo = e.polvo;
  G.humo = e.humo;
  render.estilo(e);
  w.luz(e);
  FX.tono.set(...(w.tono || [1, 1, 1]));
}

export { ponEstilo };
