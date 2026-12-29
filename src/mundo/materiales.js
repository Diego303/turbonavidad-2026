/** Materiales con grano procedural y nieve posada. Los números que cambia cada estilo viven en UM. */
import * as T from 'three';
import { TI, hayDOM, v3 } from '../nucleo/util.js';
import { ID, SIN_N, conId, render } from '../nucleo/render.js';

const UM = {
  ti: TI,
  nie: { value: new T.Color(0.8, 0.87, 0.98) },
  nieK: { value: 1 },
  det: { value: 0.4 },
  barro: { value: 0 },
  rim: { value: 1 },
  rimC: { value: new T.Color(0.34, 0.46, 0.78) },
  alb: { value: 1 },
  satu: { value: 1 },
  osc: { value: 0 },
  ruSu: { value: 0.82 },
  bri: { value: 1 },
  surco: { value: 1 },
  jugP: { value: v3() },
  camP: { value: v3() },
  corta: { value: 1 },
  trama: { value: 1 },
  bomb: { value: 1 },
};
const GLSL_R = `float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
uniform vec3 nie,rimC,jugP,camP;uniform float ti,nieK,det,barro,rim,alb,satu,osc,ruSu,bri,surco,corta,trama;`;
/** Lo que tapa al jugador se vuelve una trama de puntos: nunca se le pierde de vista. */
const GLSL_CORTA = `{vec3 ab=jugP-camP;float L=length(ab);ab/=L;float t=dot(vW-camP,ab);if(corta>.5&&t<L-1.1&&t>0.){float d=length(vW-camP-ab*t);float k=1.-smoothstep(1.5,2.9,d);vec2 g=mod(floor(gl_FragCoord.xy),4.);float b=fract(dot(g,vec2(.5,.25))+dot(floor(g*.5),vec2(.3125,.4375)));if(trama>.5?b<k*.94:d<2.15)discard;}}`;
const mete = (s) => {
  for (const k in UM) if (k !== 'ti') s.uniforms[k] = UM[k];
  s.uniforms.ti = TI;
};

function matG(o = {}) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: o.ro ?? 0.85,
    metalness: o.me ?? 0,
    side: o.dos ? T.DoubleSide : T.FrontSide,
  });
  m.onBeforeCompile = (s) => {
    mete(s);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vNW;uniform float ti;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${o.viento ? `{vec3 o0=vec3(0.);\n#ifdef USE_INSTANCING\no0=instanceMatrix[3].xyz;\n#endif\nfloat a=max(0.,transformed.y-1.)*.012;transformed.x+=sin(ti*1.3+o0.x*.35+transformed.y*.4)*a;transformed.z+=cos(ti*1.1+o0.z*.31+transformed.y*.5)*a*.7;}` : ''}`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>\n{vec4 w=vec4(transformed,1.);vec3 n0=objectNormal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;n0=mat3(instanceMatrix)*n0;\n#endif\nvW=(modelMatrix*w).xyz;vNW=normalize(mat3(modelMatrix)*n0);}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW;varying vec3 vNW;float gSn;' +
          GLSL_R +
          `vec2 gQ(){vec3 a=abs(vNW);return a.y>.6?vW.xz:(a.x>a.z?vW.zy:vW.xy);}`,
      )
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + (o.corta === false ? '' : GLSL_CORTA))
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      {vec2 q=gQ()*vec2(1.,${(o.fy || 1).toFixed(2)});float f=${(o.fx || 7).toFixed(1)};float g=vn(q*f)*.55+vn(q*f*3.7)*.3+vn(q*f*11.)*.15;diffuseColor.rgb*=mix(1.,.5+g,${(o.gr ?? 1).toFixed(2)});diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,satu)*alb;
       gSn=smoothstep(.42,.72,normalize(vNW).y+(vn(vW.xz*2.3)-.5)*.5)*${(o.nieve ?? 1).toFixed(2)}*nieK;diffuseColor.rgb=mix(diffuseColor.rgb,nie*(.88+.12*vn(vW.xz*9.)),gSn);}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      {vec2 q=gQ()*vec2(1.,${(o.fy || 1).toFixed(2)})*${(o.fx || 7).toFixed(1)}*1.4;float e=.35;float a=vn(q+vec2(e,0.))-vn(q-vec2(e,0.)),b=vn(q+vec2(0.,e))-vn(q-vec2(0.,e));float k=det*${(o.gr ?? 1).toFixed(2)}*mix(1.,.45,gSn);
       vec2 r=gQ()*5.;vec2 hq=r*.19+vn(r*.4)*.3;float hu=sin(length(fract(hq)-.5)*46.+vn(r*1.1)*4.)*smoothstep(.5,.3,length(fract(hq)-.5)),lb=vn(r*.8+3.)-vn(r*.8+vec2(3.3,3.));normal=normalize(normal+(dFdx(vViewPosition)*0.)+k*(a*normalize(cross(normal,vec3(.01,1.,.02)))+b*normalize(cross(normal,vec3(1.,.01,.02))))+barro*(hu*.3+lb*1.5)*normalize(cross(normal,vec3(.3,.7,.2))));}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n{float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);totalEmissiveRadiance+=rimC*fr*rim*${(o.rim || 0).toFixed(2)}*(.45+.55*clamp(vNW.y+.4,0.,1.));}`,
      );
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return conId(m, o.id ?? ID.objeto);
}
const MAT = {
  madera: matG({ ro: 0.88, fx: 3, fy: 9 }),
  piedra: matG({ ro: 0.92, fx: 4 }),
  metal: matG({ ro: 0.5, me: 0.35, fx: 5, nieve: 0.8, gr: 0.6, rim: 0.35 }),
  /* armas: con la identidad de quien las lleva no se distinguirían del cuerpo */
  arma: matG({ ro: 0.5, me: 0.2, fx: 5, nieve: 0, gr: 0.3, rim: 0.35, corta: false }),
  tela: matG({ ro: 0.9, fx: 18, gr: 0.4, nieve: 0, rim: 0.4 }),
  liso: matG({ ro: 0.5, nieve: 0, gr: 0.15, rim: 0.4 }),
  pino: matG({ ro: 0.95, nieve: 0, gr: 0.6, viento: 1, dos: 1, fx: 5 }),
  /* objetos sueltos: propio, porque compartir material entre mallas instanciadas y normales mezcla sus programas */
  objeto: matG({ ro: 0.5, nieve: 0, gr: 0.15, rim: 0.4, corta: false }),
  nieve: matG({ ro: 0.8, nieve: 0, gr: 0.3, corta: false, id: ID.nieve }),
  cuerda: matG({ ro: 0.95, nieve: 0, gr: 0.25, rim: 0.3, corta: false }),
  malo: matG({ ro: 0.85, fx: 18, gr: 0.4, nieve: 0, rim: 1.2, id: ID.malo, corta: false }),
  maloL: matG({ ro: 0.5, nieve: 0, gr: 0.15, rim: 1, id: ID.malo, corta: false }),
  jug: matG({ ro: 0.85, fx: 18, gr: 0.4, nieve: 0, rim: 1.4, id: ID.jugador, corta: false }),
  jugL: matG({ ro: 0.55, nieve: 0, gr: 0.15, rim: 1.2, id: ID.jugador, corta: false }),
};
/** Material de los lotes de luz: brilla y también se recorta delante del jugador. */
const lucM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
lucM.onBeforeCompile = (s) => {
  for (const k of ['jugP', 'camP', 'corta', 'trama', 'bomb']) s.uniforms[k] = UM[k];
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 jugP,camP;uniform float corta,trama,bomb;')
    .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + GLSL_CORTA)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=bomb;');
};
lucM.customProgramCacheKey = () => 'luces';
conId(lucM, ID.luz);
/** Silueta de quien queda tapado: se pinta solo donde hay algo al menos 1,5 m por delante. */
const siluM = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  depthFunc: T.GreaterDepth,
  uniforms: { c: { value: new T.Color('#ff5a3c') }, k: { value: 0.75 } },
  vertexShader:
    'void main(){vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;v.z+=1.5;vec4 q=projectionMatrix*v;gl_Position.z=q.z/q.w*gl_Position.w;}',
  fragmentShader: 'layout(location=1) out highp vec4 gN;uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c,k);gN=vec4(0.);}',
});
/** Material básico que brilla (ojos, brasas, bombillas). */
const brilla = (c, e = {}) => conId(new T.MeshBasicMaterial({ color: c, toneMapped: false, ...e }), ID.luz);

/** Un dibujo plano, recortado y marcado como luz: se ve igual de día que de noche. */
const matDibujo = (t) =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { t: { value: t } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      SIN_N +
      'varying vec2 u;uniform sampler2D t;void main(){vec4 c=texture2D(t,u);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*2.3,1.);gN=vec4(.5,.5,1.,1.);}',
  });
let _mu;
/** Lo que sale a media partida y no está en la escena al cargar, para compilarlo antes. No se destruye. */
const muestras = () => {
  if (_mu) return _mu;
  _mu = new T.Group();
  const g = new T.PlaneGeometry(1, 1);
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(12).fill(1), 3));
  for (const m of [MAT.nieve, matDibujo(null)]) _mu.add(new T.Mesh(g, m));
  _mu.children.forEach((m) => (m.receiveShadow = true));
  return _mu;
};
/** Suelo: nieve con relieve fino, destellos y las huellas que le estampa Rastro. */
function matNieve(ras) {
  const m = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.82, vertexColors: true });
  m.onBeforeCompile = (s) => {
    mete(s);
    s.uniforms.ras = { value: ras.rt.texture };
    s.uniforms.tam = { value: ras.tam };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW;uniform sampler2D ras;uniform float tam;float hu0;' +
          GLSL_R +
          'float hu(vec2 p){return texture2D(ras,vec2(p.x/tam+.5,.5-p.y/tam)).r;}',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nhu0=hu(vW.xz)*surco;{float g=vn(vW.xz*.7)*.6+vn(vW.xz*3.1)*.4;vec3 b=mix(nie*.93,vec3(.045,.055,.085)*(.6+g),osc);diffuseColor.rgb*=b*(1.-hu0*mix(.36,-.9,osc))*(.92+.08*g);}',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(ruSu,.16+.4*vn(vW.xz*1.3),osc);roughnessFactor=mix(roughnessFactor,.42,hu0*.7*(1.-osc));',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      {float e=tam/2048.*1.1;float a=hu(vW.xz+vec2(e,0.))-hu(vW.xz-vec2(e,0.)),b=hu(vW.xz+vec2(0.,e))-hu(vW.xz-vec2(0.,e));vec2 q=vW.xz;
       float n1=vn(q*1.6+vec2(.12,0.))-vn(q*1.6-vec2(.12,0.)),n2=vn(q*1.6+vec2(0.,.12))-vn(q*1.6-vec2(0.,.12)),m1=vn(q*17.+vec2(.3,0.))-vn(q*17.-vec2(.3,0.)),m2=vn(q*17.+vec2(0.,.3))-vn(q*17.-vec2(0.,.3)),r1=vn(q*vec2(.9,3.4)+vec2(.2,0.))-vn(q*vec2(.9,3.4)-vec2(.2,0.)),r2=vn(q*vec2(.9,3.4)+vec2(0.,.2))-vn(q*vec2(.9,3.4)-vec2(0.,.2));float k=mix(1.,.12,osc);
       vec3 w=vec3(a*1.9*surco-(n1*.34+m1*det*.42+r1*det*.5)*k,0.,b*1.9*surco-(n2*.34+m2*det*.42+r2*det*.5)*k);normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz);}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n{vec2 g=floor(vW.xz*30.);float hs=hh(g);float s=step(.997,hs)*step(.5,fract(hs*917.+dot(normalize(cameraPosition-vW),vec3(5.,7.,6.))));totalEmissiveRadiance+=vec3(.7,.85,1.2)*s*bri;}`,
      );
  };
  return conId(m, ID.nieve);
}

/** Huellas: cada pisada se estampa en una textura que lee el suelo. */
class Rastro {
  constructor(tam) {
    const n = 2048;
    this.tam = tam;
    this.rt = new T.WebGLRenderTarget(n, n, {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    this.cam = new T.OrthographicCamera(-tam / 2, tam / 2, tam / 2, -tam / 2, 0, 2);
    this.esc = new T.Scene();
    this.cola = [];
    this.todo = [];
    if (!hayDOM) return;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d'),
      g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.55, '#ddd');
    g.addColorStop(1, '#000');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    this.tx = new T.CanvasTexture(cv);
    this.ms = Array.from({ length: 48 }, () => {
      const m = new T.Mesh(
        new T.PlaneGeometry(1, 1),
        new T.ShaderMaterial({
          uniforms: { t: { value: this.tx }, f: { value: 1 } },
          vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float f;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*f,1.);}',
          blending: T.CustomBlending,
          blendEquation: T.MaxEquation,
          blendSrc: T.OneFactor,
          blendDst: T.OneFactor,
          depthTest: false,
          transparent: true,
        }),
      );
      m.visible = false;
      this.esc.add(m);
      return m;
    });
  }
  /** Estampa una elipse de a×b metros girada `yaw`, con fuerza f. */
  pon(x, z, a, b, yaw = 0, f = 1) {
    if (this.cola.length < 6000) this.cola.push([x, z, a, b, yaw, f]);
  }
  act(R, ini) {
    if (!this.ms || (!this.cola.length && !ini)) return;
    const p = R.getRenderTarget(),
      ac = R.autoClear,
      ss = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    R.autoClear = false;
    R.setRenderTarget(this.rt);
    if (ini) {
      R.setClearColor(0, 1);
      R.clear();
    }
    do {
      const l = this.cola.splice(0, 48);
      this.ms.forEach((m, i) => {
        const q = l[i];
        m.visible = !!q;
        if (q) {
          m.position.set(q[0], -q[1], -1);
          m.scale.set(q[2], q[3], 1);
          m.rotation.z = q[4];
          m.material.uniforms.f.value = q[5];
        }
      });
      R.render(this.esc, this.cam);
    } while (this.cola.length && ini);
    R.setRenderTarget(p);
    R.autoClear = ac;
    R.shadowMap.autoUpdate = ss;
  }
  fin() {
    this.rt.dispose();
    this.tx && this.tx.dispose();
    this.ms &&
      this.ms.forEach((m) => {
        m.geometry.dispose();
        render.suelta(m.material);
      });
  }
}
let _h;
const HALO = () => {
  if (_h || !hayDOM) return _h || null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const q = c.getContext('2d'),
    g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  [
    [0, 1],
    [0.12, 0.6],
    [0.35, 0.2],
    [0.65, 0.05],
    [1, 0],
  ].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`));
  q.fillStyle = g;
  q.fillRect(0, 0, 128, 128);
  _h = new T.CanvasTexture(c);
  return _h;
};

export { HALO, MAT, Rastro, UM, brilla, lucM, matDibujo, matNieve, muestras, siluM };
