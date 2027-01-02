/** Un nivel: terreno, colisionadores, luces y lotes de geometría. El estilo activo pone la luz con `luz(e)`. */
import * as T from 'three';
import { G, TAU, TI, clamp, hayDOM, hyp, rng, ruido, v3 } from '../nucleo/util.js';
import { arrimo, matas, pulso, suerte } from './acabado.js';
import { Juntos, SOMBRAS, copias, soloSombra, sombraJunta } from './juntos.js';
import { menudo } from './menudo.js';
import { PASO, base, tapa } from './fisica.js';
import { Lote, M4, PINO, ROCA } from './geo.js';
import { HALO, LUCES, MAT, Rastro, UM, farolM, lucM, matNieve, planta, reparte, siluM, siluMia, siluMiaM, siluPiel } from './materiales.js';
import { SIN_N, cam, render } from '../nucleo/render.js';
import { laminaSuelo } from '../estilos/trazos.js';

/** Un color escrito en hexadecimal, tal como se ve, por `k`. */
const vista = (v, h, k) => v.set(...[1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) * k));
const _fr = new T.Frustum(),
  _pv = new T.Matrix4(),
  _es = new T.Sphere(),
  _so = new T.Vector3(),
  _so2 = new T.Sphere(),
  _sv = v3();
/** Altura del suelo de la plataforma o rampa `c` en (x, z), o `null` si ese punto le queda fuera. */
const sobre = (c, x, z) => {
  const a = x - c.x,
    b = z - c.z,
    lz = a * c.s + b * c.c;
  return Math.abs(a * c.c - b * c.s) < c.hx && Math.abs(lz) < c.hz ? tapa(c, 0, lz) : null;
};

/** Lotes vacíos de mapas ya montados. */
const GUARDA = {};
/** No se mueve nunca: su matriz se calcula una vez, no en cada fotograma. */
const quieta = (o) => {
  o.updateMatrix();
  o.matrixAutoUpdate = false;
  return o;
};

class Mundo {
  constructor(o) {
    this.o = o;
    this.tam = o.tam;
    this.r = rng(o.sem);
    this.n = ruido(o.sem);
    this.h = o.alto;
    this.cols = [];
    this.rej = new Map();
    this.sello = 0;
    this.esc = new T.Scene();
    this.lo = {};
    for (const k of ['madera', 'piedra', 'metal', 'tela', 'liso', 'manto', 'luz', 'poste', 'farol'])
      this.lo[k] = GUARDA[k]?.pop()?.vacia() ?? new Lote();
    this.arb = [[], [], []];
    this.luces = [];
    this.ve = []; // las que se ven en este fotograma
    this.pinos = [];
    this.halos = [];
    this.cor = []; // los que no cambian: sitio, tamaño y color, seguidos
    this.kH = 1;
    this.fuegos = [];
    this.claros = [];
    this.bajo = 0; // lo más hondo del suelo: hasta ahí puede llegar una sombra
    this.cajas = new WeakMap(); // hasta dónde llega cada cosa con su sombra
    this.fijas = []; // trozos del mapa que no echan sombra: la suya va en otra malla
    this.ver = 0;
    this.plats = [];
    this.vivo = []; // adornos que se mueven solos: se llama a cada uno en cada fotograma, con la hora
    this.ras = new Rastro(o.tam);
    this.esc.fog = new T.FogExp2('#000', 0.01);
    this.esc.background = new T.Color('#000');
    this.hemi = new T.HemisphereLight();
    this.esc.add(this.hemi);
    const s = (this.sol = new T.DirectionalLight());
    this.dir = v3(0.4, 0.7, 0.4);
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = 0.05;
    const q = (this.rs = o.rs || 30),
      k = s.shadow.camera;
    k.left = k.bottom = -q;
    k.right = k.top = q;
    k.near = 1;
    k.far = 170;
    if (hayDOM) {
      const p = new T.DepthTexture(2048, 2048, T.UnsignedIntType);
      p.compareFunction = T.LessEqualCompare;
      p.minFilter = p.magFilter = T.LinearFilter;
      s.shadow.map = new T.WebGLRenderTarget(2048, 2048, { format: T.RedFormat, depthTexture: p });
      UM.somb.value = p; // desde ya: el estreno de los programas lo lee antes del primer fotograma
      k.updateProjectionMatrix();
    }
    this.esc.add(s, s.target);
    this.cielo();
  }
  /** Aplica la luz, la niebla y el cielo de un estilo. Se puede llamar en plena partida. */
  luz(e) {
    const l = e.luz,
      f = this.esc.fog,
      u = this.uC;
    f.color.set(l.niebla);
    f.density = l.dens;
    this.esc.background.set(l.niebla);
    this.hemi.color.set(l.hc);
    this.hemi.groundColor.set(l.hs);
    this.hemi.intensity = l.hi;
    this.sol.color.set(l.sol);
    this.sol.intensity = l.si;
    this.sol.shadow.radius = l.blanda ?? 1.5;
    G.tc = l.vista ?? [1, 1, 1, 1];
    this.dir.set(...l.dir).normalize();
    this.cajas = new WeakMap(); // las sombras caen hacia otro lado
    UM.solW.value.copy(this.dir);
    /* la sombra toma el color del cielo; la luz, el del sol; y el suelo devuelve un poco del suyo */
    vista(UM.somT.value, l.hc, l.som ?? 0.82);
    vista(UM.luzT.value, l.sol, l.claro ?? 1.16);
    vista(UM.rebT.value, l.hs, l.reb ?? 0.16);
    u.a.value.set(l.alto);
    u.b.value.set(l.bajo);
    u.n.value.set(l.niebla);
    u.sc.value.set(l.sol);
    u.au.value = l.aurora ?? 0;
    u.es.value = l.estr ?? 1;
    u.di.value = l.disco ?? 1;
    this.kL = l.puntos ?? 1;
    for (const h of this.halos) h.material.opacity = h.userData.a * (l.halos ?? 1);
    this.kH = l.halos ?? 1;
    if (this.cora) this.cora.material.uniforms.o.value = this.kH;
    if (this.uN) {
      this.uN.c.value.set(l.copo ?? '#cfdcf5');
      this.uN.k.value = l.copos ?? 1;
      this.uN.g.value = l.copoG ?? 1;
      this.copos.visible = this.uN.k.value > 0;
    }
  }
  cielo() {
    this.uC = {
      ti: TI,
      a: { value: new T.Color() },
      b: { value: new T.Color() },
      n: { value: new T.Color() },
      d: { value: this.dir },
      sc: { value: new T.Color() },
      au: { value: 0 },
      es: { value: 1 },
      di: { value: 1 },
    };
    const m = new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: this.uC,
      vertexShader:
        'varying vec3 v;void main(){v=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: `layout(location=1) out highp vec4 gN;varying vec3 v;uniform float ti,au,es,di;uniform vec3 a,b,n,d,sc;float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 c=mix(n,b,smoothstep(0.,.16,y));c=mix(c,a,smoothstep(.08,.65,y));float s=max(dot(q,d),0.);c+=sc*(pow(s,900.)*7.+pow(s,24.)*.16+pow(s,5.)*.07)*di;vec2 u=q.xz/(q.y+.35)*70.;float r=hh(floor(u));c+=vec3(.8,.9,1.2)*step(.985,r)*smoothstep(.5,0.,length(fract(u)-.5))*smoothstep(.05,.35,y)*es*(.6+.6*sin(ti*2.+r*900.));float cl=vn(q.xz/(q.y+.2)*1.7+ti*.012)*.6+vn(q.xz/(q.y+.2)*4.1-ti*.02)*.4;c=mix(c,mix(b,n,.4)*1.05,smoothstep(.55,.85,cl)*.5*smoothstep(.02,.3,y));
      if(au>0.){float w=q.x*2.6+sin(q.z*3.+ti*.13)*.7,h=0.;for(int k=0;k<3;k++){float f=float(k),x=w+f*.9+vn(vec2(q.z*3.+f*7.,ti*.12))*1.1;h+=exp(-pow(fract(x*.5)-.5,2.)*42.)*(.5+.5*vn(vec2(q.z*26.+f*3.,ti*.5)));}c+=mix(vec3(.05,.9,.45),vec3(.45,.15,.95),smoothstep(.2,.7,y))*h*smoothstep(.08,.26,y)*smoothstep(.95,.3,y)*au*.55;}gl_FragColor=vec4(c,1.);gN=vec4(.5,.5,1.,0.);}`,
    });
    const d = new T.Mesh(new T.SphereGeometry(500, 32, 20), m);
    d.frustumCulled = false;
    d.renderOrder = 10; // al final: así no se pinta lo que luego tapan los demás
    this.esc.add(d);
    /* cordillera lejana: toma el color de la niebla del estilo */
    const p = [],
      c = [],
      N = 140,
      n = this.n;
    for (const [R0, H, s] of [
      [150, 34, 2.2],
      [250, 88, 3.4],
    ])
      for (let i = 0; i < N; i++) {
        const f = (j) => {
          const a = ((j % N) / N) * TAU,
            q = (0.45 + 0.75 * Math.abs(n.fbm(Math.cos(a) * s + s, Math.sin(a) * s, 4)) * 1.7) * H;
          return [Math.cos(a) * R0, q, Math.sin(a) * R0];
        };
        const x = f(i),
          y = f(i + 1),
          m1 = (q, k, o2) => [q[0] * k, q[1] * o2 - 2, q[2] * k];
        const t = [
          [x, m1(x, 0.965, 0.5), y, 1, 0.5, 1],
          [y, m1(x, 0.965, 0.5), m1(y, 0.965, 0.5), 1, 0.5, 0.5],
          [m1(x, 0.965, 0.5), m1(x, 0.93, -0.3), m1(y, 0.965, 0.5), 0.5, 0.1, 0.5],
          [m1(y, 0.965, 0.5), m1(x, 0.93, -0.3), m1(y, 0.93, -0.3), 0.5, 0.1, 0.1],
        ];
        for (const q of t) {
          p.push(...q[0], ...q[1], ...q[2]);
          for (let k = 3; k < 6; k++) c.push(q[k], q[k], q[k]);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('co', new T.Float32BufferAttribute(c, 3));
    this.esc.add(
      new T.Mesh(
        g,
        new T.ShaderMaterial({
          side: T.DoubleSide,
          uniforms: this.uC,
          vertexShader:
            'attribute vec3 co;varying float k;void main(){k=co.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'layout(location=1) out highp vec4 gN;varying float k;uniform vec3 a,n,sc;void main(){gl_FragColor=vec4(mix(mix(a,n,.55),n*1.25+sc*.12,k*.8),1.);gN=vec4(.5,.5,1.,0.);}',
        }),
      ),
    );
  }
  /** `mancha(x, z)`: de 0 a 1, dónde hay segundo suelo. */
  suelo(seg, mancha) {
    const t = this.tam * 1.3,
      g = new T.PlaneGeometry(t, t, seg, seg);
    g.rotateX(-Math.PI / 2);
    const P = g.attributes.position,
      M = new Float32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i),
        z = P.getZ(i),
        y = this.h(x, z);
      P.setY(i, y);
      if (mancha) M[i] = mancha(x, z);
    }
    g.setAttribute('man', new T.BufferAttribute(M, 1));
    g.computeVertexNormals();
    /* la altura del suelo tal como se dibuja: para posar cosas encima, y mucho más barata que `h` */
    const A = P.array,
      W = seg + 1,
      k = seg / t;
    this.hs = (x, z) => {
      const u = clamp((x + t / 2) * k, 0, seg - 0.001),
        v = clamp((z + t / 2) * k, 0, seg - 0.001),
        i = u | 0,
        j = v | 0,
        q = (j * W + i) * 3 + 1,
        a = A[q] + (A[q + 3] - A[q]) * (u - i),
        b = A[q + W * 3] + (A[q + W * 3 + 3] - A[q + W * 3]) * (u - i);
      return a + (b - a) * (v - j);
    };
    /* en baldosas que comparten los vértices: de todo el suelo, la cámara ve una esquina */
    /* de qué trozo del dibujo sale este suelo: sin esto, todos los niveles llevaban las mismas manchas en el mismo sitio */
    const a = suerte(this.o.sem % 9973, (this.o.sem / 9973) | 0, 3);
    this.mar = new T.Vector2(a() * 80, a() * 80);
    const ma = matNieve(this.ras, laminaSuelo(this.amb?.dibujo), t, this.mar),
      B = 7;
    this.sue = [];
    for (let j = 0; j < B; j++)
      for (let i = 0; i < B; i++) {
        const [x0, x1, z0, z1] = [i, i + 1, j, j + 1].map((q) => Math.round((q * seg) / B)),
          ix = new Uint16Array((x1 - x0) * (z1 - z0) * 6),
          q = new T.BufferGeometry();
        let a = 1e9,
          b = -1e9,
          n = 0;
        for (let z = z0; z < z1; z++)
          for (let x = x0; x < x1; x++) {
            const v = z * W + x;
            a = Math.min(a, A[v * 3 + 1]);
            b = Math.max(b, A[v * 3 + 1]);
            ix.set([v, v + W, v + 1, v + W, v + W + 1, v + 1], n);
            n += 6;
          }
        for (const k of ['position', 'normal', 'man']) q.setAttribute(k, g.attributes[k]);
        q.setIndex(new T.BufferAttribute(ix, 1));
        q.boundingSphere = new T.Sphere(
          v3((x0 + x1) / 2 / k - t / 2, (a + b) / 2, (z0 + z1) / 2 / k - t / 2),
          hyp((x1 - x0) / k, (z1 - z0) / k, b - a + 1) / 2,
        );
        const m = new T.Mesh(q, ma);
        m.receiveShadow = true;
        m.renderOrder = 1; // lo último de lo opaco: casi todo lo que tapan las casas ya no se calcula
        this.esc.add(quieta(m));
        this.sue.push(m);
      }
  }
  /* ── colisionadores: cilindros ('c') y cajas giradas ('b') en una rejilla de 4 m ── */
  mete(c) {
    c.i = this.cols.length;
    c.sello = 0;
    this.cols.push(c);
    const r = c.t === 'c' ? c.r : hyp(c.hx, c.hz);
    for (let i = Math.floor((c.x - r) / 4); i <= Math.floor((c.x + r) / 4); i++)
      for (let j = Math.floor((c.z - r) / 4); j <= Math.floor((c.z + r) / 4); j++) {
        const k = i * 4096 + j;
        let l = this.rej.get(k);
        if (!l) this.rej.set(k, (l = []));
        l.push(c);
      }
    return c;
  }
  /** Retira un colisionador (algo se ha roto) y pone al día el mapa de rutas. */
  saca(c) {
    if (c && !c.no) {
      c.no = true;
      this.rehaz(c);
      this.ver++;
    }
  }
  cil(x, z, r, y0, y1, e) {
    return this.mete({ t: 'c', x, z, r, y0, y1, ...e });
  }
  caja(x, z, hx, hz, yaw, y0, y1, e) {
    return this.mete({ t: 'b', x, z, hx, hz, c: Math.cos(yaw), s: Math.sin(yaw), yaw, y0, y1, ...e });
  }
  /** Llama a `f` con cada colisionador que haya cerca. `f` no puede volver a llamar aquí ni a `rayo`: comparten la marca de «ya visto». */
  cerca(x, z, r, f) {
    const i0 = Math.floor((x - r) / 4),
      i1 = Math.floor((x + r) / 4),
      j0 = Math.floor((z - r) / 4),
      j1 = Math.floor((z + r) / 4);
    if (i0 === i1 && j0 === j1) {
      const l = this.rej.get(i0 * 4096 + j0);
      if (l) for (const c of l) if (!c.no) f(c);
      return;
    }
    const s = ++this.sello;
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const l = this.rej.get(i * 4096 + j);
        if (l)
          for (const c of l)
            if (!c.no && c.sello !== s) {
              c.sello = s;
              f(c);
            }
      }
  }
  /** ¿Cabe un círculo de radio r en (x,z)? */
  libre(x, z, r = 0.8) {
    let ok = true;
    this.cerca(x, z, r + 0.5, (c) => {
      const d =
        c.t === 'c'
          ? hyp(c.x - x, c.z - z) - c.r
          : Math.max(Math.abs((x - c.x) * c.c - (z - c.z) * c.s) - c.hx, Math.abs((x - c.x) * c.s + (z - c.z) * c.c) - c.hz);
      if (d < r) ok = false;
    });
    return ok;
  }
  /** ¿Hay una plataforma entre los puntos `a` y `b`? Los golpes y las explosiones no atraviesan su suelo. */
  separa(a, b) {
    return this.plats.some((c) => {
      const f = sobre(c, a.x, a.z) ?? sobre(c, b.x, b.z);
      return f !== null && a.y > f !== b.y > f;
    });
  }
  /** Altura a la que se pisa en (x, z): el suelo o la plataforma (`plats`) más alta que quede por debajo de `y`. */
  piso(x, z, y = 1e9) {
    let f = this.h(x, z);
    for (const c of this.plats) {
      const t = c.no ? null : sobre(c, x, z);
      if (t !== null && t > f && t < y + 0.7) f = t;
    }
    return f;
  }
  /** Lo más alto que haya en (x, z), tejados incluidos: para pasar por encima. */
  techo(x, z) {
    let y = this.h(x, z);
    this.cerca(x, z, 0.4, (c) => {
      const a = x - c.x,
        b = z - c.z,
        lx = c.t === 'c' ? 0 : a * c.c - b * c.s,
        lz = c.t === 'c' ? 0 : a * c.s + b * c.c;
      if (c.t === 'c' ? hyp(a, b) < c.r + 0.4 : Math.abs(lx) < c.hx + 0.4 && Math.abs(lz) < c.hz + 0.4) y = Math.max(y, tapa(c, lx, lz));
    });
    return y;
  }
  hueco(r, x, z, a, rad = 0.8) {
    for (let i = 0; i < 40; i++) {
      const X = x + (r() * 2 - 1) * a,
        Z = z + (r() * 2 - 1) * a;
      if (this.libre(X, Z, rad)) return [X, Z];
    }
    return [x, z];
  }
  arbol(x, z, s = 1, v, col = true) {
    if (this.claros.some((q) => hyp(x - q[0], z - q[1]) < (q[2] || 4.6))) return;
    v = v ?? Math.floor(this.r() * 3);
    const y = this.h(x, z);
    this.arb[v].push([x, y - 0.15, z, s, this.r() * TAU]);
    if (col) this.cil(x, z, 0.32 * s + 0.08, y - 1, y + 9 * s);
  }
  roca(x, z, s) {
    const y = this.h(x, z);
    this.lo.piedra.add(ROCA(s, (this.r() * 1e6) | 0), M4(x, y + s * 0.15, z, this.r() * TAU), this.tinRoca || '#5b6474');
    this.cil(x, z, s * 0.84, y - 1, y + s * 0.72);
  }
  bosque(n, f) {
    let i = 0,
      k = 0;
    const t = this.tam / 2;
    while (i < n && k++ < n * 20) {
      const x = (this.r() * 2 - 1) * t * 1.2,
        z = (this.r() * 2 - 1) * t * 1.2;
      if (!f(x, z) || !this.libre(x, z, 1.7)) continue;
      this.r() < 0.08 ? this.roca(x, z, 0.6 + this.r()) : this.arbol(x, z, 0.8 + this.r() * 0.7);
      i++;
    }
  }
  luzP(x, y, z, c, i, d) {
    this.luces.push({ p: v3(x, y, z), c: new T.Color(c), i, d, f: this.r() * 9 });
  }
  /** Pasa al shader las luces puntuales que alcanzan algo a la vista. Si no caben, sobran las más lejanas. */
  alumbra(cam, foco) {
    cam.updateMatrixWorld();
    _fr.setFromProjectionMatrix(_pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sombrea();
    /* por su caja, que es más justa que la esfera con que descarta Three: una baldosa es ancha y baja */
    for (const o of this.fijas) o.visible = _fr.intersectsBox(o.geometry.boundingBox);
    this.jun?.act(_fr);
    const l = this.ve;
    l.length = 0;
    for (const q of this.luces) {
      if (q.i <= 0 || !_fr.intersectsSphere(_es.set(q.p, q.d))) continue;
      q.k = q.p.distanceToSquared(foco);
      l.push(q);
    }
    if (l.length > LUCES) l.sort((a, b) => a.k - b.k).length = LUCES;
    l.forEach((q, i) => {
      /* las fijas no titilan: son fogonazos, y ya cambian solos */
      const k = q.fija ? q.i : q.i * this.kL * (1 + 0.12 * Math.sin(TI.value * 9 + q.f) * Math.sin(TI.value * 5.3 + q.f));
      UM.lzP.value.set([q.p.x, q.p.y, q.p.z, 1 / (q.d * q.d)], i * 4);
      UM.lzC.value.set([q.c.r * k, q.c.g * k, q.c.b * k, 1], i * 4);
    });
    UM.lzN.value = l.length;
    reparte(l);
  }
  /** Solo echa sombra lo que se ve o está al borde: el resto eran más de cien dibujos para nada. Todo en cada fotograma: por turnos, una sombra entraría tarde. */
  sombrea() {
    for (const o of this.esc.children) {
      /* los cuerpos ya se descartan de uno en uno (`Tropa.seVe`) */
      if (!o.isMesh || o.isInstancedMesh || o.userData.junto || !o.frustumCulled || !(o.castShadow || o.userData.lejos)) continue;
      if (o.userData.comun && this.jun?.vale(o)) this.jun.mete(o);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      let v;
      if (o.matrixAutoUpdate) {
        _es.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        v = _fr.intersectsSphere(_es) || this.sombraVe(_fr, _es.center, _es.radius);
      } else v = _fr.intersectsBox(this.alcance(o));
      if (v !== o.castShadow) ((o.castShadow = v), (o.userData.lejos = !v));
    }
  }
  /** La caja de algo que no se mueve, estirada hasta donde cae su sombra. */
  alcance(o) {
    let b = this.cajas.get(o);
    if (b) return b;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    const k = Math.max(0, b.max.y - this.bajo) / Math.max(0.15, this.dir.y),
      q = b.clone().translate(_so.copy(this.dir).multiplyScalar(-k));
    b.union(q).expandByScalar(1.5);
    this.cajas.set(o, b);
    return b;
  }
  /** ¿Cae a la vista la sombra de algo redondo de radio `r`? Cambia `p`. */
  sombraVe(ve, p, r) {
    const k = Math.max(0, p.y + r - this.bajo) / Math.max(0.15, this.dir.y) / 2;
    p.addScaledVector(this.dir, -k);
    return ve.intersectsSphere(_so2.set(p, r + k + 1));
  }
  halo(x, y, z, c, s, a = 0.5) {
    if (!hayDOM) return;
    const m = new T.Sprite(
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: { value: HALO() }, c: { value: new T.Color(c) }, o: { value: a } },
        vertexShader:
          'varying vec2 u;void main(){u=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
        fragmentShader:
          SIN_N +
          'varying vec2 u;uniform sampler2D t;uniform vec3 c;uniform float o;void main(){gl_FragColor=vec4(c*texture2D(t,u).a*o,1.);gN=vec4(0.);}',
      }),
    );
    Object.defineProperty(m.material, 'opacity', {
      set(v) {
        m.material.uniforms && (m.material.uniforms.o.value = v);
      },
      get() {
        return m.material.uniforms ? m.material.uniforms.o.value : 1;
      },
    });
    m.userData.a = a;
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    this.halos.push(m);
    this.esc.add(m);
    return m;
  }
  /** Halo que ni se mueve ni cambia: el de farolas, guirnaldas y ventanas. Van todos en una malla, que uno a uno eran treinta dibujos. */
  corona(x, y, z, c, s, a = 0.5) {
    if (this.cora) return void this.halo(x, y, z, c, s, a); // ya está hecha la malla
    const k = new T.Color(c).multiplyScalar(a);
    this.cor.push(x, y, z, s, k.r, k.g, k.b);
  }
  coronas() {
    const n = this.cor.length / 7;
    if (!n || !hayDOM) return;
    const b = new T.InstancedInterleavedBuffer(new Float32Array(this.cor), 7),
      g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('p', new T.InterleavedBufferAttribute(b, 4, 0));
    g.setAttribute('c', new T.InterleavedBufferAttribute(b, 3, 4));
    g.instanceCount = n;
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { t: { value: HALO() }, o: { value: this.kH } },
        vertexShader:
          'attribute vec4 p;attribute vec3 c;varying vec2 u;varying vec3 k;void main(){u=position.xy+.5;k=c;vec4 q=viewMatrix*vec4(p.xyz,1.);q.xy+=position.xy*p.w;gl_Position=projectionMatrix*q;}',
        fragmentShader:
          SIN_N +
          'varying vec2 u;varying vec3 k;uniform sampler2D t;uniform float o;void main(){gl_FragColor=vec4(k*texture2D(t,u).a*o,1.);gN=vec4(0.);}',
      }),
    );
    m.frustumCulled = false;
    this.cora = quieta(m);
    this.esc.add(m);
  }
  /** Pone un grupo de pinos (malla repetida) de hasta `alto` metros. */
  pinar(I, alto) {
    I.castShadow = I.receiveShadow = true;
    I.frustumCulled = false;
    this.esc.add(quieta(I));
    this.pinos.push({ I, alto, m: I.instanceMatrix.array.slice(), c: I.instanceColor.array.slice(), ve: new Uint8Array(I.count).fill(2) });
  }
  /** Deja solo los pinos que se ven o echan su sombra a la vista. Enteros son más de la mitad de los triángulos. */
  poda() {
    const d = this.dir;
    for (const { I, alto, m, c, ve } of this.pinos) {
      let n = 0,
        nv = 0,
        cambia = false;
      for (let i = 0; i < ve.length; i++) {
        const k = i * 16,
          h = alto * m[k + 5] * 0.5,
          y = m[k + 13] + h;
        let v = 0;
        /* del árbol al final de su sombra. 2, se ve él; 1, solo su sombra */
        for (let j = 0; j < 3 && !v; j++) {
          const q = ((h * 1.2) / d.y) * j * 0.6;
          _es.center.set(m[k + 12] - d.x * q, y - d.y * q, m[k + 14] - d.z * q);
          _es.radius = h + 2;
          v = _fr.intersectsSphere(_es) ? (j ? 1 : 2) : 0;
        }
        if (v !== ve[i]) cambia = true;
        ve[i] = v;
        if (v) n++;
        if (v > 1) nv++;
      }
      if (!cambia) continue;
      const M = I.instanceMatrix.array,
        C = I.instanceColor.array;
      for (let i = 0, a = 0, b = nv; i < ve.length; i++)
        if (ve[i]) {
          const j = ve[i] > 1 ? a++ : b++;
          for (let k = 0; k < 16; k++) M[j * 16 + k] = m[i * 16 + k];
          for (let k = 0; k < 3; k++) C[j * 3 + k] = c[i * 3 + k];
        }
      copias(I, nv, n);
      I.instanceMatrix.needsUpdate = I.instanceColor.needsUpdate = true;
    }
  }
  /** Planta los árboles y arrima el suelo a lo que tiene encima. Lo llama cada mapa al acabar. */
  cierra() {
    const g = this.flora?.(this.o.sem) || [
        PINO(this.o.sem + 1, 8.6, 2.3, 11, 1.1),
        PINO(this.o.sem + 2, 10.4, 2.1, 13, 1.5),
        PINO(this.o.sem + 3, 7.2, 2.6, 10, 0.8),
      ],
      k = new T.Color(),
      m = new T.Matrix4();
    this.arb.forEach((l, i) => {
      if (!l.length) return;
      const I = new T.InstancedMesh(g[i], MAT.pino, l.length);
      l.forEach((q, j) => {
        m.compose(
          v3(q[0], q[1], q[2]),
          new T.Quaternion().setFromEuler(new T.Euler((this.r() - 0.5) * 0.07, q[4], (this.r() - 0.5) * 0.07)),
          v3(q[3], q[3] * (0.92 + this.r() * 0.2), q[3]),
        );
        I.setMatrixAt(j, m);
        k.setScalar(0.8 + this.r() * 0.35);
        I.setColorAt(j, k);
      });
      this.pinar(I, 11);
    });
    this.arrima();
    this.coronas();
    this.nieva(2200);
  }
  /**
   * Reparte lo menudo y convierte los lotes en mallas: después ya no se puede añadir nada estático. Va aparte de `cierra` porque los cofres, los
   * altares y lo demás de la etapa se colocan con el mapa ya cerrado, y nada puede caerles debajo.
   */
  funde() {
    this.menudo = menudo(this);
    const fijas = [];
    const mano = pulso(this.hs || this.h, this.tam * 0.66);
    for (const q in this.lo) {
      const l = this.lo[q];
      if (!l.i) continue;
      mano(l.p, l.i);
      /* en un mapa grande, partido: la cámara y la sombra se ahorran lo que no ven. En uno pequeño se ve casi todo y solo suma llamadas */
      for (const g of this.o.trozo ? l.trozos(this.o.trozo) : [l.geo()]) {
        const e = new T.Mesh(g, { luz: lucM, farol: farolM }[q] || MAT[q]);
        e.castShadow = e.receiveShadow = !!MAT[q];
        this.esc.add(quieta(e));
        if (e.castShadow) fijas.push(e);
      }
      (GUARDA[q] ??= []).push(l); // sus tablas ya tienen la medida: el siguiente nivel no las hace crecer otra vez
      this.lo[q] = null;
    }
    for (let x = -4; x < 5; x++)
      for (let z = -4; z < 5; z++) this.bajo = Math.min(this.bajo, this.h((x * this.tam) / 9, (z * this.tam) / 9));
    soloSombra(this.esc, this.sol);
    for (const m of sombraJunta(fijas)) this.esc.add(quieta(m));
    /* las que ya no echan sombra se esconden enteras cuando no se ven */
    this.fijas = fijas.filter((o) => !o.castShadow);
    for (const o of this.fijas) {
      o.geometry.computeBoundingBox();
      o.frustumCulled = false;
    }
    this.jun = new Juntos(this);
    /* los adornos que se mueven: los tiene todos la escena antes de compilar */
    for (const q of this.vivo) q(TI.value);
  }
  /**
   * Nieve, tierra o arena al pie de todo lo que está clavado en el suelo, que son los colisionadores que se hunden en él. Lo que se rompe o
   * se mueve, no. `amb.arrimo`: [alto, ancho, y si es del segundo suelo], `{ matas: [dos verdes] }` donde crece hierba, o `null`.
   */
  arrima() {
    const a = this.amb?.arrimo === undefined ? [0.3, 0.75] : this.amb.arrimo;
    if (!a) return;
    for (const c of this.cols) {
      const h = this.h(c.x, c.z);
      if (c.fant || c.inc || c.y0 > h - 0.7 || c.y1 < h + 0.35) continue;
      const g = c.t === 'c' ? c.r : Math.min(c.hx, c.hz),
        k = clamp(0.45 + g * 0.5, 0.45, 1.15);
      if (a.matas) matas(this.lo.liso, c, this.hs || this.h, a.matas);
      else arrimo(this.lo.manto, c, this.hs || this.h, a[0] * k, a[1] * k, a[2] ? '#fff' : '#000');
    }
  }
  nieva(n) {
    const p = new Float32Array(n * 3),
      s = new Float32Array(n);
    for (let i = 0; i < n * 3; i++) p[i] = Math.random();
    for (let i = 0; i < n; i++) s[i] = Math.random();
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('s', new T.BufferAttribute(s, 1));
    /* `quieto`: fuera del tiempo, ni los copos caen */
    this.uN = {
      ti: this.quieto ? { value: 40 } : TI,
      o: { value: v3() },
      c: { value: new T.Color() },
      px: { value: 1 },
      k: { value: 1 },
      g: { value: 1 },
    };
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.uN,
      vertexShader: `attribute float s;uniform float ti,px,g;uniform vec3 o;varying float a;void main(){float L=46.;vec3 q=position*L+vec3(.9,-2.1,.5)*(ti*(.6+s*.8))+vec3(sin(ti*.9+s*50.),0.,cos(ti*.7+s*40.))*.5;q=mod(q-o,vec3(L))-L*.5+o;vec4 e=viewMatrix*vec4(q,1.);float d=-e.z;gl_PointSize=clamp(px*(.03+.05*s)*g/max(d,.2),1.2,26.);a=(1.-smoothstep(L*.36,L*.5,length(q-o)))*smoothstep(.3,1.6,d)*(.35+.5*s);gl_Position=projectionMatrix*e;}`,
      fragmentShader:
        SIN_N +
        'uniform vec3 c;uniform float k;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,a*k*smoothstep(.5,.12,d));gN=vec4(0.);}',
    });
    const P = new T.Points(g, m);
    P.frustumCulled = false;
    this.copos = P;
    P.renderOrder = 5;
    this.esc.add(P);
  }
  frame(foco) {
    const s = this.sol,
      d = this.dir,
      q = ((this.rs * 2) / 2048) * 8,
      x = Math.round(foco.x / q) * q,
      y = Math.round(foco.y / 2) * 2,
      z = Math.round(foco.z / q) * q;
    s.target.position.set(x, y, z);
    s.position.set(x + d.x * 80, y + d.y * 80, z + d.z * 80);
    UM.somb.value = s.shadow.map?.depthTexture;
    _sv.copy(d).transformDirection(cam.matrixWorldInverse);
    UM.solV.value.set(_sv.x, _sv.y).normalize();
    const r = _sv.subVectors(UM.jugP.value, UM.camP.value),
      l = r.length() || 1;
    r.divideScalar(l);
    UM.rayo.value.set(r.x, r.y, r.z, UM.corta.value ? l - 1.1 : -1);
    UM.medio.value.subVectors(d, r).normalize();
    UM.pto.value = 4.6 * render.trazo;
    UM.somM.value = s.shadow.matrix; // se calcula al dibujar la sombra, justo antes que la escena
    this.alumbra(cam, foco);
    this.poda();
    for (const q of this.vivo) q(TI.value);
    if (this.uN) {
      this.uN.o.value.copy(foco);
      this.uN.px.value = render.alto / (2 * Math.tan((cam.fov * Math.PI) / 360));
    }
    this.ras.act(render.R);
    if (this.sue && !this.pla) {
      this.pla = planta(render.R, this.sue, this.tam * 1.3, this.mar);
      /* las huellas viejas, todas antes de empezar: a 48 por fotograma se las veía aparecer */
      while (this.ras.ms && this.ras.cola.length) this.ras.act(render.R);
      this.sue[0].material.uniforms.pla.value = this.pla.texture;
    }
  }
  /* ── mapa de distancias al jugador: los enemigos lo bajan para rodear paredes ── */
  rejilla() {
    const N = this.tam | 0,
      h = N >> 1;
    if (!this.cd) {
      this.cd = new Uint16Array(N * N);
      this.cq = new Int32Array(N * N);
      this.alt = new Float64Array(N * N).fill(NaN);
    }
    this.cg = new Uint8Array(N * N);
    for (const c of this.cols) this.marca(c, 0, N - 1, 0, N - 1);
  }
  /** Apunta en la rejilla las casillas que tapa `c`, sin salir de las que se dan. */
  marca(c, i0, i1, j0, j1) {
    if (c.no) return;
    const N = this.tam | 0,
      h = N >> 1,
      g = this.cg,
      r = (c.t === 'c' ? c.r : hyp(c.hx, c.hz)) + 0.5,
      iN = Math.min(i1, c.x + r + h),
      jN = Math.min(j1, c.z + r + h);
    for (let i = Math.max(i0, Math.floor(c.x - r + h)); i <= iN; i++)
      for (let j = Math.max(j0, Math.floor(c.z - r + h)); j <= jN; j++) {
        const X = i - h + 0.5,
          Z = j - h + 0.5,
          k = i * N + j;
        if (g[k]) continue;
        /* el terreno no cambia: la altura de cada celda se mira una sola vez */
        let y = this.alt[k];
        if (y !== y) y = this.alt[k] = this.h(X, Z);
        const a = X - c.x,
          b = Z - c.z,
          lz = c.inc ? a * c.s + b * c.c : 0;
        /* cinco centímetros de margen: en cuesta, el suelo de la casilla no es el del pie del obstáculo */
        if ((c.inc ? tapa(c, 0, lz) : c.y1) < y + PASO - 0.05 || base(c, lz) > y + 1.5) continue;
        if (c.t === 'c' ? hyp(a, b) < c.r + 0.42 : Math.abs(a * c.c - b * c.s) < c.hx + 0.42 && Math.abs(a * c.s + b * c.c) < c.hz + 0.42)
          g[k] = 1;
      }
  }
  /** Se ha puesto o quitado `c` en plena partida: rehace solo sus casillas. La rejilla entera daría un tirón. */
  rehaz(c) {
    if (!this.cg) return;
    const N = this.tam | 0,
      h = N >> 1,
      r = (c.t === 'c' ? c.r : hyp(c.hx, c.hz)) + 0.5,
      i0 = Math.max(0, Math.floor(c.x - r + h)),
      i1 = Math.min(N - 1, Math.floor(c.x + r + h)),
      j0 = Math.max(0, Math.floor(c.z - r + h)),
      j1 = Math.min(N - 1, Math.floor(c.z + r + h));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) this.cg[i * N + j] = 0;
    for (const q of this.cols) this.marca(q, i0, i1, j0, j1);
  }
  campo(x, z) {
    if (!this.cg) this.rejilla();
    const s = this.salida(x, z);
    this.mapa(s ? [[x, z], s] : [[x, z]], this.cd);
  }
  /** Hasta dónde se puede andar desde el centro, a lo ancho y a lo largo. */
  get limite() {
    return this.tam / 2 - (this.margen ?? 5);
  }
  /**
   * Hay huecos donde cabe un cuerpo y la rejilla, que va a metros, da por cerrados: una marquesina, entre dos coches. Desde ahí no saldría
   * ninguna ruta y dejarían de llegar refuerzos. Devuelve la primera casilla a campo abierto a la que se llega andando; subido a algo (un
   * coche, un tejado), la que quede más cerca. Nada, si no hace falta.
   */
  salida(x, z) {
    const N = this.tam | 0,
      h = N >> 1,
      g = this.cg,
      en = (a, b) => clamp(Math.floor(a + h), 1, N - 2) * N + clamp(Math.floor(b + h), 1, N - 2),
      /* desde ahí se va lejos: si son cuatro casillas sueltas, no vale */
      abierta = (c) => {
        const l = g[c] ? [] : [c];
        for (let i = 0; i < l.length && l.length < 90; i++)
          for (const o of [1, -1, N, -N]) if (!g[l[i] + o] && !l.includes(l[i] + o)) l.push(l[i] + o);
        return l.length >= 90;
      },
      s = en(x, z);
    if ([0, 1, -1, N, -N].some((o) => abierta(s + o))) return null;
    const P = 0.4,
      L = 20,
      M = 2 * L + 1,
      ya = new Uint8Array(M * M),
      q = [L * M + L];
    ya[q[0]] = 1;
    for (const c of q)
      for (const o of [1, -1, M, -M]) {
        const k = c + o,
          a = (k / M) | 0,
          b = k % M;
        if (a < 1 || b < 1 || a > M - 2 || b > M - 2 || ya[k]) continue;
        ya[k] = 1;
        const X = x + (a - L) * P,
          Z = z + (b - L) * P;
        if (!this.libre(X, Z, 0.34)) continue;
        if (abierta(en(X, Z))) return [X, Z];
        q.push(k);
      }
    /* subido a algo: al suelo abierto que quede más cerca. Un `Set` se recorre en el orden en que crece */
    const v = new Set([s]);
    for (const c of v) {
      if (abierta(c)) return [((c / N) | 0) - h + 0.5, (c % N) - h + 0.5];
      if (v.size < 900)
        for (const o of [1, -1, N, -N]) {
          const i = ((c + o) / N) | 0,
            j = (c + o) % N;
          if (Math.max(Math.abs(i - h + 0.5), Math.abs(j - h + 0.5)) < this.limite + 0.5) v.add(c + o);
        }
    }
    return null;
  }
  /** Distancia desde uno o varios puntos a todo el mapa. Sin `d`, en una tabla nueva. */
  mapa(ps, d) {
    if (!this.cg) this.rejilla();
    d ||= new Uint16Array(this.cd.length);
    const N = this.tam | 0,
      h = N >> 1,
      q = this.cq,
      g = this.cg;
    d.fill(65535);
    let a = 0,
      b = 0;
    for (const [x, z] of ps) {
      const s = clamp(Math.floor(x + h), 1, N - 2) * N + clamp(Math.floor(z + h), 1, N - 2);
      d[s] = 0;
      q[b++] = s;
    }
    while (a < b) {
      const c = q[a++],
        e = d[c] + 1;
      for (const o of [1, -1, N, -N]) {
        const k = c + o;
        if (k < 0 || k >= N * N || g[k] || d[k] <= e) continue;
        d[k] = e;
        q[b++] = k;
      }
    }
    return d;
  }
  dist(x, z) {
    const N = this.tam | 0,
      h = N >> 1,
      i = Math.floor(x + h),
      j = Math.floor(z + h);
    if (!this.cd || i < 1 || j < 1 || i > N - 2 || j > N - 2) return 65535;
    let m = 65535;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) m = Math.min(m, this.cd[(i + a) * N + j + b]);
    return m;
  }
  /** Paso cuesta abajo por un mapa de distancias; por defecto, el que lleva a Cardo. */
  baja(x, z, o, d = this.cd) {
    if (!this.cg) return null;
    const N = this.tam | 0,
      h = N >> 1,
      i = Math.floor(x + h),
      j = Math.floor(z + h);
    if (i < 1 || j < 1 || i > N - 2 || j > N - 2) return null;
    let m = d[i * N + j],
      bx = 0,
      bz = 0;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++) {
        if (!a && !b) continue;
        if (a && b && (this.cg[(i + a) * N + j] || this.cg[i * N + j + b])) continue;
        const v = d[(i + a) * N + j + b];
        if (v < m) {
          m = v;
          bx = a;
          bz = b;
        }
      }
    if (!bx && !bz) return null;
    o.set(i + bx + 0.5 - h - x, 0, j + bz + 0.5 - h - z).normalize();
    return o;
  }
  fin() {
    this.ras.fin();
    for (const q of this.sueltan || []) q.fin();
    this.pla?.dispose();
    const c = new Set([...Object.values(MAT), lucM, farolM, siluM, siluMia, siluMiaM, siluPiel, ...SOMBRAS]);
    this.esc.traverse((o) => {
      if (o.userData.turnos) o.userData.turnos.fin();
      else if (o.geometry && !o.userData.comun) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (!o.material || c.has(o.material) || o.material.userData.o) return;
      o.material.map?.dispose(); // la letra de los carteles
      render.suelta(o.material);
    });
    this.sol.shadow.map && this.sol.shadow.map.dispose();
  }
}

export { Mundo };
