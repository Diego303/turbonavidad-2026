/**
 * Lo que hay repartido por el mapa de Riesgo de Nieve. Todo funciona igual: se le da una patada.
 * Cada tipo declara su radio, su nombre y qué pasa al patearlo; `alPatear` devuelve false si no ha servido de nada.
 */
import { FORMA } from '../mundo/piezas-riesgo.js';
import { MAT } from '../mundo/materiales.js';
import { S } from '../nucleo/audio.js';
import { hyp, lerp, v3 } from '../nucleo/util.js';
import { suelto } from './locuras.js';

const COSAS = {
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
  trineo: {
    n: 'El trineo',
    r: 1.6,
    choca: 1.2,
    alto: 2.4,
    ve: () => true,
    dice: (r) => r.despedida(),
    alPatear: (r) => r.sale(),
  },
};
/** Cuánto tarda el trineo en bajar, en segundos. */
const BAJADA = 1.25;

class Cosas {
  constructor(rie) {
    this.rie = rie;
    this.l = [];
    for (const [k, x, z] of rie.J.plan) if (COSAS[k]) this.pon(k, x, z);
    rie.J.w.cg = null;
  }
  de(k) {
    return this.l.filter((c) => c.k === k);
  }
  pon(k, x, z) {
    const J = this.rie.J,
      D = COSAS[k],
      y = J.w.h(x, z),
      c = { k, D, r: D.r, p: v3(x, y, z), viva: true, car: 0 };
    c.m = suelto(J, FORMA[k], MAT.objeto, 'r-' + k);
    c.m.position.copy(c.p);
    c.col = J.w.cil(x, z, D.choca, y - 1, y + 1.3);
    this.l.push(c);
    return c;
  }
  /** El trineo baja del cielo al lado de la baliza. Hasta que no toca el suelo, ni estorba ni se puede usar. */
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
  paso(dt) {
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
    J.w.cg = null;
    this.l.push(c);
    J.sacude(0.4);
    J.polvo(T.p, 40, 2);
    S.boom(0.5);
  }
  dibuja(al) {
    const T = this.tri;
    if (!T || T.ya) return;
    const k = Math.pow(1 - lerp(T.a, T.t, al), 3);
    T.m.visible = true;
    T.m.position.set(T.p.x + 26 * k, T.p.y + 20 * k, T.p.z - 26 * k);
  }
  /** La patada perdona más que con un enemigo: basta con estar al lado y no darle la espalda. */
  patea(d, ya) {
    const p = this.rie.J.jug.b.p;
    let n = 0;
    for (const c of [...this.l]) {
      if (!c.viva || ya.has(c)) continue;
      const x = c.p.x - p.x,
        z = c.p.z - p.z,
        l = hyp(x, z);
      if (l > c.r + 1.5 || x * d.x + z * d.z < -0.2 * l) continue;
      ya.add(c);
      if (c.D.alPatear(this.rie, c, d) !== false) n++;
    }
    return n;
  }
  /** La que queda más a mano, para el letrero. */
  cerca() {
    const p = this.rie.J.jug.b.p;
    let me = null,
      mm = 3.4;
    for (const c of this.l) {
      const d = c.viva && c.D.ve(this.rie, c) ? hyp(c.p.x - p.x, c.p.z - p.z) - c.r : 99;
      if (d < mm) {
        mm = d;
        me = c;
      }
    }
    return me;
  }
}

export { COSAS, Cosas };
