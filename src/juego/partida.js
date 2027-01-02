/** Una partida de un nivel. Simula a paso fijo (H) y dibuja interpolando. */
import * as T from 'three';
import { $, G, OP, TAU, TI, amor, ang, calmo, clamp, hayDOM, hyp, lerp, mem, pick, pon, reloj, rnd, v3 } from '../nucleo/util.js';
import { FX, SIN_N, cam } from '../nucleo/render.js';
import { MISION, lucesVelo } from './misiones.js';
import { genera } from '../mundo/generador.js';
import { Tropa, _a, _b, _c, _k, _m, _x, _y, _z, entre } from '../actores/rig.js';
import { TURNOS, Turnos, sube } from '../actores/turnos.js';
import { Golpes, Motas, Trozos } from '../actores/particulas.js';
import { Gancho } from './gancho.js';
import { OBJETOS, Objetos, icono } from './objetos.js';
import { creaHeroe } from './heroes/indice.js';
import { quienVale } from './personajes.js';
import { pasoRestos, quitaLoc, usaLoc } from './locuras.js';
import { Ruleta } from './ruleta.js';
import { tecla, E, olvidaAcc, rumbo, toma } from '../nucleo/entrada.js';
import { A, MUS, S, ahoga, rui } from '../nucleo/audio.js';
import { JUG } from '../actores/jugador.js';
import { mueve, rayo, seVen } from '../mundo/fisica.js';
import { Cuerpo } from '../actores/cuerpo.js';
import { UM, siluM, siluMia, siluMiaM, siluPiel } from '../mundo/materiales.js';
import { junto } from './mejoras.js';
import { TONO, VOCES, lecciones } from './guion.js';
import { cartel } from '../mundo/piezas.js';
import { IA } from '../actores/enemigo.js';
import { crea } from '../actores/especiales.js';
import { LETRA, acomoda, mide } from '../ui/rotulos.js';

const H = 1 / 120,
  _e = v3();

/** Reglas de combate. Cambia aquí el tacto, no en medio del código. */
const COMBATE = { baston: 46, bola: 52, alcancePata: 2.6, ventanaPata: 0.09, recoge: 2.1, vuelve: 9, alVuelo: 2.5, cono: 0.13 };
const YAW_CAM = Math.PI * 1.25;
const CAM = { d: 19.5, fov: 37, x: 0.577, y: 0.86 };

class Partida {
  constructor(def, run) {
    this.def = def;
    this.run = run;
    this.niv = def.niv;
    this.m = run.mej;
    this.quien = quienVale(run.per); // con quién se juega; en la historia, siempre Cardo
    this.dif = { cad: def.cad };
    this.malos = [];
    this.vivos = [];
    this.sueltos = [];
    this.balas = [];
    this.sueltas = [];
    this.clav = [];
    this.flo = [];
    this.cola = [];
    /* lo que ponen las misiones: avisos en el suelo, cuenta atrás, barra de aguante y velo de oscuridad o ventisca */
    this.tramos = []; // plataformas con gente que hay que vaciar para seguir, y lo que corta el paso entre ellas
    this.pasos = [];
    this.rastro = [];
    this.sinReloj = false;
    this.robado = false;
    this.dichos = [];
    this.marcas = [];
    this.cuenta = null;
    this.barra = null;
    this.velo = null;
    this.vistaK = 1;
    /* habilidad loca en marcha y lo que cambia: patada, velocidad, plano, borrachera y si a Cardo se le ve */
    this.loc = this.locId = this.locD = this.titere = null;
    this.locCd = 0;
    this.restos = [];
    this.utiles = new Set();
    this.oculto = this.guiado = false;
    this.kPata = this.kAlc = this.borr = FX.borr = FX.fuera = 0;
    this.kVel = this.kZoom = 1;
    /* Riesgo de Nieve, si es lo que se juega, y lo que cambia de tacto: cada cuánto se pega, cuándo vuelven los bastones, qué reloj da una baja, plano y rótulos a la vez */
    this.rie = null;
    this.kCad = this.kPlano = this.kGan = 1;
    this.cad = 0; // segundos entre bastón y bastón si el modo tiene su propio ritmo
    this.vig = null; // cómo se dan cuenta los guardias, si no es por conos
    this.vuelve = COMBATE.vuelve;
    this.porBaja = 0.6;
    this.kLanza = 1; // de cuántos caídos sale una lanza
    this.kLejos = 1; // hasta dónde manda la patada
    this.floM = 14;
    FX.velo.k = 0;
    this.t = 0;
    this.ts = 1;
    this.lenT = 0;
    this.lenK = 1;
    this.vivo = false;
    this.pausa = false;
    this.cine = null;
    this.hp = this.hpM = 1 + (this.m.vida || 0) + (this.m.abrigo ? 2 : 0) + (OP.dos && !run.reto ? 1 : 0);
    this.bast = this.bastM = Math.max(1, 3 + 2 * (this.m.bast || 0) - (this.m.cristal ? 1 : 0) + (def.bast || 0));
    this.lanza = 0;
    this.cdA = 0;
    this.sac = 0;
    this.tum = { x: 0, z: 0, t: 9 };
    this.bajas = 0;
    this.vistos = 0;
    this.turnos = def.turnos;
    this.tt = 0;
    this.obj = [];
    this.acc = 0;
    this.combo = 0;
    this.comT = 0;
    this.tension = 0;
    this.mir = v3(0, 1, 24);
    this.pata = 0;
    this.inv = 0;
    this.tDano = 9;
    this.tR = 0; // para volver a escribir el reloj
    this.gra = { f: [], t: 0 };
    this.sabe = mem.get('sabe', {});
    this.tono = 0;
    FX.gol.z = 0;
    this.cdR = 0;
    this.reb = [0, 0];
    FX.dano = FX.lento = FX.vel = 0;
    FX.neg = 1;
    FX.onda = 9;
    const M = (this.mis = MISION[def.mision]);
    this.obj = [{ t: M.t || def.nom, n: M.n, v: 0 }];
    if (M.fin) this.obj.push({ t: M.fin, n: 1, v: 0 });
  }
  monta() {
    const o = genera(this, this.def),
      w = this.w;
    if (this.mis.limpia) this.obj[0].n = this.malos.length;
    this.tropa = new Tropa(
      w,
      Math.max(this.malos.length, this.def.enemigos) + 14,
      8 + (this.def.ayudas || 0),
      ['tira', ...this.malos.map((m) => m.tipo), ...(this.def.vienen || [])],
      this.quien,
    );
    this.hu = new Motas(w, 900, false);
    this.lz = new Motas(w, 900, true);
    this.tr = new Trozos(w, 160);
    this.go = new Golpes(w);
    this.gancho = new Gancho(this);
    this.objs = new Objetos(this);
    this.per = creaHeroe(this);
    this.fl = { p: v3(), c: new T.Color(), i: 0, d: 26, fija: true };
    w.luces.push(this.fl);
    this.flT = 0;
    this.flM = 1;
    this.flI = 0;
    this.ayudas();
    this.rul = this.mis.sola ? null : new Ruleta(this);
    this.mis.empieza?.(this);
    this.carteles();
    w.funde();
    const a = o[0] || { x: 0, z: 0 },
      j = this.jug.b.p;
    this.vistas = [
      [v3(a.x, 1.2, a.z), 0.7, 11],
      [v3(0, 3, 0), 1.6, 26],
      [v3(j.x, 1.4, j.z), 2.4, 6.5, 0.55],
      [v3(0, 6, -14), 0.75, 20, 0.7],
    ];
    this.cx = j.x;
    this.cz = j.z - 3;
    this.cy = j.y;
    this.zo = 1;
    if (hayDOM) {
      $('hObj').innerHTML = '';
      this.pintaObj();
      this.hud();
    }
  }
  /** Carteles que enseñan los controles en los tres primeros niveles, cada uno a su paso. */
  carteles() {
    const l = lecciones(this.niv),
      j = this.jug.b.p,
      w = this.w;
    this.escribe = [];
    this.letreros = l.map((t, i) => {
      /* a los lados del camino de entrada, alternando, donde no haya nada */
      let x = 0,
        z = 0;
      for (let k = 0; k < 40; k++) {
        x = j.x + (i % 2 ? 1 : -1) * (3.4 + (k % 5) * 0.8);
        z = j.z - 4 - i * 4.6 - ((k / 5) | 0) * 0.7;
        if (w.libre(x, z, 1.3)) break;
      }
      this.escribe.push(cartel(this, x, z, t));
      return [x, z];
    });
  }
  /** Se han cambiado las teclas a media partida: el marcador y los carteles dicen las nuevas. */
  rotula() {
    this.hud();
    lecciones(this.niv).forEach((t, i) => this.escribe[i]?.(t));
  }
  /** Mallas de apoyo: conos de visión, focos de torre, mira, anillo del reloj y avisos de mortero. */
  ayudas() {
    const w = this.w,
      K = 13,
      N = 26,
      capa = (g, un, vs, fs) => {
        const m = new T.Mesh(
          g,
          new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            forceSinglePass: true,
            uniforms: un,
            vertexShader: vs,
            fragmentShader: SIN_N + fs,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -8,
          }),
        );
        m.frustumCulled = false;
        m.renderOrder = 3;
        w.esc.add(m);
        return m;
      };
    const p = new Float32Array(N * K * 9 + 9),
      c = new Float32Array(N * K * 12 + 12),
      l = Array.from({ length: TURNOS }, () => {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(p, 3));
        g.setAttribute('co', new T.BufferAttribute(c, 4));
        return { g };
      });
    this.cn = { K, p, c };
    const VSP =
      'varying vec2 u;varying vec3 q;void main(){u=uv;q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    this.cono = capa(
      l[0].g,
      { k: { value: new T.Vector4(1, 1, 1, 1) }, tr: { value: 0 } },
      'attribute vec4 co;varying vec4 v;varying vec2 o;void main(){v=co;o=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      /* `tr`: rayado además del color; cruzado cuando el guardia sospecha (v.g baja) */
      'varying vec4 v;varying vec2 o;uniform vec4 k;uniform float tr;void main(){vec4 c=v*k;if(tr>.5){float a=step(.55,fract((o.x+o.y)*.9)),b=step(.55,fract((o.x-o.y)*.9))*step(v.g,.6),r=max(a,b);c=mix(vec4(c.rgb,c.a*.35),vec4(.08,.06,.12,min(.85,v.a*2.+.3)),r);}gl_FragColor=c;gN=vec4(0.);}',
    );
    this.cn.tu = new Turnos(this.cono, l);
    const disco = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
      /* relleno de trama, más cerrada hacia fuera, y un aro limpio con su tinta: lo mismo que los avisos de Riesgo, sin llenarse */
      RADIAL =
        'varying vec2 u;uniform vec3 c;uniform float k,pto;void main(){float d=length(u-.5)*2.;if(d>1.)discard;float s=step(.93,d),p=step(length(fract(mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/pto)-.5),.1+.38*d*d);vec3 b=c/max(1.,max(c.r,max(c.g,c.b)));gl_FragColor=s>.5?vec4(b*2.1,1.):vec4(b,(.16+.42*p)*min(1.,k));gN=s>.5?vec4(.5,.5,1.,1.):vec4(0.);}';
    this.focos = this.malos
      .filter((m) => m.tipo === 'vigia')
      .map((m) => {
        const o = capa(disco, { c: { value: new T.Color(1.6, 1.3, 0.55) }, k: { value: 1 }, pto: UM.pto }, VSP, RADIAL);
        o.scale.setScalar(2.9);
        return { m, o };
      });
    this.avisos = Array.from({ length: 9 }, () => {
      const o = capa(disco, { c: { value: new T.Color(3, 0.35, 0.12) }, k: { value: 0 }, pto: UM.pto }, VSP, RADIAL);
      o.visible = false;
      return o;
    });
    this.mira = capa(
      new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      { c: { value: new T.Color(3, 3, 3) }, r: { value: 0.26 }, f: { value: 0 } },
      VSP,
      /* se marca como luz para que el pase no la mezcle con lo que tiene debajo; `f`: fijada en un enemigo, se abre en cuatro arcos */
      'varying vec3 q;uniform vec3 c;uniform float r,f;void main(){float d=length(q.xz),a=fract(atan(q.x,q.z)/1.5708);if(abs(d-r)>.055+.015*f||(f>.5&&abs(a-.5)<.2))discard;gl_FragColor=vec4(c,1.);gN=vec4(.5,.5,1.,1.);}',
    );
    this.mira.material.depthTest = false;
    this.mira.renderOrder = 9;
    this.lin = capa(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      { c: { value: new T.Color(3, 3, 3) } },
      VSP,
      'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,.5*step(.5,fract(u.y*18.))*(1.-u.y));gN=vec4(0.);}',
    );
    this.lin.material.depthTest = false;
    this.anillo = capa(
      new T.RingGeometry(0.62, 0.78, 48).rotateX(-Math.PI / 2),
      { k: { value: 1 }, a: { value: 0 } },
      VSP,
      'varying vec3 q;uniform float k,a;void main(){float g=atan(q.x,-q.z)/6.2832+.5;vec3 c=mix(vec3(3.2,.5,.2),vec3(.6,2.4,3.4),smoothstep(.15,.4,k));gl_FragColor=vec4(c,a*(g<k?.95:.16));gN=vec4(0.);}',
    );
  }
  /** Marca el suelo y, al cabo de `t` segundos, llama a `f`. Con `r`, la marca mide eso y la dibuja quien la pide. */
  avisa(p, t, f, r = 0) {
    const q = { marca: p.clone(), t: 0, fin: t, f, r };
    this.marcas.push(q);
    return q;
  }
  /** Entra un guardia nuevo en plena partida. */
  entra(tipo, p) {
    const [x, z] = this.w.hueco(Math.random, p.x, p.z, 1.2, 0.6),
      m = crea(this, x, z, tipo);
    m.yaw = m.py = Math.atan2(-x, -z);
    m.pp = m.b.p.clone();
    this.polvo(m.b.p, 16);
    return m;
  }
  /** Un guardia más, por donde no se le vea venir. */
  refuerzo(tipo = 'pala') {
    if (this.mis.refuerzo) return this.mis.refuerzo(this);
    if (this.malos.length >= this.tropa.n - 2) return;
    const j = this.jug.b.p,
      w = this.w;
    for (let i = 0; i < 30; i++) {
      const a = rnd(TAU),
        x = j.x + Math.cos(a) * 20,
        z = j.z + Math.sin(a) * 20;
      if (Math.max(Math.abs(x), Math.abs(z)) > 35 || !w.libre(x, z, 0.9) || w.dist(x, z) > 60000) continue;
      if (this.mis.limpia) this.obj[0].n++;
      this.pintaObj();
      return this.avisa(v3(x, w.h(x, z), z), 1.6, () => this.entra(tipo, v3(x, 0, z)).alerta(false));
    }
  }
  /** Alguien habla por los altavoces en plena partida: una línea abajo, sin parar nada. */
  dice(q, s) {
    if (!s) return;
    S.radio();
    for (let i = 0; i < 6; i++) this.luego(i * 0.09, () => S.voz(TONO[q] || 60));
    this.dicho = 2 + s.length * 0.055;
    if (!hayDOM) return;
    $('hV').innerHTML = `<b>${q}</b> ${s}`;
    $('hV').hidden = false;
  }
  /** Lo que tiene que decir la voz en este nivel, a su hora. */
  pasoVoz(dt) {
    if (this.dicho > 0 && (this.dicho -= dt) <= 0 && hayDOM) $('hV').hidden = true;
    const l = VOCES[this.def.niv];
    if (l && this.dichos.length < l.length && this.t > l[this.dichos.length][0]) {
      const q = l[this.dichos.length];
      this.dichos.push(q);
      this.dice('Krampus', q[1]);
    }
  }
  /** Se pierde sin que Cardo caiga: la misión ya no tiene arreglo. */
  pierde(motivo) {
    if (this.fin) return;
    this.fin = 'mal';
    this.motivo = motivo;
    this.jug.lento = false;
    this.jug.b.v.set(0, 0, 0);
    this.frena(1, 0.13);
    S.falla();
    this.tFin = 0.9;
  }
  /** Pasos de alguien a quien no se ve: se dibujan donde suenan. */
  ruido(m) {
    const j = this.jug.b.p,
      d = hyp(m.b.p.x - j.x, m.b.p.z - j.z);
    if (d < this.velo.r * 0.7 || d > 26 || this.t < (m.oido || 0)) return;
    m.oido = this.t + 0.5;
    const q = m.b.p.clone().setY(m.b.p.y + 0.6);
    this.flota(m.est === 'caza' ? 'CRAC' : 'cric', () => q, 0.8, m.est === 'caza' ? 'ru a' : 'ru');
    rui(0.07, 0.12 * clamp(1.3 - d / 26, 0.1, 1), m.tipo === 'bruto' ? 700 : 2200, 'bandpass', 500, 0, 0.3);
  }
  /* ── avisos y efectos ── */
  luego(t, f) {
    this.cola.push({ t, f });
  }
  sacude(v) {
    if (OP.tiembla) this.sac = Math.min(1.1, this.sac + v);
  }
  /** Temblor sostenido: no se acumula. */
  tiembla(v) {
    if (OP.tiembla) this.sac = Math.max(this.sac, v);
  }
  /** Golpe seco de cámara: se va hacia donde pegas, se acerca un poco y vuelve. `k`: 1 es una patada. */
  tumbo(d, k) {
    if (!OP.tiembla) return;
    const m = hyp(d.x, d.z) || 1;
    this.tum = { x: (d.x / m) * k, z: (d.z / m) * k, t: 0 };
  }
  /** Lo que se ve donde choca un proyectil. `n`: hacia dónde mira lo golpeado. Solo dibujo. */
  choque(b, n, en = 'muro') {
    const p = b.p,
      suelo = en === 'muro' && n.y > 0.5,
      fuego = b.k !== 'baston';
    this.go.pon(p, n, (en === 'muro' ? 0.5 : 0.62) * (b.k === 'bomba' || b.carbon ? 1.5 : 1), fuego ? '#ffb48a' : '#fff');
    /* esquirlas hacia fuera, del color de lo golpeado */
    const col = suelo ? '#eef4ff' : { cuerpo: '#4d6079', chapa: '#aab0bb', madera: '#7d5230' }[en] || '#57505f';
    for (let i = 0; i < 6; i++) {
      const g = rnd(0.05, suelo ? 0.14 : 0.11);
      this.tr.pon(
        p,
        v3(n.x * rnd(2, 5) + rnd(-2.2, 2.2), n.y * 3 + rnd(1, 4), n.z * rnd(2, 5) + rnd(-2.2, 2.2)),
        [g, g * 0.6, g * 1.6],
        i % 3 ? col : '#eef4ff',
        rnd(0.4, 0.8),
      );
    }
    if (suelo) this.w.ras.pon(p.x, p.z, 0.4, 0.4, 0, fuego ? 1 : 0.6);
  }
  polvo(p, n, v = 1) {
    if (!this.hu) return;
    for (let i = 0; i < n; i++)
      this.hu.pon(
        p.x + rnd(-0.25, 0.25),
        p.y + rnd(0.02, 0.2),
        p.z + rnd(-0.25, 0.25),
        rnd(-1.6, 1.6) * v,
        rnd(0.4, 2.4) * v,
        rnd(-1.6, 1.6) * v,
        rnd(0.35, 0.85),
        rnd(0.14, 0.42),
        G.polvo || [0.42, 0.5, 0.68],
        0.55,
        1.5,
        1.4,
        0.12,
      );
  }
  chispa(p, n, c = [8, 2.4, 0.5]) {
    for (let i = 0; i < n; i++)
      this.lz.pon(p.x, p.y, p.z, rnd(-6, 6), rnd(-1, 7), rnd(-6, 6), rnd(0.25, 0.75), rnd(0.04, 0.11), c, 1, 14, 0, 0.4);
  }
  destello(p, c, i = 60, t = 0.16) {
    this.fl.p.copy(p);
    this.fl.c.set(c);
    this.flI = i;
    this.flT = this.flM = t;
  }
  frena(t, k = 0.18) {
    if (t > this.lenT) {
      this.lenT = t;
      this.lenK = k;
    }
  }
  oyen(p, r, fijo) {
    const q = r * (fijo ? 1 : (this.m.sil ? 0.55 : 1) * (this.m.campana ? 1.8 : 1) * (this.def.oido || 1));
    for (const m of this.malos) if (!m.ko && m.est !== 'caza' && hyp(m.b.p.x - p.x, m.b.p.z - p.z) < q) m.oye(p, fijo);
  }
  signo(m, s) {
    this.flota(s, () => (m.ko ? null : _a.set(m.b.p.x, m.b.p.y + 2.35 * m.c.esc, m.b.p.z)), 0.9, 'sg' + (s === '!' ? ' a' : ''));
  }
  texto(s, p) {
    const q = p.clone(),
      y = this.flo.find((f) => f.tx === s);
    /* el mismo aviso dos veces a la vez solo estorba: el que ya está se muda */
    if (y) return ((y.f = () => q), (y.t = y.m));
    const f = this.flota(s, () => q, 0.85, 'tx');
    if (f) f.tx = s;
  }
  /** Texto que flota sobre la partida. El sitio se lo busca al dibujarse por primera vez (`acomoda`). */
  flota(s, f, t, cl) {
    if (!hayDOM) return;
    if (this.flo.length > this.floM) this.flo.shift().e.remove();
    const e = document.createElement('div');
    e.className = 'fl ' + cl;
    e.textContent = s;
    $('flo').append(e);
    const q = { e, f, t, m: t, cl, ...mide(s, LETRA[cl.trim()] || 30) };
    this.flo.push(q);
    return q;
  }
  /** Onomatopeya. La pinta el CSS. */
  ono(s, p, cl = '') {
    if (!hayDOM || (this.tono > 0 && !cl)) return;
    /* la misma dos veces seguidas no dice nada nuevo y tapa el doble */
    if (cl !== 'g' && this.flo.some((f) => f.s === s && !f.x && f.m - f.t < 0.35)) return;
    if (!cl) this.tono = 0.13;
    const q = p.clone();
    q.y += cl ? 1.2 : 2.6;
    /* como mucho una grande y dos más: en mitad de una pelea tapaban a quien pega */
    const l = this.flo.filter((f) => f.ono && !f.x),
      so = cl === 'g' ? l.filter((f) => f.ono === 'g') : l.slice(0, -2);
    for (const f of so) f.t = 0;
    const f = this.flota('', () => q, cl ? 0.4 : 0.55, 'ono ' + cl),
      e = f.e;
    f.ono = cl || 'm';
    f.s = s;
    Object.assign(f, mide(s, { g: 78, p: 26 }[cl] || 38, 1));
    f.ap = { g: 215, p: 105 }[cl] || 140;
    e.innerHTML = `<b style="--r:${rnd(-14, 14).toFixed(0)}deg"><span>${s}</span></b>`;
  }
  /** Fogonazo de líneas en el punto del golpe. */
  impacto(p, k = 1) {
    _b.copy(p).project(cam);
    FX.gol.set((_b.x + 1) / 2, (_b.y + 1) / 2, k);
  }
  /** Consejos: cada uno desaparece para siempre cuando se usa lo que explica. */
  usado(k) {
    if (!this.sabe[k]) {
      this.sabe[k] = 1;
      mem.set('sabe', this.sabe);
    }
  }
  logra(k) {
    this.tiene = this.tiene || {};
    this.tiene[k] = 1;
  }
  consejo() {
    const s = this.sabe,
      c = this.vivo && !this.fin && this.niv > 0; // sin número de nivel no se enseña nada
    let t = '';
    if (c && this.t > 2.6) {
      if (this.tiene && this.tiene.objeto && !s.objeto && this.objs.l.length)
        t = [
          `<b>${tecla('objeto')}</b> usa ` + OBJETOS[this.objs.l[0]].n.toLowerCase() + ': ' + OBJETOS[this.objs.l[0]].d.toLowerCase(),
          'Botón Objeto: ' + OBJETOS[this.objs.l[0]].d.toLowerCase(),
        ][E.tac ? 1 : 0];
      else if (!s.lento && this.tension > 0.5)
        t = E.tac ? 'Botón Lento: 3 segundos de ventaja' : `<b>${tecla('lento')}</b> frena el tiempo 3 segundos`;
      else if (!s.gancho)
        t = (E.tac ? 'Botón Gancho' : `<b>${tecla('gancho')}</b> lanza el gancho`) + ': lo ligero viene, a lo pesado vas tú';
    }
    if (t !== this.tip) {
      this.tip = t;
      $('tip').innerHTML = t;
      $('tip').classList.toggle('v', !!t);
    }
  }
  marca() {
    this.tm = 0.16;
  }
  pintaObj() {
    if (hayDOM)
      $('hObj').innerHTML = this.obj
        .map((o, i) =>
          i && !this.obj[i - 1].h
            ? ''
            : `<li class="${o.h ? 'si' : ''}">${o.t}${o.n > 1 ? ` <b>${Math.min(o.v, o.n)}/${o.n}</b>` : ''}</li>`,
        )
        .join('');
  }
  cumple(i, k = 1) {
    const o = this.obj[i];
    if (!o || o.h) return;
    o.v += k;
    if (o.v >= o.n) {
      o.h = true;
      S.meta();
      if (i === 0 && this.obj[1]) {
        this.sal.abre();
        this.grande('Afuera');
      } else if (this.fin !== 'bien') this.gana();
    } else S.coge();
    this.pintaObj();
  }
  hud() {
    if (!hayDOM) return;
    let s = this.per.verB();
    if (this.lanza) s += `<b>${this.lanza}</b>`;
    $('hAm').innerHTML = s;
    $('hAm').className = this.lanza ? 'fuego' : this.cad && this.bastM && !this.bast ? 'seco' : '';
    this.per.rotula();
    const O = this.objs;
    $('hO').innerHTML =
      Array.from(
        { length: O ? O.max : 1 },
        (_, i) => `<div class="${O && O.l[i] ? '' : 'no'}">${O && O.l[i] ? icono(O.l[i]) : ''}</div>`,
      ).join('') + `<kbd>${tecla('objeto')}</kbd>`;
    $('hHp').innerHTML =
      this.hpM > 1 ? Array.from({ length: this.hpM }, (_, i) => `<i class="${i < this.hp ? '' : 'no'}"></i>`).join('') : '';
  }
  grande(s, t = 1.7) {
    if (!hayDOM) return;
    const g = $('gran');
    g.textContent = s;
    g.style.setProperty('--t', t + 's');
    g.classList.add('va');
    /* desde el principio, sin obligar a recolocar la página a mitad del cuadro */
    for (const a of g.getAnimations()) ((a.currentTime = 0), a.play());
  }

  /* ── combate ── */
  bala(k, p, v, d, e = {}) {
    const b = {
      k,
      p: p.clone(),
      v: v.clone(),
      d,
      t: 0,
      n: 0,
      g: k === 'brasa' ? 0 : k === 'bola' ? 3 : 5,
      reb: (this.m.rebote || 0) + (junto(this.m, 'billar') ? 2 : 0),
      ...e,
    };
    this.balas.push(b);
    return b;
  }
  /** Ayuda de puntería: elige al enemigo más centrado dentro de un cono, adelanta el tiro y compensa la caída. */
  apuntaA(o, d, max, cono, vel) {
    let me = null,
      mc = Math.cos(cono * (OP.ayuda ?? 1));
    for (const m of this.malos) {
      if (m.ko) continue;
      const q = m.ojo(_a);
      q.y -= 0.42 * m.c.esc;
      const l = q.distanceTo(o);
      if (l > max) continue;
      const t = l / vel;
      q.x += m.b.v.x * t;
      q.z += m.b.v.z * t;
      const a = q.x - o.x,
        b = q.z - o.z,
        e = hyp(a, b) || 1,
        c = (a * d.x + b * d.z) / e,
        ancho = Math.cos(Math.min(1.2, Math.atan2(0.75, e)));
      if (c > Math.min(mc, ancho)) {
        mc = Math.max(mc, c);
        me = q.clone().sub(o);
      }
    }
    if (me) {
      const l = me.length();
      me.y += 2.5 * Math.pow(l / vel, 2);
      return me.normalize();
    }
    return d
      .clone()
      .addScaledVector(v3(0, 1, 0), 0.03)
      .normalize();
  }
  ataca(o, d) {
    if (this.cdA > 0) return false;
    const j = this.jug;
    this.loc?.accion?.('b0', d);
    if (this.lanza > 0) {
      this.lanza--;
      this.cdA = 0.24;
      const D = this.apuntaA(o, d, 40, COMBATE.cono, COMBATE.bola);
      this.bala('bola', o, D.multiplyScalar(COMBATE.bola), this, { boom: this.m.metralla ? 1 : 0 });
      S.disparo(1);
      this.destello(o, '#ff8a3a', 26, 0.09);
      this.sacude(0.22);
      j.b.v.x -= d.x * 2.4;
      j.b.v.z -= d.z * 2.4;
      for (let i = 0; i < 12; i++)
        this.lz.pon(
          o.x + d.x * 0.6,
          o.y,
          o.z + d.z * 0.6,
          d.x * rnd(3, 9) + rnd(-2, 2),
          rnd(-1, 2),
          d.z * rnd(3, 9) + rnd(-2, 2),
          rnd(0.12, 0.3),
          rnd(0.06, 0.16),
          [7, 2.4, 0.5],
          1,
          4,
        );
      this.oyen(j.b.p, 20);
      if (!this.lanza)
        this.sueltas.push({
          p: o.clone(),
          v: d
            .clone()
            .multiplyScalar(5)
            .add(v3(0, 3, 0)),
          r: 0,
          w: 9,
          n: 0,
          t: 0,
          vac: 1,
        });
      this.hud();
      return true;
    }
    if (this.bast > 0) {
      this.bast--;
      this.cdA = this.cad || 0.19;
      /* con ritmo propio, el gesto dura lo que tarda en salir el siguiente: brazo y bastón van a la vez */
      j.atT = j.atD = this.cad ? this.cad / this.kCad : 0.3;
      const D = this.apuntaA(o, d, 34, COMBATE.cono, COMBATE.baston);
      this.bala('baston', o, D.multiplyScalar(COMBATE.baston), this, { per: (this.m.per || 0) + (this.m.cristal ? 2 : 0) });
      this.mis.lanza?.(this, d);
      S.lanza();
      this.hud();
      return true;
    }
    const e = this.malos.find((m) => {
      if (m.ko || m.tipo === 'vigia') return false;
      const a = m.b.p.x - j.b.p.x,
        b = m.b.p.z - j.b.p.z,
        l = hyp(a, b);
      return l < 1.9 && (a * d.x + b * d.z) / l > 0.4;
    });
    /* manteniendo pulsado y sin bastones, mover el brazo parecería un lanzamiento del que no sale nada */
    if (!e && this.cad) return false;
    this.cdA = 0.3;
    j.atT = j.atD = 0.3;
    rui(0.12, 0.14, 900, 'bandpass', 2600);
    if (e) {
      e.cae(d.clone(), 7, 2.6, 'puño', 2);
      this.sacude(0.24);
      this.tumbo(d, 0.7);
      this.go.pon(v3(e.b.p.x - d.x * 0.35, e.b.p.y + 1.25, e.b.p.z - d.z * 0.35), v3(-d.x, 0.2, -d.z), 0.6, '#fff', true);
    }
    return true;
  }
  patea(f) {
    const j = this.jug,
      P = this.per;
    if (P.cdP > 0) return;
    P.cdP = P.d.golpe.cd;
    j.patT = j.patD = P.d.golpe.t;
    this.loc?.accion?.('pata', f);
    if (f && !j.tir && j.dash <= 0) this.embiste(f);
    this.pata = COMBATE.ventanaPata;
    this.pataH = new Set();
    rui(0.13, 0.12, 600, 'bandpass', 1500);
    P.golpea(f);
  }
  /** Pasito hacia el enemigo que queda justo fuera de alcance: la patada no se queda corta por un palmo. */
  embiste(f) {
    const p = this.jug.b.p;
    let me = null,
      mm = 4;
    for (const e of this.malos) {
      if (e.ko || e.duerme || e.tipo === 'vigia') continue;
      const a = e.b.p.x - p.x,
        b = e.b.p.z - p.z,
        l = hyp(a, b);
      if (l > 1.5 && l < mm && (a * f.x + b * f.z) / l > 0.72) {
        mm = l;
        me = [a / l, b / l];
      }
    }
    if (me) {
      this.jug.emb = { x: me[0], z: me[1], t: Math.min(0.1, (mm - 1.3) / 17) };
    }
  }
  /** La patada está activa unos fotogramas: perdona pequeños errores de ritmo. */
  pataHaz(d) {
    const j = this.jug,
      o = j.b.p,
      ya = this.pataH,
      al = COMBATE.alcancePata + this.per.alcance + this.kAlc + 0.45 * (this.m.pata || 0) + (j.dash > 0 ? 0.5 : 0),
      sp = hyp(j.b.v.x, j.b.v.z),
      en = (p, r) => {
        const a = p.x - o.x,
          b = p.z - o.z,
          l = hyp(a, b);
        /* lo que está en otra altura no se patea: la torre tiene plataformas una encima de otra */
        if (Math.abs((p.y ?? o.y) - o.y) > 2.2) return false;
        return l < al + r && (l < 0.8 || (a * d.x + b * d.z) / l > 0.35);
      };
    let n = 0;
    for (const e of this.malos)
      if (!e.ko && e.tipo !== 'vigia' && !ya.has(e) && en(e.b.p, 0)) {
        ya.add(e);
        if (e.hp > 1 && !e.jefe && (j.dash > 0 || j.vuelo > 0 || j.tir || this.kPata > 4)) {
          e.hp = 1;
          this.texto('Blindaje roto', e.b.p);
        }
        if (e.atur > 0 && junto(this.m, 'yunque')) {
          this.polvo(e.b.p, 20);
          for (const q of this.malos)
            if (q !== e && !q.ko && q.tipo !== 'vigia' && hyp(q.b.p.x - e.b.p.x, q.b.p.z - e.b.p.z) < 3)
              q.cae(v3(q.b.p.x - e.b.p.x, 0, q.b.p.z - e.b.p.z).normalize(), 9, 4, 'domino', 0);
        }
        e.cae(
          d.clone(),
          (11.5 + Math.min(12, sp) * 0.5 + (j.vuelo > 0 ? 5 : 0) + this.kPata + 2.5 * (this.m.pata || 0)) * this.kLejos * this.per.lejos,
          4,
          'patada',
          0,
        );
        this.go.pon(
          v3(e.b.p.x - d.x * 0.4, e.b.p.y + (e.jefe ? 1.5 : 1.1), e.b.p.z - d.z * 0.4),
          v3(-d.x, 0.25, -d.z),
          e.ko ? 0.95 : 0.7,
          '#fff',
          true,
        );
        n++;
      }
    /* una patada al pie de la torre tira al vigía */
    for (const e of this.malos)
      if (
        !e.ko &&
        e.tipo === 'vigia' &&
        !ya.has(e) &&
        hyp(e.base[0] - o.x, e.base[1] - o.z) < 3.1 &&
        en({ x: e.base[0], z: e.base[1] }, 1.4)
      ) {
        ya.add(e);
        e.cae(d.clone(), 8, 4, 'torre', 0);
        S.madera();
        this.polvo(v3(e.base[0], e.base[2] + 0.2, e.base[1]), 24);
        n++;
      }
    for (const b of this.balas)
      if ((b.k === 'brasa' || b.k === 'bomba') && b.d !== this && hyp(b.p.x - o.x, b.p.z - o.z) < al + 0.5 && b.p.y - o.y < 3) {
        const q = b.d && !b.d.ko ? b.d.ojo(v3()).sub(b.p).normalize() : d.clone();
        if (b.k === 'bomba') {
          b.k = 'brasa';
          b.boom = 1;
          b.g = 0;
          b.fin = 0;
          b.marca = null;
        }
        b.v.copy(q.multiplyScalar(40));
        b.d = this;
        b.t = 0;
        this.per.devuelve(b);
        n++;
        this.texto('¡Devuelta!', b.p);
        this.frena(0.13, 0.12);
        this.destello(b.p, '#ffb060', 30);
        S.rebota();
      }
    for (const s of this.sueltos)
      if (!s.no && !ya.has(s) && en(s.p, s.r)) {
        ya.add(s);
        n++;
        if (s.coge) s.coge();
        else if (s.tipo === 'cajon') this.rompe(s, d);
        else {
          s.trae = false;
          this.lanzaPetardo(s, d, 16 + Math.min(10, sp) * 0.4);
        }
      }
    /* `false` si a eso no le hace nada: ni frena ni sacude */
    for (const q of this.vivos)
      if (q.viva && !ya.has(q) && en(q.p, q.r)) {
        ya.add(q);
        if (q.golpe(d) !== false) n++;
      }
    for (const q of this.objs.a)
      if (q.k === 'bola' && !ya.has(q) && en(q.b.p, q.r)) {
        ya.add(q);
        q.b.v.x = d.x * 15;
        q.b.v.z = d.z * 15;
        q.t = 0;
        n++;
      }
    n += this.mis.patea?.(this, d, ya) || 0;
    if (n) {
      S.patada();
      this.sacude(0.38);
      this.tumbo(d, 1);
      this.marca();
      this.frena(0.06, 0.05);
    }
    return n;
  }
  lanzaPetardo(s, d, v) {
    if (s.col) {
      this.w.saca(s.col);
      s.col = null;
    }
    s.v.set(d.x * v, 2.2, d.z * v);
    s.mov = true;
    s.t = 1.5;
    s.gir = rnd(8, 14) * pick([-1, 1]);
    S.madera(0.4);
  }
  rompe(s, d) {
    if (s.no) return;
    s.no = true;
    this.w.saca(s.col);
    s.m.visible = false;
    S.madera();
    const p = s.p,
      k = s.s;
    for (let i = 0; i < 13; i++)
      this.tr.pon(
        v3(p.x + rnd(-0.4, 0.4), p.y + rnd(0.1, 1) * k, p.z + rnd(-0.4, 0.4)),
        v3(rnd(-3, 3) + (d ? d.x * rnd(2, 8) : 0), rnd(1.5, 6), rnd(-3, 3) + (d ? d.z * rnd(2, 8) : 0)),
        i % 3 ? [rnd(0.4, 0.9), 0.05, 0.13] : [0.12, 0.05, rnd(0.25, 0.5)],
        pick(s.tinta),
      );
    this.polvo(p, 10);
    this.oyen(p, 8);
    if (s.sobre && !s.sobre.no) {
      s.sobre.mov = true;
      s.sobre.v.set(0, 0, 0);
      this.w.saca(s.sobre.col);
    }
    if (Math.random() < 0.3) this.clav.push({ p: v3(p.x, p.y + 0.4, p.z), d: v3(0.2, -1, 0.1).normalize(), t: 0, extra: 1 });
  }
  /** Explosión: tumba a todos en `r`, rompe cajones, encadena petardos. A Cardo solo le hace daño dentro de `letal`. */
  explota(o, r = 5.2, letal = 2.4) {
    if (o.no) return;
    o.no = true;
    if (this.m.mecha) {
      r *= 1.4;
      letal *= 1.4;
    }
    const p = o.p.clone();
    p.y += 0.4;
    if (o.col) this.w.saca(o.col);
    if (o.m) o.m.visible = false;
    S.boom(r / 5.2);
    this.tono = 0;
    /* encima del estallido, no delante */
    this.ono('¡BUUUM!', _a.set(p.x, p.y + 1 + r * 0.3, p.z), 'g');
    this.go.bum(_a.set(p.x, p.y + r * 0.2, p.z), r * (calmo ? 0.34 : 0.5));
    this.tono = 0.3;
    this.impacto(p, 1.6);
    S.petardo();
    this.sacude(clamp(1.2 - hyp(p.x - this.jug.b.p.x, p.z - this.jug.b.p.z) / 26, 0.2, 1));
    this.destello(p, '#ff9a50', 170, 0.4);
    const C = [
      [9, 1, 0.8],
      [2, 8, 2],
      [9, 6, 1.4],
      [2, 4, 10],
      [9, 2, 7],
    ];
    for (let i = 0; i < 110; i++) {
      const a = rnd(TAU),
        e = Math.acos(rnd(-0.35, 1)),
        v = rnd(5, 17);
      this.lz.pon(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * Math.sin(e) * v,
        Math.cos(e) * v,
        Math.sin(a) * Math.sin(e) * v,
        rnd(0.5, 1.4),
        rnd(0.06, 0.16),
        C[i % 5],
        1,
        7,
        0,
        0.22,
      );
    }
    /* primero la bola de fuego y detrás el humo, que dura algo más. Ni muchas ni negras: dentro hay gente peleando */
    const nube = (i) =>
      this.hu.pon(
        p.x + rnd(-1, 1),
        p.y + rnd(1),
        p.z + rnd(-1, 1),
        rnd(-5, 5),
        rnd(1, i % 3 ? 6 : 8),
        rnd(-5, 5),
        i % 3 ? rnd(0.7, 1.3) : rnd(0.28, 0.5),
        rnd(0.9, 1.9),
        [[1, 0.6, 0.1], [0.36, 0.33, 0.43], G.polvo || [0.68, 0.7, 0.84]][i % 3],
        1,
        0.4,
        0.9,
        0.1,
      );
    this.luego(0.1, () => {
      for (let i = 0; i < 18; i++) nube(i);
    });
    this.w.ras.pon(p.x, p.z, r * 1.1, r * 1.1, 0, 1);
    for (let i = 0; i < 10; i++) this.tr.pon(p, v3(rnd(-7, 7), rnd(4, 11), rnd(-7, 7)), [rnd(0.2, 0.6), 0.05, 0.12], '#5a3a22');
    /* lo que revienta contra un techo se queda debajo */
    const o0 = o.p.clone().setY(o.p.y + 0.15),
      tapa = (q) => this.w.separa(o0, _b.copy(q).setY(q.y + 0.3));
    this.luego(0.05, () => {
      for (const e of this.malos)
        if (!e.ko) {
          const d = e.b.p.distanceTo(p);
          if (d < r && !tapa(e.b.p)) e.cae(v3(e.b.p.x - p.x, 0, e.b.p.z - p.z).normalize(), 15 * (1 - d / r / 1.6), 7.5, 'boom', 0);
        }
      for (const e of this.malos) if (e.ko && e.c.rag && e.c.rag.t > 0.3) this.empuja(e, p, r);
      for (const s of this.sueltos)
        if (!s.no && s !== o && s.p.distanceTo(p) < r && !tapa(s.p)) {
          const d = v3(s.p.x - p.x, 0, s.p.z - p.z).normalize();
          s.coge ? 0 : s.tipo === 'cajon' ? this.rompe(s, d) : this.luego(rnd(0.06, 0.16), () => this.explota(s));
        }
      for (const q of this.vivos) if (q.viva && q.p.distanceTo(p) < r + q.r - 1 && !tapa(q.p)) q.golpe();
      const j = this.jug;
      if (this.vivo) {
        const d = j.b.p.distanceTo(p);
        if (d < r + 1 && !tapa(j.b.p)) {
          const k = 1 - d / (r + 1);
          _a.subVectors(j.b.p, p).setY(0).normalize();
          j.b.v.x += _a.x * 15 * k;
          j.b.v.z += _a.z * 15 * k;
          if (d < letal && !this.m.petardo && !(j.dash > 0)) this.pupa(1, p, o.de);
        }
      }
    });
    this.oyen(p, 26);
    this.per.asusta(p, r);
  }
  /** Vuelve a mover a un caído: las explosiones y los golpes no lo ignoran. */
  empuja(e, p, r) {
    const g = e.c.rag,
      q = e.c.j[0],
      d = q.distanceTo(p);
    if (d > r) return;
    const k = (1 - d / r) * 13;
    g.t = Math.min(g.t, 0.6);
    _a.subVectors(q, p).setY(0).normalize();
    for (let i = 0; i < 15; i++) {
      g.v[i].x -= (_a.x * k + rnd(-1, 1)) / 60;
      g.v[i].y -= (k * 0.6) / 60;
      g.v[i].z -= (_a.z * k + rnd(-1, 1)) / 60;
    }
  }
  /** `de`: desde dónde. `quien`: el enemigo que lo ha hecho, si ha sido alguien. */
  pupa(n, de, quien) {
    if (!this.vivo || this.fin) return;
    if (this.jug.dash > 0) return this.esquiva();
    if (this.inv > 0 || this.jug.tir || this.per.aSalvo) return;
    if (this.mis.pupa?.(this, n, de, quien)) return;
    if (this.objs.para(this.jug.b.p)) {
      this.inv = 0.9;
      return;
    }
    this.hp -= n;
    this.tDano = 0;
    this.inv = 0.9;
    FX.dano = 1;
    S.dano();
    this.sacude(0.6);
    if (de) this.tumbo(v3(this.jug.b.p.x - de.x, 0, this.jug.b.p.z - de.z), 0.9);
    this.hud();
    if (this.hp <= 0) this.muere(de);
    else this.frena(0.16, 0.15);
  }
  /** Finta en el último instante: devuelve un segundo de tiempo lento. */
  esquiva() {
    const j = this.jug;
    if (j.esq) return;
    j.esq = true;
    j.suma(1, true);
    this.per.justa();
    this.texto('Por los pelos', v3(j.b.p.x, j.b.p.y + 1.6, j.b.p.z));
    S.lleno();
    this.frena(0.12, 0.2);
  }
  muere(de) {
    if (this.fin) return;
    this.fin = 'mal';
    const j = this.jug;
    quitaLoc(this);
    j.lento = false;
    this.frena(1, 0.13);
    S.falla();
    const d = de ? v3(j.b.p.x - de.x, 0, j.b.p.z - de.z).normalize() : v3(-Math.sin(j.yaw), 0, -Math.cos(j.yaw));
    j.c.suelta(d, 9, 4);
    this.tFin = 0.75;
  }
  gana() {
    if (this.fin) return;
    this.fin = 'bien';
    quitaLoc(this);
    this.jug.lento = false;
    this.frena(0.8, 0.14);
    S.meta();
    this.tFin = 0.95;
  }
  baja(m, como, sigilo) {
    this.bajas++;
    this.combo = this.comT > 0 ? this.combo + 1 : 1;
    this.comT = 2.6;
    this.marca();
    const p = m.ojo(v3()),
      j = this.jug,
      frase = {
        cabeza: 'En la frente',
        objeto: 'Aplastado',
        domino: 'Dominó',
        torre: 'Abajo',
        pared: 'Contra la pared',
        sorpresa: 'Sorpresa',
        libro: 'Final flojo',
        zanca: 'Zancadilla',
      }[como];
    /* en Riesgo cada remate dice lo que ha sido y lo que paga; el sigilo y la cuenta de seguidos no son de allí */
    const suyo = this.mis.remate?.(this, m, como);
    if (suyo) this.impacto(p, 1.3);
    else if (frase) this.texto(frase, p);
    else if (!this.mis.remate) {
      if (sigilo && (como === 'patada' || como === 'puño')) this.texto('Sin ruido', p);
      else if (this.combo > 1) this.texto('×' + this.combo, p);
    }
    j.suma(j.lento ? (this.m.segundo ? (junto(this.m, 'horas') ? 0.9 : 0.5) : 0) : this.porBaja);
    m.como = como;
    const on = {
      patada: this.per.d.golpe.on,
      baston: '¡ZAS!',
      bola: '¡FUSS!',
      cabeza: '¡CLONC!',
      puño: '¡PAF!',
      domino: '¡PUMBA!',
      pared: '¡CRAC!',
      torre: '¡AAAH!',
      objeto: '¡CHOF!',
      libro: '¡PLAF!',
      reno: '¡PATAPUM!',
      trineo: '¡CRASH!',
      pala: '¡DONG!',
      fuego: { veneno: '¡PUAJ!', sangre: '¡GLUPS!', desgarro: '¡CHAS!', pico: '¡CUAC!' }[m.ult] || '¡FUUU!',
      escupe: '¡CHOF!',
      aguja: '¡CHAS!',
      sierra: '¡BRRRAS!',
      moneda: '¡CLIN!',
      cobro: '¡CHIN!',
      oca: '¡CUAC!',
      uve: '¡FLAP!',
      culo: '¡CULAZO!',
    }[como];
    if (on) this.ono(on, p);
    if (!suyo) this.impacto(p);
    if (!(sigilo && como !== 'boom')) this.oyen(m.b.p, 6);
    if (this.mis.limpia) this.cumple(0);
    this.mis.baja?.(this, m, como);
    this.per.baja(m, como);
    const q = this.malos.some((e) => !e.ko);
    if (!q && !this.mis.seguida) this.frena(0.45, 0.12);
    else this.frena(this.mis.seguida ? 0.025 : 0.05, 0.07);
    this.gra.ev = this.t;
    this.hud();
  }

  /* ── simulación ── */
  paso(dt) {
    for (let i = this.cola.length - 1; i >= 0; i--) {
      const q = this.cola[i];
      if ((q.t -= dt) <= 0) {
        this.cola.splice(i, 1);
        q.f();
      }
    }
    const j = this.jug,
      w = this.w,
      dj = j.lento ? dt * JUG.lentoJug : dt;
    if (this.vivo && !this.fin) {
      this.t += dt;
      this.pasoVoz(dt);
      this.rul?.paso(dt);
    }
    this.cdA -= dj * this.kCad;
    this.inv -= dt;
    this.comT -= dt;
    this.tDano += dt;
    if (this.fin !== 'mal') this.mando(dt, dj);
    this.par = !this.par;
    if (this.par) {
      const d = dt * 2;
      this.tt -= d;
      if (this.tt < 0) {
        this.tt = 0.5;
        this.turnos = this.def.turnos;
        w.campo(j.b.p.x, j.b.p.z);
      }
      for (const m of this.malos) {
        if (!m.ko) {
          (m.pp ||= v3()).copy(m.b.p);
          m.py = m.yaw;
          m.g0 = m.c.golpeA = m.g1 || 0;
          if (m.foco) (m.fp ||= v3()).copy(m.foco);
        }
        if (m.tipo === 'vigia' && !m.ko) this.mueveFoco(m, d);
        if (m.preso && !m.ko && !(m.tirado > 0)) this.loc.malo(m, d);
        else if (this.fin !== 'mal') m.piensa(d);
        m.g1 = m.c.golpeA;
      }
    }
    this.per.paso(dt, dj);
    this.gancho.paso(dt, dj);
    this.objs.paso(dt);
    this.locCd -= dj;
    this.loc?.paso?.(dt, dj);
    pasoRestos(this, dt, dj);
    this.pasoBalas(dt);
    this.pasoSueltos(dt);
    this.domino();
    for (const v of this.vivos) v.act(dt);
    if (this.vivo && !this.fin) {
      for (const q of this.marcas) if ((q.t += dt) >= q.fin) q.f();
      this.marcas = this.marcas.filter((q) => q.t < q.fin);
      this.mis.paso?.(this, dt);
    }
    for (const f of w.fuegos)
      if (Math.random() < dt * 20)
        this.lz.pon(
          f[0] + rnd(-0.18, 0.18),
          f[1],
          f[2] + rnd(-0.18, 0.18),
          rnd(-0.2, 0.2),
          rnd(1, 2.2),
          rnd(-0.2, 0.2),
          rnd(0.3, 0.7),
          rnd(0.16, 0.42),
          [5, 1.3, 0.18],
          0.8,
          -0.5,
          -0.6 + 1,
        );
    for (const h of w.humos)
      if (Math.random() < dt * 2.2)
        this.hu.pon(
          h[0] + rnd(-0.2, 0.2),
          h[1],
          h[2] + rnd(-0.2, 0.2),
          rnd(0.2, 0.7),
          rnd(0.8, 1.5),
          rnd(-0.2, 0.3),
          rnd(1.8, 2.8),
          rnd(0.42, 0.66),
          G.humo || [0.8, 0.8, 0.9],
          1,
          -0.05,
          1.1,
          0.7,
        );
    if (this.vivo && !this.fin) {
      if (this.carta) {
        this.carta.act();
        if (hyp(this.carta.p.x - j.b.p.x, this.carta.p.z - j.b.p.z) < 1.4) {
          this.carta.quita();
          this.texto('Una carta sin abrir', this.carta.p);
          this.conCarta = true;
          S.lleno();
          S.coge();
          this.carta = null;
        }
      }
      if (this.obj[1] && this.obj[0].h && this.sal.toca(j.b.p) && (this.mis.sale?.(this) ?? true)) this.cumple(1);
      if (!this.mis.seguida) this.graba(dt);
    }
  }
  mando(dt, dj) {
    const j = this.jug,
      f = v3(this.mir.x - j.b.p.x, 0, this.mir.z - j.b.p.z);
    let [x, z] = this.fin ? [0, 0] : rumbo(YAW_CAM);
    if (f.lengthSq() < 0.01) f.set(Math.sin(j.yaw), 0, Math.cos(j.yaw));
    f.normalize();
    j.py = j.yaw;
    if (!this.fin && this.vivo) {
      if (toma('lento', 160)) this.per.especial(f);
      if (toma('loco', 170)) usaLoc(this, f);
      const a = this.loc?.gira?.() || 0;
      if (a) {
        const c = Math.cos(a),
          s = Math.sin(a);
        [x, z] = [x * c + z * s, z * c - x * s];
        f.applyAxisAngle(ARRIBA, a * 0.5);
      }
      /* `guiado`: la habilidad de la X lleva el cuerpo, y las demás esperan */
      if ((this.guiado = !!this.loc?.mando?.(x, z, f, dt, dj))) return olvidaAcc();
      if (this.per.mando(x, z, f, dt, dj)) return;
      if (E.b.finta && j.puede && toma('finta', 170)) j.finta(x, z, f);
      const o = v3(j.b.p.x + f.x * 0.3, j.b.p.y + (j.agachado ? 0.8 : 1.05), j.b.p.z + f.z * 0.3);
      if (toma('pata', 160) || toma('b2', 160)) this.patea(f);
      else if (toma('gancho', 170)) this.per.movil(o, f, x, z);
      else if (toma('objeto', 170)) this.objs.usa(f);
      else if (this.cdA <= 0 && (toma('b0', 190) || (E.bot[0] && (this.lanza || this.mis.seguida)))) this.per.dispara(o, f);
      /* mientras vaya a salir otro, el brazo vuelve atrás a por él */
      j.tira = !!this.cad && !!E.bot[0] && this.bast > 0 && !this.lanza;
      if (this.pata > 0) {
        this.pata -= dj;
        this.pataHaz(f);
      }
    }
    j.paso(dt, x, z);
    j.yaw += ang(j.yaw, Math.atan2(f.x, f.z)) * Math.min(1, dj * 26);
    if (j.dash > 0 && Math.random() < 0.5) this.polvo(j.b.p, 1);
  }
  mueveFoco(m, d) {
    const j = this.jug.b.p,
      b = m.base,
      f = m.foco;
    if (m.est === 'caza') {
      f.x = amor(f.x, j.x, 2.6, d);
      f.z = amor(f.z, j.z, 2.6, d);
    } else if (m.est === 'sospecha') {
      f.x = amor(f.x, m.sus.x, 2.4, d);
      f.z = amor(f.z, m.sus.z, 2.4, d);
    } else {
      m.fa += m.fv * d;
      const R0 = 9.5 + Math.sin(m.fa * 1.7) * 2.6;
      f.x = amor(f.x, b[0] + Math.cos(m.fa) * R0, 2, d);
      f.z = amor(f.z, b[1] + Math.sin(m.fa) * R0, 2, d);
    }
    f.y = this.w.h(f.x, f.z);
    const a = Math.atan2(f.x - b[0], f.z - b[1]);
    m.b.p.x = amor(m.b.p.x, b[0] + Math.sin(a) * 1.25, 3, d);
    m.b.p.z = amor(m.b.p.z, b[1] + Math.cos(a) * 1.25, 3, d);
  }
  pasoBalas(dt) {
    const j = this.jug,
      w = this.w;
    for (const b of this.balas) {
      b.t += dt;
      /* el que se pierde a lo lejos cuenta ya como vuelto: si no, tirar al aire dejaría huecos */
      if (this.cad && b.k === 'baston' && !b.eco && b.t > this.vuelve) {
        b.eco = 1;
        this.bast = Math.min(this.bastM, this.bast + 1);
        this.hud();
      }
      b.v.y -= b.g * dt;
      const l = b.v.length() * dt,
        D = b.v.clone().normalize();
      let q = null;
      if (b.k === 'bomba') {
        if (b.t >= b.fin) {
          b.f = 1;
          this.explota({ p: b.marca.clone(), de: b.d }, 3.3, 2.3);
          continue;
        }
      } else if (b.d === this) {
        for (const e of this.malos) {
          if (e.ko || e === this.titere || (b.ya && b.ya.includes(e))) continue;
          const y0 = e.b.p.y,
            al = 1.85 * e.c.esc,
            px = b.p.x + D.x * l * 0.5,
            pz = b.p.z + D.z * l * 0.5,
            tt = clamp((e.b.p.x - px) * D.x + (e.b.p.z - pz) * D.z, -l * 0.5 - 0.1, l * 0.5 + 0.1),
            y = b.p.y + D.y * (l * 0.5 + tt);
          if (y > y0 - 0.1 && y < y0 + al + 0.2 && hyp(px + D.x * tt - e.b.p.x, pz + D.z * tt - e.b.p.z) < 0.5 * e.c.esc) {
            q = e;
            const cab = y > y0 + al - 0.36,
              bl = e.hp > 1 || e.tipo === 'afin' || !!e.tapa?.(D);
            if (b.boom) {
              this.explota({ p: e.b.p.clone() }, junto(this.m, 'traca') ? 6.8 : 3.4, 1.6);
            }
            e.por = b;
            this.choque(
              { ...b, p: v3(px + D.x * (tt - 0.3), y, pz + D.z * (tt - 0.3)) },
              D.clone().negate(),
              e.tapa?.(D) ? 'chapa' : 'cuerpo',
            );
            e.cae(v3(D.x, 0, D.z).normalize(), b.k === 'bola' ? 13 : 9, 2.8, b.como || (cab ? 'cabeza' : b.k), cab ? 2 : 1);
            if (b.k === 'baston') {
              if (bl) {
                if (!b.eco) this.tiraBaston(b.p, D, b.t);
              } else if (b.per > 0) {
                b.per--;
                (b.ya = b.ya || []).push(e);
                q = null;
              } else if (!b.eco) this.clav.push({ e, j: cab ? 2 : 1, d: D.clone(), p: v3(), t: this.cad && b.t });
            }
            break;
          }
        }
        if (!q)
          for (const s of this.sueltos)
            if (
              !s.no &&
              s.tipo === 'petardo' &&
              hyp(b.p.x + D.x * l * 0.5 - s.p.x, b.p.z + D.z * l * 0.5 - s.p.z) < 0.8 &&
              Math.abs(b.p.y - s.p.y - 0.4) < 1.1
            ) {
              this.explota(s);
              q = s;
              break;
            }
        if (!q)
          for (const o of this.vivos)
            if (o.viva && b.p.distanceTo(o.p) < o.r) {
              this.choque(b, D.clone().negate());
              o.golpe(D);
              q = o;
              if (b.k === 'baston' && !b.eco) this.tiraBaston(b.p, D, b.t);
              break;
            }
      } else if (this.vivo) {
        const c = j.b,
          px = b.p.x + D.x * l * 0.5,
          py = b.p.y + D.y * l * 0.5,
          pz = b.p.z + D.z * l * 0.5,
          d = hyp(px - c.p.x, py - clamp(py, c.p.y + 0.2, c.p.y + c.h), pz - c.p.z);
        if (b.carbon ? d < 1.5 && j.casi > 0 : d < 0.62 && j.dash > 0) b.carbon ? b.d.casi() : this.esquiva();
        else if (d < 0.34 && !j.tir && !this.per.aSalvo) {
          q = j;
          this.choque(b, D.clone().negate(), 'cuerpo');
          this.pupa(1, b.p, b.d);
        } else if (d < 1.5 && !b.w) {
          b.w = 1;
          rui(0.22, 0.13, 700, 'bandpass', 300);
        }
      }
      if (!q && l > 0) {
        let r = rayo(w, b.p, D, l + 0.02, null);
        if (r && r.c && r.c.torre && b.d === this) r = null;
        if (r) {
          q = r;
          b.p.addScaledVector(D, r.d);
          if (r.c?.golpea && b.d !== this) r.c.golpea(b);
          const caj = r.c && this.sueltos.find((s) => s.col === r.c);
          this.choque(b, v3(...r.n), caj ? 'madera' : 'muro');
          if (caj && caj.tipo === 'cajon') this.rompe(caj, D);
          if (b.k === 'baston') {
            this.oyen(b.p, 7);
            if (b.reb > 0 && Math.abs(r.n[1]) < 0.5) {
              b.reb--;
              const n = v3(...r.n),
                s = b.v.length();
              let R2 = D.clone().addScaledVector(n, -2 * D.dot(n));
              const e = this.malos
                .filter((m) => !m.ko && m.b.p.distanceTo(b.p) < 14 && seVen(w, b.p.clone().addScaledVector(n, 0.3), m.ojo(v3())))
                .sort((p, k) => p.b.p.distanceTo(b.p) - k.b.p.distanceTo(b.p))[0];
              if (e) {
                R2 = e
                  .ojo(v3())
                  .setY(e.b.p.y + 1.2)
                  .sub(b.p)
                  .normalize();
              }
              b.p.addScaledVector(n, 0.1);
              b.v.copy(R2.multiplyScalar(s * 0.9));
              S.rebota();
              this.chispa(b.p, 8, [4, 4, 5]);
              q = null;
              continue;
            }
            if (!b.eco) this.clav.push({ p: b.p.clone().addScaledVector(D, -0.3), d: D, t: this.cad && b.t });
            S.clava();
            this.polvo(b.p, 5);
            this.chispa(b.p, 4, [3, 3, 3.4]);
          } else {
            if (b.boom) this.explota({ p: b.p.clone() }, junto(this.m, 'traca') ? 6.8 : 3.4, 1.6);
            this.chispa(b.p, 12);
            this.polvo(b.p, 7);
            rui(0.12, 0.1, 900, 'lowpass');
          }
        }
      }
      if (q || b.t > (b.dura ?? 4)) {
        b.f = 1;
        b.alFin?.(q);
      } else {
        b.p.addScaledVector(D, l);
        if ((b.n += dt) > (b.k === 'baston' || b.k === 'bola' ? 0.007 : 0.012)) {
          b.n = 0;
          if (b.estela) b.estela();
          else if (b.k === 'baston') this.lz.pon(b.p.x, b.p.y, b.p.z, 0, 0, 0, 0.16, 0.07, [0.9, 0.9, 1.2], 0.5);
          else if (b.k !== 'bola' && (b.hu = (b.hu || 0) + 1) % 4 === 0) {
            /* nubecillas con su tinta, de donde acaba la llama. Las chispas de antes se quemaban en blanco sobre la nieve */
            const k = (b.k === 'bomba' || b.carbon || b.nieve ? 1.5 : 1) / Math.max(1, b.v.length());
            this.hu.pon(
              b.p.x - b.v.x * k,
              b.p.y - b.v.y * k,
              b.p.z - b.v.z * k,
              rnd(-0.3, 0.3),
              rnd(0.2, 0.8),
              rnd(-0.3, 0.3),
              rnd(0.22, 0.4),
              rnd(0.13, 0.22),
              b.d === this ? [0.35, 0.75, 1] : b.nieve ? [1, 0.62, 0.85] : [1, 0.5, 0.08],
              1,
            );
          }
        }
      }
    }
    this.balas = this.balas.filter((b) => !b.f);
  }
  /** Bastón que cae al suelo. `t`: lo que lleva volando. Con ritmo propio, lo que tarda en volver se cuenta desde que sale de la mano. */
  tiraBaston(p, D, t) {
    this.clav.push({
      p: v3(p.x - D.x * 0.6, this.w.piso(p.x, p.z, p.y) + 0.35, p.z - D.z * 0.6),
      d: v3(D.x * 0.3, -1, D.z * 0.3).normalize(),
      t: this.cad && t,
    });
  }
  pasoSueltos(dt) {
    const j = this.jug,
      w = this.w;
    for (const s of this.sueltas) {
      s.t += dt;
      if (s.q) continue;
      s.v.y -= 15 * dt;
      s.p.addScaledVector(s.v, dt);
      s.r += s.w * dt;
      const y = w.piso(s.p.x, s.p.z, s.p.y) + 0.08;
      if (s.p.y < y) {
        s.p.y = y;
        if (s.v.y < -2) {
          s.v.y *= -0.3;
          s.v.x *= 0.5;
          s.v.z *= 0.5;
          s.w *= 0.4;
        } else s.q = 1;
      }
    }
    for (const s of this.sueltos)
      if (s.mov && !s.no) {
        s.v.y -= 20 * dt;
        const b = { p: s.p, v: s.v, r: s.r * 0.8, h: s.h, suelo: s.p.y - w.piso(s.p.x, s.p.z, s.p.y) < 0.05, pared: null };
        const v0 = hyp(s.v.x, s.v.z),
          d0 = v3(s.v.x, 0, s.v.z).normalize();
        mueve(w, b, dt, { paso: 0.1, pega: 0 });
        if (s.tipo === 'petardo') {
          s.t -= dt;
          s.m.rotation.y += s.gir * dt;
          if (b.suelo) {
            const k = Math.exp(-0.9 * dt);
            s.v.x *= k;
            s.v.z *= k;
            w.ras.pon(s.p.x, s.p.z, 0.6, 0.7, 0, 0.8);
          }
          this.lz.pon(s.p.x, s.p.y + 0.85, s.p.z, rnd(-1.5, 1.5), rnd(1, 3), rnd(-1.5, 1.5), 0.3, 0.07, [7, 3, 0.6], 1, 6);
          if (s.trae && hyp(s.p.x - j.b.p.x, s.p.z - j.b.p.z) < 1.7) {
            s.trae = false;
            s.v.x *= 0.12;
            s.v.z *= 0.12;
          }
          const h = this.malos.find((e) => !e.ko && hyp(e.b.p.x - s.p.x, e.b.p.z - s.p.z) < 0.95 && Math.abs(e.b.p.y - s.p.y) < 1.5);
          if (h || (b.pared && v0 > 4) || s.t <= 0) {
            if (h) this.texto('Paquete entregado', s.p);
            this.explota(s);
          }
        } else {
          const h =
            s.tipo === 'cajon' &&
            v0 > 3 &&
            this.malos.find(
              (e) => !e.ko && e.tipo !== 'vigia' && hyp(e.b.p.x - s.p.x, e.b.p.z - s.p.z) < 0.95 && Math.abs(e.b.p.y + 0.8 - s.p.y) < 1.5,
            );
          if (h) h.cae(d0.clone(), 8, 3, 'objeto', 1);
          s.m.rotation.x += dt * 5;
          if (h || (b.suelo && s.v.y <= 0)) {
            s.mov = false;
            s.m.rotation.x = 0;
            s.coge ? s.coge() : this.rompe(s, d0);
          }
        }
        s.m.position.copy(s.p);
      }
    if (this.vivo && !this.fin) {
      for (const s of this.sueltas)
        if (!s.vac && s.t > 0.12 && !s.f && !this.lanza) {
          const d = _a.set(j.b.p.x, j.b.p.y + 0.9, j.b.p.z).distanceTo(s.p);
          if (d < (s.q ? 1.4 : COMBATE.alVuelo)) {
            s.f = 1;
            this.lanza = s.n + 2 * (this.m.balas || 0);
            S.coge();
            if (!s.q) {
              this.texto('¡Al vuelo!', s.p);
              this.lanza++;
            }
            this.hud();
          }
        }
      for (const q of this.clav) {
        q.t += dt;
        if (
          q.t > 0.22 &&
          this.bast < this.bastM &&
          (q.t > this.vuelve || (hyp(q.p.x - j.b.p.x, q.p.z - j.b.p.z) < COMBATE.recoge && q.p.y - j.b.p.y < 3))
        ) {
          q.f = 1;
          /* lanzando sin parar, sonar con cada uno sería un martilleo: solo avisa si no quedaba ninguno */
          if (!this.cad || !this.bast) S.coge();
          this.bast++;
          this.hud();
        }
      }
    }
    this.sueltas = this.sueltas.filter((s) => !s.f && s.t < 40 && !(s.vac && s.t > 3));
    this.clav = this.clav.filter((q) => !q.f);
  }
  /** Un cuerpo lanzado de una patada derriba a quien pille. */
  domino() {
    for (const m of this.malos) {
      const g = m.ko && m.c.rag;
      if (!g || g.t > 0.75 || (m.como !== 'patada' && m.como !== 'boom')) continue;
      const p = m.c.j[0],
        vx = (p.x - g.v[0].x) * 60,
        vz = (p.z - g.v[0].z) * 60;
      if (hyp(vx, vz) < 5) continue;
      for (const e of this.malos)
        if (!e.ko && e.tipo !== 'vigia' && hyp(e.b.p.x - p.x, e.b.p.z - p.z) < 0.95 && Math.abs(e.b.p.y + 0.9 - p.y) < 1.3) {
          e.cae(v3(vx, 0, vz).normalize(), 8, 3, 'domino', 1);
          this.sacude(0.25);
        }
    }
  }
  /** Guarda los últimos segundos para repetirlos a velocidad real al ganar. */
  graba(dt) {
    const R0 = this.gra;
    if ((R0.t += dt) < 1 / 45) return;
    R0.t -= 1 / 45;
    const A2 = [this.jug, ...this.malos].map((m) => {
      const q = new Float32Array(47);
      m.c.j.forEach((p, i) => {
        q[i * 3] = p.x;
        q[i * 3 + 1] = p.y;
        q[i * 3 + 2] = p.z;
      });
      q[45] = m.yaw;
      q[46] = m.ko ? 1 : m === this.jug ? (this.lanza ? 2 : this.bast ? 3 : 0) : COD[m.c.arma] || 0;
      return q;
    });
    const U = [];
    for (const m of this.utiles) if (m.visible) U.push([m, m.position.clone(), m.quaternion.clone(), m.scale.x]);
    R0.f.push({ A: A2, B: this.balas.filter((b) => !b.m).map((b) => [b.k, b.p.clone(), b.v.clone(), b.d === this ? 1 : 0]), U });
    if (R0.f.length > 400) R0.f.shift();
  }

  /* ── dibujo ── */
  /**
   * Coloca los cuerpos entre el paso anterior y el último. Sin esto, con el tiempo lento el mundo
   * avanza a 12 o 24 saltos por segundo aunque se dibujen 60. `al`: fracción del paso ya transcurrida.
   */
  interpola(al) {
    this.al = al;
    const j = this.jug;
    j.c.p.lerpVectors(j.pp, j.b.p, al);
    j.c.yaw = j.py + ang(j.py, j.yaw) * al;
    /* la IA va a la mitad de pasos: `par` dice en cuál de los dos estamos */
    const k = (al + (this.par ? 0 : 1)) / 2;
    for (const m of this.malos) {
      if (!m.pp || m.ko) continue;
      m.c.p.lerpVectors(m.pp, m.b.p, k);
      m.c.yaw = m.py + ang(m.py, m.yaw) * k;
      m.c.golpeA = m.g0 > 0 && m.g1 > 0 ? lerp(m.g0, m.g1, k) : m.g1;
      if (m.foco) m.fv3.lerpVectors(m.fp, m.foco, k);
    }
  }
  /** Dónde dibujar algo que vuela suelto: lo que le falta al paso, hacia atrás por su velocidad. */
  entrePasos(p, v, o) {
    return o.copy(p).addScaledVector(v, (this.al - 1) * H);
  }
  frame(dt, al) {
    const j = this.jug;
    j.reloj(this.vivo && !this.fin && !this.cine ? dt : 0);
    const base = j.lento ? JUG.lentoMundo : 1,
      golpe = this.lenT > 0 ? this.lenK : 1;
    this.lenT -= dt;
    const ob = Math.min(base, golpe);
    this.ts = amor(this.ts, ob, ob < this.ts ? 34 : 9, dt);
    let d = dt * this.ts;
    FX.lento = amor(FX.lento, j.lento ? 1 : 0, 9, dt);
    FX.onda = Math.min(9, FX.onda + dt * 1.9);
    FX.dano = Math.max(0, FX.dano - dt * 1.4);
    FX.neg = amor(FX.neg, 0, 5, dt);
    FX.borr = amor(FX.borr, this.borr, 3, dt);
    FX.gol.z = Math.max(0, FX.gol.z - dt * 7);
    this.tono -= dt;
    /* fuera de la cúpula, la música suena como en la pausa; los golpes, casi igual, que hacen falta */
    ahoga(Math.max(FX.lento, 0.12 * FX.fuera), Math.max(FX.lento, FX.fuera));
    this.interpola(al);
    for (const m of this.malos) {
      if (m.preso && !m.ko) this.loc.poseM?.(m);
      m.ko ? m.c.verlet(this.w, d) : m.c.posa(d, this.w);
    }
    j.c.rag ? j.c.verlet(this.w, d) : j.pose(d, (1 - al) * H);
    const e = dt * this.ts;
    this.hu.act(e, this.w, j.c.p);
    this.lz.act(e, this.w);
    this.tr.act(e, this.w);
    this.go.act(e);
    this.flT -= e;
    this.fl.i = this.flT > 0 ? (this.flI * this.flT) / this.flM : 0;
    this.mis.frame?.(this, dt);
    this.dibuja(dt);
    this.camara(dt, al);
    this.pintaVelo(dt);
    this.pintaCuenta();
    this.w.frame(this.cine || this.titulo ? this.focoC : j.b.p);
    this.tension = amor(this.tension, this.malos.some((m) => !m.ko && m.est === 'caza') ? 1 : 0, 0.7, dt);
    MUS.ten = this.vivo ? clamp(0.14 + this.tension * 0.8, 0, 1) : 0.05;
    /* al caer, el disco se va frenando */
    MUS.k = this.fin === 'mal' ? 0.45 : 1 - 0.45 * FX.lento;
    MUS.vivo = this.vivo;
    if (A.vie) A.vie.gain.setTargetAtTime(A.mudo ? 0 : 0.045, A.ctx.currentTime, 0.2);
    _b.set(j.c.p.x, j.c.p.y + 0.9, j.c.p.z).project(cam);
    const puestos = this.flo.filter((f) => f.hy !== undefined),
      cx = ((_b.x + 1) / 2) * innerWidth,
      cy = ((1 - _b.y) / 2) * innerHeight,
      lado = innerHeight / 1080;
    for (const f of this.flo) {
      f.t -= dt;
      const p = f.f();
      if (!p || f.t <= 0) {
        f.e.remove();
        f.x = 1;
        continue;
      }
      _b.copy(p).project(cam);
      /* detrás de la cámara, `project` lo pinta del revés */
      if (_b.z > 1) {
        f.e.style.opacity = 0;
        continue;
      }
      let x = ((_b.x + 1) / 2) * innerWidth,
        /* los avisos se dan con el sitio de los pies: suben hasta encima de la cabeza */
        y = ((1 - _b.y) / 2) * innerHeight - (1 - f.t / f.m) * 26 - (f.cl === 'tx' ? 62 * lado : 0);
      /* alrededor de Cardo no se escribe: lo que caiga ahí se aparta hacia fuera, y si le sale de dentro, hacia arriba */
      if (f.ap) {
        const a = x - cx,
          b = (y - cy) * 1.25,
          l = hyp(a, b),
          R = f.ap * lado;
        if (l < R) {
          if (l < R * 0.3) y = cy - R / 1.25;
          else ((x = cx + (a / l) * R), (y = cy + ((b / l) * R) / 1.25));
        }
      }
      /* la admiración va pegada a la cabeza de quien te ha visto: no se mueve de ahí */
      if (f.hy === undefined) {
        f.hy = f.cl.startsWith('sg') ? 0 : acomoda(f, x, y, puestos);
        puestos.push(f);
      }
      y += f.hy;
      f.px = x;
      f.py = y;
      /* entra de golpe y se va encogiendo. Transparente, el blanco se volvía gris y ensuciaba la viñeta */
      const a = f.m - f.t,
        k = Math.min(1, f.t * 9) * (a < 0.09 && !f.ono ? 1.5 - a / 0.18 : 1);
      f.e.style.opacity = 1;
      f.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scale(${k.toFixed(2)})`;
    }
    this.flo = this.flo.filter((f) => !f.x);
    this.consejo();
    this.rul?.pinta();
    this.per.marca();
    /* doce veces por segundo parece igual de vivo y ahorra repintar unas letras enormes en cada fotograma */
    if ((this.tR -= dt) <= 0 || this.fin) {
      this.tR = 0.08;
      pon($('hT'), '', reloj(this.t));
    }
    if (this.fin && this.tFin > 0 && (this.tFin -= dt) <= 0) G.termina(this);
  }
  /** Oscuridad o ventisca: lo que no está cerca de Cardo ni de una luz se pierde. Lo pinta el último pase. */
  pintaVelo(dt) {
    const V = this.velo,
      F = FX.velo;
    F.k = amor(F.k, V && !this.cine && !this.titulo ? 1 : 0, 3, dt);
    if (!V) return;
    F.p.set(this.jug.c.p.x, this.jug.c.p.z, V.r);
    F.noche = V.noche;
    F.luces = lucesVelo(this);
  }
  /** Cuenta atrás y barra de aguante, arriba en el centro. */
  pintaCuenta() {
    if (!hayDOM) return;
    const c = this.cuenta,
      b = this.barra,
      s = c || b ? `${c ? `${c.txt} ${Math.ceil(c.t)}` : ''}|${b ? `${b.txt}|${b.v}` : ''}` : '';
    if (s === this.cuS) return;
    this.cuS = s;
    $('hC').hidden = !s;
    $('hC').innerHTML =
      (c ? `<p class="${c.t < 11 ? 'ya' : ''}">${c.txt} <b>${Math.ceil(c.t)}</b></p>` : '') +
      (b ? `<p>${b.txt}</p><div><i style="width:${(100 * b.v) / b.m}%"></i></div>` : '');
  }
  dibuja(dt) {
    const t = this.tropa,
      j = this.jug,
      w = this.w;
    t.z();
    /* a través de las paredes solo se marca a los que siguen en pie: ni caídos ni aliados */
    for (const m of this.malos) if (!m.ko) t.dibuja(m.c);
    t.corta();
    for (const m of this.malos) if (m.ko) t.dibuja(m.c);
    if (this.extras) for (const c of this.extras) t.dibuja(c);
    j.c.arma = this.per.arma();
    t.dibuja(j.c);
    this.per.dibuja(dt * this.ts);
    this.loc?.dibuja?.(dt * this.ts);
    for (const l of this.restos) l.dibuja?.(dt * this.ts);
    for (const s of j.som) {
      const c =
          this.somb ||
          (this.somb = new Cuerpo({
            jug: 1,
            tipo: this.quien,
            esc: j.c.esc,
          })),
        k = (1 - s.t) * 0.9;
      s.j.forEach((p, i) => c.j[i].lerpVectors(p, _b.copy(s.j[0]), k));
      c.rag = {};
      c.esc = j.c.esc * (1 - k * 0.9);
      this.tropa.estela(c);
    }
    for (const b of this.balas) {
      if (b.m || b.propia) continue;
      if (b.k === 'baston') {
        _y.copy(b.v).normalize().negate();
        this.ejeY(this.entrePasos(b.p, b.v, _a));
        t.t.baston.put(_m, '#fff');
      } else {
        const e = b.k === 'bomba' || b.carbon || b.gordo ? 1.9 : b.nieve ? 1.75 : 1.15;
        this.ejeFuego(this.entrePasos(b.p, b.v, _a), b.v, e, b.k === 'bola' ? 2.6 : 1 + 0.16 * Math.sin(b.t * 47));
        t.t.brasa.put(
          _m,
          b.d === this
            ? b.k === 'bola'
              ? _k.setRGB(9, 4, 1.2)
              : _k.setRGB(3, 6, 9)
            : b.nieve
              ? _k.setRGB(9, 3.6, 4)
              : _k.setRGB(11, 2.6, 0.4),
        );
      }
    }
    for (const q of this.clav) {
      if (q.e) q.p.copy((q.e.c.jv || q.e.c.j)[q.j]).addScaledVector(q.d, -0.25);
      _y.copy(q.d).negate();
      this.ejeY(q.p);
      t.t.baston.put(_m, '#fff');
    }
    for (const s of this.sueltos) if (s.mov && !s.no) this.entrePasos(s.p, s.v, s.m.position);
    for (const s of this.sueltas) {
      _m.makeRotationFromEuler(new T.Euler(s.q ? 0 : s.r, s.r * 0.7, s.q ? 1.5 : 0)).setPosition(s.q ? s.p : this.entrePasos(s.p, s.v, _a));
      t.t.lanza.put(_m, '#fff');
      if (!s.vac) t.t.boca.put(_m, _k.setRGB(5, 1.4, 0.3));
    }
    {
      const o = v3(j.c.p.x, j.c.p.y + 1, j.c.p.z),
        f = v3(this.mir.x - o.x, 0, this.mir.z - o.z);
      if (f.lengthSq() < 0.01) f.z = 1;
      this.gancho.dibuja(o, f.normalize(), this.vivo && !this.fin && !this.cine);
      this.objs.dibuja();
    }
    t.f();
    siluM.visible = siluMia.visible = siluMiaM.visible = siluPiel.visible = this.vivo;
    this.pintaConos();
    const v = this.vivo && !this.fin;
    for (const f of this.focos) {
      f.o.visible = !f.m.ko && !!this.w;
      if (f.m.ko) continue;
      const g = f.m.fp ? f.m.fv3 : f.m.foco;
      f.o.position.set(g.x, g.y + 0.16, g.z);
      const c = f.o.material.uniforms.c.value,
        s = f.m.est === 'caza' ? 1 : f.m.det;
      const k = G.tc || [1, 1, 1, 1];
      c.setRGB(0.95 * k[0], lerp(0.8, 0.14, s) * k[1], lerp(0.34, 0.07, s) * k[2]);
      f.o.material.uniforms.k.value = Math.min(1, k[3] * 1.2);
    }
    const bo = [...this.balas, ...this.marcas].filter((b) => b.marca && !b.r);
    this.avisos.forEach((o, i) => {
      const b = bo[i];
      o.visible = !!b;
      if (b) {
        o.position.copy(b.marca).setY(b.marca.y + 0.14);
        const k = b.t / b.fin;
        o.scale.setScalar(2.3 * (0.4 + 0.6 * k));
        o.material.uniforms.k.value = 0.7 + k + 0.5 * Math.sin(TI.value * 30);
      }
    });
    for (const a of this.ag) {
      const i = this.ag.indexOf(a);
      a.rotation.z = -TI.value * (i % 2 ? 0.05 : 0.6);
    }
    this.anillo.position.set(j.c.p.x, w.piso(j.c.p.x, j.c.p.z, j.c.p.y) + 0.1, j.c.p.z);
    const A2 = this.anillo.material.uniforms;
    A2.k.value = j.lt / j.ltM;
    A2.a.value = v ? Math.max(FX.lento, j.lt < j.ltM ? 0.35 : 0) : 0;
    this.anillo.visible = A2.a.value > 0.01;
    const ap = v && !this.cine && !E.tac;
    this.mira.visible = ap;
    if (this.miC !== G.estilo) {
      this.miC = G.estilo;
      for (const o of [this.mira, this.lin]) o.material.uniforms.c.value.set(G.estilo.mira || '#fff').multiplyScalar(G.estilo.mira ? 1 : 3);
      this.mira.material.uniforms.c.value.multiplyScalar(G.estilo.miraK || 0.7);
    }
    this.lin.visible = ap && this.w && true;
    if (ap) {
      this.tm = Math.max(0, (this.tm || 0) - dt);
      const M = this.mira.material.uniforms,
        e = this.mirE && !this.mirE.ko ? this.mirE : null;
      M.f.value = e ? 1 : 0;
      M.r.value = amor(M.r.value, e ? 0.8 * e.c.esc : 0.26, 24, dt);
      this.mira.position.set(this.mir.x, (e ? e.b.p.y : w.piso(this.mir.x, this.mir.z, j.c.p.y)) + 0.14, this.mir.z);
      this.mira.scale.setScalar(1 + (this.tm / 0.16) * (e ? 0.3 : 0.9));
      const o = _a.set(j.c.p.x, j.c.p.y + 1, j.c.p.z).clone(),
        f = v3(this.mir.x - o.x, 0, this.mir.z - o.z),
        L = f.length();
      f.normalize();
      const q = rayo(w, o, f, Math.min(L, 30));
      this.lin.position.copy(o).addScaledVector(f, 0.7);
      this.lin.scale.set(0.045, 1, Math.max(0.1, (q ? q.d : L) - 0.7));
      this.lin.rotation.y = Math.atan2(f.x, f.z);
    }
  }
  ejeY(p) {
    _x.set(_y.z, 0, -_y.x);
    if (_x.lengthSq() < 0.01) _x.set(1, 0, 0);
    _x.normalize();
    _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z).setPosition(p);
  }
  /** Una brasa en `p`: la llama se va hacia atrás; quieta, arde hacia arriba. `l`: cuánto se estira. Un disparo es casi todo cola. */
  ejeFuego(p, v, s, l) {
    const va = v.length();
    if (va > 1) _y.copy(v).multiplyScalar(-1 / va);
    else _y.set(0, 1, 0);
    this.ejeY(p);
    _m.scale(_e.set(s, s * l, s));
  }
  pintaConos() {
    const { K, p, c, tu } = this.cn,
      w = this.w;
    let n = 0;
    this.cf = !this.cf;
    /* donde la vista no va por conos, no se pintan */
    for (const [mi, m] of this.vig ? [] : this.malos.entries()) {
      if (m.ko || m.preso || m.duerme || m.est === 'caza' || m.tipo === 'vigia' || hyp(m.b.p.x - this.cx, m.b.p.z - this.cz) > 30) {
        m.rr = null;
        continue;
      }
      const al = IA.vista * this.vistaK,
        o = v3(m.c.p.x, m.c.p.y + 1, m.c.p.z),
        yaw = m.c.yaw;
      if (!m.rr || (mi % 2 === 0) === this.cf) {
        m.rr = [];
        for (let i = 0; i <= K; i++) {
          const a = yaw + ((i / K) * 2 - 1) * IA.cono,
            q = rayo(w, o, _b.set(Math.sin(a), 0, Math.cos(a)).clone(), al);
          m.rr.push(q ? q.d : al);
        }
      }
      const s = m.est === 'sospecha',
        R0 = 1.5,
        G2 = s ? 0.55 : lerp(0.95, 0.16, Math.min(1, m.det)),
        A2 = (s ? 0.5 : 0.4) + m.det * 0.28;
      for (let i = 0; i < K; i++) {
        if (n > p.length / 3 - 3) break;
        const a0 = yaw + ((i / K) * 2 - 1) * IA.cono,
          a1 = yaw + (((i + 1) / K) * 2 - 1) * IA.cono;
        for (const q of [
          [o.x, o.z, 1],
          [o.x + Math.sin(a0) * m.rr[i], o.z + Math.cos(a0) * m.rr[i], 1 - (m.rr[i] / al) * 0.9],
          [o.x + Math.sin(a1) * m.rr[i + 1], o.z + Math.cos(a1) * m.rr[i + 1], 1 - (m.rr[i + 1] / al) * 0.9],
        ]) {
          p[n * 3] = q[0];
          p[n * 3 + 1] = w.piso(q[0], q[1], m.c.p.y) + 0.11;
          p[n * 3 + 2] = q[1];
          c[n * 4] = R0;
          c[n * 4 + 1] = G2;
          c[n * 4 + 2] = 0.12;
          c[n * 4 + 3] = A2 * q[2];
          n++;
        }
      }
    }
    this.cono.visible = !this.cine && n > 0;
    if (!this.cono.visible) return;
    tu.pasa();
    const { g } = tu.t;
    g.setDrawRange(0, n);
    sube(g.attributes.position, n * 3);
    sube(g.attributes.co, n * 4);
    this.cono.material.uniforms.tr.value = OP.trama ? 1 : 0;
    this.cono.material.uniforms.k.value.set(...(G.tc || [1, 1, 1, 1]));
  }
  /** Plano libre: mira a `p` desde el ángulo `a`, a distancia `d`. */
  planoA(p, a, d, alt = 1) {
    this.focoC = p;
    cam.position.set(p.x + Math.sin(a) * d * 0.82, p.y + d * 0.55 * alt, p.z + Math.cos(a) * d * 0.82);
    cam.up.set(0, 1, 0);
    cam.lookAt(p);
    cam.fov = 38;
    cam.updateProjectionMatrix();
    FX.foco.set(0.5, 0.5, d);
    UM.corta.value = 0;
    UM.camP.value.copy(cam.position);
  }
  camara(dt, al) {
    if (this.cine) return this.cine.cam(dt);
    if (this.titulo) {
      this.titulo += dt;
      this.planoA(v3(0, 4.2, -1), 0.95 + this.titulo * 0.028, 32 + Math.sin(this.titulo * 0.1) * 3, 0.9);
      this.esca?.frame(dt);
      return;
    }
    /* casi siempre se sigue a Cardo; con los hilos, a quien manejas */
    const j = this.jug,
      p = v3().copy(this.loc?.centro?.() || this.per.centro() || v3().lerpVectors(j.pp, j.b.p, al));
    if (!this.fin) this.apunta(p, dt);
    const dx = clamp((this.mir.x - p.x) * 0.24, -4.6, 4.6),
      dz = clamp((this.mir.z - p.z) * 0.24, -4.6, 4.6),
      fijo = this.fin === 'mal' ? (j.c.jv || j.c.j)[0] : null;
    this.cx = amor(this.cx, fijo ? fijo.x : p.x + dx, 8, dt);
    this.cz = amor(this.cz, fijo ? fijo.z : p.z + dz, 8, dt);
    this.cy = amor(this.cy, p.y + this.per.alza, 6, dt);
    this.zo = amor(
      this.zo,
      (this.tension > 0.4 ? 1.07 : 1) * (j.lento ? 0.9 : 1) * (this.fin ? 0.72 : 1) * this.kZoom * this.kPlano,
      j.lento ? 7 : 3,
      dt,
    );
    const asp = innerWidth / innerHeight,
      D = CAM.d * this.zo * Math.max(1, 1.35 / asp) * (E.tac ? 0.9 : 1);
    cam.position.set(this.cx + D * CAM.x, this.cy + D * CAM.y, this.cz + D * CAM.x);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.cx, this.cy + 0.6, this.cz);
    cam.fov = CAM.fov;
    cam.updateProjectionMatrix();
    UM.corta.value = 1;
    UM.jugP.value.set(p.x, p.y + 0.9, p.z);
    UM.camP.value.copy(cam.position);
    this.sac = Math.max(0, this.sac - dt * 1.9);
    const s = this.sac * this.sac,
      q = performance.now() / 1e3;
    if (s > 0.001) {
      cam.position.x += Math.sin(q * 61) * 0.3 * s;
      cam.position.y += Math.sin(q * 73 + 2) * 0.3 * s;
      cam.rotation.z += Math.sin(q * 57) * 0.02 * s;
    }
    /* golpe de cámara: medio metro en tres centésimas y de vuelta en dos décimas, con un rebote pequeño */
    const g = this.tum;
    if (g.t < 0.4) {
      g.t += dt;
      const o = Math.min(1, g.t / 0.03) * Math.exp(-g.t * 13) * Math.cos(g.t * 24) * 0.55,
        ac = Math.abs(o) * hyp(g.x, g.z) * 0.9;
      cam.position.x += g.x * o - ac * CAM.x;
      cam.position.y -= ac * CAM.y;
      cam.position.z += g.z * o - ac * CAM.x;
    }
    cam.updateMatrixWorld();
    _b.copy(p)
      .setY(p.y + 0.9)
      .project(cam);
    FX.foco.set((_b.x + 1) / 2, (_b.y + 1) / 2, cam.position.distanceTo(p));
    this.guia();
  }
  /** Punto del suelo al que apunta el jugador, venga del ratón, del mando o del dedo. */
  apunta(p, dt) {
    const y = p.y + 1;
    this.mirE = null;
    if (E.tac || (E.pad && !(E.ax || E.ay))) {
      const [x, z, m] = rumbo(YAW_CAM);
      let e = null,
        mm = 13;
      for (const q of this.malos)
        if (!q.ko && !q.duerme && q !== this.titere) {
          const d = hyp(q.b.p.x - p.x, q.b.p.z - p.z) + (q.los ? 0 : 5);
          if (d < mm) {
            mm = d;
            e = q;
          }
        }
      this.mirE = e;
      const o = e ? e.b.p : m > 0.2 ? _a.set(p.x + x * 5, y, p.z + z * 5) : null;
      if (o) {
        this.mir.x = amor(this.mir.x, o.x, 22, dt);
        this.mir.z = amor(this.mir.z, o.z, 22, dt);
      }
      return;
    }
    if (E.pad) {
      const s = Math.sin(YAW_CAM),
        c = Math.cos(YAW_CAM);
      this.mir.set(p.x + (-c * E.ax - s * E.ay) * 8, y, p.z + (s * E.ax - c * E.ay) * 8);
      return;
    }
    const r = _r.setFromCamera(new T.Vector2((E.rx / innerWidth) * 2 - 1, 1 - (E.ry / innerHeight) * 2), cam) || _r,
      o = _r.ray.origin,
      d = _r.ray.direction,
      t = (y - o.y) / d.y;
    if (t > 0) this.mir.set(o.x + d.x * t, y, o.z + d.z * t);
    /* si el puntero toca a un enemigo en pantalla, se apunta a él: imprescindible con los de las torres */
    let e = null,
      mm = 30 * (OP.ayuda ?? 1);
    for (const m of this.malos) {
      if (m.ko || m.duerme || m === this.titere || hyp(m.b.p.x - p.x, m.b.p.z - p.z) > 32) continue;
      _b.set(m.b.p.x, m.b.p.y + 1, m.b.p.z).project(cam);
      if (_b.z > 1) continue;
      const q = hyp(((_b.x + 1) / 2) * innerWidth - E.rx, ((1 - _b.y) / 2) * innerHeight - E.ry) - (m.tipo === 'vigia' ? 12 : 0);
      if (q < mm) {
        mm = q;
        e = m;
      }
    }
    this.mirE = e;
    if (e) this.mir.set(e.b.p.x, e.b.p.y + 1, e.b.p.z);
  }
  /** Flecha al objetivo más cercano, en el borde si queda fuera. Sale de Cardo y va recta hacia él. */
  guia() {
    const e = $('gui'),
      j = this.jug.b.p;
    let p = null;
    if (this.vivo && !this.fin) {
      if (this.obj[1] && this.obj[0].h) p = this.sal.p;
      else {
        const l =
          this.mis.guia?.(this) ||
          (this.mis.limpia
            ? this.malos.filter((m) => !m.ko).length < 5
              ? this.malos.filter((m) => !m.ko).map((m) => m.b.p)
              : []
            : this.vivos.filter((v) => v.viva).map((v) => v.p));
        /* con dos casi a la misma distancia no baila: hasta que otro no está bastante más cerca, sigue con el que estaba */
        p = l.reduce(
          (a, b) => (a && a.distanceTo(j) - (a === this.guiP ? 6 : 0) <= b.distanceTo(j) - (b === this.guiP ? 6 : 0) ? a : b),
          null,
        );
      }
    }
    this.guiP = p;
    if (!p) {
      e.style.opacity = 0;
      return;
    }
    const q = rumboEn(
      cam,
      _a.copy(j).setY(j.y + 1),
      _b.copy(p).setY(p.y + 1.4),
      innerHeight > innerWidth ? 0.42 : this.cuenta || this.barra ? 0.66 : 0.84,
    );
    e.style.opacity = q.f ? 1 : 0;
    if (!q.f) return;
    e.style.transform = `translate(${((q.x + 1) / 2) * innerWidth}px,${((1 - q.y) / 2) * innerHeight}px) translate(-50%,-50%)`;
    e.firstElementChild.style.transform = `rotate(${q.a}rad)`;
    pon(e.lastElementChild, '', Math.round(p.distanceTo(j)) + ' m');
  }
  /* ── repetición ── */
  empiezaRep() {
    const F = this.gra.f,
      n = F.length;
    this.rep = { i: Math.max(0, n - 330), a: 0.9, c: [], ko: {}, u: new Set(), l: this.jug.b.p.clone().setY(this.jug.b.p.y + 1) };
    F[Math.floor(this.rep.i)]?.A.forEach((q, k) => {
      if (k && q[46] === 1) this.rep.ko[k] = 1;
    });
    this.balas = [];
    this.grande('A velocidad real', 2);
    UM.corta.value = 0;
    for (const o of [this.mira, this.lin, this.anillo, this.cono, ...this.avisos, ...this.focos.map((f) => f.o)]) o.visible = false;
    $('gui').style.opacity = 0;
  }
  repite(dt) {
    const R0 = this.rep,
      F = this.gra.f;
    R0.i += dt * 45;
    const i = Math.floor(R0.i);
    if (i >= F.length + 24) return false;
    const f = F[Math.min(i, F.length - 1)],
      f2 = F[Math.min(i + 1, F.length - 1)],
      fr = R0.i - i,
      t = this.tropa;
    FX.lento = FX.dano = FX.neg = 0;
    t.z();
    f.A.forEach((q, k) => {
      const c = (k ? this.malos[k - 1] : this.jug).c;
      if (!R0.c[k]) {
        R0.c[k] = new Cuerpo({ jug: !k, esc: c.esc, tipo: c.tipo });
        R0.c[k].ojo.copy(c.ojo);
      }
      const g = R0.c[k];
      const q2 = f2.A[k];
      g.j.forEach((p, n) => p.set(q[n * 3], q[n * 3 + 1], q[n * 3 + 2]).lerp(_b.set(q2[n * 3], q2[n * 3 + 1], q2[n * 3 + 2]), fr));
      g.yaw = q[45] + ang(q[45], q2[45]) * fr;
      g.rag = q[46] === 1 ? {} : null;
      g.arma = DECOD[q[46]] || null;
      t.dibuja(g);
      if (k && q[46] === 1 && !R0.ko[k]) {
        R0.ko[k] = 1;
        this.chispa(g.j[1], 18);
        S.golpe();
        S.baja();
        this.sacude(0.35);
      }
    });
    /* trineo, renos, libro… lo que hubiera en escena con la habilidad */
    for (const m of R0.u) m.visible = false;
    for (const [m, p0, q0, s] of f.U) {
      const b = f2.U.find((o) => o[0] === m);
      if (!m.parent) this.w.esc.add(m);
      R0.u.add(m);
      m.visible = true;
      m.position.copy(p0);
      m.quaternion.copy(q0);
      if (b) (m.position.lerp(b[1], fr), m.quaternion.slerp(b[2], fr));
      m.scale.setScalar(s);
    }
    for (const [k, p0, v, mio] of f.B) {
      const p = _a.copy(p0).addScaledVector(v, fr / 45);
      if (k === 'baston') {
        _y.copy(v).normalize().negate();
        this.ejeY(p);
        t.t.baston.put(_m, '#fff');
      } else {
        this.ejeFuego(p, v, 1.1, 1);
        t.t.brasa.put(_m, mio ? _k.setRGB(3, 6, 9) : _k.setRGB(11, 2.6, 0.4));
      }
    }
    t.f();
    this.hu.act(dt, this.w, this.jug.c.p);
    this.lz.act(dt, this.w);
    this.tr.act(dt, this.w);
    this.go.act(dt);
    const p = R0.c[0].j[0],
      a = (R0.a += dt * 0.22);
    R0.l.lerp(p, 1 - Math.exp(-6 * dt));
    UM.corta.value = 1;
    UM.jugP.value.copy(p);
    _a.set(p.x + Math.cos(a) * 9, p.y + 6.6, p.z + Math.sin(a) * 9);
    cam.position.lerp(_a, 1 - Math.exp(-3 * dt));
    cam.lookAt(R0.l);
    cam.fov = 44;
    cam.updateProjectionMatrix();
    UM.camP.value.copy(cam.position);
    FX.foco.z = cam.position.distanceTo(p);
    this.w.frame(R0.l);
    return true;
  }
  cierra() {
    for (const l of [this.loc, ...this.restos]) l?.fin?.();
    FX.borr = 0;
    for (const f of this.flo) f.e.remove();
    this.w.fin();
  }
}
/**
 * Dónde poner la flecha que lleva de `o` a `p`: `f`, si `p` se sale del marco; `x`, `y`, el punto del borde (de -1 a 1), y `a`, su giro.
 * A más de unos 30 m hacia la cámara, `p` queda detrás de ella y `project` lo da al revés: se mira un punto del camino que sí esté delante.
 */
function rumboEn(cam, o, p, arriba = 0.84) {
  const hondo = (v) => -_g.copy(v).applyMatrix4(cam.matrixWorldInverse).z,
    a = hondo(o),
    b = hondo(p),
    q = _g2.copy(p);
  if (b < a * 0.3) q.lerpVectors(o, p, (a * 0.7) / (a - b));
  q.project(cam);
  _g.copy(o).project(cam);
  const x = q.x - _g.x,
    y = q.y - _g.y,
    f = b < a * 0.3 || Math.abs(q.x) > 0.92 || q.y > arriba || q.y < -0.84,
    k = Math.min(x ? ((x > 0 ? 0.92 : -0.92) - _g.x) / x : 1e9, y ? ((y > 0 ? arriba : -0.84) - _g.y) / y : 1e9);
  return { f, x: _g.x + x * k, y: _g.y + y * k, a: Math.atan2(x * cam.aspect, y) };
}
const _g = v3(),
  _g2 = v3();
const _r = new T.Raycaster();
const ARRIBA = v3(0, 1, 0);
/** Color de las imágenes residuales de Cardo. */
/** Código de cada arma en la repetición. */
const COD = { lanza: 2, baston: 3, pala: 4, tubo: 5, maza: 6, baculo: 7, cencerro: 8, diapason: 9 };
const DECOD = Object.fromEntries(Object.entries(COD).map(([k, v]) => [v, k]));

export { H, Partida, rumboEn };
