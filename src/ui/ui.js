/** Menú, pausa, resultados y mejoras. Solo pinta HTML; las decisiones las toma main.js. */
import { CREDITOS } from '../juego/guion.js';
import { $, G, OP, mem, reloj } from '../nucleo/util.js';
import { pasos as pasosGPU } from '../nucleo/grafica.js';
import { E, asigna, clic, conTeclas, guardaTeclas, mano, tecla } from '../nucleo/entrada.js';
import { MUS, S, volumen } from '../nucleo/audio.js';
import { MEJORAS, completa } from '../juego/mejoras.js';
import { DESPENSA, despensa, toca } from '../juego/despensa.js';
import { RUTAS, listaMej, paga, retoDe } from '../juego/rutas.js';
import { edicion, epocaHoy } from '../juego/epocas.js';
import { NIVELES } from '../juego/niveles.js';
import { LAB } from '../juego/laboratorio.js';
import { DIFICIL } from '../juego/riesgo.js';
import { NOCHES, TRAVESURAS } from '../juego/travesuras.js';
import { SECCION, fichas, vista } from './fichas.js';
import { PACTOS } from '../juego/pactos.js';
import { mejorMarca } from '../juego/marcas.js';
import { BOTIN, colBotin, delBotin, icoBotin } from '../juego/botin.js';
import { reparto } from '../juego/cuenta.js';
import { TODAS } from '../juego/locuras.js';
import { PERSONAJES, icoHab, nombre } from '../juego/personajes.js';
import { HISTORIAS } from '../juego/historias.js';
import { RETRATOS } from './retratos.js';
import { mmss } from './marcador.js';

const capa = (h, cl = '') => {
  const c = $('capa');
  c.innerHTML = h;
  c.className = cl;
  c.onkeydown = c.onpointerdown = null;
  c.hidden = false;
  setTimeout(() => (c.querySelector('.bo') || c.querySelector('button'))?.focus({ preventScroll: true }), 60);
  return c;
};
/**
 * Una ventana: título arriba y botones abajo, siempre a la vista. Si no cabe, se desliza solo lo de en medio.
 * `cl`: `an`, ancha; `lab` y `cuad`, las suyas.
 */
const hoja = (tit, cu, bot = '', cl = '') =>
  `<div class="pa ${cl}">${tit ? `<h2>${tit}</h2>` : ''}<div class="cu">${cu}</div>${bot ? `<div class="fi">${bot}</div>` : ''}</div>`;
/** Lo que se desliza de la ventana abierta. */
const rueda = () => $('capa').querySelector('.cu');
/** Vuelve a pintar una ventana sin perder el sitio, y deja el foco en `sel`. */
const repinta = (f, sel) => {
  const y = rueda()?.scrollTop || 0;
  f();
  if (rueda()) rueda().scrollTop = y;
  if (sel) setTimeout(() => $('capa').querySelector(sel)?.focus({ preventScroll: true }), 70);
};
/** Con el teclado y con la rueda encima del título o de los botones también se desliza. `true` si se ha movido. */
const desliza = (d) => {
  const c = rueda(),
    y = c?.scrollTop;
  if (!c) return false;
  c.scrollTop += d;
  return c.scrollTop !== y;
};
const quita = () => {
  $('capa').hidden = true;
  $('capa').innerHTML = '';
};
const aviso = (s) => {
  const a = $('avi');
  a.textContent = s;
  a.classList.add('v');
  clearTimeout(aviso.t);
  aviso.t = setTimeout(() => a.classList.remove('v'), 1300);
};
const TECLAS = () => [
  [['ad', 'iz', 'at', 'de'].map(tecla).join(' '), 'moverte'],
  ['Ratón', 'apuntar'],
  [clic(0), 'lanzar bastón o disparar'],
  [`${clic(2)} o ${tecla('pata')}`, 'patada; devuelve las brasas'],
  [tecla('gancho'), 'gancho: lo ligero viene, a lo pesado vas'],
  [tecla('objeto'), 'usar el objeto que lleves'],
  [tecla('loco'), 'la habilidad loca que toque'],
  [tecla('finta'), 'finta; atraviesas los disparos'],
  [tecla('lento'), 'tiempo lento, o tu especial en Riesgo'],
  [tecla('agacha'), 'agacharte y pasar inadvertido'],
  [tecla('otra'), 'repetir al momento'],
];
const TOQUES = () => [
  [OP.zurdo ? 'Dedo derecho' : 'Dedo izquierdo', 'moverte; apuntas solo'],
  ['Botones', 'lanzar, patada, gancho, finta, objeto, habilidad y tiempo lento'],
  ['Agachar', 'se queda puesto hasta que lo vuelves a tocar'],
];
const acciones = (c, on) => {
  let t0 = performance.now();
  c.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    /* con teclado no se elige nada hasta soltar un momento: quien pasa el diálogo a golpe de espacio no elige a ciegas */
    const t = performance.now();
    if (!e.detail && b.dataset.a !== 'repite' && t - t0 < 450) {
      t0 = t;
      return;
    }
    const f = on[b.dataset.a];
    if (f) {
      c.onclick = null;
      f(b);
    }
  };
};

function montaMenu(on) {
  $('jugar').onclick = () => on.historia();
  $('aRie').onclick = () => on.riesgo();
  $('reto').onclick = () => on.reto();
  $('aBau').onclick = () => on.baul();
  $('labS').onclick = () => on.otraLab();
  $('aAj').onclick = () => on.ajustes();
  $('capa').addEventListener('wheel', (e) => e.target.closest('.cu') || desliza(e.deltaY), { passive: true });
}
const llega = (m) => `etapa ${m.etapa} en ${mmss(m.t)}`;
/** `cur`: partida guardada, si la hay. */
function pintaMenu(cur) {
  const j = $('jugar'),
    e = edicion(epocaHoy());
  $('edi').textContent = e;
  $('edi').hidden = !e;
  j.lastElementChild.textContent = cur ? donde(cur) : 'Quince niveles hasta Krampus';
  const q = despensa(),
    r = retoDe(),
    m = mejorMarca();
  $('aRie').lastElementChild.textContent = m ? `Tu marca, ${llega(m)}` : 'A ver cuánto aguantas';
  $('reto').lastElementChild.textContent =
    q.dia === r.reto && q.mejor ? `Tu marca, ${reloj(q.mejor)}` : `${NIVELES[r.niv - 1].nom}, nivel ${r.niv}`;
  const t = matchMedia('(pointer:coarse)').matches;
  $('tec').innerHTML = (t ? TOQUES() : TECLAS()).map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('');
  setTimeout(() => j.focus({ preventScroll: true }), 60);
}
const donde = (cur) => `Vas por el nivel ${cur.run.niv}, ${NIVELES[cur.run.niv - 1].nom}`,
  opcion = (a, n, d, e = '') => `<button class="op" data-a="${a}"><b>${n}</b><span>${d}</span>${e && `<em>${e}</em>`}</button>`;
/** Qué historia se juega. Las que no están escritas se ven, pero no se abren. `cur`: la partida a medias, si la hay. */
function eligeHistoria(cur, on) {
  const c = capa(
    hoja(
      'Modo historia',
      `<div class="his">${Object.entries(HISTORIAS)
        .map(([k, h], i) => {
          const r = RETRATOS[PERSONAJES[h.per]?.n];
          return `<button class="cub" data-a="${k}"${h.niveles ? '' : ' disabled'}><i>${i + 1}</i>${r ? `<img src="${r}" alt="">` : '<u>?</u>'}<b>${h.t || 'Sin escribir'}</b><span>${h.n}</span><em>${h.niveles ? (cur ? donde(cur) : `${h.niveles} niveles. ${h.d}`) : 'Todavía no ha empezado'}</em></button>`;
        })
        .join('')}</div>`,
      '<button class="bo s" data-esc data-a="sale">Volver</button>',
      'an',
    ),
  );
  setTimeout(() => c.querySelector('.cub')?.focus({ preventScroll: true }), 70);
  acciones(c, on);
}
/** Con una historia a medias: seguirla o empezar otra. */
function pintaHistoria(cur, on) {
  const c = capa(
    hoja(
      'La historia de Cardo',
      `<div class="ops">${opcion('sigue', 'Continuar', donde(cur))}${opcion('nueva', 'Empezar de nuevo', 'Desde el nivel 1. Lo que llevas a medias se pierde')}</div>`,
      '<button class="bo s" data-esc data-a="sale">Volver</button>',
    ),
  );
  setTimeout(() => c.querySelector('.op')?.focus({ preventScroll: true }), 70);
  acciones(c, on);
}
/** Lo que no es jugar: la despensa, el cuaderno y el laboratorio. */
function pintaBaul(on) {
  const g = despensa().g,
    f = fichas(),
    c = capa(
      hoja(
        'Baúl',
        `<div class="ops">${opcion('despensa', 'Despensa', 'Gorros y algo para empezar la historia', g === 1 ? '1 galleta' : `${g} galletas`)}${opcion('cuaderno', 'Cuaderno', 'Lo que has visto en Riesgo de Nieve', `${f.filter(vista).length} de ${f.length}`)}${opcion('lab', 'Laboratorio', 'Las habilidades sueltas, para probarlas sin prisa')}</div>`,
        '<button class="bo s" data-esc data-a="sale">Volver</button>',
      ),
    );
  setTimeout(() => c.querySelector(`[data-a=${on.ultimo || 'despensa'}]`)?.focus({ preventScroll: true }), 70);
  acciones(c, on);
}
const barra = (id, n, v, max = 1, paso = 0.05) =>
  `<label for="${id}">${n}</label><input id="${id}" type="range" min="0" max="${max}" step="${paso}" value="${v}">`;
const casilla = (id, n, v) => `<label class="c"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}>${n}</label>`;
const SONIDO = () => barra('oV', 'Volumen', OP.vol) + barra('oM', 'Música', OP.mus);
/** Qué opción guarda cada control. En cada pantalla están los que están. */
const BARRAS = { oV: 'vol', oM: 'mus', oA: 'ayuda' },
  CASILLAS = { oT: 'tiembla', oC: 'trama', oD: 'dos', oB: 'reves', oP: 'pirueta' };
function apunta() {
  for (const k in BARRAS) if ($(k)) OP[BARRAS[k]] = +$(k).value;
  for (const k in CASILLAS) if ($(k)) OP[CASILLAS[k]] = $(k).checked;
  mem.set('op2', OP);
  volumen();
}
/** `rie`: la partida de Riesgo, si es ese modo. Enseña lo que se lleva y, en vez de repetir, deja terminar. */
function pausa(on, rie) {
  const c = capa(
    hoja(
      'En pausa',
      `${rie ? `<p class="fr">Etapa ${rie.R.etapa}, ${mmss(rie.R.t)}, nivel ${rie.R.nivel}. ${rie.oro === 1 ? '1 galleta' : `${rie.oro} galletas`}.${puesto(rie.R)}</p>` : ''}<div class="aj so">${SONIDO()}</div>${MUS.suena ? `<p class="sub">Suena <b>${MUS.suena.n}</b>. ${MUS.suena.v}.</p>` : ''}${rie ? mochila(rie.R) : ''}`,
      `<button class="bo" data-esc data-a="sigue">Seguir</button>${rie ? '' : '<button class="bo s" data-a="repite">Repetir nivel</button>'}<button class="bo s" data-a="ajustes">Ajustes</button>${rie ? '<button class="bo s" data-a="acaba">Terminar partida</button>' : '<button class="bo s" data-a="sale">Salir al título</button>'}`,
      rie ? 'an' : '',
    ),
  );
  c.oninput = apunta;
  c.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    /* una partida larga no se tira por un toque suelto */
    if (b.dataset.a === 'acaba' && !b.dataset.si) {
      b.dataset.si = 1;
      b.textContent = '¿Seguro? Se acaba aquí';
      return;
    }
    c.onclick = c.oninput = null;
    on[b.dataset.a]();
  };
}
/** Ajustes. `sale` vuelve a donde se abrieron: la pausa o el título. El golpe de más no vale en Riesgo. `cal`: avisa de que cambia la calidad. */
/** Qué gráfica se pide, cuál ha tocado y, si no es la buena, cómo cambiarla. En un móvil solo hay una. */
const GRAFICA = (g, recarga) => {
  if (E.tac || !g?.n) return '';
  const b = (k, n, d) =>
      `<button class="op" data-a="gpu" data-k="${k}" aria-pressed="${OP.gpu === k}"><b>${n}</b><span>${d}</span></button>`,
    t =
      g.clase === 'ninguna'
        ? 'El navegador está dibujando sin tarjeta gráfica, y así irá a trompicones.'
        : g.clase === 'integrada' && OP.gpu === 'potente'
          ? 'Es la integrada. Si tu equipo tiene otra dedicada, con ella irá mucho más fluido.'
          : '',
    otra = OP.gpu !== (GRAFICA.ini ??= OP.gpu);
  return `<p class="sub">Tarjeta gráfica</p><div class="ops dos ma">${b('potente', 'Potente', 'La dedicada, si la hay')}${b('ahorro', 'Ahorro', 'Gasta menos batería')}</div><p class="gpu"><span>En uso: <b>${g.n}</b>${t ? `<br>${t}` : ''}${otra ? '<br>El cambio se aplica al volver a abrir el juego.' : ''}</span>${otra && recarga ? '<button class="bo s" data-a="recarga">Aplicar ahora</button>' : t ? '<button class="bo s" data-a="activa">Cómo activarla</button>' : ''}</p>`;
};
/** Una página no puede elegir la gráfica en Windows: se cuenta cómo hacerlo. */
function pintaGrafica(sale, g, ya) {
  const ua = navigator.userAgent,
    f = /Edg\//.test(ua) ? 'edge' : /Chrome\//.test(ua) ? 'chrome' : '',
    dir = `${f}://flags/#force-high-performance-gpu`,
    sin = g.clase === 'ninguna';
  acciones(
    capa(
      hoja(
        sin ? 'Activa la tarjeta gráfica' : 'Usa la gráfica dedicada',
        `<p class="de">${sin ? 'El navegador tiene apagada la aceleración por hardware.' : 'Tu sistema decide qué gráfica usa cada programa, y el navegador suele llevarse la que menos gasta. Se cambia una vez y vale para siempre.'}</p><ol class="pasos">${(sin ? ['Abre los ajustes del navegador y busca «aceleración».', 'Activa «Usar aceleración por hardware cuando esté disponible».', 'Reinicia el navegador y vuelve a abrir el juego.'] : pasosGPU(ua)).map((p) => `<li>${p}</li>`).join('')}</ol>${f && !sin ? `<p class="gpu"><span>Otra forma: pega esta dirección en el navegador, elige «Enabled» y reinícialo.<br><b>${dir}</b></span><button class="bo s" data-a="copia">${ya ? 'Copiada' : 'Copiar'}</button></p>` : ''}`,
        '<button class="bo" data-esc data-a="sale">Volver</button>',
      ),
    ),
    {
      sale,
      copia() {
        navigator.clipboard?.writeText(dir).catch(() => {});
        pintaGrafica(sale, g, true);
      },
    },
  );
}
function pintaAjustes(sale, rie, cal, g, recarga) {
  const mano1 = (z, n, d) =>
      `<button class="op" data-a="mano" data-z="${z}" aria-pressed="${!!OP.zurdo === !!z}"><b>${n}</b><span>${d}</span></button>`,
    cal1 = (k, n, d) =>
      `<button class="op" data-a="cal" data-k="${k}" aria-pressed="${OP.cal === k}"><b>${n}</b><span>${d}</span></button>`,
    c = capa(
      hoja(
        'Ajustes',
        `<div class="aj">${SONIDO()}${barra('oA', 'Ayuda al apuntar', OP.ayuda, 2, 0.1)}</div><div class="ops dos ma">${mano1('', 'Diestro', 'Ratón a la derecha, WASD')}${mano1(1, 'Zurdo', 'Ratón a la izquierda, IJKL')}</div><p class="sub">Calidad de la imagen</p><div class="ops tres ma">${cal1('auto', 'Automática', 'Se ajusta para ir fluida')}${cal1('alta', 'Máxima', 'Nítida, aunque vaya justa')}${cal1('baja', 'Ligera', 'Móviles y equipos flojos')}</div>${GRAFICA(g, recarga)}<div class="aj">${casilla('oB', 'Botones del ratón al revés: el derecho lanza y el izquierdo patea', OP.reves)}${casilla('oT', 'La cámara tiembla con los golpes', OP.tiembla)}${casilla('oC', 'Lo que ven los guardias, también con rayas', OP.trama)}${casilla('oP', 'Skup se acerca a la cámara en algún salto', OP.pirueta)}${rie ? '' : casilla('oD', 'Aguantas un golpe más, desde el próximo intento', OP.dos)}</div>`,
        '<button class="bo" data-esc data-a="sale">Volver</button><button class="bo s" data-a="teclas">Teclas</button>',
      ),
    );
  c.oninput = apunta;
  const otra = () => pintaAjustes(sale, rie, cal, g, recarga);
  acciones(c, {
    sale() {
      c.oninput = null;
      sale();
    },
    teclas() {
      c.oninput = null;
      pintaTeclas(otra);
    },
    mano(b) {
      mano(!!b.dataset.z);
      mem.set('op2', OP);
      repinta(otra, `[data-z='${b.dataset.z}']`);
    },
    gpu(b) {
      GRAFICA.ini ??= OP.gpu;
      OP.gpu = b.dataset.k;
      mem.set('op2', OP);
      repinta(otra, `[data-a=gpu][data-k='${b.dataset.k}']`);
    },
    recarga,
    activa() {
      c.oninput = null;
      pintaGrafica(otra, g);
    },
    cal(b) {
      OP.cal = b.dataset.k;
      mem.set('op2', OP);
      cal?.();
      repinta(otra, `[data-a=cal][data-k='${b.dataset.k}']`);
    },
  });
}
function final(r, on) {
  const { j } = r,
    sig = { A: 0, B: 1, C: 2 }[r.ra],
    c = capa(
      r.bien
        ? hoja(
            '',
            `<div class="res"><div class="ra">${r.ra}</div><div><h2>${r.reto ? 'Reto superado' : r.acaba ? 'Nochebuena salvada' : 'Nivel superado'}</h2><dl><dt>Tiempo</dt><dd>${reloj(r.t)}${r.nueva ? ', tu mejor marca' : ''}</dd>${r.nueva ? '' : `<dt>Tu marca</dt><dd>${reloj(r.re)}</dd>`}${sig === undefined ? '' : `<dt>Para la ${'SAB'[sig]}</dt><dd>menos de ${reloj(r.R[sig])}</dd>`}<dt>Bajas</dt><dd>${j.bajas}</dd>${j.vistos ? '' : '<dt>Sigilo</dt><dd>nadie te ha visto</dd>'}${j.conCarta && !r.reto ? '<dt>Carta</dt><dd>encontrada: eliges dos mejoras</dd>' : ''}${r.galletas ? `<dt>Galletas</dt><dd>+${r.galletas}</dd>` : ''}</dl></div></div><p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p>`,
            `${r.reto ? '' : `<button class="bo" data-esc data-a="sigue">${r.acaba ? 'Créditos' : 'Siguiente nivel'}</button>`}<button class="bo s" data-a="repite">Repetir</button><button class="bo s" data-a="sale">Salir al título</button>`,
          )
        : hoja(
            j.motivo || 'Has caído',
            `<p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p>`,
            '<button class="bo" data-a="repite">Otra vez</button><button class="bo s" data-a="sale">Salir al título</button>',
          ),
      r.bien ? '' : 'baja',
    );
  acciones(c, on);
}
const DIF = ['', 'Fácil de llevar', 'Media', 'Media-alta', 'Alta'],
  PIPS = ['Aguante', 'Alcance', 'Grupos', 'Jefes'];
/** Riesgo de Nieve: con quién. Se le ve en grande en la plaza (`escaparate.js`), y al lado, lo que sabe hacer. `on.mira` lo cambia. */
function eligePer(quien, on) {
  const P = PERSONAJES[quien],
    l = Object.keys(PERSONAJES),
    hab = Object.entries(P.hab).map(
      ([k, h]) =>
        `<li><i>${icoHab(h)}</i><p><b>${h.n}</b><small>${h.cd || ''}<kbd>${k === 'b0' ? clic(0) : k === 'pata' ? clic(2) : tecla(k)}</kbd></small>${junta(h.d)}</p></li>`,
    ),
    c = capa(
      hoja(
        nombre(quien),
        `<p class="de">${P.de}</p><p class="fr">${P.f}</p><dl class="pip">${P.pip.map((n, i) => `<dt>${PIPS[i]}</dt><dd aria-label="${n} de 5">${'<i></i>'.repeat(n)}${'<i class="no"></i>'.repeat(5 - n)}</dd>`).join('')}</dl><p class="ju"><span>Dificultad: <b>${DIF[P.dif]}</b></span>${P.juego}</p><ul class="hab">${P.pasiva ? `<li class="pas"><i>${icoHab(P.pasiva)}</i><p><b>${P.pasiva.n}</b><small>Siempre</small>${junta(P.pasiva.d)}</p></li>` : ''}${hab.join('')}</ul>`,
        `<div class="eli" role="group" aria-label="Personajes">${l
          .map(
            (k) =>
              `<button data-a="mira" data-k="${k}" aria-pressed="${k === quien}" aria-label="${PERSONAJES[k].n}" style="--c:${PERSONAJES[k].luz}"><img src="${RETRATOS[PERSONAJES[k].n]}" alt=""></button>`,
          )
          .join('')}</div><button class="bo" data-a="va">Elegir</button><button class="bo s" data-esc data-a="sale">Volver</button>`,
        'per',
      ),
      'esc',
    ),
    mira = (k) => {
      S.tic();
      on.mira(k);
      eligePer(k, on);
      setTimeout(() => $('capa').querySelector(`[data-a=mira][data-k=${k}]`)?.focus({ preventScroll: true }), 70);
    };
  c.style.setProperty('--c', P.luz);
  c.style.setProperty('--n', P.n.length);
  /* hay uno al que nadie llega a nombrar del todo */
  if (P.n.includes('*')) setTimeout(() => c.querySelector('h2 .oca') && S.grazna(1), 240);
  acciones(c, { sale: on.sale, va: () => on.va(quien), mira: (b) => (b.dataset.k === quien ? on.va(quien) : mira(b.dataset.k)) });
  c.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (!d || l.length < 2) return;
    e.preventDefault();
    mira(l[(l.indexOf(quien) + d + l.length) % l.length]);
  };
  /* arrastrando fuera de la ficha, el personaje gira */
  c.onpointerdown = (e) => {
    if (e.target.closest('.cu,button')) return;
    let x = e.clientX;
    const m = (q) => (on.gira(q.clientX - x), (x = q.clientX)),
      s = () => (removeEventListener('pointermove', m), removeEventListener('pointerup', s), removeEventListener('pointercancel', s));
    addEventListener('pointermove', m);
    addEventListener('pointerup', s);
    addEventListener('pointercancel', s);
  };
}
/** Riesgo de Nieve: qué dificultad, qué noche y qué travesuras. `q`: marcas y última elegida. */
function eligeRiesgo(q, on, e = { noche: 0, tra: [] }) {
  const dif = Object.entries(DIFICIL)
      .map(
        ([k, d]) =>
          `<button class="op" data-a="va" data-k="${k}"><b>${d.n}</b><span>${d.d}</span><em>${q.m[k] ? `Tu marca, ${llega(q.m[k])}` : 'Sin marca'}${q.v[k] ? `. En casa ${q.v[k] === 1 ? 'una vez' : `${q.v[k]} veces`}` : ''}</em></button>`,
      )
      .join(''),
    noches = !q.n
      ? '<p class="sub">Las ocho noches se abren al volver a casa en Ventisca.</p>'
      : `<div class="noc" role="group" aria-label="Las ocho noches">${NOCHES.map(
          (_, i) =>
            `<button data-a="noche" data-n="${i + 1}" aria-pressed="${e.noche === i + 1}"${i < q.n ? '' : ' disabled'} aria-label="Noche ${i + 1}">${i + 1}</button>`,
        ).join(
          '',
        )}<p>${e.noche ? `${NOCHES[e.noche - 1]}${e.noche > 1 ? ', y lo de las anteriores' : ''}.` : 'Las ocho noches: Ventisca, y algo peor en cada una.'}</p></div>`,
    c = capa(
      hoja(
        'Riesgo de Nieve',
        `<p class="fr">Junta galletas, abre cofres a patadas, busca la baliza y acaba con el jefe. Cuanto más tardas, más frío hace. Krampus llega cada cinco etapas: cuando cae, vuelves a casa y ganas, o sigues.</p><div class="ops tres"${e.noche ? ' hidden' : ''}>${dif}</div>${noches}<h3 class="tit">Travesuras</h3><div class="tra">${Object.entries(
          TRAVESURAS,
        )
          .map(
            ([k, t]) => `<button data-a="tra" data-k="${k}" aria-pressed="${e.tra.includes(k)}"><b>${t.n}</b><span>${t.d}</span></button>`,
          )
          .join(
            '',
          )}</div><p class="sub">${e.tra.length ? 'Con travesuras no cuenta la marca ni se abren noches.' : 'Cambian una regla. Puedes juntar varias.'} Si cierras a medias, la partida se pierde.</p>`,
        `${e.noche ? `<button class="bo" data-a="va" data-k="dura">Empezar la noche ${e.noche}</button>` : ''}<button class="bo s" data-esc data-a="sale">Volver</button>`,
        'an',
      ),
      'lad',
    ),
    otra = (m, sel) => {
      S.tic();
      repinta(() => eligeRiesgo(q, on, { ...e, ...m }), sel);
    };
  setTimeout(() => c.querySelector(`[data-a=va][data-k=${q.dif}]`)?.focus({ preventScroll: true }), 70);
  acciones(c, {
    sale: on.sale,
    va: (b) => on.va(b.dataset.k, e),
    noche(b) {
      const n = +b.dataset.n;
      otra({ noche: e.noche === n ? 0 : n }, `[data-n='${n}']`);
    },
    tra(b) {
      const k = b.dataset.k;
      otra({ tra: e.tra.includes(k) ? e.tra.filter((x) => x !== k) : [...e.tra, k] }, `[data-a=tra][data-k=${k}]`);
    },
  });
}
/** Lo que se ha visto en Riesgo de Nieve. Lo demás, en silueta. */
function cuaderno(sale, sec = 'personajes') {
  const l = SECCION[sec].l(),
    c = capa(
      hoja(
        'Cuaderno',
        `<div class="pes" role="group" aria-label="Secciones">${Object.entries(SECCION)
          .map(([k, s]) => {
            const t = s.l();
            return `<button data-a="ir" data-k="${k}" aria-pressed="${k === sec}">${s.n}<small>${t.filter(vista).length} de ${t.length}</small></button>`;
          })
          .join('')}</div><ul class="inv cua" aria-label="${SECCION[sec].n}">${l
          .map((f) =>
            vista(f)
              ? `<li><i style="--c:${f.c}">${f.i}</i><p><b>${f.n}</b>${junta(f.d)}<em>${junta(f.g)}</em></p></li>`
              : `<li class="no"><i>${f.i}</i><p><b>Sin ver</b></p></li>`,
          )
          .join('')}</ul>`,
        '<button class="bo" data-esc data-a="sale">Volver</button>',
        'an cuad',
      ),
    );
  setTimeout(() => c.querySelector(`[data-k=${sec}]`)?.focus({ preventScroll: true }), 70);
  acciones(c, { sale, ir: (b) => (S.tic(), cuaderno(sale, b.dataset.k)) });
}
/** La habilidad de la X y los objetos, en el orden en que salieron, con lo que hace cada uno. */
function llevas(R) {
  const it = (k, n, d) => `<li><i style="--c:${colBotin(k)}">${icoBotin(k)}</i><p><b>${n}</b>${conTeclas(d)}</p></li>`,
    l = R.orden.filter((k) => R.inv[k]).map((k) => it(k, BOTIN[k].n + (R.inv[k] > 1 ? ` ×${R.inv[k]}` : ''), delBotin(k, R.per).d));
  for (const k of R.pac) l.unshift(it(k, PACTOS[k].n, `${PACTOS[k].b}. ${PACTOS[k].m}`));
  if (R.equipo) l.unshift(it(R.equipo, TODAS[R.equipo].n, `Con la ${tecla('loco')}. ${TODAS[R.equipo].co}`));
  return l.length ? `<ul class="inv">${l.join('')}</ul>` : '<p class="sub">Aún no llevas ningún objeto.</p>';
}
/** Que el signo no se quede solo en la línea de abajo. */
const junta = (s) => conTeclas(s).replace(/(\d) (%|s|m)\b|(\d) %/g, (q) => q.replace(' ', '\u00a0'));
/** Lo mismo en la pausa: por rareza, de más copias a menos, y con lo que añade cada copia. */
function mochila(R) {
  const ico = (k) => `<i style="--c:${colBotin(k)}">${icoBotin(k)}</i>`,
    tot = R.orden.reduce((s, k) => s + (R.inv[k] || 0), 0),
    q = [2, 1, 0]
      .map((r) => {
        const l = R.orden.filter((k) => R.inv[k] && BOTIN[k].r === r).sort((a, b) => R.inv[b] - R.inv[a]);
        return !l.length
          ? ''
          : `<h3>${['Normales', 'Raros', 'Legendarios'][r]}</h3><ul class="inv">${l
              .map(
                (k) =>
                  `<li>${ico(k)}<p><b>${BOTIN[k].n}${R.inv[k] > 1 ? ` ×${R.inv[k]}` : ''}</b>${junta(delBotin(k, R.per).d)}${R.inv[k] > 1 ? `<em>Cada copia: ${junta(delBotin(k, R.per).s)}</em>` : ''}</p></li>`,
              )
              .join('')}</ul>`;
      })
      .join(''),
    x = R.equipo
      ? `<ul class="inv"><li>${ico(R.equipo)}<p><b>${TODAS[R.equipo].n}</b>Con la ${tecla('loco')}. ${TODAS[R.equipo].co}</p></li></ul>`
      : '';
  const pac = R.pac.length
    ? `<h3>Pactos</h3><ul class="inv">${R.pac.map((k) => `<li>${ico(k)}<p><b>${PACTOS[k].n}</b>${junta(PACTOS[k].b)}<em>${junta(PACTOS[k].m)}</em></p></li>`).join('')}</ul>`
    : '';
  return tot || x || pac ? `<div class="moc">${x}${pac}${q}</div>` : '<p class="sub">Aún no llevas ningún objeto.</p>';
}
/** Quién ha hecho el daño, en barras. */
function pegan(R) {
  const l = reparto(R.por);
  if (!l.length) return '';
  return `<div class="peg"><h3>Quién ha pegado más</h3><ul>${l
    .map(
      (q) =>
        `<li style="--c:${q.c};--p:${(q.p * 100).toFixed(1)}%"><i>${q.i}</i><b>${q.n}</b><span>${Math.round(q.d).toLocaleString('es-ES')}</span></li>`,
    )
    .join('')}</ul></div>`;
}
/** La noche y las travesuras con las que se juega. */
const puesto = (R) => (R.noche ? ` Noche ${R.noche}.` : '') + (R.tra.length ? ` ${R.tra.map((k) => TRAVESURAS[k].n).join(', ')}.` : '');
/** Cómo ha ido la partida de Riesgo. `m`: la marca que había, si se ha superado y qué noche se abre. */
function finRiesgo(r, m, on) {
  const R = r.R;
  acciones(
    capa(
      hoja(
        R.casa ? 'En casa para cenar' : r.vida > 0 ? 'Hasta aquí' : 'Te ha podido el frío',
        `${m.abre ? `<p class="fr"><b>Se abre la noche ${m.abre}.</b> ${NOCHES[m.abre - 1]}.</p>` : R.casa ? '<p class="fr">Has ganado. La nieve sigue ahí por si vuelves.</p>' : ''}<div class="cue"><dl><dt>Etapa</dt><dd>${R.etapa}, ${r.J.def.nom}${m.nueva ? '. Tu mejor marca' : ''}</dd><dt>Con</dt><dd>${nombre(R.per)}</dd><dt>Tiempo</dt><dd>${mmss(R.t)}</dd>${m.nueva || !m.marca ? '' : `<dt>Tu marca</dt><dd>${llega(m.marca)}</dd>`}<dt>Dificultad</dt><dd>${DIFICIL[R.dif].n}${R.noche ? `, noche ${R.noche}` : ''}</dd>${R.tra.length ? `<dt>Travesuras</dt><dd>${R.tra.map((k) => TRAVESURAS[k].n).join(', ')}</dd>` : ''}<dt>Nivel</dt><dd>${R.nivel}</dd><dt>Bajas</dt><dd>${R.bajas}</dd>${R.remates ? `<dt>Remates</dt><dd>${R.remates}</dd>` : ''}<dt>Daño</dt><dd>${Math.round(R.dano).toLocaleString('es-ES')}</dd></dl>${pegan(R)}</div>${llevas(R)}`,
        `${m.abre ? `<button class="bo" data-a="noche">Empezar la noche ${m.abre}</button>` : ''}<button class="bo${m.abre ? ' s' : ''}" data-a="repite">Otra partida</button><button class="bo s" data-a="otro">Cambiar de personaje</button><button class="bo s" data-a="sale">Salir al título</button>`,
        'an',
      ),
    ),
    on,
  );
}
/** Avisa de que esa mejora completa una pareja con otra que ya se lleva. */
const pareja = (mej, k) => {
  const q = completa(mej, k);
  return q ? `<em>${q.n}: ${q.d}</em>` : '';
};
/** Dos caminos hasta el nivel siguiente. */
function caminos(l, sig, cb) {
  const c = capa(
    hoja(
      '¿Por dónde vas?',
      `<p class="sub">Siguiente: ${sig}</p><div class="ops">${l.map((k) => `<button class="op" data-a="toma" data-k="${k}"><b>${RUTAS[k].n}</b><span>${RUTAS[k].d}</span><em>${paga(RUTAS[k])}</em></button>`).join('')}</div>`,
    ),
  );
  acciones(c, { toma: (b) => cb(b.dataset.k) });
}
function pintaDespensa(sale) {
  const q = despensa(),
    fila = (t) =>
      Object.keys(DESPENSA)
        .filter((k) => DESPENSA[k].t === t)
        .map((k) => {
          const a = DESPENSA[k],
            ya = q.tiene.includes(k);
          return `<button class="op" data-a="toca" data-k="${k}" aria-pressed="${q[t] === k}"><i>${ya ? (q[t] === k ? 'Puesto' : 'Guardado') : a.p + ' galletas'}</i><b>${a.n}</b><span>${a.d}</span></button>`;
        })
        .join('');
  const c = capa(
    hoja(
      'Despensa',
      `<p class="fr">Tienes ${q.g === 1 ? 'una galleta' : `${q.g} galletas`}. Se ganan acabando niveles, y más si es rápido o sin que te vean.</p><p class="sub">Para empezar</p><div class="ops dos">${fila('objeto')}</div><p class="sub">Gorros</p><div class="ops dos">${fila('gorro')}</div>`,
      '<button class="bo" data-esc data-a="sale">Volver</button>',
    ),
  );
  acciones(c, {
    sale,
    toca(b) {
      const k = b.dataset.k;
      toca(k) ? S.coge() : (S.tic(), aviso('Te faltan galletas'));
      repinta(() => pintaDespensa(sale), `[data-k=${k}]`);
    },
  });
}
/** Qué trae el reto de hoy, antes de empezarlo. */
function pintaReto(q, on) {
  const m = despensa(),
    R = RUTAS[q.ruta];
  acciones(
    capa(
      hoja(
        'Reto de hoy',
        `<p class="fr">Nivel ${q.niv}, ${NIVELES[q.niv - 1].nom}. El mismo pueblo para todos, solo hoy.</p><dl class="cred"><dt>${R.n}</dt><dd>${R.d}</dd><dt>Llevas</dt><dd>${listaMej(q.mej).join(', ')}</dd>${m.dia === q.reto && m.mejor ? `<dt>Tu marca</dt><dd>${reloj(m.mejor)}</dd>` : '<dt>Premio</dt><dd>3 galletas la primera vez</dd>'}</dl>`,
        '<button class="bo" data-a="va">Empezar</button><button class="bo s" data-esc data-a="sale">Volver</button>',
      ),
    ),
    on,
  );
}
/** Lista de mecánicas del laboratorio. `ahora`: la que se está probando, si hay alguna. */
function laboratorio(ahora, on) {
  const c = capa(
    hoja(
      'Laboratorio',
      `<p class="sub">Habilidades sueltas, para probarlas sin prisa. Aquí no caes y los guardias vuelven. Todas van con la ${tecla('loco')}.</p><div class="ops lis">${Object.entries(
        LAB,
      )
        .map(
          ([k, l]) =>
            `<button class="op" data-a="prueba" data-k="${k}" aria-pressed="${k === ahora}"><b>${l.n}</b><span>${l.d}</span></button>`,
        )
        .join('')}</div>`,
      `<button class="bo" data-esc data-a="sigue">${ahora ? 'Seguir' : 'Volver'}</button>${ahora ? '<button class="bo s" data-a="sale">Salir al título</button>' : ''}`,
      'lab',
    ),
  );
  acciones(c, { ...on, prueba: (b) => on.prueba(b.dataset.k) });
}
const ACCIONES = {
  ad: 'Arriba',
  at: 'Abajo',
  iz: 'Izquierda',
  de: 'Derecha',
  pata: 'Patada',
  gancho: 'Gancho',
  objeto: 'Objeto',
  loco: 'Habilidad loca',
  finta: 'Finta',
  lento: 'Tiempo lento',
  agacha: 'Agacharse',
  otra: 'Repetir',
};
/** Cambiar teclas: se elige una acción y se pulsa la tecla nueva. */
function pintaTeclas(sale) {
  const c = capa(
    hoja(
      `Teclas${OP.zurdo ? ' de zurdo' : ''}`,
      `<p class="fr">Elige una acción y pulsa su tecla nueva. Si ya la usaba otra, se cambian.</p><div class="ops dos te">${Object.keys(
        ACCIONES,
      )
        .map((k) => `<button class="op" data-a="pon" data-k="${k}"><i>${tecla(k)}</i><span>${ACCIONES[k]}</span></button>`)
        .join('')}</div>`,
      '<button class="bo" data-esc data-a="sale">Volver</button><button class="bo s" data-a="serie">Como venían</button>',
    ),
  );
  const otra = (k) => {
    mem.set('op2', OP);
    repinta(() => pintaTeclas(sale), k && `[data-k=${k}]`);
  };
  acciones(c, {
    sale,
    serie() {
      guardaTeclas();
      otra();
    },
    pon(b) {
      const k = b.dataset.k,
        oye = (e) => {
          /* antes que nadie: la tecla que se elige no debe hacer nada más */
          e.preventDefault();
          e.stopImmediatePropagation();
          fuera();
          if (e.code !== 'Escape') {
            const q = asigna(k, e.code);
            q ? guardaTeclas(q) : aviso('Esa tecla no se puede usar');
          }
          otra(k);
        },
        raton = () => {
          fuera();
          otra(k);
        },
        fuera = () => {
          removeEventListener('keydown', oye, true);
          removeEventListener('mousedown', raton, true);
        };
      b.firstElementChild.textContent = 'Pulsa una tecla';
      b.setAttribute('aria-pressed', true);
      addEventListener('keydown', oye, true);
      addEventListener('mousedown', raton, true);
    },
  });
}
function creditos(on) {
  const c = capa(
    hoja(
      'Feliz Navidad',
      `<dl class="cred">${CREDITOS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`,
      '<button class="bo" data-esc data-a="sale">Volver al título</button>',
    ),
  );
  acciones(c, on);
}
function mejora(l, n, mej, cb) {
  S.meta();
  const c = capa(
    hoja(
      n > 1 ? 'Elige dos mejoras' : 'Elige una mejora',
      `<div class="ops">${l.map((k) => `<button class="op" data-a="toma" data-k="${k}"><b>${MEJORAS[k].n}</b><span>${MEJORAS[k].d}</span>${pareja(mej, k)}</button>`).join('')}</div>`,
    ),
  );
  acciones(c, { toma: (b) => cb(b.dataset.k) });
}

export {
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
  pintaAjustes,
  pintaBaul,
  pintaDespensa,
  pintaHistoria,
  pintaMenu,
  pintaReto,
  pintaTeclas,
  quita,
};
