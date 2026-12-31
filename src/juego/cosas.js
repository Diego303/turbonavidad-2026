/**
 * Lo que hay repartido por el mapa de Riesgo de Nieve. Todo funciona igual: se le da una patada. Patear es abrir, comprar y activar.
 * Cada tipo de `COSAS` declara:
 *   n, r, choca, alto     nombre, radio para patearlo, radio con el que estorba y altura del letrero
 *   px                    precio, en cofres (lo que vale uno lo dice `Riesgo.precio`)
 *   crea(r, c)            lo que haga falta al colocarlo; lo que lleva dentro se decide aquí, con el azar de la semilla (`c.az`)
 *   ve(r, c)              si toca enseñar el letrero
 *   dice(r, c)            segunda línea del letrero, cuando no hay precio
 *   alPatear(r, c, d)     qué pasa; false si no ha servido de nada
 *   dibuja(r, c, dt)      en cada fotograma, solo aspecto
 *   abre                  cuenta como abrir algo: las bengalas saltan
 *   gratis(c), va(r, c)   ya está pagado; nombre que manda sobre `n`, si da alguno
 */
import { BOTIN, LOCAS_RIE, sacaBotin } from './botin.js';
import { FORMA } from '../mundo/piezas-riesgo.js';
import { conTeclas } from '../nucleo/entrada.js';
import { TODAS, moldea, suelto } from './locuras.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { PACTOS, ofrece } from './pactos.js';
import { VOCES } from './guion.js';
import { MAT, lucM } from '../mundo/materiales.js';
import { S } from '../nucleo/audio.js';
import { TAU, TI, hyp, lerp, rng, v3 } from '../nucleo/util.js';
import { cromo, quitaCromo } from '../mundo/cromos.js';

/** Probabilidad de raro y de legendario. */
const SUERTE = {
  cofre: [0.2, 0.01],
  cofreG: [0.78, 0.14],
  puesto: [0.22, 0.02],
  azar: [0.4, 0.05],
  jefe: [0.9, 0.1],
  cara: [0.88, 0.12],
  krampus: [0, 1],
  extra: [1, 0],
};
const AZAR = { sale: 0.45, sube: 1.35, aciertos: 2 };
const galletas = (n) => (n === 1 ? 'una galleta' : `${n} galletas`);

const elCofre = (k, n, px, s) => ({
  n,
  va: (r, c) => c.g && dicho(r.cosas.elige(c).id),
  px,
  r: 0.85 * s,
  choca: 0.65 * s,
  alto: 2.2,
  gira: true,
  halo: s > 1,
  abre: true,
  gratis: (c) => c.g,
  crea(r, c) {
    c.da = sacaBotin(c.az, SUERTE[k]);
    c.tapa = suelto(r.J, FORMA[k + 'T'], MAT.objeto, `r-${k}T`);
    c.tapa.position.set(0, 0.64 * s, -0.44 * s);
    c.m.add(c.tapa);
  },
  dice: () => 'Patada para llevártelo',
  alPatear(r, c, d) {
    /* a la carta: ya abierto, se elige uno de tres */
    if (c.g) {
      const { id } = r.cosas.elige(c);
      for (const q of c.g) quitaCromo(r.J, q.m);
      r.cosas.gasta(c);
      r.cosas.suelta(id, c.p, d);
      S.coge();
      return 'ya';
    }
    r.J.ono('¡CLAC!', c.p, 'p');
    S.madera(0.8);
    r.J.polvo(c.p, 12);
    c.ab = 0.001;
    r.R.cofres++;
    if (r.hay('carta')) {
      const l = [c.da];
      for (let i = 0; i < 40 && l.length < 3; i++) {
        const q = sacaBotin(c.az, SUERTE[k]);
        if (!l.includes(q)) l.push(q);
      }
      c.g = l.map((id, i) => muestra(r, c, id, (i - 1) * 1.15, 1.7 * s, 0));
      c.r = 1.9;
      return;
    }
    r.cosas.gasta(c);
    r.cosas.suelta(c.da, c.p, d);
  },
});
/** Mostrador con tres cosas a la vista. `una`: al llevarse una se acaban las otras; si no, se venden por separado. */
const mostrador = (k, px, una) => ({
  n: (r, c) => dicho(r.cosas.elige(c).id),
  px,
  r: 1.9,
  alto: 3,
  abre: true,
  crea(r, c) {
    c.g = [-1.2, 0, 1.2].map((x) => muestra(r, c, sacaBotin(c.az, SUERTE[k]), x));
  },
  alPatear(r, c, d) {
    const g = r.cosas.elige(c);
    r.J.ono('¡CLINC!', c.p, 'p');
    S.coge();
    for (const q of una ? c.g : [g]) quitaCromo(r.J, q.m);
    if (!una) c.g = c.g.filter((q) => q !== g);
    if (una || !c.g.length) r.cosas.gasta(c);
    r.cosas.suelta(g.id, v3(c.p.x + g.x, c.p.y, c.p.z + 0.6), d);
  },
});
const dicho = (id) => {
  const b = BOTIN[id];
  return `${b.n}: ${conTeclas(b.d[0].toLowerCase() + b.d.slice(1))}`;
};
/** Cuelga un objeto a la vista encima de una cosa, a `x` metros de su centro. */
const muestra = (r, c, id, x, y = 1.25, z = 0.5) => {
  const m = cromo(r.J, id, 0.95);
  m.position.set(c.p.x + x, c.p.y + y, c.p.z + z);
  return { id, m, x };
};
/** Qué pide cada olla: cuántos y de qué rareza. */
const OLLA = [
  { pide: 3, de: 0, n: 'normales' },
  { pide: 5, de: 1, n: 'raros' },
];
/** Lo que echaría: primero aquello de lo que se llevan menos copias. null si no llega. */
/* lo prestado no vale: se rompería dentro */
function echa(r, o) {
  const l = r.R.orden.filter((k) => BOTIN[k].r === o.de && r.fijo(k)).sort((a, b) => r.fijo(a) - r.fijo(b)),
    q = {};
  let n = o.pide;
  for (const k of l) {
    const v = Math.min(n, r.fijo(k));
    if (v) q[k] = v;
    n -= v;
  }
  return n ? null : q;
}
const lista = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]);
/** Olla que cambia objetos por uno mejor, que se ve de antemano. `ollas`: cuáles tiene, de izquierda a derecha. */
const elCaldero = (ollas) => ({
  n: (r, c) => dicho(r.cosas.elige(c).id),
  r: ollas.length > 1 ? 1.9 : 1,
  choca: 0.8,
  alto: 3.1,
  halo: true,
  crea(r, c) {
    c.g = ollas.map((i, k) =>
      Object.assign(muestra(r, c, sacaBotin(c.az, PREMIO[i]), (k - (ollas.length - 1) / 2) * 2.4, 2, 0), { o: OLLA[i], i }),
    );
  },
  no: (r, c) => !echa(r, r.cosas.elige(c).o),
  dice(r, c) {
    const { o } = r.cosas.elige(c),
      q = echa(r, o);
    if (q) return `Patada. Echas ${lista(Object.entries(q).map(([k, n]) => BOTIN[k].n + (n > 1 ? ` ×${n}` : '')))}`;
    const n = r.R.orden.reduce((s, k) => s + (BOTIN[k].r === o.de ? r.fijo(k) : 0), 0);
    return `Pide ${o.pide} ${o.n}. Llevas ${n}`;
  },
  alPatear(r, c, d) {
    const g = r.cosas.elige(c),
      q = echa(r, g.o),
      J = r.J,
      p = v3(c.p.x + g.x, c.p.y + 1.2, c.p.z);
    if (!q) {
      S.tic();
      J.texto(`Te faltan ${g.o.n}`, p);
      return false;
    }
    for (const k in q) r.quita(k, q[k], true);
    J.ono('¡CHOF!', p);
    S.boom(0.25);
    S.muelle();
    J.polvo(p, 22, 1.5);
    r.cosas.suelta(g.id, v3(p.x, c.p.y, c.p.z + 0.5), d);
    quitaCromo(J, g.m);
    c.g[c.g.indexOf(g)] = Object.assign(muestra(r, c, sacaBotin(c.az, PREMIO[g.i]), g.x, 2, 0), { o: g.o, i: g.i });
  },
});
const PREMIO = [
  [1, 0],
  [0, 1],
];
const COSAS = {
  cofre: elCofre('cofre', 'Cofre', 1, 1),
  cofreG: elCofre('cofreG', 'Cofre grande', 2, 1.45),
  equipo: {
    n: 'Saco de locuras',
    px: 1,
    r: 0.8,
    choca: 0.65,
    alto: 2.4,
    gira: true,
    halo: true,
    abre: true,
    alPatear(r, c, d) {
      /* una que no lleve ya */
      const l = LOCAS_RIE.filter((k) => k !== r.R.equipo);
      r.J.ono('¡CLAC!', c.p, 'p');
      S.muelle();
      r.J.polvo(c.p, 12);
      r.cosas.gasta(c, true);
      r.cosas.suelta(l[Math.floor(c.az() * l.length)], c.p, d);
    },
  },
  puesto: mostrador('puesto', 1, true),
  surtido: mostrador('puesto', 1),
  cara: mostrador('cara', 2.4),
  caldero: elCaldero([0]),
  ollas: elCaldero([0, 1]),
  azar: {
    n: 'Altar de la suerte',
    px: 0.72,
    r: 0.8,
    choca: 0.65,
    alto: 2.8,
    gira: true,
    halo: true,
    abre: true,
    crea: (r, c) => (c.usos = c.aci = 0),
    alPatear(r, c, d) {
      const J = r.J;
      c.usos++;
      S.muelle();
      /* el décimo premiado también juega aquí */
      let va = false;
      for (let i = r.n('decimo'); i >= 0 && !va; i--) va = c.az() < AZAR.sale;
      if (!va) return J.texto(NADA[Math.floor(c.az() * NADA.length)], v3(c.p.x, c.p.y + 2.2, c.p.z));
      J.ono('¡TOMA!', c.p);
      if (++c.aci >= AZAR.aciertos) r.cosas.gasta(c);
      r.cosas.suelta(sacaBotin(c.az, SUERTE.azar), c.p, d);
    },
  },
  reto: {
    n: 'Altar del desafío',
    r: 0.8,
    choca: 0.65,
    alto: 2.4,
    gira: true,
    halo: true,
    dice: () => 'Patada para despertarlos. Son cinco',
    alPatear(r, c) {
      r.J.ono('¡A POR ÉL!', c.p, 'g');
      S.alerta();
      r.cosas.gasta(c);
      r.desafio(c);
    },
  },
  montana: {
    n: 'Altar de la montaña',
    r: 0.95,
    choca: 0.85,
    alto: 3,
    gira: true,
    halo: true,
    ve: (r) => r.fase === 'busca',
    dice: () => 'Patada: vendrán dos jefes y soltarán el doble',
    alPatear(r, c) {
      if (r.fase !== 'busca') return (r.J.texto('Ya es tarde', v3(c.p.x, c.p.y + 2.2, c.p.z)), false);
      r.J.ono('¡QUE VENGAN!', c.p, 'g');
      S.boom(0.6);
      S.alerta();
      r.J.sacude(0.5);
      r.cosas.gasta(c);
      r.mont = true;
      r.objetivo();
    },
  },
  tarro: {
    n: 'Tarro de galletas',
    r: 0.55,
    choca: 0.35,
    alto: 1.5,
    abre: true,
    dice: () => 'Patada para romperlo',
    alPatear(r, c, d) {
      S.cristal();
      r.cosas.gasta(c, true);
      r.migas(v3(c.p.x, c.p.y + 0.4, c.p.z), 9, d);
      r.gana(3 + c.az() * 3, 0);
    },
  },
  baliza: {
    n: 'Baliza del trineo',
    r: 1.8,
    choca: 1.6,
    alto: 3,
    ve: (r) => r.fase === 'busca' || r.fase === 'listo',
    dice: (r) =>
      r.fase === 'listo' ? r.despedida() : r.J.def.meta === 'totems' ? 'Primero los tótems' : 'Patada para encenderla. Vendrá alguien',
    alPatear(r, c) {
      if (r.fase === 'listo') return r.sale();
      if (r.fase === 'busca' && r.J.def.meta === 'baliza') return r.enciende(c);
      r.J.texto(r.fase === 'busca' ? 'Primero los tótems' : 'Aún no', v3(c.p.x, c.p.y + 2, c.p.z));
      return false;
    },
  },
  totem: {
    n: 'Tótem',
    r: 1.15,
    choca: 1,
    alto: 2.6,
    ve: (r) => !r.cen,
    dice: () => 'Patada para encenderlo',
    alPatear: (r, c) => !r.cen && r.enciende(c),
  },
  trineo: { n: 'El trineo', r: 1.6, choca: 1.2, alto: 2.4, dice: (r) => r.despedida(), alPatear: (r) => r.sale() },
  puerta: {
    n: 'La tienda',
    r: 1.3,
    choca: 1,
    alto: 3.8,
    halo: true,
    dice: (r) => (r.oro > 0 ? `Patada para entrar con ${galletas(r.oro)}. El reloj se para` : 'Patada para entrar. El reloj se para'),
    alPatear(r, c) {
      r.J.ono('¡DING DONG!', c.p);
      S.cascabel();
      r.sale('tienda');
    },
  },
  /** El puesto de Krampus: dos pactos a la vista, y se firma uno. Pide dos patadas, que no se puede deshacer. */
  pacto: {
    n: (r, c) => PACTOS[r.cosas.elige(c).id].n,
    r: 1.9,
    alto: 4.7,
    halo: true,
    crea(r, c) {
      const J = r.J,
        l = ofrece(r.R, c.az),
        k = (c.kr = new Cuerpo({ tipo: 'krampus', esc: 1.42, arma: 'baculo' }));
      c.g = l.map((id, i) => muestra(r, c, id, (i - (l.length - 1) / 2) * 1.9, 1.45, 0.35));
      c.m.add(suelto(J, FORMA.velas, lucM, 'r-velas'));
      k.p.set(c.p.x, c.p.y, c.p.z - 1.35);
      k.posa(0.016, J.w);
      J.w.cil(c.p.x, c.p.z - 1.35, 0.6, c.p.y - 1, c.p.y + 2.4);
      (J.extras ??= []).push(k);
      J.luego(1.6, () => c.viva && J.dice('Krampus', VOCES.hola[r.R.sem % VOCES.hola.length]));
    },
    dibuja(r, c, dt) {
      const p = r.J.jug.b.p;
      c.kr.yaw = Math.atan2(p.x - c.kr.p.x, p.z - c.kr.p.z);
      c.kr.posa(dt, r.J.w);
    },
    dice(r, c) {
      const { id } = r.cosas.elige(c),
        q = PACTOS[id];
      return c.va === id && r.J.t < c.seg
        ? 'Otra patada y firmas. No se puede deshacer'
        : `${q.b}. A cambio: ${conTeclas(q.m[0].toLowerCase() + q.m.slice(1))}`;
    },
    alPatear(r, c) {
      const { id } = r.cosas.elige(c),
        t = r.J.t;
      if (c.va !== id || !(t < c.seg)) {
        c.va = id;
        c.seg = t + 6;
        c.ya = t + 0.4;
        S.duda();
        return false;
      }
      if (t < c.ya) return false;
      for (const q of c.g) quitaCromo(r.J, q.m);
      r.cosas.gasta(c);
      r.firma(id);
    },
  },
  /** Solo cuando cae Krampus. Pide dos patadas: se acaba la partida. */
  casa: {
    n: 'La chimenea de casa',
    r: 1.3,
    choca: 1.05,
    alto: 3.6,
    halo: true,
    crea(r, c) {
      c.m.add(suelto(r.J, FORMA.fuego, lucM, 'r-fuego'));
    },
    dice: (r, c) => (r.J.t < c.seg ? 'Otra patada y a cenar. Se acaba la partida' : 'Patada para volver a casa y ganar'),
    alPatear(r, c) {
      /* la segunda, con calma: una ráfaga de patadas no acaba la partida */
      const t = r.J.t;
      if (!(t < c.seg)) {
        c.seg = t + 6;
        c.ya = t + 0.6;
        S.lentoSi();
        r.J.polvo(v3(c.p.x, c.p.y + 2.6, c.p.z), 14, 1.2);
        return false;
      }
      if (t < c.ya) return false;
      r.J.ono('¡A CASA!', c.p, 'g');
      S.cascabel(1.3);
      r.aCasa(c);
    },
  },
  /** Una habilidad en el suelo. Sin ninguna en la X se coge al tocarla; si ya se lleva otra, a patadas, para no cambiarla sin querer. */
  loca: {
    n: (r, c) => TODAS[c.id].n,
    r: 0.5,
    alto: 1.6,
    ve: (r, c) => c.q,
    dice: (r, c) => `${TODAS[c.id].co}. Patada para cambiarla`,
    alPatear: (r, c) => c.q && r.cosas.recoge(c),
  },
};
const NADA = ['Hoy no', 'Casi', 'Otra vez será'];
/** Cuánto tarda el trineo en bajar, en segundos. */
const BAJADA = 1.25;

class Cosas {
  constructor(rie) {
    this.rie = rie;
    this.l = [];
    this.orbes = []; // objetos y habilidades por el suelo
    for (const [k, x, z] of rie.J.plan) {
      if (rie.hay('aguinaldo') && k.startsWith('cofre')) continue;
      /* firmados los ocho, Krampus no tiene nada que ofrecer */
      if (k === 'pacto' && rie.R.pac.length >= Object.keys(PACTOS).length) continue;
      this.pon(k, x, z);
    }
    /* en la tienda el trineo ya espera */
    const t = rie.J.def.tienda && this.de('trineo')[0];
    if (t) {
      t.m.rotation.y = -Math.PI / 4;
      this.tri = { p: t.p, m: t.m, ya: true };
    }
    /* lo que sale al acabar la etapa, moldeado ya */
    const { puerta, jefe } = rie.J.def;
    for (const k of ['trineo', ...(puerta ? ['puerta'] : []), ...(jefe === 'krampus' ? ['casa', 'fuego'] : [])]) moldea('r-' + k, FORMA[k]);
    rie.J.w.cg = null;
  }
  de(k) {
    return this.l.filter((c) => c.k === k);
  }
  pon(k, x, z) {
    const J = this.rie.J,
      D = COSAS[k],
      y = J.w.h(x, z),
      /* azar propio de cada cosa: lo que da no depende del orden en que se abran */
      az = rng(Math.imul(J.def.sem ^ Math.imul(this.l.length + 1, 0x9e3779b1), 0x85ebca6b)),
      c = { k, D, r: D.r, p: v3(x, y, z), viva: true, car: 0, az };
    c.m = suelto(J, FORMA[k], MAT.objeto, 'r-' + k);
    c.m.position.copy(c.p);
    if (D.gira) c.m.rotation.y = Math.PI / 4 + (az() - 0.5) * 0.5;
    c.col = D.choca
      ? k === 'ollas'
        ? J.w.caja(x, z, 1.9, 0.6, 0, y - 1, y + 1.2)
        : J.w.cil(x, z, D.choca, y - 1, y + (k === 'tarro' ? 0.7 : 1.3))
      : J.w.caja(x, z, 1.95, 0.55, 0, y - 1, y + 0.8);
    if (D.halo) c.halo = J.w.halo(x, y + 1.6, z, '#ffd98a', 2.4, 0.3);
    D.crea?.(this.rie, c);
    this.l.push(c);
    return c;
  }
  /** Ya no sirve. `fuera`: además desaparece y deja de estorbar. */
  gasta(c, fuera) {
    c.viva = false;
    if (c.halo) c.halo.visible = false;
    if (!fuera) return;
    c.m.visible = false;
    this.rie.J.w.saca(c.col);
  }
  /** Lo que cuesta ahora mismo. */
  coste(c) {
    return c.D.px && !c.D.gratis?.(c) ? Math.round(this.rie.precio(c.D.px) * (c.usos ? Math.pow(AZAR.sube, c.usos) : 1)) : 0;
  }
  /** De un mostrador o de las ollas, lo que Cardo tiene más cerca. */
  elige(c) {
    const x = this.rie.J.jug.b.p.x - c.p.x;
    return c.g.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  }
  /* ── lo que cae al suelo ── */
  /** Suelta un objeto o una habilidad, hacia el lado contrario a la patada. `cd`: recarga que le quedaba. */
  suelta(id, p, d, cd = 0) {
    const J = this.rie.J,
      a = d ? Math.atan2(d.x, d.z) + Math.PI + (Math.random() - 0.5) * 1.2 : Math.random() * TAU,
      q = v3(p.x, J.w.h(p.x, p.z) + 1, p.z),
      o = { k: 'loca', D: COSAS.loca, r: COSAS.loca.r, id, p: q, a: q.clone(), v: v3(Math.sin(a) * 3.4, 6.5, Math.cos(a) * 3.4), t: 0, cd };
    o.viva = !BOTIN[id];
    o.m = cromo(J, id, 1.25);
    o.m.position.copy(q);
    this.orbes.push(o);
    return o;
  }
  recoge(o) {
    this.orbes = this.orbes.filter((q) => q !== o);
    quitaCromo(this.rie.J, o.m);
    this.rie.coge(o.id, o);
  }
  pasoOrbes(dt) {
    const J = this.rie.J,
      p = J.jug.b.p;
    for (const o of [...this.orbes]) {
      o.t += dt;
      o.cd -= dt;
      o.a.copy(o.p);
      if (!o.q) {
        o.v.y -= 17 * dt;
        o.p.addScaledVector(o.v, dt);
        if (!J.w.libre(o.p.x, o.p.z, 0.2)) {
          o.v.x *= -0.5;
          o.v.z *= -0.5;
          o.p.addScaledVector(o.v, dt * 2);
        }
        const y = J.w.h(o.p.x, o.p.z) + 0.85;
        if (o.p.y < y) {
          o.p.y = y;
          o.q = true;
        }
      }
      const l = hyp(p.x - o.p.x, p.z - o.p.z);
      if (o.viva) {
        /* habilidad: no se vuelve a coger la que se acaba de dejar sin haberse apartado */
        if (o.t > 0.45 && l < 1.3 && !this.rie.R.equipo) this.recoge(o);
        continue;
      }
      /* los objetos van solos hacia Cardo: que ninguno se quede fuera de alcance */
      if (o.t > 0.8 && l < 6 && l > 0.1) {
        const v = Math.min(l, 15 * dt);
        o.p.x += ((p.x - o.p.x) / l) * v;
        o.p.z += ((p.z - o.p.z) / l) * v;
      }
      if (o.t > 0.45 && l < 1.3) this.recoge(o);
    }
  }
  /* ── el trineo ── */
  /** Baja del cielo al lado de la baliza. Hasta que no toca el suelo, ni estorba ni se puede usar. */
  baja() {
    const r = this.rie,
      b = this.de('baliza')[0].p,
      q = this.sitio(b.x + 4, b.z + 4, 1.6) || v3(b.x + 3.6, r.J.w.h(b.x + 3.6, b.z), b.z),
      m = suelto(r.J, FORMA.trineo, MAT.objeto, 'r-trineo');
    m.rotation.y = -Math.PI / 4;
    m.visible = false;
    this.tri = { p: q, m, t: 0, a: 0 };
  }
  /** Sitio libre y alcanzable cerca de un punto. */
  sitio(x0, z0, rad, vale = () => true) {
    const { r, J } = this.rie,
      w = J.w;
    for (let i = 0; i < 60; i++) {
      const [x, z] = w.hueco(r, x0, z0, 3 + i * 0.05, rad);
      if (w.libre(x, z, rad) && w.dist(x, z) < 65535 && vale(x, z)) return v3(x, w.h(x, z), z);
    }
    return null;
  }
  /** La puerta de la tienda, cerca de la baliza y aparte del trineo: una patada no puede dar a los dos. false si no cabe. */
  abrePuerta() {
    const J = this.rie.J,
      b = this.de('baliza')[0].p,
      t = this.tri.p,
      q = this.sitio(b.x - 1, b.z + 6, 1.2, (x, z) => hyp(x - t.x, z - t.z) > 6.5);
    if (!q) return false;
    const c = this.pon('puerta', q.x, q.z);
    c.m.rotation.y = Math.PI / 4;
    J.w.rehaz(c.col);
    J.polvo(c.p, 40, 2);
    J.ono('¡DING DONG!', c.p);
    S.cascabel();
    return true;
  }
  /** La chimenea por la que se vuelve a casa, aparte del trineo y de la puerta. */
  abreCasa() {
    const J = this.rie.J,
      b = this.de('baliza')[0].p,
      l = [this.tri.p, ...this.de('puerta').map((c) => c.p)];
    let q = null;
    for (const [x, z] of [
      [-6, -4],
      [5, -6],
      [-7, 5],
      [8, 1],
      [0, 0],
    ])
      if ((q = this.sitio(b.x + x, b.z + z, 1.3, (X, Z) => l.every((o) => hyp(X - o.x, Z - o.z) > 5.5)))) break;
    if (!q) return false;
    const c = this.pon('casa', q.x, q.z);
    c.m.rotation.y = Math.PI / 4;
    J.w.rehaz(c.col);
    J.polvo(c.p, 40, 2);
    return true;
  }
  pasoTrineo(dt) {
    const T = this.tri,
      J = this.rie.J;
    if (!T || T.ya) return;
    T.a = T.t;
    T.t = Math.min(1, T.t + dt / BAJADA);
    if (T.t < 1) return;
    T.ya = true;
    T.m.visible = true;
    T.m.position.copy(T.p);
    const c = { k: 'trineo', D: COSAS.trineo, r: COSAS.trineo.r, p: T.p, m: T.m, viva: true };
    c.col = J.w.cil(T.p.x, T.p.z, COSAS.trineo.choca, T.p.y - 1, T.p.y + 1.6);
    J.w.rehaz(c.col);
    this.l.push(c);
    J.sacude(0.4);
    J.polvo(T.p, 40, 2);
    S.boom(0.5);
  }
  paso(dt) {
    this.pasoOrbes(dt);
    this.pasoTrineo(dt);
  }
  dibuja(al, dt) {
    for (const o of this.orbes) {
      o.m.position.lerpVectors(o.a, o.p, al);
      if (o.q) o.m.position.y += Math.sin(TI.value * 3 + o.t) * 0.08;
    }
    for (const c of this.l) {
      c.D.dibuja?.(this.rie, c, dt);
      if (c.ab && c.ab < 1) {
        c.ab = Math.min(1, c.ab + dt * 4);
        c.tapa.rotation.x = -1.9 * (1 - (1 - c.ab) ** 3);
      }
    }
    const T = this.tri;
    if (!T || T.ya) return;
    const k = Math.pow(1 - lerp(T.a, T.t, al), 3);
    T.m.visible = true;
    T.m.position.set(T.p.x + 26 * k, T.p.y + 20 * k, T.p.z - 26 * k);
  }
  /* ── patadas ── */
  /** La patada perdona más que con un enemigo: basta con estar al lado y no darle la espalda. */
  patea(d, ya) {
    const r = this.rie,
      p = r.J.jug.b.p;
    let n = 0;
    for (const c of [...this.l, ...this.orbes]) {
      if (!c.viva || ya.has(c)) continue;
      const x = c.p.x - p.x,
        z = c.p.z - p.z,
        l = hyp(x, z);
      if (l > c.r + 1.5 || x * d.x + z * d.z < -0.2 * l) continue;
      ya.add(c);
      const g = this.coste(c);
      if (g > r.oro) {
        r.J.texto(g - r.oro === 1 ? 'Te falta una galleta' : `Te faltan ${galletas(g - r.oro)}`, v3(c.p.x, c.p.y + 1.6, c.p.z));
        S.tic();
        continue;
      }
      r.oro -= g;
      const q = c.D.alPatear(r, c, d);
      if (q === false) continue;
      n++;
      if (c.D.abre && q !== 'ya') r.ef.abre(c);
      if (r.J.fin) break;
    }
    return n;
  }
  /** La que queda más a mano, para el letrero. */
  cerca() {
    const p = this.rie.J.jug.b.p;
    let me = null,
      mm = 3.4;
    for (const c of [...this.l, ...this.orbes]) {
      if (!c.viva) continue;
      const d = hyp(c.p.x - p.x, c.p.z - p.z) - c.r;
      if (d < mm && c.D.ve?.(this.rie, c) !== false) {
        mm = d;
        me = c;
      }
    }
    return me;
  }
  /** Letrero de una cosa: nombre, segunda línea y si no llega para pagarla. */
  letrero(c) {
    const r = this.rie,
      g = this.coste(c),
      { n, otro } = r.J.per.d.golpe,
      s = g ? `Patada, ${galletas(g)}` : c.D.dice(r, c);
    return {
      n: c.D.va?.(r, c) || (typeof c.D.n === 'function' ? c.D.n(r, c) : c.D.n),
      /* cada uno lo hace a su manera: garra, mordisco… */
      s: n === 'Patada' ? s : s.replace(/^Otra patada/, otro).replace(/Patada/, n),
      no: g > r.oro || !!c.D.no?.(r, c),
    };
  }
}

export { AZAR, OLLA, COSAS, Cosas, SUERTE, galletas };
