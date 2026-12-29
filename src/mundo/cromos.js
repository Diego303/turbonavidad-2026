/** Cromos: el icono de un objeto sobre un círculo del color de su rareza, en la escena y mirando a la cámara. */
import * as T from 'three';
import { SIN_N } from '../nucleo/render.js';
import { TAU, hayDOM } from '../nucleo/util.js';
import { colBotin, icoBotin } from '../juego/botin.js';

/* las texturas y el cuadro se guardan de una etapa a otra */
const YA = {};
let cuadro;
function textura(id) {
  if (YA[id]) return YA[id];
  const c = document.createElement('canvas'),
    q = c.getContext('2d'),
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
    m = new T.Mesh(
      (cuadro ??= new T.PlaneGeometry(1, 1)),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { t: { value: textura(id) } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        /* marcado como luz: se ve igual de día que de noche */
        fragmentShader:
          SIN_N +
          'varying vec2 u;uniform sampler2D t;void main(){vec4 c=texture2D(t,u);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*2.3,1.);gN=vec4(.5,.5,1.,1.);}',
      }),
    );
    m.userData.comun = true;
    m.rotation.set(-0.5, Math.PI / 4, 0, 'YXZ');
    m.scale.setScalar(s);
  } else m = new T.Object3D();
  J.w.esc.add(m);
  return m;
}
function quitaCromo(J, m) {
  J.w.esc.remove(m);
  m.material?.dispose();
}

export { cromo, quitaCromo };
