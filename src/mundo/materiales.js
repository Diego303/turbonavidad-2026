/** Materiales con grano procedural y nieve posada. Los números comunes a todos viven en UM. */
import * as T from 'three';
import { TI, hayDOM, v3 } from '../nucleo/util.js';
import { GLSL_RUIDO, ID, RUIDO, SIN_N, SOMBRA, conId, render } from '../nucleo/render.js';

/** Luces puntuales que caben a la vez. Las que no se ven no gastan sitio: `Mundo.alumbra` elige. */
const LUCES = 16;
const UM = {
  nie: { value: new T.Color(0.8, 0.87, 0.98) },
  nieK: { value: 1 },
  alb: { value: 1 },
  satu: { value: 1 },
  surco: { value: 1 },
  jugP: { value: v3() },
  camP: { value: v3() },
  corta: { value: 1 },
  bomb: { value: 1 },
  somb: { value: null },
  /** Tabla de luces: cuántas hay, sitio y alcance, color y caída. */
  lzN: { value: 0 },
  lzP: { value: Array.from({ length: LUCES }, () => new T.Vector4()) },
  lzC: { value: Array.from({ length: LUCES }, () => new T.Vector4()) },
};
const GLSL_R =
  GLSL_RUIDO +
  `uniform vec3 nie,jugP,camP;uniform float nieK,alb,satu,surco,corta;uniform int lzN;uniform vec4 lzP[${LUCES}],lzC[${LUCES}];`;
/** Lo que tapa al jugador desaparece a su alrededor: nunca se le pierde de vista. */
const GLSL_CORTA = `{vec3 ab=jugP-camP;float L=length(ab);ab/=L;float t=dot(vW-camP,ab);if(corta>.5&&t<L-1.1&&t>0.&&length(vW-camP-ab*t)<2.15)discard;}`;
/**
 * Las luces puntuales van en un bucle propio. Three copia el cálculo entero una vez por luz: con catorce farolas el shader
 * pasaba de 100 000 letras, tardaba dos segundos en compilarse y había que rehacerlo en cada nivel, porque el número cambia.
 */
const GLSL_LUCES = `#include <lights_fragment_begin>
for(int i=0;i<lzN;i++){vec3 lv=lzP[i].xyz-vW;float ld=dot(lv,lv),lr=lzP[i].w;if(ld>=lr*lr)continue;ld=sqrt(ld);vec3 lw=(viewMatrix*vec4(lv/ld,0.)).xyz;float nl=dot(geometryNormal,lw);if(nl<=0.)continue;reflectedLight.directDiffuse+=nl*getDistanceAttenuation(ld,lr,lzC[i].w)*lzC[i].rgb*BRDF_Lambert(material.diffuseColor);}`;
/** El sol en los cantos del metal. Lo demás es mate: el tebeo corta la luz en tonos planos y un brillo suave ni se vería. */
const GLSL_METAL = `
if(pc.y<1.){float nl=max(dot(geometryNormal,directLight.direction),0.),nh=dot(geometryNormal,normalize(directLight.direction+geometryViewDir)),q=1.-.9375*nh*nh;reflectedLight.directDiffuse+=directLight.color*nl*(1.-pc.y)*(diffuseColor.rgb+.05)*.012/(q*q);}`;
const mete = (s) => {
  for (const k in UM) s.uniforms[k] = UM[k];
  s.uniforms.rui = RUIDO;
};

/**
 * Material del escenario y de los cuerpos: veta, nieve posada en lo que mira hacia arriba y recorte delante de Cardo.
 * Lo que distingue a uno de otro son números, no código: así todos comparten el mismo programa.
 */
function matG(o = {}) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.dos ? T.DoubleSide : T.FrontSide });
  const pa = { value: new T.Vector4(o.fx || 7, (o.fx || 7) * (o.fy || 1), o.gr ?? 1, o.nieve ?? 1) },
    pc = { value: new T.Vector2(o.corta === false ? 0 : 1, 1 - (o.me || 0)) };
  m.onBeforeCompile = (s) => {
    mete(s);
    s.uniforms.pa = pa;
    s.uniforms.pc = pc;
    s.uniforms.ti = TI;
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
        '#include <common>\nvarying vec3 vW;varying vec3 vNW;uniform vec4 pa;uniform vec2 pc;' +
          GLSL_R +
          `vec2 gQ(){vec3 a=abs(vNW);return a.y>.6?vW.xz:(a.x>a.z?vW.zy:vW.xy);}`,
      )
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(pc.x>.5)' + GLSL_CORTA)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      {vec2 q=gQ()*pa.xy;float g=vn(q)*.55+vn(q*3.7)*.3+vn(q*11.)*.15;diffuseColor.rgb*=mix(1.,.5+g,pa.z);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,satu)*alb;
       if(pa.w>0.){float n=smoothstep(.42,.72,normalize(vNW).y+(vn(vW.xz*2.3)-.5)*.5)*pa.w*nieK;diffuseColor.rgb=mix(diffuseColor.rgb,nie*(.88+.12*vn(vW.xz*9.)),n);}diffuseColor.rgb=diffuseColor.rgb*pc.y+.01;}`,
      )
      .replace('#include <lights_fragment_begin>', GLSL_LUCES + GLSL_METAL);
  };
  m.customProgramCacheKey = () => (o.viento ? 'viento' : 'cosa');
  return conId(m, o.id ?? ID.objeto);
}
const MAT = {
  madera: matG({ fx: 3, fy: 9 }),
  piedra: matG({ fx: 4 }),
  metal: matG({ me: 0.35, fx: 5, nieve: 0.8, gr: 0.6 }),
  /* armas: con la identidad de quien las lleva no se distinguirían del cuerpo */
  arma: matG({ me: 0.2, fx: 5, nieve: 0, gr: 0.3, corta: false }),
  tela: matG({ fx: 18, gr: 0.4, nieve: 0 }),
  liso: matG({ nieve: 0, gr: 0.15 }),
  pino: matG({ nieve: 0, gr: 0.6, viento: 1, dos: 1, fx: 5 }),
  /* objetos sueltos: propio, porque compartir material entre mallas instanciadas y normales mezcla sus programas */
  objeto: matG({ nieve: 0, gr: 0.15, corta: false }),
  nieve: matG({ nieve: 0, gr: 0.3, corta: false, id: ID.nieve }),
  cuerda: matG({ nieve: 0, gr: 0.25, corta: false }),
  /* cuerpos: casi sin veta. Va pegada al mundo, y al andar resbalaba por encima del personaje como una mancha */
  malo: matG({ fx: 18, gr: 0.1, nieve: 0, id: ID.malo, corta: false }),
  maloL: matG({ nieve: 0, gr: 0.15, id: ID.malo, corta: false }),
  jug: matG({ fx: 18, gr: 0.1, nieve: 0, id: ID.jugador, corta: false }),
  jugL: matG({ nieve: 0, gr: 0.15, id: ID.jugador, corta: false }),
};
/** Material de los lotes de luz: brilla y también se recorta delante del jugador. */
const lucM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
lucM.onBeforeCompile = (s) => {
  for (const k of ['jugP', 'camP', 'corta', 'bomb']) s.uniforms[k] = UM[k];
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 jugP,camP;uniform float corta,bomb;')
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
  _mu.add(new T.Mesh(g, SOMBRA.una));
  for (const c of [null, new T.InstancedBufferAttribute(new Float32Array(3), 3)]) {
    const i = new T.InstancedMesh(g, c ? SOMBRA.tinta : SOMBRA.varias, 1);
    i.instanceColor = c;
    _mu.add(i);
  }
  return _mu;
};
/**
 * Suelo: relieve fino y las huellas que le estampa Rastro. El color no va aquí: lo pone el pase de tebeo (`FX.suelo`) según la luz que recibe.
 * `man`, de 0 a 1 en cada vértice, dice dónde hay segundo suelo; el borde lo rompe el ruido. Viaja en la identidad del píxel.
 */
function matNieve(ras) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    mete(s);
    s.uniforms.ras = { value: ras.rt.texture };
    s.uniforms.tam = { value: ras.tam };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float man;varying float vM;varying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvM=man;vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vM;varying vec3 vW;uniform sampler2D ras;uniform float tam;float hu0;' +
          GLSL_R +
          'float hu(vec2 p){return textureLod(ras,vec2(p.x/tam+.5,.5-p.y/tam),0.).r;}',
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\nhu0=hu(vW.xz)*surco;{float g=vn(vW.xz*.7)*.6+vn(vW.xz*3.1)*.4;diffuseColor.rgb=diffuseColor.rgb*vec3(.922,.965,1.)*.93*(1.-hu0*.36)*(.92+.08*g)+.018;}',
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      {float e=tam/2048.*1.1;vec2 p=vW.xz,q=p*1.6;float a=hu(p+vec2(e,0.))-hu(p-vec2(e,0.)),b=hu(p+vec2(0.,e))-hu(p-vec2(0.,e));vec3 g=vnd(q)*.0816;
       normal=normalize(normal+(viewMatrix*vec4(a*1.9*surco-g.y,0.,b*1.9*surco-g.z,0.)).xyz);}`,
      )
      .replace('#include <lights_fragment_begin>', GLSL_LUCES)
      .replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngN.a-=.08*smoothstep(.46,.54,vM+(vn(vW.xz*.55)-.5)*.5+(vn(vW.xz*2.3)-.5)*.18);',
      );
  };
  m.customProgramCacheKey = () => 'suelo';
  return conId(m, ID.suelo);
}

/** Huellas: cada pisada se estampa en una textura que lee el suelo. */
class Rastro {
  constructor(tam) {
    const n = 2048;
    this.tam = tam;
    this.rt = new T.WebGLRenderTarget(n, n, {
      format: T.RedFormat,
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

export { HALO, LUCES, MAT, Rastro, UM, brilla, lucM, matDibujo, matNieve, muestras, siluM };
