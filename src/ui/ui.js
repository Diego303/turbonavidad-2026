/** Menú, pausa, resultados y mejoras. Solo pinta HTML; las decisiones las toma main.js. */
import { CREDITOS } from '../juego/guion.js';
import { $, G, OP, mem, reloj } from '../nucleo/util.js';
import { ESTILOS, ponEstilo } from '../estilos/lista.js';
import { A, S } from '../nucleo/audio.js';
import { render } from '../nucleo/render.js';
import { MEJORAS } from '../juego/mejoras.js';
import { NIVELES } from '../juego/niveles.js';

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
const TECLAS = [
  ['WASD', 'moverte'],
  ['Ratón', 'apuntar'],
  ['Clic', 'lanzar bastón o disparar'],
  ['Clic derecho o F', 'patada; devuelve las brasas'],
  ['E', 'gancho: lo ligero viene, a lo pesado vas'],
  ['C', 'usar el objeto que lleves'],
  ['Espacio', 'finta; atraviesas los disparos'],
  ['Q', 'tiempo lento, 3 segundos'],
  ['Mayús', 'agacharte y pasar inadvertido'],
  ['R', 'repetir al momento'],
];
const TOQUES = [
  ['Dedo izquierdo', 'moverte; apuntas solo'],
  ['Botones', 'lanzar, patada, gancho, finta, objeto y tiempo lento'],
  ['Agachar', 'se queda puesto hasta que lo vuelves a tocar'],
];
const acciones = (c, on) => {
  c.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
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
}
/** `cur`: partida guardada, si la hay. */
function pintaMenu(cur) {
  const s = $('seguir'),
    j = $('jugar');
  s.hidden = !cur;
  if (cur) s.lastElementChild.textContent = `Nivel ${cur.run.niv}, ${NIVELES[cur.run.niv - 1].nom}`;
  j.textContent = cur ? 'Empezar de nuevo' : 'Jugar';
  j.classList.toggle('s', !!cur);
  const t = matchMedia('(pointer:coarse)').matches;
  $('tec').innerHTML = (t ? TOQUES : TECLAS).map(([a, b]) => `<li><b>${a}</b> ${b}</li>`).join('');
  marcaEstilo();
  setTimeout(() => (cur ? s : j).focus({ preventScroll: true }), 60);
}
function marcaEstilo() {
  document.querySelectorAll('[data-id]').forEach((b) => {
    const s = b.dataset.id === OP.estilo;
    b.setAttribute('aria-pressed', s);
    if (s && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
}

function pausa(on) {
  const c = capa(
    `<div class="pa"><h2>En pausa</h2><div class="aj"><label for="oV">Volumen</label><input id="oV" type="range" min="0" max="1" step=".05" value="${OP.vol}"><label for="oA">Ayuda al apuntar</label><input id="oA" type="range" min="0" max="2" step=".1" value="${OP.ayuda}"><label class="c"><input type="checkbox" id="oT" ${OP.tiembla ? 'checked' : ''}>La cámara tiembla con los golpes</label></div><p class="sub">Aspecto</p><div class="ees">${ESTILOS.map((e) => `<button data-a="est" data-id="${e.id}">${e.nom}</button>`).join('')}</div><div class="fi"><button class="bo" data-esc data-a="sigue">Seguir</button><button class="bo s" data-a="repite">Repetir nivel</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`,
  );
  marcaEstilo();
  c.oninput = () => {
    OP.vol = +$('oV').value;
    OP.ayuda = +$('oA').value;
    OP.tiembla = $('oT').checked;
    mem.set('op2', OP);
    if (A.sal) A.sal.gain.value = A.mudo ? 0 : OP.vol;
  };
  c.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'est') {
      ponEstilo(b.dataset.id, G.J.w);
      marcaEstilo();
      render.pinta(G.J.w.esc);
      return;
    }
    c.onclick = c.oninput = null;
    on[b.dataset.a]();
  };
}
function final(r, on) {
  const { j } = r,
    sig = { A: 0, B: 1, C: 2 }[r.ra],
    c = capa(
      r.bien
        ? `<div class="pa"><div class="res"><div class="ra">${r.ra}</div><div><h2>${r.acaba ? 'Nochebuena salvada' : 'Nivel superado'}</h2><dl><dt>Tiempo</dt><dd>${reloj(r.t)}${r.nueva ? ', tu mejor marca' : ''}</dd>${r.nueva ? '' : `<dt>Tu marca</dt><dd>${reloj(r.re)}</dd>`}${sig === undefined ? '' : `<dt>Para la ${'SAB'[sig]}</dt><dd>menos de ${reloj(r.R[sig])}</dd>`}<dt>Bajas</dt><dd>${j.bajas}</dd>${j.vistos ? '' : '<dt>Sigilo</dt><dd>nadie te ha visto</dd>'}${j.conCarta ? '<dt>Carta</dt><dd>encontrada: eliges dos mejoras</dd>' : ''}</dl></div></div><p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p><div class="fi"><button class="bo" data-esc data-a="sigue">${r.acaba ? 'Créditos' : 'Siguiente nivel'}</button><button class="bo s" data-a="repite">Repetir</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`
        : `<div class="pa"><h2>${j.motivo || 'Has caído'}</h2><p class="fr"><b>${r.fr[0]}</b> ${r.fr[1]}</p><div class="fi"><button class="bo" data-a="repite">Otra vez</button><button class="bo s" data-a="sale">Salir al título</button></div></div>`,
      r.bien ? '' : 'baja',
    );
  acciones(c, on);
}
function creditos(on) {
  const c = capa(
    `<div class="pa"><h2>Feliz Navidad</h2><dl class="cred">${CREDITOS.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="fi"><button class="bo" data-esc data-a="sale">Volver al título</button></div></div>`,
  );
  acciones(c, on);
}
function mejora(l, n, cb) {
  S.meta();
  const c = capa(
    `<div class="pa"><h2>${n > 1 ? 'Elige dos mejoras' : 'Elige una mejora'}</h2><div class="ops">${l.map((k) => `<button class="op" data-a="toma" data-k="${k}"><b>${MEJORAS[k].n}</b><span>${MEJORAS[k].d}</span></button>`).join('')}</div></div>`,
  );
  acciones(c, { toma: (b) => cb(b.dataset.k) });
}

export { aviso, capa, creditos, final, marcaEstilo, mejora, montaMenu, pausa, pintaMenu, quita };
