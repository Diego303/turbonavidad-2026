/** Registro de estilos y función que los aplica en caliente. Las mecánicas no saben qué estilo hay puesto. */
import { E_HORA } from './hora.js';
import { E_CINE } from './cine.js';
import { E_COMIC } from './comic.js';
import { E_MINI } from './miniatura.js';
import { E_OLEO } from './oleo.js';
import { E_NEON } from './neon.js';
import { E_GRAB } from './grabado.js';
import { UM, siluM } from '../mundo/materiales.js';
import { G, OP, hayDOM, mem } from '../nucleo/util.js';
import { render } from '../nucleo/render.js';

const ESTILOS = [E_HORA, E_CINE, E_COMIC, E_MINI, E_OLEO, E_NEON, E_GRAB];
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
/** Pone el estilo `id` en el render, la luz del mundo y la interfaz. */
function ponEstilo(id, w) {
  const e = ESTILOS.find((q) => q.id === id) || E_HORA,
    u = { ...UM0, ...e.um };
  for (const k in u) typeof u[k] === 'string' ? UM[k].value.set(u[k]) : (UM[k].value = u[k]);
  G.estilo = e;
  siluM.uniforms.c.value.set(e.silu || '#ff5a3c');
  siluM.uniforms.k.value = e.siluK ?? 0.7;
  G.polvo = e.polvo;
  G.humo = e.humo;
  render.estilo(e);
  if (w) w.luz(e);
  if (hayDOM) document.body.dataset.estilo = e.id;
  OP.estilo = e.id;
  mem.set('op2', OP);
  return e;
}

export { ESTILOS, ponEstilo };
