/**
 * Lo que hay repartido por el mapa de Riesgo de Nieve. Todo funciona igual: se le da una patada. Patear es abrir, comprar y activar.
 * Cada tipo de `COSAS` declara:
 *   n, r, choca, alto     nombre, radio para patearlo, radio con el que estorba y altura del letrero
 *   px                    precio, en cofres (lo que vale uno lo dice `Riesgo.precio`)
 *   crea(r, c)            lo que haga falta al colocarlo; lo que lleva dentro se decide aquí, con el azar de la semilla (`c.az`)
 *   ve(r, c)              si toca enseñar el letrero
 *   dice(r, c)            segunda línea del letrero, cuando no hay precio
 *   alPatear(r, c, d)     qué pasa; false si no ha servido de nada
 */
import { BOTIN, LOCAS, sacaBotin } from './botin.js';
import { FORMA } from '../mundo/piezas-riesgo.js';
import { LOCURAS, suelto } from './locuras.js';
import { MAT } from '../mundo/materiales.js';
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
  krampus: [0, 1],
  extra: [1, 0],
};
const AZAR = { sale: 0.45, sube: 1.35, aciertos: 2 };
const galletas = (n) => (n === 1 ? 'una galleta' : `${n} galletas`);

const elCofre = (k, n, px, s) => ({
  n,
  px,
  r: 0.85 * s,
  choca: 0.65 * s,
  alto: 2.2,
  gira: true,
  halo: s > 1,
  crea(r, c) {
    c.da = sacaBotin(c.az, SUERTE[k]);
    c.tapa = suelto(r.J, FORMA[k + 'T'], MAT.objeto, `r-${k}T`);
    c.tapa.position.set(0, 0.64 * s, -0.44 * s);
    c.m.add(c.tapa);
  },
  alPatear(r, c, d) {
    r.J.ono('¡CLAC!', c.p, 'p');
    S.madera(0.8);
    r.J.polvo(c.p, 12);
    c.ab = 0.001;
    r.R.cofres++;
    r.cosas.gasta(c);
    r.cosas.suelta(c.da, c.p, d);
  },
});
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
    alPatear(r, c, d) {
      /* una que no lleve ya */
      const l = LOCAS.filter((k) => k !== r.R.equipo);
      r.J.ono('¡CLAC!', c.p, 'p');
      S.muelle();
      r.J.polvo(c.p, 12);
      r.cosas.gasta(c, true);
      r.cosas.suelta(l[Math.floor(c.az() * l.length)], c.p, d);
    },
  },
  puesto: {
    n: (r, c) => {
      const b = BOTIN[r.cosas.elige(c).id];
      return `${b.n}: ${b.d[0].toLowerCase()}${b.d.slice(1)}`;
    },
    px: 1,
    r: 1.9,
    alto: 3,
    crea(r, c) {
      c.g = [-1.2, 0, 1.2].map((q) => {
        const id = sacaBotin(c.az, SUERTE.puesto),
          m = cromo(r.J, id, 0.95);
        m.position.set(c.p.x + q, c.p.y + 1.25, c.p.z + 0.5);
        return { id, m };
      });
    },
    alPatear(r, c, d) {
      const g = r.cosas.elige(c);
      r.J.ono('¡CLINC!', c.p, 'p');
      S.coge();
      for (const q of c.g) quitaCromo(r.J, q.m);
      r.cosas.gasta(c);
      r.cosas.suelta(g.id, v3(g.m.position.x, c.p.y, c.p.z + 0.6), d);
    },
  },
  azar: {
    n: 'Altar de la suerte',
    px: 0.72,
    r: 0.8,
    choca: 0.65,
    alto: 2.8,
    gira: true,
    halo: true,
    crea: (r, c) => (c.usos = c.aci = 0),
    alPatear(r, c, d) {
      const J = r.J;
      c.usos++;
      S.muelle();
      if (c.az() >= AZAR.sale) return J.texto(NADA[Math.floor(c.az() * NADA.length)], v3(c.p.x, c.p.y + 2.2, c.p.z));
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
    dice: () => 'Patada para romperlo',
    alPatear(r, c, d) {
      S.cristal();
      r.cosas.gasta(c, true);
      r.migas(v3(c.p.x, c.p.y + 0.4, c.p.z), 9, d);
      r.gana(5 + c.az() * 5, 0);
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
  /** Una habilidad en el suelo. Sin ninguna en la X se coge al tocarla; si ya se lleva otra, a patadas, para no cambiarla sin querer. */
  loca: {
    n: (r, c) => LOCURAS[c.id].n,
    r: 0.5,
    alto: 1.6,
    ve: (r, c) => c.q,
    dice: (r, c) => `${LOCURAS[c.id].co}. Patada para cambiarla`,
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
    for (const [k, x, z] of rie.J.plan) this.pon(k, x, z);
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
    c.col = k === 'puesto' ? J.w.caja(x, z, 1.95, 0.55, 0, y - 1, y + 0.8) : J.w.cil(x, z, D.choca, y - 1, y + (k === 'tarro' ? 0.7 : 1.3));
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
    return c.D.px ? Math.round(this.rie.precio(c.D.px) * (c.usos ? Math.pow(AZAR.sube, c.usos) : 1)) : 0;
  }
  /** Del tenderete, lo que Cardo tiene más cerca. */
  elige(c) {
    const x = this.rie.J.jug.b.p.x - c.p.x;
    return c.g[x < -0.6 ? 0 : x > 0.6 ? 2 : 1];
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
      w = r.J.w,
      b = this.de('baliza')[0].p;
    let q = null;
    for (let i = 0; i < 40 && !q; i++) {
      const [x, z] = w.hueco(r.r, b.x + 4, b.z + 4, 3, 1.6);
      if (w.libre(x, z, 1.6) && w.dist(x, z) < 65535) q = v3(x, w.h(x, z), z);
    }
    q ||= v3(b.x + 3.6, w.h(b.x + 3.6, b.z), b.z);
    const m = suelto(r.J, FORMA.trineo, MAT.objeto, 'r-trineo');
    m.rotation.y = -Math.PI / 4;
    m.visible = false;
    this.tri = { p: q, m, t: 0, a: 0 };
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
    for (const c of this.l)
      if (c.ab && c.ab < 1) {
        c.ab = Math.min(1, c.ab + dt * 4);
        c.tapa.rotation.x = -1.9 * (1 - (1 - c.ab) ** 3);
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
      if (c.D.alPatear(r, c, d) !== false) n++;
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
      g = this.coste(c);
    return {
      n: typeof c.D.n === 'function' ? c.D.n(r, c) : c.D.n,
      s: g ? `Patada, ${galletas(g)}` : c.D.dice(r, c),
      no: g > r.oro,
    };
  }
}

export { AZAR, COSAS, Cosas, SUERTE, galletas };
