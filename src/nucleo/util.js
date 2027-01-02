/** Utilidades sin estado: matemáticas, azar con semilla, guardado. */
import * as T from 'three';

const V3 = T.Vector3;
const TAU = Math.PI * 2;
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
/** Acercamiento exponencial independiente de los fotogramas por segundo. */
const amor = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
/** Diferencia con signo entre dos ángulos, en (-π, π]. */
const ang = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
const suave = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Azar con semilla: mismo número, mismo mapa. Úsalo para todo lo que forme parte del nivel. */
const rng = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Azar libre: solo para efectos (partículas, sonido), nunca para el nivel. */
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pick2 = (r, a) => a[Math.floor(r() * a.length)];
/** Baraja una lista en su sitio, con semilla. */
const baraja = (r, l) => {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [l[i], l[k]] = [l[k], l[i]];
  }
  return l;
};
const TI = { value: 0 };

/* el nombre antiguo del juego, a propósito: cambiarlo borraría lo guardado por quien ya juega */
const PRE = 'turbonavidad26-';
const mem = {
  get(k, d) {
    try {
      const v = localStorage.getItem(PRE + k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(PRE + k, JSON.stringify(v));
    } catch {
      /* sin almacenamiento: se juega igual */
    }
  },
};
const calmo = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Opciones del jugador. */
const OP = Object.assign(
  {
    vol: 0.8,
    mus: 0.7,
    cal: 'auto', // calidad: auto, alta o baja (`CALIDAD`, en ritmo.js)
    gpu: 'potente', // qué gráfica se pide: potente o ahorro (`grafica.js`)
    tiembla: !calmo,
    ayuda: 1,
    trama: false,
    dos: false,
    pirueta: true,
    zurdo: false,
    reves: false,
    teclas: null,
    teclasZ: null,
  },
  mem.get('op2', {}),
);
/** Estado global mínimo: la partida en curso (J). Todo lo demás cuelga de ella. */
const G = { J: null };
const reloj = (s) => Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0').replace('.', ',');
const $ = (i) => document.getElementById(i);
const hayDOM = typeof document !== 'undefined';
/** Escribe en la página solo si cambia: poner lo mismo también obliga a repintar. `k`: '' el texto, 'class' o una variable de CSS. */
const pon = (e, k, v) => {
  const y = (e.puesto ??= {});
  if (y[k] === v) return;
  y[k] = v;
  if (!k) e.textContent = v;
  else if (k === 'class') e.className = v;
  else e.style.setProperty(k, v);
};

/** Ruido de valor 2D con semilla; `.fbm` suma octavas. */
function ruido(sem) {
  const r = rng(sem),
    P = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) P[i] = r();
  const g = (x, y) => P[((x & 255) << 8) | (y & 255)];
  const n = (x, y) => {
    const X = Math.floor(x),
      Y = Math.floor(y);
    let a = x - X,
      b = y - Y;
    a = a * a * (3 - 2 * a);
    b = b * b * (3 - 2 * b);
    return lerp(lerp(g(X, Y), g(X + 1, Y), a), lerp(g(X, Y + 1), g(X + 1, Y + 1), a), b) * 2 - 1;
  };
  n.fbm = (x, y, o = 4) => {
    let s = 0,
      a = 0.5,
      f = 1;
    for (let i = 0; i < o; i++) {
      s += n(x * f, y * f) * a;
      a *= 0.5;
      f *= 2.03;
    }
    return s;
  };
  return n;
}

const _ia = v3(),
  _ib = v3();
/** Rodilla o codo: dos huesos de `a` hacia `t`; deja en `m` la articulación, doblada hacia `pista`. Si `t` queda lejos, lo acerca. */
function ik(a, t, l1, l2, pista, m) {
  _ia.subVectors(t, a);
  let d = _ia.length();
  const L = l1 + l2 - 0.005;
  if (d > L) {
    t.copy(a).addScaledVector(_ia, L / d);
    d = L;
  }
  _ia.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
    y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _ib.copy(pista).addScaledVector(_ia, -pista.dot(_ia)).normalize();
  m.copy(a).addScaledVector(_ia, x).addScaledVector(_ib, y);
}

export {
  $,
  G,
  OP,
  TAU,
  TI,
  amor,
  ang,
  baraja,
  calmo,
  clamp,
  hayDOM,
  hyp,
  ik,
  lerp,
  mem,
  pick,
  pick2,
  pon,
  reloj,
  rnd,
  rng,
  ruido,
  suave,
  v3,
};
