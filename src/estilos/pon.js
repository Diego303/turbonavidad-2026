/** Aplica el aspecto de tebeo al render, a la luz del nivel y a los personajes. Las mecánicas no lo miran. */
import { Color } from 'three';
import { E_COMIC } from './comic.js';
import { UM, siluM } from '../mundo/materiales.js';
import { G } from '../nucleo/util.js';
import { FX, render } from '../nucleo/render.js';

/** Números de material por defecto; `E_COMIC.um` cambia los que le hacen falta. */
const UM0 = {
  nie: '#cdddf8',
  nieK: 1,
  alb: 1,
  satu: 1,
  surco: 1,
  bomb: 1,
};
/** Del color que se ve en pantalla al que entra en el pase, que al final lo aclara. */
const tinta = (v, h) => v.setRGB(...[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.25));
const _k = new Color();
/**
 * Todo se pone entero cada vez: lo que cambia un mapa no pasa al siguiente. Lo propio de un mapa va en `w.amb`:
 * `luz` (encima de la del estilo), `um` (números de material), `suelo` (tres colores, o seis si hay un segundo suelo), `polvo` y `humo`.
 */
function ponEstilo(w) {
  const e = E_COMIC,
    m = w.amb || {},
    u = { ...UM0, ...e.um, ...m.um },
    s = m.suelo || e.suelo;
  for (const k in u) typeof u[k] === 'string' ? UM[k].value.set(u[k]) : (UM[k].value = u[k]);
  G.estilo = e;
  siluM.uniforms.c.value.set(e.silu || '#ff5a3c');
  siluM.uniforms.k.value = e.siluK ?? 0.7;
  G.polvo = m.polvo || e.polvo;
  G.humo = m.humo || e.humo;
  G.pisa = m.pisa || 'nieve';
  render.estilo(e);
  FX.suelo.forEach((v, i) => {
    const h = s[i] ?? s[i - 3];
    if (h) v.set(...tinta(_k, h).toArray());
  });
  /* la trama es la media luz tirando a sombra. La de la nieve va a mano */
  m.suelo ? FX.suelo[6].copy(FX.suelo[0]).divide(FX.suelo[1]).addScalar(0.55).multiplyScalar(0.66) : FX.suelo[6].set(0.62, 0.74, 0.98);
  w.luz({ luz: { ...e.luz, ...w.noche, ...m.luz } });
  FX.tono.set(...(w.tono || [1, 1, 1]));
}

export { ponEstilo };
