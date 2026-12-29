/**
 * Laboratorio: una plaza cerrada para probar habilidades. Nadie cae, los guardias reaparecen y no se toca la partida guardada.
 * Aquí están las cinco mecánicas que no reparte la ruleta. Mismo contrato que `locuras.js`.
 */
import { CAJA, CIL, Lote, M4 } from '../mundo/geo.js';
import { LOCURAS, arrolla, cercaDe, coge, libera, lleva, muro, quitaM, sobre, suelto, tumba } from './locuras.js';
import { FX } from '../nucleo/render.js';
import { MAT } from '../mundo/materiales.js';
import { S, rui, ton } from '../nucleo/audio.js';
import { TAU, TI, amor, ang, clamp, hyp, lerp, pick, rnd, v3 } from '../nucleo/util.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { E } from '../nucleo/entrada.js';
import { Tanda, _m, pinta } from '../actores/rig.js';
import { cajon, petardos } from '../mundo/piezas.js';
import { crea } from '../actores/especiales.js';
import { nivel } from './niveles.js';

const EXTRA = {
  galleta: {
    n: 'Galletas raras',
    d: 'Gigante, y luego diminuto',
    como: 'X para morder. Primero creces: pisas guardias y rompes cajones al andar. Otro mordisco y encoges: nadie te ve y haces la zancadilla.',
    cd: 0.3,
    crea(J) {
      const j = J.jug;
      let k = 0,
        s = 1,
        pz = 0,
        pl = false;
      const talla = () => {
        j.c.esc = 0.94 * s;
        j.b.r = Math.min(1, 0.34 * s);
      };
      return {
        activa: () => k > 0,
        corta() {
          k = 0;
          s = 1;
          talla();
        },
        fin() {
          s = 1;
          talla();
        },
        usa() {
          k = (k + 1) % 3;
          J.ono(['ñam', '¡CRUNCH!', '¡FIUUU!'][k], j.b.p, k ? '' : 'p');
          ton(k === 1 ? 110 : 700, 0.6, 0.25, 'triangle', k === 1 ? 500 : k ? 1900 : 300);
          J.oculto = k === 2;
        },
        paso(dt) {
          s = amor(s, [1, 3, 0.4][k], 7, dt);
          talla();
          J.kVel = k ? 1.15 : 1;
          J.kPata = k === 1 ? 14 : 0;
          J.kAlc = Math.max(0, (s - 1) * 1.3);
          J.kZoom = lerp(1, s, 0.32);
          const v = hyp(j.b.v.x, j.b.v.z),
            d = v3(j.b.v.x, 0, j.b.v.z).normalize();
          if (s > 1.8) {
            arrolla(J, j.b.p, s * 0.42, v > 0.1 ? d : v3(0, 0, 1), 7, 'objeto');
            if (j.b.suelo && (pz += v * dt) > 2.7) {
              pz = 0;
              pl = !pl;
              J.sacude(0.32);
              S.boom(0.28);
              J.polvo(j.b.p, 16, 1.8);
              J.w.ras.pon(j.b.p.x, j.b.p.z, 1.1, 1.6, Math.atan2(d.x, d.z), 1);
              if (pl) J.ono('¡POM!', j.b.p, 'p');
            }
          }
          if (s < 0.6 && v > 3) cercaDe(J, j.b.p, 0.75, (m) => tumba(J, m, d, 6, 2, 'zanca', 9));
        },
      };
    },
  },
  chimeneas: {
    n: 'Chimeneas',
    d: 'Entras por una y sales por otra',
    como: 'X coloca una chimenea donde apuntas. Con dos, todo lo que entra por una sale por la otra: tú, los guardias, los disparos y los petardos.',
    cd: 0.3,
    crea(J) {
      const l = [],
        ya = new Map(); // a cada cosa se le da un respiro antes de volver a entrar
      let t = 0;
      const pasa = (q, p, v) => {
        if (l.length < 2 || (ya.get(q) || 0) > t) return false;
        const i = l.findIndex((c) => hyp(p.x - c.x, p.z - c.z) < 0.95);
        if (i < 0) return false;
        const o = l[1 - i],
          s = hyp(v.x, v.z) || 1;
        p.x = o.x + (v.x / s) * 1.15;
        p.z = o.z + (v.z / s) * 1.15;
        ya.set(q, t + 0.45);
        for (const c of l) {
          J.polvo(v3(c.x, c.y + 1, c.z), 8);
          for (let n = 0; n < 12; n++)
            J.hu.pon(
              c.x + rnd(-0.3, 0.3),
              c.y + 1.4,
              c.z + rnd(-0.3, 0.3),
              rnd(-1, 1),
              rnd(1, 4),
              rnd(-1, 1),
              rnd(0.5, 1.1),
              rnd(0.3, 0.7),
              [0.06, 0.055, 0.07],
              0.8,
              0.5,
              1.4,
            );
        }
        rui(0.25, 0.25, 500, 'bandpass', 1800);
        return true;
      };
      return {
        fin() {
          for (const c of l) quitaM(J, c.m);
        },
        usa(f) {
          const p = J.jug.b.p,
            d = clamp(hyp(J.mir.x - p.x, J.mir.z - p.z), 2.2, 15),
            x = p.x + f.x * d,
            z = p.z + f.z * d;
          if (!J.w.libre(x, z, 0.7)) {
            J.texto('Ahí no cabe', sobre(p));
            S.tic();
            return false;
          }
          if (l.length > 1) quitaM(J, l.shift().m);
          const y = J.w.h(x, z),
            m = suelto(J, formaChimenea, MAT.objeto, 'chimenea'),
            c = v3(x, y, z);
          m.position.copy(c);
          l.push({ x, y, z, m });
          J.ono('¡CLONC!', c);
          S.golpe();
          J.polvo(c, 20);
        },
        paso(dt) {
          const j = J.jug;
          t += dt;
          /* al salir no se dibuja el camino entre las dos */
          if (hyp(j.b.v.x, j.b.v.z) > 1 && pasa(j, j.b.p, j.b.v)) {
            j.pp.copy(j.b.p);
            J.ono('¡FUUU!', j.b.p, 'p');
          }
          for (const m of J.malos) if (!m.ko && hyp(m.b.v.x, m.b.v.z) > 1 && pasa(m, m.b.p, m.b.v)) (m.pp ||= v3()).copy(m.b.p);
          for (const b of J.balas)
            if (b.k !== 'bomba' && b.p.y < J.w.h(b.p.x, b.p.z) + 2.4 && pasa(b, b.p, b.v)) {
              b.d = J;
              b.t = 0;
            }
          for (const s of J.sueltos) if (s.mov && !s.no) pasa(s, s.p, s.v);
          for (const c of l)
            if (Math.random() < dt * 3.6)
              J.hu.pon(
                c.x,
                c.y + 1.9,
                c.z,
                rnd(-0.3, 0.3),
                rnd(0.6, 1.3),
                rnd(-0.3, 0.3),
                rnd(1.2, 2.2),
                rnd(0.4, 0.7),
                [0.75, 0.78, 0.88],
                0.5,
                -0.1,
                2.2,
              );
        },
      };
    },
  },
  eco: {
    n: 'Eco',
    d: 'Tu yo de hace 5 segundos pelea contigo',
    como: 'Pelea un poco y pulsa X: aparece una copia que repite tus últimos 5 segundos, golpes incluidos. Hasta tres a la vez.',
    cd: 0.3,
    crea(J) {
      const j = J.jug;
      let rec = [],
        a = null,
        ec = [];
      const golpea = (e, q) => {
        const [k, d] = q.a;
        if (k === 'b0') {
          e.at = 0.3;
          const o = v3(q.x + d.x * 0.4, q.y + 1.05, q.z + d.z * 0.4);
          J.bala('baston', o, J.apuntaA(o, d, 34, 0.2, 46).multiplyScalar(46), J, { eco: 1 });
          return S.lanza();
        }
        e.pa = 0.34;
        let n = 0;
        cercaDe(J, v3(q.x + d.x, q.y, q.z + d.z), 2.3, (m) => tumba(J, m, d, 13, 4, 'patada') && n++);
        for (const s of J.sueltos)
          if (!s.no && !s.coge && hyp(s.p.x - q.x, s.p.z - q.z) < 2.6) {
            s.tipo === 'cajon' ? J.rompe(s, d) : J.lanzaPetardo(s, d, 16);
            n++;
          }
        if (n) S.patada();
      };
      return {
        accion(k, d) {
          a = [k, d ? d.clone() : v3(Math.sin(j.yaw), 0, Math.cos(j.yaw))];
        },
        usa() {
          if (rec.length < 60) {
            S.tic();
            return false;
          }
          if (ec.length > 2) ec.shift();
          const c = new Cuerpo({ jug: 1, esc: 0.94 });
          c.p.set(rec[0].x, rec[0].y, rec[0].z);
          ec.push({ f: rec, i: 0, v: 0, at: 0, pa: 0, c });
          rec = [];
          J.ono('¡OTRA VEZ!', j.b.p);
          S.lentoSi();
          FX.onda = 0;
        },
        paso(dt) {
          rec.push({ x: j.b.p.x, y: j.b.p.y, z: j.b.p.z, vx: j.b.v.x, vz: j.b.v.z, w: j.yaw, a });
          a = null;
          if (rec.length > 600) rec.shift();
          for (const e of ec) {
            const q = e.f[e.i];
            e.at = Math.max(0, e.at - dt);
            e.pa = Math.max(0, e.pa - dt);
            if (q.a) golpea(e, q);
            if (++e.i >= e.f.length) {
              e.i = 0;
              e.x = ++e.v > 3;
              J.polvo(e.c.p, 8);
            }
          }
          ec = ec.filter((e) => !e.x);
        },
        dibuja(dt) {
          for (const e of ec) {
            const q = e.f[e.i],
              o = e.f[Math.max(0, e.i - 1)],
              k = J.al ?? 1,
              c = e.c;
            c.p.set(lerp(o.x, q.x, k), lerp(o.y, q.y, k), lerp(o.z, q.z, k));
            c.yaw = o.w + ang(o.w, q.w) * k;
            c.vel.set(q.vx, 0, q.vz);
            c.at = e.at / 0.3;
            c.pata = e.pa / 0.34;
            c.posa(dt, J.w);
            J.fant(c);
          }
        },
      };
    },
  },
  rotulador: {
    n: 'Rotulador',
    d: 'Dibujas en la página del tebeo',
    como: 'Mantén X y mueve el ratón: la tinta se vuelve pared y para disparos. Si cierras un círculo, tachas a quien quede dentro.',
    cd: 0,
    crea(J) {
      const w = J.w,
        PASO = 0.7,
        trazos = new Tanda(
          w,
          pinta(CAJA(1, 1, 1, 0.06).clone().translate(0, 0.5, 0), () => '#fff'),
          MAT.cuerda,
          90,
        );
      trazos.m.userData.comun = false;
      let l = [],
        pts = null,
        tin = 1;
      /** ¿Rodea el trazo a un punto? */
      const dentro = (p, q) => {
        let d = false;
        for (let i = 0, k = p.length - 1; i < p.length; k = i++)
          if (p[i].z > q.z !== p[k].z > q.z && q.x < ((p[k].x - p[i].x) * (q.z - p[i].z)) / (p[k].z - p[i].z) + p[i].x) d = !d;
        return d;
      };
      const traza = (a, b) => {
        const L = hyp(b.x - a.x, b.z - a.z),
          x = (a.x + b.x) / 2,
          z = (a.z + b.z) / 2,
          y = Math.min(w.h(a.x, a.z), w.h(b.x, b.z)),
          yaw = Math.atan2(-(b.z - a.z), b.x - a.x),
          h = 1.35 + rnd(-0.12, 0.12);
        l.push({ x, y, z, yaw, L: L + 0.16, h, k: 0.05, t: 9, n: pts, c: muro(w, x, z, L / 2 + 0.05, 0.14, yaw, y - 1, y + h) });
      };
      const cierra = (p) => {
        const a = p[0],
          b = p.at(-1);
        if (p.length < 8 || hyp(a.x - b.x, a.z - b.z) > 2.6) return;
        let n = 0;
        for (const m of J.malos)
          if (!m.ko && m.tipo !== 'vigia' && dentro(p, m.b.p))
            tumba(J, m, v3(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), 3, 9, 'tacha', 1) && n++;
        if (!n) return;
        J.ono('¡TACHADO!', v3((a.x + b.x) / 2, w.h(a.x, a.z), (a.z + b.z) / 2), 'g');
        J.sacude(0.4);
        for (const s of l) if (s.n === p) s.t = Math.min(s.t, 0.35);
      };
      return {
        fin() {
          for (const s of l) w.saca(s.c);
          w.esc.remove(trazos.m);
          trazos.m.geometry.dispose();
          trazos.m.dispose();
        },
        usa() {
          if (tin < 0.15) {
            J.texto('Sin tinta', sobre(J.jug.b.p));
            S.tic();
            return false;
          }
          pts = [v3(J.mir.x, 0, J.mir.z)];
        },
        paso(dt) {
          if (pts && E.k.loco && tin > 0) {
            const u = pts.at(-1),
              dx = J.mir.x - u.x,
              dz = J.mir.z - u.z,
              n = Math.min(6, Math.floor(hyp(dx, dz) / PASO));
            for (let i = 1; i <= n && tin > 0; i++) {
              const a = pts.at(-1),
                b = v3(u.x + (dx * i) / n, 0, u.z + (dz * i) / n);
              if (hyp(b.x - J.jug.b.p.x, b.z - J.jug.b.p.z) > 0.8) traza(a, b);
              pts.push(b);
              tin -= hyp(b.x - a.x, b.z - a.z) / 34;
              rui(0.05, 0.1, rnd(1500, 2600), 'bandpass', 0, 0, 0, 5);
            }
          } else if (pts) {
            cierra(pts);
            pts = null;
          } else tin = Math.min(1, tin + dt / 4);
          for (const s of l) if ((s.t -= dt) <= 0) w.saca(s.c);
          l = l.filter((s) => s.t > 0);
        },
        dibuja(dt) {
          trazos.z();
          for (const s of l) {
            s.k = amor(s.k, s.t < 0.3 ? 0.02 : 1, 16, dt);
            _m.makeRotationY(s.yaw).setPosition(s.x, s.y, s.z);
            trazos.put(_m.scale(v3(s.L, s.h * s.k, 0.26)), '#15101f');
          }
          trazos.f();
        },
      };
    },
  },
  guindilla: {
    n: 'Guindilla',
    d: 'Escupes fuego',
    como: 'Mantén X para echar fuego por la boca. Quien arde sale corriendo sin mirar y prende a los demás. Cuidado con los petardos.',
    cd: 0,
    crea(J) {
      const j = J.jug;
      let gas = 1,
        so = 0,
        seco = false,
        l = []; // los que arden
      const prende = (m) => {
        if (m.ko || m.jefe || m.preso || m.tipo === 'vigia') return;
        coge(m);
        l.push({ m, t: rnd(1.6, 2.8), a: rnd(TAU) });
        J.ono(pick(['¡AY, AY, AY!', '¡QUEMA!', '¡UUUH!']), m.b.p, 'p');
      };
      return {
        usa() {
          if (gas > 0.2) return;
          J.texto('Agua, por favor', sobre(j.b.p));
          S.tic();
          return false;
        },
        paso(dt) {
          const p = j.b.p,
            f = v3(J.mir.x - p.x, 0, J.mir.z - p.z).normalize(),
            on = E.k.loco && gas > 0 && !seco && J.vivo && !J.fin;
          J.kVel = on ? 0.6 : 1;
          l = l.filter((q) => !q.m.ko);
          if (!on) {
            gas = Math.min(1, gas + dt / 2.4);
            if (gas > 0.4) seco = false;
            return;
          }
          if ((gas -= dt / 2.6) <= 0) {
            seco = true;
            J.ono('¡BURP!', p);
            ton(130, 0.5, 0.25, 'sawtooth', 60);
          }
          const h = j.c.j[2];
          for (let i = 0; i < 3; i++) {
            const v = rnd(9, 14),
              a = rnd(-0.24, 0.24),
              c = Math.cos(a),
              s = Math.sin(a);
            J.lz.pon(
              h.x + f.x * 0.3,
              h.y - 0.05,
              h.z + f.z * 0.3,
              (f.x * c - f.z * s) * v,
              rnd(-1.6, 0.6),
              (f.z * c + f.x * s) * v,
              rnd(0.3, 0.55),
              rnd(0.3, 0.6),
              pick([
                [7, 2, 0.3],
                [8, 4, 0.6],
                [6, 1, 0.2],
              ]),
              0.9,
              -2,
              1.6,
            );
          }
          J.destello(v3(p.x + f.x * 2.4, p.y + 1, p.z + f.z * 2.4), '#ff8a3a', 16, 0.1);
          if ((so -= dt) < 0) {
            so = 0.07;
            rui(0.14, 0.2, 700, 'bandpass', 300);
          }
          const en = (q, r) => {
            const a = q.x - p.x,
              b = q.z - p.z,
              d = hyp(a, b);
            return d < 5.6 + r && Math.abs(q.y - p.y) < 2.2 && (a * f.x + b * f.z) / (d || 1) > 0.86;
          };
          for (const m of J.malos) if (en(m.b.p, 0)) prende(m);
          for (const s of J.sueltos)
            if (!s.no && !s.coge && en(s.p, 0.2) && (s.q = (s.q || 0) + dt) > 0.35) s.tipo === 'petardo' ? J.explota(s) : J.rompe(s, f);
        },
        malo(m, dt) {
          const q = l.find((o) => o.m === m);
          if (!q) return libera(m);
          q.a += rnd(-5, 5) * dt + (m.b.pared ? 2.6 : 0);
          lleva(J, m, dt, Math.sin(q.a) * 8, Math.cos(q.a) * 8, q.a);
          const p = m.c.j[1];
          J.lz.pon(
            p.x + rnd(-0.2, 0.2),
            p.y + rnd(-0.6, 0.4),
            p.z + rnd(-0.2, 0.2),
            0,
            rnd(1, 3),
            0,
            rnd(0.25, 0.5),
            rnd(0.25, 0.5),
            [6, 1.8, 0.3],
            0.9,
            -2,
          );
          if (Math.random() < dt * 18)
            J.hu.pon(p.x, p.y + 0.6, p.z, rnd(-0.4, 0.4), 2, rnd(-0.4, 0.4), rnd(0.5, 1), 0.5, [0.1, 0.09, 0.11], 0.6, 0, 1.5);
          cercaDe(J, m.b.p, 1.15, (o) => o !== m && prende(o));
          for (const s of J.sueltos) if (!s.no && s.tipo === 'petardo' && hyp(s.p.x - m.b.p.x, s.p.z - m.b.p.z) < 1) J.explota(s);
          if ((q.t -= dt) > 0 || m.ko) return;
          libera(m);
          tumba(J, m, v3(Math.sin(q.a), 0, Math.cos(q.a)), 5, 2, 'fuego', 1);
        },
        poseM(m) {
          const c = m.c,
            k = (d) =>
              v3(c.p.x + Math.cos(c.yaw) * 0.3 * d, c.p.y + 2 + Math.sin(TI.value * 22 + d) * 0.2, c.p.z - Math.sin(c.yaw) * 0.3 * d);
          c.ma = [k(-1), k(1)];
        },
      };
    },
  },
};
function formaChimenea() {
  const L = new Lote();
  L.add(CAJA(1.5, 1.7, 1.5, 0.05), M4(0, 0.7, 0), '#9a3b2c');
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) {
      const a = (i * Math.PI) / 2,
        s = (k % 2) * 0.6 - 0.3;
      L.add(
        CAJA(0.5, 0.2, 0.06, 0.01),
        M4(Math.sin(a) * 0.76 + Math.cos(a) * s, 0.25 + k * 0.36, Math.cos(a) * 0.76 - Math.sin(a) * s, a),
        '#c25a44',
      );
    }
  L.add(CAJA(1.75, 0.22, 1.75, 0.05), M4(0, 1.62, 0), '#7a2d22');
  L.add(CIL(0.55, 0.55, 0.06, 12), M4(0, 1.75, 0), '#0a0810');
  for (const k of [-1, 1]) {
    L.add(CAJA(1.75, 0.14, 0.3, 0.05), M4(0, 1.78, k * 0.72), '#f4f8ff');
    L.add(CAJA(0.3, 0.14, 1.75, 0.05), M4(k * 0.72, 1.78, 0), '#f4f8ff');
  }
  return L;
}
/** Las trece: primero las de la ruleta. */
const LAB = { ...LOCURAS, ...EXTRA };

/* ── la sala ── */
/** Sin número de nivel: ni carteles, ni voz de Krampus, ni marca. */
const defLab = (id) => ({
  ...nivel(3, 77),
  niv: 0,
  lab: id,
  mision: 'lab',
  nom: LAB[id].n,
  voz: null,
  vozFin: null,
  enemigos: 7,
  cad: 1.35,
  turnos: 1,
});
const QUIEN = ['tira', 'pala', 'tira', 'bruto', 'pala', 'escudo', 'tira', 'mortero'];
/** Un guardia nuevo a más de `lejos` metros de Cardo. */
function nace(J, lejos) {
  const w = J.w,
    p = J.jug.b.p,
    i = (J.nn = (J.nn || 0) + 1);
  for (let k = 0; k < 40; k++) {
    const x = rnd(-19, 19),
      z = rnd(-19, 17);
    if (!w.libre(x, z, 0.9) || hyp(x - p.x, z - p.z) < lejos) continue;
    const m = crea(
      J,
      x,
      z,
      QUIEN[i % QUIEN.length],
      [0, 1, 2].map(() => w.hueco(Math.random, x, z, 6, 0.7)),
    );
    if (J.hu) J.polvo(m.b.p, 20, 1.4);
    return m;
  }
}
/** Repone guardias, cajones y petardos: que siempre haya con qué jugar. */
function repone(J, dt) {
  J.rp = (J.rp ?? 1.5) - dt;
  if (J.rp > 0) return;
  J.rp = 1.6;
  if (J.malos.filter((m) => !m.ko).length < 5) nace(J, 10);
  /* los caídos más viejos se retiran */
  const i = J.malos.length > 20 ? J.malos.findIndex((m) => m.ko && m.c.rag?.t > 3) : -1;
  if (i >= 0) {
    const [m] = J.malos.splice(i, 1);
    J.clav = J.clav.filter((c) => c.e !== m);
  }
  for (const [t, pon] of [
    ['petardo', (x, z) => petardos(J, x, z)],
    ['cajon', (x, z) => cajon(J, x, z, rnd(TAU))],
  ]) {
    if (J.sueltos.filter((s) => s.tipo === t && !s.no).length > 3) continue;
    for (let k = 0; k < 20; k++) {
      const x = rnd(-17, 17),
        z = rnd(-17, 17);
      if (!J.w.libre(x, z, 1) || hyp(x - J.jug.b.p.x, z - J.jug.b.p.z) < 6) continue;
      J.polvo(pon(x, z).p, 12);
      J.w.cg = null;
      break;
    }
  }
  for (const s of J.sueltos) if (s.no && !s.m.visible) J.w.esc.remove(s.m);
  J.sueltos = J.sueltos.filter((s) => !s.no || s.m.visible);
}
/** Aquí los golpes solo asustan. */
function susto(J) {
  J.inv = 0.8;
  FX.dano = 0.35;
  S.dano();
  J.sacude(0.4);
  J.ono('¡AY!', J.jug.b.p);
  return true;
}

export { LAB, defLab, nace, repone, susto };
