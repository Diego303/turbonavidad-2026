/**
 * Personajes sobre 15 articulaciones. Cada uno es una sola malla que se dobla (`piel.js`); los que no tienen forma de persona siguen hechos de
 * piezas sueltas. Aquí solo se dibuja; el movimiento está en cuerpo.js.
 */
import * as T from 'three';
import { TURNOS, Turnos, gemela, sube } from './turnos.js';
import { OP, G, TAU, TI, clamp, suave, v3 } from '../nucleo/util.js';
import { CIL, M4 } from '../mundo/geo.js';
import { JUEGO, JUEGOS, PARTES } from './miembros.js';
import { ARMAS, CABEZAS, FORMAS, TORSOS, TRAJE, junta, pinta } from './trajes.js';
import { SIN_VISOR } from './trajes-especiales.js';
import { pesa } from './peso.js';
import { Piel, cose } from './piel.js';
import './trajes-riesgo.js';
import './trajes-jefes.js';
import { EXTRA, HEROES } from './trajes-heroes.js';
import { DELANTE, MAT, brilla, siluM, siluMiaM } from '../mundo/materiales.js';
import { cam } from '../nucleo/render.js';

/* ───────────────── personajes: 15 articulaciones ─────────────────
   0 pelvis 1 pecho 2 cabeza · 3 4 5 brazo izq · 6 7 8 brazo der · 9 10 11 pierna izq · 12 13 14 pierna der */
const _a = v3(),
  _b = v3(),
  _c = v3(),
  _x = v3(),
  _y = v3(),
  _z = v3(),
  _m = new T.Matrix4(),
  _m2 = new T.Matrix4(),
  _q = new T.Quaternion(),
  _h = v3(),
  _k = new T.Color(),
  _tor = new T.Matrix4(),
  _cab = new T.Matrix4(),
  RASTRO = new T.Color('#1d5f7a').multiplyScalar(1.6),
  ARRIBA = v3(0, 1, 0),
  VISTA = new T.Frustum(),
  BULTO = new T.Sphere();
const HUESOS = [
  [0, 1],
  [1, 2],
  [1, 3],
  [1, 6],
  [3, 6],
  [3, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [0, 9],
  [0, 12],
  [9, 12],
  [9, 10],
  [10, 11],
  [12, 13],
  [13, 14],
  [3, 0],
  [6, 0],
  [2, 3],
  [2, 6],
  [1, 9],
  [1, 12],
  [3, 9],
  [6, 12],
];
/* mallas */
const PZ = {};
/** Moldea lo de un personaje, una vez para toda la visita. */
function moldea(tipo) {
  const tr = TRAJE[tipo],
    jg = JUEGO[tipo] || 'guardia';
  for (const k of [jg, HEROES.has(tipo) ? jg : 'guardia']) PZ.mi[k] ??= JUEGOS[k]();
  PZ.torso[tr] ??= TORSOS[tr]();
  if (tipo !== 'cardo') PZ.cab[tr] ??= CABEZAS[tr]();
}
/** Moldea al siguiente que falte. Falso cuando están todos. Se llama en ratos libres: así abrir el juego no espera por Krampus. */
function adelanta() {
  const k = Object.keys(TRAJE).find((t) => !PZ.torso[TRAJE[t]]);
  if (k) moldea(k);
  return !!k;
}
function piezas() {
  if (PZ.ojos) return;
  PZ.torso = {};
  PZ.cab = {};
  PZ.gorro = {};
  PZ.mi = {};
  PZ.extra = {};
  PZ.piel = {};
  moldea('cardo');
  PZ.ojos = junta([
    [CIL(0.047, 0.047, 0.02, 10), M4(-0.066, 0.02, 0.153, 0, Math.PI / 2)],
    [CIL(0.047, 0.047, 0.02, 10), M4(0.066, 0.02, 0.153, 0, Math.PI / 2)],
  ]);
  PZ.estela = {};
  /* bastón de caramelo afilado */
  {
    const c = new T.CurvePath();
    c.add(new T.LineCurve3(v3(0, -0.42, 0), v3(0, 0.2, 0)));
    class G extends T.Curve {
      getPoint(t, o = v3()) {
        const a = Math.PI * (1 - t);
        return o.set(0.1 + Math.cos(a) * 0.1, 0.2 + Math.sin(a) * 0.1, 0);
      }
    }
    c.add(new G());
    const g = new T.TubeGeometry(c, 40, 0.026, 7).toNonIndexed(),
      P = g.attributes.position,
      q = [];
    for (let i = 0; i < P.count; i += 3) {
      let y = 0;
      for (let k = 0; k < 3; k++) y += (P.getY(i + k) + (P.getX(i + k) > 0.12 ? (0.4 - P.getY(i + k)) * 1.0 : 0)) / 3;
      const r = (((y * 7 + (Math.atan2(P.getZ(i), P.getX(i)) / TAU) * 0.8) % 1) + 1) % 1 < 0.5;
      for (let k = 0; k < 3; k++) r ? q.push(0.62, 0.02, 0.035) : q.push(0.9, 0.88, 0.84);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(q, 3));
    PZ.baston = junta([[g], [new T.ConeGeometry(0.027, 0.17, 7), M4(0, -0.49, 0, 0, Math.PI), '#dfe7ee']]);
  }
  PZ.arma = {};
  for (const k in ARMAS) PZ.arma[k] = ARMAS[k]();
  PZ.boca = pinta(
    CIL(0.05, 0.05, 0.02, 9)
      .clone()
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.595),
    () => '#fff',
  );
  PZ.brasa = ascua();
  PZ.bola = pinta(new T.IcosahedronGeometry(0.1, 1), () => '#fff');
}
/** La misma forma en blanco, para teñirla entera de un color. */
const blanca = (g) => {
  const q = gemela(g);
  q.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return q;
};
/** El bulto de quien se juega, para el rastro que deja. */
const bulto = (tipo) => {
  moldea(tipo);
  const m = PZ.mi[JUEGO[tipo]];
  return (PZ.estela[tipo] ??= [m.brazo, m.ante, m.muslo, m.espi, PZ.torso[TRAJE[tipo]]].map(blanca));
};
/** Quién lleva en la cabeza algo que cuelga. Un casco no se dobla. */
const CUELGA = new Set(['cardo', 'noel', 'befana', 'falso', 'afin', 'paje', 'krampus', 'skup']);
/** Quién no es de una sola malla: no tienen cuerpo de persona y se dibujan por piezas. */
const SUELTOS = new Set(['chupon', 'tragaperras', 'ocas']);
/** La malla entera de un personaje, cosida una vez para toda la visita. `gorro`: el de Cardo cambia en Ajustes. */
const entera = (tipo) => {
  moldea(tipo);
  const tr = TRAJE[tipo],
    gorro = OP.gorro || 'rojo',
    jg = JUEGO[tipo] || 'guardia',
    cab = tipo === 'cardo' ? (PZ.gorro[gorro] ??= CABEZAS.cardo(OP.gorro)) : PZ.cab[tr];
  return (PZ.piel[tipo === 'cardo' ? 'cardo-' + gorro : tipo] ??= cose(
    { torso: PZ.torso[tr], cab, mi: PARTES.map((p) => PZ.mi[jg][p] || PZ.mi.guardia[p]) },
    FORMAS[tipo] || FORMAS.tira,
    CUELGA.has(tipo),
  ));
};
/** Colores ya leídos: descifrar un '#fff' por pieza y fotograma sale caro. */
const TINTES = {};
/** Un tipo de pieza repetido. En cada fotograma: `z` para vaciar, `put` por cada una y `f` para acabar. */
/**
 * Bola de fuego de tebeo: núcleo claro, llama que se va hacia `y` y línea de tinta. La llama y la tinta son cáscaras vueltas del revés: solo se
 * les ve el fondo, así que siempre quedan detrás del núcleo. Todo en una malla, y el color lo pone cada copia.
 */
const ascua = () => {
  const p = [],
    c = [];
  const mete = (g, k, vuelta) => {
    const a = g.index ? g.toNonIndexed() : g,
      v = a.attributes.position.array;
    for (let i = 0; i < v.length; i += 9)
      for (const j of vuelta ? [0, 2, 1] : [0, 1, 2]) {
        p.push(v[i + j * 3], v[i + j * 3 + 1], v[i + j * 3 + 2]);
        c.push(...k);
      }
  };
  /* redonda por delante y en tres lenguas por detrás; `o`: lo que sobresale la tinta */
  const llama = (r, o) => {
    const g = new T.SphereGeometry(r + o, 12, 7),
      a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const t = a.getY(i) / (r + o);
      if (t <= 0) continue;
      const q = Math.atan2(a.getZ(i), a.getX(i)),
        L = 0.3 + 0.13 * Math.cos(q * 3 + 0.6);
      a.setXYZ(i, a.getX(i) * (1 - 0.25 * t), a.getY(i) + t * t * (L + o * 1.5), a.getZ(i) * (1 - 0.25 * t));
    }
    return g;
  };
  const TINTA = [0.002, 0.004, 0.02],
    FUEGO = [0.3, 0.3, 0.5];
  mete(llama(0.155, 0.04), TINTA, true);
  mete(llama(0.155, 0), FUEGO, true);
  mete(new T.IcosahedronGeometry(0.11, 1), [1, 1, 1]);
  /* dos gotas que se quedan atrás */
  for (const [x, y, r] of [
    [0.05, 0.66, 0.05],
    [-0.04, 0.86, 0.03],
  ]) {
    mete(new T.OctahedronGeometry(r + 0.03).translate(x, y, 0), TINTA, true);
    mete(new T.OctahedronGeometry(r).translate(x, y, 0), FUEGO);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
};
class Tanda {
  constructor(w, g, m, n, som = true) {
    const l = Array.from({ length: TURNOS }, () => ({
      g: gemela(g),
      m: new T.InstancedBufferAttribute(new Float32Array(n * 16), 16),
      c: new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(-1), 3),
      cc: false, // hay colores nuevos que mandar
    }));
    this.m = new T.InstancedMesh(g, m, n);
    this.tu = new Turnos(this.m, l);
    this.m.frustumCulled = false;
    this.m.castShadow = som;
    this.m.receiveShadow = som;
    this.n = 0;
    this.N = n;
    this.m.userData.comun = true;
    this.m.matrixAutoUpdate = false; // se mueven las copias, no la malla
    w.esc.add(this.m);
  }
  z() {
    this.n = 0;
    this.tu.pasa();
  }
  put(m, c) {
    if (this.n >= this.N) return;
    const t = this.tu.t,
      l = t.c.array,
      i = this.n * 3;
    m.toArray(t.m.array, this.n++ * 16);
    if (!c.isColor) c = TINTES[c] ??= new T.Color(c);
    if (l[i] === Math.fround(c.r) && l[i + 1] === Math.fround(c.g) && l[i + 2] === Math.fround(c.b)) return;
    l[i] = c.r;
    l[i + 1] = c.g;
    l[i + 2] = c.b;
    t.cc = true;
  }
  f() {
    const t = this.tu.t;
    this.m.count = this.n;
    this.m.visible = this.n > 0;
    if (!this.n) return;
    sube(t.m, this.n * 16);
    if (t.cc) sube(t.c, this.n * 3);
    t.cc = false;
  }
  /** Fuera de la escena a media partida. */
  fin() {
    this.m.removeFromParent();
    this.tu.fin();
  }
}
/** Base de tres ejes con `y` ya puesto y `x` lo más parecido a `rx`: así una mano o una bota siguen a su hueso. */
const base = (rx, k, p) => {
  _x.copy(rx).addScaledVector(_y, -rx.dot(_y));
  if (_x.lengthSq() < 1e-5) _x.set(_y.y, -_y.x, 0.01);
  _x.normalize();
  _z.crossVectors(_x, _y);
  return _m.makeBasis(_x.multiplyScalar(k), _y.multiplyScalar(k), _z.multiplyScalar(k)).setPosition(p);
};
const entre = (a, b, rx, w, d, ex = 0) => {
  _y.subVectors(b, a);
  const l = _y.length() || 0.001;
  _y.multiplyScalar(1 / l);
  _x.copy(rx).addScaledVector(_y, -rx.dot(_y));
  if (_x.lengthSq() < 1e-5) _x.set(_y.y, -_y.x, 0.01);
  _x.normalize();
  _z.crossVectors(_x, _y);
  return _m.makeBasis(_x.multiplyScalar(w), _y.multiplyScalar(l + ex), _z.multiplyScalar(d)).setPosition(a);
};
/**
 * Lo blando va con un muelle detrás del pecho: se queda atrás al arrancar y sigue un poco al parar. De paso dice cuánto se estira o se aplasta
 * el cuerpo al saltar y al caer. Solo dibujo, y por eso va con el tiempo de pantalla.
 */
const MUELLE = { w: 11, z: 0.34, k: 0.055, tope: 0.34 };
function retrasa(c, p) {
  const q = (c.tela ??= { x: v3(), v: v3(), p: p.clone(), t: TI.value }),
    dt = Math.min(0.033, TI.value - q.t);
  if (dt <= 0) return q.x;
  q.t = TI.value;
  _a.subVectors(p, q.p);
  q.p.copy(p);
  /* ha saltado de sitio: no cuenta como movimiento */
  if (_a.lengthSq() > 4) return q.x.setScalar(0);
  _a.multiplyScalar(-MUELLE.k / dt).sub(q.x);
  q.v.addScaledVector(_a, MUELLE.w * MUELLE.w * dt).multiplyScalar(Math.exp(-2 * MUELLE.z * MUELLE.w * dt));
  q.x.addScaledVector(q.v, dt).clampLength(0, MUELLE.tope);
  return q.x;
}
/** Guarda en la última fila de la matriz lo que se ha quedado atrás. */
const lleva = (m, l, k, cab) => {
  const e = m.elements;
  e[3] = l.x * k;
  e[7] = l.y * k * 0.5;
  e[11] = l.z * k;
  e[15] = cab ? 2 : 1;
  return m;
};
const color = (c) => (c.isColor ? c : (TINTES[c] ??= new T.Color(c)));
/** Lo que necesita la piel de cada cuerpo. Se reutiliza: no se crea nada en cada fotograma. */
const PI = { cab: [_x, _y, _z, v3()], col: Array(6), estilo: { mano: 1, pie: 1 } };
/** El blanco de un golpe: dura dos o tres fotogramas. */
const BLANCO = new T.Color(5, 5, 5),
  CLARO = Array(6).fill(BLANCO);
class Tropa {
  /**
   * `nj`: cuántos cuerpos como el de quien se juega, contando sus sombras. `tipos`: quién sale seguro; los demás se traen al aparecer.
   * `heroe`: quién se juega. Las piezas de Cardo se traen siempre: los duendes en prácticas las llevan.
   */
  constructor(w, n = 26, nj = 8, tipos = [], heroe = 'cardo') {
    piezas();
    this.w = w;
    this.n = n;
    this.nj = nj;
    const M = MAT.malo,
      B = (g, k, m = M, s) => new Tanda(w, g, m, k, s);
    this.t = { baston: B(PZ.baston, 60, MAT.jugL) };
    this.piel = new Piel(w, n + nj * 2);
    /* el rastro de la finta: el cuerpo de un solo color. Los de una sola malla se dibujan otra vez, sin más */
    if (SUELTOS.has(heroe)) this.es = bulto(heroe).map((g, i) => (this.t['estela' + i] = B(g, i < 4 ? nj * 2 : nj, MAT.jug, false)));
    for (const k in PZ.arma) this.t[k] = B(PZ.arma[k], k === 'lanza' ? n + 10 : n, MAT.arma);
    /** Las seis piezas de brazos y piernas de cada personaje. */
    this.mi = {};
    this.silu = [];
    this.trae('cardo');
    this.trae(heroe);
    for (const k of tipos) this.trae(k);
    const L = () => brilla('#fff', { vertexColors: true });
    this.t.ojos = B(PZ.ojos, n, L(), false);
    this.t.boca = B(PZ.boca, n + 10, L(), false);
    this.t.brasa = B(PZ.brasa, 60, L(), false);
    this.t.bola = B(PZ.bola, 40, MAT.liso);
  }
  /** Prepara lo que hace falta para dibujar a un personaje. Los que no salen en el nivel ni se moldean ni ocupan. */
  trae(tipo) {
    if (this.mi[tipo] || !TRAJE[tipo]) return;
    moldea(tipo);
    if (!SUELTOS.has(tipo)) {
      const J = HEROES.has(tipo);
      this.mi[tipo] = [];
      this.piel.trae(tipo, entera(tipo), J, J ? this.nj * 2 : this.n);
      return this.suelto(tipo);
    }
    const J = HEROES.has(tipo),
      tr = TRAJE[tipo],
      pon = (k, g, n, m, tapado) => {
        if (this.t[k]) return;
        const o = (this.t[k] = new Tanda(this.w, g, m, n)).m;
        if (J) o.renderOrder = DELANTE;
        if (!tapado) return;
        const s = new T.InstancedMesh(o.geometry, J ? siluMiaM : siluM, o.count);
        s.instanceMatrix = o.instanceMatrix;
        s.frustumCulled = s.matrixAutoUpdate = false;
        s.visible = false;
        s.renderOrder = 8;
        s.userData.comun = true;
        this.w.esc.add(s);
        /* el de quien se juega es siempre el primero de su tanda: detrás van sus rastros */
        this.silu.push([s, o, this.t[k], 0, J]);
      };
    this.mi[tipo] = PARTES.map((p) => {
      const j = PZ.mi[JUEGO[tipo]]?.[p] ? JUEGO[tipo] : 'guardia';
      pon(p + '-' + j, PZ.mi[j][p], (J ? this.nj : this.n) * 2, J ? MAT.jug : MAT.malo, !J && p !== 'mano' && p !== 'bota');
      return this.t[p + '-' + j];
    });
    pon('torso-' + tr, PZ.torso[tr], J ? this.nj : this.n, J ? MAT.jug : MAT.malo, true);
    pon('cab-' + tr, PZ.cab[tr], J ? this.nj : this.n, J ? MAT.jugL : MAT.maloL, true);
    this.suelto(tipo);
  }
  /** Lo que lleva aparte del cuerpo: ojos, párpados, lengua. */
  suelto(tipo) {
    const X = EXTRA[tipo];
    if (!X) return;
    PZ.extra[tipo] ??= X.piezas();
    const luz = X.luz && brilla('#fff', { vertexColors: true });
    for (const k in PZ.extra[tipo])
      this.t[`${tipo}-${k}`] ??= new Tanda(this.w, PZ.extra[tipo][k], X.luz?.includes(k) ? luz : MAT.jugL, this.nj * (X.n?.[k] || 1));
  }
  z() {
    for (const k in this.t) this.t[k].z();
    this.piel.z();
    cam.updateMatrixWorld();
    VISTA.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  }
  /** Los que se dibujen a partir de aquí no se ven a través de las paredes. */
  corta() {
    for (const q of this.silu) q[3] = q[2].n;
    this.piel.corta();
  }
  /** ¿Se ve, él o su sombra? A quien queda fuera no se le dibuja: en un mapa grande son casi todos. */
  seVe(c) {
    BULTO.center.copy((c.jv || c.j)[0]);
    BULTO.radius = 3.6 * c.esc;
    return VISTA.intersectsSphere(BULTO);
  }
  f() {
    for (const k in this.t) this.t[k].f();
    this.piel.f();
    for (const [s, o, t, m, mio] of this.silu) {
      const n = mio ? Math.min(1, t.n) : m;
      s.geometry = o.geometry;
      s.instanceMatrix = o.instanceMatrix;
      s.count = Math.min(n ?? 0, o.count);
      s.visible = s.count > 0;
    }
  }
  /** El rastro de quien se juega: solo el bulto del cuerpo, teñido. */
  estela(c, col = RASTRO) {
    if (!this.es) return this.dibuja(c, col);
    const { j, esc: s } = c,
      g = s * 0.95 * c.f.g[0],
      l = s * 0.95 * c.f.g[2],
      e = this.es,
      rx = _c.subVectors(j[6], j[3]).normalize();
    for (const i of [3, 6]) {
      e[0].put(entre(j[i], j[i + 1], rx, g, g), col);
      e[1].put(entre(j[i + 1], j[i + 2], rx, g, g), col);
    }
    for (const i of [9, 12]) {
      e[2].put(entre(j[i], j[i + 1], rx, l, l), col);
      e[3].put(entre(j[i + 1], j[i + 2], rx, l, l), col);
    }
    e[4].put(entre(j[0], j[1], rx, s * 0.95, s * 0.95), col);
  }
  /** Brazos, piernas, manos y botas de quien va por piezas. */
  miembros(c, j, rx, gk, P) {
    const F = c.f,
      G2 = F.g,
      s = c.esc,
      mi = this.mi[c.tipo];
    for (const [a, b, d] of [
      [3, 4, 5],
      [6, 7, 8],
    ]) {
      mi[0].put(entre(j[a], j[b], rx, gk * G2[0], gk * G2[0]), P[0]);
      if (F.manco && a > 3) continue;
      mi[1].put(entre(j[b], j[d], rx, gk * G2[1], gk * G2[1]), P[1]);
      if (c.dm && !c.rag) _y.copy(c.dm[a > 3 ? 1 : 0]);
      else _y.subVectors(j[d], j[b]).normalize();
      mi[4].put(base(rx, s * G2[4] * (G.estilo?.mano || 1), j[d]), P[4]);
    }
    /* las piernas siguen a la cadera, no a los hombros */
    _h.subVectors(j[12], j[9]);
    if (_h.lengthSq() < 1e-4) _h.copy(rx);
    _h.normalize();
    for (const [a, b, d, k] of [
      [9, 10, 11, -1],
      [12, 13, 14, 1],
    ]) {
      mi[2].put(entre(j[a], j[b], _h, gk * G2[2], gk * G2[2]), P[2]);
      mi[3].put(entre(j[b], j[d], _h, gk * G2[3], gk * G2[3]), P[3]);
      /* en el suelo la suela va plana y la punta algo hacia fuera; en el aire, el pie sigue a la espinilla */
      const sb = s * G2[5] * (G.estilo?.pie || 1) * (k > 0 && c.bota ? 1 + 0.32 * c.bota : 1),
        an = !c.rag && c.peso?.an?.pies ? c.peso.an : null,
        pisa = c.rag || c.dp ? 0 : 0.8 * (1 - clamp((j[d].y - c.p.y - 0.09 * s) / (0.34 * s), 0, 1));
      if (c.dp && !c.rag) _y.copy(c.dp[k > 0 ? 1 : 0]);
      else if (an) _y.copy(an.pie[k > 0 ? 1 : 0]);
      else _y.subVectors(j[b], j[d]).normalize().lerp(ARRIBA, pisa).normalize();
      _a.set(-_h.z, 0, _h.x)
        .multiplyScalar(k * 0.24 * pisa)
        .add(_h)
        .normalize();
      _b.copy(j[d]).addScaledVector(_y, 0.094 * sb - 0.072 * s);
      mi[5].put(base(_a, sb, _b), P[5]);
    }
  }
  /** Dibuja un cuerpo a partir de sus 15 puntos. `plano`: entero de ese color, sin lo que lleva suelto. */
  dibuja(c, plano) {
    /* quien es de mallas se dibuja solo; el que se esconde, no se dibuja */
    if (c.mallas || ((c.oculto || !this.seVe(c)) && !plano)) return;
    if (!this.mi[c.tipo]) this.trae(c.tipo);
    c.per ??= this.piel.b[c.tipo]?.g.userData.per;
    /* caído manda el muñeco de trapo. `jd`: con qué articulaciones se está dibujando, para lo que lleva suelto */
    const j = (c.jd = c.rag ? c.jv || c.j : plano ? c.j : pesa(c)),
      J = c.jug,
      t = this.t,
      s = c.esc,
      rx = _c.subVectors(j[6], j[3]).clone(),
      gk = s * (G.estilo?.gordo || 1),
      F = c.f,
      bl = c.blanco && !c.rag,
      P = bl ? CLARO : F.col,
      tin = bl ? BLANCO : c.tinte || '#fff',
      tr = TRAJE[c.tipo];
    if (rx.lengthSq() < 1e-4) rx.set(1, 0, 0);
    rx.normalize();
    const la = retrasa(c, j[1]),
      es = clamp(1 + la.y * 0.9, 0.86, 1.16), // se estira o se aplasta
      gt = gk / Math.sqrt(es),
      piel = !SUELTOS.has(c.tipo);
    _tor.copy(entre(j[0], j[1], rx, gt, gt));
    if (!piel) t['torso-' + tr].put(lleva(_m2.copy(_tor), la, s, 0), tin);
    /* cabeza orientada por la mirada */
    if (c.rag) {
      _y.subVectors(j[2], j[1]).normalize();
      _x.copy(rx).addScaledVector(_y, -rx.dot(_y)).normalize();
      _z.crossVectors(_x, _y);
      if (F.cue) for (const e of [_y, _z]) e.applyAxisAngle(_x, -F.cue);
    } else {
      const a = c.yaw + c.giraC,
        p = c.pitch * 0.7 + (c.alza || 0);
      _z.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
      _x.set(Math.cos(a), 0, -Math.sin(a));
      _y.crossVectors(_z, _x);
      if (c.rueda) for (const e of [_x, _y, _z]) e.applyAxisAngle(c.eje, c.rueda);
    }
    const ce = s * F.cab * (G.estilo?.cabeza || 1);
    if (piel) {
      const U = plano ? (this.pla ??= Array(6)).fill(plano) : P;
      PI.cab[3].set(ce / Math.sqrt(es), ce * es, ce / Math.sqrt(es));
      PI.s = s;
      PI.gk = gk;
      PI.gt = gt;
      PI.la = la;
      PI.rag = !!c.rag;
      PI.plano = !!plano;
      PI.apaga = c.rag && !J ? suave(0.5, 1.5, c.rag.t || 0) : 0;
      PI.tin = plano || color(tin);
      for (let i = 0; i < 6; i++) PI.col[i] = color(U[i]);
      PI.estilo = G.estilo || PI.estilo;
      this.piel.pon(c, j, PI);
      if (plano) return;
    }
    _m.makeBasis(_x.multiplyScalar(ce / Math.sqrt(es)), _y.multiplyScalar(ce * es), _z.multiplyScalar(ce / Math.sqrt(es))).setPosition(
      j[2],
    );
    _cab.copy(_m);
    if (!piel) t['cab-' + tr].put(lleva(_m2.copy(_m), la, CUELGA.has(c.tipo) ? s : 0, 1), tin);
    if (!J && !c.rag && !c.ciego && !SIN_VISOR.has(c.tipo)) t.ojos.put(_m, c.ojo);
    if (!piel) this.miembros(c, j, rx, gk, P);
    EXTRA[c.tipo]?.pon(t, c, _tor, _cab, rx, entre);
    if (c.escudo && !c.rag) {
      _z.set(Math.sin(c.yaw), 0, Math.cos(c.yaw));
      _x.set(_z.z, 0, -_z.x);
      _y.set(0, 1, 0);
      _a.lerpVectors(j[5], j[1], 0.35).addScaledVector(_z, 0.3 * s);
      _m.makeBasis(_x.multiplyScalar(s), _y.multiplyScalar(s), _z.multiplyScalar(s)).setPosition(_a);
      t.escudo.put(_m, '#fff');
    }
    if (c.arma && !c.rag) {
      const A = j[8];
      if (c.arma === 'baston') {
        _y.subVectors(j[8], j[7]).normalize();
        _q.setFromAxisAngle(_x.copy(rx), c.giroArma ?? 1.2);
        _z.copy(_y).applyQuaternion(_q);
        _m.copy(entre(_a.copy(A), _b.copy(A).add(_z), rx, 1, 1));
        t.baston.put(_m, '#fff');
      } else {
        const a = c.yaw + (c.gA || 0),
          p = c.arma === 'baculo' || c.arma === 'cencerro' ? 0 : c.pitch + (c.pA || 0);
        _z.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
        _x.set(Math.cos(a), 0, -Math.sin(a));
        /* en reposo y al pegar, el arma va como la llevan las manos */
        const an = c.peso?.an;
        if (an?.wk > 0) {
          _z.lerp(an.wd, an.wk).normalize();
          _x.addScaledVector(_z, -_x.dot(_z)).normalize();
        }
        _y.crossVectors(_z, _x);
        /* el fusil, de caricatura: a su tamaño no se le veía desde arriba */
        const e = c.arma === 'lanza' ? s * 1.18 : s;
        _m.makeBasis(_x.multiplyScalar(e), _y.multiplyScalar(e), _z.multiplyScalar(e)).setPosition(A.x, A.y + 0.05, A.z);
        t[c.arma].put(_m, '#fff');
        if (c.arma === 'lanza') t.boca.put(_m, c.boca || '#401004');
        else if (c.arma === 'tubo') t.boca.put(_m.scale(_x.set(2.2, 2.2, 1.01)), c.boca || '#401004');
      }
    }
  }
}

export { HUESOS, Tanda, Tropa, _a, _b, _c, _k, _m, _m2, _q, _x, _y, _z, adelanta, entre, piezas, pinta };
