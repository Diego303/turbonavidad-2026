/**
 * La piel: cada personaje es una sola malla que se dobla sobre sus huesos, y la gráfica la deforma. Aquí se cose y se mandan los huesos.
 *
 * Las piezas siguen modelándose sueltas (`trajes`, `miembros`). Al coserlas se ponen en una postura de reposo, de pie y con los brazos
 * colgando, y cada vértice apunta a qué huesos sigue y cuánto: el codo, a medias entre brazo y antebrazo; la cintura, entre cadera y pecho; los
 * faldones, a las piernas. Donde dos piezas se cruzan se reparten las normales: la luz pasa de una a otra sin corte y no sale tinta.
 *
 * De un cuerpo a otro cambian los huesos, así que todos los de un tipo se dibujan de una vez. Los huesos van en una textura con una fila por
 * cuerpo y cuatro puntos por hueso: tres de matriz y uno de color.
 */
import * as T from 'three';
import { TURNOS, Turnos } from './turnos.js';
import { perfil } from './roce.js';
import { TI, clamp, lerp, suave, v3 } from '../nucleo/util.js';
import { FX, cam } from '../nucleo/render.js';
import { DELANTE, HUESOS_T, MAT, SOMBRA_PIEL, siluMia, siluPiel } from '../mundo/materiales.js';

/** Número de cada hueso. Los cuatro de los faldones: delante y detrás, izquierda y derecha. */
const PEL = 0,
  PEC = 1,
  CAB = 2,
  BRA = [3, 6],
  MUS = [9, 12],
  FAL = [15, 16, 17, 18],
  NH = 19,
  ANCHO = NH * 4;
/** Medidas de la postura de reposo que no dependen de quién es. */
const TOR = 0.49,
  BRAZO = 0.29,
  ANTE = 0.28,
  PIERNA = 0.45;

/** Casillas de los dos detalles sencillos, en metros, y a cuántos píxeles por metro se pasa del entero al medio. */
const DETALLE = { medio: 0.036, basto: 0.085, px: 58 };

/** Dónde empieza cada hueso con el cuerpo en reposo. */
function reposo(F) {
  const r = F.reposo || {},
    tor = r.tor ?? TOR,
    bra = [r.bra ?? BRAZO * F.bra, r.ant ?? ANTE * F.bra],
    mus = [r.mus ?? PIERNA * F.alto, r.esp ?? PIERNA * F.alto],
    o = [
      [0, 0, 0],
      [0, tor, 0],
      [0, tor + 0.2 - F.enc * 0.35, 0.03 + F.enc * 0.6],
    ];
  for (const k of [-1, 1]) {
    const x = k * 0.2 * F.hom,
      y = tor - 0.055;
    o.push([x, y, 0], [x, y - bra[0], 0], [x, y - bra[0] - bra[1], 0]);
  }
  for (const k of [-1, 1]) {
    const x = k * 0.1 * F.cad;
    o.push([x, -0.03, 0], [x, -0.03 - mus[0], 0], [x, -0.03 - mus[0] - mus[1], 0]);
  }
  for (let i = 0; i < 4; i++) o.push([(i & 1 ? 1 : -1) * 0.1 * F.cad, -0.03, 0]);
  return { o, tor, bra, mus };
}
/** Reparte normales entre dos piezas que se cruzan en una articulación. `a`, `b`: [primer vértice, último]; `y`: su altura; `m`: hasta dónde. */
function suelda(P, N, a, b, y, m) {
  const cerca = ([i, f]) => {
      const l = [];
      for (; i < f; i++) if (Math.abs(P[i * 3 + 1] - y) < m) l.push(i);
      return l;
    },
    A = cerca(a),
    B = cerca(b),
    R = 0.07 * 0.07,
    nue = [];
  for (const [L, O] of [
    [A, B],
    [B, A],
  ])
    for (const i of L) {
      let x = 0,
        yy = 0,
        z = 0;
      for (const q of O) {
        const d = (P[i * 3] - P[q * 3]) ** 2 + (P[i * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[i * 3 + 2] - P[q * 3 + 2]) ** 2;
        if (d > R) continue;
        const k = (1 - d / R) ** 2 / (d + 1e-4);
        x += N[q * 3] * k;
        yy += N[q * 3 + 1] * k;
        z += N[q * 3 + 2] * k;
      }
      const l = Math.hypot(x, yy, z);
      if (l < 1e-6) continue;
      const k = 0.5 * (1 - suave(m * 0.35, m, Math.abs(P[i * 3 + 1] - y)));
      nue.push([i, lerp(N[i * 3], x / l, k), lerp(N[i * 3 + 1], yy / l, k), lerp(N[i * 3 + 2], z / l, k)]);
    }
  for (const [i, x, yy, z] of nue) {
    const l = Math.hypot(x, yy, z) || 1;
    N[i * 3] = x / l;
    N[i * 3 + 1] = yy / l;
    N[i * 3 + 2] = z / l;
  }
}
/**
 * La misma malla con menos triángulos: junta en uno los vértices de cada pieza que caen en la misma casilla de `h` metros. `pinta`: conserva
 * cantos y colores; sin ella, solo la forma. Los vértices nuevos van en la misma casilla al mismo sitio y con los mismos huesos: no se abren
 * rendijas. Devuelve los vértices que hay que añadir y sus triángulos, numerados desde `v0`.
 */
function aligera({ P, N, C, hue, pes, ext }, I, pieza, h, pinta, v0) {
  const cel = new Map(),
    gru = new Map(),
    nv = P.length / 3,
    de = new Int32Array(nv),
    dc = new Int32Array(nv),
    cs = [],
    gs = [];
  for (let v = 0, q = 0; v < nv; v++) {
    while (q + 1 < pieza.length && v >= pieza[q + 1]) q++;
    const i = v * 3,
      c = (x) => Math.floor(P[i + x] / h) + 512,
      /* la forma basta junta también lo que va pegado al mismo hueso: hebillas, correas y cuellos desaparecen dentro */
      k = (((pinta ? q : hue[v * 4]) * 1024 + c(0)) * 1024 + c(1)) * 1024 + c(2);
    let a = cel.get(k);
    if (a === undefined) (cel.set(k, (a = cs.length)), cs.push({ x: 0, y: 0, z: 0, n: 0, v }));
    const o = cs[a];
    o.x += P[i];
    o.y += P[i + 1];
    o.z += P[i + 2];
    o.n++;
    dc[v] = a;
    let s = a;
    if (pinta) {
      const m = [N[i], N[i + 1], N[i + 2]].map(Math.abs),
        e = m[0] > m[1] ? (m[0] > m[2] ? 0 : 2) : m[1] > m[2] ? 1 : 2,
        t = (x) => Math.min(5, Math.floor(Math.sqrt(C[i + x]) * 6));
      s = ((((a * 6 + e * 2 + (N[i + e] > 0 ? 1 : 0)) * 6 + t(0)) * 6 + t(1)) * 6 + t(2)) * 24 + ext[v * 4 + 1];
    }
    let g = gru.get(s);
    if (g === undefined) (gru.set(s, (g = gs.length)), gs.push({ a, v, N: [0, 0, 0], C: [0, 0, 0], x: 0, n: 0 }));
    const G = gs[g];
    for (let x = 0; x < 3; x++) ((G.N[x] += N[i + x]), (G.C[x] += C[i + x]));
    G.x += ext[v * 4];
    G.n++;
    de[v] = g;
  }
  const r = { P: [], N: [], C: [], hue: [], pes: [], ext: [], I: [] },
    ya = new Set();
  for (const g of gs) {
    const o = cs[g.a],
      l = Math.hypot(...g.N) || 1;
    r.P.push(o.x / o.n, o.y / o.n, o.z / o.n);
    r.N.push(...(Math.hypot(...g.N) < 1e-3 ? [0, 1, 0] : g.N.map((x) => x / l)));
    r.C.push(...g.C.map((x) => x / g.n));
    r.hue.push(...hue.subarray(o.v * 4, o.v * 4 + 4));
    r.pes.push(...pes.subarray(o.v * 4, o.v * 4 + 4));
    r.ext.push(Math.round(g.x / g.n), ext[g.v * 4 + 1], 0, 0);
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i],
      b = I[i + 1],
      c = I[i + 2];
    if (dc[a] === dc[b] || dc[b] === dc[c] || dc[a] === dc[c]) continue;
    if (!pinta) {
      /* dos capas que han quedado en el mismo sitio: con una basta */
      const m = Math.min(dc[a], dc[b], dc[c]),
        x = Math.max(dc[a], dc[b], dc[c]),
        k = (m * 32768 + dc[a] + dc[b] + dc[c] - m - x) * 32768 + x;
      if (ya.has(k)) continue;
      ya.add(k);
    }
    r.I.push(de[a] + v0, de[b] + v0, de[c] + v0);
  }
  return r;
}
/** Cuánto puede abrirse cada pierna antes de tocar la tela de los faldones: delante, detrás y a los lados, en radianes. */
function holgura(geo, gordo, cad) {
  geo.computeBoundingBox();
  const p = geo.attributes.position,
    /* a la altura de las rodillas; si el faldón es corto, en su borde */
    Y = Math.max(-0.44, geo.boundingBox.min.y * TOR),
    r = 0.085 * gordo,
    a = (m) => Math.atan2(Math.max(0, m - r), 0.44);
  let d = 0,
    t = 0,
    l = 0;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getY(i) * TOR - Y) > 0.09) continue;
    d = Math.max(d, p.getZ(i));
    t = Math.max(t, -p.getZ(i));
    l = Math.max(l, Math.abs(p.getX(i)));
  }
  return [a(d), a(t), a(l - 0.1 * cad)];
}
/**
 * Cose un cuerpo. `p`: sus piezas, { torso, cab, mi: [brazo, ante, muslo, espi, mano, bota] }; `F`: sus proporciones; `cuelga`: si lo de la
 * cabeza cuelga y llega tarde.
 */
function cose(p, F, cuelga) {
  const { o, tor, bra, mus } = reposo(F),
    g = F.g,
    raja = p.torso.userData.raja || 0.1,
    l = [],
    /* cada pieza: geometría, ancho, largo, hacia dónde cuelga, dónde va, de qué hueso toma el color y quién la mueve */
    pon = (geo, kx, ky, baja, en, col, de, tela) => l.push({ geo, kx, ky, baja, en, col, de, tela });
  pon(
    p.torso,
    1,
    tor,
    false,
    o[PEL],
    PEC,
    (x, y, z, r) => {
      const k = suave(-0.05, -0.3, y) * 0.92,
        t = suave(0.1, 0.86, y / tor),
        /* la hombrera sube con el brazo */
        h = suave(0.15, 0.32, Math.abs(x)) * suave(0.55, 0.85, y / tor) * 0.4,
        de = suave(-0.09, 0.09, z),
        /* con aberturas, cada paño va con su pierna */
        dr = suave(-raja, raja, x);
      r.push([PEL, (1 - t) * (1 - k)], [PEC, t * (1 - k) * (1 - h)], [BRA[x > 0 ? 1 : 0], t * (1 - k) * h]);
      for (let i = 0; i < 4; i++) r.push([FAL[i], k * (i < 2 ? de : 1 - de) * (i & 1 ? dr : 1 - dr)]);
    },
    (x, y) => suave(0.05, -0.95, y / tor),
  );
  const ca = F.cab;
  pon(
    p.cab,
    ca,
    ca,
    false,
    o[CAB],
    CAB,
    (x, y, z, r) => r.push([CAB, 1]),
    (x, y, z) => (cuelga ? 0.72 * suave(0.2, 0.42, Math.hypot(x, y - 0.04, z)) : 0),
  );
  const pares = [];
  for (const [i, k] of [0, 1].map((q) => [q, q ? 1 : -1])) {
    for (const [H, pz, L, gr, ext] of [
      [BRA[i], [0, 1, 4], bra, [g[0], g[1], g[4]], k > 0 && F.manco],
      [MUS[i], [2, 3, 5], mus, [g[2], g[3], g[5]], false],
    ]) {
      const a = H,
        b = H + 1,
        c = H + 2,
        m = Math.min(...L) * 0.38,
        brazo = H < 9,
        de = (x, y, z, r) => {
          const w = suave(-m, m, o[b][1] - y),
            f = suave(-0.055, 0.03, o[c][1] - y),
            /* el hombro no gira entero con el brazo */
            h = brazo ? 0.35 * suave(0.05, -0.02, o[a][1] - y) : 0;
          r.push([a, (1 - w) * (1 - h)], [PEC, (1 - w) * h], [b, w * (1 - f)], [c, w * f]);
        },
        n = l.length;
      pon(p.mi[pz[0]], gr[0], L[0], true, o[a], a, de);
      if (ext) continue;
      pon(p.mi[pz[1]], gr[1], L[1], true, o[b], b, de);
      pares.push([n, n + 1, o[b][1], m]);
      if (brazo)
        pon(p.mi[pz[2]], gr[2], gr[2], true, o[c], c, (x, y, z, r) => {
          const f = suave(-0.055, 0.03, o[c][1] - y);
          r.push([b, 1 - f], [c, f]);
        });
      else {
        const t = [o[c][0], o[c][1] + 0.094 * gr[2] - 0.072, o[c][2]];
        pon(p.mi[pz[2]], gr[2], gr[2], false, t, c, (x, y, z, r) => {
          const f = suave(0.07, -0.02, y - o[c][1]);
          r.push([b, 1 - f], [c, f]);
        });
      }
    }
  }
  let nv = 0,
    ni = 0;
  for (const q of l) {
    q.v = nv;
    nv += q.geo.attributes.position.count;
    ni += q.geo.index ? q.geo.index.count : q.geo.attributes.position.count;
  }
  const P = new Float32Array(nv * 3),
    N = new Float32Array(nv * 3),
    C = new Float32Array(nv * 3),
    hue = new Uint8Array(nv * 4),
    pes = new Uint8Array(nv * 4),
    ext = new Uint8Array(nv * 4),
    ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let t = 0;
  for (const q of l) {
    const { position: p, normal: n, color: c } = q.geo.attributes,
      s = q.baja ? -1 : 1;
    for (let i = 0; i < p.count; i++) {
      const v = q.v + i,
        x = p.getX(i) * q.kx,
        y = p.getY(i) * q.ky,
        z = p.getZ(i) * q.kx,
        a = n.getX(i) / q.kx,
        b = n.getY(i) / q.ky,
        d = n.getZ(i) / q.kx,
        h = 1 / (Math.hypot(a, b, d) || 1);
      P.set([q.en[0] + x, q.en[1] + s * y, q.en[2] + s * z], v * 3);
      N.set([a * h, s * b * h, s * d * h], v * 3);
      C.set([c.getX(i), c.getY(i), c.getZ(i)], v * 3);
      const r = [];
      q.de(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], r);
      const m = r.sort((a, b) => b[1] - a[1]).slice(0, 4),
        su = m.reduce((s, [, k]) => s + k, 0);
      /* tienen que sumar justo 255: los huesos llevan dentro el sitio en el mapa, y una milésima son diez centímetros */
      let que = 255;
      for (let k = m.length - 1; k >= 0; k--) {
        const w = k ? Math.round((m[k][1] / su) * 255) : que;
        hue[v * 4 + k] = m[k][0];
        pes[v * 4 + k] = w;
        que -= w;
      }
      ext[v * 4] = Math.round(255 * (q.tela?.(p.getX(i), p.getY(i) * q.ky, p.getZ(i)) || 0));
      ext[v * 4 + 1] = q.col;
    }
    const I = q.geo.index?.array;
    if (I) for (let i = 0; i < I.length; i++) ix[t++] = I[i] + q.v;
    else for (let i = 0; i < p.count; i++) ix[t++] = q.v + i;
  }
  const rango = (i) => [l[i].v, i + 1 < l.length ? l[i + 1].v : nv];
  for (const [a, b, y, m] of pares) suelda(P, N, rango(a), rango(b), y, m);
  /* tres detalles en la misma malla: el entero, el de jugar y el de la sombra. Se elige qué tramo de triángulos se dibuja */
  const M = { P, N, C, hue, pes, ext },
    pie = l.map((q) => q.v),
    me = aligera(M, ix, pie, DETALLE.medio, true, nv),
    ba = aligera(M, ix, pie, DETALLE.basto, false, nv + me.P.length / 3),
    une = (k, Q, n, norm) => {
      const t = new Q(M[k].length + me[k].length + ba[k].length);
      t.set(M[k]);
      t.set(me[k], M[k].length);
      t.set(ba[k], M[k].length + me[k].length);
      return new T.BufferAttribute(t, n, norm);
    },
    G = new T.BufferGeometry(),
    F32 = Float32Array,
    U8 = Uint8Array;
  G.setAttribute('position', une('P', F32, 3));
  G.setAttribute('normal', une('N', F32, 3));
  G.setAttribute('color', une('C', F32, 3));
  G.setAttribute('hue', une('hue', U8, 4));
  G.setAttribute('pes', une('pes', U8, 4, true));
  G.setAttribute('ext', une('ext', U8, 4));
  const ti = new (G.attributes.position.count > 65535 ? Uint32Array : Uint16Array)(ni + me.I.length + ba.I.length);
  ti.set(ix);
  ti.set(me.I, ni);
  ti.set(ba.I, ni + me.I.length);
  G.setIndex(new T.BufferAttribute(ti, 1));
  G.userData = {
    o,
    tor,
    bra,
    mus,
    cab: ca,
    g,
    hol: holgura(p.torso, g[2], F.cad),
    per: perfil(p.torso, tor),
    tramo: [
      [0, ni],
      [ni, me.I.length],
      [ni + me.I.length, ba.I.length],
    ],
  };
  return G;
}

const _X = v3(),
  _Y = v3(),
  _Z = v3(),
  _a = v3(),
  _b = v3(),
  _xp = v3(),
  _yp = v3(),
  _zp = v3(),
  _xc = v3(),
  _yc = v3(),
  _zc = v3(),
  _x1 = v3(),
  _d1 = v3(),
  _d2 = v3(),
  _r = v3(),
  ARRIBA = v3(0, 1, 0);
/** Gira `v` lo justo para llevar `a` hasta `b`, los dos de largo 1. Así un hueso no se retuerce al moverse. */
const lleva = (v, a, b, o) => {
  _b.crossVectors(a, b);
  const d = a.dot(b),
    k = 1 / Math.max(1 + d, 0.02),
    e = _b.dot(v);
  /* v·cos + (eje × v) + eje (eje · v) / (1 + cos) */
  const x = v.x * d + _b.y * v.z - _b.z * v.y + _b.x * e * k,
    y = v.y * d + _b.z * v.x - _b.x * v.z + _b.y * e * k,
    z = v.z * d + _b.x * v.y - _b.y * v.x + _b.z * e * k;
  return o.set(x, y, z);
};
/** `x` lo más parecido posible, pero a escuadra con `y`. */
const escuadra = (x, y) => {
  x.addScaledVector(y, -x.dot(y));
  if (x.lengthSq() < 1e-5) x.set(y.y, -y.x, 0.01).addScaledVector(y, -(y.y * y.x - y.x * y.y + 0.01 * y.z));
  return x.normalize();
};
/** Hacia dónde cuelga cada brazo y cada pierna cuando no se retuerce nada: abajo, algo delante y algo fuera. El punto malo queda detrás de la nuca. */
const REF = [v3(-0.35, -0.75, 0.55).normalize(), v3(0.35, -0.75, 0.55).normalize(), v3(0, -0.9, 0.44).normalize()],
  ABAJO = v3(0, -1, 0),
  /* el lado de cada uno, tal que colgando recto coincida con el del cuerpo */
  LADO = REF.map((r) => lleva(v3(1, 0, 0), ABAJO, r, v3()));

/** Lo que se dibuja de una vez: los cuerpos de un tipo. */
class Banda {
  constructor(w, g, mat, n, silu) {
    const l = Array.from({ length: TURNOS }, () => {
      const q = new T.InstancedBufferGeometry();
      q.index = g.index;
      Object.assign(q.attributes, g.attributes);
      q.setAttribute('fil', new T.InstancedBufferAttribute(new Float32Array(n), 1));
      q.instanceCount = 0;
      return { g: q };
    });
    this.g = g;
    this.N = n;
    this.n = 0;
    this.m = new T.Mesh(l[0].g, mat);
    this.m.customDepthMaterial = SOMBRA_PIEL;
    this.m.frustumCulled = this.m.matrixAutoUpdate = false;
    this.m.castShadow = this.m.receiveShadow = true;
    this.m.userData.comun = true;
    /* la sombra, con la forma basta: no se nota, y son la mitad de los triángulos de un combate */
    const [, , ba] = g.userData.tramo;
    let r0 = null;
    this.m.onBeforeShadow = (r, o, c, sc, q) => ((r0 = q.drawRange), (q.drawRange = { start: ba[0], count: ba[1] }));
    this.m.onAfterShadow = (r, o, c, sc, q) => (q.drawRange = r0);
    this.tu = new Turnos(this.m, l);
    w.esc.add(this.m);
    this.mia = silu === siluMia;
    if (this.mia) this.m.renderOrder = DELANTE;
    /* quien queda tapado, a rayas: por una pared o, si es quien se juega, también por quien tenga delante */
    this.s = new T.Mesh(l[0].g, silu);
    this.s.frustumCulled = this.s.matrixAutoUpdate = this.s.visible = false;
    this.s.renderOrder = 8;
    this.s.userData.comun = true;
    const sg = (this.sg = l.map(({ g: q }) => {
      const k = new T.InstancedBufferGeometry();
      k.index = q.index;
      Object.assign(k.attributes, q.attributes);
      k.setDrawRange(...ba);
      return k;
    }));
    /* los datos son de la otra malla: aquí solo se suelta la ficha */
    this.s.userData.turnos = {
      fin() {
        for (const k of sg) {
          k.index = null;
          k.attributes = {};
          k.dispose();
        }
      },
    };
    w.esc.add(this.s);
  }
  z() {
    this.n = 0;
    this.vivos = null;
    this.tu.pasa();
  }
  /** `d`: con qué detalle, 0 el entero y 1 el de jugar. */
  f(d) {
    const q = this.tu.t.g,
      a = q.attributes.fil;
    q.setDrawRange(...this.g.userData.tramo[d]);
    this.m.visible = this.n > 0;
    q.instanceCount = this.n;
    if (this.n) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.n);
      a.needsUpdate = true;
    }
    if (this.mia) this.vivos = 1;
    const k = (this.s.geometry = this.sg[this.tu.i]);
    k.instanceCount = Math.min(this.vivos ?? 0, this.n);
    this.s.visible = k.instanceCount > 0;
  }
}

class Piel {
  /** `n`: cuerpos a la vez, contando rastros. */
  constructor(w, n) {
    this.w = w;
    this.N = n;
    this.b = {};
    this.i = 0;
    this.f0 = 0;
    this.tx = Array.from({ length: TURNOS }, () => {
      const t = new T.DataTexture(new Float32Array(ANCHO * 4 * n), ANCHO, n, T.RGBAFormat, T.FloatType);
      t.needsUpdate = true;
      return t;
    });
    HUESOS_T.value = this.tx[0];
    /* se va con el nivel */
    (w.sueltan ??= []).push(this);
  }
  /** Trae la malla de un tipo, ya cosida. */
  trae(tipo, g, jug, n) {
    this.b[tipo] ??= new Banda(this.w, g, jug ? MAT.pielJ : MAT.piel, n, jug ? siluMia : siluPiel);
  }
  z() {
    this.i = (this.i + 1) % TURNOS;
    HUESOS_T.value = this.tx[this.i];
    this.f0 = 0;
    this.cer = 1e6;
    for (const k in this.b) this.b[k].z();
  }
  corta() {
    for (const k in this.b) this.b[k].vivos = this.b[k].n;
  }
  f() {
    if (this.f0) this.tx[this.i].needsUpdate = true;
    /* píxeles que ocupa un metro del que está más cerca: si no se van a ver, los triángulos sobran */
    const px = (FX.alto * cam.projectionMatrix.elements[5]) / (2 * Math.max(0.1, Math.sqrt(this.cer)));
    for (const k in this.b) this.b[k].f(px < DETALLE.px ? 1 : 0);
  }
  fin() {
    for (const t of this.tx) t.dispose();
  }
  /** Apunta un hueso: ejes y tamaños, dónde está en el mundo y dónde estaba en reposo. `s`: −1, si en reposo cuelga. */
  hueso(h, X, kx, Y, ky, Z, kz, p, o, s, c) {
    const d = this.d,
      i = this.fi + h * 16,
      a = X.x * kx,
      b = s * Y.x * ky,
      e = s * Z.x * kz,
      f = X.y * kx,
      g = s * Y.y * ky,
      k = s * Z.y * kz,
      l = X.z * kx,
      m = s * Y.z * ky,
      n = s * Z.z * kz;
    d[i] = a;
    d[i + 1] = b;
    d[i + 2] = e;
    d[i + 3] = p.x - a * o[0] - b * o[1] - e * o[2];
    d[i + 4] = f;
    d[i + 5] = g;
    d[i + 6] = k;
    d[i + 7] = p.y - f * o[0] - g * o[1] - k * o[2];
    d[i + 8] = l;
    d[i + 9] = m;
    d[i + 10] = n;
    d[i + 11] = p.z - l * o[0] - m * o[1] - n * o[2];
    d[i + 12] = c.r;
    d[i + 13] = c.g;
    d[i + 14] = c.b;
  }
  /**
   * Un cuerpo. `j`: sus articulaciones tal como se dibujan; `q`: lo demás que hace falta: `s` tamaño, `gk` gordura, `gt` la del tronco, `la` lo que
   * se queda atrás la ropa, `cab` [x, y, z, tamaño] de la cabeza, `col` seis colores y el del traje, `plano` si va de un solo color.
   */
  pon(c, j, q) {
    const B = this.b[c.tipo];
    if (B.n >= B.N || this.f0 >= this.N) return;
    this.cer = Math.min(this.cer, cam.position.distanceToSquared(j[0]));
    const { o, tor, bra, mus, cab, hol } = B.g.userData,
      { s, gk, gt, col, tin, rag } = q,
      es = q.estilo,
      F = c.f;
    this.fi = this.f0 * ANCHO * 4;
    const d = (this.d = this.tx[this.i].image.data);
    B.tu.t.g.attributes.fil.array[B.n++] = this.f0++;
    /* ── tronco: abajo manda la cadera y arriba, los hombros ── */
    const lt = _a.subVectors(j[1], j[0]).length() || 0.01;
    _yp.copy(_a).multiplyScalar(1 / lt);
    _yc.copy(_yp);
    if (!rag) {
      _r.subVectors(j[2], j[1]).normalize();
      _yc.lerp(_r, 0.16).normalize();
      _yp.lerp(ARRIBA, c.rueda ? 0 : 0.34).normalize();
    }
    _xp.subVectors(j[12], j[9]).normalize();
    /* las caderas están tan juntas que un palmo de una a otra las gira media vuelta: la pelvis acompaña solo a medias */
    const an = !rag && !q.plano && c.peso?.an;
    if (!rag && !c.rueda) {
      const a = c.yaw + (an ? an.gp : 0);
      _xp.x += 0.8 * Math.cos(a);
      _xp.z -= 0.8 * Math.sin(a);
    }
    escuadra(_xp, _yp);
    escuadra(_xc.subVectors(j[6], j[3]), _yc);
    _zp.crossVectors(_xp, _yp);
    _zc.crossVectors(_xc, _yc);
    const kt = lt / tor;
    this.hueso(PEL, _xp, gt, _yp, kt, _zp, gt, j[0], o[PEL], 1, tin);
    this.hueso(PEC, _xc, gt, _yc, kt, _zc, gt, j[1], o[PEC], 1, tin);
    const [cx, cy, cz, kc] = q.cab;
    this.hueso(CAB, cx, kc.x / cab, cy, kc.y / cab, cz, kc.z / cab, j[2], o[CAB], 1, tin);
    /* ── brazos y piernas ── */
    for (let k = 0; k < 4; k++) {
      const pierna = k > 1,
        i = pierna ? MUS[k - 2] : BRA[k],
        L = pierna ? mus : bra,
        R = REF[pierna ? 2 : k],
        W = LADO[pierna ? 2 : k],
        X = pierna ? _xp : _xc,
        Y = pierna ? _yp : _yc,
        Z = pierna ? _zp : _zc;
      const l1 = _d1.subVectors(j[i + 1], j[i]).length() || 0.01,
        l2 = _d2.subVectors(j[i + 2], j[i + 1]).length() || 0.01;
      _d1.multiplyScalar(1 / l1);
      _d2.multiplyScalar(1 / l2);
      _r.copy(X).multiplyScalar(R.x).addScaledVector(Y, R.y).addScaledVector(Z, R.z);
      _a.copy(X).multiplyScalar(W.x).addScaledVector(Y, W.y).addScaledVector(Z, W.z);
      escuadra(lleva(_a, _r, _d1, _x1), _d1);
      _Z.crossVectors(_x1, _d1);
      this.hueso(i, _x1, gk, _d1, l1 / L[0], _Z, gk, j[i], o[i], -1, col[pierna ? 2 : 0]);
      escuadra(lleva(_x1, _d1, _d2, _X), _d2);
      _Z.crossVectors(_X, _d2);
      this.hueso(i + 1, _X, gk, _d2, l2 / L[1], _Z, gk, j[i + 1], o[i + 1], -1, col[pierna ? 3 : 1]);
      if (!pierna) {
        const dm = !rag && c.dm?.[k],
          m = s * es.mano;
        if (dm) {
          escuadra(lleva(_X, _d2, dm, _a), dm);
          _Z.crossVectors(_a, dm);
          this.hueso(i + 2, _a, m, dm, m, _Z, m, j[i + 2], o[i + 2], -1, col[4]);
        } else this.hueso(i + 2, _X, m, _d2, m, _Z, m, j[i + 2], o[i + 2], -1, col[4]);
        continue;
      }
      /* en el suelo la suela va plana y la punta algo hacia fuera; en el aire, el pie sigue a la espinilla */
      const la = k > 2 ? 1 : -1,
        sb = s * es.pie * (la > 0 && c.bota ? 1 + 0.32 * c.bota : 1),
        dp = !rag && (c.dp?.[k - 2] || (an?.pies && !(la > 0 && c.bota > 0.02) && an.pie[k - 2])),
        pisa = rag || (dp && !an) ? 0 : 0.8 * (1 - clamp((j[i + 2].y - c.p.y - 0.09 * s) / (0.34 * s), 0, 1));
      if (dp) _Y.copy(dp);
      else _Y.copy(_d2).negate().lerp(ARRIBA, pisa).normalize();
      _a.set(-_xp.z, 0, _xp.x)
        .multiplyScalar(la * 0.24 * pisa)
        .add(_xp);
      escuadra(_a, _Y);
      _Z.crossVectors(_a, _Y);
      _b.copy(j[i + 2]).addScaledVector(_Y, 0.094 * F.g[5] * sb - 0.072 * s);
      const t = o[i + 2];
      _T[0] = t[0];
      _T[1] = t[1] + 0.094 * F.g[5] - 0.072;
      _T[2] = t[2];
      this.hueso(i + 2, _a, sb, _Y, sb, _Z, sb, _b, _T, 1, col[5]);
      /* cuánto va la pierna hacia delante, hacia atrás y hacia fuera */
      const y = -_d1.dot(_yp),
        fw = Math.atan2(_d1.dot(_zp), Math.max(0.05, y)),
        fs = Math.atan2(_d2.dot(_zp), Math.max(0.05, -_d2.dot(_yp)));
      PASO[k - 2] = Math.max(0, fw - hol[0]);
      PASO[k] = Math.min(0, Math.min(fw, fs * 0.6) + hol[1]);
      PASO[k + 2] = la * Math.max(0, la * Math.atan2(_d1.dot(_xp), Math.max(0.2, y)) - hol[2]);
    }
    /* ── faldones: la pierna los empuja y llegan tarde ── */
    const fa = (c.fal ??= { a: PASO.slice(), v: new Float32Array(6), t: TI.value }),
      dt = Math.min(0.033, TI.value - fa.t);
    fa.t = TI.value;
    if (dt > 0)
      for (let i = 0; i < 6; i++) {
        fa.v[i] = (fa.v[i] + (PASO[i] - fa.a[i]) * 260 * dt) * Math.exp(-17 * dt);
        fa.a[i] += fa.v[i] * dt;
        /* nunca por dentro de la pierna */
        if (i < 2) fa.a[i] = Math.max(fa.a[i], PASO[i] * 0.9);
        else if (i < 4) fa.a[i] = Math.min(fa.a[i], PASO[i] * 0.9);
      }
    for (let i = 0; i < 4; i++) {
      const a = fa.a[i],
        b = fa.a[4 + (i & 1)],
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b);
      /* gira la cadera: `a` hacia delante y `b` hacia el lado */
      _Y.copy(_yp).multiplyScalar(ca).addScaledVector(_zp, -sa);
      _Z.copy(_zp).multiplyScalar(ca).addScaledVector(_yp, sa);
      _X.copy(_xp).multiplyScalar(cb).addScaledVector(_Y, sb);
      _Y.multiplyScalar(cb).addScaledVector(_xp, -sb);
      /* desde la altura de la cadera, pero en medio: así delantero y trasero se separan de los muslos a la vez */
      this.hueso(FAL[i], _X, gt, _Y, kt, _Z, gt, j[0], o[PEL], 1, tin);
    }
    /* lo que va suelto, en los huecos de los colores */
    const e = this.fi + 15;
    d[e] = q.la.x * s;
    d[e + 16] = q.la.y * s * 0.5;
    d[e + 32] = q.la.z * s;
    d[e + 48] = q.plano ? 1 : 0;
    d[e + 64] = q.apaga || 0;
  }
}
const _T = [0, 0, 0],
  PASO = [0, 0, 0, 0, 0, 0];

export { NH, Piel, cose, reposo };
