import './ui/fuentes.css';
import './ui/estilos.css';
/** Arranque, bucle y paso entre pantallas. */
import * as T from 'three';
import { $, G, OP, TI, calmo, clamp, mem, rng } from './nucleo/util.js';
import { FX, cam, render } from './nucleo/render.js';
import { piezas } from './actores/rig.js';
import { A, MUS, S, ahoga, audio } from './nucleo/audio.js';
import { ACTOS, NIVELES, nivel } from './juego/niveles.js';
import { E, conecta, mando, olvida, pulsa, suelta, toma } from './nucleo/entrada.js';
import { H, Partida } from './juego/partida.js';
import { ESTILOS, ponEstilo } from './estilos/lista.js';
import { aviso, capa, creditos, final, marcaEstilo, mejora, montaMenu, pausa, pintaMenu, quita } from './ui/ui.js';
import { Cine } from './juego/cine.js';
import { FINAL, FRASES, TONO } from './juego/guion.js';
import { ofrece } from './juego/mejoras.js';
import { borra, guarda, recupera } from './juego/guardado.js';
import { UM } from './mundo/materiales.js';
import { JUG } from './actores/jugador.js';

const lien = $('c');
render.monta(lien);
piezas();
let RUN = null,
  cargando = false,
  ta = performance.now(),
  mF = 0,
  nF = 0,
  buen = 0,
  mide = null;

function limpia() {
  const j = G.J;
  G.J = null;
  if (j) {
    j.vivo = false;
    if (j.cine) {
      j.cine = null;
      $('cine').hidden = true;
    }
    j.cierra();
  }
  document.body.classList.remove('encine');
  $('gui').style.opacity = 0;
  $('tip').classList.remove('v');
  $('gran').classList.remove('va');
  ahoga(0);
}
/** Crea la partida del nivel actual. `intro`: con conversación si el nivel la tiene. */
function arranca(intro) {
  if (cargando) return;
  cargando = true;
  guarda(RUN);
  const def = nivel(RUN.niv, RUN.sem);
  document.body.classList.add('jug');
  document.body.classList.remove('menu');
  const va = () => {
    limpia();
    olvida();
    const j = new Partida(def, RUN);
    G.J = j;
    j.monta();
    ponEstilo(OP.estilo, j.w);
    quita();
    cargando = false;
    MUS.on = 1;
    MUS.bpm = j.mis.bpm;
    ta = performance.now();
    const ya = () => {
      j.vivo = true;
      j.grande(j.obj[0].t, 1.9);
    };
    $('hN').textContent = `${def.niv}. ${def.nom}`;
    if (intro && def.voz) new Cine(j, def.voz, ya);
    else ya();
  };
  if (intro) {
    capa('<p class="car">' + ACTOS[def.acto - 1] + ', nivel ' + def.niv + ' de ' + NIVELES.length + '<b>' + def.nom + '</b></p>');
    setTimeout(va, 90);
  } else va();
}
function juega(n = 1) {
  audio();
  RUN = { niv: n, mej: {}, sem: (Math.random() * 1e6) | 0 };
  if (n === 1 && !mem.get('jugado', 0)) RUN.sem = 41;
  mem.set('jugado', 1);
  arranca(true);
}
/** Sigue la partida guardada donde se dejó: al empezar el nivel o, si ya estaba ganado, eligiendo mejora. */
function continua() {
  const q = recupera();
  if (!q) return juega(1);
  audio();
  RUN = q.run;
  if (!q.pend) return arranca(true);
  document.body.classList.remove('menu');
  elige(q.pend);
}
/** Pantalla de título: el propio juego, con la cámara dando vueltas a la plaza. */
function titulo() {
  limpia();
  olvida();
  quita();
  document.body.classList.remove('jug');
  document.body.classList.add('menu');
  const j = new Partida(nivel(1, 41), { niv: 1, mej: {}, sem: 41 });
  G.J = j;
  j.monta();
  j.titulo = 0.001;
  FX.neg = 1;
  ponEstilo(OP.estilo, j.w);
  MUS.on = 0;
  pintaMenu(recupera());
  ta = performance.now();
}
function cambia(id) {
  ponEstilo(id, G.J && G.J.w);
  marcaEstilo();
  if (G.J && !G.J.titulo) aviso(G.estilo.nom);
  FX.neg = Math.max(FX.neg, 0.35);
}

G.termina = (j) => {
  j.vivo = false;
  /* lo que se dice al terminar, antes de la repetición y la nota */
  if (j.fin === 'bien' && j.def.vozFin && !j.hablado) {
    j.hablado = true;
    new Cine(j, j.def.vozFin, () => G.termina(j));
    return;
  }
  if (j.fin === 'bien' && j.gra.f.length > 60 && !calmo) {
    $('gran').classList.remove('va');
    j.empiezaRep();
    return;
  }
  resultado(j);
};
function pausar() {
  const j = G.J;
  if (!j || !j.vivo || j.pausa || j.fin || j.titulo) return;
  j.pausa = true;
  $('avi').classList.remove('v');
  ahoga(1);
  pausa({
    sigue() {
      quita();
      j.pausa = false;
      olvida();
      ahoga(0);
      ta = performance.now();
    },
    repite() {
      arranca(false);
    },
    sale: titulo,
  });
}
function resultado(j) {
  const t = j.t,
    d = j.def,
    R0 = d.rangos,
    ra = t < R0[0] ? 'S' : t < R0[1] ? 'A' : t < R0[2] ? 'B' : 'C',
    rk = 'rec-' + d.niv,
    re = mem.get(rk, null),
    bien = j.fin === 'bien',
    nueva = bien && (re === null || t < re);
  if (nueva) mem.set(rk, t);
  if (bien) mem.set('max', Math.max(mem.get('max', 1), Math.min(NIVELES.length, d.niv + 1)));
  if (bien) d.niv < NIVELES.length ? guarda({ ...RUN, objetos: j.objs.l }, j.conCarta ? 2 : 1) : borra();
  const l = FRASES[bien ? 'bien' : 'mal'],
    fr = bien && d.niv >= NIVELES.length ? FINAL : l[(d.niv + j.bajas) % l.length];
  for (let i = 0; i < 9; i++) setTimeout(() => S.voz(TONO[fr[0]]), i * 80);
  final(
    { bien, ra, t, re, nueva, j, fr, R: R0, acaba: d.niv >= NIVELES.length },
    {
      sigue() {
        if (d.niv >= NIVELES.length) return creditos({ sale: titulo });
        RUN.objetos = j.objs.l;
        elige(j.conCarta ? 2 : 1);
      },
      repite() {
        arranca(false);
      },
      sale: titulo,
    },
  );
}
/** Elegir mejora; la carta escondida da una segunda. */
function elige(n) {
  const l = ofrece(RUN.mej, 3, rng(RUN.sem + RUN.niv * 7919 + n));
  const pasa = () => {
    RUN.niv++;
    arranca(true);
  };
  if (!l.length) return pasa();
  mejora(l, n, (id) => {
    RUN.mej[id] = (RUN.mej[id] || 0) + 1;
    S.coge();
    if (n < 2) return pasa();
    guarda(RUN, n - 1);
    elige(n - 1);
  });
}

function cuadro(dt) {
  const j = G.J;
  if (!j) return;
  TI.value += dt * (j.ts ?? 1);
  if (j.rep) {
    if (toma('finta', 200) || toma('b0', 200) || !j.repite(dt)) {
      j.rep = null;
      resultado(j);
      j.pausa = true;
    }
  } else {
    if (toma('otra', 400) && (j.vivo || j.fin === 'mal') && !j.cine) return arranca(false);
    if (j.vivo || j.fin) {
      j.acc += Math.min(dt, 0.05) * j.ts;
      let n = 0;
      while (G.J === j && j.acc >= H && n++ < 9) {
        j.acc -= H;
        j.paso(H);
      }
      if (G.J !== j) return;
      if (n >= 9) j.acc = 0;
    }
    j.frame(dt, clamp(j.acc / H, 0, 1));
  }
  if (G.J) render.pinta(G.J.w.esc);
}
function bucle(t) {
  requestAnimationFrame(bucle);
  const dr = (t - ta) / 1e3;
  ta = t;
  mando(ENT);
  const j = G.J;
  if (!j || j.pausa || cargando || document.hidden) return;
  cuadro(clamp(dr, 0.0005, 0.05));
  if (mide) mide(dr);
  /* si el equipo no llega, baja la resolución; si le sobra, la sube */
  mF += dr;
  if (++nF >= 45) {
    const m = (mF / nF) * 1e3;
    mF = nF = 0;
    if (m > 21 && render.escala > 0.5) {
      render.escalaA(Math.max(0.5, render.escala * 0.85));
      buen = 0;
    } else if (m < 10.5 && render.escala < 1 && ++buen > 8) {
      render.escalaA(Math.min(1, render.escala * 1.12));
      buen = 0;
    }
  }
}
/** Pausa o sigue: Esc, P y el botón Start del mando. */
function conmuta() {
  const s = document.querySelector('[data-a=sigue][data-esc]');
  s ? s.click() : pausar();
}
const ENT = {
  audio,
  pausa: conmuta,
  /* qué menú hay delante, para moverse por él con el mando */
  menu: () => (!$('capa').hidden ? $('capa') : G.J?.cine ? $('cine') : G.J?.titulo ? $('menu') : null),
  jugando: () => !!(G.J && (G.J.vivo || G.J.rep) && !G.J.cine && !G.J.pausa),
  enJuego: () => !!(G.J && !G.J.titulo && !G.J.pausa),
  pierdeFoco: pausar,
  tecla(e) {
    const j = G.J;
    if (e.code === 'KeyM' && !e.repeat) {
      A.mudo = !A.mudo;
      mem.set('mudo', A.mudo);
      if (A.sal) A.sal.gain.value = A.mudo ? 0 : OP.vol;
      aviso(A.mudo ? 'Sin sonido' : 'Con sonido');
      return true;
    }
    if (j && j.cine) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (!e.repeat) j.cine.sigue();
        return true;
      }
      if (e.code === 'Escape') {
        j.cine.acaba();
        return true;
      }
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      conmuta();
      return true;
    }
    const c = !$('capa').hidden;
    if (c && e.code === 'KeyR') {
      const b = document.querySelector('#capa [data-a=repite]');
      b && b.click();
      return true;
    }
    return c && e.target.closest?.('input,button') !== null && e.code !== 'KeyR';
  },
};
conecta(lien, ENT);
/* rueda o botón central: tiempo lento */
lien.addEventListener('mousedown', (e) => {
  if (e.button === 1) {
    e.preventDefault();
    pulsa('lento');
  }
});
$('cine').onclick = () => G.J && G.J.cine && G.J.cine.sigue();
$('cS').onclick = (e) => {
  e.stopPropagation();
  G.J && G.J.cine && G.J.cine.acaba();
};
$('pau').onclick = pausar;
addEventListener('resize', () => render.mide());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pausar();
});
{
  const h = decodeURIComponent(location.hash.slice(1));
  if (ESTILOS.some((e) => e.id === h)) OP.estilo = h;
}
montaMenu({ juega, continua });
titulo();
requestAnimationFrame(bucle);
/* gancho para las pruebas automáticas: solo con ?prueba en la dirección */
if (location.search.includes('prueba')) {
  /* contador para medir en equipos reales: media, peor fotograma, resolución y llamadas de dibujo */
  const e = document.createElement('div');
  e.id = 'fps';
  document.body.append(e);
  let s = 0,
    n = 0,
    peor = 0;
  mide = (dr) => {
    s += dr;
    n++;
    peor = Math.max(peor, dr);
    if (s < 0.5) return;
    e.textContent = `${Math.round(n / s)} fps   ${((s / n) * 1e3).toFixed(1)} ms   peor ${(peor * 1e3).toFixed(0)} ms\n${Math.round(render.escala * 100)} % de resolución   ${render.R.info.render.calls} llamadas`;
    s = n = peor = 0;
  };
  window.__t = {
    G,
    E,
    cuadro,
    pulsa,
    suelta,
    arranca,
    juega,
    cambia,
    render,
    cam,
    TI,
    FX,
    UM,
    JUG,
    T,
    ESTILOS,
    set RUN(v) {
      RUN = v;
    },
    get RUN() {
      return RUN;
    },
  };
}
