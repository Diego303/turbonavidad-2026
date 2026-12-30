/** Cromos: el icono de un objeto sobre un círculo del color de su rareza, en la escena y mirando a la cámara. */
import * as T from 'three';
import { render } from '../nucleo/render.js';
import { matDibujo } from './materiales.js';
import { TAU, hayDOM } from '../nucleo/util.js';
import { colBotin, icoBotin } from '../juego/botin.js';

/* las texturas y el cuadro se guardan de una etapa a otra */
const YA = {};
let cuadro;
function textura(id) {
  if (YA[id]) return YA[id];
  const c = document.createElement('canvas'),
    /* sin acelerar: si no, la gráfica compila lo suyo para pintar cada icono y se para 50 ms */
    q = c.getContext('2d', { willReadFrequently: true }),
    t = new T.CanvasTexture(c),
    im = new Image();
  c.width = c.height = 128;
  t.colorSpace = T.SRGBColorSpace;
  q.arc(64, 64, 56, 0, TAU);
  q.fillStyle = colBotin(id);
  q.fill();
  q.lineWidth = 9;
  q.strokeStyle = '#14101f';
  q.stroke();
  im.onload = () => {
    q.drawImage(im, 22, 22, 84, 84);
    t.needsUpdate = true;
  };
  im.src =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(icoBotin(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="168" height="168" '));
  return (YA[id] = t);
}
/** Pone uno en la escena, de `s` metros. Se quita con `quitaCromo`. */
function cromo(J, id, s) {
  let m;
  if (hayDOM) {
    m = new T.Mesh((cuadro ??= new T.PlaneGeometry(1, 1)), matDibujo(textura(id)));
    m.userData.comun = true;
    m.rotation.set(-0.5, Math.PI / 4, 0, 'YXZ');
    m.scale.setScalar(s);
  } else m = new T.Object3D();
  J.w.esc.add(m);
  return m;
}
function quitaCromo(J, m) {
  J.w.esc.remove(m);
  m.material && render.suelta(m.material);
}

export { cromo, quitaCromo };
