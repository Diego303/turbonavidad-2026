/** Lo que se patea en Riesgo de Nieve. Cada función devuelve un `Lote` centrado en su sitio; la geometría se guarda y se comparte entre etapas. */
import * as T from 'three';
import { TAU, rng } from '../nucleo/util.js';
import { cuerno as asta, masa, tubo } from '../actores/modelo.js';
import { CAJA, CIL, ESF, Lote, M4 } from './geo.js';

const CONO = (r, h, n = 7) => new T.ConeGeometry(r, h, n),
  ARO = (r, g, n = 14) => new T.TorusGeometry(r, g, 6, n),
  LLANO = Math.PI / 2,
  NIEVE = '#fffdf4',
  ORO = '#ffcf3a',
  HIERRO = '#3a3f4e',
  _k = new T.Color(),
  cuerno = (...a) => asta(...a)[0],
  /** El mismo color, un poco más claro o más oscuro: dos tablas nunca son iguales. */
  tono = (c, k) => _k.set(c).multiplyScalar(k).clone(),
  azar = (n) => {
    const r = rng(n);
    return (a, b) => a + r() * (b - a);
  },
  /** Medio cilindro tumbado: la panza hacia arriba. */
  media = (r, w, n = 12) => new T.CylinderGeometry(r, r, w, n, 1, false, 0, Math.PI);

/** Nieve acumulada encima de algo: gorda en medio, con el borde a mordiscos. `w` y `d`: medidas; `h`: cuánto levanta. */
const nieve = (L, w, d, h, m, s = 1, e = 5) => {
  const u = s * 1.7;
  return L.add(
    masa(
      [
        [-h * 0.45, w * 0.5, d * 0.5],
        [h * 0.1, w * 0.53, d * 0.53],
        [h * 0.72, w * 0.44, d * 0.43],
        [h, w * 0.24, d * 0.22],
        [h * 1.02, 0.02, 0.02],
      ],
      {
        n: 22,
        sub: 1,
        e,
        f: (a, y) => 1 + (y < h * 0.3 ? 0.055 : 0.03) * Math.sin(a * 5 + u) + 0.03 * Math.sin(a * 9 + u * 2),
        col: NIEVE,
      },
    ),
    m,
  );
};
/** Tablas de pie, una al lado de otra, de `-w/2` a `w/2`, con rendijas. */
const tablas = (L, w, h, n, y, z, c, r, g = 0.07) => {
  const a = w / n;
  for (let i = 0; i < n; i++)
    L.add(
      CAJA(a * 0.95, h, g, 0.015),
      M4(-w / 2 + a * (i + 0.5), y + r(-0.012, 0.012), z + r(-0.01, 0.01), 0, 0, r(-0.012, 0.012)),
      tono(c, r(0.82, 1.14)),
    );
  return L;
};

/** Cofre de tamaño `s`: tablones, flejes con remaches y cerradura. La tapa va aparte y gira por la bisagra de atrás. */
const cofre = (s, a, t, oro, sem) => {
    const r = azar(sem),
      L = new Lote().add(CAJA(1.14 * s, 0.56 * s, 0.74 * s, 0.02), M4(0, 0.33 * s, 0), '#21141c');
    for (let j = 0; j < 3; j++) {
      const y = (0.14 + j * 0.2) * s;
      for (const q of [-1, 1]) {
        L.add(CAJA(1.24 * s, 0.185 * s, 0.07 * s, 0.018), M4(0, y, q * 0.39 * s, 0, 0, r(-0.01, 0.01)), tono(a, r(0.82, 1.12)));
        L.add(CAJA(0.07 * s, 0.185 * s, 0.76 * s, 0.018), M4(q * 0.6 * s, y, 0, 0, r(-0.012, 0.012)), tono(a, r(0.8, 1.08)));
      }
    }
    for (const q of [-1, 1]) {
      for (const z of [-1, 1]) {
        /* cantonera y fleje, por delante y por detrás */
        L.add(CAJA(0.15 * s, 0.66 * s, 0.15 * s, 0.03), M4(q * 0.585 * s, 0.33 * s, z * 0.375 * s), t);
        L.add(CAJA(0.13 * s, 0.63 * s, 0.05 * s, 0.015), M4(q * 0.27 * s, 0.33 * s, z * 0.43 * s), t);
        for (const y of [0.1, 0.33, 0.56]) L.add(ESF(0.026 * s, 6, 4), M4(q * 0.27 * s, y * s, z * 0.457 * s), oro);
        for (const y of [0.12, 0.54]) L.add(ESF(0.026 * s, 6, 4), M4(q * 0.585 * s, y * s, z * 0.452 * s), oro);
      }
      /* asa de cuerda a cada lado */
      L.add(ARO(0.12 * s, 0.028 * s, 10), M4(q * 0.66 * s, 0.36 * s, 0, LLANO), '#c9a063');
      L.add(CAJA(0.2 * s, 0.09 * s, 0.9 * s, 0.02), M4(q * 0.42 * s, 0.035 * s, 0), tono(t, 0.8));
    }
    L.add(CAJA(1.3 * s, 0.06 * s, 0.06 * s, 0.015), M4(0, 0.63 * s, 0.42 * s), t);
    /* cerradura: escudo, ojo y aldaba */
    return L.add(CIL(0.13 * s, 0.1 * s, 0.07 * s, 6), M4(0, 0.5 * s, 0.45 * s, 0, LLANO), '#ffd21f')
      .add(CIL(0.034 * s, 0.034 * s, 0.03 * s, 7), M4(0, 0.52 * s, 0.492 * s, 0, LLANO), '#21141c')
      .add(CAJA(0.03 * s, 0.08 * s, 0.03 * s, 0.005), M4(0, 0.475 * s, 0.487 * s), '#21141c');
  },
  tapa = (s, a, t, oro, sem) => {
    const r = azar(sem),
      R = 0.43 * s,
      z = 0.44 * s,
      k = 0.82,
      L = new Lote().add(media(R * 0.93, 1.16 * s), M4(0, 0, z, 0, 0, LLANO, k, 1, 1), '#21141c');
    /* duelas: siete tablas que siguen la curva */
    for (let i = 0; i < 7; i++) {
      const b = ((i + 0.5) / 7) * Math.PI;
      L.add(
        CAJA(1.26 * s, 0.065 * s, R * 0.45, 0.016),
        M4(r(-0.008, 0.008), Math.sin(b) * R * k, z - Math.cos(b) * R, 0, Math.atan2(-Math.cos(b) * k, Math.sin(b))),
        tono(a, r(0.84, 1.12)),
      );
    }
    for (const q of [-1, 1]) {
      L.add(media(R * 1.0, 0.06 * s), M4(q * 0.6 * s, 0, z, 0, 0, LLANO, k, 1, 1), tono(a, 0.8));
      for (const x of [0.27, 0.6]) {
        L.add(media(R * 1.13, 0.13 * s, 14), M4(q * x * s, 0, z, 0, 0, LLANO, k, 1, 1), t);
        for (const b of [0.5, 1.2, 1.95, 2.64])
          L.add(ESF(0.026 * s, 6, 4), M4(q * x * s, Math.sin(b) * R * 1.14 * k, z - Math.cos(b) * R * 1.14), oro);
      }
    }
    L.add(CAJA(1.32 * s, 0.07 * s, 0.07 * s, 0.015), M4(0, 0.015 * s, z + R * 1.02), t);
    return L.add(CAJA(0.15 * s, 0.24 * s, 0.06 * s, 0.02), M4(0, 0.02 * s, z + R * 1.1), '#ffd21f');
  },
  /** Una franja de toldo: de atrás (z = -1,25) hacia delante va venciéndose. */
  LONA = (() => {
    const g = new T.BoxGeometry(0.6, 0.05, 1.25, 1, 1, 6).translate(0, 0, -0.625),
      P = g.attributes.position;
    for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + 0.56 * (1 - (1 + P.getZ(i) / 1.25) ** 1.7));
    g.computeVertexNormals();
    return g;
  })(),
  /** El toldo va echado hacia atrás: desde la cámara no puede tapar lo que se vende. */
  mostrador = (a, b, c, d, sem) => {
    const r = azar(sem),
      L = new Lote().add(CAJA(3.6, 0.62, 0.8, 0.02), M4(0, 0.35, 0), '#21141c');
    tablas(L, 3.8, 0.68, 11, 0.36, 0.46, a, r);
    for (const q of [-1, 1]) {
      for (let i = 0; i < 3; i++) L.add(CAJA(0.07, 0.68, 0.29, 0.015), M4(q * 1.87, 0.36, -0.3 + i * 0.3), tono(a, r(0.82, 1.1)));
      L.add(CAJA(1.7, 0.1, 0.05, 0.015), M4(q * 0.93, 0.36, 0.515, 0, 0, q * 0.27), tono(a, 0.7));
      /* postes torcidos a mano, con su tornapunta y su bola */
      L.add(
        tubo(
          [
            [q * 1.9, 0, -0.45],
            [q * 1.87, 1.1, -0.46],
            [q * 1.91, 2, -0.44],
            [q * 1.9, 2.72, -0.45],
          ],
          0.085,
          0.06,
          6,
          6,
        ),
        M4(),
        '#5a3d2a',
      );
      L.add(CAJA(0.08, 0.72, 0.08, 0.015), M4(q * 1.68, 2.22, -0.45, 0, 0, q * -0.72), '#4a3222').add(
        ESF(0.1, 8, 6),
        M4(q * 1.9, 2.78, -0.45),
        ORO,
      );
    }
    for (const [z, k] of [
      [-0.29, 0.94],
      [0.06, 1.05],
      [0.41, 0.98],
    ])
      L.add(CAJA(4.06 + r(-0.04, 0.04), 0.1, 0.345, 0.025), M4(r(-0.02, 0.02), 0.75, z, 0, r(-0.01, 0.01)), tono(b, k));
    L.add(CAJA(4.1, 0.07, 0.06, 0.015), M4(0, 0.7, 0.58), tono(b, 0.72));
    /* toldo: cada franja cae en curva y acaba en onda */
    for (let i = 0; i < 7; i++) {
      const x = -1.83 + i * 0.61,
        col = i % 2 ? d : c,
        e = Math.sin(i * 2.4 + sem) * 0.02;
      L.add(LONA, M4(x, 2.44 + e, -0.16), col);
      L.add(CAJA(0.6, 0.16, 0.05, 0.012), M4(x, 2.37 + e, -0.16, 0, -0.1), tono(col, 0.94)).add(
        CIL(0.3, 0.3, 0.05, 12),
        M4(x, 2.29 + e, -0.155, 0, LLANO - 0.1, 0, 1, 1, 0.55),
        tono(col, 0.94),
      );
    }
    L.add(CIL(0.05, 0.05, 4.3, 6), M4(0, 2.47, -0.2, 0, 0, LLANO), '#4a3222');
    nieve(L, 1.7, 0.66, 0.16, M4(-0.95, 2.96, -1, 0, 0.2), 1, 2.6);
    nieve(L, 1.1, 0.5, 0.13, M4(1.15, 2.96, -1.02, 0, 0.2), 2, 2.4);
    /* farolillo colgado de un poste */
    return L.add(CIL(0.012, 0.012, 0.28, 4), M4(1.62, 2.22, -0.1), '#2a2430')
      .add(CIL(0.1, 0.1, 0.2, 6), M4(1.62, 1.98, -0.1), '#ffd95a')
      .add(CONO(0.14, 0.12, 6), M4(1.62, 2.13, -0.1), HIERRO)
      .add(CIL(0.12, 0.1, 0.04, 6), M4(1.62, 1.87, -0.1), HIERRO);
  },
  /** Olla de tres patas en `x`, con lo que hierve del color de lo que da. */
  olla = (L, x, s, c, q, sem = 1) => {
    const r = azar(sem);
    L.add(
      masa(
        [
          [0.2, 0.05, 0.05],
          [0.24, 0.34, 0.34],
          [0.42, 0.62, 0.62],
          [0.74, 0.74, 0.74],
          [1.02, 0.64, 0.64],
          [1.13, 0.57, 0.57],
          [1.19, 0.66, 0.66],
          [1.27, 0.68, 0.68],
          [1.28, 0.57, 0.57],
          [1.2, 0.54, 0.54],
        ],
        {
          n: 18,
          sub: 1,
          f: (a, y) => 1 + (y < 1.1 ? 0.012 * Math.sin(a * 7 + 1) : 0),
          col: (a, y) => tono(c, y > 1.16 ? 1.35 : y < 0.45 ? 0.72 : 1),
        },
      ),
      M4(x, 0, 0, 0, 0, 0, s),
    ).add(CIL(0.57 * s, 0.57 * s, 0.06, 18), M4(x, 1.215 * s, 0), q);
    /* lo que hierve: pompas de tres tamaños y un churrete que se ha salido */
    for (const [u, v, w] of [
      [-0.2, 0.1, 0.15],
      [0.16, -0.16, 0.11],
      [0.24, 0.22, 0.08],
      [-0.05, 0.34, 0.06],
      [-0.33, -0.2, 0.07],
    ])
      L.add(ESF(w * s, 9, 6), M4(x + u * s, 1.25 * s, v * s), tono(q, r(0.9, 1.25)));
    L.add(CAJA(0.15 * s, 0.3 * s, 0.06 * s, 0.025), M4(x + 0.28 * s, 1.12 * s, 0.63 * s, 0.42, -0.1), q)
      .add(ESF(0.09 * s, 7, 5), M4(x + 0.3 * s, 0.94 * s, 0.66 * s, 0, 0, 0, 1, 1.3, 0.6), q)
      .add(CIL(0.035 * s, 0.045 * s, 0.95 * s, 6), M4(x - 0.3 * s, 1.55 * s, -0.16 * s, 0, -0.16, 0.42), '#a8763e');
    for (const a of [-1, 1]) L.add(ARO(0.14 * s, 0.035 * s, 10), M4(x + a * 0.77 * s, 0.94 * s, 0, 0, 0, a * 0.25), tono(c, 1.35));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      L.add(ESF(0.035 * s, 6, 4), M4(x + Math.sin(a) * 0.68 * s, 1.225 * s, Math.cos(a) * 0.68 * s), tono(c, 1.9));
    }
    for (let i = 0; i < 3; i++) {
      const a = i * 2.09 + 0.5,
        u = Math.sin(a),
        v = Math.cos(a);
      L.add(
        tubo(
          [
            [x + u * 0.46 * s, 0.42 * s, v * 0.46 * s],
            [x + u * 0.6 * s, 0.2 * s, v * 0.6 * s],
            [x + u * 0.58 * s, 0, v * 0.58 * s],
          ],
          0.085 * s,
          0.06 * s,
          3,
          6,
        ),
        M4(),
        tono(c, 0.8),
      );
      L.add(
        CIL(0.07, 0.085, 0.78 * s, 7),
        M4(x + Math.sin(a + 1) * 0.22 * s, 0.09, Math.cos(a + 1) * 0.22 * s, a, LLANO + 0.08),
        tono('#6b4630', r(0.8, 1.15)),
      );
    }
    /* llamas bajas y piedras alrededor */
    for (let i = 0; i < 5; i++)
      L.add(CONO(0.1 * s, r(0.22, 0.34) * s, 5), M4(x + r(-0.25, 0.25) * s, 0.2 * s, r(-0.1, 0.3) * s), i % 2 ? '#ffb02e' : '#ff6a1f');
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.2;
      L.add(
        ESF(0.11 * s, 6, 4),
        M4(x + Math.sin(a) * 0.78 * s, 0.05, Math.cos(a) * 0.78 * s, a * 3, 0, 0, 1.2, r(0.7, 1), 0.9),
        tono('#7a8296', r(0.75, 1.1)),
      );
    }
    return L;
  },
  /** Pedestal de piedra labrada: zócalo, garganta y losa con una esquina rota. */
  pie = (sem = 1) => {
    const r = azar(sem),
      L = new Lote().add(
        masa(
          [
            [0, 1.02, 1.02],
            [0.13, 1.02, 1.02],
            [0.17, 0.9, 0.9],
            [0.32, 0.8, 0.8],
            [0.37, 0.9, 0.9],
            [0.5, 0.88, 0.88],
            [0.52, 0.03, 0.03],
          ],
          {
            n: 8,
            sub: 1,
            f: (a, y) => 1 + 0.03 * Math.sin(a * 3 + y * 9 + sem),
            col: (a, y) => tono('#77819a', (y < 0.14 ? 0.86 : y < 0.36 ? 0.7 : 1.06) + 0.07 * Math.sin(a * 5 + sem)),
          },
        ),
        M4(0, 0, 0, 0.39),
      );
    /* una ristra de muescas en la garganta y cascotes al pie */
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39 + Math.PI / 8;
      L.add(CAJA(0.16, 0.13, 0.05, 0.015), M4(Math.sin(a) * 0.8, 0.25, Math.cos(a) * 0.8, a, -0.3), i % 2 ? '#3c4358' : ORO);
    }
    for (const a of [0.5, 2.3, 4.4])
      L.add(ESF(0.13, 5, 4), M4(Math.sin(a) * 1.08, 0.05, Math.cos(a) * 1.08, a * 2, 0.4, 0, r(0.8, 1.3), 0.8, 1), '#6a7488');
    return nieve(L, 0.9, 0.62, 0.09, M4(-0.42, 0.52, -0.42, 0.8), sem, 2);
  };
/** Velas a medio gastar: cera que chorrea. */
const VELAS = [
  [-1.62, 0.34],
  [-1.4, 0.2],
  [1.55, 0.28],
];
/** Silueta con grosor `g`, de canto: los puntos van en (z, y). */
const silueta = (f, g) => {
  const s = new T.Shape();
  f(s);
  const e = new T.ExtrudeGeometry(s, {
    depth: g,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
    curveSegments: 7,
  });
  e.translate(0, 0, -g / 2);
  return e.rotateY(-LLANO);
};
/** Estrella de cinco puntas, de frente. */
const estrella = (r, g) => {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU,
      q = i % 2 ? r * 0.46 : r;
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q);
  }
  s.closePath();
  const e = new T.ExtrudeGeometry(s, { depth: g, bevelEnabled: true, bevelThickness: g * 0.5, bevelSize: 0.02, bevelSegments: 1 });
  return e.translate(0, 0, -g / 2);
};
const FORMA = {
  cofre: () => cofre(1, '#9a6238', '#4a3a3c', '#c9b27a', 3),
  cofreT: () => tapa(1, '#a8703f', '#4a3a3c', '#c9b27a', 5),
  cofreG: () => cofre(1.45, '#b5303a', ORO, '#fff1b0', 7),
  cofreGT: () => tapa(1.45, '#c8363f', ORO, '#fff1b0', 9),
  /** Saco de intendencia: lona con pliegues, remiendo y la boca atada. */
  equipo() {
    const L = new Lote().add(
      masa(
        [
          [0, 0.1, 0.1],
          [0.03, 0.56, 0.52],
          [0.24, 0.74, 0.68],
          [0.56, 0.72, 0.66],
          [0.86, 0.48, 0.45],
          [1.04, 0.2, 0.2],
          [1.12, 0.18, 0.18],
          [1.28, 0.34, 0.32],
          [1.36, 0.4, 0.36],
          [1.3, 0.14, 0.14],
        ],
        {
          n: 20,
          sub: 2,
          f: (a, y) => 1 + (y > 0.66 ? 0.09 * Math.sin(a * 9) : 0.035 * Math.sin(a * 5 + y * 3)),
          col: (a, y) => (y > 1.3 ? '#1d4690' : tono('#2f6fd0', 1 + 0.08 * Math.sin(a * 5 + y * 3))),
        },
      ),
      M4(0, 0, 0, 0, 0, 0.05),
    );
    L.add(ARO(0.2, 0.06), M4(-0.05, 1.07, 0, 0, LLANO), ORO).add(ARO(0.2, 0.05), M4(-0.05, 1.14, 0, 0.5, LLANO + 0.1), '#d99a1c');
    for (const q of [-1, 1]) L.add(CAJA(0.07, 0.34, 0.05, 0.015), M4(-0.05 + q * 0.07, 0.9, 0.34, 0, -0.62, q * 0.3), ORO);
    L.add(CAJA(0.3, 0.28, 0.05, 0.02), M4(-0.26, 0.42, 0.66, -0.36, -0.06, 0.16), '#7fb0f0');
    for (const [x, y] of [
      [-0.4, 0.5],
      [-0.28, 0.58],
      [-0.14, 0.52],
      [-0.12, 0.36],
      [-0.36, 0.3],
    ])
      L.add(CAJA(0.03, 0.08, 0.03, 0.008), M4(x, y, 0.69 - Math.abs(x + 0.1) * 0.2, -0.36, 0, x * 3), '#14285a');
    return L.add(estrella(0.16, 0.04), M4(0.28, 0.5, 0.64, 0.4, -0.1), '#fff6e0');
  },
  puesto: () => mostrador('#6a452b', '#9a6c42', '#2f8a54', '#fff6e0', 3),
  surtido: () => mostrador('#6a452b', '#9a6c42', '#2f6fd0', '#fff6e0', 5),
  cara() {
    const L = mostrador('#4b2f68', '#e0a92e', '#7a3cb0', ORO, 7);
    L.add(ESF(0.24, 12, 9), M4(0, 3.18, -1.05), '#c77af0').add(CIL(0.13, 0.22, 0.14, 8), M4(0, 2.97, -1.05), ORO);
    for (const a of [0, TAU / 3, (TAU * 2) / 3])
      L.add(CONO(0.06, 0.3, 5), M4(Math.sin(a) * 0.2, 3.08, -1.05 + Math.cos(a) * 0.2, 0, Math.cos(a) * 0.3, -Math.sin(a) * 0.3), ORO);
    return L;
  },
  caldero: () => olla(new Lote(), 0, 1, '#3d4456', '#5fd07f', 3),
  ollas: () => olla(olla(new Lote(), -1.2, 0.95, '#3d4456', '#5fd07f', 3), 1.2, 1.1, '#b9762a', '#ff5a4a', 8),
  /** El puesto de Krampus: mesa baja con tapete, dos cuernos por postes y el contrato encima. Sin toldo, que detrás está él. */
  pacto() {
    const r = azar(13),
      L = new Lote().add(CAJA(3.7, 0.66, 0.84, 0.02), M4(0, 0.36, 0), '#1c1226');
    tablas(L, 3.8, 0.7, 9, 0.36, 0.45, '#3b2a48', r);
    for (const q of [-1, 1])
      L.add(CAJA(0.08, 0.7, 0.9, 0.02), M4(q * 1.88, 0.36, 0), '#33243f').add(
        CAJA(0.24, 0.16, 0.24, 0.04),
        M4(q * 1.78, 0.06, 0.4),
        '#1c1226',
      );
    /* tapete: cae en picos con borla */
    L.add(CAJA(4.02, 0.07, 1.18, 0.03), M4(0, 0.77, 0), '#6a3fa8').add(CAJA(4.06, 0.05, 0.1, 0.015), M4(0, 0.79, 0.56), ORO);
    for (let i = 0; i < 7; i++) {
      const x = -1.71 + i * 0.57,
        h = i % 2 ? 0.34 : 0.48;
      L.add(CONO(0.4, h, 4), M4(x, 0.77 - h / 2, 0.575, Math.PI / 4, 0, Math.PI, 1, 1, 0.16), i % 2 ? '#8a5fd0' : '#6a3fa8').add(
        ESF(0.045, 7, 5),
        M4(x, 0.75 - h, 0.6),
        ORO,
      );
    }
    /* el contrato: pergamino con las puntas enrolladas, letra apretada, sello y pluma */
    L.add(CAJA(1.12, 0.03, 0.62, 0.01), M4(0, 0.825, 0.1, 0.12), '#fff1cf')
      .add(CIL(0.05, 0.05, 0.64, 8), M4(-0.56, 0.86, 0.165, 0.12, LLANO), '#e6cf9a')
      .add(CIL(0.05, 0.05, 0.64, 8), M4(0.56, 0.86, 0.033, 0.12, LLANO), '#e6cf9a')
      .add(CIL(0.09, 0.1, 0.035, 9), M4(0.32, 0.855, 0.26), '#d0293a')
      .add(CAJA(0.06, 0.02, 0.2, 0.005), M4(0.3, 0.842, 0.36, 0.3), '#a11d2c')
      .add(CONO(0.055, 0.5, 5), M4(-0.3, 1.08, -0.16, 0, 0.3, -0.5, 1, 1, 0.3), '#c4161f')
      .add(CIL(0.08, 0.1, 0.12, 8), M4(-0.42, 0.87, -0.2), '#1c1226');
    for (let i = 0; i < 4; i++)
      L.add(
        CAJA(i === 3 ? 0.3 : 0.56 - (i % 2) * 0.08, 0.02, 0.028, 0.006),
        M4(-0.12 - (i === 3) * 0.12, 0.843, 0.3 - i * 0.115, 0.12),
        '#5a4a5e',
      );
    for (const s of [-1, 1]) {
      L.add(
        cuerno(
          [
            [s * 1.95, 0, -0.55],
            [s * 2.12, 0.7, -0.57],
            [s * 2.16, 1.4, -0.56],
            [s * 1.98, 2.05, -0.53],
            [s * 1.6, 2.5, -0.5],
            [s * 1.12, 2.66, -0.48],
          ],
          [0.27, 0.25, 0.21, 0.16, 0.1, 0.02],
          22,
          '#7d6840',
          '#efe3bd',
          11,
        ),
        M4(),
        '#fff',
      );
      L.add(ARO(0.28, 0.06), M4(s * 2.0, 0.24, -0.55, 0, LLANO), ORO);
      for (const a of [0.4, 2.2, 4])
        L.add(ESF(0.14, 6, 4), M4(s * 1.98 + Math.sin(a) * 0.3, 0.05, -0.55 + Math.cos(a) * 0.3, a, 0, 0, 1.1, 0.8, 1), '#5b5470');
    }
    for (const [x, h] of VELAS) {
      L.add(CIL(0.075, 0.1, h, 8), M4(x, 0.8 + h / 2, 0.2), '#efe3ee').add(CIL(0.15, 0.17, 0.035, 9), M4(x, 0.82, 0.2), '#d9c6dc');
      for (const a of [0.3, 2, 4.4])
        L.add(
          ESF(0.035, 6, 4),
          M4(x + Math.sin(a) * 0.08, 0.8 + h * (0.5 + 0.12 * a), 0.2 + Math.cos(a) * 0.08, 0, 0, 0, 1, 2.2, 1),
          '#fff8ff',
        );
    }
    return L;
  },
  /** Las llamas de sus velas, con el material que brilla. */
  velas() {
    const L = new Lote();
    for (const [x, h] of VELAS) L.add(CONO(0.075, 0.26, 6), M4(x, 0.95 + h, 0.2), new T.Color(3.4, 1.6, 7));
    return L;
  },
  /** Chimenea de ladrillo con calcetines y nieve encima. */
  casa() {
    const r = azar(21),
      L = new Lote()
        .add(CAJA(2.3, 0.2, 1.8, 0.06), M4(0, 0.09, 0), '#6a7488')
        .add(CAJA(1.75, 2.7, 0.86, 0.02), M4(0, 1.5, -0.14), '#3a1a1e');
    /* hiladas de ladrillo, al tresbolillo: unos salen más que otros */
    for (let i = 0; i < 9; i++) {
      const y = 0.31 + i * 0.265,
        m = i % 2;
      for (let j = 0; j < 5; j++) {
        const x = -0.84 + j * 0.42 + (m ? 0 : 0.1);
        if (i < 5 && Math.abs(x) < 0.5) continue;
        L.add(
          CAJA(0.4, 0.235, 0.34, 0.03),
          M4(x, y, 0.4 + r(-0.02, 0.05), r(-0.03, 0.03), 0, r(-0.03, 0.03)),
          tono(r(0, 1) < 0.3 ? '#8f3626' : '#c25a3e', r(0.82, 1.12)),
        );
      }
      for (const q of [-1, 1])
        for (const z of [-0.36, 0.06])
          L.add(CAJA(0.3, 0.235, 0.4, 0.03), M4(q * 0.86, y, z + m * 0.06, 0, 0, r(-0.03, 0.03)), tono('#b04e36', r(0.8, 1.12)));
    }
    /* arco de dovelas y hogar negro */
    L.add(CAJA(1.05, 1.28, 0.3, 0.02), M4(0, 0.84, 0.2), '#170d14');
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) / 7) * Math.PI;
      L.add(
        CAJA(0.27, 0.3, 0.42, 0.03),
        M4(-Math.cos(a) * 0.62, 1.1 + Math.sin(a) * 0.4, 0.42, 0, 0, LLANO - a),
        i === 3 ? '#e8dcc0' : tono('#d8b890', r(0.86, 1.06)),
      );
    }
    /* repisa con nieve, y el tiro */
    L.add(CAJA(2.3, 0.16, 1.36, 0.05), M4(0, 1.74, 0.06), '#8a5a34').add(CAJA(2.12, 0.1, 1.24, 0.03), M4(0, 1.62, 0.06), '#5a3a22');
    for (const q of [-1, 1]) L.add(CAJA(0.2, 0.3, 0.2, 0.05), M4(q * 0.85, 1.46, 0.56), '#5a3a22');
    nieve(L, 0.9, 0.3, 0.1, M4(-0.5, 1.84, 0.5), 2);
    L.add(CAJA(2.14, 0.2, 1.36, 0.05), M4(0, 2.78, 0), '#8a3626').add(CAJA(1.96, 0.14, 1.2, 0.04), M4(0, 2.94, 0), '#a8432f');
    nieve(L, 2.16, 1.4, 0.3, M4(0, 3.02, 0), 4);
    for (const x of [-0.45, 0.45])
      L.add(CIL(0.17, 0.2, 0.42, 9), M4(x, 3.34, -0.1), '#b5654a').add(CIL(0.2, 0.2, 0.07, 9), M4(x, 3.54, -0.1), '#8a3626');
    for (const [x, z, g, c] of [
      [-0.05, 0.42, 0.4, '#6b4326'],
      [0.05, 0.32, -0.4, '#8a5a34'],
      [0, 0.38, 0.05, '#7a4a2a'],
    ])
      L.add(CIL(0.085, 0.095, 0.84, 8), M4(x, 0.29 + (g === 0.05) * 0.14, z, g, 0, LLANO), c);
    /* calcetines colgados, con la puntera doblada */
    for (const [x, c, p] of [
      [-0.72, '#d0293a', 0.06],
      [0.66, '#2f9a50', -0.08],
    ])
      L.add(
        tubo(
          [
            [x, 1.52, 0.78],
            [x + p * 0.2, 1.3, 0.79],
            [x + p * 0.4, 1.12, 0.8],
            [x + 0.1, 1.0, 0.82],
            [x + 0.24, 1.0, 0.84],
          ],
          [0.1, 0.1, 0.11, 0.12, 0.07],
          0,
          8,
          8,
        ),
        M4(),
        c,
      )
        .add(ESF(0.085, 8, 6), M4(x + 0.24, 1.0, 0.84), NIEVE)
        .add(CIL(0.13, 0.13, 0.13, 9), M4(x, 1.55, 0.78), NIEVE);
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
      L.add(CONO(0.21, h, 6), M4(x, 0.46 + h / 2, 0.36 + h * 0.1), new T.Color(r, g, b));
    return L;
  },
  /** Una puerta suelta en mitad de la nieve: al otro lado es de noche. */
  puerta() {
    const r = azar(17),
      L = new Lote();
    for (let i = 0; i < 2; i++)
      L.add(CAJA(2.5 - i * 0.3, 0.13, 1.3 - i * 0.3, 0.04), M4(0, 0.06 + i * 0.12, 0), tono('#7a8399', 0.9 + i * 0.15));
    /* marco: dos jambas de sillares y un arco de madera con su clave */
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++)
        L.add(
          CAJA(0.34 + (i % 2) * 0.1, 0.43, 0.5, 0.045),
          M4(s * (0.95 + (i % 2) * 0.03), 0.45 + i * 0.44, 0, 0, 0, r(-0.02, 0.02)),
          tono('#8b6a4c', r(0.82, 1.12)),
        );
      L.add(CAJA(0.09, 2.6, 0.2, 0.02), M4(s * 0.74, 1.5, 0.06), '#4a321e');
    }
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) / 7) * Math.PI;
      L.add(
        CAJA(0.46, 0.34, 0.5, 0.04),
        M4(-Math.cos(a) * 0.96, 3 + Math.sin(a) * 0.42, 0, 0, 0, LLANO - a),
        i === 3 ? ORO : tono('#8b6a4c', r(0.85, 1.12)),
      );
    }
    L.add(CAJA(1.5, 2.9, 0.1, 0.02), M4(0, 1.62, -0.08), '#2a2360').add(
      CIL(0.74, 0.74, 0.1, 18),
      M4(0, 2.9, -0.08, 0, LLANO, 0, 1, 1, 0.62),
      '#2a2360',
    );
    /* la noche de dentro: más clara hacia el centro, luna y estrellas */
    L.add(CIL(0.62, 0.62, 0.05, 20), M4(0, 1.6, -0.03, 0, LLANO, 0, 1, 1, 1.9), '#3b3490').add(
      CIL(0.42, 0.42, 0.05, 20),
      M4(0, 1.55, 0, 0, LLANO, 0, 1, 1, 1.9),
      '#5548c0',
    );
    L.add(CIL(0.33, 0.33, 0.06, 16), M4(0, 2.5, 0.03, 0, LLANO), NIEVE)
      .add(ARO(0.34, 0.045, 18), M4(0, 2.5, 0.05), ORO)
      .add(CAJA(0.05, 0.24, 0.05, 0.01), M4(0, 2.6, 0.08), '#14101f')
      .add(CAJA(0.2, 0.05, 0.05, 0.01), M4(0.08, 2.5, 0.08), '#14101f');
    for (const [x, y, k] of [
      [-0.45, 1.95, 0.1],
      [0.42, 2.0, 0.075],
      [-0.2, 1.2, 0.13],
      [0.28, 0.78, 0.1],
      [-0.5, 0.62, 0.075],
      [0.14, 1.62, 0.07],
    ])
      L.add(estrella(k, 0.03), M4(x, y, 0.05, 0, 0, k * 20), '#ffd21f');
    nieve(L, 1.5, 0.66, 0.2, M4(0, 3.62, 0), 3);
    for (const s of [-1, 1]) nieve(L, 0.6, 0.6, 0.12, M4(s * 1.02, 3.26, 0, 0, 0, s * -0.5), s + 3);
    return L;
  },
  /** Bola de adivina en tres garras. */
  azar() {
    const L = pie(2).add(
      masa(
        [
          [0.5, 0.5, 0.5],
          [0.6, 0.44, 0.44],
          [0.95, 0.26, 0.26],
          [1.2, 0.3, 0.3],
          [1.34, 0.42, 0.42],
          [1.4, 0.4, 0.4],
          [1.42, 0.02, 0.02],
        ],
        { n: 9, sub: 1, col: (a, y) => tono('#8b95ad', y < 0.62 ? 0.8 : y > 1.3 ? 1.15 : 1) },
      ),
      M4(),
    );
    L.add(ESF(0.43, 16, 11), M4(0, 1.78, 0), '#b04ad0')
      .add(ESF(0.16, 9, 6), M4(-0.16, 1.98, 0.3, 0, 0, 0, 1, 1, 0.5), '#f0c0ff')
      .add(ARO(0.32, 0.05), M4(0, 0.97, 0, 0, LLANO), ORO);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + 0.5,
        u = Math.sin(a),
        v = Math.cos(a);
      L.add(
        tubo(
          [
            [u * 0.3, 1.34, v * 0.3],
            [u * 0.52, 1.56, v * 0.52],
            [u * 0.53, 1.86, v * 0.53],
            [u * 0.36, 2.12, v * 0.36],
          ],
          [0.09, 0.075, 0.055, 0.015],
          0,
          7,
          6,
        ),
        M4(),
        ORO,
      );
    }
    return L.add(estrella(0.15, 0.04), M4(0.08, 1.76, 0.42), '#fff1b0');
  },
  /** Una calavera de Krampus con los cuernos puestos: quien la patea, pelea. */
  reto() {
    const L = pie(5).add(
      masa(
        [
          [0.5, 0.17, 0.2, 0, 0.16],
          [0.64, 0.25, 0.27, 0, 0.12],
          [0.84, 0.36, 0.34, 0, 0.02],
          [1.1, 0.44, 0.42, 0, -0.03],
          [1.32, 0.34, 0.34, 0, -0.04],
          [1.42, 0.04, 0.04, 0, -0.04],
        ],
        { n: 14, sub: 2, col: (a, y) => tono('#e8dcc0', y < 0.7 ? 0.82 : 1) },
      ),
      M4(),
    );
    for (const s of [-1, 1]) {
      L.add(ESF(0.13, 9, 7), M4(s * 0.17, 0.96, 0.33, s * 0.3, 0, s * 0.3, 1.1, 0.95, 0.6), '#1c1226')
        .add(ESF(0.055, 7, 5), M4(s * 0.16, 0.95, 0.41), '#ff3a2a')
        .add(CAJA(0.27, 0.07, 0.12, 0.02), M4(s * 0.18, 1.1, 0.37, s * 0.3, 0, s * 0.35), '#cbbd98');
      L.add(
        cuerno(
          [
            [s * 0.32, 1.2, -0.04],
            [s * 0.62, 1.34, -0.1],
            [s * 0.82, 1.62, -0.06],
            [s * 0.76, 1.96, 0.06],
            [s * 0.56, 2.16, 0.16],
          ],
          [0.15, 0.14, 0.11, 0.07, 0.015],
          14,
          '#8f1420',
          '#ff5a4a',
          7,
        ),
        M4(),
        '#fff',
      );
    }
    L.add(CONO(0.06, 0.14, 3), M4(0, 0.81, 0.37, 0, 0, 0, 1, 1, 0.5), '#1c1226');
    for (let i = 0; i < 5; i++)
      L.add(
        CAJA(0.065, 0.13, 0.05, 0.012),
        M4(-0.15 + i * 0.075, 0.6, 0.375 - Math.abs(i - 2) * 0.02, (i - 2) * 0.16),
        i % 2 ? '#fff6dc' : '#e8dcc0',
      );
    return L;
  },
  /** Dos picos nevados sobre el pedestal, cada uno con sus cuernos: vienen dos. */
  montana() {
    const L = pie(7);
    for (const [x, z, R, h, s] of [
      [-0.32, 0.08, 0.56, 1.75, 3],
      [0.4, -0.1, 0.46, 1.25, 8],
    ]) {
      const borde = (a) => h * (0.52 + 0.1 * Math.sin(a * 3 + s) + 0.07 * Math.sin(a * 5 + s * 2));
      L.add(
        masa(
          [0, 0.2, 0.4, 0.6, 0.8, 0.94, 1].map((t) => [
            t * h,
            R * Math.pow(1 - t, 0.85) + 0.02,
            R * Math.pow(1 - t, 0.85) + 0.02,
            0.06 * Math.sin(t * 5 + s),
            0,
          ]),
          {
            n: 11,
            sub: 1,
            f: (a, y) => 1 + 0.16 * Math.sin(a * 4 + s + y * 2) + 0.06 * Math.sin(a * 7 - y * 5),
            col: (a, y) => (y > borde(a) ? NIEVE : tono('#66728c', 0.9 + 0.2 * Math.sin(a * 4 + s))),
          },
        ),
        M4(x, 0.46, z),
      );
      const X = x + 0.06 * Math.sin(5 + s);
      for (const q of [-1, 1])
        L.add(
          cuerno(
            [
              [X + q * 0.03, 0.34 + h, z],
              [X + q * 0.19, 0.42 + h, z],
              [X + q * 0.25, 0.58 + h, z],
              [X + q * 0.17, 0.72 + h, z + 0.03],
            ],
            0.06,
            7,
            '#8f1420',
            '#ff5a4a',
          ),
          M4(),
          '#fff',
        );
    }
    return L;
  },
  /** Tarro de galletas con la tapa de tela. */
  tarro() {
    const L = new Lote()
      .add(
        masa(
          [
            [0, 0.2, 0.2],
            [0.03, 0.3, 0.3],
            [0.14, 0.34, 0.34],
            [0.42, 0.33, 0.33],
            [0.54, 0.25, 0.25],
            [0.6, 0.27, 0.27],
          ],
          { n: 16, sub: 1, col: (a, y) => (y > 0.44 ? '#e9f8ff' : a > 5.1 && a < 5.75 ? '#ffffff' : '#a9d8f2') },
        ),
        M4(),
      )
      .add(
        masa(
          [
            [0.6, 0.31, 0.31],
            [0.57, 0.37, 0.37],
            [0.68, 0.31, 0.31],
            [0.76, 0.22, 0.22],
            [0.78, 0.02, 0.02],
          ],
          {
            n: 20,
            sub: 1,
            f: (a, y) => 1 + (y < 0.62 ? 0.1 : 0.02) * Math.sin(a * 10),
            col: (a, y) => (Math.sin(a * 5) > 0 ? '#e2323a' : '#c4202c'),
          },
        ),
        M4(),
      )
      .add(ARO(0.29, 0.03), M4(0, 0.62, 0, 0, LLANO), ORO);
    /* las galletas se ven pegadas al cristal */
    for (const [a, y, g] of [
      [-0.5, 0.2, 0.3],
      [0.1, 0.28, -0.5],
      [0.62, 0.17, 0.9],
      [1.5, 0.25, 0.2],
      [-1.4, 0.26, 0.5],
    ]) {
      const u = Math.sin(a),
        v = Math.cos(a);
      L.add(CIL(0.13, 0.13, 0.04, 11), M4(u * 0.325, y, v * 0.325, a, LLANO), '#d99a4e');
      for (const q of [0, 2.1, 4.2])
        L.add(
          ESF(0.022, 5, 4),
          M4(
            u * 0.35 + Math.cos(a) * Math.cos(q + g) * 0.065,
            y + Math.sin(q + g) * 0.065,
            v * 0.35 - Math.sin(a) * Math.cos(q + g) * 0.065,
          ),
          '#4a2a1a',
        );
    }
    return L;
  },
  /** Faro de madera con soga, farol y tejadillo nevado. */
  baliza() {
    const r = azar(31),
      L = new Lote();
    /* la base: un corro de piedras con la nieve metida entre ellas */
    L.add(CIL(1.42, 1.6, 0.42, 14), M4(0, 0.2, 0), '#4a5268');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      L.add(
        CAJA(0.74, 0.5, 0.44, 0.07),
        M4(Math.sin(a) * 1.5, 0.22 + r(-0.03, 0.05), Math.cos(a) * 1.5, a, r(-0.1, 0.02), r(-0.05, 0.05)),
        tono('#77819a', r(0.8, 1.14)),
      );
    }
    L.add(
      masa(
        [
          [0.4, 1.36, 1.36],
          [0.5, 1.2, 1.2],
          [0.62, 0.6, 0.6],
          [0.72, 0.2, 0.2],
        ],
        { n: 20, sub: 1, f: (a) => 1 + 0.06 * Math.sin(a * 5), col: NIEVE },
      ),
      M4(),
    );
    L.add(
      tubo(
        [
          [0, 0.2, 0],
          [0.05, 1.5, 0.02],
          [-0.03, 3, 0],
          [0, 4.4, 0],
        ],
        0.29,
        0.17,
        10,
        9,
      ),
      M4(),
      '#a8763e',
    );
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      L.add(CAJA(0.15, 1.15, 0.15, 0.03), M4(Math.sin(a) * 0.45, 0.85, Math.cos(a) * 0.45, a, -0.5), '#7a5230');
    }
    for (const y of [1.55, 2.5, 3.45])
      for (let j = 0; j < 3; j++)
        L.add(ARO(0.27 - y * 0.018, 0.052), M4(0.03, y + j * 0.085, 0, j, LLANO + 0.06), j === 1 ? '#e0a92e' : ORO);
    /* farol: suelo, cuatro montantes, cristales encendidos y tejado de tablillas */
    L.add(CAJA(1.12, 0.13, 1.12, 0.04), M4(0, 4.32, 0), '#8f1a24').add(CAJA(0.76, 0.84, 0.76, 0.02), M4(0, 4.8, 0), '#ffd95a');
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        L.add(CAJA(0.15, 0.96, 0.15, 0.025), M4(x * 0.42, 4.8, z * 0.42), '#e2323a').add(
          CAJA(0.1, 0.34, 0.1, 0.02),
          M4(x * 0.3, 4.13, z * 0.3, Math.atan2(x, z), -0.7),
          '#7a5230',
        );
    for (let i = 0; i < 4; i++)
      L.add(CAJA(0.74, 0.07, 0.05, 0.012), M4(Math.sin(i * LLANO) * 0.42, 4.8, Math.cos(i * LLANO) * 0.42, i * LLANO), '#c4202c');
    L.add(CONO(0.98, 0.72, 4).rotateY(Math.PI / 4), M4(0, 5.62, 0), '#8f1a24').add(CAJA(1.24, 0.09, 1.24, 0.03), M4(0, 5.28, 0), '#c4202c');
    nieve(L, 1.26, 1.26, 0.52, M4(0, 5.56, 0), 2, 3.4);
    L.add(CIL(0.035, 0.035, 0.5, 5), M4(0, 6.2, 0), HIERRO).add(estrella(0.2, 0.05), M4(0, 6.45, 0, 0.78), ORO);
    /* banderines sueltos para que se mueva la silueta */
    return L.add(CONO(0.17, 0.5, 3), M4(0.34, 3.96, 0.1, 0, 0, -1.75, 1, 1, 0.2), '#e2323a').add(
      CONO(0.15, 0.44, 3),
      M4(-0.32, 3.82, 0.1, 0, 0, 1.8, 1, 1, 0.2),
      NIEVE,
    );
  },
  /** Tótem de tres caras talladas, cada una con su genio. */
  totem() {
    const L = pie(11);
    const g2 = (x, a) => Math.exp(-((x / a) ** 2));
    /* la cara sale de la propia madera: arco de las cejas, cuencas, pómulos y boca hundida */
    const talla = (a, h) => {
      const b = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      return (
        1 +
        0.018 * Math.sin(a * 11 + h * 7) +
        0.13 * g2(h - 0.61, 0.07) * g2(b - 0.35, 0.5) -
        0.13 * g2(h - 0.45, 0.09) * g2(b - 0.4, 0.24) +
        0.1 * g2(h - 0.27, 0.09) * g2(b - 0.72, 0.26) -
        0.1 * g2(h - 0.15, 0.07) * g2(b, 0.42)
      );
    };
    const cara = (y, R, c, o, g, ceja, boca) => {
      const s = Math.sin(g),
        k = Math.cos(g),
        en = (x = 0, h = 0, z = 0, rz = 0, rx = 0, ...e) => M4(x * k + z * s, y + h, -x * s + z * k, g, rx, rz, ...e);
      L.add(
        masa(
          [
            [0, R * 0.9, R * 0.86],
            [0.07, R, R * 0.96],
            [0.4, R * 1.03, R],
            [0.72, R * 0.98, R * 0.94],
            [0.8, R * 0.86, R * 0.82],
            [0.81, 0.02, 0.02],
          ],
          { n: 36, sub: 5, e: 3, f: talla, col: (a, h) => (h < 0.06 || h > 0.73 ? o : c) },
        ),
        M4(0, y, 0, g),
      );
      for (const q of [-1, 1])
        L.add(ESF(0.115, 12, 8), en(q * 0.2, 0.455, R * 0.87, 0, 0, 1.15, 0.95, 0.75), '#fff6e0')
          .add(ESF(0.05, 9, 6), en(q * 0.175, 0.44, R * 0.87 + 0.075, 0, 0, 1, 1, 0.6), '#14101f')
          .add(
            tubo(
              [
                [q * 0.05, 0.575 - ceja * 0.16, R + 0.075],
                [q * 0.2, 0.6 + Math.abs(ceja) * 0.06, R + 0.05],
                [q * 0.39, 0.57 + ceja * 0.2, R * 0.8],
              ],
              [0.05, 0.062, 0.02],
              0,
              8,
              7,
            ),
            en(),
            o,
          );
      /* pico */
      L.add(
        tubo(
          [
            [0, 0.55, R * 0.94],
            [0, 0.42, R + 0.13],
            [0, 0.3, R + 0.15],
            [0, 0.24, R + 0.07],
          ],
          [0.035, 0.085, 0.075, 0.015],
          0,
          8,
          8,
        ),
        en(),
        o,
      );
      if (boca === 'recta')
        L.add(
          tubo(
            [
              [-0.24, 0.08, R * 0.85],
              [-0.1, 0.15, R * 0.96],
              [0.1, 0.15, R * 0.96],
              [0.24, 0.08, R * 0.85],
            ],
            [0.015, 0.035, 0.035, 0.015],
            0,
            9,
            6,
          ),
          en(),
          '#21141c',
        );
      else L.add(ESF(0.22, 14, 8), en(0, 0.14, R * 0.86, 0, 0, 1.1, 0.48, 0.4), '#21141c');
      if (boca === 'dientes')
        for (let i = 0; i < 6; i++) {
          const x = ((i % 3) - 1) * 0.12 + (i > 2 ? 0.03 : 0);
          L.add(CONO(0.045, 0.11, 6), en(x, i > 2 ? 0.085 : 0.205, R * 0.94 - x * x, 0, i > 2 ? 0 : Math.PI), '#fff6e0');
        }
      if (boca === 'lengua')
        L.add(
          tubo(
            [
              [0.01, 0.14, R * 0.88],
              [0.03, 0.11, R + 0.1],
              [0.045, 0, R + 0.13],
              [0.05, -0.1, R + 0.1],
            ],
            [0.06, 0.085, 0.085, 0.02],
            0,
            8,
            8,
          ),
          en(),
          '#ff7a8a',
        );
    };
    cara(0.48, 0.54, '#2f8a54', '#1d5a38', 0.05, 0.4, 'dientes');
    cara(1.29, 0.49, '#c8262f', '#861019', -0.16, -0.35, 'recta');
    cara(2.1, 0.45, '#2f6fd0', '#1b4388', 0.12, 0.25, 'lengua');
    /* orejas de madera, plumas en la cara de arriba y una estrella de copete */
    for (const q of [-1, 1]) {
      L.add(
        tubo(
          [
            [q * 0.44, 1.7, 0],
            [q * 0.68, 1.78, -0.02],
            [q * 0.8, 2, -0.06],
          ],
          [0.14, 0.1, 0.01],
          0,
          7,
          7,
        ),
        M4(),
        '#861019',
      );
      for (let i = 0; i < 4; i++) {
        const a = 0.75 - i * 0.34,
          l = 0.36 - i * 0.045;
        L.add(
          ESF(1, 10, 6),
          M4(q * (0.4 + Math.cos(a) * l), 2.42 + Math.sin(a) * l, -0.1 - i * 0.02, 0, 0, q * a, l, 0.09, 0.045),
          i % 2 ? '#fff6e0' : ORO,
        );
      }
    }
    return L.add(CIL(0.3, 0.4, 0.16, 8), M4(0, 2.97, 0), ORO).add(estrella(0.38, 0.12), M4(0, 3.4, 0, 0.1), '#ffd21f');
  },
  /** El trineo: costados de perfil curvo, patines que se enroscan y, si va `cargado`, el saco detrás. */
  trineo(cargado = true) {
    const L = new Lote(),
      lado = (s) => {
        s.moveTo(-1.55, 0.52);
        s.lineTo(1.0, 0.52);
        s.bezierCurveTo(1.55, 0.52, 1.86, 0.86, 1.82, 1.3);
        s.bezierCurveTo(1.8, 1.62, 1.48, 1.66, 1.42, 1.42);
        s.bezierCurveTo(1.36, 1.16, 1.0, 1.06, 0.5, 1.08);
        s.bezierCurveTo(-0.2, 1.1, -0.72, 1.3, -1.0, 1.86);
        s.bezierCurveTo(-1.18, 2.2, -1.62, 2.24, -1.76, 1.94);
        s.bezierCurveTo(-1.86, 1.5, -1.76, 0.92, -1.55, 0.52);
      };
    L.add(CAJA(1.7, 0.12, 2.9, 0.03), M4(0, 0.58, -0.15), '#7a1018').add(CAJA(1.66, 0.1, 2.6, 0.02), M4(0, 0.68, -0.15), '#5a3a22');
    const C = silueta(lado, 0.1);
    for (const s of [-1, 1]) {
      L.add(C, M4(s * 0.88, 0, 0), '#d0222c');
      /* filete dorado por el canto de arriba y voluta pintada */
      L.add(
        tubo(
          [
            [s * 0.88, 1.36, 1.5],
            [s * 0.88, 1.16, 1.1],
            [s * 0.88, 1.1, 0.5],
            [s * 0.88, 1.16, -0.2],
            [s * 0.88, 1.44, -0.72],
            [s * 0.88, 1.9, -1.04],
            [s * 0.88, 2.16, -1.36],
            [s * 0.88, 2.06, -1.7],
          ],
          0.065,
          0.065,
          22,
          6,
        ),
        M4(),
        ORO,
      );
      L.add(ARO(0.2, 0.035, 16), M4(s * 0.96, 0.84, 1.1, LLANO), ORO)
        .add(ARO(0.27, 0.035, 16), M4(s * 0.96, 1.2, -1.28, LLANO), ORO)
        .add(estrella(0.15, 0.04), M4(s * 0.96, 1.2, -1.28, LLANO), ORO);
      for (const z of [-0.5, 0, 0.5]) L.add(ESF(0.06, 7, 5), M4(s * 0.95, 0.82, z), ORO);
      /* patín: sube por delante y se enrosca */
      L.add(
        tubo(
          [
            [s * 0.8, 0.14, -1.9],
            [s * 0.8, 0.08, -1.2],
            [s * 0.8, 0.08, 0.6],
            [s * 0.8, 0.1, 1.5],
            [s * 0.8, 0.34, 2.24],
            [s * 0.8, 0.86, 2.5],
            [s * 0.8, 1.2, 2.24],
            [s * 0.8, 1.08, 1.96],
            [s * 0.8, 0.88, 2.06],
          ],
          0.085,
          0.06,
          34,
          6,
        ),
        M4(),
        ORO,
      );
      for (const z of [-1.2, -0.1, 0.95])
        L.add(
          tubo(
            [
              [s * 0.8, 0.1, z - 0.16],
              [s * 0.84, 0.34, z],
              [s * 0.8, 0.56, z + 0.04],
            ],
            0.06,
            0.06,
            4,
            6,
          ),
          M4(),
          '#d99a1c',
        );
    }
    /* frente curvo, respaldo acolchado y asiento */
    for (const [y, z, g] of [
      [0.68, 1.42, -0.95],
      [0.94, 1.7, -0.45],
      [1.24, 1.8, 0.05],
    ])
      L.add(CAJA(1.72, 0.34, 0.09, 0.02), M4(0, y, z, 0, g), '#b81a24');
    L.add(CAJA(1.68, 1.3, 0.12, 0.03), M4(0, 1.36, -1.62, 0, -0.08), '#b81a24').add(
      CAJA(1.64, 0.36, 0.66, 0.08),
      M4(0, 0.88, -0.55),
      '#7a1018',
    );
    for (const s of [-1, 1])
      L.add(CAJA(0.8, 0.22, 0.72, 0.1), M4(s * 0.41, 1.12, -0.52, 0, 0, s * -0.02), '#3f8f5a').add(
        ESF(0.05, 7, 5),
        M4(s * 0.41, 1.235, -0.52, 0, 0, 0, 1, 0.5, 1),
        ORO,
      );
    if (!cargado) return L;
    /* saco lleno, regalos que asoman y nieve en el morro */
    L.add(
      masa(
        [
          [0.7, 0.3, 0.2],
          [0.78, 0.66, 0.34],
          [1.2, 0.74, 0.38],
          [1.66, 0.62, 0.34],
          [1.9, 0.44, 0.3],
          [2.02, 0.5, 0.34],
          [1.96, 0.3, 0.2],
        ],
        {
          n: 18,
          sub: 2,
          f: (a, y) => 1 + (y > 1.5 ? 0.07 : 0.035) * Math.sin(a * 7 + y * 2),
          col: (a, y) => tono('#a8763e', y > 1.96 ? 0.6 : 1 + 0.08 * Math.sin(a * 7)),
        },
      ),
      M4(0, 0, -1.15),
    );
    for (const [x, y, z, c, l, g] of [
      [-0.24, 2.08, -1.15, '#2f6fd0', ORO, 0.4],
      [0.22, 2.02, -1.1, '#2f9a50', '#fff6e0', -0.3],
      [0.02, 2.2, -1.25, '#e2323a', '#fff6e0', 0.1],
    ])
      L.add(CAJA(0.36, 0.36, 0.36, 0.03), M4(x, y, z, g, 0.12, g * 0.6), c)
        .add(CAJA(0.38, 0.38, 0.09, 0.02), M4(x, y, z, g, 0.12, g * 0.6), l)
        .add(CAJA(0.09, 0.38, 0.38, 0.02), M4(x, y, z, g, 0.12, g * 0.6), l);
    return nieve(L, 1.1, 0.34, 0.1, M4(0.1, 1.5, 1.62), 3);
  },
};

/** Chimenea de tejado por la que cabe un duende, con el hueco a la vista. */
const tiro = () => {
  const r = azar(41),
    L = new Lote().add(CAJA(1.3, 1.6, 1.3, 0.03), M4(0, 0.72, 0), '#5a2018');
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 6; k++)
      for (let j = 0; j < 3; j++) {
        const a = i * LLANO,
          x = -0.48 + j * 0.48 + (k % 2 ? 0.07 : -0.07);
        L.add(
          CAJA(0.45, 0.225, 0.16, 0.025),
          M4(
            Math.sin(a) * 0.67 + Math.cos(a) * x,
            0.1 + k * 0.255,
            Math.cos(a) * 0.67 - Math.sin(a) * x,
            a + r(-0.03, 0.03),
            0,
            r(-0.03, 0.03),
          ),
          tono(r(0, 1) < 0.25 ? '#8f3626' : '#c25a44', r(0.8, 1.14)),
        );
      }
  L.add(CIL(0.55, 0.55, 0.08, 14), M4(0, 1.72, 0), '#0a0810');
  for (let i = 0; i < 4; i++) {
    const a = i * LLANO;
    L.add(CAJA(1.8, 0.2, 0.42, 0.05), M4(Math.sin(a) * 0.7, 1.64, Math.cos(a) * 0.7, a), tono('#8a3626', r(0.9, 1.1)));
    nieve(L, 1.5, 0.4, 0.15, M4(Math.sin(a) * 0.72, 1.76, Math.cos(a) * 0.72, a), i + 1, 3);
  }
  return L;
};
/** Regalo con la tapa algo torcida y un lazo de dos vueltas con las puntas colgando. */
const paquete = () => {
  const L = new Lote()
    .add(CAJA(0.78, 0.62, 0.78, 0.05), M4(0, 0.33, 0), '#d92632')
    .add(CAJA(0.88, 0.19, 0.88, 0.05), M4(0, 0.7, 0, 0.05, 0.015, 0.02), '#b81824');
  for (const g of [0, LLANO])
    L.add(CAJA(0.22, 0.66, 0.82, 0.02), M4(0, 0.33, 0, g), ORO).add(
      CAJA(0.22, 0.23, 0.92, 0.03),
      M4(0, 0.7, 0, g + 0.05, 0.015, 0.02),
      ORO,
    );
  /* lazo macizo: con agujeros se llena de tinta */
  for (const s of [-1, 1]) {
    L.add(ESF(0.2, 11, 8), M4(s * 0.23, 0.95, 0, 0.3, 0, s * 0.45, 1.3, 0.8, 0.72), ORO)
      .add(ESF(0.1, 8, 6), M4(s * 0.25, 0.97, 0.09, 0.3, 0, s * 0.45, 1.2, 0.6, 0.6), '#d99a1c')
      .add(CAJA(0.15, 0.34, 0.04, 0.012), M4(s * 0.16, 0.83, 0.2, s * 0.3, -1.15, s * 0.5), '#e6ac22')
      .add(CAJA(0.15, 0.24, 0.04, 0.012), M4(s * 0.24, 0.7, 0.465, s * 0.15, -0.12, s * 0.16), '#e6ac22');
  }
  L.add(ESF(0.12, 9, 7), M4(0, 0.91, 0.02), '#ffdf70');
  /* lunares en el papel */
  for (const [x, y, a] of [
    [-0.24, 0.45, 0],
    [0.25, 0.22, 0],
    [-0.22, 0.16, 1],
    [0.24, 0.46, 1],
    [0.22, 0.2, 2],
    [-0.25, 0.44, 2],
    [0.25, 0.42, 3],
    [-0.24, 0.18, 3],
  ]) {
    const g = a * LLANO;
    L.add(
      CIL(0.055, 0.055, 0.02, 9),
      M4(Math.sin(g) * 0.39 + Math.cos(g) * x, y, Math.cos(g) * 0.39 - Math.sin(g) * x, g, LLANO),
      '#fff1c4',
    );
  }
  return L;
};

export { FORMA, paquete, tiro };
