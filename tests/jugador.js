/**
 * Un jugador automático para Riesgo de Nieve, con las reglas de verdad y sin dibujar. Juega igual con todos: se mueve, esquiva con el tiempo de
 * reacción y los fallos de una persona, abre cofres, enciende lo que toque, acaba con el jefe y sube al trineo. De cada personaje solo sabe a
 * qué distancia se pone y cuándo usa lo suyo. Sirve para que una prueba juegue etapas enteras y para compararlos:
 *
 *   node tests/jugador.js <personaje> [semillas] [etapas] [dificultad] [mapa] [jefe]
 *   node tests/jugador.js skup 1,2,3 5 dura
 *
 * No juega como alguien que sabe: compara personajes, no dice lo difícil que es el juego.
 */
import { pathToFileURL } from 'node:url';
import { Partida } from '../src/juego/partida.js';
import { defDe, nuevaRiesgo } from '../src/juego/riesgo.js';
import { E, olvida } from '../src/nucleo/entrada.js';
import { TAU, hyp, rng, v3 } from '../src/nucleo/util.js';
import { conSemilla, palanca } from './ayuda.js';

const DT = 1 / 120,
  /** Segundos que tarda en ver venir algo, y cuántas veces acierta a apartarse. */
  VE = 0.2,
  ACIERTA = 0.72,
  RUMBOS = 16;
/** `lejos`: a qué distancia se pone; `alcance`: desde dónde ataca. `usa`: cuándo pulsa la E, la Q y el golpe; `n`: enemigos a menos de 7 m. */
const MODO = {
  cardo: {
    lejos: 7.5,
    alcance: 15,
    usa({ J, h, e, d, cerca }, pulsa) {
      if (h.t < 0 && h.R.falta <= 0 && cerca > 6) pulsa('lento');
      else if (J.gancho.est === 'libre' && J.gancho.cd <= 0 && d > 4.5 && d < 12 && !e.jefe && Math.random() < 0.2) pulsa('gancho');
    },
    golpea: () => true,
  },
  skup: {
    lejos: 7.5,
    alcance: 15,
    huye: (h) => h.cdE <= 0 && !h.sal,
    usa({ h, e, d, cerca, n }, pulsa) {
      if (h.cdE <= 0 && !h.sal && cerca < 2.6) pulsa('gancho');
      else if (h.cdQ <= 0 && h.hin < 0 && (n >= 3 || (e.jefe && d < 8 && h.ven.de(e) >= 3))) pulsa('lento');
    },
    golpea: ({ h, e, d }) => h.ven.de(e) >= 2 || d < 1.8,
  },
  chupon: {
    lejos: 5.5,
    alcance: 11,
    /* con cuatro cortes, a morder */
    arrima: (h, e) => h.de(e) >= 4,
    usa({ J, r, h, e, d, n }, pulsa) {
      if (!h.ban && h.dep >= 50 && (n >= 3 || r.vida < r.vidaM / 2 || (e.jefe && d < 6))) pulsa('lento');
      else if (J.gancho.est === 'libre' && J.gancho.cd <= 0 && d > 3.5 && d < 11 && h.de(e) >= 3) pulsa('gancho');
    },
    golpea: ({ h, e, d }) => h.de(e) >= 4 || d < 1.8 || e.vida < 45,
  },
  tragaperras: {
    lejos: 7,
    alcance: 13,
    huye: (h) => h.cg > 0 && !h.vue,
    usa({ r, h, cerca }, pulsa) {
      const fuera = h.mon.filter((m) => m.est === 'suelo').length;
      if (h.cdQ <= 0 && fuera >= (r.jefes.some((m) => !m.ko) ? 4 : 6)) pulsa('lento');
      else if (h.cg > 0 && !h.vue && cerca < 2.4) pulsa('gancho');
    },
    golpea: () => true,
  },
  ocas: {
    lejos: 7.5,
    alcance: 14,
    huye: (h) => h.cdE <= 0 && !h.vue,
    usa({ h, e, d, cerca, n }, pulsa) {
      const rojas = h.l.filter((o) => o.est === 'pica' && o.enf > 1).length;
      if (h.cdQ <= 0 && !h.vue && d < 16 && (rojas >= 2 || n >= 3 || (e.jefe && rojas))) pulsa('lento');
      else if (h.cdE <= 0 && !h.vue && cerca < 2.4) pulsa('gancho');
    },
    golpea: () => true,
  },
};
const dist = (a, b) => hyp(a.x - b.x, a.z - b.z),
  menor = (l, f) => l.reduce((m, q) => (m && f(m) <= f(q) ? m : q), null);

/** A dónde va ahora: `{ k, p, c }`. `k`: cúpula, jefe, orbe, caza o pata (acercarse a `c` y patearlo). */
function meta(J, cofres) {
  const r = J.rie,
    l = r.cosas,
    p = J.jug.b.p,
    da = (c) => ({ k: 'pata', p: c.p, c });
  if (r.cen) return { k: 'cupula', p: r.cen.p, rad: r.abarca(r.cen) * 0.7 };
  if (r.fase === 'listo') return da(l.tri);
  const jefe = r.jefes.find((m) => !m.ko);
  if (jefe) return { k: 'jefe', p: jefe.b.p };
  const orbe = l.orbes.find((o) => dist(o.p, p) < 14);
  if (orbe) return { k: 'orbe', p: orbe.p };
  /* los dos primeros minutos, a por cofres y a por galletas para pagarlos */
  if (J.t < 130 && cofres < 5) {
    const c = menor(
      l.l.filter((q) => q.viva && /cofre/.test(q.k) && l.coste(q) <= r.oro),
      (q) => dist(q.p, p),
    );
    if (c) return da(c);
    const e = menor(
      J.malos.filter((m) => !m.ko && !m.duerme),
      (m) => dist(m.b.p, p),
    );
    if (e && J.t < 80) return { k: 'caza', p: e.b.p };
  }
  return da(
    menor(
      l.de('totem').filter((c) => c.viva),
      (c) => dist(c.p, p),
    ) || l.de('baliza')[0],
  );
}
/** Lo que va a dolerle si no se aparta, de lo que ya le ha dado tiempo a ver: `{ x, z, q, ya }`, hacia dónde salir, qué es y si es ahora o nunca. */
function amenaza(J, vivos, avisos) {
  const p = J.jug.b.p;
  let a = null;
  for (const q of avisos)
    if (q.t > VE && dist(q.marca, p) < (q.r || 3.2) + 0.5) a = { x: p.x - q.marca.x, z: p.z - q.marca.z, q, ya: q.fin - q.t < 0.3 };
  for (const b of J.balas) {
    if (b.d === J || b.k === 'bomba' || b.t < VE) continue;
    const l = hyp(b.v.x, b.v.z) || 1,
      x = p.x - b.p.x,
      z = p.z - b.p.z,
      va = (x * b.v.x + z * b.v.z) / l,
      lado = (x * b.v.z - z * b.v.x) / l,
      s = lado > 0 ? 1 : -1;
    if (va > 0 && va / l < 0.26 && Math.abs(lado) < 0.75) a = { x: b.v.z * s, z: -b.v.x * s, q: b, ya: true };
  }
  for (const m of J.rie.jefes) {
    const F = m.franja;
    if (!F || m.ko || F.k < 0.25) continue;
    const s = Math.sin(F.yaw),
      c = Math.cos(F.yaw),
      x = p.x - F.x,
      z = p.z - F.z,
      va = x * s + z * c,
      lado = x * c - z * s,
      u = lado > 0 ? 1 : -1;
    if (va > -1 && va < F.largo && Math.abs(lado) < F.ancho / 2 + 0.6) a = { x: c * u, z: -s * u, q: m, ya: F.k > 0.7 };
  }
  if (a) return a;
  const m = vivos.find((q) => dist(q.b.p, p) < 2.6 * Math.max(1, q.c.esc * 0.8) && (q.gA > 0 || q.ap > 0.15));
  return m ? { x: p.x - m.b.p.x, z: p.z - m.b.p.z, q: m, ya: true } : null;
}

/**
 * Juega la etapa en la que esté `run`. `tope`: segundos de partida; si se acaban, es que se ha quedado atascado. `firme`: ningún golpe lo tumba,
 * para ver solo si la etapa se puede acabar.
 * @returns {{fin:'pasa'|'cae'|'atasco', etapa:number, mapa:string, jefe:string, t:number, tJefe:number, dano:number, peor:number, bajas:number}}
 */
export function juegaEtapa(run, { tope = 420, jefe, firme } = {}) {
  const def = defDe(run),
    etapa = run.etapa;
  if (jefe) def.jefe = jefe;
  const J = new Partida(def, run);
  J.monta();
  olvida();
  E.tac = J.vivo = true;
  const { w, rie: r, per: h, jug: j } = J,
    p = j.b.p,
    M = MODO[J.quien],
    T = w.tam | 0,
    casilla = (x, z) => Math.floor(x + (T >> 1)) * T + Math.floor(z + (T >> 1)),
    o = v3(),
    pulsa = (k) => (E.b[k] = performance.now()),
    visto = new Map(), // amenazas: cuándo la vio y si va a acertar
    pupa = r.pupa.bind(r);
  let dano = 0,
    tJefe = 0,
    peor = 1,
    cofres = 0,
    campo = null,
    tC = -9,
    G = meta(J, 0),
    dir = [0, 0],
    yerra = [0, 0],
    calma = -9,
    aqui = p.clone(), // dónde estaba hace un segundo
    rodea = -9; // hasta cuándo va por el mapa de distancias, sin pensar
  r.pupa = (...a) => {
    /* desde lleno no se cae nunca de un golpe */
    if (firme) r.vida = r.vidaM;
    const v = r.vida;
    pupa(...a);
    dano += Math.max(0, v - r.vida) / r.vidaM;
  };
  for (let i = 0; i < tope / DT && J.vivo && !J.fin; i++) {
    const vivos = J.malos.filter((m) => !m.ko && !m.duerme).sort((a, b) => dist(a.b.p, p) - dist(b.b.p, p)),
      avisos = [...J.marcas, ...J.balas.filter((b) => b.k === 'bomba' && b.d !== J)].filter((q) => q.marca);
    if (i % 24 === 0) {
      const g = meta(J, cofres);
      if (g.k !== G.k) tC = -9;
      G = g;
    }
    /* distancias hasta la meta. Lo que se patea ocupa su casilla: se sale del corro que la rodea */
    if (J.t - tC > 0.6) {
      tC = J.t;
      const ps = [[G.p.x, G.p.z]];
      if (G.c)
        for (let a = 0; a < 24; a++) {
          const R = (G.c.r || 1.6) + (a < 12 ? 1 : 2),
            x = G.p.x + Math.sin((a / 12) * TAU) * R,
            z = G.p.z + Math.cos((a / 12) * TAU) * R;
          if ((a < 12 || ps.length < 3) && w.libre(x, z, 0.4)) ps.push([x, z]);
        }
      if (!w.cg) w.rejilla();
      campo = w.mapa(ps, campo);
    }

    /* a quién apunta, con su pizca de mala puntería */
    J.apunta(p, DT);
    const e = J.mirE || vivos.find((m) => m.jefe && dist(m.b.p, p) < M.alcance + 3),
      d = e ? dist(e.b.p, p) : 99;
    if (e) {
      if (i % 30 === 0) yerra = [(Math.random() - 0.5) * 0.09 * d, (Math.random() - 0.5) * 0.09 * d];
      J.mirE = e;
      J.mir.set(e.b.p.x + yerra[0], e.b.p.y + 1, e.b.p.z + yerra[1]);
    }

    let huye = J.t > calma ? amenaza(J, vivos, avisos) : null;
    if (huye) {
      const v = visto.get(huye.q);
      if (!v || J.t - v.t > 1.5) visto.set(huye.q, { t: J.t, ok: Math.random() < ACIERTA });
      if (!visto.get(huye.q).ok) huye = null;
    }

    if (i % 120 === 0) {
      /* un segundo sin moverse y con sitio adonde ir: está en un rincón */
      if (G.k !== 'cupula' && dist(aqui, p) < 0.5) rodea = J.t + 1.5;
      aqui.copy(p);
    }
    if (i % 11 === 0) {
      dir = J.t < rodea ? sigue() : rumbo(huye);
      palanca(J, p.x + dir[0], p.z + dir[1]);
    }
    if (huye?.ya && j.dash <= 0) {
      if (j.puede) pulsa('finta');
      else if (M.huye?.(h)) pulsa('gancho');
      calma = J.t + 0.3;
    }
    E.bot[0] = 0;
    if (G.k === 'pata' && i % 20 === 0 && dist(G.p, p) < (G.c.r || 1.8) + 1.35) {
      J.mirE = null;
      J.mir.copy(G.p);
      pulsa('pata');
      if (/cofre/.test(G.c.k)) cofres++;
    } else if (e) {
      const q = { J, r, h, e, d, cerca: vivos.length ? dist(vivos[0].b.p, p) : 99, n: vivos.filter((m) => dist(m.b.p, p) < 7).length };
      E.bot[0] = d < M.alcance && e.los !== false ? 1 : 0;
      if (h.cdP <= 0 && d < 2.1 + (e.jefe ? 0.9 : 0) + (M.arrima?.(h, e) ? 2 : 0) && M.golpea(q)) pulsa('pata');
      if (i % 12 === 0) M.usa(q, pulsa);
    }
    J.paso(DT, DT);
    /* lo que no se haya usado en este paso se suelta: si no, dependería del reloj de verdad */
    for (const k in E.b) E.b[k] = 0;
    if (r.jefes.some((m) => !m.ko)) tJefe += DT;
    peor = Math.min(peor, r.vida / r.vidaM);
  }
  palanca(J);
  E.bot[0] = 0;
  E.tac = false;
  const res = {
    fin: J.fin === 'bien' ? 'pasa' : !J.vivo || J.fin ? 'cae' : 'atasco',
    etapa,
    mapa: def.nom,
    jefe: r.turno.join(' y '),
    t: Math.round(J.t),
    tJefe: Math.round(tJefe),
    dano: +dano.toFixed(2),
    peor: +Math.max(0, peor).toFixed(2),
    bajas: J.bajas,
  };
  if (res.fin === 'atasco')
    res.donde = `${p.x.toFixed(1)}, ${p.z.toFixed(1)}, camino de ${G.k} en ${G.p.x.toFixed(1)}, ${G.p.z.toFixed(1)}`;
  return res;

  /** Por donde diga el mapa de distancias, y si no dice nada, a probar. Subido a algo, se baja sin mirar. */
  function sigue() {
    if (w.baja(p.x, p.z, o, campo) && (!w.libre(p.x, p.z, 0.36) || w.libre(p.x + o.x * 0.5, p.z + o.z * 0.5, 0.36))) return [o.x, o.z];
    const a = Math.random() * TAU;
    return [Math.sin(a), Math.cos(a)];
  }
  /** La mejor de dieciséis direcciones, o quieto: acercarse a la meta, guardar las distancias y salir de lo que va a doler. */
  function rumbo(huye) {
    const e = J.mirE,
      pelea = G.k !== 'pata' && G.k !== 'orbe',
      lejos = e && M.arrima?.(h, e) ? 1.1 : M.lejos,
      vivos = J.malos.filter((m) => !m.ko && !m.duerme && dist(m.b.p, p) < 14),
      avisos = [...J.marcas, ...J.balas.filter((b) => b.k === 'bomba' && b.d !== J)].filter((q) => q.marca && q.t > VE),
      /* las monedas, si no están debajo de alguien que pega */
      mon =
        h.mon &&
        h.bol < 8 &&
        menor(
          h.mon.filter((m) => m.est === 'suelo' && !vivos.some((v) => dist(v.b.p, m.b) < (v.jefe ? 4.6 : v.gA > 0 ? 2 : 0))),
          (m) => dist(m.b, p),
        );
    let base = 65535,
      mejor = 1e9,
      me = null;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) base = Math.min(base, campo[casilla(p.x, p.z) + a * T + b]);
    /* en un hueco que la rejilla da por cerrado: primero, salir */
    if (base > 60000) {
      const s = w.salida(p.x, p.z);
      if (s) return [s[0] - p.x, s[1] - p.z].map((v) => v / (hyp(s[0] - p.x, s[1] - p.z) || 1));
      base = 60;
    }
    for (let a = -1; a < RUMBOS; a++) {
      const dx = a < 0 ? 0 : Math.sin((a / RUMBOS) * TAU),
        dz = a < 0 ? 0 : Math.cos((a / RUMBOS) * TAU),
        x = p.x + dx * 1.7,
        z = p.z + dz * 1.7;
      if (a >= 0 && (!w.libre(p.x + dx * 0.8, p.z + dz * 0.8, 0.42) || !w.libre(x, z, 0.42))) continue;
      let c = Math.random() * 0.4 - (dx * dir[0] + dz * dir[1]) * 0.5;
      if (G.k === 'cupula') c += Math.max(0, hyp(x - G.p.x, z - G.p.z) - G.rad) * 5;
      else {
        const k = campo[casilla(x, z)];
        c += (k > 60000 ? base + 5 : k) * (pelea ? (vivos.length ? 0.55 : 1.6) : 3.5);
      }
      for (const m of vivos) {
        const d = hyp(x - m.b.p.x, z - m.b.p.z),
          I = m === e ? lejos : Math.min(lejos, 6);
        if (d < I) c += (I - d) ** 2 * (pelea ? 0.22 : 0.07);
        else if (m === e && pelea) c += (d - I) * 0.35;
      }
      for (const q of avisos) {
        const d = (q.r || 3.2) + 0.5 - hyp(x - q.marca.x, z - q.marca.z);
        if (d > 0) c += 14 + d * 6;
      }
      if (huye) c -= (9 * (dx * huye.x + dz * huye.z)) / (hyp(huye.x, huye.z) || 1);
      if (mon) c += Math.min(12, hyp(x - mon.b.x, z - mon.b.z)) * 0.8;
      if (c < mejor) {
        mejor = c;
        me = [dx, dz];
      }
    }
    return me || sigue();
  }
}
/** Una partida desde la primera etapa hasta caer o pasar `etapas`. Devuelve lo de cada una. Misma semilla, misma partida, en procesos distintos. */
export function juega(per, sem, { etapas = 1, dif = 'media', mapa, ...mas } = {}) {
  return conSemilla(sem * 7 + 3, () => {
    const run = nuevaRiesgo(dif, sem, null, { per, mapa }),
      l = [];
    while (l.length < etapas && (!l.length || l.at(-1).fin === 'pasa')) {
      l.push(juegaEtapa(run, mas));
      /* por la tienda pasa de largo */
      if (run.lugar) {
        run.lugar = null;
        run.etapa++;
      }
    }
    return l;
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [per = 'cardo', sems = '1', etapas = '5', dif, mapa, jefe] = process.argv.slice(2);
  for (const s of sems.split(','))
    for (const q of juega(per, +s, { etapas: +etapas, dif, mapa: mapa && mapa !== '-' ? mapa : undefined, jefe }))
      console.log(JSON.stringify({ per, sem: +s, ...q }));
  process.exit();
}
