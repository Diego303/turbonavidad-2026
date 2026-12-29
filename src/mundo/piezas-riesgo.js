/** Lo que se patea en Riesgo de Nieve. Cada función devuelve un `Lote` centrado en su sitio; la geometría se guarda y se comparte entre etapas. */
import * as T from 'three';
import { CAJA, CIL, ESF, Lote, M4 } from './geo.js';

const CONO = (r, h, n = 7) => new T.ConeGeometry(r, h, n),
  ARO = (r, g) => new T.TorusGeometry(r, g, 6, 12),
  LLANO = Math.PI / 2;
const FORMA = {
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
