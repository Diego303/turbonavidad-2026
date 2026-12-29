/** Personajes hechos de piezas instanciadas sobre 15 articulaciones. Aquí solo se dibuja; el movimiento está en cuerpo.js. */
import * as T from 'three';
import { G, TAU, v3 } from '../nucleo/util.js';
import { CAJA, CIL, ESF, Lote, M4 } from '../mundo/geo.js';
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
const pinta = (g, f) => {
  if (g.index) g = g.toNonIndexed();
  const P = g.attributes.position,
    c = [],
    k = new T.Color();
  for (let i = 0; i < P.count; i++) {
    k.set(f(P.getX(i), P.getY(i), P.getZ(i)));
    c.push(k.r, k.g, k.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
};
const junta = (l) => {
  const L = new Lote();
  for (const [g, m, c] of l) L.add(g, m || M4(), c || '#fff');
  return L.geo();
};
/* mallas */
const PZ = {};
function piezas() {
  if (PZ.torsoM) return;
  const abrigo = (cin, fal) => {
    const p = [
      [0.0, -0.42],
      [0.3, -0.42],
      [0.27, -0.2],
      [0.235, 0.05],
      [0.25, 0.4],
      [0.285, 0.78],
      [0.235, 1.0],
      [0.12, 1.12],
      [0, 1.16],
    ].map((q) => new T.Vector2(q[0], q[1]));
    const g = new T.LatheGeometry(p, 14);
    g.scale(1, 1, 0.72);
    return pinta(g, (x, y, z) =>
      y > -0.01 && y < 0.1 ? cin : z > 0.12 && Math.abs(x) < 0.035 && y > 0.05 ? cin : y < -0.36 ? fal : '#ffffff',
    );
  };
  PZ.torsoM = junta([
    [abrigo('#1a1a1e', '#8c8c92')],
    [CAJA(0.13, 0.14, 0.08, 0.02), M4(-0.13, 0.42, 0.17), '#777a80'],
    [CAJA(0.13, 0.14, 0.08, 0.02), M4(0.13, 0.42, 0.17), '#777a80'],
    [CAJA(0.34, 0.42, 0.2, 0.05), M4(0, 0.5, -0.24), '#5a5550'],
    [CIL(0.05, 0.05, 0.36, 8), M4(0.2, 0.5, -0.26), '#8d5a30'],
  ]);
  PZ.torsoJ = junta([
    [abrigo('#3a2417', '#e9e6e0')],
    [CAJA(0.4, 0.3, 0.1, 0.03), M4(0, 0.5, 0.13), '#4a4f45'],
    [CAJA(0.1, 0.13, 0.07, 0.02), M4(-0.13, 0.44, 0.2), '#5d6355'],
    [CAJA(0.1, 0.13, 0.07, 0.02), M4(0, 0.44, 0.21), '#5d6355'],
    [CAJA(0.1, 0.13, 0.07, 0.02), M4(0.13, 0.44, 0.2), '#5d6355'],
    [CAJA(0.09, 0.07, 0.04, 0.01), M4(0, 0.02, 0.2), '#d8b25a'],
    [CIL(0.028, 0.028, 0.5, 6), M4(-0.06, 0.55, -0.2, 0, 0, 0.5), '#efe9e0'],
    [CIL(0.028, 0.028, 0.5, 6), M4(0.04, 0.55, -0.21, 0, 0, 0.5), '#c8202c'],
    [new T.TorusGeometry(0.15, 0.085, 8, 16), M4(0, 1.05, 0.01, 0, Math.PI / 2), '#b3121f'],
    [CAJA(0.11, 0.42, 0.05, 0.02), M4(0.1, 0.74, -0.2, 0, 0.12, 0.1), '#b3121f'],
  ]);
  /* máscara de gas y casco */
  PZ.cabM = junta([
    [ESF(0.15, 14, 10), M4(0, 0.0, 0), '#26262b'],
    [new T.SphereGeometry(0.185, 14, 8, 0, TAU, 0, 1.65), M4(0, 0.03, -0.01), '#ffffff'],
    [new T.TorusGeometry(0.18, 0.022, 6, 16), M4(0, 0.03, -0.01, 0, Math.PI / 2), '#8a8a90'],
    [CIL(0.055, 0.07, 0.12, 10), M4(0, -0.07, 0.16, 0, Math.PI / 2), '#34343a'],
    [CIL(0.05, 0.05, 0.1, 10), M4(-0.1, -0.08, 0.13, -0.7, Math.PI / 2), '#4b4f45'],
    [new T.TorusGeometry(0.05, 0.014, 6, 12), M4(-0.063, 0.03, 0.135), '#6a6a70'],
    [new T.TorusGeometry(0.05, 0.014, 6, 12), M4(0.063, 0.03, 0.135), '#6a6a70'],
    [new T.ConeGeometry(0.045, 0.2, 6), M4(-0.13, 0.2, 0, 0, 0, 0.45), '#d9d0c0'],
    [new T.ConeGeometry(0.045, 0.2, 6), M4(0.13, 0.2, 0, 0, 0, -0.45), '#d9d0c0'],
  ]);
  PZ.ojos = junta([
    [CIL(0.038, 0.038, 0.02, 10), M4(-0.063, 0.03, 0.142, 0, Math.PI / 2)],
    [CIL(0.038, 0.038, 0.02, 10), M4(0.063, 0.03, 0.142, 0, Math.PI / 2)],
  ]);
  /* duende: gorro con caída, barba canosa, orejas, cicatriz */
  const gorro = [];
  let gx = 0,
    gy = 0.09,
    gz = -0.02;
  for (let i = 0; i < 6; i++) {
    const r0 = 0.175 * (1 - i / 6.6),
      r1 = 0.175 * (1 - (i + 1) / 6.6);
    gorro.push([CIL(r1, r0, 0.1, 10), M4(gx, gy, gz, 0, -0.16 * i - 0.1, 0), '#8f0f1a']);
    gy += 0.085 * Math.cos(0.17 * i);
    gz -= 0.09 * Math.sin(0.17 * i + 0.12);
  }
  gorro.push([ESF(0.048, 8, 6), M4(gx, gy - 0.03, gz - 0.02), '#efe9e0']);
  PZ.cabJ = junta([
    [ESF(0.14, 14, 12), M4(0, 0, 0.01), '#c98d6c'],
    ...gorro,
    [new T.TorusGeometry(0.155, 0.04, 7, 16), M4(0, 0.07, 0, 0, Math.PI / 2 + 0.1), '#ece6dc'],
    [ESF(0.033, 8, 6), M4(0, -0.01, 0.155), '#b9684e'],
    [new T.ConeGeometry(0.05, 0.19, 5), M4(-0.17, 0.0, -0.01, 0, 0, 1.25), '#c98d6c'],
    [new T.ConeGeometry(0.05, 0.19, 5), M4(0.17, 0.0, -0.01, 0, 0, -1.25), '#c98d6c'],
    [new T.ConeGeometry(0.135, 0.34, 9), M4(0, -0.17, 0.09, 0, Math.PI - 0.2), '#8f8a84'],
    [ESF(0.13, 10, 8), M4(0, -0.07, 0.045), '#a8a29b'],
    [ESF(0.1, 9, 7), M4(0, -0.075, 0.09, 0, 0, 0, 1.15, 0.7, 0.7), '#a8a29b'],
    [CAJA(0.085, 0.02, 0.03, 0.005), M4(-0.055, 0.045, 0.135, 0, 0, -0.18), '#7a746e'],
    [CAJA(0.085, 0.02, 0.03, 0.005), M4(0.055, 0.045, 0.135, 0, 0, 0.18), '#7a746e'],
    [ESF(0.014, 6, 5), M4(-0.052, 0.018, 0.138), '#101014'],
    [ESF(0.014, 6, 5), M4(0.052, 0.018, 0.138), '#101014'],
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
  PZ.lanza = junta([
    [CIL(0.045, 0.05, 0.78, 9), M4(0, 0, 0.12, 0, Math.PI / 2), '#3b3b42'],
    [CIL(0.075, 0.055, 0.14, 9), M4(0, 0, 0.52, 0, Math.PI / 2), '#55555e'],
    [CAJA(0.07, 0.16, 0.09, 0.015), M4(0, -0.11, -0.02, 0, 0.25), '#4a2c1a'],
    [CAJA(0.06, 0.12, 0.26, 0.015), M4(0, -0.03, -0.32), '#4a2c1a'],
    [CIL(0.085, 0.085, 0.15, 10), M4(0, 0.0, -0.08, 0, 0, Math.PI / 2), '#6b2a16'],
  ]);
  PZ.boca = pinta(
    CIL(0.05, 0.05, 0.02, 9)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.595),
    () => '#fff',
  );
  PZ.pala = junta([
    [CIL(0.022, 0.022, 1.15, 7), M4(0, 0, 0.2, 0, Math.PI / 2), '#5a3a22'],
    [CAJA(0.24, 0.03, 0.3, 0.01), M4(0, 0, 0.88), '#8b9097'],
  ]);
  PZ.brasa = pinta(new T.IcosahedronGeometry(0.11, 1), () => '#fff');
  PZ.bola = pinta(new T.IcosahedronGeometry(0.1, 1), () => '#fff');
}
class Tanda {
  constructor(w, g, m, n, som = true) {
    this.m = new T.InstancedMesh(g, m, n);
    this.m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.m.setColorAt(0, _k.set('#fff'));
    this.m.frustumCulled = false;
    this.m.castShadow = som;
    this.m.receiveShadow = som;
    this.n = 0;
    this.N = n;
    this.m.geometry === g && (this.m.userData.comun = true);
    w.esc.add(this.m);
  }
  z() {
    this.n = 0;
  }
  put(m, c) {
    if (this.n >= this.N) return;
    this.m.setMatrixAt(this.n, m);
    this.m.setColorAt(this.n, c.isColor ? c : _k.set(c));
    this.n++;
  }
  f() {
    this.m.count = this.n;
    this.m.instanceMatrix.needsUpdate = true;
    this.m.instanceColor.needsUpdate = true;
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
  constructor(w, n = 26) {
    piezas();
    this.w = w;
    const M = MAT.malo,
      B = (g, k, m = M, s) => new Tanda(w, g, m, k, s);
    this.t = {
      torsoM: B(PZ.torsoM, n),
      torsoJ: B(PZ.torsoJ, 8, MAT.jug),
      cabM: B(PZ.cabM, n, MAT.maloL),
      cabJ: B(PZ.cabJ, 8, MAT.jugL),
      brazo: B(PZ.brazo, n * 2),
      ante: B(PZ.ante, n * 2),
      muslo: B(PZ.muslo, n * 2),
      espi: B(PZ.espi, n * 2),
      mano: B(PZ.mano, n * 2),
      bota: B(PZ.bota, n * 2, MAT.maloL),
      brazoJ: B(PZ.brazo, 16, MAT.jug),
      anteJ: B(PZ.ante, 16, MAT.jug),
      musloJ: B(PZ.muslo, 16, MAT.jug),
      espiJ: B(PZ.espi, 16, MAT.jug),
      manoJ: B(PZ.mano, 16, MAT.jug),
      botaJ: B(PZ.bota, 16, MAT.jugL),
      baston: B(PZ.baston, 60, MAT.jugL),
      lanza: B(PZ.lanza, n + 10, MAT.metal),
      pala: B(PZ.pala, n, MAT.metal),
    };
    const L = () => brilla('#fff', { vertexColors: true });
    for (const k of ['torsoM', 'cabM', 'brazo', 'ante', 'muslo', 'espi']) {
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
    for (const [s, o] of this.silu) s.count = o.count;
  }
  /* dibuja un cuerpo a partir de sus 15 puntos */
  dibuja(c, o = {}) {
    const j = c.jv || c.j,
      J = c.jug,
      X = J ? 'J' : '',
      t = this.t,
      s = c.esc,
      rx = _c.subVectors(j[6], j[3]).clone(),
      gk = s * (G.estilo?.gordo || 1),
      P = c.pal,
      des = o.desde || 0;
    if (rx.lengthSq() < 1e-4) rx.set(1, 0, 0);
    rx.normalize();
    t[J ? 'torsoJ' : 'torsoM'].put(entre(j[0], j[1], rx, gk, gk), P[0]);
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
    const ce = s * (J ? 1.16 : 1.05) * (G.estilo?.cabeza || 1);
    _m.makeBasis(_x.multiplyScalar(ce), _y.multiplyScalar(ce), _z.multiplyScalar(ce)).setPosition(j[2]);
    t[J ? 'cabJ' : 'cabM'].put(_m, J ? '#fff' : P[3]);
    if (!J && !c.rag) t.ojos.put(_m, c.ojo);
    for (const [a, b, d, k] of [
      [3, 4, 5, 0],
      [6, 7, 8, 0],
    ]) {
      t['brazo' + X].put(entre(j[a], j[b], rx, gk, gk), P[0]);
      t['ante' + X].put(entre(j[b], j[d], rx, gk, gk), P[0]);
      _m.makeScale(s, s, s).setPosition(j[d]);
      t['mano' + X].put(_m, P[2]);
    }
    for (const [a, b, d] of [
      [9, 10, 11],
      [12, 13, 14],
    ]) {
      t['muslo' + X].put(entre(j[a], j[b], rx, gk, gk), P[1]);
      t['espi' + X].put(entre(j[b], j[d], rx, gk, gk), P[1]);
      _y.subVectors(j[b], j[d]).normalize();
      _x.copy(rx).addScaledVector(_y, -rx.dot(_y)).normalize();
      _z.crossVectors(_x, _y);
      _m.makeBasis(_x.multiplyScalar(s), _y.multiplyScalar(s), _z.multiplyScalar(s)).setPosition(j[d]);
      t['bota' + X].put(_m, P[4]);
    }
    if (c.arma && !c.rag) {
      const A = j[8],
        B2 = c.dosM ? j[5] : null;
      if (c.arma === 'baston') {
        _y.subVectors(j[8], j[7]).normalize();
        _q.setFromAxisAngle(_x.copy(rx), c.giroArma ?? 1.2);
        _z.copy(_y).applyQuaternion(_q);
        _m.copy(entre(_a.copy(A), _b.copy(A).add(_z), rx, 1, 1));
        t.baston.put(_m, '#fff');
      } else {
        const a = c.yaw + (c.gA || 0),
          p = c.pitch + (c.pA || 0);
        _z.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
        _x.set(Math.cos(a), 0, -Math.sin(a));
        _y.crossVectors(_z, _x);
        _m.makeBasis(_x.multiplyScalar(s), _y.multiplyScalar(s), _z.multiplyScalar(s)).setPosition(A.x, A.y + 0.05, A.z);
        t[c.arma].put(_m, '#fff');
        if (c.arma === 'lanza') t.boca.put(_m, c.boca || '#401004');
      }
    }
  }
}

export { HUESOS, Tanda, Tropa, _a, _b, _c, _k, _m, _m2, _q, _x, _y, _z, entre, piezas, pinta };
