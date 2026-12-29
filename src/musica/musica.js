/**
 * Qué canción suena en cada mapa. La graba `estudio` en un hilo y la mezcla `cabina` en el del sonido: aquí solo se piden y se cambian.
 * Va siempre una por delante, y así al llegar a un mapa nuevo la suya ya está.
 */
import cabina from './cabina.js?worker&url';
import { A, MUS } from '../nucleo/audio.js';

const M = {
  hilo: null,
  nodo: null,
  nada: false, // este navegador no puede
  cola: [], // lo que llega antes de que haya cabina
  sig: null, // la siguiente, ya grabada
  clave: null, // en qué mapa estamos
  falta: false, // hay mapa y aún no hay canción
  quiero: null, // solo en pruebas: la que se ha pedido por su nombre
  ult: '',
};
const manda = (d, l = []) => {
  if (M.nodo) M.nodo.port.postMessage(d, l);
  else if (M.hilo) M.cola.push([d, l]);
};
const pide = (id) => M.hilo?.postMessage({ id, sr: A.ctx.sampleRate > 50000 ? A.ctx.sampleRate / 2 : A.ctx.sampleRate });

/** Monta el estudio y la cabina, y encarga la primera. Si el navegador no puede, se juega sin música. */
function enchufa() {
  if (M.hilo || M.nada || !A.ctx?.audioWorklet) return;
  M.hilo = new Worker(new URL('./estudio.js', import.meta.url), { type: 'module' });
  M.hilo.onmessage = ({ data: c }) => {
    manda({ c }, [...new Set(Object.values(c.pistas).flatMap((p) => [p.L.buffer, p.R.buffer]))]);
    if (!c.ya || (M.quiero && c.id !== M.quiero)) return;
    M.quiero = null;
    M.sig = { id: c.id, n: c.n, v: c.v };
    if (M.falta) pincha();
  };
  pide();
  A.ctx.audioWorklet
    .addModule(cabina)
    .then(() => {
      M.nodo = new AudioWorkletNode(A.ctx, 'cabina', { numberOfInputs: 0, outputChannelCount: [2] });
      M.nodo.connect(A.mus);
      M.cola.splice(0).forEach(([d, l]) => manda(d, l));
    })
    .catch(() => {
      M.nada = true;
      M.hilo.terminate();
      M.hilo = null;
      M.cola = [];
    });
}
/** Cambia a la siguiente y encarga otra, cuando la carga del mapa ya no estorba. */
function pincha() {
  M.falta = !M.sig;
  if (!M.sig) return;
  MUS.suena = M.sig;
  M.sig = null;
  manda({ sigue: estado(), pon: MUS.suena.id });
  setTimeout(pide, 5000);
}
const estado = () => ({ k: Math.round(MUS.k * 100) / 100, ten: Math.round(MUS.ten * 20) / 20, vivo: MUS.vivo });
/** Empieza un mapa. Si es el mismo de antes, sigue su canción y vuelve a entrar desde el golpe. */
function suena(clave) {
  if (clave !== M.clave) {
    M.clave = clave;
    pincha();
  } else if (!M.falta) manda({ sigue: estado(), pon: MUS.suena.id });
}
/** Se acabó la partida: silencio. */
function calla() {
  if (M.clave === null) return;
  M.clave = null;
  M.falta = false;
  manda({ quita: 1 });
}
/** En cada fotograma: cuenta a la cabina cómo va la partida, si ha cambiado. */
function pulso() {
  const e = estado(),
    t = `${e.k}|${e.ten}|${e.vivo}`;
  if (t === M.ult) return;
  M.ult = t;
  manda({ sigue: e });
}
/** Para probar: pone una concreta en cuanto esté grabada. */
function ponme(id) {
  M.quiero = id;
  M.sig = null;
  M.falta = true;
  pide(id);
}

export { calla, enchufa, ponme, pulso, suena };
