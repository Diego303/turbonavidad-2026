/**
 * Tubería de render:
 *   escena → color + normales + identidad (MRT) + profundidad
 *          → oclusión ambiental → resplandor → pase de tebeo → pantalla
 * Cada estilo (src/estilos) aporta su GLSL y sus números; aquí no hay nada específico de ninguno.
 */
import * as T from 'three';
import { TI, rng } from './util.js';

const FX = {
  dano: 0,
  lento: 0,
  neg: 0,
  vel: 0,
  onda: 9,
  borr: 0, // lo que ha bebido Cardo: la página baila
  fuera: 0, // cúpula abierta y Cardo fuera: la página pierde color y se enrojece por los bordes
  alto: 1080, // filas que se dibujan de verdad, con la escala puesta
  foco: new T.Vector3(0.5, 0.5, 20),
  gol: new T.Vector3(0.5, 0.5, 0),
  tono: new T.Vector3(1, 1, 1), // tinte de la página: cada ambiente de Riesgo tiene el suyo
  /** Color del suelo en sombra, media luz y luz; lo mismo del segundo suelo (`Mundo.suelo`), y la trama. Los pone `ponEstilo`. */
  suelo: Array.from({ length: 7 }, () => new T.Vector3()),
};
/** Velo de oscuridad o ventisca. `k` 0..1, `p` (x, z, radio) de Cardo, `luces` hasta 16 [x, z, radio, fuerza]. */
FX.velo = { k: 0, p: new T.Vector3(), noche: true, luces: [] };
const cam = new T.PerspectiveCamera(37, 1, 0.5, 900);
/** Identidad de cada píxel, guardada en el alfa de la normal. Los estilos la usan para tratar distinto nieve, objetos y personajes. */
const ID = { fondo: 0, suelo: 0.2, nieve: 0.28, objeto: 0.4, malo: 0.6, jugador: 0.8, luz: 1 };

/* Los materiales de Three que se usan (los que brillan) escriben también en el segundo destino. Los del mundo son propios: `matG`. */
T.ShaderChunk.fog_pars_fragment += '\nlayout(location=1) out highp vec4 gN;uniform float uId;';
T.ShaderChunk.opaque_fragment += '\ngN=vec4(.5,.5,0.,uId);';
/** Asigna la identidad a un material de Three. Es un número suelto: materiales con distinta identidad comparten programa. */
const conId = (m, id) => {
  const a = m.onBeforeCompile;
  m.onBeforeCompile = function (s, r) {
    a && a.call(this, s, r);
    s.uniforms.uId = { value: id };
  };
  return m;
};
/**
 * Con qué se dibuja la sombra de cada cosa. Three usa uno solo para todo y, al pasar de una malla suelta a una repetida, rehace
 * la clave del programa: decenas de veces por fotograma. Con uno por tipo de malla no cambia nunca, y se compila al cargar.
 */
const SOMBRA = {};
/**
 * Lo blando de un cuerpo (faldones, barba, la punta del gorro) llega tarde. Cuánto va en la última fila de la matriz de cada pieza, que
 * siempre es 0, 0, 0, 1: en metros, hacia dónde se ha quedado atrás; y el último, 2 si es una cabeza. Ver `Tropa.dibuja`.
 */
const GLSL_TELA = `
#ifdef USE_INSTANCING
mat4 suya(vec3 q,out vec3 lleva){mat4 m=instanceMatrix;lleva=vec3(m[0].w,m[1].w,m[2].w);bool c=m[3].w>1.5;m[0].w=m[1].w=m[2].w=0.;m[3].w=1.;
lleva*=c?smoothstep(.20,.42,length(q-vec3(0.,.04,0.)))*1.2:smoothstep(.05,-.95,q.y);return m;}
#endif
`;
for (const k of ['una', 'varias', 'tinta'])
  SOMBRA[k] = new T.ShaderMaterial({
    colorWrite: false,
    vertexShader: `${GLSL_TELA}void main(){vec3 l=vec3(0.);mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*suya(position,l);
#endif
gl_Position=projectionMatrix*viewMatrix*(m*vec4(position,1.)+vec4(l,0.));}`,
    fragmentShader: 'void main(){}',
  });
T.Mesh.prototype.customDepthMaterial = SOMBRA.una;
Object.defineProperty(T.InstancedMesh.prototype, 'customDepthMaterial', {
  get() {
    return this.instanceColor ? SOMBRA.tinta : SOMBRA.varias;
  },
});
/** Cabecera para los ShaderMaterial propios que se mezclan: no tocan la normal que haya debajo. */
const SIN_N = 'layout(location=1) out highp vec4 gN;\n';

/**
 * Ruido en una textura de 256 × 256: calcularlo en cada píxel cuesta diez veces más que leerlo. Cada punto guarda también a sus
 * tres vecinos, y así `vnd` saca con una lectura el valor y hacia dónde sube. `v4` da cuatro ruidos distintos; `vn`, uno.
 */
const RUIDO = {
  value: (() => {
    const n = 256,
      d = new Uint8Array(n * n * 4),
      r = rng(26),
      h = Array.from({ length: n * n }, () => r() * 256);
    for (let i = 0; i < n * n; i++) {
      const x = (i + 1) % n,
        f = i - (i % n),
        g = (f + n) % (n * n);
      d.set([h[i], h[f + x], h[g + (i % n)], h[g + x]], i * 4);
    }
    const t = new T.DataTexture(d, n, n);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = t.magFilter = T.LinearFilter;
    t.needsUpdate = true;
    return t;
  })(),
};
const GLSL_RUIDO =
  'uniform sampler2D rui;vec4 v4(vec2 p){vec2 i=floor(p),f=fract(p);return textureLod(rui,(i+f*f*(3.-2.*f)+.5)/256.,0.);}float vn(vec2 p){return v4(p).r;}' +
  'vec3 vnd(vec2 p){vec2 i=floor(p),f=p-i,s=f*f*(3.-2.*f),d=6.*f*(1.-f);vec4 c=texelFetch(rui,ivec2(i)&255,0);float a=c.g-c.r,b=c.b-c.r,k=c.r-c.g-c.b+c.a;return vec3(c.r+a*s.x+b*s.y+k*s.x*s.y,d*(vec2(a,b)+k*s.yx));}';

const GLSL_COMUN = `
precision highp float;in vec2 u;out vec4 sal;
uniform sampler2D tC,tN,tD,tB,tA,tP,tF;uniform vec2 re;uniform float ti,dano,lento,neg,vel,onda,borr,fuera,cn,cf,esc;uniform vec3 foco,gol,tono;uniform mat4 iVP,VP,iP;uniform vec3 sue[7];
/* las imágenes se reservan enteras y se dibuja en la parte que toca: qué parte es y hasta dónde se puede leer */
uniform vec4 kC,kA,kB,kP,kQ,kF;
#define lee(t,p,k) textureLod(t,min((p)*k.xy,k.zw),0.)
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
${GLSL_RUIDO}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1)*.27+vn(p*4.3)*.23;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float Z(vec2 p){float d=lee(tD,p,kC).r*2.-1.;return 2.*cn*cf/(cf+cn-d*(cf-cn));}
vec3 Nd(vec4 t){vec2 q=t.xy*2.-1.;return vec3(q,sqrt(max(0.,1.-dot(q,q))));}
vec3 N(vec2 p){return Nd(lee(tN,p,kC));}
float I(vec2 p){return lee(tN,p,kC).a;}
bool es(float a,float b){return abs(a-b)<.08;}
vec3 W(vec2 p){vec4 q=iVP*vec4(p*2.-1.,lee(tD,p,kC).r*2.-1.,1.);return q.xyz/q.w;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 sat(vec3 c,float k){return max(vec3(0.),mix(vec3(lum(c)),c,k));}
vec3 C(vec2 p){return lee(tC,p,kC).rgb;}
float ao(vec2 p){return lee(tA,p,kA).r;}
float vin(float a,float b){vec2 d=(u-.5)*vec2(re.x/re.y,1.);return 1.-smoothstep(a,b,length(d));}
/* contorno: x, el que separa una cosa de otra; y, las aristas de dentro. n: lo que hay en p; w: el grueso en píxeles */
vec2 borde(vec2 p,vec4 n,float w){vec2 e=w/re,x=vec2(e.x,0.),y=vec2(0.,e.y);vec4 a=lee(tN,p+x,kC),b=lee(tN,p-x,kC),c=lee(tN,p+y,kC),d=lee(tN,p-y,kC);
  vec4 di=abs(n.a-vec4(a.a,b.a,c.a,d.a));float li=dot(step(.1,di),vec4(1.)),lz=0.;
  /* en medio del suelo no hay nada que separar: ahí se ahorra leer la profundidad, que es media pantalla */
  if(n.a<.9&&(n.a>.24||max(max(di.x,di.y),max(di.z,di.w))>.03)){float z=Z(p);lz=(abs(Z(p+x)+Z(p-x)-2.*z)+abs(Z(p+y)+Z(p-y)-2.*z))/z;}
  vec2 m=abs(a.xy-b.xy)+abs(c.xy-d.xy);
  return vec2(min(1.,li+smoothstep(.016,.034,lz)),smoothstep(.22,.42,m.x+m.y));}
/* onda del tiempo lento: anillo que nace en el jugador. Con unas cervezas, además, todo se mece */
vec2 ondaT(vec2 p){if(borr>.001)p=(p-.5)*(1.-.05*borr)+.5+borr*vec2(sin(p.y*7.+ti*2.1)*.016+sin(ti*1.3)*.012,cos(p.x*6.+ti*1.7)*.016+sin(ti*.9)*.012);vec2 d=(p-foco.xy)*vec2(re.x/re.y,1.);float r=length(d),k=exp(-pow((r-onda)*14.,2.))*(1.-smoothstep(.0,1.8,onda));return p-normalize(d+1e-5)/vec2(re.x/re.y,1.)*k*.035;}
/* lo que queda fuera de la luz se pierde, en trama; los ojos y las llamas se siguen viendo */
uniform vec4 velo,lu[16];uniform float noche;
vec3 velar(vec3 c){if(velo.w<.01)return c;vec2 q=W(u).xz;float v=1.-smoothstep(velo.z*.6,velo.z,length(q-velo.xy));for(int i=0;i<16;i++)if(lu[i].w>0.)v=max(v,(1.-smoothstep(lu[i].z*.45,lu[i].z,length(q-lu[i].xy)))*lu[i].w);v=smoothstep(-.1,.1,v*.95-.1-length(fract(mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(7.*max(1.,esc)))-.5));if(I(u)>.9)v=max(v,noche*.8+.1);vec3 f=mix(mix(vec3(.86,.91,.98),c,.05),c*vec3(.13,.14,.27)+vec3(.012,.012,.035),noche);return mix(c,mix(f,c,v),velo.w);}
vec3 fin(vec3 c,vec3 sangre){c=velar(c);float r=length((u-.5)*vec2(re.x/re.y,1.));c=mix(c,sangre*(.35+lum(c)),dano*smoothstep(.2,.9,r));return c*(1.-neg);}
`;

/** Lo que tarda la gráfica en cada fotograma. El dato llega tarde, así que hay varias preguntas en el aire. Nada, si el navegador no lo permite. */
function cronometro(gl) {
  const X = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (!X) return null;
  const libres = [],
    van = [];
  return {
    ms: 0,
    mide(f) {
      while (van.length && gl.getQueryParameter(van[0], gl.QUERY_RESULT_AVAILABLE)) {
        const q = van.shift();
        if (!gl.getParameter(X.GPU_DISJOINT_EXT)) this.ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        libres.push(q);
      }
      if (van.length > 5) return f();
      const q = libres.pop() || gl.createQuery();
      gl.beginQuery(X.TIME_ELAPSED_EXT, q);
      f();
      gl.endQuery(X.TIME_ELAPSED_EXT);
      van.push(q);
    },
  };
}
/** Un punto blanco: lo que lee el pase cuando no hay sombra de contacto. */
const BLANCA = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
BLANCA.needsUpdate = true;
/** Un material de cada programa ya compilado. */
const VIVOS = new Map();
const render = (() => {
  let R = null,
    lien = null,
    main,
    lamina, // la página ya dibujada, antes de suavizarla
    ds = [],
    us = [],
    ancho = 1,
    alto = 1,
    trazo = 1,
    escR = 1,
    tope = 1, // hasta qué escala hay sitio reservado
    lig = false, // sin sombra de contacto
    crono = null,
    W = 1,
    Hh = 1;
  const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    q = new T.Mesh(new T.PlaneGeometry(2, 2)),
    sc = new T.Scene();
  q.frustumCulled = false;
  sc.add(q);
  const U = {
    tC: { value: null },
    tN: { value: null },
    tD: { value: null },
    tB: { value: null },
    tA: { value: null },
    tP: { value: null },
    tF: { value: null },
    rui: RUIDO,
    re: { value: new T.Vector2(1, 1) },
    ti: { value: 0 },
    dano: { value: 0 },
    lento: { value: 0 },
    neg: { value: 0 },
    vel: { value: 0 },
    onda: { value: 9 },
    borr: { value: 0 },
    fuera: { value: 0 },
    cn: { value: 0.5 },
    cf: { value: 900 },
    esc: { value: 1 },
    foco: { value: FX.foco },
    gol: { value: FX.gol },
    tono: { value: FX.tono },
    sue: { value: FX.suelo },
    velo: { value: new T.Vector4() },
    noche: { value: 1 },
    lu: { value: Array.from({ length: 16 }, () => new T.Vector4()) },
    iVP: { value: new T.Matrix4() },
    VP: { value: new T.Matrix4() },
    iP: { value: new T.Matrix4() },
  };
  for (const k of ['kC', 'kA', 'kB', 'kP', 'kQ', 'kF']) U[k] = { value: new T.Vector4(1, 1, 1, 1) };
  const VS = 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (fs, un = {}) =>
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      vertexShader: 'precision highp float;in vec3 position;in vec2 uv;' + VS,
      fragmentShader: GLSL_COMUN + fs,
      uniforms: { ...U, ...un },
      depthTest: false,
      depthWrite: false,
    });
  /* 32 bits por punto en vez de 64: en una gráfica integrada lo que frena es mover memoria. Sin alfa: nadie lo usa */
  const HDR = { type: T.HalfFloatType, format: T.RGBFormat, internalFormat: 'R11F_G11F_B10F' },
    o = { ...HDR, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  /* oclusión ambiental (Alchemy) a un cuarto de tamaño: solo decide dónde se cierra la sombra, y el pase la corta en seco */
  /* guarda también la distancia, y así el desenfoque hace una lectura por muestra en vez de dos */
  const mA = mat(`vec3 P(vec2 p){float z=Z(p);return vec3((p*2.-1.)*vec2(iP[0][0],iP[1][1])*z,-z);}
    void main(){vec3 p=P(u),n=N(u);float s=0.;if(p.z>-300.){float g=h1(gl_FragCoord.xy)*6.283;vec2 o=vec2(cos(g),sin(g)),k=re.y*.2719/-p.z/re;for(int i=0;i<8;i++){o=mat2(-.2225,.9749,-.9749,-.2225)*o;vec3 d=P(u+o*(float(i)+.5)*k)-p;float dd=dot(d,d);s+=max(0.,dot(n,d)-.02+.0009*p.z)/(dd+.08)*step(dd,4.95);}}sal=vec4(clamp(1.-s*.3,0.,1.),-p.z,0.,1.);}`);
  const mAb = mat(
    `uniform vec2 dir;void main(){vec2 c=lee(tP,u,kP).rg;float s=c.r,w=1.;for(int i=-3;i<4;i++)if(i!=0){vec2 q=lee(tP,u+dir*float(i),kP).rg;float k=exp(-abs(q.g-c.g)*2.2);s+=q.r*k;w+=k;}sal=vec4(s/w,c.g,0.,1.);}`,
    { dir: { value: new T.Vector2() } },
  );
  /* brilla lo que tiene color propio, brasas, visores y bombillas; lo blanco, como el humo, no es una lámpara */
  const mB = mat(
    `uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2){vec3 c=min(lee(tP,u+vec2(i,j)*px*.75,kP).rgb,vec3(24.));if(k>.5)c*=smoothstep(.9,2.4,max(c.r,max(c.g,c.b))-.75*min(c.r,min(c.g,c.b)));s+=c;}sal=vec4(s*.25,1.);}`,
    { px: { value: new T.Vector2() }, k: { value: 0 } },
  );
  const mU = mat(
    `uniform vec2 px;uniform sampler2D tQ;void main(){vec3 s=vec3(0.);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2)s+=lee(tQ,u+vec2(i,j)*px*.7071,kQ).rgb;sal=vec4(lee(tP,u,kP).rgb+s*.2375,1.);}`,
    { px: { value: new T.Vector2() }, tQ: { value: null } },
  );
  /**
   * Suavizado de la página ya dibujada: busca cada escalón de la tinta, mide hasta dónde llega y lo reparte entre los dos píxeles.
   * Va el último: la tinta sale de comparar píxeles sueltos, y con la escena suavizada seguiría dentada.
   * El pase deja en el alfa dónde hay tinta: lo demás, trama incluida, se copia tal cual.
   */
  const mF = mat(`
    float L(vec2 p){vec3 c=lee(tF,p,kF).rgb;return c.g*.65+c.r*.25+c.b*.1;}
    void main(){vec2 e=1./re;vec4 c4=lee(tF,u,kF);vec3 c=c4.rgb;if(c4.a+lee(tF,u+e*.5,kF).a+lee(tF,u-e*.5,kF).a<.01){sal=vec4(c,1.);return;}float m=c.g*.65+c.r*.25+c.b*.1,n=L(u+vec2(0.,e.y)),s=L(u-vec2(0.,e.y)),o=L(u+vec2(e.x,0.)),w=L(u-vec2(e.x,0.));
      float a=max(m,max(max(n,s),max(o,w))),b=min(m,min(min(n,s),min(o,w))),r=a-b;if(r<max(.04,a*.11)){sal=vec4(c,1.);return;}
      float ne=L(u+e),sw=L(u-e),nw=L(u+vec2(-e.x,e.y)),se=L(u+vec2(e.x,-e.y));
      float h=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*o),v=abs(nw+ne-2.*n)+2.*abs(w+o-2.*m)+abs(sw+se-2.*s);bool hz=h>=v;
      float l1=hz?s:w,l2=hz?n:o,g1=abs(l1-m),g2=abs(l2-m),g=max(g1,g2)*.25,d=g1>=g2?-1.:1.,lm=.5*((g1>=g2?l1:l2)+m);
      vec2 px=hz?vec2(0.,e.y):vec2(e.x,0.),q=u+px*d*.5,t=hz?vec2(e.x,0.):vec2(0.,e.y),p1=q,p2=q;float x1=0.,x2=0.;bool f1=false,f2=false;
      for(int i=0;i<7;i++){float k=i<3?1.:i<5?2.:4.;if(!f1){p1-=t*k;x1=L(p1)-lm;f1=abs(x1)>=g;}if(!f2){p2+=t*k;x2=L(p2)-lm;f2=abs(x2)>=g;}if(f1&&f2)break;}
      float d1=hz?u.x-p1.x:u.y-p1.y,d2=hz?p2.x-u.x:p2.y-u.y,x=d1<d2?x1:x2,k=(x<0.)!=(m<lm)?.5-min(d1,d2)/(d1+d2):0.;
      float f=clamp(abs((2.*(n+s+o+w)+ne+nw+se+sw)/12.-m)/r,0.,1.);f=f*f*(3.-2.*f);k=max(k,f*f*.6);
      sal=vec4(lee(tF,u+px*d*k,kF).rgb,1.);}`);
  const pasa = (m, rt) => {
    q.material = m;
    R.setRenderTarget(rt);
    R.render(sc, oc);
  };
  /* El pase de tebeo, dos veces: con los efectos y sin ellos, que es como va casi siempre */
  let final = null,
    finalE = null;
  const usados = new WeakMap();
  /** El tipo de cada dato de sus vértices: con otros, para la gráfica es otro programa. */
  const firma = (o) => {
    const g = o.geometry?.attributes || {},
      t = (k, a) => (a ? k + (a.array || a.data.array).constructor.name + a.itemSize + a.normalized : '');
    return (
      Object.keys(g)
        .sort()
        .map((k) => t(k, g[k]))
        .join() + t('tinte', o.instanceColor)
    );
  };
  /**
   * Compilar no basta: la gráfica acaba cada programa la primera vez que lo dibuja, y ahí se paraba hasta medio segundo (las flechas del
   * gancho, el primer golpe). Dibuja una vez, a escondidas, una cosa de cada programa y tipo de vértices sin estrenar. Devuelve si había alguno.
   */
  const estrena = (escena, mas) => {
    const l = [],
      antes = [],
      pon = (o, k, v) => {
        antes.push([o, k, o[k]]);
        o[k] = v;
      };
    escena.add(mas);
    escena.traverse((o) => {
      const P = o.material && R.properties.get(o.material).currentProgram;
      if (o.isLight) l.push(o);
      if (!P || o.userData.otro) return;
      const u = usados.get(P) || usados.set(P, new Set()).get(P),
        f = firma(o);
      if (u.has(f)) return;
      u.add(f);
      l.push(o);
      pon(o, 'frustumCulled', false);
      if (o.isInstancedMesh && !o.count) pon(o, 'count', 1);
      if (o.geometry.isInstancedBufferGeometry && !o.geometry.instanceCount) pon(o.geometry, 'instanceCount', 1);
      for (let q = o; q; q = q.parent) if (!q.visible) pon(q, 'visible', true);
    });
    const hay = antes.length > 0;
    if (hay) {
      /* en una capa aparte: lo demás de la escena no se dibuja */
      for (const o of l) o.layers.enable(31);
      cam.layers.set(31);
      R.setRenderTarget(main);
      R.render(escena, cam);
      cam.layers.set(0);
      for (const o of l) o.layers.disable(31);
      for (const [o, k, v] of antes.reverse()) o[k] = v;
      U.tF.value = null;
      for (const m of [finalE, final, mF]) pasa(m, lamina);
    }
    escena.remove(mas);
    return hay;
  };
  const hayEfectos = () =>
    FX.lento > 0.01 || FX.fuera > 0.01 || FX.borr > 0.001 || FX.dano > 0.001 || FX.gol.z > 0.01 || FX.onda < 2.5 || FX.velo.k > 0.01;
  const todas = () => [main, lamina, ...(U._ao || []), ...ds, ...us];
  const libera = () => {
    todas().forEach((r) => {
      if (r) {
        r.depthTexture && r.depthTexture.dispose();
        r.dispose();
      }
    });
  };
  /** Se dibujará en una esquina de `w` × `h`. `k`: qué parte es, y hasta dónde se puede leer sin coger lo de fuera. */
  const recorta = (r, w, h) => {
    r.viewport.set(0, 0, w, h);
    (r.k ??= new T.Vector4()).set(w / r.width, h / r.height, (w - 0.5) / r.width, (h - 0.5) / r.height);
  };
  /** Reparte la escala que toca entre todas las imágenes, sin reservar nada: se puede hacer en cualquier fotograma. */
  const ajusta = () => {
    const q = escR / tope,
      talla = (n) => Math.max(2, Math.min(n, 4 * Math.round((n * q) / 4)));
    ancho = talla(main.width);
    alto = talla(main.height);
    for (const r of todas())
      recorta(r, Math.max(2, Math.ceil((ancho * r.width) / main.width)), Math.max(2, Math.ceil((alto * r.height) / main.height)));
    U.re.value.set(ancho, (FX.alto = alto));
    U.esc.value = trazo = Math.min(alto, ancho * 1.35) / 900;
    U.kC.value = main.k;
    U.kA.value = U._ao[0].k;
    U.kB.value = us[0].k;
    U.kF.value = lamina.k;
  };
  return {
    get R() {
      return R;
    },
    get escala() {
      return escR;
    },
    /** Cuánto se agrandan la tinta y los puntos. En vertical todo se ve más pequeño: con la altura a secas, el contorno se comía las caras. */
    get trazo() {
      return Math.max(1, trazo);
    },
    get alto() {
      return alto;
    },
    W: () => W,
    H: () => Hh,
    /** `max`: hasta qué escala se podrá subir. Por encima de 1 se dibuja más grande que la pantalla y se encoge. `ahorro`: la gráfica que gaste menos. */
    monta(c, esc = 1, ligera = false, max = 1, ahorro = false) {
      lien = c;
      lig = ligera;
      tope = Math.max(1, max);
      escR = Math.min(esc, tope);
      R = new T.WebGLRenderer({
        canvas: lien,
        antialias: false,
        powerPreference: ahorro ? 'low-power' : 'high-performance',
        stencil: false,
      });
      crono = cronometro(R.getContext());
      R.shadowMap.enabled = true;
      R.shadowMap.type = T.BasicShadowMap;
      R.toneMapping = T.NoToneMapping;
      R.outputColorSpace = T.LinearSRGBColorSpace;
      R.info.autoReset = false;
      /* de cerca a lejos, por tramos de 14 m: lo que queda tapado no se calcula. Dentro de cada tramo, por material, que cambiarlo también cuesta */
      const tramo = (z) => ((2 * cam.near) / (14 * (1.0000001 + cam.near / cam.far - z))) | 0;
      R.setOpaqueSort(
        (a, b) => a.renderOrder - b.renderOrder || tramo(a.z) - tramo(b.z) || a.material.id - b.material.id || a.z - b.z || a.id - b.id,
      );
      /* preguntar si un shader ha compilado obliga a esperarlo: solo en desarrollo */
      R.debug.checkShaderErrors = !!import.meta.env?.DEV;
      this.mide();
    },
    /** Cambia la calidad. Hasta `tope` no se reserva nada, y por eso no da tirón. */
    escalaA(v, ligera = false) {
      lig = ligera;
      if (v === escR) return;
      escR = v;
      if (!R) return;
      if (v > tope) {
        tope = v;
        this.mide();
      } else ajusta();
    },
    /** Hace `f` midiendo lo que tarda la gráfica. Lo medido llega unos fotogramas después, en `gpu`. */
    mideGPU(f) {
      if (crono) crono.mide(f);
      else f();
    },
    /** Milisegundos de gráfica del último fotograma medido, o 0 si el navegador no lo dice. */
    get gpu() {
      return crono?.ms || 0;
    },
    /** Nombre de la gráfica, tal como lo cuenta el navegador. */
    get nombre() {
      const gl = R?.getContext(),
        e = gl?.getExtension('WEBGL_debug_renderer_info');
      return (gl && (gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '')) || '';
    },
    mide() {
      if (!R) return;
      W = innerWidth;
      Hh = innerHeight;
      const d = Math.min(devicePixelRatio || 1, 1.5),
        pw = Math.max(2, Math.round(W * d)),
        ph = Math.max(2, Math.round(Hh * d));
      ancho = Math.max(2, Math.round(pw * tope));
      alto = Math.max(2, Math.round(ph * tope));
      R.setPixelRatio(1);
      R.setSize(pw, ph, false);
      libera();
      const dt = new T.DepthTexture(ancho, alto, T.UnsignedIntType);
      main = new T.WebGLRenderTarget(ancho, alto, {
        type: T.HalfFloatType,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        count: 2,
        depthBuffer: true,
        depthTexture: dt,
      });
      /* sin suavizado: el pase de tebeo repinta los bordes en tinta y se comía la diferencia. Costaba un cuarto del fotograma */
      main.textures[0].format = HDR.format;
      main.textures[0].internalFormat = HDR.internalFormat;
      main.textures[1].type = T.UnsignedByteType;
      main.textures[1].minFilter = main.textures[1].magFilter = T.NearestFilter;
      lamina = new T.WebGLRenderTarget(ancho, alto, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
      const a = ancho >> 2 || 1,
        b = alto >> 2 || 1,
        dos = { ...o, format: T.RGFormat, internalFormat: null };
      U._ao = [new T.WebGLRenderTarget(a, b, dos), new T.WebGLRenderTarget(a, b, dos)];
      ds = [];
      us = [];
      let x = ancho,
        y = alto;
      for (let i = 0; i < 5; i++) {
        x = Math.max(2, x >> 1);
        y = Math.max(2, y >> 1);
        ds.push(new T.WebGLRenderTarget(x, y, o));
        us.push(new T.WebGLRenderTarget(x, y, o));
      }
      ajusta();
      cam.aspect = W / Hh;
      cam.updateProjectionMatrix();
    },
    /**
     * Compila lo que hay en la escena, se vea o no, y `mas`, lo que saldrá luego: si no, hay un tirón la primera vez de cada cosa.
     * La gráfica compila en segundo plano y avisa con `listo`. Si ya estaba todo, `listo` se llama en el acto: repetir es inmediato.
     */
    calienta(escena, mas, listo, juega) {
      R.setRenderTarget(main);
      R.compile(escena, cam);
      R.compile(mas, cam, escena);
      for (const m of [mA, mAb, mB, mU, final, finalE, mF]) {
        q.material = m;
        R.compile(sc, oc);
      }
      const mira = () => {
        if (!R.info.programs.every((p) => p.isReady())) return setTimeout(mira, 12);
        /* Three pregunta por las variables de cada programa la primera vez que lo dibuja, y espera a la gráfica unos 40 ms:
           sin esto, el primer derribo o la primera explosión daban un tirón */
        for (const p of R.info.programs) {
          p.getUniforms();
          p.getAttributes();
        }
        /* el menú no los necesita y le costaba más de un segundo: se hace al entrar a jugar, con la cartela delante */
        if (!juega || !estrena(escena, mas)) return listo();
        /* hasta que la gráfica no acabe, no se empieza */
        const gl = R.getContext(),
          f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0),
          fin = performance.now() + 4000,
          ya = () => {
            if (gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < fin) return setTimeout(ya, 12);
            gl.deleteSync(f);
            listo();
          };
        gl.flush();
        ya();
      };
      mira();
    },
    /** Suelta un material, menos el último que use cada programa: sin ninguno, WebGL lo borra y al repetir hay que compilarlo otra vez. */
    suelta(m) {
      const k = R?.properties.get(m).currentProgram?.cacheKey,
        v = VIVOS.get(k);
      if (k && !v) VIVOS.set(k, m);
      else if (v !== m) m.dispose();
    },
    estilo(e) {
      final ??= mat(e.pase);
      finalE ??= mat('\n#define EFECTOS\n' + e.pase);
    },
    pinta(escena) {
      R.info.reset();
      cam.updateMatrixWorld();
      U.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      U.iVP.value.copy(U.VP.value).invert();
      U.iP.value.copy(cam.projectionMatrixInverse);
      U.cn.value = cam.near;
      U.cf.value = cam.far;
      U.ti.value = TI.value % 100;
      for (const k of ['dano', 'lento', 'neg', 'vel', 'onda', 'borr', 'fuera']) U[k].value = FX[k];
      const F = FX.velo;
      U.velo.value.set(F.p.x, F.p.y, F.p.z, F.k);
      U.noche.value = F.noche ? 1 : 0;
      U.lu.value.forEach((v, i) => (F.luces[i] ? v.set(...F.luces[i]) : v.set(0, 0, 0, 0)));
      R.setRenderTarget(main);
      R.render(escena, cam);
      U.tC.value = main.textures[0];
      U.tN.value = main.textures[1];
      U.tD.value = main.depthTexture;
      const [a, b] = U._ao;
      if (lig) U.tA.value = BLANCA;
      else {
        U.tA.value = null;
        pasa(mA, a);
        U.kP.value = a.k;
        U.tP.value = a.texture;
        mAb.uniforms.dir.value.set(1 / a.viewport.z, 0);
        pasa(mAb, b);
        U.tP.value = b.texture;
        mAb.uniforms.dir.value.set(0, 1 / a.viewport.w);
        pasa(mAb, a);
        U.tA.value = a.texture;
      }
      let s = main;
      U.tB.value = null;
      for (let i = 0; i < 5; i++) {
        U.tP.value = s.texture;
        U.kP.value = s.k;
        s = ds[i];
        mB.uniforms.px.value.set(0.5 / s.viewport.z, 0.5 / s.viewport.w);
        mB.uniforms.k.value = i ? 0 : 1;
        pasa(mB, s);
      }
      for (let i = 3; i >= 0; i--) {
        U.tP.value = ds[i].texture;
        U.kP.value = ds[i].k;
        mU.uniforms.tQ.value = s.texture;
        U.kQ.value = s.k;
        mU.uniforms.px.value.set(1 / s.viewport.z, 1 / s.viewport.w);
        s = us[i];
        pasa(mU, s);
      }
      U.tB.value = s.texture;
      U.tP.value = null;
      U.tF.value = null;
      pasa(hayEfectos() ? finalE : final, lamina);
      U.tF.value = lamina.texture;
      pasa(mF, null);
    },
  };
})();

export { FX, GLSL_RUIDO, GLSL_TELA, ID, RUIDO, SIN_N, SOMBRA, cam, conId, render };
