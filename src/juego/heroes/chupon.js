/**
 * Lord Chupón: no se cura solo. Pincha con agujas, arrastra con el arpón y muerde, y lo que bebe lo cura y le llena el depósito.
 * El depósito (`rie.R.sangre`, de 0 a 100) es su seguro de vida, el Marcapasos, y su ataque más fuerte, el Banquete.
 * Los cortes van en `m.cor`: { n, t, s }, cuántos, lo que duran y lo que falta para que se noten.
 */
import { S } from '../../nucleo/audio.js';
import { $, TAU, clamp, hayDOM, hyp, lerp, pon, rnd, suave, v3 } from '../../nucleo/util.js';
import { _a, _k, _m, _x, _y } from '../../actores/rig.js';
import { Heroe } from './heroe.js';
import { Pinceles } from './pinceles.js';

const CHUPON = {
  aguja: { d: 0.5, vel: 46, cada: 0.25, lejos: 12, cono: 0.13 },
  corte: { tope: 5, t: 6, d: 0.15, cada: 0.5 },
  /** Lo que se nota un corte solo activa objetos si pasa cerca, y poco. */
  activa: { r: 8, a: 0.2 },
  /** Por corte, al engancharlo con el arpón. */
  desgarro: 0.35,
  /** Segundos que tarda en volver a estar el arpón, según a qué se haya enganchado. */
  arpon: { malo: 4, pared: 1, nada: 0.25, banquete: 1 },
  mordisco: { d: 1.6, mas: 0.7, san: 6, sanC: 3, libre: 0.25, roza: 0.8, vuelo: 2, tras: 1.2 },
  /** `cura`: parte de la vida máxima por punto. */
  sangre: { cura: 0.006, jefe: 0.5, tope: 100 },
  marca: { pide: 50, vida: 0.25, cada: 45, libre: 1.5 },
  banquete: { pide: 50, gasta: 10, max: 14, libre: 0.5, empuja: 4, r: 3.5, d: 0.9, cada: 0.3, corre: 1.2, da: 10 },
};
const CERCA = Object.freeze({ n: 1, ya: [], a: CHUPON.activa.a }),
  ROJO = [3.4, 0.16, 0.24],
  TINTO = '#e0202c';
class Chupon extends Heroe {
  constructor(J) {
    super(J);
    this.pin = new Pinceles(J);
    this.presa = null; // a quién va el mordisco
    this.mor = 0; // lo que queda a salvo tras morder
    this.morT = 0; // lo que va de mordisco
    this.die = []; // dientes que se cierran
    this.ban = false;
    this.tB = 0; // lo que lleva abierto el pecho
    this.bar = 9; // segundos desde el último barrido
    this.lado = 1;
    this.tM = 0; // cuándo vuelve a estar el Marcapasos
    this.maxE = 1;
    this.apu = 0;
  }
  /* ── sangre ── */
  get dep() {
    return this.J.rie?.R.sangre || 0;
  }
  set dep(v) {
    const a = this.dep,
      b = clamp(v, 0, CHUPON.sangre.tope),
      p = CHUPON.banquete.pide;
    this.J.rie.R.sangre = b;
    if (a < p && b >= p && !this.ban) {
      S.latido();
      this.J.texto('Banquete listo', this.j.b.p);
    }
  }
  /** Beber: primero cura y lo que sobra va al depósito. Con el pecho abierto, todo al depósito. */
  bebe(n) {
    const r = this.J.rie;
    if (!this.ban) {
      const v = r.vida;
      r.cura(n * CHUPON.sangre.cura * r.vidaM);
      /* con la curación cortada no se pierde: va al depósito */
      n -= (r.vida - v) / (CHUPON.sangre.cura * r.vidaM);
    }
    if (n > 0.01) this.dep += n;
  }
  corta(m, n = 1) {
    if (m.ko || m.vida <= 0 || m.duerme || m.cubre?.()) return;
    const C = CHUPON.corte,
      q = (m.cor ??= { n: 0, t: 0, s: C.cada });
    q.n = Math.min(C.tope, q.n + n);
    q.t = C.t;
  }
  de(m) {
    return m.cor?.n || 0;
  }
  get vel() {
    return this.ban ? CHUPON.banquete.corre : 1;
  }
  get aSalvo() {
    return this.mor > 0 || (this.ban && this.tB < CHUPON.banquete.libre);
  }
  /** Muerde a uno, no lo manda lejos. */
  get lejos() {
    return 0.55;
  }

  /* ── agujas ── */
  dispara(o, f) {
    const { J, j } = this,
      A = CHUPON.aguja;
    if (J.lanza > 0) return super.dispara(o, f);
    J.loc?.accion?.('b0', f);
    if (this.ban) {
      J.cdA = CHUPON.banquete.cada;
      this.barre(f);
    } else {
      J.cdA = A.cada;
      j.atT = j.atD = A.cada / J.kCad;
      this.aguja(o, J.apuntaA(o, f, A.lejos + 1, A.cono, A.vel));
      S.aguja();
      J.oyen(j.b.p, 6);
    }
    J.mis.lanza?.(J, f);
    return true;
  }
  aguja(o, d, e = {}) {
    const A = CHUPON.aguja;
    this.J.bala('aguja', o, d.clone().multiplyScalar(A.vel), this.J, {
      como: 'aguja',
      g: 0,
      dura: A.lejos / A.vel,
      propia: 1,
      reb: 0,
      ...e,
      estela() {},
    });
  }
  repite(d) {
    const { J, j } = this,
      a = rnd(-0.1, 0.1),
      f = v3(d.x + d.z * a, 0, d.z - d.x * a).normalize(),
      o = v3(j.b.p.x + f.x * 0.3, j.b.p.y + 1.05, j.b.p.z + f.z * 0.3);
    if (this.ban) return;
    this.aguja(o, J.apuntaA(o, f, CHUPON.aguja.lejos + 1, CHUPON.aguja.cono, CHUPON.aguja.vel), { eco: 1 });
  }
  rebote(o, d, e) {
    this.aguja(o, d, e);
  }

  /* ── arpón: el gancho de siempre, con su recarga ── */
  movil(o, f) {
    if (!this.J.gancho.lanza(o, f)) S.tic();
  }
  /** `q`: lo que tenía enganchado; nada, si ha fallado. */
  recarga(cd, q) {
    const A = CHUPON.arpon,
      k = !q ? A.nada : q.t !== 'malo' || q.o.ko ? A.pared : this.ban ? A.banquete : A.malo;
    this.maxE = k * this.J.kGan;
    return k;
  }
  /** Al tensarse, los cortes se abren. */
  tensa(m) {
    const n = this.de(m),
      r = this.J.rie;
    if (!n) return;
    this.sangra(m, 6 + 3 * n);
    this.J.ono('¡RAAAS!', m.b.p, 'p');
    S.desgarra();
    r.sec(m, r.dano * CHUPON.desgarro * n, 'desgarro', { n: 1, ya: [], a: 0.5 });
  }

  /* ── mordisco ── */
  golpea(f) {
    const { J, j } = this,
      p = j.b.p;
    this.morT = this.d.golpe.t;
    /* a por el más cercano de los que tiene delante; a igual distancia, el que más sangra */
    let me = null,
      mm = 4.4;
    for (const m of J.malos) {
      if (m.ko || m.duerme || m.tipo === 'vigia') continue;
      const a = m.b.p.x - p.x,
        b = m.b.p.z - p.z,
        l = hyp(a, b),
        k = l - 0.12 * this.de(m) - (this.alVuelo(m) ? 0.8 : 0);
      if (k < mm && (l < 0.8 || (a * f.x + b * f.z) / l > 0.35)) {
        mm = k;
        me = m;
      }
    }
    this.presa = me;
    this.mor = CHUPON.mordisco.libre;
    S.gruñe();
  }
  alVuelo(m) {
    return m.tirado > 0 || this.J.t - (m.enT ?? -9) < CHUPON.mordisco.tras;
  }
  /** Cortes que cuentan al morderlo. */
  hondo(m) {
    return this.de(m) + (this.alVuelo(m) ? CHUPON.mordisco.vuelo : 0);
  }
  fuerza(m, como) {
    const M = CHUPON.mordisco;
    if (como === 'aguja') return CHUPON.aguja.d;
    if (como === 'sierra') return CHUPON.banquete.d;
    if (como !== 'patada') return;
    this.presa ??= m;
    return m === this.presa ? M.d + M.mas * this.hondo(m) : M.roza;
  }
  acierta(m, como) {
    if (como === 'aguja' || como === 'sierra') return this.corta(m);
    if (como !== 'patada' || m !== this.presa) return;
    const M = CHUPON.mordisco,
      n = this.hondo(m),
      { J } = this;
    m.cor = null;
    if (this.ban) this.dep += CHUPON.banquete.da;
    else this.bebe((M.san + M.sanC * n) * (m.jefe ? CHUPON.sangre.jefe : 1));
    this.die.push({ m, t: 0 });
    this.sangra(m, 14 + 4 * n);
    this.sorbo(m, 8 + 3 * n);
    J.ono('¡ÑAM!', v3(m.b.p.x, m.b.p.y + 2.3 * m.c.esc, m.b.p.z), n > 3 ? 'g' : 'p');
    S.muerde(clamp(n / 6, 0, 1));
    /* acabar con alguien de un mordisco deja el arpón listo */
    if (m.vida <= 0) this.J.gancho.cd = Math.min(this.J.gancho.cd, 0);
  }
  baja(m) {
    m.cor = null;
  }
  justa() {
    this.J.gancho.cd -= 1;
  }

  /* ── banquete ── */
  especial() {
    const { J, j } = this,
      B = CHUPON.banquete,
      p = j.b.p;
    if (this.ban) return this.cierra();
    if (this.dep < B.pide) {
      S.tic();
      return J.texto('Falta sangre', p);
    }
    this.ban = true;
    this.tB = 0;
    this.bar = 9;
    J.cdA = 0.2;
    J.gancho.cd = Math.min(J.gancho.cd, CHUPON.arpon.banquete);
    J.rie.ef.q();
    J.ono('¡BANQUETE!', v3(p.x, p.y + 2.6, p.z), 'g');
    S.banquete();
    J.sacude(0.45);
    J.frena(0.12, 0.25);
    J.polvo(p, 20, 1.5);
    J.oyen(p, 16);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU;
      J.lz.pon(p.x, p.y + 1, p.z, Math.cos(a) * 9, rnd(-1, 2), Math.sin(a) * 9, 0.35, 0.2, ROJO, 1, 4);
    }
    for (const m of J.malos) {
      const a = m.b.p.x - p.x,
        b = m.b.p.z - p.z,
        l = hyp(a, b) || 1;
      if (m.ko || m.duerme || l > B.empuja || Math.abs(m.b.p.y - p.y) > 2.2) continue;
      m.alerta();
      if (m.jefe) continue;
      m.b.v.x += (a / l) * 13;
      m.b.v.z += (b / l) * 13;
      m.empu = 0.35;
      m.atur = Math.max(m.atur, 0.6);
      m.ap = m.gA = m.c.golpeA = 0;
      m.c.boca = null;
    }
  }
  cierra() {
    if (!this.ban) return;
    this.ban = false;
    S.cierra();
  }
  /** Las dos sierras dan la vuelta entera: a todos los que alcance. */
  barre(f) {
    const { J, j } = this,
      B = CHUPON.banquete,
      p = j.b.p;
    this.bar = 0;
    this.lado = -this.lado;
    S.sierra();
    J.oyen(p, 9);
    let n = 0;
    for (const m of [...J.malos]) {
      const a = m.b.p.x - p.x,
        b = m.b.p.z - p.z,
        l = hyp(a, b);
      if (m.ko || m.duerme || l > B.r + 0.5 * (m.c.esc - 1) + (m.jefe ? 0.7 : 0) || Math.abs(m.b.p.y - p.y) > 2.2) continue;
      m.por = { k: 'sierra', eco: 1 };
      m.cae(l > 0.1 ? v3(a / l, 0, b / l) : f.clone(), 4, 3, 'sierra', 1);
      if (n++ < 6) this.sangra(m, 5);
    }
    if (n) {
      J.sacude(0.12);
      J.frena(0.02, 0.3);
    }
    for (const s of J.sueltos)
      if (!s.no && !s.mov && s.p.distanceTo(p) < B.r) {
        if (s.tipo === 'cajon') J.rompe(s, f);
        else if (s.tipo === 'petardo') J.explota(s);
      }
    for (const v of J.vivos)
      if (v.viva && hyp(v.p.x - p.x, v.p.z - p.z) < B.r + v.r - 0.5) v.golpe(v3(v.p.x - p.x, 0, v.p.z - p.z).normalize());
  }
  /** Un golpe lo mataría: si queda sangre bastante, la gasta entera y sigue. */
  aguanta() {
    const { J } = this,
      M = CHUPON.marca,
      r = J.rie;
    if (this.dep < M.pide || J.t < this.tM) return false;
    this.tM = J.t + M.cada;
    this.dep = 0;
    this.cierra();
    r.vida = r.vidaM * M.vida;
    J.inv = M.libre;
    J.ono('¡PUM-PUM!', v3(this.j.b.p.x, this.j.b.p.y + 1, this.j.b.p.z), 'g');
    J.grande('Marcapasos', 1.2);
    S.latido(1);
    J.frena(0.35, 0.15);
    J.destello(this.j.b.p, '#ff3040', 50, 0.3);
    return true;
  }

  paso(dt, dj) {
    super.paso(dt, dj);
    const { J } = this,
      r = J.rie,
      B = CHUPON.banquete,
      C = CHUPON.corte,
      p = this.j.b.p;
    this.mor -= dj;
    this.morT -= dj;
    this.bar += dj;
    for (const q of this.die) q.t += dt;
    if (this.die.some((q) => q.t > 0.3)) this.die = this.die.filter((q) => q.t <= 0.3);
    if (this.ban) {
      this.tB += dj;
      this.dep -= B.gasta * r.kQ * dj;
      if (this.dep <= 0 || this.tB >= B.max || J.fin) this.cierra();
    }
    for (const m of J.malos) {
      const q = m.cor;
      if (!q || m.ko) continue;
      if ((q.t -= dt) <= 0) {
        m.cor = null;
        continue;
      }
      if (Math.random() < dt * (1 + 1.6 * q.n)) {
        const o = m.ojo(_a);
        J.lz.pon(
          o.x + rnd(-0.3, 0.3),
          o.y - rnd(0.2, 0.8),
          o.z + rnd(-0.3, 0.3),
          rnd(-0.5, 0.5),
          rnd(0, 1),
          rnd(-0.5, 0.5),
          0.5,
          0.11,
          ROJO,
          1,
          14,
        );
      }
      if ((q.s -= dt) > 0) continue;
      q.s += C.cada;
      r.sec(m, r.dano * C.d * C.cada * q.n, 'sangre', m.b.p.distanceTo(p) < CHUPON.activa.r ? CERCA : undefined);
    }
  }

  /* ── lo que se ve ── */
  /** Salpicón. */
  sangra(m, n) {
    const o = m.ojo(v3());
    for (let i = 0; i < n; i++)
      this.J.lz.pon(o.x, o.y - 0.5, o.z, rnd(-4, 4), rnd(0.5, 5), rnd(-4, 4), rnd(0.25, 0.55), rnd(0.09, 0.2), ROJO, 1, 15);
  }
  /** Lo que se bebe va de uno a otro. */
  sorbo(m, n) {
    const a = m.ojo(v3()),
      p = this.j.b.p;
    for (let i = 0; i < n; i++) {
      const t = rnd(0.16, 0.34),
        x = a.x + rnd(-0.4, 0.4),
        y = a.y - rnd(0, 0.7),
        z = a.z + rnd(-0.4, 0.4);
      this.J.lz.pon(x, y, z, (p.x - x) / t, (p.y + 1.15 - y) / t, (p.z - z) / t, t, rnd(0.12, 0.2), ROJO, 1);
    }
  }
  get punta() {
    return 'chupon-arpon';
  }
  get soga() {
    return '#e2434c';
  }
  pose(c, dt) {
    const s = c.chu,
      { j, J } = this;
    if (!s) return;
    s.dep = lerp(s.dep, this.dep / CHUPON.sangre.tope, Math.min(1, dt * 9));
    s.ban = this.ban ? 1 : 0;
    s.bar = this.ban && this.bar < CHUPON.banquete.cada * 0.95 ? this.bar / (CHUPON.banquete.cada * 0.95) : -1;
    s.lado = this.lado;
    s.ret = !this.ban && j.atT > 0 && !(J.lanza > 0) && J.gancho.est === 'libre' ? j.atT / j.atD : 0;
    this.apu = s.ret > 0 ? 0.6 : Math.max(0, this.apu - dt);
    s.apu = this.apu > 0 ? 1 : 0;
    s.muerde = this.morT > 0 ? 1 - this.morT / this.d.golpe.t : -1;
  }
  dibuja(dt) {
    if (!hayDOM) return;
    const { J, j } = this,
      P = this.pin,
      t = J.tropa.t,
      r = J.rie,
      M = CHUPON.mordisco,
      B = CHUPON.banquete,
      kp = (1 + J.kPata / 8) * (1 + 0.3 * r.n('clavos'));
    P.z();
    for (const b of J.balas) {
      if (b.k !== 'aguja') continue;
      _y.copy(b.v).normalize();
      J.ejeY(J.entrePasos(b.p, b.v, _a));
      t['chupon-aguja'].put(_m, _k.setRGB(2.6, 2.2, 2.2));
      J.lz.pon(_a.x - _y.x * 0.4, _a.y, _a.z - _y.z * 0.4, 0, 0, 0, 0.16, 0.16, ROJO, 1);
    }
    for (const m of J.malos) {
      const n = m.ko ? 0 : this.de(m);
      if (n) P.gotas(m, n, TINTO, m.vida <= r.dano * kp * (M.d + M.mas * this.hondo(m)));
    }
    /* los colmillos bajan y suben, y se quedan un momento cerrados */
    for (const q of this.die) {
      const k = suave(0, 0.1, q.t),
        s = (1 - suave(0.2, 0.3, q.t)) * (0.7 + 0.5 * q.m.c.esc),
        o = q.m.b.p,
        a = Math.PI / 4; // de cara a la cámara
      for (let i = -2; i <= 2; i++)
        for (const v of [1, -1]) {
          const w = (i + (v > 0 ? 0 : 0.5)) * 0.24 * s;
          if (v < 0 && i === 2) continue;
          _m.makeRotationX(v > 0 ? Math.PI : 0)
            .scale(_x.setScalar(s * (Math.abs(i) === 1 && v > 0 ? 1.35 : 1)))
            .setPosition(
              o.x + Math.cos(a) * w + Math.sin(a) * 0.7 * s,
              o.y + (1.4 + v * lerp(1.15, 0.3, k)) * s,
              o.z - Math.sin(a) * w + Math.cos(a) * 0.7 * s,
            );
          t['chupon-colmillo'].put(_m, '#fff');
        }
    }
    if (this.ban) {
      const p = j.c.p,
        k = suave(0, 0.25, this.tB),
        y = J.w.piso(p.x, p.z, p.y + 0.5);
      P.suelo('aro', p.x, y, p.z, B.r * k, TINTO, 2);
      /* humo por la espalda */
      if (Math.random() < dt * 30)
        J.hu.pon(
          p.x - Math.sin(j.yaw) * 0.4,
          p.y + 1.7,
          p.z - Math.cos(j.yaw) * 0.4,
          rnd(-0.4, 0.4),
          rnd(1, 2),
          rnd(-0.4, 0.4),
          0.7,
          0.4,
          [0.5, 0.08, 0.1],
          0.6,
          -0.3,
          1.4,
          0.3,
        );
      if (this.bar < B.cada) {
        const u = this.bar / B.cada;
        for (const s of [-1, 1]) {
          const a = j.yaw + s * 0.85 + this.lado * TAU * suave(0, 1, u);
          for (let i = 0; i < 3; i++) {
            const l = B.r * (0.72 + 0.14 * i);
            J.lz.pon(p.x + Math.sin(a) * l, p.y + 0.9, p.z + Math.cos(a) * l, 0, 0, 0, 0.16, 0.2, i ? ROJO : [2.8, 2.4, 2.4], 0.9);
          }
        }
      }
    }
    P.f();
  }
  verE() {
    const g = this.J.gancho;
    return { k: g.est !== 'libre' ? 0 : 1 - g.cd / this.maxE, t: g.cd > 1 ? Math.ceil(g.cd) : '' };
  }
  verQ() {
    const B = CHUPON.banquete;
    return {
      k: this.ban ? this.dep / CHUPON.sangre.tope : this.dep / B.pide,
      on: this.ban,
      t: this.ban ? Math.ceil(this.dep / B.gasta) : '',
    };
  }
  /** El depósito: un tubo con la marca de los 50. */
  verB() {
    return '<u class="dep" title="Sangre"><s></s></u>';
  }
  marca() {
    super.marca();
    if (!hayDOM) return;
    const e = $('hAm').firstElementChild;
    if (!e?.classList.contains('dep')) return;
    pon(e, '--k', (this.dep / CHUPON.sangre.tope).toFixed(2));
    pon(e, 'class', this.ban ? 'dep on' : this.dep >= CHUPON.banquete.pide ? 'dep si' : 'dep');
  }
}

export { CHUPON, Chupon };
