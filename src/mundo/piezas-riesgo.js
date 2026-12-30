/** Lo que se patea en Riesgo de Nieve. Cada función devuelve un `Lote` centrado en su sitio; la geometría se guarda y se comparte entre etapas. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from './geo.js';

const CONO = (r, h, n = 7) => new T.ConeGeometry(r, h, n),
  ARO = (r, g) => new T.TorusGeometry(r, g, 6, 12),
  LLANO = Math.PI / 2;
/** Cofre de tamaño `s`; la tapa va aparte y gira por la bisagra de atrás. */
const cofre = (s, a, t) => {
    const L = new Lote().add(CAJA(1.25 * s, 0.62 * s, 0.85 * s, 0.05), M4(0, 0.33 * s, 0), a);
    for (const q of [-0.45, 0.45]) L.add(CAJA(0.16 * s, 0.68 * s, 0.92 * s, 0.03), M4(q * s, 0.34 * s, 0), t);
    return L.add(CAJA(0.26 * s, 0.28 * s, 0.1 * s, 0.02), M4(0, 0.6 * s, 0.45 * s), '#ffd21f');
  },
  tapa = (s, a, t) => {
    const L = new Lote().add(CAJA(1.32 * s, 0.34 * s, 0.92 * s, 0.09), M4(0, 0.14 * s, 0.44 * s), a);
    for (const q of [-0.45, 0.45]) L.add(CAJA(0.18 * s, 0.38 * s, 0.98 * s, 0.05), M4(q * s, 0.14 * s, 0.44 * s), t);
    return L;
  },
  /** El toldo va echado hacia atrás: desde la cámara no puede tapar lo que se vende. */
  mostrador = (a, b, c, d) => {
    const L = new Lote().add(CAJA(3.8, 0.7, 1, 0.05), M4(0, 0.35, 0), a).add(CAJA(4, 0.1, 1.15, 0.02), M4(0, 0.74, 0), b);
    for (const s of [-1, 1]) L.add(CIL(0.06, 0.06, 2.6, 6), M4(s * 1.9, 1.3, -0.45), '#4a3222');
    for (let i = 0; i < 7; i++) L.add(CAJA(0.6, 0.08, 1.2, 0.02), M4(-1.8 + i * 0.6, 2.6, -0.65, 0, 0.3), i % 2 ? d : c);
    return L;
  },
  /** Olla de tres patas en `x`, con lo que hierve del color de lo que da. */
  olla = (L, x, s, c, q) => {
    L.add(ESF(0.72 * s, 14, 10), M4(x, 0.82 * s, 0, 0, 0, 0, 1, 0.86, 1), c)
      .add(ARO(0.62 * s, 0.09 * s), M4(x, 1.2 * s, 0, 0, LLANO), c)
      .add(CIL(0.56 * s, 0.56 * s, 0.1, 14), M4(x, 1.22 * s, 0), q);
    for (const [u, v, w] of [
      [-0.2, 0.1, 0.13],
      [0.16, -0.12, 0.1],
      [0.2, 0.22, 0.07],
    ])
      L.add(ESF(w * s, 8, 6), M4(x + u * s, 1.27 * s, v * s), q);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5;
      L.add(CIL(0.07, 0.05, 0.5 * s, 6), M4(x + Math.sin(a) * 0.5 * s, 0.22 * s, Math.cos(a) * 0.5 * s), c);
      L.add(CIL(0.07, 0.09, 0.7, 6), M4(x + Math.sin(a + 1) * 0.2, 0.09, Math.cos(a + 1) * 0.2, a, LLANO), '#5a3a22');
    }
    return L;
  },
  pie = () => new Lote().add(CIL(0.8, 1, 0.5, 8), M4(0, 0.25, 0), '#6a7488');
const FORMA = {
  cofre: () => cofre(1, '#8a5a34', '#4a321e'),
  cofreT: () => tapa(1, '#a8703f', '#4a321e'),
  cofreG: () => cofre(1.45, '#c8862a', '#ffcf3a'),
  cofreGT: () => tapa(1.45, '#e0a03a', '#ffcf3a'),
  equipo: () =>
    new Lote()
      .add(ESF(0.7, 12, 9), M4(0, 0.55, 0), '#2f6fd0')
      .add(CIL(0.2, 0.42, 0.4, 10), M4(0, 1.2, 0), '#2f6fd0')
      .add(ARO(0.26, 0.08), M4(0, 1.08, 0, 0, LLANO), '#ffcf3a'),
  puesto: () => mostrador('#5a3a22', '#7a5533', '#2f7a4c', '#fff6e0'),
  surtido: () => mostrador('#5a3a22', '#7a5533', '#2f6fd0', '#fff6e0'),
  cara: () => mostrador('#3b2350', '#ffcf3a', '#7a3cb0', '#ffcf3a').add(ESF(0.22, 10, 8), M4(0, 3.05, -0.95), '#ffcf3a'),
  caldero: () => olla(new Lote(), 0, 1, '#2f3542', '#5fd07f'),
  ollas: () => olla(olla(new Lote(), -1.2, 0.95, '#2f3542', '#5fd07f'), 1.2, 1.1, '#c8862a', '#ff5a4a'),
  /** El puesto de Krampus: mesa baja con tapete, dos cuernos por postes y el contrato encima. Sin toldo, que detrás está él. */
  pacto() {
    const L = new Lote()
      .add(CAJA(3.8, 0.72, 1, 0.05), M4(0, 0.36, 0), '#2f2238')
      .add(CAJA(4, 0.1, 1.16, 0.03), M4(0, 0.76, 0), '#6a3fa8')
      .add(CAJA(1.1, 0.03, 0.62, 0.01), M4(0, 0.83, 0.1, 0.12), '#fff6e0')
      .add(CIL(0.09, 0.09, 0.04, 8), M4(0.32, 0.86, 0.26), '#d0293a');
    /* el tapete cuelga en picos */
    for (let i = 0; i < 7; i++)
      L.add(CONO(0.29, 0.42, 4), M4(-1.68 + i * 0.56, 0.54, 0.53, Math.PI / 4, 0, Math.PI, 1, 1, 0.3), i % 2 ? '#8a5fd0' : '#6a3fa8');
    for (let i = 0; i < 3; i++) L.add(CAJA(0.5, 0.05, 0.03, 0.01), M4(-0.1, 0.85, 0.28 - i * 0.14, 0.12), '#5a4a5e');
    /* cuernos: cada tramo, más fino y más vencido hacia dentro */
    for (const s of [-1, 1])
      for (let i = 0, x = s * 1.95, y = 0.1, a = 0.35; i < 7; i++, a -= 0.24) {
        const R = 0.25 - i * 0.032,
          dx = s * Math.sin(a) * 0.42,
          dy = Math.cos(a) * 0.42;
        L.add(CIL(Math.max(0.02, R - 0.032), R, 0.48, 8), M4(x + dx / 2, y + dy / 2, -0.55, 0, 0, -s * a), i % 2 ? '#d8c698' : '#b89e6a');
        x += dx;
        y += dy;
      }
    for (const [x, h] of [
      [-1.62, 0.34],
      [-1.4, 0.2],
      [1.55, 0.28],
    ])
      L.add(CIL(0.08, 0.09, h, 7), M4(x, 0.8 + h / 2, 0.2), '#3a3148');
    return L;
  },
  /** Las llamas de sus velas, con el material que brilla. */
  velas() {
    const L = new Lote();
    for (const [x, h] of [
      [-1.62, 0.34],
      [-1.4, 0.2],
      [1.55, 0.28],
    ])
      L.add(CONO(0.075, 0.26, 6), M4(x, 0.95 + h, 0.2), new T.Color(3.4, 1.6, 7));
    return L;
  },
  /** Chimenea de ladrillo con calcetines y nieve encima. */
  casa() {
    const L = new Lote().add(CAJA(2.2, 0.24, 1.7, 0.06), M4(0, 0.1, 0), '#6a7488');
    /* hiladas de ladrillo, al tresbolillo */
    for (let i = 0; i < 8; i++)
      for (const s of [-1, 0, 1]) {
        if (i < 4 && !s) continue;
        const w = 0.58;
        L.add(CAJA(w, 0.28, 1.1, 0.03), M4(s * 0.6 + (i % 2 ? 0.05 : -0.05), 0.38 + i * 0.3, 0), (i + s) % 2 ? '#a8432f' : '#c25a3e');
      }
    L.add(CAJA(1.5, 1.3, 0.2, 0.02), M4(0, 0.86, -0.46), '#2a1a1e')
      .add(CAJA(2.1, 0.2, 1.36, 0.05), M4(0, 1.66, 0.04), '#7a4a2a')
      .add(CAJA(2.0, 0.2, 1.3, 0.05), M4(0, 2.86, 0), '#8a3626')
      .add(CAJA(2.06, 0.2, 1.36, 0.09), M4(0, 3.02, 0), '#fffdf4')
      .add(CIL(0.09, 0.09, 0.8, 7), M4(-0.05, 0.36, 0.1, 0.4, 0, LLANO), '#6b4326')
      .add(CIL(0.09, 0.09, 0.8, 7), M4(0.05, 0.44, 0, -0.4, 0, LLANO), '#8a5a34');
    /* calcetines colgados */
    for (const [x, c] of [
      [-0.62, '#d0293a'],
      [0.62, '#2f9a50'],
    ])
      L.add(CAJA(0.2, 0.34, 0.09, 0.03), M4(x, 1.4, 0.64), c)
        .add(CAJA(0.3, 0.15, 0.1, 0.03), M4(x + 0.06, 1.2, 0.64), c)
        .add(CAJA(0.23, 0.1, 0.11, 0.03), M4(x, 1.56, 0.64), '#fffdf4');
    return L;
  },
  /** Su fuego, con el material que brilla. */
  fuego() {
    const L = new Lote();
    for (const [x, h, r, g, b] of [
      [-0.21, 0.66, 5, 1.3, 0.2],
      [0.2, 0.74, 5, 1.3, 0.2],
      [0, 0.98, 6, 2.6, 0.4],
      [0.02, 0.5, 7, 5, 1.6],
    ])
      L.add(CONO(0.21, h, 6), M4(x, 0.46 + h / 2, 0.16 + h * 0.1), new T.Color(r, g, b));
    return L;
  },
  /** Una puerta suelta en mitad de la nieve, con luz detrás. */
  puerta() {
    const L = new Lote().add(CAJA(2.3, 0.22, 1.1, 0.05), M4(0, 0.1, 0), '#6a7488');
    for (const s of [-1, 1]) L.add(CAJA(0.3, 2.9, 0.42, 0.04), M4(s * 0.92, 1.6, 0), '#4a321e');
    L.add(CAJA(2.3, 0.34, 0.5, 0.05), M4(0, 3.1, 0), '#4a321e')
      .add(CAJA(2.5, 0.16, 0.66, 0.05), M4(0, 3.34, 0), '#fffdf4')
      .add(CAJA(1.52, 2.7, 0.12, 0.02), M4(0, 1.55, -0.06), '#2a2360')
      .add(CIL(0.34, 0.34, 0.1, 14), M4(0, 2.35, 0.03, 0, LLANO), '#fffdf4')
      .add(CAJA(0.05, 0.26, 0.05, 0.01), M4(0, 2.45, 0.1), '#14101f')
      .add(CAJA(0.2, 0.05, 0.05, 0.01), M4(0.08, 2.34, 0.1), '#14101f')
      .add(ESF(0.09, 8, 6), M4(0.55, 1.45, 0.06), '#ffcf3a');
    for (const [x, y] of [
      [-0.45, 1.9],
      [0.4, 1.95],
      [-0.2, 1.1],
      [0.25, 0.7],
      [-0.5, 0.55],
    ])
      L.add(CAJA(0.1, 0.1, 0.05, 0.01), M4(x, y, 0.03, 0, 0, 0.78), '#ffd21f');
    return L;
  },
  azar: () =>
    pie()
      .add(CIL(0.4, 0.5, 1, 8), M4(0, 0.9, 0), '#7f8aa0')
      .add(ESF(0.42, 12, 9), M4(0, 1.75, 0), '#b04ad0'),
  reto() {
    const L = pie().add(ESF(0.4, 12, 9), M4(0, 0.85, 0), '#2b2636');
    for (const s of [-1, 1]) L.add(CONO(0.2, 1.1), M4(s * 0.4, 1.2, 0, 0, 0, -s * 0.5), '#c4161f');
    return L;
  },
  /** Dos picos nevados sobre el pedestal: vienen dos. */
  montana() {
    const L = pie();
    for (const [x, z, r, h, g] of [
      [-0.3, 0.05, 0.62, 1.7, 0.3],
      [0.38, -0.08, 0.5, 1.2, 1.1],
    ]) {
      L.add(CONO(r, h, 6), M4(x, 0.45 + h / 2, z, g), '#5f6b80');
      L.add(CONO(r * 0.52, h * 0.5, 6), M4(x, 0.47 + h * 0.76, z, g), '#fffdf4');
      for (const s of [-1, 1]) L.add(CONO(0.05, 0.3, 5), M4(x + s * 0.13, 0.55 + h, z, 0, 0, -s * 0.6), '#c4161f');
    }
    return L;
  },
  tarro: () =>
    new Lote()
      .add(CIL(0.32, 0.3, 0.6, 12), M4(0, 0.3, 0), '#bfe6fa')
      .add(CIL(0.25, 0.25, 0.42, 10), M4(0, 0.28, 0), '#d99a4e')
      .add(CIL(0.35, 0.35, 0.12, 12), M4(0, 0.66, 0), '#e2323a'),
  baliza() {
    const L = new Lote()
      .add(CIL(1.5, 1.8, 0.5, 10), M4(0, 0.25, 0), '#5b6474')
      .add(CIL(0.16, 0.3, 4.4, 8), M4(0, 2.4, 0), '#a8763e')
      .add(CAJA(0.9, 1, 0.9, 0.06), M4(0, 4.8, 0), '#e2323a')
      .add(CONO(0.85, 0.7, 4).rotateY(Math.PI / 4), M4(0, 5.6, 0), '#fffdf4');
    for (let i = 0; i < 3; i++) L.add(ARO(0.28 - i * 0.02, 0.07), M4(0, 1.3 + i, 0, 0, LLANO), '#ffcf3a');
    return L;
  },
  totem() {
    const L = new Lote().add(CIL(0.9, 1.15, 0.45, 8), M4(0, 0.22, 0), '#5b6474');
    ['#2f7a4c', '#c4161f', '#2f6fd0'].forEach((c, i) => {
      L.add(CAJA(0.95 - i * 0.1, 0.8, 0.95 - i * 0.1, 0.09), M4(0, 0.85 + i * 0.82, 0, i * 0.2), c);
      for (const s of [-1, 1]) L.add(CAJA(0.16, 0.2, 0.08, 0.01), M4(s * 0.2, 0.95 + i * 0.82, 0.5 - i * 0.05), '#fffdf4');
    });
    return L.add(CONO(0.4, 0.6), M4(0, 3.4, 0), '#ffd21f');
  },
  trineo() {
    const L = new Lote()
      .add(CAJA(1.9, 0.9, 3.4, 0.1), M4(0, 0.9, 0), '#c4161f')
      .add(CAJA(1.9, 1, 0.25, 0.08), M4(0, 1.6, -1.6, 0, -0.2), '#c4161f')
      .add(CAJA(1.5, 0.3, 0.9, 0.06), M4(0, 1.4, -0.7), '#5a3a22');
    for (const s of [-1, 1]) {
      L.add(CAJA(0.16, 0.16, 4.4, 0.03), M4(s * 0.8, 0.12, 0.1), '#ffcf3a');
      L.add(CAJA(0.16, 0.16, 1, 0.03), M4(s * 0.8, 0.5, 2.4, 0, -0.8), '#ffcf3a');
      for (const q of [-1.1, 0.9]) L.add(CAJA(0.12, 0.5, 0.12, 0.02), M4(s * 0.8, 0.36, q), '#ffcf3a');
    }
    return L;
  },
};

export { FORMA };
