/**
 * Habilidades locas: las ocho que reparte la ruleta en historia y que salen de los sacos en Riesgo de Nieve. Se usan con la X.
 * `crea(J)` devuelve los ganchos que necesite cada una; `Partida` los llama y no sabe cuál es:
 *   usa(f)                  al pulsar; devuelve false si no ha hecho nada
 *   paso(dt, dj)            cada paso de simulación
 *   mando(x, z, f, dt, dj)  si devuelve true, sustituye el control de Cardo
 *   gira()                  ángulo que tuerce lo que pide el jugador
 *   malo(m, dt)             mueve a un enemigo `preso`, que mientras tanto no piensa
 *   puede()                 si serviría de algo usarla ahora. Sin ella, siempre
 *   activa() / corta()      sigue encendida / apágala ya y deja a todos como estaban
 *   resto()                 queda algo en marcha que debe terminar aunque se cambie de habilidad
 *   pose(c) / poseM(m)      postura de Cardo (devuelve cuánto se agacha) / de un preso, en cada fotograma
 *   dibuja() / centro() / accion(k, d) / fin()
 * Lo que se mueve no se dibuja en `paso`: guarda dónde estaba (`a`) y se pinta entre los dos puntos.
 */
import * as T from 'three';
import { MAT, matDibujo } from '../mundo/materiales.js';
import { TAU, TI, amor, ang, clamp, hayDOM, hyp, pick, rnd, v3 } from '../nucleo/util.js';
import { base, mueve, rayo, tapa } from '../mundo/fisica.js';
import { CAJA, CIL, ESF, Lote, M4 } from '../mundo/geo.js';
import { S, rui, ton } from '../nucleo/audio.js';
import { E, toma } from '../nucleo/entrada.js';
import { FX } from '../nucleo/render.js';
import { Tanda, _m, _y, _z, pinta } from '../actores/rig.js';
import { reno } from '../mundo/piezas.js';

/* ── herramientas comunes ── */
const FORMAS = {};
/** La forma `k`, que se guarda. Pedirla al montar el nivel evita moldearla a media partida. */
const moldea = (k, f) => (FORMAS[k] ??= f().geo());
/** Malla suelta en la escena. Con `k`, la forma se guarda: poner una habilidad cada 15 s no puede costar un tirón. */
const suelto = (J, f, mat = MAT.objeto, k) => {
  const g = k ? moldea(k, f) : f().geo(),
    m = new T.Mesh(g, mat);
  m.userData.comun = !!k;
  m.castShadow = m.receiveShadow = true;
  return enEscena(J, m);
};
/** Todo lo que pinta una habilidad se apunta en `utiles`: la repetición del final lo vuelve a sacar. */
const enEscena = (J, m) => {
  J.w.esc.add(m);
  J.utiles.add(m);
  return m;
};
const quitaM = (J, m) => {
  J.w.esc.remove(m);
  J.utiles.delete(m);
  if (!m.userData.comun) m.geometry.dispose();
};
/** Los que están en pie a menos de `r` de `p` y a su misma altura: en la torre hay plataformas una encima de otra. */
const cercaDe = (J, p, r, f) => {
  for (const m of J.malos)
    if (!m.ko && m.tipo !== 'vigia' && Math.abs(m.b.p.y - p.y) < 2.2 && hyp(m.b.p.x - p.x, m.b.p.z - p.z) < r + (m.jefe ? 0.8 : 0)) f(m);
};
/** Golpe que no mira el blindaje. Krampus y el Afinador se rigen por sus reglas: si no caen, no les vuelve a dar en 0,4 s. */
const tumba = (J, m, dir, f, ar, como, pt = 0) => {
  if (J.t < (m.toca || 0)) return false;
  m.toca = J.t + 0.4;
  if (!m.jefe) m.hp = 1;
  m.cae(dir.clone(), f, ar, como, pt);
  return true;
};
/** Se lleva por delante lo que haya en un círculo: tumba guardias, rompe cajones y manda lejos los petardos, encendidos. */
const arrolla = (J, p, r, dir, f, como) => {
  let n = 0;
  cercaDe(J, p, r + 0.35, (m) => tumba(J, m, dir, f, 4.5, como) && n++);
  for (const s of J.sueltos)
    if (!s.no && !s.coge && Math.abs(s.p.y - p.y) < 2.2 && hyp(s.p.x - p.x, s.p.z - p.z) < r + s.r) {
      if (s.tipo === 'cajon') J.rompe(s, dir);
      else if (!s.mov) J.lanzaPetardo(s, dir, 16);
    }
  return n;
};
/** ¿Se le puede coger? Los vigías, los jefes y quien ya va atado, no. */
/** Altura sobre el terreno. Un cerro no cuenta; una plataforma, sí. */
const alza = (J, p) => p.y - J.w.h(p.x, p.z);
const apto = (m) => !m.ko && !m.jefe && !m.preso && !m.atado && !(m.tirado > 0) && m.tipo !== 'vigia';
/** Coge a un enemigo: suelta lo que estuviera haciendo y deja de pensar por su cuenta. */
const coge = (m) => {
  m.preso = true;
  m.det = m.ap = m.gA = m.g1 = 0;
  m.c.golpeA = m.c.pitch = 0;
  m.c.boca = null;
  m.c.ojo.setRGB(3.4, 0.8, 0.1);
};
const libera = (m) => {
  m.preso = false;
  m.c.ma = null;
  m.c.giraC = 0;
};
/** Movimiento sencillo de un preso. */
const lleva = (J, m, dt, vx, vz, yaw) => {
  const b = m.b,
    c = m.c;
  b.v.x = amor(b.v.x, vx, 10, dt);
  b.v.z = amor(b.v.z, vz, 10, dt);
  b.v.y -= 24 * dt;
  mueve(J.w, b, dt, { pega: 0.7 });
  m.sujeta();
  m.yaw += clamp(ang(m.yaw, yaw), -1, 1) * Math.min(1, dt * 12);
  c.vel.copy(b.v);
  c.apunta = amor(c.apunta, 0, 8, dt);
  c.aire = amor(c.aire, 0, 12, dt);
};
/** Muro que aparece en plena partida: hay que rehacer el mapa de rutas. */
const muro = (w, ...q) => {
  const c = w.caja(...q);
  w.rehaz(c);
  w.ver++;
  return c;
};
/** Lo más alto por donde se puede correr en un punto: tejados, vallas y remolques, pero no lo que queda por encima de la cabeza. */
const cima = (w, x, z, y) => {
  const h = w.h(x, z);
  let f = h;
  w.cerca(x, z, 0.3, (c) => {
    const a = x - c.x,
      b = z - c.z;
    let lx = 0,
      lz = 0;
    if (c.t === 'c') {
      /* troncos y postes se esquivan */
      if (c.r < 0.9 || hyp(a, b) > c.r) return;
    } else {
      lx = a * c.c - b * c.s;
      lz = a * c.s + b * c.c;
      if (Math.abs(lx) > c.hx || Math.abs(lz) > c.hz) return;
    }
    const t = tapa(c, lx, lz);
    if (base(c, lz) < y + 2.2 && t < h + 9 && t > f) f = t;
  });
  return f;
};
/** La palabra, en letras de tebeo. La anchura sale del número de letras y no de la fuente: el muro mide lo mismo en todas partes. */
const PALABRAS = {};
const palabra = (s) =>
  (PALABRAS[s] ??= (() => {
    const h = 1.9,
      l = 0.9 + s.length * 0.5;
    let t = null;
    if (hayDOM) {
      const c = document.createElement('canvas'),
        q = c.getContext('2d', { willReadFrequently: true }); // sin acelerar, como en `cromos.js`
      c.height = 176;
      c.width = Math.round((l / h) * 176);
      q.font = '400 126px Bangers, sans-serif';
      q.textBaseline = 'middle';
      q.textAlign = 'center';
      q.lineJoin = 'round';
      q.lineWidth = 28;
      q.strokeStyle = '#14101f';
      q.fillStyle = '#ffd21f';
      for (const k of ['strokeText', 'fillText']) q[k](s, c.width / 2, 94, c.width - 56);
      t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
    }
    return {
      l,
      g: new T.PlaneGeometry(l, h),
      mat: matDibujo(t),
    };
  })());
/** Un punto sobre la cabeza de alguien, para los textos. */
const sobre = (p, y = 2.2) => v3(p.x, p.y + y, p.z);
/** Dónde está `k` metros a la izquierda y `d` delante de un cuerpo. */
const lado = (c, k, y, d = 0) => {
  const s = Math.sin(c.yaw),
    q = Math.cos(c.yaw);
  return v3(c.p.x + q * k + s * d, c.p.y + y, c.p.z - s * k + q * d);
};
const SENTADO = [
  [-0.24, 0.1, 0.62],
  [0.24, 0.1, 0.62],
];

/* ── las ocho ──
   `cd` y `cdR`: recarga en historia y en Riesgo. `dur`: lo que dura como mucho en Riesgo (0, de un solo uso). `apaga`: con otra X se corta */
const LOCURAS = {
  cerveza: {
    n: 'Cerveza',
    co: 'Bebe: pegas más y andas torcido',
    d: 'Pegas más fuerte y andas torcido',
    como: 'X para beber. Con cada jarra pegas más, te tuerces más y te entra hipo. A la cuarta, a dormir.',
    cd: 0.8,
    cdR: 14,
    dur: 0,
    crea(J) {
      const j = J.jug,
        m = suelto(
          J,
          () =>
            new Lote()
              .add(CIL(0.13, 0.12, 0.3, 12), M4(), '#e0982a')
              .add(ESF(0.14, 10, 7), M4(0, 0.17, 0, 0, 0, 0, 1, 0.6, 1), '#fff8e6')
              .add(new T.TorusGeometry(0.09, 0.025, 6, 12), M4(0.16, 0, 0), '#c8d3e8'),
          MAT.objeto,
          'jarra',
        );
      m.visible = false;
      let n = 0, // jarras
        t = 0, // lo que queda del efecto
        b = 0, // borrachera, de 0 a 1
        hipo = 2,
        duerme = 0,
        bebe = 0,
        r = 0;
      return {
        activa: () => n > 0,
        corta() {
          n = t = duerme = bebe = 0;
        },
        fin: () => quitaM(J, m),
        usa() {
          if (duerme > 0) return false;
          bebe = 0.7;
          n++;
          t = 11;
          for (let i = 0; i < 4; i++) ton(190 + i * 30, 0.1, 0.16, 'sine', 120, i * 0.13, 0.1);
          J.ono(n < 4 ? 'glub, glub' : '¡PLOM!', j.b.p, 'p');
          if (n === 4) {
            duerme = 3.2;
            J.texto('Zzz', j.b.p);
            S.golpe();
          } else J.texto(['Una y me voy', 'Esta es la última', 'Te quiero mucho'][n - 1], sobre(j.b.p));
        },
        gira: () => (Math.sin(r * 1.9) * 0.75 + Math.sin(r * 0.83 + 2) * 0.55) * b,
        mando(x, z, f, dt) {
          if (duerme <= 0) return false;
          if ((duerme -= dt) <= 0) {
            n = t = 0;
            J.texto('¿Dónde estoy?', sobre(j.b.p));
          }
          j.paso(dt, 0, 0);
          return true;
        },
        paso(dt) {
          r += dt;
          t -= dt;
          bebe -= dt;
          if (t <= 0 && n && n < 4) {
            n--;
            t = n ? 5 : 0;
          }
          b = amor(b, Math.min(1, n / 3), 1.6, dt);
          J.borr = b;
          J.kPata = b * 11;
          if (b > 0.2 && duerme <= 0 && (hipo -= dt) < 0) {
            hipo = rnd(1.6, 3.6) / (0.5 + b);
            const a = rnd(TAU);
            j.b.v.x += Math.cos(a) * 15 * b;
            j.b.v.z += Math.sin(a) * 15 * b;
            J.ono('¡HIP!', j.b.p, 'p');
            ton(420, 0.09, 0.16, 'square', 900);
          }
        },
        pose(c) {
          const z = duerme > 0;
          c.sentado = z ? SENTADO : null;
          c.pitch = z ? -0.7 : 0;
          c.giraC = z ? 0 : Math.sin(TI.value * 2.3) * 0.7 * b;
          c.ma = bebe > 0 ? [lado(c, -0.32, 0.95, 0.1), lado(c, 0.1, 1.62, 0.3)] : null;
          return z ? 1.5 : undefined;
        },
        dibuja() {
          m.visible = bebe > 0;
          if (bebe <= 0) return;
          m.position.copy(lado(j.c, 0.02, 0, 0.26)).setY(j.c.j[2].y + 0.02);
          m.rotation.set(-1.1, j.c.yaw, 0, 'YXZ');
        },
      };
    },
  },
  libro: {
    n: 'Leer un libro',
    co: 'Siéntate a leer: nadie te ve',
    d: 'Nadie sospecha de un señor leyendo',
    como: 'X para sentarte a leer. Los guardias pasan de ti, aunque te estuvieran persiguiendo. Cada página recarga el tiempo lento. Clic: lanzas el libro.',
    cd: 0.4,
    cdR: 16,
    dur: 8,
    apaga: true,
    crea(J) {
      const j = J.jug,
        m = suelto(
          J,
          () => {
            const L = new Lote();
            for (const s of [-1, 1]) {
              L.add(CAJA(0.44, 0.6, 0.05, 0.01), M4(s * 0.21, 0, 0, s * 0.35), '#e8862a');
              L.add(CAJA(0.4, 0.54, 0.06, 0.01), M4(s * 0.21, 0, 0.04, s * 0.35), '#fff6e0');
              L.add(CAJA(0.2, 0.05, 0.02, 0.005), M4(s * 0.21, 0.12, -0.035, s * 0.35), '#ffcf3a');
            }
            return L;
          },
          MAT.objeto,
          'libro',
        ),
        F = [
          '«El mayordomo no había sido.»',
          '«Llovía, como siempre en este libro.»',
          '«Capítulo 7. Siguen sin encontrarlo.»',
          '«Ella cerró la puerta. Él también.»',
          '«Y entonces entró un pingüino.»',
        ];
      m.visible = false;
      let lee = false,
        t = 0,
        pag = 0,
        vuela = null; // el libro, de camino a la cabeza de alguien
      const cierra = () => {
        lee = J.oculto = false;
      };
      return {
        activa: () => lee,
        corta: cierra,
        resto: () => !!vuela && !vuela.f,
        fin: () => quitaM(J, m),
        usa() {
          if (lee) return cierra();
          lee = true;
          t = pag = 0;
          for (const e of J.malos) e.pasa = 0;
          rui(0.2, 0.12, 2400, 'bandpass', 900);
          J.texto('A ver por dónde iba', sobre(j.b.p, 2));
        },
        mando(x, z, f, dt, dj) {
          if (!lee) return false;
          if (toma('b0', 200)) {
            const o = v3(j.b.p.x + f.x * 0.5, j.b.p.y + 1, j.b.p.z + f.z * 0.5);
            cierra();
            vuela = J.bala('bola', o, J.apuntaA(o, f, 30, 0.3, 30).multiplyScalar(30), J, { como: 'libro', m });
            S.lanza();
            return true;
          }
          if (hyp(x, z) > 0.5 && t > 0.4) {
            cierra();
            return false;
          }
          j.b.v.x = j.b.v.z = 0;
          j.paso(dt, 0, 0);
          /* de cara al lector */
          j.yaw += ang(j.yaw, Math.PI / 4) * Math.min(1, dj * 8);
          return true;
        },
        paso(dt) {
          if (!lee) return;
          t += dt;
          J.oculto = t > 0.3;
          if (t - pag * 2.6 > 2.6) {
            J.texto(F[pag++ % F.length], sobre(j.b.p));
            rui(0.15, 0.1, 3000, 'highpass');
            j.suma(1);
          }
          if (t < 0.5) return;
          for (const e of J.malos) {
            if (e.ko || e.jefe || e.tipo === 'afin' || e.est === 'ronda' || e.atur > 0 || (e.pasa += dt) < 0.8) continue;
            e.pasa = 0;
            e.est = 'ronda';
            e.det = e.ap = e.gA = e.g1 = 0;
            e.c.golpeA = 0;
            e.c.boca = null;
            /* los que venían derechos a por él no tienen ronda propia */
            if (!e.meta && !e.plat) e.ruta ||= [0, 1, 2].map(() => J.w.hueco(Math.random, e.b.p.x, e.b.p.z, 6, 0.7));
            J.texto(pick(['Es un señor', 'Buenas tardes', 'Ah, lectura', 'Perdone usted']), e.ojo(v3()));
          }
        },
        pose(c) {
          c.sentado = lee ? SENTADO : null;
          c.ma = lee ? [lado(c, -0.2, 0.72, 0.42), lado(c, 0.2, 0.72, 0.42)] : null;
          c.pitch = lee ? -0.4 : 0;
          return lee ? 1.5 : undefined;
        },
        dibuja() {
          const v = vuela && !vuela.f;
          m.visible = lee || !!v;
          if (v) {
            J.entrePasos(vuela.p, vuela.v, m.position);
            m.rotation.set(TI.value * 17, TI.value * 9, 0);
          } else if (lee) {
            m.position.copy(lado(j.c, 0, 0.66, 0.5));
            m.rotation.set(0.5, j.c.yaw + Math.PI, 0, 'YXZ');
          }
        },
      };
    },
  },
  conga: {
    n: 'Conga',
    co: 'Los guardias te siguen bailando',
    d: 'Se te ponen todos en fila',
    como: 'X pone la música. Los guardias cercanos se agarran a tu cola y te siguen bailando. Llévalos adonde quieras. X otra vez para cortar.',
    cd: 0.6,
    cdR: 22,
    dur: 9,
    apaga: true,
    crea(J) {
      const j = J.jug;
      let on = false,
        t = 0,
        mira = 0,
        fila = [],
        ras = [], // por dónde ha pasado Cardo, un punto cada 18 cm
        bt = 0,
        nb = 0;
      const entra = (m) => {
        coge(m);
        fila.push(m);
      };
      const corta = () => {
        on = false;
        for (const m of fila) {
          libera(m);
          if (m.ko) continue;
          m.atur = 1.3;
          m.est = 'ronda';
          m.alerta(false);
          J.texto('?', m.ojo(v3()));
        }
        fila = [];
      };
      const bote = (k) => Math.abs(Math.sin(TI.value * 6.8 + k));
      return {
        activa: () => on,
        corta,
        usa() {
          if (on) return corta();
          const p = j.b.p;
          on = true;
          t = 16;
          mira = bt = 0;
          J.ono('¡CHA CHA CHÁ!', p);
          for (const m of J.malos) if (apto(m) && Math.abs(m.b.p.y - p.y) < 2.6 && m.b.p.distanceTo(p) < 15) entra(m);
          fila.sort((a, b) => a.b.p.distanceTo(p) - b.b.p.distanceTo(p));
          /* hasta que Cardo ande, el rastro es un corro a su alrededor: si no, se le amontonan encima */
          ras = [];
          for (let i = 0, a = j.yaw + Math.PI, R = 0.3; i < 220; i++) {
            ras.push(v3(p.x + Math.sin(a) * R, p.y, p.z + Math.cos(a) * R));
            R = Math.min(2.4, R + 0.13) + 0.006;
            a += 0.18 / R;
          }
        },
        paso(dt) {
          if (!on) return;
          if ((t -= dt) <= 0) return corta();
          const p = j.b.p;
          if (hyp(ras[0].x - p.x, ras[0].z - p.z) > 0.18) {
            ras.unshift(p.clone());
            if (ras.length > 260) ras.pop();
          }
          fila = fila.filter((m) => !m.ko || libera(m));
          /* quien se cruza con la fila, se une */
          if ((mira -= dt) < 0) {
            mira = 0.1;
            for (const m of J.malos)
              if (apto(m) && [j, ...fila].some((q) => q.b.p.distanceTo(m.b.p) < 2.6)) {
                entra(m);
                J.ono('¡EH!', m.b.p, 'p');
              }
          }
          if ((bt -= dt) < 0) {
            bt += 0.23;
            const k = nb++ % 8,
              a = [0, 0, 5, 5, 7, 7, 5, 0][(nb >> 3) % 8];
            if (k % 2 === 0) ton(110, 0.12, 0.3, 'sine', 45);
            if ([1, 3, 6].includes(k)) rui(0.05, 0.16, 5200, 'highpass');
            if ([0, 3, 6].includes(k)) for (const n of [0, 4, 7]) ton(262 * Math.pow(2, (n + a) / 12), 0.13, 0.05, 'square');
            if (k === 7) ton(1800, 0.05, 0.1, 'triangle');
          }
        },
        malo(m, dt) {
          const i = fila.indexOf(m),
            q = ras[Math.min(ras.length - 1, Math.round((i + 1) * 6.4))],
            dx = q.x - m.b.p.x,
            dz = q.z - m.b.p.z,
            l = hyp(dx, dz) || 1,
            v = Math.min(9.5, l * 7),
            a = i ? fila[i - 1].b.p : j.b.p;
          m.est = 'ronda';
          lleva(J, m, dt, (dx / l) * v, (dz / l) * v, Math.atan2(a.x - m.b.p.x, a.z - m.b.p.z));
        },
        poseM(m) {
          const i = fila.indexOf(m),
            h = (i > 0 ? fila[i - 1] : j).c;
          if (i < 0) return;
          m.c.p.y += bote(i) * 0.16;
          m.c.ma = h.p.distanceTo(m.c.p) < 2 ? [h.j[3].clone(), h.j[6].clone()] : null;
          m.c.giraC = Math.sin(TI.value * 6.8 + i) * 0.5;
        },
        pose(c) {
          if (on) c.p.y += bote(0) * 0.14;
          const k = Math.sin(TI.value * 6.8) * 0.2;
          c.ma = on ? [lado(c, -0.45, 1.5 - k), lado(c, 0.45, 1.5 + k)] : null;
        },
      };
    },
  },
  marioneta: {
    n: 'Marioneta',
    co: 'Apunta a un guardia y manéjalo',
    d: 'Manejas tú a un guardia',
    como: 'Apunta a un guardia y pulsa X: lo llevas con hilos. Te mueves con él y el clic ataca con lo que tenga. X lo suelta, y se cae.',
    cd: 0.4,
    cdR: 20,
    dur: 10,
    apaga: true,
    crea(J) {
      const j = J.jug,
        hilos = new Tanda(
          J.w,
          pinta(CIL(1, 1, 1, 5).clone().translate(0, 0.5, 0), () => '#fff'),
          MAT.cuerda,
          4,
        ),
        cruz = suelto(
          J,
          () => new Lote().add(CAJA(1.1, 0.09, 0.12, 0.02), M4(), '#a8763e').add(CAJA(0.12, 0.09, 1.1, 0.02), M4(), '#a8763e'),
          MAT.objeto,
          'cruz',
        );
      hilos.m.userData.comun = false;
      cruz.visible = false;
      let m = null,
        cd = 0,
        x0 = 0,
        z0 = 0,
        pega = 0;
      const deja = () => {
        const q = m;
        m = J.titere = null;
        J.oculto = false;
        if (!q) return;
        libera(q);
        if (!q.ko) tumba(J, q, v3(Math.sin(q.yaw), 0, Math.cos(q.yaw)), 1.5, 0.6, 'suelta', 1);
      };
      /** El guardia al que se apunta. */
      const elige = () => {
        let e = null,
          mm = 7;
        for (const q of J.malos) {
          const d = hyp(q.b.p.x - J.mir.x, q.b.p.z - J.mir.z) - (q === J.mirE ? 9 : 0);
          if (apto(q) && d < mm && Math.abs(q.b.p.y - j.b.p.y) < 6) {
            mm = d;
            e = q;
          }
        }
        return e;
      };
      /** Lo que hace cada uno con lo que lleva en la mano. */
      const ataca = () => {
        const o = m.boca3(),
          d = v3(J.mir.x - m.b.p.x, 0, J.mir.z - m.b.p.z),
          l = clamp(d.length(), 3, 16);
        d.normalize();
        J.oyen(m.b.p, 12);
        if (m.c.arma === 'lanza') {
          cd = 0.24;
          J.bala('bola', o.addScaledVector(d, 0.4), J.apuntaA(o, d, 30, 0.13, 42).multiplyScalar(42), J);
          S.disparo(1);
          J.destello(o, '#ff8a3a', 20, 0.08);
        } else if (m.c.arma === 'tubo') {
          cd = 1.1;
          const p = v3(m.b.p.x + d.x * l, 0, m.b.p.z + d.z * l),
            T0 = 0.7;
          p.y = J.w.piso(p.x, p.z, m.b.p.y);
          J.bala('bomba', o, v3((p.x - o.x) / T0, (p.y - o.y) / T0 + 8.5 * T0, (p.z - o.z) / T0), J, { g: 17, fin: T0, marca: p });
          S.disparo(0.6);
          S.silba(0.4);
        } else {
          cd = 0.45;
          pega = 0.62;
          rui(0.14, 0.2, 900, 'bandpass', 2400);
          if (m.tipo === 'cencerro') {
            S.cascabel(1.4);
            J.ono('¡TOLÓN!', m.b.p, 'p');
            J.oyen(m.b.p, 26, true);
          }
          cercaDe(J, v3(m.b.p.x + d.x, m.b.p.y, m.b.p.z + d.z), 1.7, (q) => q !== m && tumba(J, q, d, 13, 4, 'pala', 1));
        }
      };
      return {
        activa: () => !!m,
        puede: () => !!elige(),
        corta: deja,
        fin() {
          quitaM(J, cruz);
          hilos.fin();
        },
        usa() {
          if (m) return deja();
          const e = elige();
          if (!e) {
            J.texto('Apunta a un guardia', sobre(j.b.p));
            S.tic();
            return false;
          }
          m = J.titere = e;
          coge(m);
          cd = 0.15;
          pega = x0 = z0 = 0;
          J.oculto = true;
          J.ono('¡TOING!', m.b.p);
          S.muelle();
        },
        mando(x, z, f, dt) {
          if (m?.ko) deja();
          if (!m) return false;
          j.b.v.x = j.b.v.z = 0;
          j.paso(dt, 0, 0);
          x0 = x;
          z0 = z;
          if ((cd -= dt) <= 0 && (toma('b0', 190) || E.bot[0] || E.k.b0)) ataca();
          return true;
        },
        malo(q, dt) {
          const arma = m.c.arma === 'lanza' || m.c.arma === 'tubo';
          lleva(J, m, dt, x0 * 6.4, z0 * 6.4, Math.atan2(J.mir.x - m.b.p.x, J.mir.z - m.b.p.z));
          m.est = 'ronda';
          m.c.golpeA = pega = Math.max(0, pega - dt * 2.6);
          m.c.apunta = arma ? 1 : 0;
        },
        centro: () => (m && !m.ko ? m.c.p : null),
        poseM(q) {
          if (q !== m) return;
          const c = m.c,
            w = Math.sin(TI.value * 6) * 0.22;
          c.p.y += Math.abs(Math.sin(TI.value * 7)) * 0.1 * Math.min(1, hyp(m.b.v.x, m.b.v.z));
          c.ma = c.apunta || c.golpeA > 0 ? null : [lado(c, -0.5, 1.45 - w, 0.2), lado(c, 0.5, 1.45 + w, 0.2)];
        },
        pose(c) {
          const w = (k) => lado(c, 0.32 * k, 1.35 + Math.sin(TI.value * 7 + k) * 0.12, 0.35);
          c.ma = m ? [w(-1), w(1)] : null;
          return m ? 0.5 : undefined;
        },
        dibuja() {
          hilos.z();
          cruz.visible = !!m;
          if (m) {
            const p = m.c.p,
              s = Math.sin(m.c.yaw),
              q = Math.cos(m.c.yaw);
            cruz.position.set(p.x, p.y + 4.6, p.z);
            cruz.rotation.set(Math.sin(TI.value * 7) * 0.2, m.c.yaw, Math.cos(TI.value * 5) * 0.2);
            for (const [i, k] of [
              [2, 0],
              [5, -0.5],
              [8, 0.5],
            ]) {
              const a = m.c.j[i];
              _y.set(p.x + q * k, p.y + 4.6, p.z - s * k).sub(a);
              const l = _y.length();
              _y.multiplyScalar(1 / l);
              J.ejeY(a);
              _m.scale(_z.set(0.025, l, 0.025));
              hilos.put(_m, '#fff');
            }
          }
          hilos.f();
        },
      };
    },
  },
  gravedad: {
    n: 'Sin gravedad',
    co: 'Todo flota y luego cae',
    d: 'Todo flota unos segundos',
    como: 'X quita la gravedad: guardias y cajones flotan sin poder hacer nada. Patéalos y salen dando vueltas. Cuando vuelve, vuelve de golpe.',
    cd: 0.8,
    cdR: 24,
    dur: 0,
    apaga: true,
    crea(J) {
      const w = J.w,
        j = J.jug,
        DURA = J.def.lab ? 6 : J.rie ? 5 : 4,
        /* lo que se ve en pantalla: lo de más lejos ni se entera */
        RADIO = 17;
      let t = 0,
        r = 0,
        l = [], // enemigos
        c = []; // cajones, petardos y regalos
      const cae = () => {
        t = 0;
        w.g = w.peso ?? 1;
        S.boom(0.6);
        J.sacude(0.6);
        J.ono('¡CATAPLOF!', j.b.p, 'g');
        for (const q of l) {
          libera(q.m);
          if (!q.m.ko) tumba(J, q.m, v3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), 2, -6, 'caida', 1);
        }
        for (const { s } of c)
          if (!s.no && !s.mov) {
            s.m.position.copy(s.p);
            s.m.rotation.x = s.m.rotation.z = 0;
            J.polvo(s.p, 6);
            if (s.tipo === 'cajon' && !s.sobre) J.rompe(s);
          }
        l = [];
        c = [];
      };
      return {
        activa: () => t > 0,
        corta: cae,
        usa() {
          if (t > 0) return cae();
          const p = j.b.p,
            y = alza(J, p),
            /* en la torre, solo los de su plataforma */
            entra = (q) => q.distanceTo(p) < RADIO && Math.abs(alza(J, q) - y) < 2.2;
          t = DURA;
          r = 0;
          w.g = 0.02;
          J.ono('¡UUUP!', p);
          ton(90, 1.2, 0.25, 'sine', 700);
          for (const m of J.malos)
            if (apto(m) && entra(m.b.p)) {
              coge(m);
              l.push({ m, h: rnd(1.4, 2.6), y: m.b.p.y });
            }
          for (const s of J.sueltos) if (!s.no && !s.mov && s.m && entra(s.p)) c.push({ s, h: rnd(0.9, 2.4) });
        },
        paso(dt) {
          if (t <= 0) return;
          r += dt;
          if ((t -= dt) <= 0) return cae();
          if (Math.random() < 0.5)
            J.lz.pon(j.b.p.x + rnd(-11, 11), j.b.p.y + 0.1, j.b.p.z + rnd(-11, 11), 0, rnd(0.8, 2), 0, rnd(1, 2), 0.08, [1.4, 2.2, 4], 0.8);
        },
        malo(m, dt) {
          const q = l.find((o) => o.m === m),
            b = m.b,
            k = Math.exp(-0.5 * dt);
          b.v.x *= k;
          b.v.z *= k;
          b.v.y = (Math.max(q.y, w.h(b.p.x, b.p.z)) + q.h + Math.sin(r * 1.7 + q.h * 7) * 0.25 - b.p.y) * 2.2;
          b.suelo = false;
          mueve(w, b, dt, { rebota: 0.8 });
          m.yaw += dt * (q.h - 2) * 2.4;
          m.c.vel.set(0, 0, 0);
          m.c.aire = amor(m.c.aire, 1, 8, dt);
          m.c.apunta = 0;
        },
        poseM(m) {
          const s = TI.value * 5 + m.yaw,
            k = (d) => lado(m.c, 0.6 * d, 1.3 + Math.sin(s + d) * 0.4);
          m.c.ma = [k(-1), k(1)];
        },
        pose(p) {
          if (t <= 0) return;
          p.p.y += Math.min(1, r * 3) * (0.35 + Math.sin(TI.value * 2) * 0.12);
          p.aire = Math.max(p.aire, 0.7 * Math.min(1, r * 3));
        },
        dibuja() {
          if (t <= 0) return;
          const k = Math.min(1, r * 1.4);
          for (const { s, h } of c)
            if (!s.no && !s.mov) {
              s.m.position.set(s.p.x, s.p.y + (h + Math.sin(TI.value * 1.6 + h * 9) * 0.2) * k, s.p.z);
              s.m.rotation.x = r * 0.5 * (h - 1.2);
              s.m.rotation.z = r * 0.4;
            }
        },
      };
    },
  },
  estampida: {
    n: 'Estampida',
    co: 'Los renos cruzan hacia donde apuntas',
    d: 'Silbas y pasan los renos',
    como: 'X silba hacia donde apuntas. Un momento después cruza una manada, por encima de los tejados si hace falta, y se lleva por delante lo que haya. A ti te esquivan.',
    cd: 1.4,
    cdR: 16,
    dur: 0,
    crea(J) {
      const w = J.w,
        VEL = 19,
        VIDA = 2.7;
      let l = [],
        espera = 0,
        dir = null,
        o = null;
      return {
        resto: () => espera > 0 || l.length > 0,
        fin() {
          for (const r of l) quitaM(J, r.m);
          l = [];
        },
        usa(f) {
          if (espera > 0) return false;
          espera = 0.75;
          dir = f.clone();
          o = J.jug.b.p.clone();
          ton(1400, 0.22, 0.16, 'sine', 2300);
          ton(2300, 0.3, 0.16, 'sine', 1500, 0.24);
          J.ono('fiu, fiuuu', o, 'p');
        },
        paso(dt) {
          if (espera > 0 && (espera -= dt) <= 0) {
            J.ono('¡TACATÁ, TACATÁ!', o, 'g');
            for (let i = 0; i < 11; i++) {
              /* la segunda fila va a contrapié: tapa los huecos de la primera */
              const la = ((i % 4) - (i > 3 && i < 8 ? 1 : 1.5)) * 2.1 + rnd(-0.4, 0.4),
                at = -17 - Math.floor(i / 4) * 2.6 - rnd(1.4),
                p = v3(o.x + dir.x * at - dir.z * la, 0, o.z + dir.z * at + dir.x * la),
                m = reno(1.05, i === 0);
              p.y = cima(w, p.x, p.z, o.y);
              m.rotation.order = 'YXZ';
              m.rotation.y = Math.atan2(dir.x, dir.z);
              m.visible = false;
              enEscena(J, m);
              l.push({ m, p, a: p.clone(), d: dir, o, la, q: la, f: rnd(TAU), t: 0, vy: 0, h: 0 });
            }
          }
          const j = J.jug.b.p;
          for (const r of l) {
            const d = r.d,
              p = r.p;
            r.a.copy(p);
            r.t += dt;
            r.f += dt * 17;
            /* cada uno va por su calle; a Cardo lo rodean y vuelven a ella: quien esté justo delante de él también cae */
            const s = (j.x - p.x) * d.x + (j.z - p.z) * d.z,
              jq = (j.z - r.o.z) * d.x - (j.x - r.o.x) * d.z,
              q = r.q;
            r.q = amor(q, s > -0.2 && s < 5.5 && Math.abs(r.la - jq) < 1.6 ? jq + (r.la < jq ? -1.6 : 1.6) : r.la, 12, dt);
            p.x += d.x * VEL * dt - d.z * (r.q - q);
            p.z += d.z * VEL * dt + d.x * (r.q - q);
            /* suben de un salto a lo que tengan delante y bajan a su peso */
            const top = Math.max(...[0, 1.6, 3.2].map((q) => cima(w, p.x + d.x * q, p.z + d.z * q, p.y)));
            if (p.y < top) {
              p.y = amor(p.y, top + 0.1, 11, dt);
              r.vy = 0;
            } else {
              r.vy -= 30 * dt;
              p.y = Math.max(cima(w, p.x, p.z, p.y), p.y + r.vy * dt);
            }
            arrolla(J, p, 0.75, d, 15, 'reno');
            if ((r.h -= dt) < 0) {
              r.h = 0.075;
              if (p.y - w.h(p.x, p.z) < 0.3) w.ras.pon(p.x, p.z, 0.5, 0.6, 0, 0.9);
              J.polvo(p, 1, 1.4);
              if (Math.random() < 0.35) rui(0.05, 0.16, 300, 'lowpass', 90);
            }
            if (r.t > VIDA) quitaM(J, r.m);
          }
          if (l.length) {
            J.tiembla(0.35);
            l = l.filter((r) => r.t <= VIDA);
          }
        },
        dibuja() {
          for (const r of l) {
            r.m.visible = true;
            r.m.position.lerpVectors(r.a, r.p, J.al ?? 1);
            r.m.position.y += Math.abs(Math.sin(r.f)) * 0.55;
            r.m.rotation.x = Math.cos(r.f) * 0.16;
            r.m.scale.setScalar(1.05 * clamp(Math.min(r.t, VIDA - r.t) * 5, 0.01, 1));
          }
        },
      };
    },
  },
  grito: {
    n: 'Bocadillo',
    co: 'Grita: la palabra empuja',
    d: 'Lo que gritas pesa',
    como: 'X grita. La palabra sale volando, empuja a quien pille y se queda clavada como muro unos segundos. Puedes esconderte detrás.',
    cd: 0.7,
    cdR: 7,
    dur: 0,
    crea(J) {
      const w = J.w,
        P = ['¡FUERA!', '¡QUIETO!', '¡A CASA!', '¡SILENCIO!', '¡QUE TE CALLES!'],
        /* de cara a la cámara: se tiene que poder leer */
        YAW = Math.PI / 4,
        DURA = 6;
      let l = [],
        n = 0;
      const quita = (g) => {
        quitaM(J, g.m);
        if (g.c) w.saca(g.c);
        g.x = true;
      };
      return {
        resto: () => l.length > 0,
        fin() {
          l.forEach(quita);
          l = [];
        },
        usa(f) {
          const q = palabra(P[n++ % P.length]),
            p = J.jug.b.p,
            m = new T.Mesh(q.g, q.mat);
          m.userData.comun = true;
          m.visible = false;
          enEscena(J, m);
          const s = v3(p.x + f.x * 1.2, p.y + 1.3, p.z + f.z * 1.2);
          l.push({ m, l: q.l, p: s, a: s.clone(), v: f.clone().multiplyScalar(21), d: f.clone(), t: 0, c: null });
          for (let i = 0; i < 6; i++) ton(150 + rnd(60), 0.32, 0.14, 'sawtooth', 90, i * 0.012, 0.3);
          rui(0.35, 0.28, 900, 'bandpass', 300);
          J.sacude(0.3);
          J.jug.b.v.addScaledVector(f, -6);
          J.oyen(p, 22);
        },
        paso(dt) {
          for (const g of l) {
            g.t += dt;
            g.a.copy(g.p);
            if (g.c) {
              if (g.t > DURA) quita(g);
              continue;
            }
            g.v.multiplyScalar(Math.exp(-1.7 * dt));
            const s = g.v.length(),
              k = Math.min(1, 0.3 + g.t * 2.6),
              r = rayo(w, g.p, g.d, s * dt + 0.4),
              y = w.piso(g.p.x, g.p.z, g.p.y);
            g.p.addScaledVector(g.v, dt);
            g.p.y = amor(g.p.y, y + 0.95 * k, 5, dt);
            if (s > 3.5)
              for (let i = -2; i < 3; i++) {
                const q = i * 0.21 * g.l * k;
                arrolla(J, v3(g.p.x + Math.cos(YAW) * q, y, g.p.z - Math.sin(YAW) * q), 0.7, g.d, 12, 'grito');
              }
            if (s > 2.6 && !r?.c) continue;
            /* se clava y hace de muro */
            g.p.y = y + 0.9;
            g.c = muro(w, g.p.x, g.p.z, g.l / 2 - 0.2, 0.18, YAW, y - 1, y + 1.8);
            g.t = 0;
            S.golpe();
            J.sacude(0.25);
            J.polvo(v3(g.p.x, y, g.p.z), 24, 1.5);
          }
          l = l.filter((g) => !g.x);
        },
        dibuja() {
          for (const g of l) {
            g.m.visible = true;
            g.m.position.lerpVectors(g.a, g.p, J.al ?? 1);
            g.m.rotation.set(0, YAW, g.c ? 0.03 : Math.sin(g.t * 40) * 0.05);
            g.m.scale.setScalar(g.c ? clamp((DURA - g.t) * 6, 0.01, 1) : Math.min(1, 0.3 + g.t * 2.6));
          }
        },
      };
    },
  },
  trineo: {
    n: 'Trineo',
    co: 'Sube y atropella',
    d: 'Derrapas y atropellas',
    como: 'X para subir y bajar. Coge carrerilla: por encima de cierta velocidad te llevas a quien pilles. Patina en las curvas y rebota en las paredes. Puedes disparar en marcha.',
    cd: 0.3,
    cdR: 18,
    dur: 9,
    apaga: true,
    crea(J) {
      const j = J.jug,
        w = J.w,
        m = suelto(J, formaTrineo, MAT.objeto, 'trineo');
      m.visible = false;
      let on = false,
        y = 0,
        lat = 0,
        so = 0,
        po = 0;
      const PIES = [
        [-0.2, 0.5, 0.62],
        [0.2, 0.5, 0.62],
      ];
      const pon = (v) => {
        on = v;
        y = j.yaw;
        J.kZoom = on ? 1.18 : 1;
        J.ono(on ? '¡ARRE!' : '¡SO!', j.b.p, 'p');
        S.madera(0.5);
      };
      return {
        activa: () => on,
        corta: () => pon(false),
        fin: () => quitaM(J, m),
        usa: () => pon(!on),
        mando(x, z, f, dt, dj) {
          if (!on) return false;
          const b = j.b,
            q = hyp(x, z);
          j.pp.copy(b.p);
          j.esperas(dj);
          j.agachado = false;
          let s = b.v.x * Math.sin(y) + b.v.z * Math.cos(y);
          lat = b.v.x * Math.cos(y) - b.v.z * Math.sin(y);
          if (q > 0.1) {
            const a = ang(y, Math.atan2(x, z));
            y += clamp(a, -1, 1) * Math.min(1, dj * (2.2 + 3 / (1 + Math.abs(s) * 0.12)));
            s += (Math.abs(a) < 2.2 ? 20 : -14) * dj * q;
          }
          s = clamp(s * Math.exp(-0.75 * dj), -5, 22);
          lat *= Math.exp(-1.9 * dj);
          b.v.x = Math.sin(y) * s + Math.cos(y) * lat;
          b.v.z = Math.cos(y) * s - Math.sin(y) * lat;
          b.v.y -= 24 * dj;
          const v = hyp(b.v.x, b.v.z);
          mueve(w, b, dj, { rebota: 0.55 });
          if (b.pared && b.pared.v > 7) {
            J.sacude(0.35);
            S.golpe();
            J.ono('¡PUM!', b.p, 'p');
            /* de refilón endereza; de frente, sale hacia atrás */
            const a = ang(y, Math.atan2(b.v.x, b.v.z));
            if (Math.abs(a) < 1.7) y += a * 0.7;
          }
          if (v > 6.5) {
            const d = v3(b.v.x, 0, b.v.z).normalize();
            if (arrolla(J, v3(b.p.x + d.x * 0.7, b.p.y, b.p.z + d.z * 0.7), 0.85, d, v * 0.95, 'trineo')) J.frena(0.05, 0.1);
          }
          if (b.suelo && v > 0.5)
            for (const k of [-0.42, 0.42]) w.ras.pon(b.p.x + Math.cos(y) * k, b.p.z - Math.sin(y) * k, 0.2, 0.7, y, 0.9);
          if (Math.abs(lat) > 3 && (po -= dj) < 0) {
            po = 0.025;
            J.polvo(b.p, 3, 1.5);
          }
          if ((so -= dt) < 0) {
            so = 0.11;
            rui(0.16, Math.min(0.13, v * 0.006) + Math.abs(lat) * 0.012, 1500 + v * 60, 'bandpass', 900);
          }
          if (J.cdA <= 0 && (toma('b0', 190) || (E.bot[0] && J.lanza))) J.ataca(v3(b.p.x + f.x * 0.4, b.p.y + 1.1, b.p.z + f.z * 0.4), f);
          j.yaw = y;
          return true;
        },
        pose(c) {
          c.sentado = on ? PIES : null;
          if (!on) return;
          c.vel.multiplyScalar(0.12);
          return 1.15;
        },
        dibuja() {
          m.visible = on;
          if (!on) return;
          const p = j.c.p,
            s = Math.sin(j.c.yaw) * 0.9,
            c = Math.cos(j.c.yaw) * 0.9,
            h = (k) => w.piso(p.x + s * k, p.z + c * k, p.y);
          m.position.copy(p);
          m.rotation.set(j.b.suelo ? clamp(Math.atan2(h(-1) - h(1), 1.8), -0.45, 0.45) : 0, j.c.yaw, clamp(lat * 0.03, -0.25, 0.25), 'YXZ');
        },
      };
    },
  },
};
/** El mismo trineo con el que se escapa en Riesgo de Nieve. */
/** Las que solo salen en Riesgo. En la historia, el reloj lo lleva Cardo en la Q. */
const PROPIAS = {
  reloj: {
    n: 'Reloj de bolsillo',
    co: 'Todo se frena menos tú',
    como: 'X para el tiempo 3 segundos. Con otra X lo sueltas antes.',
    cdR: 20,
    dur: 3,
    apaga: true,
    crea(J) {
      const j = J.jug;
      return {
        activa: () => j.lento,
        corta() {
          j.lento = false;
          S.lentoNo();
        },
        usa() {
          if (j.lento) {
            this.corta();
            return;
          }
          j.lento = true;
          j.lleno = false;
          j.tic = 0;
          j.lt = j.ltM;
          S.lentoSi();
          FX.onda = 0;
        },
        paso() {},
      };
    },
  },
};
const TODAS = { ...LOCURAS, ...PROPIAS };
function formaTrineo() {
  const L = new Lote();
  L.add(CAJA(0.95, 0.12, 1.9, 0.04), M4(0, 0.42, 0), '#c5202c');
  L.add(CAJA(0.95, 0.5, 0.1, 0.04), M4(0, 0.7, -0.9, 0, -0.2), '#c5202c');
  for (const s of [-1, 1]) {
    L.add(CAJA(0.09, 0.09, 2.3, 0.02), M4(s * 0.42, 0.08, 0.05), '#ffcf3a');
    L.add(CAJA(0.09, 0.09, 0.6, 0.02), M4(s * 0.42, 0.28, 1.25, 0, -0.75), '#ffcf3a');
    for (const q of [-0.6, 0.5]) L.add(CAJA(0.08, 0.36, 0.08, 0.02), M4(s * 0.42, 0.24, q), '#ffcf3a');
  }
  return L;
}

/* ── ponerlas, quitarlas y usarlas ── */
/** Pone la habilidad `id` en J.loc. Si había otra, la retira antes. `de`: de qué lista sale (el laboratorio tiene más). */
function ponLoc(J, id, de = TODAS) {
  quitaLoc(J);
  J.locId = id;
  J.locD = de[id];
  J.loc = J.locD.crea(J);
  J.locCd = 0;
}
/** Retira la habilidad y deja a todos como estaban, aunque se corte a la mitad. Lo que ya va por el aire termina solo. */
function quitaLoc(J) {
  const l = J.loc,
    c = J.jug.c;
  if (!l) return;
  if (l.activa?.()) l.corta?.();
  if (l.resto?.()) J.restos.push(l);
  else l.fin?.();
  J.loc = J.locId = J.locD = J.titere = null;
  J.oculto = false;
  J.kPata = J.kAlc = J.borr = 0;
  J.kVel = J.kZoom = 1;
  c.sentado = c.ma = null;
  c.pitch = c.giraC = 0;
  for (const m of J.malos) if (m.preso) libera(m);
}
/** Pulsar X hacia `f`. Devuelve true si ha hecho algo. */
function usaLoc(J, f) {
  const l = J.loc,
    d = J.locD;
  if (!l || (J.locCd > 0 && !(d.apaga && l.activa()))) {
    S.tic();
    return false;
  }
  if (l.usa(f) === false) return false;
  const on = !!l.activa?.();
  /* si toma el mando de Cardo, la cuerda y la patada que estuvieran a medias se acaban aquí */
  if (on && l.mando) {
    if (J.gancho.est !== 'libre') J.gancho.suelta();
    J.pata = J.jug.dash = 0;
  }
  J.locCd = (J.rie ? J.rie.recarga : d.cd) || 0;
  return true;
}
/** Lo que quedó en marcha de habilidades ya retiradas. */
function pasoRestos(J, dt, dj) {
  if (!J.restos.length) return;
  for (const l of J.restos) l.paso(dt, dj);
  J.restos = J.restos.filter((l) => l.resto() || l.fin?.());
}

export {
  LOCURAS,
  TODAS,
  arrolla,
  cercaDe,
  coge,
  formaTrineo,
  libera,
  lleva,
  moldea,
  muro,
  pasoRestos,
  ponLoc,
  quitaLoc,
  quitaM,
  sobre,
  suelto,
  tumba,
  usaLoc,
};
