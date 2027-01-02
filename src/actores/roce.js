/**
 * Lo que no se atraviesa: al dibujar un cuerpo, manos, codos y armas se apartan de su propio tronco y de su cabeza. Solo dibujo: las reglas
 * siguen leyendo `c.j`.
 *
 * Cada torso se mide una vez, al coserlo: cuánto abulta, con ropa y bolsas, en cada dirección y a cada altura. Apartarse es mirar ese número.
 */
import { TAU, TI, clamp, ik, v3 } from '../nucleo/util.js';

/** Direcciones, alturas, lo que mide cada escalón y dónde empieza, en metros desde la cadera. */
const NA = 16,
  NY = 15,
  DY = 0.06,
  Y0 = -0.4,
  /** Hueco que se deja: a la mano, al antebrazo, al codo y al arma. */
  HUECO = { mano: 0.062, ante: 0.05, codo: 0.045, arma: 0.035 },
  /** De dónde a dónde llega cada arma desde la mano derecha, en metros. */
  LARGO = {
    lanza: [-0.16, 0.6],
    tubo: [-0.34, 0.55],
    pala: [-0.56, 0.9],
    tenedor: [-0.45, 0.75],
    maza: [-0.5, 1.02],
  };

/** Mide un torso: `geo`, su malla; `tor`, lo que mide del hueso de la cadera al del pecho. Devuelve radios, ángulo a ángulo y de abajo arriba. */
function perfil(geo, tor) {
  const R = new Float32Array(NA * NY),
    p = geo.attributes.position,
    I = geo.index?.array,
    n = I ? I.length : p.count,
    P = [v3(), v3(), v3()],
    q = v3();
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) {
      P[k].fromBufferAttribute(p, I ? I[i + k] : i + k);
      P[k].y *= tor;
    }
    const m = clamp(Math.ceil(Math.max(P[0].distanceTo(P[1]), P[1].distanceTo(P[2]), P[2].distanceTo(P[0])) / 0.05), 1, 12);
    for (let a = 0; a <= m; a++)
      for (let b = 0; b <= m - a; b++) {
        q.set(0, 0, 0)
          .addScaledVector(P[0], a / m)
          .addScaledVector(P[1], b / m)
          .addScaledVector(P[2], 1 - (a + b) / m);
        const y = Math.round((q.y - Y0) / DY);
        /* más arriba están los hombros: de ahí sale el brazo */
        if (y < 0 || y >= NY || q.y > tor * 0.84) continue;
        const k = y * NA + (Math.round((Math.atan2(q.x, q.z) / TAU) * NA + NA) % NA);
        R[k] = Math.max(R[k], Math.hypot(q.x, q.z));
      }
  }
  /* los huecos, como lo de al lado; y que no haya picos: una hebilla no aparta un brazo */
  for (let y = 0; y < NY; y++) {
    const f = R.subarray(y * NA, y * NA + NA);
    if (!f.some(Boolean)) continue;
    for (let k = 0; k < NA; k++) if (!f[k]) f[k] = Math.max(f[(k + 1) % NA], f[(k + NA - 1) % NA]);
    const g = f.slice();
    for (let k = 0; k < NA; k++) f[k] = Math.min(g[k], Math.max(g[(k + 1) % NA], g[(k + NA - 1) % NA]) + 0.03);
  }
  return R;
}
/** Lo que abulta en la dirección `a`, en vueltas, a la altura `y`. */
function radio(R, a, y) {
  const h = (y - Y0) / DY;
  if (h <= 0 || h >= NY - 1) return 0;
  const i = Math.floor(h),
    u = h - i,
    b = (a - Math.floor(a)) * NA,
    j = Math.floor(b) % NA,
    k = (j + 1) % NA,
    v = b - Math.floor(b),
    A = R[i * NA + j] * (1 - v) + R[i * NA + k] * v,
    B = R[(i + 1) * NA + j] * (1 - v) + R[(i + 1) * NA + k] * v;
  return A * (1 - u) + B * u;
}

const _x = v3(),
  _y = v3(),
  _z = v3(),
  _d = v3(),
  _f = v3(),
  _p = v3(),
  _m = v3(),
  _t = v3(),
  _o = v3(),
  A0 = [v3(), v3(), v3(), v3()],
  BRA = [
    [3, -1],
    [6, 1],
  ];
let Q0, R0, s0, lt, cab, rc, hx, hz, px, pz;
/** Cuánto se ha metido el punto `p` y hacia dónde sale (`_f`), con `m` metros de hueco. Cero o menos: está fuera. */
function dentro(p, m, sinCab) {
  _d.subVectors(p, Q0);
  const y = _d.dot(_y),
    t = clamp(y / lt, 0, 1);
  /* abajo mandan las caderas y arriba, los hombros */
  _x.set(hx + (px - hx) * t, 0, hz + (pz - hz) * t);
  _x.addScaledVector(_y, -_x.dot(_y)).normalize();
  _z.crossVectors(_x, _y);
  const x = _d.dot(_x),
    z = _d.dot(_z),
    r = Math.hypot(x, z);
  let k = (radio(R0, Math.atan2(x, z) / TAU, y / s0) + m) * s0 - r;
  if (radio(R0, 0, y / s0) === 0) k = -1;
  /* lo que está casi en el eje sale por delante: por detrás o por delante según un milímetro, daría tirones */
  _f.copy(_x)
    .multiplyScalar(x)
    .addScaledVector(_z, z + 0.05 * s0)
    .normalize();
  if (!sinCab) {
    _o.subVectors(p, cab);
    const l = _o.length(),
      c = rc + m * 0.7 * s0 - l;
    if (c > 0 && c > k) ((k = c), _f.copy(_o).multiplyScalar(1 / Math.max(l, 1e-3)));
  }
  return k;
}
/** Aparta de sí mismo lo que se dibuja de `c`. `Q`: sus articulaciones; `an`: lo que recuerda de cómo anda, con su arma. */
function roza(c, Q, an) {
  const R = c.per;
  if (!R || c.kS > 0.5 || c.desl) return;
  const s = c.esc,
    F = c.f,
    a1 = 0.29 * F.bra * s,
    a2 = 0.28 * F.bra * s,
    ar = an?.wk > 0 && LARGO[c.arma],
    /* las manos las han puesto en un sitio fijo del mapa: ahí se quedan */
    fijas = c.kM > 0.5;
  Q0 = Q[0];
  R0 = R;
  s0 = s;
  _y.subVectors(Q[1], Q[0]);
  lt = _y.length() || 0.01;
  _y.multiplyScalar(1 / lt);
  let l = Math.hypot(Q[6].x - Q[3].x, Q[6].z - Q[3].z) || 1;
  px = (Q[6].x - Q[3].x) / l;
  pz = (Q[6].z - Q[3].z) / l;
  l = Math.hypot(Q[12].x - Q[9].x, Q[12].z - Q[9].z) || 1;
  /* la pelvis acompaña a las caderas solo a medias (`piel.js`) */
  hx = px * 0.6 + ((Q[12].x - Q[9].x) / l) * 0.4;
  hz = pz * 0.6 + ((Q[12].z - Q[9].z) / l) * 0.4;
  cab = Q[2];
  rc = 0.15 * F.cab * s;
  for (let b = 0; b < 2; b++) (A0[b * 2].copy(Q[4 + b * 3]), A0[b * 2 + 1].copy(Q[5 + b * 3]));
  const mov = [false, false];
  if (ar && !fijas) {
    const dos = Q[5].distanceTo(_m.copy(Q[8])) < 0.75 * s && an.dos;
    for (let v = 0; v < 2; v++) {
      let pe = 0;
      _t.set(0, 0, 0);
      for (let i = 0; i < 7; i++) {
        _p.copy(Q[8]).addScaledVector(an.wd, (ar[0] + ((ar[1] - ar[0]) * i) / 6) * s);
        const k = dentro(_p, HUECO.arma);
        if (k <= 0) continue;
        pe = Math.max(pe, k);
        _t.addScaledVector(_f, k);
      }
      if (!pe) break;
      _t.addScaledVector(_z, 1e-3).normalize();
      Q[8].addScaledVector(_t, pe);
      mov[1] = true;
      if (dos) (Q[5].addScaledVector(_t, pe), (mov[0] = true));
    }
  }
  for (let b = 0; b < 2; b++) {
    const [h, k] = BRA[b],
      H = Q[h],
      C = Q[h + 1],
      M = Q[h + 2];
    let pole = 0;
    for (let v = 0; v < 3; v++) {
      let toca = false;
      if (!fijas) {
        const q = dentro(M, HUECO.mano * F.g[4]);
        if (q > 0) (M.addScaledVector(_f, q), (toca = true));
      }
      /* el antebrazo, por el medio: si toca, se aparta la mano, que es quien lo lleva */
      if (!fijas && !toca) {
        const q = dentro(_m.addVectors(C, M).multiplyScalar(0.5), HUECO.ante * F.g[1], true);
        if (q > 0) (M.addScaledVector(_f, q * 0.9), (toca = true));
      }
      const q = dentro(C, HUECO.codo * F.g[1], true);
      if (q > 0) ((pole = Math.max(pole, Math.min(1, q / (0.06 * s)))), (toca = true), _t.copy(_f));
      if (!toca && !mov[b]) break;
      mov[b] = false;
      /* la mano no llega más lejos que el brazo */
      _m.subVectors(M, H);
      const d = _m.length(),
        m = (a1 + a2) * 0.985;
      if (d > m) M.copy(H).addScaledVector(_m, m / d);
      /* el codo, hacia donde estaba o, si tocaba, hacia fuera */
      _p.subVectors(C, H).addScaledVector(_m, -0.5);
      _p.normalize();
      if (pole) {
        _p.x += px * k * 0.25 * pole;
        _p.z += pz * k * 0.25 * pole;
        _p.addScaledVector(_t, pole * 1.4);
      }
      ik(H, M, a1, a2, _p, C);
    }
  }
  /* lo que se ha apartado entra y sale poco a poco, medido desde el cuerpo: así girar no lo arrastra */
  const ro = (c.roc ??= { v: [v3(), v3(), v3(), v3()], t: -1 }),
    dt = TI.value - ro.t,
    de = dt < 0 || dt > 0.25,
    /* sale deprisa y vuelve despacio */
    sale = de ? 1 : 1 - Math.exp(-32 * dt),
    entra = de ? 1 : 1 - Math.exp(-12 * dt),
    sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw);
  ro.t = TI.value;
  for (let b = 0; b < 2; b++) {
    const H = Q[3 + b * 3],
      C = Q[4 + b * 3],
      M = Q[5 + b * 3];
    let n = 0;
    for (let i = 0; i < 2; i++) {
      const v = ro.v[b * 2 + i],
        a = A0[b * 2 + i],
        q = i ? M : C;
      _d.subVectors(q, a);
      _o.set(_d.x * cy - _d.z * sy, _d.y, _d.x * sy + _d.z * cy);
      v.lerp(_o, _o.lengthSq() > v.lengthSq() ? sale : entra);
      n = Math.max(n, v.lengthSq());
      q.set(a.x + v.x * cy + v.z * sy, a.y + v.y, a.z - v.x * sy + v.z * cy);
    }
    if (n < 1e-7) {
      C.copy(A0[b * 2]);
      M.copy(A0[b * 2 + 1]);
      continue;
    }
    if (fijas) M.copy(A0[b * 2 + 1]);
    _m.subVectors(M, H);
    _p.subVectors(C, H).addScaledVector(_m, -0.5).normalize();
    ik(H, M, a1, a2, _p, C);
  }
}

export { LARGO, perfil, radio, roza };
