/** Personajes hechos de piezas instanciadas sobre 15 articulaciones. Aquí solo se dibuja; el movimiento está en cuerpo.js. */
import * as T from 'three';
import { TURNOS, Turnos, gemela, sube } from './turnos.js';
import { OP, G, TAU, v3 } from '../nucleo/util.js';
import { CAJA, CIL, ESF, M4 } from '../mundo/geo.js';
import { ARMAS, CABEZAS, FORMAS, TORSOS, TRAJE, junta, pinta } from './trajes.js';
import { SIN_VISOR } from './trajes-especiales.js';
import { MAT, brilla, siluM } from '../mundo/materiales.js';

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
  _k = new T.Color();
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
function piezas() {
  if (PZ.ojos) return;
  PZ.torso = {};
  PZ.cab = {};
  PZ.gorro = {};
  for (const k in TORSOS) {
    PZ.torso[k] = TORSOS[k]();
    PZ.cab[k] = CABEZAS[k]();
  }
  PZ.ojos = junta([
    [CIL(0.047, 0.047, 0.02, 10), M4(-0.066, 0.02, 0.153, 0, Math.PI / 2)],
    [CIL(0.047, 0.047, 0.02, 10), M4(0.066, 0.02, 0.153, 0, Math.PI / 2)],
  ]);
  const miem = (a, b) => {
    const p = [
      [0, -0.06],
      [a * 0.9, -0.03],
      [a, 0.12],
      [b * 1.05, 0.7],
      [b, 1],
      [b * 0.6, 1.05],
      [0, 1.06],
    ].map((q) => new T.Vector2(...q));
    return pinta(new T.LatheGeometry(p, 8), () => '#fff');
  };
  PZ.brazo = miem(0.105, 0.082);
  PZ.ante = miem(0.083, 0.066);
  PZ.muslo = miem(0.125, 0.098);
  PZ.espi = miem(0.1, 0.09);
  PZ.mano = pinta(ESF(0.078, 8, 6), () => '#fff');
  PZ.bota = junta([
    [CAJA(0.14, 0.11, 0.3, 0.03), M4(0, -0.02, 0.06)],
    [CIL(0.085, 0.08, 0.16, 8), M4(0, 0.08, -0.02)],
  ]);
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
  PZ.brasa = pinta(new T.IcosahedronGeometry(0.11, 1), () => '#fff');
  PZ.bola = pinta(new T.IcosahedronGeometry(0.1, 1), () => '#fff');
}
/** Colores ya leídos: descifrar un '#fff' por pieza y fotograma sale caro. */
const TINTES = {};
/** Un tipo de pieza repetido. En cada fotograma: `z` para vaciar, `put` por cada una y `f` para acabar. */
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
class Tropa {
  /** `nj`: cuántos cuerpos como el de Cardo, contando sus sombras. */
  constructor(w, n = 26, nj = 8) {
    piezas();
    this.w = w;
    this.n = n;
    const M = MAT.malo,
      B = (g, k, m = M, s) => new Tanda(w, g, m, k, s);
    this.t = {
      torsoJ: B(PZ.torso.cardo, nj, MAT.jug),
      cabJ: B((PZ.gorro[OP.gorro || 'rojo'] ??= CABEZAS.cardo(OP.gorro)), nj, MAT.jugL),
      brazo: B(PZ.brazo, n * 2),
      ante: B(PZ.ante, n * 2),
      muslo: B(PZ.muslo, n * 2),
      espi: B(PZ.espi, n * 2),
      mano: B(PZ.mano, n * 2),
      bota: B(PZ.bota, n * 2, MAT.maloL),
      brazoJ: B(PZ.brazo, nj * 2, MAT.jug),
      anteJ: B(PZ.ante, nj * 2, MAT.jug),
      musloJ: B(PZ.muslo, nj * 2, MAT.jug),
      espiJ: B(PZ.espi, nj * 2, MAT.jug),
      manoJ: B(PZ.mano, nj * 2, MAT.jug),
      botaJ: B(PZ.bota, nj * 2, MAT.jugL),
      baston: B(PZ.baston, 60, MAT.jugL),
    };
    for (const k in PZ.arma) this.t[k] = B(PZ.arma[k], k === 'lanza' ? n + 10 : n, MAT.arma);
    const ves = ['brazo', 'ante', 'muslo', 'espi'];
    for (const k in PZ.torso)
      if (k !== 'cardo') {
        this.t['torso-' + k] = B(PZ.torso[k], n);
        this.t['cab-' + k] = B(PZ.cab[k], n, MAT.maloL);
        ves.push('torso-' + k, 'cab-' + k);
      }
    const L = () => brilla('#fff', { vertexColors: true });
    for (const k of ves) {
      const o = this.t[k].m,
        s = new T.InstancedMesh(o.geometry, siluM, o.count);
      s.instanceMatrix = o.instanceMatrix;
      s.frustumCulled = false;
      s.renderOrder = 8;
      s.userData.comun = true;
      w.esc.add(s);
      (this.silu ??= []).push([s, o]);
    }
    this.t.ojos = B(PZ.ojos, n, L(), false);
    this.t.boca = B(PZ.boca, n + 10, L(), false);
    this.t.brasa = B(PZ.brasa, 60, L(), false);
    this.t.bola = B(PZ.bola, 40, MAT.liso);
  }
  z() {
    for (const k in this.t) this.t[k].z();
  }
  f() {
    for (const k in this.t) this.t[k].f();
    for (const [s, o] of this.silu) {
      s.geometry = o.geometry;
      s.instanceMatrix = o.instanceMatrix;
      s.count = o.count;
      s.visible = o.visible;
    }
  }
  /* dibuja un cuerpo a partir de sus 15 puntos */
  dibuja(c) {
    const j = c.jv || c.j,
      J = c.jug,
      X = J ? 'J' : '',
      t = this.t,
      s = c.esc,
      rx = _c.subVectors(j[6], j[3]).clone(),
      gk = s * (G.estilo?.gordo || 1),
      F = c.f,
      P = F.col,
      G2 = F.g,
      tr = TRAJE[c.tipo];
    if (rx.lengthSq() < 1e-4) rx.set(1, 0, 0);
    rx.normalize();
    t[J ? 'torsoJ' : 'torso-' + tr].put(entre(j[0], j[1], rx, gk, gk), c.tinte || '#fff');
    /* cabeza orientada por la mirada */
    if (c.rag) {
      _y.subVectors(j[2], j[1]).normalize();
      _x.copy(rx).addScaledVector(_y, -rx.dot(_y)).normalize();
      _z.crossVectors(_x, _y);
    } else {
      const a = c.yaw + c.giraC,
        p = c.pitch * 0.7;
      _z.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
      _x.set(Math.cos(a), 0, -Math.sin(a));
      _y.crossVectors(_z, _x);
    }
    const ce = s * F.cab * (G.estilo?.cabeza || 1);
    _m.makeBasis(_x.multiplyScalar(ce), _y.multiplyScalar(ce), _z.multiplyScalar(ce)).setPosition(j[2]);
    t[J ? 'cabJ' : 'cab-' + tr].put(_m, c.tinte || '#fff');
    if (!J && !c.rag && !SIN_VISOR.has(c.tipo)) t.ojos.put(_m, c.ojo);
    for (const [a, b, d] of [
      [3, 4, 5],
      [6, 7, 8],
    ]) {
      t['brazo' + X].put(entre(j[a], j[b], rx, gk * G2[0], gk * G2[0]), P[0]);
      t['ante' + X].put(entre(j[b], j[d], rx, gk * G2[1], gk * G2[1]), P[1]);
      _m.makeScale(s * G2[4], s * G2[4], s * G2[4]).setPosition(j[d]);
      t['mano' + X].put(_m, P[4]);
    }
    for (const [a, b, d] of [
      [9, 10, 11],
      [12, 13, 14],
    ]) {
      t['muslo' + X].put(entre(j[a], j[b], rx, gk * G2[2], gk * G2[2]), P[2]);
      t['espi' + X].put(entre(j[b], j[d], rx, gk * G2[3], gk * G2[3]), P[3]);
      const sb = s * G2[5];
      _y.subVectors(j[b], j[d]).normalize();
      _x.copy(rx).addScaledVector(_y, -rx.dot(_y)).normalize();
      _z.crossVectors(_x, _y);
      _m.makeBasis(_x.multiplyScalar(sb), _y.multiplyScalar(sb), _z.multiplyScalar(sb)).setPosition(j[d]);
      t['bota' + X].put(_m, P[5]);
    }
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
        _y.crossVectors(_z, _x);
        _m.makeBasis(_x.multiplyScalar(s), _y.multiplyScalar(s), _z.multiplyScalar(s)).setPosition(A.x, A.y + 0.05, A.z);
        t[c.arma].put(_m, '#fff');
        if (c.arma === 'lanza') t.boca.put(_m, c.boca || '#401004');
        else if (c.arma === 'tubo') t.boca.put(_m.scale(_x.set(2.2, 2.2, 1.01)), c.boca || '#401004');
      }
    }
  }
}

export { HUESOS, Tanda, Tropa, _a, _b, _c, _k, _m, _m2, _q, _x, _y, _z, entre, piezas, pinta };
