/** Marcador de Riesgo de Nieve. Lee el estado de `Riesgo` y lo pinta; no decide nada. Solo toca la página cuando algo cambia. */
import { FRIO, pideXp } from '../juego/riesgo.js';
import { $, clamp, v3 } from '../nucleo/util.js';
import { S } from '../nucleo/audio.js';
import { colBotin, delBotin, icoBotin } from '../juego/botin.js';
import { JEFES } from '../actores/jefes.js';
import { TODAS } from '../juego/locuras.js';
import { PACTOS } from '../juego/pactos.js';
import { conTeclas, tecla } from '../nucleo/entrada.js';
import { cam } from '../nucleo/render.js';

/** Segundos que se queda la ficha de lo que se acaba de coger. */
const FICHA = 3.6;
/** Iconos de lo que se lleva: hasta cuántos distintos, tamaño y cuántos por fila. */
const TALLA = [
  [10, 40, 5],
  [21, 32, 7],
  [30, 26, 10],
  [Infinity, 22, 14],
];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
class Marcador {
  constructor(rie) {
    this.rie = rie;
    this.ya = {};
    this.tramo = -1;
    this.tF = 0;
    this.ico = new Map(); // iconos de lo que lleva: su elemento y cuántos dice
    $('rI').textContent = '';
    $('rF').classList.remove('v');
  }
  /** ¿Ha cambiado `v` desde la última vez? */
  cambia(k, v) {
    if (this.ya[k] === v) return false;
    this.ya[k] = v;
    return true;
  }
  texto(id, v) {
    if (this.cambia(id, v)) $(id).textContent = v;
  }
  /** Porcentaje en una variable de CSS. */
  barra(id, prop, v) {
    const s = (clamp(v, 0, 1) * 100).toFixed(1) + '%';
    if (this.cambia(id + prop, s)) $(id).style.setProperty(prop, s);
  }
  pinta(dt) {
    const r = this.rie,
      R = r.R,
      k = r.coef;
    let i = 0;
    while (i < FRIO.length - 1 && k >= FRIO[i + 1][0]) i++;
    if (i !== this.tramo) {
      if (this.tramo >= 0) {
        r.J.grande(FRIO[i][1], 1.4);
        S.alerta();
      }
      this.tramo = i;
      $('rDn').textContent = FRIO[i][1];
    }
    const a = FRIO[i][0],
      b = FRIO[i + 1]?.[0] ?? a * 1.5;
    this.barra('rD', '--p', (i + clamp((k - a) / (b - a), 0, 1)) / FRIO.length);
    this.texto('rDe', r.fase === 'tienda' ? 'Reloj parado' : `Etapa ${R.etapa}${R.noche ? `, noche ${R.noche}` : ''}`);
    this.texto('rDt', mmss(R.t));
    this.barra('rV', '--v', r.vida / r.vidaM);
    this.barra('rV', '--x', R.xp / pideXp(R.nivel));
    $('rV').classList.toggle('mal', r.vida < r.vidaM * 0.3);
    if (this.cambia('tur', r.tur > 0)) $('rV').classList.toggle('tur', r.tur > 0);
    this.texto('rVn', `${Math.ceil(r.vida)} / ${Math.round(r.vidaM)}`);
    this.texto('rN', 'Nivel ' + R.nivel);
    this.texto('rO', r.oro);
    this.jefe();
    this.carga();
    this.letrero();
    this.loca();
    this.objetos();
    this.ficha(dt);
  }
  jefe() {
    const r = this.rie,
      l = r.jefes,
      t = r.turno.map((k) => JEFES[k]);
    if (this.cambia('hayJ', !!l.length)) $('rJ').hidden = !l.length;
    if (!l.length) return;
    this.texto('rJn', t.map((d) => d.n).join(' y '));
    const ro = l.find((m) => m.saco?.length)?.saco.length;
    this.texto(
      'rJs',
      ro
        ? `Se ha quedado con ${ro} ${ro > 1 ? 'objetos tuyos' : 'objeto tuyo'}. Pégale`
        : t.length > 1
          ? 'Van juntos y sueltan el doble'
          : l[0].estado?.() || t[0].s,
    );
    this.barra('rJ', '--v', l.reduce((s, m) => s + Math.max(0, m.vida), 0) / r.jefeV);
  }
  carga() {
    const r = this.rie,
      c = r.cen;
    if (this.cambia('hayC', !!c)) $('rC').hidden = !c;
    if (!c) return;
    this.barra('rC', '--v', c.car);
    this.texto('rCn', r.den ? `Cargando, ${Math.floor(c.car * 100)} %` : 'Vuelve a la cúpula');
    if (this.cambia('fuera', !r.den)) $('rC').classList.toggle('mal', !r.den);
  }
  /** Qué hay delante y qué cuesta. */
  letrero() {
    const r = this.rie,
      J = r.J,
      c = J.vivo && !J.fin ? r.cosas.cerca() : null,
      e = $('rP');
    if (this.cambia('hayP', !!c)) e.classList.toggle('v', !!c);
    if (!c) return;
    const l = r.cosas.letrero(c);
    this.texto('rPn', l.n);
    this.texto('rPs', l.s);
    if (this.cambia('caro', l.no)) $('rPs').classList.toggle('no', l.no);
    _p.set(c.p.x, c.p.y + c.D.alto, c.p.z).project(cam);
    /* que no se salga por los lados ni por arriba. El -100 % es su alto: así no hay que medirlo */
    const x = clamp(((_p.x + 1) / 2) * innerWidth, 150, innerWidth - 150),
      y = ((1 - _p.y) / 2) * innerHeight;
    e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,max(-100%,${(8 - y).toFixed(1)}px))`;
  }
  /** La habilidad de la X y cuánto le falta. */
  loca() {
    const r = this.rie,
      J = r.J,
      id = J.loc ? r.R.equipo : null,
      on = !!id && !!J.loc.activa?.(),
      k = id ? clamp(1 - J.locCd / r.recarga, 0, 1) : 0,
      e = $('hX');
    if (this.cambia('loca', id + tecla('loco'))) {
      const i = id ? icoBotin(id) : '';
      e.innerHTML = `${i}<kbd>${tecla('loco')}</kbd>`;
      $('bX').innerHTML = i;
    }
    this.barra('hX', '--k', k);
    this.barra('bts', '--k', k);
    if (this.cambia('locaE', `${id}${on}${k >= 1}`)) {
      e.className = !id ? 'no' : on ? 'si act' : k >= 1 ? 'si' : '';
      $('bts').classList.toggle('loca', !!id && k >= 1);
    }
  }
  /** Lo que lleva encima: los pactos y los objetos, en el orden en que salieron. */
  objetos() {
    const r = this.rie,
      l = [...r.R.pac, ...r.R.orden.filter((k) => r.n(k))];
    this.prestados();
    if (!this.cambia('inv', l.map((k) => k + r.n(k)).join())) return;
    /* cuantos más lleva, más pequeños: nunca pasan de tres filas */
    const e = $('rI'),
      [, t, c] = TALLA.find(([n]) => l.length <= n);
    if (this.cambia('talla', t)) {
      e.style.setProperty('--l', t + 'px');
      e.style.setProperty('--n', c);
      e.classList.toggle('mini', t < 30);
    }
    /* solo se toca lo que cambia: rehacer cuarenta dibujos por cada objeto que se coge se nota */
    for (const [k, q] of this.ico)
      if (!l.includes(k)) {
        q.e.remove();
        this.ico.delete(k);
      }
    l.forEach((k, i) => {
      const n = r.n(k);
      let q = this.ico.get(k);
      if (!q) {
        const d = document.createElement('div'),
          p = PACTOS[k],
          b = delBotin(k, r.J.quien);
        d.style.setProperty('--c', colBotin(k));
        d.title = p ? `${p.n}: ${p.b}. ${conTeclas(p.m)}` : `${b.n}: ${conTeclas(b.d)}`;
        d.innerHTML = icoBotin(k);
        this.ico.set(k, (q = { e: d, n: 1 }));
      }
      if (q.n !== n && (q.n > 1 || n > 1)) {
        q.e.querySelector('b')?.remove();
        if (n > 1) q.e.append(Object.assign(document.createElement('b'), { textContent: n }));
      }
      q.n = n;
      if (e.children[i] !== q.e) e.insertBefore(q.e, e.children[i] || null);
    });
  }
  /** Lo que se va a romper lleva el borde a rayas, y parpadea al final. */
  prestados() {
    const p = this.rie.R.prest;
    if (!this.cambia('prest', p.map((q) => q.id + (q.t < 6)).join() + this.ico.size)) return;
    for (const [k, q] of this.ico) {
      const l = p.filter((a) => a.id === k);
      q.e.classList.toggle('pre', !!l.length);
      q.e.classList.toggle(
        'fin',
        l.some((a) => a.t < 6),
      );
    }
  }
  /** Qué es lo que acaba de coger. */
  ficha(dt) {
    const v = this.rie.visto,
      e = $('rF');
    if (this.cambia('visto', v) && v) {
      const b = delBotin(v.id, this.rie.J.quien),
        d = TODAS[v.id],
        q = PACTOS[v.id];
      e.innerHTML =
        `<div class="ico" style="--c:${colBotin(v.id)}">${icoBotin(v.id)}</div><div>` +
        (q
          ? `<b>${q.n}</b><span>${q.b}. A cambio: ${conTeclas(q.m[0].toLowerCase() + q.m.slice(1))}</span>`
          : b
            ? `<b>${b.n}${v.n > 1 ? ` ×${v.n}` : ''}</b><span>${conTeclas(b.d)}${v.n > 1 ? `. Cada copia: ${b.s}` : ''}${v.t ? `. Dura ${v.t} s` : ''}</span>`
            : `<b>${d.n}</b><span>${tecla('loco')}: ${d.co}. Recarga: ${d.cdR} s</span>`) +
        '</div>';
      this.tF = FICHA;
      e.classList.add('v');
    } else if (this.tF > 0 && (this.tF -= dt) <= 0) e.classList.remove('v');
  }
}

const _p = v3();

export { Marcador, mmss };
