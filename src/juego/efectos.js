/**
 * Lo que hacen en combate los objetos de Riesgo de Nieve. Cada uno mira cuántas copias se llevan con `n('clave')`.
 *   directo(m, crit, como, cad)  al acertar un golpe de Cardo o de uno de sus objetos
 *   cae(m)                       al caer un enemigo
 *   paso(dt)                     lo que sigue en marcha: fuego, cohetes, estrellas y ayudantes
 * Cadenas: lo que pega un objeto (`Riesgo.sec`) puede activar otro. `cad` dice por dónde va: `n`, saltos que lleva, y `ya`, qué objetos
 * han salido. Acaban siempre: cada salto tiene menos suerte, son tres como mucho y ninguno se repite. El fuego no lleva `cad`: no encadena.
 */
import { Cuerpo } from '../actores/cuerpo.js';
import { S, ton } from '../nucleo/audio.js';
import { TAU, amor, ang, hyp, lerp, rnd, v3 } from '../nucleo/util.js';

const EFE = {
  /** `k`: lo que queda de la suerte en cada salto. `paso`: rebotes por paso; el resto espera al siguiente. `cola`: cuántos pueden esperar. */
  cadena: { k: 0.5, saltos: 3, paso: 12, cola: 160 },
  tirita: 0.14,
  prende: { t: 3, cada: 0.5, d: 0.55 },
  aturde: 1.2,
  salto: { p: 0.25, r: 9, d: 0.8 },
  cohete: { p: 0.12, vel: 19, dura: 4 },
  estrella: { cada: 0.35, cae: 0.4, r: 3 },
  /** Ayudantes: cuántos se ven como mucho. Los que pasen de ahí hacen disparar más deprisa a los demás. */
  ayuda: { tope: 7, cada: 0.85, al: 15, vel: 34, r: 1.7 },
};
class Efectos {
  constructor(rie) {
    this.rie = rie;
    this.J = rie.J;
    this.co = []; // cohetes en el aire
    this.ast = []; // estrellas que caen
    this.bec = []; // ayudantes
    this.az = 0; // lo que queda de subidón
    this.es = -1;
    this.pat = null;
    this.reb = 0; // rebotes de este paso
    this.cola = []; // los que esperan
  }
  /** Toda la suerte de los objetos pasa por aquí. */
  suerte(p, cad) {
    return Math.random() < p * EFE.cadena.k ** (cad?.n || 0);
  }
  /** Un salto más de la cadena, por el objeto `k`. */
  sigue(k, cad) {
    return { n: (cad?.n || 0) + 1, ya: [...(cad?.ya || []), k] };
  }
  /** Reparte los rebotes entre varios pasos: true si este tiene que esperar. */
  espera(m, d, de, cad) {
    const C = EFE.cadena;
    if (this.reb < C.paso) {
      this.reb++;
      return false;
    }
    /* con la cola llena, pega ya, pero sin seguir la cadena */
    if (this.cola.length < C.cola) this.cola.push([m, d, de, cad]);
    else this.rie.hiere(m, d, de);
    return true;
  }
  directo(m, crit, como, cad) {
    const J = this.J,
      r = this.rie,
      n = (k) => (cad.ya.includes(k) ? 0 : r.n(k)),
      va = (k, p) => n(k) && this.suerte(p, cad);
    r.cura(2 * n('ponche') * EFE.cadena.k ** cad.n);
    if (va('cerilla', 0.15 * n('cerilla')))
      m.que = { t: EFE.prende.t, s: EFE.prende.cada, d: r.dano * EFE.prende.d * Math.max(1, 0.15 * n('cerilla')) };
    if (!m.jefe && va('espumillon', 0.1 * n('espumillon'))) {
      m.atur = Math.max(m.atur, EFE.aturde);
      J.ono('¡BZZ!', m.b.p, 'p');
    }
    if (va('villancico', EFE.salto.p)) this.salta(m, 1 + 2 * n('villancico'), this.sigue('villancico', cad));
    if (va('cohete', EFE.cohete.p)) {
      const p = J.jug.b.p;
      this.co.push({
        p: v3(p.x, p.y + 2, p.z),
        v: v3(rnd(-4, 4), 9, rnd(-4, 4)),
        o: m,
        d: r.dano * (1.5 + 1.5 * n('cohete')),
        t: 0,
        cad: this.sigue('cohete', cad),
      });
      S.silba(0.3);
    }
    /* una explosión por patada, por muchos que pille */
    if (como === 'patada' && n('traca') && this.pat !== J.pataH) {
      this.pat = J.pataH;
      this.revienta(m.b.p, 3 + 0.4 * n('traca'), 1 + 2 * n('traca'), 'traca', this.sigue('traca', cad));
    }
    if (crit && n('estrella') && J.t > this.es) {
      this.es = J.t + EFE.estrella.cada;
      this.ast.push({ p: m.b.p.clone(), t: 0, cad: this.sigue('estrella', cad) });
    }
  }
  cae(m) {
    const n = (k) => this.rie.n(k),
      p = m.b.p.clone();
    if (n('carbon'))
      this.J.luego(0.1, () => this.revienta(p, 3 + 0.7 * n('carbon'), 1 + 1.5 * n('carbon'), 'carbon', this.sigue('carbon')));
    if (n('azucar')) this.az = 2 + 2 * n('azucar');
  }
  /** Explosión de Cardo: `k`, daño en múltiplos del base; `de`, quién la ha hecho. A él no le hace nada. */
  revienta(p, r, k, de, cad, son = 0.35) {
    const J = this.J,
      q = p.clone();
    this.rie.estalla(q, r, son);
    J.luego(0.03, () => {
      for (const m of J.malos) if (!m.ko && m.b.p.distanceTo(q) < r + (m.jefe ? 1 : 0)) this.rie.sec(m, this.rie.dano * k, de, cad);
    });
  }
  /** El villancico: de uno al más cercano, y de ese al siguiente. */
  salta(m, veces, cad) {
    const ya = new Set([m]);
    for (let a = m; ya.size <= veces;) {
      const b = this.cerca(a.b.p, EFE.salto.r, (q) => !ya.has(q));
      if (!b) break;
      this.rayo(a, b);
      ya.add(b);
      this.rie.sec(b, this.rie.dano * EFE.salto.d, 'villancico', cad);
      a = b;
    }
    if (ya.size > 1) for (let i = 0; i < 3; i++) ton(880 * Math.pow(1.2, i), 0.14, 0.05, 'triangle', 0, i * 0.05);
  }
  /** El que está en pie más cerca de `p`. */
  cerca(p, r, vale = () => true) {
    let me = null,
      mm = r;
    for (const m of this.J.malos) {
      const d = m.ko || !vale(m) ? r : m.b.p.distanceTo(p);
      if (d < mm) {
        mm = d;
        me = m;
      }
    }
    return me;
  }
  rayo(a, b) {
    const p = a.ojo(v3()),
      q = b.ojo(v3()),
      o = () => rnd(-0.2, 0.2);
    for (let i = 0; i < 9; i++) {
      const k = i / 8;
      this.J.lz.pon(lerp(p.x, q.x, k) + o(), lerp(p.y, q.y, k) + o(), lerp(p.z, q.z, k) + o(), 0, 0, 0, 0.22, 0.16, [2, 7, 3], 1);
    }
  }
  paso(dt) {
    this.az -= dt;
    this.reb = 0;
    while (this.cola.length && this.reb < EFE.cadena.paso) this.rie.sec(...this.cola.shift());
    this.fuego(dt);
    this.cohetes(dt);
    this.estrellas(dt);
    this.ayudantes(dt);
  }
  fuego(dt) {
    const J = this.J;
    for (const m of J.malos) {
      const q = m.que;
      if (!q) continue;
      if (m.ko || q.t <= 0) {
        m.que = null;
        continue;
      }
      q.t -= dt;
      if (Math.random() < dt * 30) {
        const p = m.ojo(v3());
        J.lz.pon(
          p.x + rnd(-0.3, 0.3),
          p.y + rnd(-0.5, 0.4),
          p.z + rnd(-0.3, 0.3),
          0,
          rnd(1, 3),
          0,
          rnd(0.25, 0.5),
          rnd(0.2, 0.42),
          [6, 1.8, 0.3],
          0.9,
          -2,
        );
      }
      if ((q.s -= dt) <= 0) {
        q.s += EFE.prende.cada;
        this.rie.sec(m, q.d, 'cerilla');
      }
    }
  }
  cohetes(dt) {
    const J = this.J,
      E = EFE.cohete;
    for (const c of this.co) {
      c.t += dt;
      if (c.o.ko) c.o = this.cerca(c.p, 60) || c.o;
      if (c.o.ko || c.t > E.dura) {
        c.x = true;
        continue;
      }
      const q = v3(c.o.b.p.x, c.o.b.p.y + 1, c.o.b.p.z).sub(c.p),
        l = q.length() || 1;
      c.v.lerp(q.multiplyScalar(E.vel / l), 1 - Math.exp(-4.5 * dt));
      c.p.addScaledVector(c.v, dt);
      J.lz.pon(c.p.x, c.p.y, c.p.z, 0, 0, 0, 0.3, 0.2, [7, 2, 0.5], 0.9);
      if (l > 0.9 + (c.o.jefe ? 0.6 : 0)) continue;
      c.x = true;
      this.rie.sec(c.o, c.d, 'cohete', c.cad);
      J.chispa(c.p, 14);
      S.petardo();
    }
    if (this.co.some((c) => c.x)) this.co = this.co.filter((c) => !c.x);
  }
  estrellas(dt) {
    const J = this.J,
      E = EFE.estrella;
    for (const a of this.ast) {
      a.t += dt;
      const k = 1 - a.t / E.cae;
      J.lz.pon(a.p.x + 7 * k, a.p.y + 0.5 + 13 * k, a.p.z - 7 * k, 0, 0, 0, 0.28, 0.34, [9, 7, 1.5], 1);
      if (k > 0) continue;
      J.ono('¡CLIN!', a.p, 'p');
      this.revienta(a.p, E.r, 2 + 4 * this.rie.n('estrella'), 'estrella', a.cad, 0.2);
    }
    if (this.ast.some((a) => a.t >= E.cae)) this.ast = this.ast.filter((a) => a.t < E.cae);
  }
  ayudantes(dt) {
    const J = this.J,
      A = EFE.ayuda,
      p = J.jug.b.p,
      n = this.rie.n('becario'),
      v = Math.min(n, A.tope);
    while (this.bec.length < v) {
      const q = { c: new Cuerpo({ jug: 1, esc: 0.5, arma: 'baston' }), p: p.clone(), a: p.clone(), t: rnd(1), at: 0, yaw: 0 };
      this.bec.push(q);
      (J.extras ??= []).push(q.c);
    }
    this.bec.forEach((q, i) => {
      const g = J.t * 0.7 + (i / v) * TAU;
      q.a.copy(q.p);
      q.p.x = amor(q.p.x, p.x + Math.cos(g) * A.r, 4, dt);
      q.p.z = amor(q.p.z, p.z + Math.sin(g) * A.r, 4, dt);
      q.p.y = J.w.piso(q.p.x, q.p.z, p.y + 0.4);
      const vx = (q.p.x - q.a.x) / dt,
        vz = (q.p.z - q.a.z) / dt;
      q.c.vel.set(vx, 0, vz);
      q.at = Math.max(0, q.at - dt);
      if (q.at <= 0 && hyp(vx, vz) > 0.4) q.yaw = Math.atan2(vx, vz);
      if ((q.t -= (dt * J.kCad * n) / v) > 0) return;
      q.t = 0.25;
      const e = this.cerca(q.p, A.al, (m) => m.los);
      if (!e) return;
      q.t = A.cada;
      q.at = 0.3;
      const o = v3(q.p.x, q.p.y + 0.8, q.p.z),
        d = v3(e.b.p.x, e.b.p.y + 1, e.b.p.z)
          .sub(o)
          .normalize();
      q.yaw = Math.atan2(d.x, d.z);
      J.bala('baston', o, d.multiplyScalar(A.vel), J, { eco: 1, como: 'duende' });
    });
  }
  /** Los ayudantes, entre un paso y el siguiente. */
  dibuja(dt) {
    for (const q of this.bec) {
      q.c.p.lerpVectors(q.a, q.p, this.J.al);
      q.c.yaw += ang(q.c.yaw, q.yaw) * Math.min(1, dt * 16);
      q.c.at = q.at / 0.3;
      q.c.posa(dt, this.J.w);
    }
  }
}

export { EFE, Efectos };
