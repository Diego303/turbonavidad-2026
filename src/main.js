import './ui/fuentes.css';
import './ui/estilos.css';
/** Arranque, bucle y paso entre pantallas. */
import * as T from 'three';
import { $, G, OP, TI, calmo, clamp, mem, rng } from './nucleo/util.js';
import { FX, cam, render } from './nucleo/render.js';
import { clasifica } from './nucleo/grafica.js';
import { Ritmo } from './nucleo/ritmo.js';
import { adelanta, piezas } from './actores/rig.js';
import { A, MUS, S, afina, ahoga, audio, volumen } from './nucleo/audio.js';
import { calla, enchufa, ponme, pulso, suena } from './musica/musica.js';
import { ACTOS, NIVELES, nivel } from './juego/niveles.js';
import { E, clic, conecta, mando, olvida, pulsa, suelta, tecla, toma } from './nucleo/entrada.js';
import { H, Partida } from './juego/partida.js';
import { ponEstilo } from './estilos/pon.js';
import {
  aviso,
  caminos,
  capa,
  creditos,
  cuaderno,
  desliza,
  eligeHistoria,
  eligePer,
  eligeRiesgo,
  final,
  finRiesgo,
  laboratorio,
  mejora,
  montaMenu,
  pausa,
  pintaBaul,
  pintaDespensa,
  pintaHistoria,
  pintaMenu,
  pintaReto,
  pintaAjustes,
  quita,
} from './ui/ui.js';
import { Cine } from './juego/cine.js';
import { TONO, frase } from './juego/guion.js';
import { ofrece } from './juego/mejoras.js';
import { RUTAS, cruce, retoDe } from './juego/rutas.js';
import { epocaHoy } from './juego/epocas.js';
import { apuntaReto, despensa, premio, suma } from './juego/despensa.js';
import { OBJETOS } from './juego/objetos.js';
import { LAB, defLab } from './juego/laboratorio.js';
import { defDe, nuevaRiesgo } from './juego/riesgo.js';
import { apuntaCasa, apuntaMarca, eligeDif, marcas, supera } from './juego/marcas.js';
import { Marcador } from './ui/marcador.js';
import { Escaparate } from './ui/escaparate.js';
import { borra, guarda, recupera } from './juego/guardado.js';
import { UM, muestras } from './mundo/materiales.js';
import { JUG } from './actores/jugador.js';

const lien = $('c'),
  ritmo = new Ritmo(mem.get('res2', {}).e, OP.cal);
let RUN = null,
  cargando = false,
  GPU = { n: '', clase: '' }, // con qué gráfica dibuja el navegador
  ta = performance.now(), // el último fotograma dibujado
  tr = ta, // el último refresco de la pantalla
  pinto = true,
  giro = 0, // intentos: la ruleta no reparte siempre en el mismo orden
  mide = null;
/** Enciende la gráfica y moldea las piezas. Una sola vez, y nunca antes de que se haya pintado el menú. */
function enciende() {
  if (render.R) return;
  render.monta(lien, 1, ritmo.ligera, 1, OP.gpu === 'ahorro');
  GPU = clasifica(render.nombre);
  /* con una dedicada hay sitio para dibujar más grande que la pantalla: la línea sale más fina */
  const { e, T, r } = mem.get('res2', {});
  ritmo.max = GPU.clase === 'dedicada' ? 1.5 : 1;
  ritmo.T = T || 0;
  ritmo.rapido = !!r;
  ritmo.escala = e || 1;
  ritmo.limita(OP.cal);
  if (ritmo.max > 1) render.escalaA(ritmo.max, ritmo.ligera);
  render.escalaA(ritmo.escala, ritmo.ligera);
  piezas();
}
/** Hace `f` después del siguiente pintado: lo que haya en pantalla se ve antes de ponerse a trabajar. */
const trasPintar = (f) => {
  let ya = false;
  const v = () => ya || ((ya = true), f());
  requestAnimationFrame(() => setTimeout(v));
  setTimeout(v, 250); // con la pestaña oculta no hay pintado que esperar
};
/** Dibuja a la resolución que aguanta el equipo. */
const escala = () => render.escalaA(ritmo.escala, ritmo.ligera);
/** La próxima vez se empieza como se ha acabado esta. */
const apuntaRitmo = () => mem.set('res2', { e: ritmo.escala, T: ritmo.T, r: ritmo.rapido });
addEventListener('pagehide', apuntaRitmo);
/** Lo que se elija en Ajustes se ve en el acto, detrás de la ventana. */
function calidad() {
  if (!ritmo.limita(OP.cal)) return;
  escala();
  ritmo.limpia();
  if (G.J) render.pinta(G.J.w.esc);
}
/** Hace `f` cuando sobre tiempo entre fotogramas. */
const ocio = (f) => (window.requestIdleCallback ? requestIdleCallback(f) : setTimeout(f, 80));
/** Los personajes que falten se modelan en ratos libres, pero nunca jugando: solo Krampus son 40 ms. Los del nivel ya están. */
let modela = false;
function resto() {
  modela = true;
  if (ENT.jugando()) setTimeout(resto, 500);
  else if (adelanta()) ocio(resto);
  else modela = false;
}
/** Lo recién montado ya se puede dibujar. */
function lista() {
  document.body.classList.remove('prep');
  cargando = false;
  ritmo.limpia();
  ta = performance.now();
  if (!modela) ocio(resto);
}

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
  $('hV').hidden = $('rul').hidden = true;
  $('tip').classList.remove('v');
  $('gran').classList.remove('va');
  ahoga(0);
}
/** Crea la partida del nivel actual. `intro`: con conversación si el nivel la tiene. */
function arranca(intro) {
  if (cargando) return;
  cargando = true;
  const rie = RUN.modo === 'riesgo';
  if (!RUN.reto && !RUN.lab && !rie) guarda(RUN);
  const def = RUN.lab ? defLab(RUN.lab) : rie ? defDe(RUN) : nivel(RUN.niv, RUN.sem, RUTAS[RUN.ruta]);
  if (!RUN.reto) def.giro = giro++;
  document.body.classList.toggle('lab', !!RUN.lab);
  document.body.classList.toggle('riesgo', rie);
  document.body.classList.add('jug');
  document.body.classList.remove('menu');
  const va = () => {
    enciende();
    limpia();
    olvida();
    const j = new Partida(def, RUN);
    G.J = j;
    j.monta();
    if (j.rie) j.rie.marc = new Marcador(j.rie);
    ponEstilo(j.w, def.mision);
    apuntaRitmo();
    render.calienta(
      j.w.esc,
      muestras(),
      () => {
        /* el primer dibujo manda las mallas a la gráfica y da un tirón: que sea con la cartela delante */
        cuadro(1e-4);
        intro ? trasPintar(() => empieza(j)) : empieza(j);
      },
      true,
    );
  };
  const empieza = (j) => {
    quita();
    lista();
    /* cada mapa, su canción. Repetir no la cambia: vuelve a entrar desde el golpe */
    MUS.vivo = !(intro && def.voz);
    MUS.k = 1;
    MUS.ten = 0;
    enchufa(); // por si se ha empezado antes de que saliera la plaza
    suena(def.lab ? 'lab' : rie ? `riesgo ${RUN.sem} ${def.etapa}` : `nivel ${def.niv} ${RUN.sem}`);
    const ya = () => {
      j.vivo = true;
      if (!def.lab) j.grande(j.obj[0].t, 1.9);
    };
    $('hN').textContent = def.lab ? 'Laboratorio' : rie ? def.nom : `${def.niv}. ${def.nom}`;
    $('labC').textContent = def.lab ? conTecla(LAB[def.lab].como) : '';
    if (intro && def.voz) new Cine(j, def.voz, ya);
    else ya();
  };
  if (intro) {
    const s = def.tienda
      ? 'Fuera del tiempo'
      : rie
        ? `Riesgo de Nieve, etapa ${def.etapa}`
        : `${ACTOS[def.acto - 1]}, nivel ${def.niv} de ${NIVELES.length}`;
    capa(`<p class="car">${s}<b>${def.nom}</b></p>`);
    trasPintar(va);
  } else va();
}
/** Los textos dicen «X» y «clic»: si se han cambiado, se ponen los suyos. */
const conTecla = (s) =>
  E.tac
    ? s.replace(/\bX\b/g, 'Habilidad')
    : s.replace(/\bX\b/g, tecla('loco')).replace(/\bclic\b/gi, (c) => (c === 'Clic' ? clic(0) : clic(0).toLowerCase()));
function juega(n = 1) {
  audio();
  const con = despensa().objeto;
  RUN = { niv: n, mej: {}, sem: (Math.random() * 1e6) | 0, objetos: con ? [con] : [] };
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
  q.pend === 3 ? camina() : elige(q.pend);
}
/** Riesgo de Nieve: partida nueva. No toca la campaña guardada. `marca`: la que había al empezar. `mas`: noche y travesuras. */
function riesgo(dif = 'media', sem, intro = true, mas = {}) {
  audio();
  RUN = nuevaRiesgo(dif, sem, null, mas);
  RUN.marca = eligeDif(RUN.dif, RUN.per);
  arranca(intro);
}
/** Quién sale en grande en la plaza: `[personaje, vista]`. Sin nadie, Cardo en el menú. La plaza puede estar aún montándose. */
let luce;
function escaparate(...q) {
  luce = q[0] ? q : ['cardo', 'menu'];
  const j = G.J;
  if (!j?.titulo || j.prep) return;
  (j.esca ??= new Escaparate(j)).pon(...luce);
}
/** Primero con quién y luego la dificultad. */
function abreRiesgo(quien = marcas().per) {
  audio();
  escaparate(quien);
  eligePer(quien, {
    mira: (k) => escaparate(k),
    gira: (d) => G.J?.esca?.arrastra(d),
    va(per) {
      S.coge();
      escaparate(per, 'riesgo');
      eligeRiesgo(marcas(), { va: (dif, mas) => riesgo(dif, undefined, true, { ...mas, per }), sale: () => abreRiesgo(per) });
    },
    sale: titulo,
  });
}
/** Desde el título: qué historia. Con una a medias, pregunta si se sigue o se empieza otra. */
function historia() {
  const q = recupera();
  audio();
  eligeHistoria(q, {
    cardo: () => (q ? pintaHistoria(q, { sigue: continua, nueva: () => juega(1), sale: historia }) : juega(1)),
    sale: titulo,
  });
}
/** El baúl: lo que se abre desde él vuelve a él. `ultimo`: dónde se queda el foco al volver. */
function abreBaul(ultimo) {
  const a = (k) => () => abreBaul(k);
  audio();
  pintaBaul({
    ultimo,
    despensa: () => pintaDespensa(a('despensa')),
    cuaderno: () => cuaderno(a('cuaderno')),
    lab: () => abreLab(a('lab')),
    sale: titulo,
  });
}
/** Reto del día: una partida de un solo nivel que no toca la que está guardada. */
function reto() {
  audio();
  const q = retoDe();
  pintaReto(q, {
    va() {
      RUN = q;
      arranca(true);
    },
    sale: titulo,
  });
}
/** Laboratorio: lista de mecánicas. Se abre desde el baúl o al pausar dentro. No toca la partida guardada. */
function abreLab(vuelve = titulo) {
  const j = G.J,
    d = j?.def.lab;
  audio();
  if (d) para(j);
  laboratorio(d, {
    prueba(id) {
      RUN = { niv: 3, mej: {}, sem: 77, lab: id };
      arranca(false);
    },
    sigue: () => (d ? sigue(j) : vuelve()),
    sale: titulo,
  });
}
/** Salta a la mecánica siguiente o a la anterior. */
function otraLab(k = 1) {
  if (!G.J?.def.lab || !G.J.vivo || G.J.pausa) return;
  const l = Object.keys(LAB);
  RUN.lab = l[(l.indexOf(RUN.lab) + k + l.length) % l.length];
  arranca(false);
}
/** Pantalla de título: el propio juego, con la cámara dando vueltas a la plaza. */
function titulo() {
  olvida();
  quita();
  escaparate();
  pintaMenu(recupera());
  /* al cerrar un menú abierto desde el título, la plaza sigue ahí */
  if (G.J?.titulo && G.J.gorro === OP.gorro && G.J.def.plaza === plazaHoy()) return;
  limpia();
  document.body.classList.remove('jug', 'lab', 'riesgo');
  document.body.classList.add('menu', 'prep');
  calla();
  trasPintar(plaza);
}
const plazaHoy = () => epocaHoy()?.plaza || 'normal';
/** La plaza que se ve detrás del menú. El menú ya funciona: si entretanto se ha empezado a jugar, no hace falta. */
function plaza() {
  if (cargando || G.J) return;
  enciende();
  const j = new Partida({ ...nivel(1, 41), plaza: plazaHoy() }, { niv: 1, mej: {}, sem: 41 });
  j.monta();
  j.titulo = 0.001;
  j.gorro = OP.gorro;
  ponEstilo(j.w);
  G.J = j;
  j.prep = true;
  render.calienta(j.w.esc, muestras(), () => {
    if (G.J !== j) return;
    j.prep = false;
    FX.neg = 1;
    escaparate(...luce);
    cuadro(1e-4);
    lista();
  });
  /* mientras la gráfica compila no hay nada en pantalla: buen momento para lo que da un tirón */
  setTimeout(() => {
    afina();
    enchufa();
  });
}
/** Aquí no se juega: la música se queda en el fondo hasta que se vuelva. */
function calma() {
  MUS.vivo = false;
  pulso();
}
G.termina = (j) => {
  j.vivo = false;
  calma();
  $('hV').hidden = true;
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
function para(j) {
  j.pausa = true;
  $('avi').classList.remove('v');
  ahoga(1);
}
function sigue(j) {
  quita();
  j.rotula();
  j.pausa = false;
  olvida();
  ahoga(0);
  ta = performance.now();
}
function pausar() {
  const j = G.J;
  if (!j || !j.vivo || j.pausa || j.fin || j.titulo) return;
  if (j.def.lab) return abreLab();
  para(j);
  const abre = () =>
    pausa(
      {
        ajustes: () => pintaAjustes(abre, !!j.rie, calidad, GPU),
        sigue: () => sigue(j),
        repite() {
          arranca(false);
        },
        /* solo en Riesgo: se deja aquí la partida y cuenta lo que se haya llegado */
        acaba() {
          j.vivo = false;
          finRie(j);
        },
        sale: titulo,
      },
      j.rie,
    );
  abre();
}
/** Fin de una etapa de Riesgo: con el trineo, a la siguiente, y por la puerta, a la tienda; si ha caído o lo deja, se acabó la partida. */
function finRie(j) {
  /* se apunta en cada etapa: si se cierra la página a medias, la marca queda */
  apuntaMarca(RUN);
  if (j.fin === 'bien' && !RUN.casa) return arranca(true);
  const abre = RUN.casa && apuntaCasa(RUN);
  finRiesgo(
    j.rie,
    { marca: RUN.marca, nueva: !RUN.tra.length && supera(RUN, RUN.marca), abre },
    {
      repite: otraVez,
      noche: () => riesgo('dura', undefined, false, { noche: abre, per: RUN.per }),
      otro() {
        titulo();
        abreRiesgo(RUN.per);
      },
      sale: titulo,
    },
  );
}
/** Repetir: en Riesgo no se repite la etapa, se empieza otra partida. */
function otraVez() {
  if (RUN.modo === 'riesgo') return riesgo(RUN.dif, undefined, false, { noche: RUN.noche, tra: RUN.tra, per: RUN.per });
  arranca(false);
}
function resultado(j) {
  if (j.rie) return finRie(j);
  const t = j.t,
    d = j.def,
    R0 = d.rangos,
    ra = t < R0[0] ? 'S' : t < R0[1] ? 'A' : t < R0[2] ? 'B' : 'C',
    rk = 'rec-' + d.niv,
    bien = j.fin === 'bien',
    ruta = RUTAS[RUN.ruta];
  let re = mem.get(rk, null),
    nueva = bien && (re === null || t < re),
    galletas = 0;
  if (RUN.reto) {
    re = despensa().dia === RUN.reto ? despensa().mejor : null;
    nueva = false;
    if (bien) {
      const q = apuntaReto(RUN.reto, t);
      ({ galletas, nueva } = q);
      re = q.mejor;
    }
  } else if (bien) {
    if (nueva) mem.set(rk, t);
    /* repetir un nivel ya cobrado no da más galletas ni más objetos */
    if (RUN.pag !== d.niv) {
      RUN.pag = d.niv;
      galletas = premio(ra, j.vistos, ruta);
      suma(galletas);
      if (ruta?.objeto && j.objs.l.length < j.objs.max) j.objs.l.push(Object.keys(OBJETOS)[(RUN.sem + d.niv) % 4]);
    }
  }
  const mejs = j.conCarta || ruta?.doble ? 2 : 1;
  if (bien && !RUN.reto) mem.set('max', Math.max(mem.get('max', 1), Math.min(NIVELES.length, d.niv + 1)));
  if (bien && !RUN.reto) d.niv < NIVELES.length ? guarda({ ...RUN, objetos: j.objs.l }, mejs) : borra();
  const fr = frase(d.niv, bien, j.bajas);
  for (let i = 0; i < 9; i++) setTimeout(() => S.voz(TONO[fr[0]]), i * 80);
  final(
    { bien, ra, t, re, nueva, j, fr, R: R0, acaba: d.niv >= NIVELES.length, galletas, reto: RUN.reto },
    {
      sigue() {
        if (d.niv >= NIVELES.length) return creditos({ sale: titulo });
        RUN.objetos = j.objs.l;
        elige(mejs);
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
  if (!l.length) return camina();
  mejora(l, n, RUN.mej, (id) => {
    RUN.mej[id] = (RUN.mej[id] || 0) + 1;
    S.coge();
    if (n < 2) return camina();
    guarda(RUN, n - 1);
    elige(n - 1);
  });
}
/** Elegir por dónde se va al siguiente nivel. */
function camina() {
  guarda(RUN, 3);
  caminos(cruce(RUN), NIVELES[RUN.niv].nom, (id) => {
    RUN.ruta = id;
    RUN.niv++;
    S.coge();
    arranca(true);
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
    /* en Riesgo la R no tira una partida larga por un dedazo: solo vale cuando ya se ha caído */
    if (toma('otra', 400) && ((j.vivo && !j.rie) || j.fin === 'mal') && !j.cine) return otraVez();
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
  const d = t - tr,
    j = G.J;
  tr = t;
  mando(ENT);
  if (!j || j.pausa || j.prep || cargando || document.hidden) {
    if (j?.pausa && !cargando) ritmo.refresco(d, true);
    ta = t;
    return;
  }
  /* entre este refresco y el de antes no se ha dibujado nada: es lo que tarda la pantalla */
  if (!pinto) ritmo.refresco(d);
  pinto = ritmo.toca(t - ta) && !(pinto && !ritmo.T);
  if (!pinto) return;
  const dr = (t - ta) / 1e3,
    a = performance.now();
  ta = t;
  render.mideGPU(() => cuadro(clamp(dr, 0.0005, 0.05)));
  if (!j.titulo) pulso();
  if (mide) mide(dr);
  if (ritmo.mira(dr * 1e3, render.gpu, performance.now() - a)) escala();
}
/** Pausa, sigue o, en cualquier otra ventana, vuelve a la de antes: Esc, P y el botón Start del mando. */
function conmuta() {
  const s = document.querySelector('#capa [data-esc]');
  if (!s) return pausar();
  /* volver no es elegir a ciegas: vale nada más abrirse la ventana (`detail`, como un clic de ratón) */
  s.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: s.dataset.a === 'sale' ? 1 : 0 }));
}
const ENT = {
  audio,
  pausa: conmuta,
  /* qué menú hay delante, para moverse por él con el mando */
  menu: () => (!$('capa').hidden ? $('capa') : G.J?.cine ? $('cine') : document.body.classList.contains('menu') ? $('menu') : null),
  jugando: () => !!(G.J && (G.J.vivo || G.J.rep) && !G.J.cine && !G.J.pausa),
  enJuego: () => !!(G.J && !G.J.titulo && !G.J.pausa),
  pierdeFoco: pausar,
  tecla(e) {
    const j = G.J;
    if (e.code === 'KeyM' && !e.repeat) {
      A.mudo = !A.mudo;
      mem.set('mudo', A.mudo);
      volumen();
      aviso(A.mudo ? 'Sin sonido' : 'Con sonido');
      return true;
    }
    if (e.code === 'Tab' && j?.def.lab && j.vivo && !j.pausa) {
      e.preventDefault();
      if (!e.repeat) otraLab(e.shiftKey ? -1 : 1);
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
    /* una ventana larga también se desliza con las flechas, menos encima de una barra, que las usa para lo suyo */
    const d = { ArrowDown: 70, ArrowUp: -70, PageDown: 300, PageUp: -300 }[e.code];
    if (c && d && e.target.type !== 'range' && desliza(d)) {
      e.preventDefault();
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
  /* nadie quiere techno saliendo de una pestaña que no ve */
  if (A.on) document.hidden ? A.ctx.suspend() : A.ctx.resume();
});
OP.gorro = despensa().gorro;
montaMenu({
  historia,
  riesgo: abreRiesgo,
  reto,
  baul: () => abreBaul(),
  otraLab: () => otraLab(),
  ajustes: () => pintaAjustes(titulo, false, calidad, GPU, () => location.reload()),
});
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
    e.textContent = `${Math.round(n / s)} fps   ${((s / n) * 1e3).toFixed(1)} ms   peor ${(peor * 1e3).toFixed(0)} ms\n${Math.round(render.escala * 100)} % de resolución   1 de cada ${ritmo.cada} refrescos de ${ritmo.T.toFixed(1)} ms   gráfica ${render.gpu.toFixed(1)} ms   ${render.R.info.render.calls} llamadas`;
    s = n = peor = 0;
  };
  window.__t = {
    G,
    E,
    ritmo,
    cuadro,
    pulsa,
    suelta,
    arranca,
    juega,
    riesgo,
    /* cancion('fum'): acero, carillon, carbon, fum, azucar o reyes */
    cancion: ponme,
    A,
    MUS,
    S,
    render,
    cam,
    TI,
    FX,
    UM,
    JUG,
    T,
    abreRiesgo,
    set RUN(v) {
      RUN = v;
    },
    get RUN() {
      return RUN;
    },
  };
}
