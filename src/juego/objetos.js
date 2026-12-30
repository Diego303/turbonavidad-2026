/** Objetos de un solo uso. Salen de los regalos y se gastan con C. */
import * as T from 'three';
import { CAJA, ESF, Lote, M4 } from '../mundo/geo.js';
import { MAT } from '../mundo/materiales.js';
import { TAU, TI, clamp, hyp, pick, rnd, v3 } from '../nucleo/util.js';
import { Tanda, _m, _q, _x, pinta } from '../actores/rig.js';
import { S, rui } from '../nucleo/audio.js';
import { mueve } from '../mundo/fisica.js';

const OBJETOS = {
  bola: { n: 'Bola de nieve', d: 'Rueda, crece y arrolla' },
  turron: { n: 'Turrón duro', d: 'Para el próximo golpe' },
  cascabel: { n: 'Cascabel', d: 'Atrae a los que te buscan' },
  sorpresa: { n: 'Caja sorpresa', d: 'Salta cuando alguien se acerca' },
};
/** Dibujos del marcador. */
const ICONOS = {
  bola: '<circle cx="20" cy="22" r="14" fill="#fff"/><path d="M9 26q8 7 20-1M12 14q5-4 10-3" fill="none"/>',
  turron:
    '<path d="M7 14 27 8l7 8v11l-20 7-7-9z" fill="#d99a4e"/><path d="m7 14 7 8 20-6M14 22v12" fill="none"/><circle cx="21" cy="26" r="2" fill="#fff"/><circle cx="28" cy="23" r="2" fill="#fff"/>',
  cascabel: '<circle cx="20" cy="22" r="13" fill="#ffd21f"/><path d="M8 23h24M20 23v9M16 9q4-6 8 0" fill="none"/>',
  sorpresa:
    '<path d="M8 18h24v16H8z" fill="#e2323a"/><path d="M20 18v16M6 12h28v7H6z" fill="#e2323a"/><path d="M20 12q-9-9-10-3 0 4 10 3 9-9 10-3 0 4-10 3" fill="#ffd21f"/>',
  gancho:
    '<path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#14101f" stroke-width="9"/><path d="M14 36V15a7 7 0 0 1 14 0v3" fill="none" stroke="#fff" stroke-width="5"/><path d="M14 33v-5M14 22v-5M17 9l4-1M28 13v4" stroke="#e2323a" stroke-width="5"/>',
};
const icono = (k) =>
  `<svg viewBox="0 0 40 40" aria-hidden="true" stroke="#14101f" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${ICONOS[k]}</svg>`;
let _gr, _gb;
/** Regalo cerrado: se abre andando encima, a patadas o trayéndolo con el gancho. */
function regalo(J, x, z, que) {
  const w = J.w,
    y = w.piso(x, z);
  if (!_gr) {
    const L = new Lote();
    L.add(CAJA(0.78, 0.66, 0.78, 0.04), M4(0, 0.35, 0), '#d92632');
    L.add(CAJA(0.86, 0.16, 0.86, 0.03), M4(0, 0.7, 0), '#b81824');
    for (const r of [0, Math.PI / 2]) L.add(CAJA(0.26, 0.8, 0.89, 0.02), M4(0, 0.4, 0, r), '#ffcf3a');
    /* lazo macizo: con agujeros se llena de tinta */
    for (const s of [-1, 1]) L.add(ESF(0.2, 10, 7), M4(s * 0.24, 0.94, 0, 0, 0, s * 0.5, 1.25, 0.72, 0.85), '#ffcf3a');
    L.add(ESF(0.13, 8, 6), M4(0, 0.88, 0), '#ffcf3a');
    _gr = L.geo();
  }
  const m = new T.Mesh(_gr, MAT.objeto);
  m.userData.comun = true;
  m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(1.25);
  m.position.set(x, y, z);
  m.rotation.y = J.r() * TAU;
  w.esc.add(m);
  const b = { tipo: 'regalo', que, p: v3(x, y, z), v: v3(), m, r: 0.55, h: 0.8, s: 0.8, col: null };
  b.coge = () => J.objs.coge(b);
  J.sueltos.push(b);
  return b;
}
class Objetos {
  constructor(J) {
    this.J = J;
    this.max = 1 + (J.m.bolsillo || 0);
    this.l = J.run.objetos ? J.run.objetos.slice(0, this.max) : [];
    this.a = [];
    this.lleno = 0;
    this.t = new Tanda(
      J.w,
      pinta(CAJA(0.2, 0.3, 0.12, 0.02), () => '#fff'),
      MAT.jugL,
      6,
    );
    this.t.m.userData.comun = false;
  }
  coge(s) {
    const J = this.J;
    if (s.no) return;
    if (this.l.length >= this.max) {
      if (this.lleno <= 0) {
        J.texto('Bolsillo lleno', v3(s.p.x, s.p.y + 1, s.p.z));
        this.lleno = 1.5;
      }
      return;
    }
    s.no = true;
    if (s.col) J.w.saca(s.col);
    s.m.visible = false;
    this.l.push(s.que);
    S.coge();
    S.lleno();
    J.texto(OBJETOS[s.que].n, v3(s.p.x, s.p.y + 1.2, s.p.z));
    for (let i = 0; i < 9; i++)
      J.tr.pon(
        v3(s.p.x, s.p.y + 0.5, s.p.z),
        v3(rnd(-4, 4), rnd(3, 7), rnd(-4, 4)),
        [rnd(0.2, 0.4), 0.03, rnd(0.2, 0.4)],
        pick(['#d92632', '#ffcf3a', '#b81824']),
        3,
      );
    J.hud();
    J.logra('objeto');
  }
  malla(g, x, y, z, mat = MAT.objeto) {
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.position.set(x, y, z);
    this.J.w.esc.add(m);
    return m;
  }
  /** Echa a rodar una bola de nieve. `como`: qué golpe da. */
  rueda(p, f, como = 'bola') {
    const x = p.x + f.x * 1.1,
      z = p.z + f.z * 1.1;
    if (!_gb) {
      _gb = new T.IcosahedronGeometry(1, 3);
      const q = _gb.attributes.position;
      for (let i = 0; i < q.count; i++) {
        const s = 1 + Math.sin(q.getX(i) * 7 + q.getY(i) * 5) * Math.cos(q.getZ(i) * 6) * 0.05;
        q.setXYZ(i, q.getX(i) * s, q.getY(i) * s, q.getZ(i) * s);
      }
      _gb.computeVertexNormals();
      _gb.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(q.count * 3).fill(0.88), 3));
    }
    const m = this.malla(_gb, x, p.y, z, MAT.nieve);
    m.userData.comun = true;
    const b = { p: v3(x, p.y + 0.05, z), v: v3(f.x * 10, 0, f.z * 10), r: 0.45, h: 0.9, suelo: true };
    this.a.push({ k: 'bola', como, m, b, r: 0.45, t: 0, n: 0 });
    S.finta();
  }
  usa(f) {
    const J = this.J,
      p = J.jug.b.p;
    if (!this.l.length) {
      S.tic();
      return;
    }
    const k = this.l.shift();
    J.usado('objeto');
    if (k === 'turron') {
      this.escudo = true;
      S.madera(0.6);
      J.ono('¡CRAC!', p);
    }
    if (k === 'bola') this.rueda(p, f);
    if (k === 'cascabel') {
      const L = new Lote();
      L.add(ESF(0.2, 12, 9), M4(), '#ffcf3a');
      L.add(CAJA(0.42, 0.03, 0.05, 0.005), M4(0, -0.02, 0), '#7a5a10');
      L.add(new T.TorusGeometry(0.07, 0.025, 5, 10), M4(0, 0.23, 0), '#7a5a10');
      const o = v3(p.x, p.y + 1.2, p.z),
        l = clamp(hyp(J.mir.x - p.x, J.mir.z - p.z), 2, 15),
        T0 = 0.35 + l * 0.035;
      this.a.push({
        k,
        m: this.malla(L.geo(), o.x, o.y, o.z),
        p: o,
        v: v3((f.x * l) / T0, 9 * T0 - 1.2 / T0, (f.z * l) / T0),
        t: 0,
        s: 0,
        n: 0,
      });
      S.lanza();
    }
    if (k === 'sorpresa') {
      const x = p.x + f.x * 0.9,
        z = p.z + f.z * 0.9,
        L = new Lote();
      L.add(CAJA(0.8, 0.62, 0.8, 0.04), M4(0, 0.31, 0), '#2f7a4c');
      for (let i = 0; i < 4; i++)
        L.add(CAJA(0.3, 0.3, 0.84, 0.01), M4(0, 0.31, 0, (i * Math.PI) / 2, 0, 0.785), i % 2 ? '#ffcf3a' : '#e2323a');
      L.add(CAJA(0.86, 0.1, 0.86, 0.02), M4(0, 0.66, 0), '#245f3b');
      this.a.push({ k, m: this.malla(L.geo(), x, J.w.h(x, z), z), p: v3(x, J.w.h(x, z), z), t: 0 });
      S.clava();
    }
    J.hud();
  }
  /** Devuelve true si el turrón se come el golpe. */
  para(p) {
    if (!this.escudo) return false;
    const J = this.J;
    this.escudo = false;
    S.madera();
    J.ono('¡CRAC!', p);
    J.texto('Turrón duro', p);
    for (let i = 0; i < 12; i++) J.tr.pon(v3(p.x, p.y + 1, p.z), v3(rnd(-6, 6), rnd(2, 7), rnd(-6, 6)), [0.18, 0.1, 0.14], '#d99a4e', 3);
    J.sacude(0.4);
    J.frena(0.14, 0.12);
    return true;
  }
  revienta(q) {
    const J = this.J,
      p = q.b.p;
    q.x = true;
    J.ono('¡PLOF!', p);
    S.golpe();
    rui(0.4, 0.4, 900, 'lowpass', 120);
    J.sacude(0.35);
    J.polvo(v3(p.x, p.y + q.r, p.z), 50, 2.4);
    for (let i = 0; i < 14; i++)
      J.tr.pon(
        v3(p.x, p.y + q.r, p.z),
        v3(rnd(-5, 5), rnd(2, 7), rnd(-5, 5)),
        [rnd(0.15, 0.4), rnd(0.15, 0.3), rnd(0.15, 0.4)],
        '#eef4ff',
        3,
      );
    if (q.n >= 3) J.texto('Pleno', p);
  }
  paso(dt) {
    const J = this.J,
      w = J.w;
    this.lleno -= dt;
    for (const s of J.sueltos) if (s.coge && !s.no && !s.mov && J.vivo && hyp(s.p.x - J.jug.b.p.x, s.p.z - J.jug.b.p.z) < 1.15) s.coge();
    for (const q of this.a) {
      q.t += dt;
      if (q.k === 'bola') {
        const b = q.b,
          s0 = hyp(b.v.x, b.v.z) || 1,
          s = Math.min(15, s0 + 7 * dt);
        b.v.x *= s / s0;
        b.v.z *= s / s0;
        b.v.y -= 22 * dt;
        q.r = Math.min(1.3, q.r + s * dt * 0.05);
        b.r = q.r * 0.8;
        b.h = q.r * 2;
        const dx = b.v.x / s,
          dz = b.v.z / s;
        mueve(w, b, dt, { paso: 0.5 });
        q.m.position.set(b.p.x, b.p.y + q.r * 0.92, b.p.z);
        q.m.scale.setScalar(q.r);
        q.m.quaternion.premultiply(_q.setFromAxisAngle(_x.set(dz, 0, -dx), (s * dt) / q.r));
        w.ras.pon(b.p.x, b.p.z, q.r * 1.5, q.r * 1.5, 0, 0.9);
        if (Math.random() < 0.3) J.polvo(b.p, 1);
        if ((q.so = (q.so || 0) - dt) < 0) {
          q.so = 0.09;
          rui(0.12, 0.05 + q.r * 0.07, 260, 'lowpass', 120);
        }
        for (const e of J.malos)
          if (!e.ko && Math.abs(e.b.p.y - b.p.y) < 1.8 && hyp(e.b.p.x - b.p.x, e.b.p.z - b.p.z) < q.r + 0.4) {
            e.hp = 1;
            e.cae(v3(dx, 0, dz), s * 0.9, 4.5, q.como, 0);
            q.n++;
          }
        for (const o of J.sueltos)
          if (!o.no && !o.coge && Math.abs(o.p.y - b.p.y) < 2 && hyp(o.p.x - b.p.x, o.p.z - b.p.z) < q.r + o.r)
            o.tipo === 'cajon' ? J.rompe(o, v3(dx, 0, dz)) : J.explota(o);
        for (const v of J.vivos)
          if (v.viva && Math.abs(v.p.y - b.p.y) < 2.2 && hyp(v.p.x - b.p.x, v.p.z - b.p.z) < q.r + v.r) {
            v.golpe(v3(dx, 0, dz));
            this.revienta(q);
          }
        if (!q.x && ((b.pared && b.pared.v > 5) || q.t > 5)) this.revienta(q);
      }
      if (q.k === 'cascabel') {
        if (!q.s) {
          q.v.y -= 18 * dt;
          q.p.addScaledVector(q.v, dt);
          const y = w.h(q.p.x, q.p.z) + 0.2;
          if (!w.libre(q.p.x, q.p.z, 0.15) && q.p.y < y + 1.2) {
            q.v.x *= -0.3;
            q.v.z *= -0.3;
            q.p.addScaledVector(q.v, dt * 3);
          }
          if (q.p.y < y) {
            q.p.y = y;
            if (q.v.y < -3) {
              q.v.y *= -0.4;
              q.v.x *= 0.4;
              q.v.z *= 0.4;
              S.cascabel(0.5);
            } else {
              q.s = 1;
              q.t = 0;
            }
          }
        } else if (q.t > q.n * 0.9 && q.n < 4) {
          q.n++;
          S.cascabel();
          J.oyen(q.p, 14, true);
          J.ono('tilín', q.p, 'p');
        } else if (q.n >= 4 && q.t > 4.4) q.x = true;
        q.m.position.copy(q.p);
        q.m.rotation.z = q.s ? Math.sin(q.t * 40) * 0.3 * Math.max(0, 1 - (q.t % 0.9) * 2) : q.t * 9;
      }
      if (q.k === 'sorpresa') {
        if (!q.s) {
          q.m.scale.y = 1 + (q.t < 0.5 ? 0 : Math.sin(q.t * 9) * 0.05);
          if (
            q.t > 0.5 &&
            J.malos.some(
              (e) => !e.ko && e.tipo !== 'vigia' && Math.abs(e.b.p.y - q.p.y) < 1.5 && hyp(e.b.p.x - q.p.x, e.b.p.z - q.p.z) < 1.35,
            )
          ) {
            q.s = 1;
            q.t = 0;
            J.ono('¡BOING!', q.p);
            S.muelle();
            J.sacude(0.35);
            J.frena(0.08, 0.1);
            J.chispa(v3(q.p.x, q.p.y + 0.7, q.p.z), 30, [8, 5, 1]);
            for (const e of J.malos) {
              const a = e.b.p.x - q.p.x,
                b = e.b.p.z - q.p.z,
                l = hyp(a, b) || 1;
              if (!e.ko && e.tipo !== 'vigia' && l < 2.4) {
                e.hp = 1;
                e.cae(v3(a / l, 0, b / l), 9, 11, 'sorpresa', 0);
              }
            }
          }
        } else {
          q.m.scale.set(1.15 - q.t * 0.2, Math.max(0.35, 2.2 - q.t * 4), 1.15 - q.t * 0.2);
          if (q.t > 1.4) q.x = true;
        }
      }
    }
    for (const q of this.a)
      if (q.x) {
        w.esc.remove(q.m);
        if (!q.m.userData.comun) q.m.geometry.dispose();
      }
    this.a = this.a.filter((q) => !q.x);
  }
  /** Turrón en órbita alrededor de Cardo mientras protege. */
  dibuja() {
    for (const q of this.a) {
      if (q.k === 'bola') {
        this.J.entrePasos(q.b.p, q.b.v, q.m.position);
        q.m.position.y += q.r * 0.92;
      } else if (q.k === 'cascabel' && !q.s) this.J.entrePasos(q.p, q.v, q.m.position);
    }
    this.t.z();
    if (this.escudo) {
      const p = this.J.jug.c.p;
      for (let i = 0; i < 5; i++) {
        const a = TI.value * 2.6 + (i / 5) * TAU;
        _m.makeRotationY(-a).setPosition(p.x + Math.cos(a) * 0.75, p.y + 0.9 + Math.sin(a * 2) * 0.12, p.z + Math.sin(a) * 0.75);
        this.t.put(_m, i % 2 ? '#d99a4e' : '#c17f38');
      }
    }
    this.t.f();
  }
}

export { OBJETOS, Objetos, icono, regalo };
