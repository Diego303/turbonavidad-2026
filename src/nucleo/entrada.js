/** Teclado, ratón, mando y táctil. Las pulsaciones se guardan unos ms para que ninguna se pierda. */
import { $, OP, hayDOM, hyp } from './util.js';

const E = { k: {}, b: {}, rx: 0, ry: 0, bot: [0, 0, 0], tac: false, jx: 0, jy: 0, pad: null, ax: 0, ay: 0 };
/** Tecla de serie de cada acción: el ratón en la derecha. Las flechas y los dos Mayús valen siempre, salvo que se les dé otro uso. */
const SERIE = {
  ad: 'KeyW',
  at: 'KeyS',
  iz: 'KeyA',
  de: 'KeyD',
  pata: 'KeyF',
  gancho: 'KeyE',
  objeto: 'KeyC',
  loco: 'KeyX',
  finta: 'Space',
  lento: 'KeyQ',
  agacha: 'ShiftLeft',
  otra: 'KeyR',
};
/** Para zurdos: el ratón en la izquierda y las mismas teclas, en espejo, bajo la derecha. */
const ZURDA = {
  ad: 'KeyI',
  at: 'KeyK',
  iz: 'KeyJ',
  de: 'KeyL',
  pata: 'KeyH',
  gancho: 'KeyU',
  objeto: 'KeyB',
  loco: 'KeyN',
  finta: 'Space',
  lento: 'KeyO',
  agacha: 'ShiftRight',
  otra: 'KeyY',
};
const EXTRA = { ArrowUp: 'ad', ArrowDown: 'at', ArrowLeft: 'iz', ArrowRight: 'de', ShiftLeft: 'agacha', ShiftRight: 'agacha' };
/** Teclas que ya son de la interfaz. */
const FIJAS = new Set(['Escape', 'KeyM', 'KeyP', 'Enter', 'Tab']);
const LIBRES = ['KeyX', 'KeyZ', 'KeyV', 'KeyG', 'KeyT', 'KeyB'];
let TEC = {},
  SUYA = {};
/** Pone las teclas del jugador; lo que falte o no valga, de serie para su mano. */
function ponTeclas(q = {}) {
  const de = OP.zurdo ? ZURDA : SERIE;
  SUYA = {};
  for (const k in SERIE) SUYA[k] = typeof q?.[k] === 'string' && !FIJAS.has(q[k]) ? q[k] : de[k];
  /* las teclas guardadas antes de que existiera una acción no la traen: si la suya ya está ocupada, se le busca otra */
  if (q)
    for (const k in SERIE)
      if (!q[k] && Object.keys(SERIE).some((o) => o !== k && SUYA[o] === SUYA[k]))
        SUYA[k] = LIBRES.find((c) => !Object.values(SUYA).includes(c)) || SUYA[k];
  /* dos acciones en la misma tecla dejarían una sin usar */
  if (new Set(Object.values(SUYA)).size < Object.keys(SERIE).length) SUYA = { ...de };
  TEC = { ...EXTRA };
  for (const k in SUYA) TEC[SUYA[k]] = k;
}
/** Guarda las que ha elegido el jugador, aparte para cada mano. Sin nada, vuelven las de serie. */
function guardaTeclas(q = null) {
  OP[OP.zurdo ? 'teclasZ' : 'teclas'] = q;
  ponTeclas(q || {});
}
/** Zurdo o diestro. En pantalla táctil, los botones se cambian de lado. */
function mano(zurdo) {
  OP.zurdo = zurdo;
  ponTeclas((zurdo ? OP.teclasZ : OP.teclas) || {});
  if (hayDOM) document.body.classList.toggle('zurdo', zurdo);
}
/** Asigna una tecla. Si era de otra acción, se las cambian. Devuelve las que quedan, o null si esa no se puede usar. */
function asigna(accion, code) {
  if (FIJAS.has(code) || !code) return null;
  const q = { ...SUYA },
    otra = Object.keys(q).find((k) => q[k] === code);
  if (otra) q[otra] = q[accion];
  q[accion] = code;
  ponTeclas(q);
  return q;
}
const NOMBRES = {
  Space: 'Espacio',
  ShiftLeft: 'Mayús',
  ShiftRight: 'Mayús der.',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl der.',
  AltLeft: 'Alt',
  AltRight: 'Alt Gr',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Backspace: 'Borrar',
  Semicolon: 'Ñ',
  Comma: ',',
  Period: '.',
  CapsLock: 'Bloq Mayús',
};
/** Cómo se llama en pantalla la tecla de una acción. */
const tecla = (k) => {
  const c = SUYA[k];
  return NOMBRES[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
};
/** Los textos dicen «la E», «la Q» y «la X»: cada uno lee las teclas que tenga puestas, y en táctil, lo que son. */
const conTeclas = (s) =>
  s.replace(/\b(la|otra) ([EQX])\b/gi, (_, a, k) => {
    if (!E.tac) return `${a} ${tecla({ E: 'gancho', Q: 'lento', X: 'loco' }[k])}`;
    const t = { E: 'tu movimiento', Q: 'tu especial', X: 'tu habilidad' }[k];
    return a.toLowerCase() === 'otra' ? 'otro toque' : a === 'La' ? 'T' + t.slice(1) : t;
  });
mano(!!OP.zurdo);
/** Botón del ratón que hace de principal (0) y de secundario (2): hay zurdos que los llevan cambiados y otros que no. */
const boton = (b) => (OP.reves && b !== 1 ? 2 - b : b);
const clic = (b) => (boton(b) ? 'Clic derecho' : 'Clic');
const pulsa = (k) => {
  E.k[k] = 1;
  E.b[k] = performance.now();
};
const suelta = (k) => {
  E.k[k] = 0;
};
/** Consume una pulsación guardada en los últimos `ms`. */
const toma = (k, ms = 150) => {
  if (E.b[k] && performance.now() - E.b[k] < ms) {
    E.b[k] = 0;
    return true;
  }
  return false;
};
/** Botones táctiles que se quedan puestos (agacharse): el dedo queda libre para lo demás. */
const alterna = (k) => {
  E.k[k] ? suelta(k) : pulsa(k);
  marcaFijos();
};
const marcaFijos = () => {
  if (hayDOM) document.querySelectorAll('#bts [data-fijo]').forEach((b) => b.setAttribute('aria-pressed', !!E.k[b.dataset.k]));
};
const olvida = () => {
  E.k = {};
  E.b = {};
  E.bot = [0, 0, 0];
  E.jx = E.jy = 0;
  marcaFijos();
};
/** Descarta las pulsaciones que se han quedado sin usar: una habilidad que toma el mando no las deja para luego. */
const olvidaAcc = () => {
  for (const k of ['b2', 'pata', 'finta', 'gancho', 'objeto']) E.b[k] = 0;
};
/** Dirección deseada en pantalla: [x, z, intensidad]. */
const ejes = () => {
  let x = (E.k.de ? 1 : 0) - (E.k.iz ? 1 : 0) + E.jx,
    z = (E.k.at ? 1 : 0) - (E.k.ad ? 1 : 0) + E.jy;
  const m = hyp(x, z);
  if (m > 1) {
    x /= m;
    z /= m;
  }
  return [x, z, Math.min(1, m)];
};
/** Convierte la dirección de pantalla al mundo según el giro de la cámara. */
const rumbo = (yaw) => {
  const [x, z, m] = ejes(),
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  return [-c * x - s * z, s * x - c * z, m];
};

/** Conecta los eventos. `on` recoge las acciones de interfaz (pausa, estilos, repetir...). */
function conecta(lien, on) {
  addEventListener('mousemove', (e) => {
    if (E.tac) return;
    E.rx = e.clientX;
    E.ry = e.clientY;
    E.pad = null;
  });
  lien.addEventListener('mousedown', (e) => {
    if (E.tac) return;
    on.audio();
    e.preventDefault();
    if (!on.jugando()) return;
    const b = boton(e.button);
    E.bot[b] = 1;
    pulsa('b' + b);
  });
  addEventListener('mouseup', (e) => {
    const b = boton(e.button);
    E.bot[b] = 0;
    suelta('b' + b);
  });
  addEventListener('contextmenu', (e) => {
    if (on.enJuego()) e.preventDefault();
  });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    on.audio();
    if (on.tecla(e)) return;
    const k = TEC[e.code];
    if (k && on.enJuego()) {
      if (k === 'finta' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) pulsa(k);
    }
  });
  addEventListener('keyup', (e) => {
    const k = TEC[e.code];
    if (k) suelta(k);
  });
  addEventListener('blur', () => {
    olvida();
    on.pierdeFoco();
  });
  tactil(lien, on);
}
/** Un pulgar mueve, el izquierdo si no se es zurdo; lo demás apunta solo al enemigo más cercano. */
function tactil(lien, on) {
  let L = null;
  const base = $('pal');
  lien.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    on.audio();
    if (!E.tac) {
      E.tac = true;
      document.body.classList.add('tactil');
    }
    if (!on.jugando()) return;
    if ((OP.zurdo ? innerWidth - e.clientX : e.clientX) < innerWidth * 0.55 && !L) {
      L = { id: e.pointerId, x: e.clientX, y: e.clientY };
      base.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`;
    }
  });
  addEventListener('pointermove', (e) => {
    if (!L || L.id !== e.pointerId) return;
    let a = (e.clientX - L.x) / 54,
      b = (e.clientY - L.y) / 54;
    const m = hyp(a, b);
    if (m > 1) {
      a /= m;
      b /= m;
    }
    E.jx = a;
    E.jy = b;
    base.firstElementChild.style.transform = `translate(${a * 38}px,${b * 38}px)`;
  });
  const fin = (e) => {
    if (L && L.id === e.pointerId) {
      L = null;
      E.jx = E.jy = 0;
      base.style.display = 'none';
    }
  };
  addEventListener('pointerup', fin);
  addEventListener('pointercancel', fin);
  document.querySelectorAll('#bts button').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (on.jugando()) 'fijo' in b.dataset ? alterna(k) : pulsa(k);
    });
    if ('fijo' in b.dataset) return;
    const f = () => suelta(k);
    b.addEventListener('pointerup', f);
    b.addEventListener('pointercancel', f);
  });
}
/** Mando: se lee en cada fotograma, también en pausa. Stick derecho apunta. `on` como en `conecta`. */
const PAD = [
  ['finta', 0],
  ['pata', 1],
  ['pata', 2],
  ['objeto', 3],
  ['lento', 4],
  ['gancho', 5],
  ['agacha', 6],
  ['loco', 10],
  ['loco', 12],
  ['b0', 7],
  ['otra', 8],
];
const padB = {};
function mando(on) {
  let p = null;
  try {
    p = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected);
  } catch {
    return;
  }
  if (!p) return;
  const z = (v) => (Math.abs(v) < 0.18 ? 0 : v),
    x = z(p.axes[0]),
    y = z(p.axes[1]),
    ax = z(p.axes[2] || 0),
    ay = z(p.axes[3] || 0);
  if (x || y || ax || ay || p.buttons.some((b) => b.pressed)) E.pad = p;
  if (!E.pad) return;
  const nuevo = {};
  for (let i = 0; i < 16; i++) {
    const v = !!p.buttons[i]?.pressed;
    nuevo[i] = v && !padB[i];
    if (!v && padB[i]) for (const [k, n] of PAD) if (n === i) suelta(k);
    padB[i] = v;
  }
  const dir = Math.abs(y) > 0.6 ? (y > 0 ? 13 : 12) : Math.abs(x) > 0.6 ? (x > 0 ? 15 : 14) : 0,
    gira = dir && dir !== padB.dir;
  padB.dir = dir;
  if (nuevo[9]) return on.pausa();
  const m = on.menu();
  if (m) {
    /* en los menús, el stick hace de cruceta */
    if (gira) nuevo[dir] = true;
    return mandoMenu(m, nuevo);
  }
  E.jx = x;
  E.jy = y;
  if (ax || ay) {
    E.ax = ax;
    E.ay = ay;
  }
  for (const [k, i] of PAD) if (nuevo[i]) pulsa(k);
}
/** Menús con el mando: la cruceta o el stick mueven el foco, A acepta y B sigue o salta. */
function mandoMenu(m, b) {
  if (m.id === 'cine') return b[0] ? m.click() : b[1] ? $('cS').click() : undefined;
  const l = [...m.querySelectorAll('button,input')].filter((e) => e.offsetParent),
    a = document.activeElement,
    i = l.indexOf(a),
    lado = b[15] ? 1 : b[14] ? -1 : 0;
  if (lado && a?.type === 'range') {
    lado > 0 ? a.stepUp() : a.stepDown();
    a.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    const d = lado || (b[13] ? 1 : b[12] ? -1 : 0);
    if (d && l.length) l[i < 0 ? 0 : (i + d + l.length) % l.length].focus();
  }
  if (b[0] && i >= 0) a.click();
  if (b[1]) m.querySelector('[data-esc]')?.click();
}

export {
  SERIE,
  ZURDA,
  asigna,
  clic,
  guardaTeclas,
  mano,
  ponTeclas,
  tecla,
  E,
  alterna,
  conecta,
  mando,
  olvida,
  conTeclas,
  olvidaAcc,
  pulsa,
  rumbo,
  suelta,
  toma,
};
