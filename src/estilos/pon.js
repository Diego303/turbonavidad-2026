/** Aplica el aspecto de tebeo al render, a la luz del nivel y a los personajes. Las mecánicas no lo miran. */
import { Color } from 'three';
import { E_COMIC } from './comic.js';
import { DE, HORAS } from './horas.js';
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
  loma: 1,
  bomb: 1,
};
/** El color tal como se ve: así se guarda la escena, y el pase no lo toca. */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255),
  tinta = (v, h) => v.setRGB(...rgb(h));
const _k = new Color();
/**
 * Todo se pone entero cada vez: lo que cambia un mapa no pasa al siguiente. Lo propio de un mapa va en `w.amb`:
 * `mision`: la del nivel de historia, que tiene su hora (`horas.js`); un mapa de nieve de Riesgo la dice en `w.hora`.
 * `luz` (encima de la del estilo), `um` (números de material), `suelo` (tres colores, o seis si hay un segundo suelo), `dibujo` (sus trazos, de `SUELOS`), `polvo` y `humo`.
 */
function ponEstilo(w, mision) {
  const e = E_COMIC,
    m = w.amb || HORAS[w.hora || DE[mision]] || {},
    u = { ...UM0, ...e.um, ...m.um },
    s = m.suelo || e.suelo;
  for (const k in u) typeof u[k] === 'string' ? UM[k].value.set(...rgb(u[k])) : (UM[k].value = u[k]);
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
  const f = tinta(w.esc.fog.color, '#' + w.esc.fog.color.getHexString());
  UM.nieb.value.set(f.r, f.g, f.b, w.esc.fog.density);
  FX.tono.set(...(w.tono || [1, 1, 1]));
}

export { ponEstilo };
