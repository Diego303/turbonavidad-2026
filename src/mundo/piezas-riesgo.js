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
  puesto() {
    const L = new Lote().add(CAJA(3.8, 0.7, 1, 0.05), M4(0, 0.35, 0), '#5a3a22').add(CAJA(4, 0.1, 1.15, 0.02), M4(0, 0.74, 0), '#7a5533');
    /* el toldo, echado hacia atrás: desde la cámara no puede tapar lo que se vende */
    for (const s of [-1, 1]) L.add(CIL(0.06, 0.06, 2.6, 6), M4(s * 1.9, 1.3, -0.45), '#4a3222');
    for (let i = 0; i < 7; i++) L.add(CAJA(0.6, 0.08, 1.2, 0.02), M4(-1.8 + i * 0.6, 2.6, -0.65, 0, 0.3), i % 2 ? '#fff6e0' : '#2f7a4c');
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
