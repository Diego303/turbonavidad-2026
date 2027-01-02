/** La tienda de Riesgo de Nieve: una plaza pequeña, de noche, con el reloj parado. Sin enemigos: se compra y se sigue. */
import { Jugador } from '../actores/jugador.js';
import { Mundo } from './mundo.js';
import { bidon, farola, luces, muneco, pisadas, reloje, valla } from './piezas.js';
import { rng, ruido, suave, v3 } from '../nucleo/util.js';

/** Hasta dónde llega la plaza desde el centro. */
const LADO = 13;
/** Luz de noche, encima de la del estilo: luna azul, estrellas y las farolas mandan. */
const NOCHE = {
  alto: '#0d1440',
  bajo: '#3a2f7a',
  niebla: '#28346e',
  hc: '#5468c8',
  hs: '#2a2158',
  hi: 0.8,
  sol: '#9fb4ff',
  si: 1.35,
  estr: 1,
  aurora: 0.8,
  puntos: 1.6,
  halos: 1,
};
/** Dónde va cada cosa. Lo alto, al fondo: la cámara mira desde la esquina contraria. */
const PLANTA = [
  ['ollas', -3.2, -3.4],
  ['surtido', -6.4, 4.2],
  ['cara', 5.4, -5.4],
  ['pacto', -9, -2.6],
  ['trineo', 8.2, 5.2],
];
function mapaTienda(J, d) {
  const r = (J.r = rng(d.sem)),
    n = ruido(d.sem),
    w = (J.w = new Mundo({
      tam: 98,
      sem: d.sem,
      alto: (x, z) => {
        const k = suave(LADO + 0.5, LADO + 18, Math.max(Math.abs(x), Math.abs(z)));
        return k && k * (5 + n.fbm(x * 0.05, z * 0.05, 3) * 7);
      },
      rs: 24,
      menudo: 0,
    }));
  w.margen = 98 / 2 - LADO - 1;
  w.lim = LADO - 1;
  w.humos = [];
  w.noche = NOCHE;
  w.quieto = true;
  w.tono = [0.66, 0.68, 0.96];
  J.torres = [];
  w.suelo(150);
  reloje(w, -8.4, -8.4);
  J.ag = []; // parado: las agujas no se mueven
  for (const [x, z, l, c] of [
    [-10.5, 0.6, 26, '#ffa552'],
    [0.8, -9.6, 26, '#ffa552'],
    [9.8, -1.2, 22, '#ffb869'],
    [-2.4, 9.8, 22, '#ffb869'],
  ])
    farola(w, x, z, c, l, 3.3, 14);
  bidon(w, 1.6, -0.8);
  muneco(w, -10.2, 9.6, 0.8);
  for (const s of [-1, 1]) {
    valla(w, -LADO, s * LADO, LADO, s * LADO);
    valla(w, s * LADO, -LADO, s * LADO, LADO);
  }
  luces(w, v3(-10.5, 3.6, 0.6), v3(-2.4, 3.6, 9.8), 0.7);
  luces(w, v3(0.8, 3.6, -9.6), v3(9.8, 3.6, -1.2), 0.7);
  for (let i = 0; i < 5; i++) pisadas(w, r, [(r() - 0.5) * 18, (r() - 0.5) * 18], [(r() - 0.5) * 18, (r() - 0.5) * 18]);
  w.bosque(110, (x, z) => Math.max(-x, -z) > LADO + 1.8 || Math.max(x, z) > LADO + 9);
  J.jug = new Jugador(J, 3.4, 6.2, Math.PI * 1.2);
  J.sal = { p: v3(0, 0, 60), toca: () => false, abre() {} };
  J.plan = PLANTA;
  w.campo(3.4, 6.2);
  w.cg = null;
  return [{ x: -3.2, z: -3.4 }];
}

export { LADO, mapaTienda };
