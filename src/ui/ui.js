/** Menú, pausa, resultados y mejoras. Solo pinta HTML; las decisiones las toma main.js. */
import { CREDITOS } from '../juego/guion.js';
import { $, G, OP, mem, reloj } from '../nucleo/util.js';
import { asigna, ponTeclas, tecla } from '../nucleo/entrada.js';
import { A, S } from '../nucleo/audio.js';
import { MEJORAS, completa } from '../juego/mejoras.js';
import { DESPENSA, despensa, toca } from '../juego/despensa.js';
import { RUTAS, listaMej, paga, retoDe } from '../juego/rutas.js';
import { NIVELES } from '../juego/niveles.js';
import { LAB } from '../juego/laboratorio.js';
import { mmss } from './marcador.js';

const capa = (h, cl = '') => {
  const c = $('capa');
  c.innerHTML = h;
  c.className = cl;
  c.hidden = false;
  c.scrollTop = 0;
  setTimeout(() => (c.querySelector('.bo') || c.querySelector('button'))?.focus({ preventScroll: true }), 60);
  return c;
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
  ['Clic', 'lanzar bastón o disparar'],
  [`Clic derecho o ${tecla('pata')}`, 'patada; devuelve las brasas'],
  [tecla('gancho'), 'gancho: lo ligero viene, a lo pesado vas'],
  [tecla('objeto'), 'usar el objeto que lleves'],
  [tecla('loco'), 'la habilidad loca que toque'],
  [tecla('finta'), 'finta; atraviesas los disparos'],
  [tecla('lento'), 'tiempo lento, 3 segundos'],
  [tecla('agacha'), 'agacharte y pasar inadvertido'],
  [tecla('otra'), 'repetir al momento'],
];
const TOQUES = [
  ['Dedo izquierdo', 'moverte; apuntas solo'],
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
  $('jugar').onclick = () => on.juega(1);
  $('seguir').onclick = () => on.continua();
  $('reto').onclick = () => on.reto();
  $('desp').onclick = () => on.despensa();
  $('aLab').onclick = () => on.lab();
  $('labS').onclick = () => on.otraLab();
}
/** `cur`: partida guardada, si la hay. */
function pintaMenu(cur) {
  const s = $('seguir'),
    j = $('jugar');
  s.hidden = !cur;
  if (cur) s.lastElementChild.textContent = `Nivel ${cur.run.niv}, ${NIVELES[cur.run.niv - 1].nom}`;
  j.textContent = cur ? 'Empezar de nuevo' : 'Jugar';
  j.classList.toggle('s', !!cur);
  const q = despensa(),
    r = retoDe();
  $('reto').lastElementChild.textContent =
    q.dia === r.reto && q.mejor ? `Tu marca, ${reloj(q.mejor)}` : `${NIVELES[r.niv - 1].nom}, nivel ${r.niv}`;
  $('desp').lastElementChild.textContent = q.g === 1 ? '1 galleta' : `${q.g} galletas`;
  const t = matchMedia('(pointer:coarse)').matches;
  $('tec').innerHTML = (t ? TOQUES : TECLAS()).map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('');
  setTimeout(() => (cur ? s : j).focus({ preventScroll: true }), 60);
}
function pausa(on) {
  const c = capa(
    `<div class="pa"><h2>En pausa</h2><div class="aj"><label for="oV">Volumen</label><input id="oV" type="range" min="0" max="1" step=".05" value="${OP.vol}"><label for="oA">Ayuda al apuntar</label><input id="oA" type="range" min="0" max="2" step=".1" value="${OP.ayuda}"><label class="c"><input type="checkbox" id="oT" ${OP.tiembla ? 'checked' : ''}>La cámara tiembla con los golpes</label><label class="c"><input type="checkbox" id="oC" ${OP.trama ? 'checked' : ''}>Lo que ven los guardias, también con rayas</label><label class="c"><input type="checkbox" id="oD" ${OP.dos ? 'checked' : ''}>Aguantas un golpe más, desde el próximo intento</label></div><div class="fi"><button class="bo" data-esc data-a="sigue">Seguir</button><button class="bo s" data-a="repite">Repetir nivel</button><button class="bo s" data-a="teclas">Teclas</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`,
  );
  c.oninput = () => {
    OP.vol = +$('oV').value;
    OP.ayuda = +$('oA').value;
    OP.tiembla = $('oT').checked;
    OP.trama = $('oC').checked;
    OP.dos = $('oD').checked;
    mem.set('op2', OP);
    if (A.sal) A.sal.gain.value = A.mudo ? 0 : OP.vol;
  };
  c.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    c.onclick = c.oninput = null;
    on[b.dataset.a]();
  };
}
function final(r, on) {
  const { j } = r,
    sig = { A: 0, B: 1, C: 2 }[r.ra],
    c = capa(
      r.bien
        ? `<div class="pa"><div class="res"><div class="ra">${r.ra}</div><div><h2>${r.reto ? 'Reto superado' : r.acaba ? 'Nochebuena salvada' : 'Nivel superado'}</h2><dl><dt>Tiempo</dt><dd>${reloj(r.t)}${r.nueva ? ', tu mejor marca' : ''}</dd>${r.nueva ? '' : `<dt>Tu marca</dt><dd>${reloj(r.re)}</dd>`}${sig === undefined ? '' : `<dt>Para la ${'SAB'[sig]}</dt><dd>menos de ${reloj(r.R[sig])}</dd>`}<dt>Bajas</dt><dd>${j.bajas}</dd>${j.vistos ? '' : '<dt>Sigilo</dt><dd>nadie te ha visto</dd>'}${j.conCarta && !r.reto ? '<dt>Carta</dt><dd>encontrada: eliges dos mejoras</dd>' : ''}${r.galletas ? `<dt>Galletas</dt><dd>+${r.galletas}</dd>` : ''}</dl></div></div><p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p><div class="fi">${r.reto ? '' : `<button class="bo" data-esc data-a="sigue">${r.acaba ? 'Créditos' : 'Siguiente nivel'}</button>`}<button class="bo s" data-a="repite">Repetir</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`
        : `<div class="pa"><h2>${j.motivo || 'Has caído'}</h2><p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p><div class="fi"><button class="bo" data-a="repite">Otra vez</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`,
      r.bien ? '' : 'baja',
    );
  acciones(c, on);
}
/** Cómo ha ido la partida de Riesgo. */
function finRiesgo(r, on) {
  const R = r.R;
  acciones(
    capa(
      `<div class="pa"><h2>Te ha podido el frío</h2><dl><dt>Etapa</dt><dd>${R.etapa}, ${r.J.def.nom}</dd><dt>Tiempo</dt><dd>${mmss(R.t)}</dd><dt>Nivel</dt><dd>${R.nivel}</dd><dt>Bajas</dt><dd>${R.bajas}</dd></dl><div class="fi"><button class="bo" data-a="repite">Otra partida</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`,
      'baja',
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
    `<div class="pa"><h2>¿Por dónde vas?</h2><p class="sub">Siguiente: ${sig}</p><div class="ops">${l.map((k) => `<button class="op" data-a="toma" data-k="${k}"><b>${RUTAS[k].n}</b><span>${RUTAS[k].d}</span><em>${paga(RUTAS[k])}</em></button>`).join('')}</div></div>`,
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
    `<div class="pa"><h2>Despensa</h2><p class="fr">Tienes ${q.g === 1 ? 'una galleta' : `${q.g} galletas`}. Se ganan acabando niveles, y más si es rápido o sin que te vean.</p><p class="sub">Para empezar</p><div class="ops dos">${fila('objeto')}</div><p class="sub">Gorros</p><div class="ops dos">${fila('gorro')}</div><div class="fi"><button class="bo" data-esc data-a="sale">Volver</button></div></div>`,
  );
  acciones(c, {
    sale,
    toca(b) {
      const y = c.scrollTop,
        k = b.dataset.k;
      toca(k) ? S.coge() : (S.tic(), aviso('Te faltan galletas'));
      pintaDespensa(sale);
      c.scrollTop = y;
      setTimeout(() => c.querySelector(`[data-k=${k}]`)?.focus({ preventScroll: true }), 70);
    },
  });
}
/** Qué trae el reto de hoy, antes de empezarlo. */
function pintaReto(q, on) {
  const m = despensa(),
    R = RUTAS[q.ruta];
  acciones(
    capa(
      `<div class="pa"><h2>Reto de hoy</h2><p class="fr">Nivel ${q.niv}, ${NIVELES[q.niv - 1].nom}. El mismo pueblo para todos, solo hoy.</p><dl class="cred"><dt>${R.n}</dt><dd>${R.d}</dd><dt>Llevas</dt><dd>${listaMej(q.mej).join(', ')}</dd>${m.dia === q.reto && m.mejor ? `<dt>Tu marca</dt><dd>${reloj(m.mejor)}</dd>` : '<dt>Premio</dt><dd>3 galletas la primera vez</dd>'}</dl><div class="fi"><button class="bo" data-a="va">Empezar</button><button class="bo s" data-esc data-a="sale">Volver</button></div></div>`,
    ),
    on,
  );
}
/** Lista de mecánicas del laboratorio. `ahora`: la que se está probando, si hay alguna. */
function laboratorio(ahora, on) {
  const c = capa(
    `<div class="pa lab"><h2>Laboratorio</h2><p class="sub">Habilidades sueltas, para probarlas sin prisa. Aquí no caes y los guardias vuelven. Todas van con la ${tecla('loco')}.</p><div class="ops lis">${Object.entries(
      LAB,
    )
      .map(
        ([k, l]) =>
          `<button class="op" data-a="prueba" data-k="${k}" aria-pressed="${k === ahora}"><b>${l.n}</b><span>${l.d}</span></button>`,
      )
      .join(
        '',
      )}</div><div class="fi"><button class="bo" data-esc data-a="sigue">${ahora ? 'Seguir' : 'Volver'}</button>${ahora ? '<button class="bo s" data-a="sale">Salir al título</button>' : ''}</div></div>`,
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
    `<div class="pa"><h2>Teclas</h2><p class="fr">Elige una acción y pulsa su tecla nueva. Si ya la usaba otra, se cambian.</p><div class="ops dos te">${Object.keys(
      ACCIONES,
    )
      .map((k) => `<button class="op" data-a="pon" data-k="${k}"><i>${tecla(k)}</i><span>${ACCIONES[k]}</span></button>`)
      .join(
        '',
      )}</div><div class="fi"><button class="bo" data-esc data-a="sale">Volver</button><button class="bo s" data-a="serie">Como venían</button></div></div>`,
  );
  const otra = (k) => {
    mem.set('op2', OP);
    pintaTeclas(sale);
    if (k) setTimeout(() => $('capa').querySelector(`[data-k=${k}]`)?.focus(), 70);
  };
  acciones(c, {
    sale,
    serie() {
      OP.teclas = null;
      ponTeclas();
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
            q ? (OP.teclas = q) : aviso('Esa tecla no se puede usar');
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
    `<div class="pa"><h2>Feliz Navidad</h2><dl class="cred">${CREDITOS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="fi"><button class="bo" data-esc data-a="sale">Volver al título</button></div></div>`,
  );
  acciones(c, on);
}
function mejora(l, n, mej, cb) {
  S.meta();
  const c = capa(
    `<div class="pa"><h2>${n > 1 ? 'Elige dos mejoras' : 'Elige una mejora'}</h2><div class="ops">${l.map((k) => `<button class="op" data-a="toma" data-k="${k}"><b>${MEJORAS[k].n}</b><span>${MEJORAS[k].d}</span>${pareja(mej, k)}</button>`).join('')}</div></div>`,
  );
  acciones(c, { toma: (b) => cb(b.dataset.k) });
}

export {
  aviso,
  caminos,
  capa,
  creditos,
  final,
  finRiesgo,
  laboratorio,
  mejora,
  montaMenu,
  pausa,
  pintaDespensa,
  pintaMenu,
  pintaReto,
  pintaTeclas,
  quita,
};
