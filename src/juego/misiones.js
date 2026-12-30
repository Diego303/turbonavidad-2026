/**
 * Misiones. Cada una declara su objetivo y, si le hacen falta, sus ganchos; `Partida` los llama y no sabe cuál es:
 *   plano     nombre del mapa en `mundo/planos.js` (por defecto, el pueblo)      celdas  objetivos que reserva el pueblo (3)
 *   centro    qué se levanta en medio de la plaza en vez del árbol               limpia  se gana sin dejar a nadie en pie
 *   de        cuántos guardias hay al empezar                                    pone    coloca lo suyo, con `J.r`
 *   empieza, paso(dt), frame(dt), baja(m), guia() → puntos a los que lleva la flecha
 *   patea(d, ya)  qué más se puede patear: devuelve a cuántas cosas ha dado
 *   engancha(m)  el gancho ha agarrado a un enemigo
 *   sola  sin la ruleta de habilidades      seguida  partida larga: se ataca manteniendo pulsado, sin frenazo al caer el último ni repetición
 *   pupa(n, de, quien)  si devuelve true, el golpe ya está contado a su manera
 */
import * as T from 'three';
import { VOCES } from './guion.js';
import { brilla } from '../mundo/materiales.js';
import { bandera, casa, faro, hoguera, antena, jaula, reloj, saca, despejada, vacia } from '../mundo/piezas.js';
import { S } from '../nucleo/audio.js';
import { crea } from '../actores/especiales.js';
import { LAB, repone, susto } from './laboratorio.js';
import { ponLoc } from './locuras.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { Soga } from './gancho.js';
import { RIESGO, TIENDA } from './riesgo.js';
import { TI, hyp, v3 } from '../nucleo/util.js';

/* ── oleadas: sirven para la casa, el cazador y Krampus ── */
/** Tres sitios de la empalizada por los que entran, marcados con banderas. */
function entradas(J) {
  J.entradas = [
    [0, -35],
    [-35, 0],
    [35, 0],
  ].map(([x, z]) => {
    const [a, b] = J.w.hueco(J.r, x * 0.94, z * 0.94, 2.5, 1.1);
    bandera(J.w, x * 1.06 + (z ? 2.6 : 0), z * 1.06 + (x ? 2.6 : 0));
    bandera(J.w, x * 1.06 - (z ? 2.6 : 0), z * 1.06 - (x ? 2.6 : 0));
    return v3(a, J.w.h(a, b), b);
  });
}
/** Reparte `n` guardias en `k` oleadas que van a más. */
function reparte(n, k) {
  const l = Array.from({ length: k }, () => []);
  for (let i = 0; i < n; i++)
    l[Math.min(k - 1, Math.floor(k * Math.pow((i + 0.5) / n, 0.85)))].push(QUIEN[(i * 5 + (i >> 2)) % QUIEN.length]);
  return l;
}
const QUIEN = ['pala', 'tira', 'pala', 'mortero', 'tira', 'bruto', 'pala', 'tira'];
/** Anuncia y suelta la siguiente oleada: el suelo avisa 1,5 s antes de que entre alguien. */
function suelta(J, tipos, alEntrar) {
  const o = J.ol;
  tipos.forEach((tipo, i) => {
    const p = J.entradas[(i + o.i) % J.entradas.length];
    o.pend++;
    J.avisa(p, 1.5 + i * 0.4, () => {
      o.pend--;
      alEntrar(J.entra(tipo, p));
    });
  });
}
function pasoOlas(J, dt, cada, alEntrar) {
  const o = J.ol,
    vivos = J.malos.filter((m) => !m.ko && m.tipo !== 'vigia').length,
    n = o.l.length;
  o.t -= dt;
  /* si ya no queda casi nadie, la siguiente no se hace esperar */
  if (o.i >= 0 && vivos + o.pend <= 1) o.t = Math.min(o.t, 1.2);
  if (o.i < n - 1 && o.t <= 0) {
    o.i++;
    o.t = cada;
    J.grande(o.i === n - 1 ? 'Última oleada' : `Oleada ${o.i + 1} de ${n}`, 1.5);
    S.alerta();
    suelta(J, o.l[o.i], alEntrar);
  }
  return o.i === n - 1 && !o.pend && !vivos;
}

/* ── misiones ── */
const MISION = {
  corral: {
    t: 'Abre las jaulas de los renos',
    n: 3,
    fin: 'Vuelve a la entrada',
    pone: (J, o) => o.forEach((c, i) => jaula(J, c.x, c.z, i)),
  },
  antenas: {
    t: 'Derriba las antenas',
    n: 3,
    fin: 'Vuelve a la entrada',
    pone: (J, o) => o.forEach((c, i) => antena(J, c.x, c.z, i)),
  },

  /* 3. Una casa con aguante. Los guardias van a por ella hasta que te ven. */
  vecinos: {
    t: 'Que la casa aguante hasta el amanecer',
    n: 1,
    celdas: 0,
    de: () => 0,
    centro(J) {
      const w = J.w;
      casa(w, 0, 0, 0, J.r);
      J.casa = { hp: 12, max: 12, p: v3(0, w.h(0, 0) + 1.5, 0), col: w.cols.at(-1) };
    },
    pone: entradas,
    empieza(J) {
      const c = J.casa,
        w = J.w;
      J.ol = { l: reparte(J.def.enemigos, 4), i: -1, t: 1.5, pend: 0 };
      J.cuenta = { t: 60, T: 60, txt: 'Amanece en' };
      J.barra = { v: c.hp, m: c.max, txt: 'La casa' };
      c.dana = (n, p) => {
        if (J.fin || !J.vivo) return;
        c.hp = J.barra.v = Math.max(0, c.hp - n);
        S.madera();
        J.sacude(0.2);
        J.polvo(p || c.p, 8);
        if (c.hp <= 0) J.pierde('Has llegado tarde a tu propia puerta');
      };
      /* las balas y las bombas que dan en la casa también cuentan */
      c.col.golpea = () => c.dana(1);
      J.meta = {
        col: c.col,
        da: (m) => c.dana(m.tipo === 'bruto' ? 2 : 1, m.b.p),
        desde: [
          [0, 4.6],
          [0, -4.6],
          [5.6, 0],
          [-5.6, 0],
        ],
      };
      w.metaMapa = null;
    },
    paso(J, dt) {
      const fin = pasoOlas(J, dt, 13, (m) => (m.meta = J.meta));
      if ((J.cuenta.t -= dt) <= 0 || fin) {
        J.cuenta.t = Math.max(0, J.cuenta.t);
        J.cumple(0);
      }
    },
    guia: (J) => J.malos.filter((m) => !m.ko && m.meta && m.est !== 'caza').map((m) => m.b.p),
  },

  /* 4. Tres sacas junto a tres hogueras, y un reloj. */
  correo: {
    t: 'Salva las sacas de cartas',
    n: 3,
    fin: 'Vuelve a la entrada',
    pone: (J, o) =>
      o.forEach((c) => {
        hoguera(J.w, c.x, c.z);
        const [x, z] = J.w.hueco(J.r, c.x + 2.6, c.z + 1.2, 1, 0.6);
        saca(J, x, z);
      }),
    empieza(J) {
      J.cuenta = { t: 90, T: 90, txt: 'Las queman en' };
    },
    paso(J, dt) {
      if (J.obj[0].h) J.cuenta = null;
      else if ((J.cuenta.t -= dt) <= 0) {
        J.cuenta.t = 0;
        J.pierde('Han quemado el correo');
      }
    },
    guia: (J) => (J.obj[0].h ? null : J.sueltos.filter((s) => s.tipo === 'saca' && !s.no).map((s) => s.p)),
  },

  /* 6. La cantina, a oscuras. */
  cantina: {
    t: 'Vacía la cantina',
    limpia: true,
    plano: 'cantina',
    empieza(J) {
      J.velo = { r: 8, noche: true, luces: J.lumbres };
      J.vistaK = 0.7;
      J.linternas = true;
    },
  },

  /* 9. Ahora te buscan a ti. */
  cazador: {
    t: 'Sobrevive a tres oleadas',
    n: 1,
    celdas: 0,
    de: () => 0,
    pone: entradas,
    empieza(J) {
      J.ol = { l: reparte(J.def.enemigos, 3), i: -1, t: 2.2, pend: 0 };
      J.sombra = { t: 9, m: sombra(J.w) };
    },
    /* la sombra de Krampus cruza el pueblo al empezar cada oleada */
    frame(J, dt) {
      const s = J.sombra,
        i = J.ol.i;
      if (i !== s.i) {
        s.i = i;
        if (i >= 0) s.t = 0;
      }
      s.t += dt;
      s.m.visible = s.t < 5;
      const p = J.jug.b.p,
        x = (s.t / 5) * 90 - 45;
      s.m.position.set(p.x + x, J.w.h(p.x, p.z) + 0.5, p.z - 4 + x * 0.2);
    },
    paso(J, dt) {
      if (pasoOlas(J, dt, 32, (m) => m.alerta(false))) J.cumple(0);
    },
    guia: (J) => {
      const l = J.malos.filter((m) => !m.ko);
      return l.length < 5 ? l.map((m) => m.b.p) : [];
    },
  },

  /* 11. Cinco farolas que se apagan solas: hay que tenerlas todas a la vez. */
  farolas: {
    t: 'Enciende las cinco farolas a la vez',
    n: 5,
    celdas: 5,
    fin: 'Vuelve a la entrada',
    apagado: true,
    dura: 60,
    pone(J, o) {
      J.faros = o.map((c) => faro(J, c.x, c.z));
    },
    empieza(J) {
      J.velo = { r: 9, noche: true, luces: J.lumbres };
      J.vistaK = 0.75;
      J.linternas = true;
      for (const f of J.faros)
        f.prende = () => {
          f.t = this.dura;
          J.lumbres.push(f.luz);
          this.cuenta(J);
        };
    },
    cuenta(J) {
      const n = J.faros.filter((f) => !f.viva).length,
        o = J.obj[0];
      if (o.h || o.v === n) return;
      if (n > o.v) return J.cumple(0, n - o.v);
      o.v = n;
      J.pintaObj();
    },
    paso(J, dt) {
      if (J.obj[0].h) {
        J.cuenta = null;
        return;
      }
      let m = 1e9;
      for (const f of J.faros)
        if (!f.viva) {
          f.t -= dt;
          if (f.t <= 0) {
            f.apaga();
            J.lumbres.splice(J.lumbres.indexOf(f.luz), 1);
            this.cuenta(J);
          } else m = Math.min(m, f.t);
        }
      J.cuenta = m < 1e9 ? { t: m, T: this.dura, txt: 'La primera se apaga en' } : null;
    },
  },

  /* 12. No se ve: los pasos de los demás se dibujan. */
  ventisca: {
    t: 'No dejes a nadie en pie',
    limpia: true,
    celdas: 0,
    empieza(J) {
      J.velo = { r: 8.5, noche: false, luces: [] };
      J.vistaK = 0.5;
      J.ruidos = true;
    },
  },

  /* 5. Dos formas de ganar: que no te vean, o que no quede nadie para contarlo. */
  aduana: {
    t: 'Cruza la aduana sin que te vean',
    n: 1,
    plano: 'aduana',
    empieza: (J) => J.sal.abre(),
    paso(J) {
      const vivos = J.malos.filter((m) => !m.ko).length;
      if (!J.pillado && J.vistos) {
        J.pillado = true;
        J.sal.cierra();
        J.obj[0] = { t: 'Te han visto: no dejes a nadie en pie', n: J.malos.length, v: J.bajas };
        J.pintaObj();
        J.grande('Te han visto', 1.5);
      }
      if (!vivos || (!J.pillado && J.sal.toca(J.jug.b.p))) J.gana();
    },
    baja(J) {
      if (J.pillado) J.cumple(0);
    },
    guia: (J) => (J.pillado ? J.malos.filter((m, _, l) => !m.ko && l.filter((q) => !q.ko).length < 5).map((m) => m.b.p) : [J.sal.p]),
  },

  /* 7. Al Afinador no se le tumba: se le ata con el gancho y se le lleva a la salida. */
  afinador: {
    t: 'Atrapa vivo al Afinador con el gancho',
    n: 1,
    celdas: 0,
    fin: 'Llévalo a la entrada',
    pone(J) {
      const [x, z] = J.w.hueco(J.r, 0, -19, 5, 0.9);
      J.afin = crea(J, x, z, 'afin');
    },
    empieza(J) {
      J.atadura = new Soga(J, 9);
    },
    sale: (J) => hyp(J.afin.b.p.x - J.jug.b.p.x, J.afin.b.p.z - J.jug.b.p.z) < 7,
    frame(J) {
      const s = J.atadura,
        a = J.afin;
      s.z();
      if (a.atado && !J.jug.c.rag) s.pon(J.jug.c.j[5], a.c.j[1], 1.06);
      s.f();
    },
    guia: (J) => (J.obj[0].h ? null : [J.afin.b.p]),
  },

  /* 8. Arriba andando, por la rampa que da la vuelta a la torre. */
  torre: {
    t: 'Sube a la torre y calla la voz',
    n: 4,
    plano: 'torre',
    /* primero lo que esté más abajo: es el camino */
    guia(J) {
      const v = J.vivos.find((q) => q.viva);
      return tramo(J) || (v ? [porSenda(J, v)] : []);
    },
    paso: abreTramos,
    frame: mueveTramos,
  },

  /* 10. Sin tiempo lento hasta recuperar el reloj; después, todos lo saben. */
  reloj: {
    t: 'Recupera el reloj',
    n: 1,
    fin: 'Vuelve a la entrada',
    plano: 'camara',
    empieza(J) {
      J.sinReloj = true;
      J.jug.lt = 0;
      reloj(J, 0, 0, () => {
        J.sinReloj = false;
        J.jug.lt = J.jug.ltM;
        J.cumple(0);
        S.lentoSi();
        for (const m of J.malos) if (!m.ko) J.luego(0.6 + hyp(m.b.p.x, m.b.p.z) * 0.05, () => m.alerta(false));
      });
    },
    guia: (J) => (J.obj[0].h ? null : [v3(0, J.w.h(0, 0), 0)]),
  },

  /* 13. El paisaje corre y los remolques no: caerse a la carretera es quedarse atrás. */
  convoy: {
    t: 'Llega a la cabeza y suelta el enganche',
    n: 1,
    plano: 'convoy',
    paso(J, dt) {
      const b = J.jug.b;
      if (b.suelo && !b.sobre && b.p.y < J.w.h(b.p.x, b.p.z) + 0.4) {
        b.p.z += 11 * dt;
        if (Math.random() < 0.3) J.polvo(b.p, 2);
        if (b.p.z > 40) J.pierde('El convoy se ha ido sin ti');
      }
      /* lo que cae a la carretera también se queda atrás */
      const z = 11 * dt,
        suelo = (p) => p.y < J.w.h(p.x, p.z) + 0.7;
      for (const m of J.malos) {
        const g = m.c.rag,
          p = g ? m.c.j[0] : m.b.p;
        if (!suelo(p) || m.lejos) continue;
        if (g) for (let i = 0; i < 15; i++) ((m.c.j[i].z += z), (g.v[i].z += z));
        else m.b.p.z += z;
        if (p.z < 42) continue;
        m.lejos = true;
        if (!m.ko) m.cae(v3(0, 0, 1), 4, 2, 'torre');
      }
      for (const q of J.clav) if (!q.e && suelo(q.p)) q.p.z += z;
      for (const q of J.sueltas) if (q.q && suelo(q.p)) q.p.z += z;
      abreTramos(J);
    },
    guia(J) {
      const b = J.jug.b,
        q = J.vuelta;
      /* desde la carretera, a la rampa de atrás, que es por donde se vuelve a subir: primero a un lado de los remolques */
      if (b.p.y < 1 && !b.sobre) return [b.p.z > q.z - 5 ? q : v3(b.p.x < 0 ? -5 : 5, 0, b.p.z + 1)];
      const l = tramo(J);
      if (l) return l;
      /* los remolques no van en fila: primero a la boca de la pasarela y, ya de frente, al otro lado */
      const s = J.puentes.find((s) => b.p.z > s.z1);
      if (s) return [v3(s.x, b.p.y, b.p.z > s.z0 && Math.abs(b.p.x - s.x) > 0.7 ? s.z0 + 0.8 : s.z1 - 0.8)];
      return J.vivos.filter((v) => v.viva).map((v) => v.p);
    },
    frame(J, dt) {
      J.paisaje.position.z = (TI.value * 17) % J.tramo;
      mueveTramos(J, dt);
    },
  },

  /* 15. Krampus. Las tres fases están en actores/krampus.js. */
  jefe: {
    t: 'Acaba con Krampus',
    n: 1,
    celdas: 0,
    pone(J) {
      /* en claro y lejos de las torres: se le tiene que ver desde el principio */
      let x = 0,
        z = 9;
      for (let i = 0, me = -1; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2,
          X = Math.sin(a) * 9,
          Z = Math.cos(a) * 9,
          n = J.w.libre(X, Z, 1.5) ? Math.min(12, ...J.torres.map((t) => hyp(t[0] - X, t[1] - Z))) + J.r() : -1;
        if (n > me) [me, x, z] = [n, X, Z];
      }
      J.jefe = crea(J, x, z, 'krampus');
    },
    empieza(J) {
      /* al repetir se sigue por la fase a la que se había llegado */
      if (J.run.fase > 1) J.luego(0.8, () => J.jefe.cambia(J.run.fase));
      else J.luego(1.5, () => J.dice('Krampus', VOCES.jefe[0]));
      J.jefe.barra();
    },
    baja(J, m) {
      if (m !== J.jefe) return;
      J.robado = false;
      J.run.fase = 0;
      J.cumple(0);
      /* la escena final: Papá Noel llega andando hasta Cardo */
      const p = J.jug.b.p,
        [x, z] = J.w.hueco(J.r, p.x + 1.8, p.z + 0.6, 0.8, 0.5),
        c = new Cuerpo({ tipo: 'noel', esc: 1.12 });
      c.p.set(x, J.w.piso(x, z, p.y), z);
      c.yaw = Math.atan2(p.x - x, p.z - z);
      c.posa(0.016, J.w);
      J.noel = c;
    },
    frame(J, dt) {
      if (J.noel && !J.vivo) {
        J.noel.posa(dt, J.w);
        J.extras = [J.noel];
        const p = J.jug.b.p.clone().lerp(J.noel.p, 0.5);
        p.y += 1.1;
        J.vistas = [
          [p, 0.6, 9],
          [p, 1.2, 7.5],
          [p, 0.2, 8],
        ];
      }
    },
    guia: (J) => [J.jefe.b.p],
  },

  /* Laboratorio: una habilidad sola, sin recarga de por medio y sin forma de caer. */
  riesgo: RIESGO,
  tienda: TIENDA,
  lab: {
    n: 0,
    sola: true,
    plano: 'lab',
    empieza: (J) => ponLoc(J, J.def.lab, LAB),
    paso: repone,
    pupa: susto,
  },

  /* 14. Tres candados cuesta arriba y, al final, quien no quiere salir. */
  jaula: {
    t: 'Rompe los tres candados',
    n: 3,
    fin: 'Llega hasta la jaula',
    plano: 'monte',
    empieza(J) {
      const c = (J.noel = new Cuerpo({ tipo: 'noel', esc: 1.12 }));
      c.p.copy(J.preso);
      c.posa(0.016, J.w);
    },
    frame(J, dt) {
      const c = J.noel,
        p = J.jug.b.p;
      c.yaw = Math.atan2(p.x - c.p.x, p.z - c.p.z);
      c.posa(dt, J.w);
      J.extras = [c];
    },
  },
};
/** Las barreras y pasarelas se abren en cuanto cae el último de su tramo. */
function abreTramos(J) {
  const c = tabla(J);
  if (c?.rel && vacia(J, c)) releva(J, c);
  for (const q of J.pasos) q.mira();
}
function mueveTramos(J, dt) {
  for (const q of J.pasos) q.pon(dt);
}
/**
 * Hacia dónde seguir por un camino que da vueltas (`J.senda`: puntos en orden, y en `v.nodo`, junto a cuál está cada
 * objetivo). La flecha recta llevaría contra la pared: se señala el punto siguiente.
 */
function porSenda(J, v) {
  const p = J.jug.b.p,
    l = J.senda;
  let i = 0,
    me = 1e9;
  /* la altura pesa: dos vueltas de la rampa pasan casi por el mismo sitio */
  l.forEach((q, k) => {
    const d = hyp(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 5;
    if (d < me) [me, i] = [d, k];
  });
  if (i === v.nodo) return v.p;
  const s = Math.sign(v.nodo - i),
    a = l[i],
    b = l[i + s];
  /* el más cercano puede haber quedado atrás: se mira cuánto se ha andado ya hacia el siguiente */
  const u = ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / ((b.x - a.x) ** 2 + (b.z - a.z) ** 2);
  return u > 0.06 || me < 2.2 ? b : a;
}
/** La plataforma en la que está subido Cardo. */
function tabla(J) {
  const p = J.jug.b.p;
  return J.tramos.find((q) => Math.abs(p.x - q.x) < q.hx + 0.3 && Math.abs(p.z - q.z) < q.hz + 0.3 && Math.abs(p.y - q.y1) < 1.2);
}
/** Segunda tanda: al vaciar una plataforma saltan a ella los de `rel`, con aviso, por las esquinas más lejanas. */
function releva(J, c) {
  const p = J.jug.b.p,
    [a, b, e, f] = c.lim,
    tipos = c.rel,
    da = (x, z) => -hyp(x - p.x, z - p.z),
    libre = (x, z) =>
      !J.w.cols.some(
        (k) =>
          !k.no &&
          k !== c &&
          k.y1 > c.y1 + 0.3 &&
          k.y0 < c.y1 + 1 &&
          Math.abs(x - k.x) < (k.hx ?? k.r) + 0.4 &&
          Math.abs(z - k.z) < (k.hz ?? k.r) + 0.4,
      ),
    sitios = [];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) sitios.push([a + ((b - a) * i) / 4, e + ((f - e) * k) / 4]);
  sitios.sort((u, v) => da(...u) - da(...v));
  c.rel = null;
  c.entran = tipos.length;
  const ya = [];
  for (const t of tipos) {
    const s = sitios.find(([x, z]) => libre(x, z) && ya.every(([u, v]) => hyp(u - x, v - z) > 1.7)) || sitios[ya.length];
    ya.push(s);
    J.avisa(v3(s[0], c.y1, s[1]), 1, () => {
      c.entran--;
      const m = crea(J, s[0], s[1], t);
      m.b.p.y = c.y1 + 0.6;
      m.pp = m.b.p.clone();
      m.c.p.copy(m.b.p);
      m.c.posa(0.016, J.w);
      m.plat = c.lim;
      m.yaw = m.py = Math.atan2(p.x - s[0], p.z - s[1]);
      m.alerta(false);
      J.polvo(m.b.p, 16);
    });
  }
}
/** Dónde está lo que falta para abrir el tramo siguiente, si Cardo está subido a uno que aún está cerrado. */
function tramo(J) {
  const c = tabla(J);
  if (!c || despejada(J, c)) return null;
  return J.malos
    .filter((m) => !m.ko && Math.abs(m.b.p.x - c.x) < c.hx + 0.3 && Math.abs(m.b.p.z - c.z) < c.hz + 0.3 && Math.abs(m.b.p.y - c.y1) < 1.2)
    .map((m) => m.b.p);
}
/** Silueta con cuernos, plana sobre la nieve. */
function sombra(w) {
  const f = new T.Shape();
  f.moveTo(-1.5, -7);
  for (const k of [-1, 1]) {
    const L = (x, y) => f.lineTo(k * x, y),
      Q = (a, b, x, y) => f.quadraticCurveTo(k * a, b, k * x, y),
      /* medio cuerpo de abajo arriba; el otro medio, al revés */
      izq = () => {
        L(1.9, -2.6);
        L(2.6, -4.2);
        L(3.5, -3.8);
        Q(3.4, 0.6, 2.2, 1.6);
        L(0.9, 2);
        L(1.1, 3.6);
        Q(4.6, 4.6, 4.2, 7.6);
        Q(3.2, 5.6, 0.7, 5);
        L(0, 5.2);
      },
      der = () => {
        L(0.7, 5);
        Q(3.2, 5.6, 4.2, 7.6);
        Q(4.6, 4.6, 1.1, 3.6);
        L(0.9, 2);
        L(2.2, 1.6);
        Q(3.4, 0.6, 3.5, -3.8);
        L(2.6, -4.2);
        L(1.9, -2.6);
        L(1.5, -7);
        L(0.5, -7);
        L(0, -3.6);
      };
    k < 0 ? izq() : der();
  }
  f.lineTo(-0.5, -7);
  const m = new T.Mesh(
    new T.ShapeGeometry(f),
    brilla(new T.Color(0.09, 0.15, 0.5), { transparent: true, opacity: 0.6, depthWrite: false }),
  );
  m.rotation.set(-Math.PI / 2, 0, -0.6);
  m.scale.setScalar(1.25);
  m.visible = false;
  w.esc.add(m);
  return m;
}
/** Luces que abren el velo en la oscuridad: las fijas y las linternas de los guardias cercanos. */
function lucesVelo(J) {
  const l = J.velo.luces.slice(0, 8);
  if (J.linternas) {
    const p = J.jug.b.p;
    J.malos
      .filter((m) => !m.ko && m.tipo !== 'vigia')
      .map((m) => [hyp(m.c.p.x - p.x, m.c.p.z - p.z), m])
      .sort((a, b) => a[0] - b[0])
      .slice(0, (16 - l.length) >> 1)
      .forEach(([, { c }]) => {
        l.push([c.p.x, c.p.z, 2.6, 0.9]);
        l.push([c.p.x + Math.sin(c.yaw) * 4, c.p.z + Math.cos(c.yaw) * 4, 3.8, 0.75]);
      });
    for (const f of J.focos) if (!f.m.ko) l.push([f.m.foco.x, f.m.foco.z, 4, 0.9]);
  }
  return l.slice(0, 16);
}

export { MISION, entradas, lucesVelo, pasoOlas, reparte };
