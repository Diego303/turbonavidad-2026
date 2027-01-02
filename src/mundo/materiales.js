/** Materiales con grano procedural y nieve posada. Los números comunes a todos viven en UM. */
import * as T from 'three';
import { TI, clamp, hayDOM, hyp, v3 } from '../nucleo/util.js';
import { FX, GLSL_RUIDO, GLSL_TELA, ID, RUIDO, SIN_N, SOMBRA, conId, render } from '../nucleo/render.js';
import { TRAZOS } from '../estilos/trazos.js';

/** Luces puntuales que caben a la vez. Las que no se ven no gastan sitio: `Mundo.alumbra` elige. */
const LUCES = 16;
const UM = {
  /** Color de la nieve posada, tal como se ve en pantalla, y cuánta hay. */
  nie: { value: v3(0.95, 0.97, 1) },
  nieK: { value: 1 },
  /** Cuánto se aclaran y se avivan los colores. */
  alb: { value: 1 },
  satu: { value: 1 },
  surco: { value: 1 },
  /** Cuánto relieve dibuja el viento en el suelo. Sin él, los trazos van por todas partes. */
  loma: { value: 1 },
  /** La sombra, la luz y el rebote del suelo, que multiplican o suman al color; y de dónde viene el sol. Los pone `Mundo.luz`. */
  somT: { value: v3(0.42, 0.5, 0.8) },
  luzT: { value: v3(1.1, 1.06, 1) },
  rebT: { value: v3(0.03, 0.03, 0.08) },
  solW: { value: v3(0, 1, 0) },
  /** El sol visto desde la cámara: hacia qué lado de la pantalla queda. */
  solV: { value: new T.Vector2() },
  jugP: { value: v3() },
  camP: { value: v3() },
  corta: { value: 1 },
  /** De la cámara a quien se juega: rumbo y hasta dónde se recorta (menos de 0, nada). Y hacia dónde mira lo que brilla. */
  rayo: { value: new T.Vector4(0, 0, 1, -1) },
  medio: { value: v3(0, 1, 0) },
  bomb: { value: 1 },
  /** El mapa de sombra y cómo se pasa de un punto del mundo a él; la niebla: color y densidad. */
  somb: { value: null },
  somM: { value: new T.Matrix4() },
  nieb: { value: new T.Vector4(0, 0, 0, 0) },
  /** Tabla de luces: cuántas hay, sitio y alcance, color y caída. */
  lzN: { value: 0 },
  /* seguidas en una lista: con vectores, Three las copiaba de uno en uno en cada cambio de material */
  lzP: { value: new Float32Array(LUCES * 4) },
  /** Lo que mide la casilla de la trama, en píxeles: la misma que usa el pase. */
  pto: { value: 4.6 },
  lzC: { value: new Float32Array(LUCES * 4) },
};
/**
 * Lo que tapa al jugador desaparece a su alrededor: nunca se le pierde de vista. Lo que tiene pegado delante, solo a su medida. Lo que no le llega
 * al tobillo no le tapa: se queda.
 */
const GLSL_CORTA = `{vec3 v=vW-camP;float t=dot(v,rayo.xyz),r=dot(v,v)-t*t;if(t>0.&&vW.y>jugP.y-.12&&(t<rayo.w&&r<4.6||t<rayo.w+.75&&r<.55))discard;}`;
/**
 * Qué luces llegan a cada casilla de 3 m del mapa, hasta cuatro: recorrerlas todas en cada píxel costaba milisegundo y medio. El tablero da la
 * vuelta al llegar al borde, y así vale para un mapa de cualquier tamaño: dos casillas que caen en el mismo sitio nunca salen juntas en pantalla.
 * Son tres, y se escribe cada vez en otro: la gráfica puede estar leyendo el anterior.
 */
const CASI = 64;
const tableros = Array.from({ length: 3 }, () => new T.DataTexture(new Uint8Array(CASI * CASI * 4), CASI, CASI));
UM.lzT = { value: tableros[0] };
let _tb = 0;
/** Lo que llega a `d` metros de una luz de fuerza 1 y alcance `r`, y a partir de dónde ya no cambia ningún tono. Igual que en `focos`. */
const llega = (d, r) => 0.255 * Math.max(0, 1 - (d / r) ** 4) ** 2 * d ** -1.5;
const hasta = (q) => {
  let a = 0,
    b = q.d;
  const k = q.i * 1.15 * Math.max(q.c.r, q.c.g, q.c.b);
  for (let i = 0; i < 7; i++) {
    const m = (a + b) / 2;
    if (llega(m, q.d) * k > 0.09) a = m;
    else b = m;
  }
  return b;
};
/** `l`: las luces encendidas, en el orden de `lzP`. */
const reparte = (l) => {
  const t = tableros[(_tb = (_tb + 1) % 3)],
    a = t.image.data;
  a.fill(0);
  l.forEach((q, i) => {
    const p = q.p,
      d = hasta(q);
    for (let z = Math.floor((p.z - d) / 3); z * 3 < p.z + d; z++)
      for (let x = Math.floor((p.x - d) / 3); x * 3 < p.x + d; x++) {
        if (hyp(p.x - clamp(p.x, x * 3, x * 3 + 3), p.z - clamp(p.z, z * 3, z * 3 + 3)) >= d) continue;
        let k = ((z & (CASI - 1)) * CASI + (x & (CASI - 1))) * 4;
        const lejos = (j) => hyp(l[j].p.x - x * 3 - 1.5, l[j].p.z - z * 3 - 1.5) / l[j].d;
        const fin = k + 4;
        while (k < fin && a[k]) k++;
        /* llena: se queda fuera la que menos llega */
        if (k === fin) {
          k -= 4;
          for (let j = k + 1; j < fin; j++) if (lejos(a[j] - 1) > lejos(a[k] - 1)) k = j;
          if (lejos(a[k] - 1) < lejos(i)) continue;
        }
        a[k] = i + 1;
      }
  });
  t.needsUpdate = true;
  UM.lzT.value = t;
};
/** Lo que llega de las farolas, los fuegos y los fogonazos a `p`, que mira hacia `n`. */
const GLSL_FOCOS = `
uniform int lzN;uniform vec4 lzP[${LUCES}],lzC[${LUCES}];uniform sampler2D lzT;
vec3 focos(vec3 p,vec3 n){vec3 s=vec3(0.);vec4 q=texelFetch(lzT,ivec2(floor(p.xz/3.))&${CASI - 1},0);for(int j=0;j<4;j++){if(q.x<=0.)break;int i=int(q.x*255.+.5)-1;q=q.yzwx;
vec3 v=lzP[i].xyz-p;float d=dot(v,v),f=d*lzP[i].w,k=dot(n,v);if(f>=1.||k<=0.)continue;d=inversesqrt(d);f=1.-f*f;s+=k*d*f*f*d*sqrt(d)*lzC[i].rgb;}return s*.255;}`;
/** Sombra del sol: el filtro de 3 × 3 con cuatro lecturas, porque la gráfica compara y mezcla sola y los pesos van en la posición. */
const GLSL_SOL = `
uniform highp sampler2DShadow somb;uniform mat4 somM;uniform vec3 somT,luzT,rebT,solW;uniform vec4 nieb;uniform vec2 solV;
float sombra(vec3 p){vec3 q=(somM*vec4(p,1.)).xyz;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;
vec2 sq=q.xy*2048.+.5,f=fract(sq),c=sq-f-.5,wa=2.-f,wb=1.+f,a=(c-1.+1./wa)/2048.,b=(c+1.+f/wb)/2048.;float z=q.z-.0006;
return smoothstep(.3,.7,(wa.x*wa.y*texture(somb,vec3(a,z))+wb.x*wa.y*texture(somb,vec3(b.x,a.y,z))+wa.x*wb.y*texture(somb,vec3(a.x,b.y,z))+wb.x*wb.y*texture(somb,vec3(b,z)))/9.);}
/* la niebla, que con esta cámara solo llega al fondo */
vec3 lejos(vec3 c){float z=nieb.w/gl_FragCoord.w;return mix(c,nieb.rgb,min(1.,z*z));}`;
const SALE = 'layout(location=1) out highp vec4 gN;uniform float uId;';
/** Un borde que se deshace en puntos de imprenta, no en degradado: `t` va de 0, nada, a 1, lleno. */
const GLSL_PUNTO =
  'uniform float pto;float punto(float t){return smoothstep(-.08,.08,t*.82-length(fract(mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/pto)-.5));}';

/** Qué trazos lleva cada material: canal de `TRAZOS`. */
const LISO = -1,
  VETA = 0,
  SILLAR = 1,
  CHAPA = 2;
/** Los huesos de los cuerpos que se dibujan en este fotograma (`piel.js`). */
const HUESOS_T = { value: null };
/** Lleva un vértice de la postura de reposo a donde está el cuerpo: media de los huesos a los que sigue. Deja en `hA`, `hB` y `hC` las filas de la matriz. */
const GLSL_PIEL = `
uniform highp sampler2D huT;attribute vec4 hue,pes,ext;attribute float fil;vec4 hA,hB,hC;
void unHueso(float h,float w,int f){if(w<.002)return;int x=int(h+.5)*4;hA+=w*texelFetch(huT,ivec2(x,f),0);hB+=w*texelFetch(huT,ivec2(x+1,f),0);hC+=w*texelFetch(huT,ivec2(x+2,f),0);}
vec3 enPiel(){int f=int(fil+.5);hA=hB=hC=vec4(0.);unHueso(hue.x,pes.x,f);unHueso(hue.y,pes.y,f);unHueso(hue.z,pes.z,f);unHueso(hue.w,pes.w,f);
vec4 q=vec4(position,1.);vec3 p=vec3(dot(hA,q),dot(hB,q),dot(hC,q));
if(ext.x>0.)p+=vec3(texelFetch(huT,ivec2(3,f),0).a,texelFetch(huT,ivec2(7,f),0).a,texelFetch(huT,ivec2(11,f),0).a)*ext.x*.0047;return p;}
`;
const VS_COSA = `
uniform vec4 pa;uniform float ti,alb,satu,viento;varying vec3 vW,vN,vC;varying vec2 vT;
${GLSL_TELA}
#ifdef PIEL
${GLSL_PIEL}
varying float vZ;
#endif
void main(){vec3 l=vec3(0.),q=position,a=abs(normal),c=vec3(1.);
vT=(a.y>.6?q.xz:a.x>a.z?q.zy:q.xy)*pa.x;
#ifdef USE_COLOR
c*=color;
#endif
#ifdef USE_INSTANCING_COLOR
c*=instanceColor;
#endif
#ifdef PIEL
{int f=int(fil+.5);c=mix(c,vec3(1.),texelFetch(huT,ivec2(15,f),0).a)*texelFetch(huT,ivec2(int(ext.y+.5)*4+3,f),0).rgb;}
#endif
/* el color pasa aquí, y no en cada píxel, a como se ve en pantalla */
c=sqrt(max(c,vec3(0.)));c=(c*.85+sqrt(c)*.15)*alb;c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,satu);vC=clamp(c*(1.3-.3*c),vec3(0.),vec3(1.));
#ifdef PIEL
/* quien ha caído se apaga: gris, sin negros ni blancos */vZ=texelFetch(huT,ivec2(19,int(fil+.5)),0).a;{float L=dot(vC,vec3(.3,.55,.15));vC=mix(vC,mix(vec3(.24+.4*L),vC*.8+.08,.34)*vec3(.95,.97,1.08),vZ);}
vW=enPiel();vN=vec3(dot(hA.xyz,normal),dot(hB.xyz,normal),dot(hC.xyz,normal));gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
#else
mat4 m=modelMatrix;
#ifdef USE_INSTANCING
m=m*suya(q,l);
#endif
if(viento>.5){float k=max(0.,q.y-1.)*.012;q.x+=sin(ti*1.3+m[3].x*.35+q.y*.4)*k;q.z+=cos(ti*1.1+m[3].z*.31+q.y*.5)*k*.7;}
vec4 w=m*vec4(q,1.)+vec4(l,0.);vW=w.xyz;vN=mat3(m)*normal;gl_Position=projectionMatrix*viewMatrix*w;
#endif
}`;
/**
 * La luz de tebeo: cada color tiene su sombra (azulada), su tono y su luz, con corte limpio. `d` es el color tal como se ve en pantalla.
 * Las figuras llevan además un filo de luz que las despega del fondo. `trama`: cuántos puntos de imprenta pondrá el pase.
 */
const FS_COSA = `
${SALE}
varying vec3 vW,vN,vC;varying vec2 vT;uniform vec4 pa,rayo;uniform float me,nieK;uniform vec3 nie,camP,jugP,medio;uniform sampler2D tra;uniform vec3 sue[7];
${GLSL_FOCOS}${GLSL_SOL}
#ifdef MANTO
${GLSL_PUNTO}
#endif
#ifdef PIEL
varying float vZ;
#endif
void main(){
#ifndef FIGURA
${GLSL_CORTA}
#endif
vec3 n=normalize(gl_FrontFacing?vN:-vN),d=vC;float tz=0.;
#ifdef OBRA
if(pa.y>-.5){vec4 z=texture(tra,vT);/* las juntas de sillar, solo en las paredes: un suelo o un tejado llano lleva cuatro rayas sueltas */tz=smoothstep(.3,.62,pa.y<.5?z.r:pa.y>1.5?z.b:n.y>.8?z.b*smoothstep(.44,.56,z.a):z.g)*pa.z;d*=.93+.14*z.a;
if(pa.w>0.){float k=smoothstep(.56,.60,n.y+(z.a-.5)*.7)*pa.w*nieK;d=mix(d,nie,k);tz*=1.-k;}}
#endif
float nl=dot(n,solW),so=nl>-.02?sombra(vW+n*.05):0.,lit=smoothstep(-.01,.05,nl)*so,trama=smoothstep(.36,.02,nl)*lit*(1.-tz);
#ifdef MANTO
float q=step(.5,d.r),b=smoothstep(.50,.47,nl);vec3 S=mix(sue[0],sue[3],q),M=mix(sue[1],sue[4],q),A=mix(sue[2],sue[5],q),c=mix(S,mix(mix(M,A,smoothstep(.77,.80,nl)),S,.38*b),lit);d=M;
trama=max(trama*.6,.5*smoothstep(.66,.48,nl)*(1.-b)*lit);
#else
#ifdef FIGURA
/* cada color oscurece dentro de su familia: la piel sigue siendo piel. De azul solo se tiñe lo blanco y lo gris, y lo negro apenas rebota */
float va=max(d.r,max(d.g,d.b)),fa=smoothstep(.12,.5,(va-min(d.r,min(d.g,d.b)))/(va+.001));
vec3 os=d*mix(somT,vec3(dot(somT,vec3(.34,.5,.16)))*vec3(1.1,.98,1.02),.85*fa);os=mix(vec3(dot(os,vec3(.3,.55,.15))),os,1.+.22*fa);
vec3 c=mix(os+rebT*(.6-.4*n.y)*(.2+.8*va)*(1.-.75*fa),d,lit);
#else
vec3 c=mix(d*somT+rebT*(.6-.4*n.y),d,lit);
#endif
c=mix(c,min(d*luzT+.03,vec3(1.)),smoothstep(.70,.74,nl)*so);
c=mix(c,d*.55+.5,smoothstep(.955,.965,dot(n,medio))*so*me);
#endif
if(lzN>0){vec3 lo=focos(vW,n);float L=max(lo.r,max(lo.g,lo.b));if(L>.1){vec3 q=lo/L;
#ifdef MANTO
/* lo mismo que hace el suelo: se aclara y se templa. Con otra cuenta, un montón junto a una farola parecía de barro */
vec3 k=mix(vec3(1.),q,.1);float de=mix(1.,.3,lit);c=mix(c,mix(c,A,.55)*k*vec3(1.03,1.,.93),punto(smoothstep(.16,.66,L))*de);c=mix(c,min(A*k*1.03,vec3(1.)),smoothstep(1.04,1.06,L)*de);
#else
#ifdef FIGURA
/* en un cuerpo la farola solo saca de la sombra: de color, ni gota, que a parches no se sabía de qué color es nada */
c=mix(c,d*mix(vec3(1.),q,.12),smoothstep(.35,.42,L)*(1.-lit)*.7);
#else
/* lo blanco sigue blanco: con la farola entera, la nieve salía beis */q=mix(q,vec3(1.),.7*smoothstep(.45,.75,min(d.r,min(d.g,d.b))));c=mix(c,d*mix(vec3(.9),q,.35)*1.06+q*.04,smoothstep(.10,.15,L)*(1.-.75*lit));c=mix(c,min(d*mix(vec3(1.),q,.45)*1.2+q*.035,vec3(1.)),smoothstep(.5,.56,L)*.75);
#endif
#endif
}}
vec2 v=(viewMatrix*vec4(n,0.)).xy;float id=uId;
#ifdef PIEL
/* en el suelo ya es escenario: sin filo de luz y con la línea de las cosas */if(vZ>.5)id=${ID.objeto.toFixed(2)};
#endif
#ifdef FIGURA
if(id>.5){float r=smoothstep(.60,.70,length(v)),e=dot(v,solV);
c=mix(c,min(d*1.25+.16,vec3(1.)),r*smoothstep(.15,.35,e)*(.35+.65*so));c=mix(c,d*vec3(.62,.74,1.1)+vec3(.05,.08,.17),r*smoothstep(-.1,-.35,e)*.85);}
#endif
#ifdef OBRA
c=mix(c,c*vec3(.50,.42,.55),tz*(.62+.38*(1.-lit)));
#endif
gl_FragColor=vec4(lejos(c),1.);gN=vec4(v*.5+.5,trama,id);
#ifdef MANTO
gN.a-=.08+.08*q; /* la misma identidad que el suelo del que está hecho: entre montón y suelo no hay tinta */
#endif
}`;
/**
 * Material del escenario y de los cuerpos: trazos de dibujo, nieve posada en lo que mira hacia arriba y recorte delante de Cardo.
 * Es propio y mínimo: el de Three hacía en cada vértice y en cada píxel cuentas que el tebeo tira, y era un tercio del fotograma.
 * Solo hay tres programas: lo que se recorta delante de Cardo (`OBRA`), lo que no (`FIGURA`) y los montones del suelo (`MANTO`). Con uno para
 * todo, la gráfica iba a medio gas: cada pared cargaba con las cuentas de las caras. Lo demás que distingue a un material son números.
 * `tz` qué trazos · `m` metros que mide la lámina · `k` cuánto se marcan · `nieve` · `me` brillo de metal
 */
function matG(o = {}) {
  return new T.ShaderMaterial({
    vertexColors: true,
    defines: { [o.me < 0 ? 'MANTO' : o.corta === false ? 'FIGURA' : 'OBRA']: 1, ...(o.piel ? { PIEL: 1 } : {}) },
    side: o.dos ? T.DoubleSide : T.FrontSide,
    uniforms: {
      ...UM,
      rui: RUIDO,
      tra: TRAZOS,
      sue: { value: FX.suelo },
      ti: TI,
      uId: { value: o.id ?? ID.objeto },
      viento: { value: o.viento || 0 },
      pa: { value: new T.Vector4(1 / (o.m || 4), o.tz ?? LISO, o.k ?? 1, o.nieve || 0) },
      me: { value: (o.me || 0) * 2 },
      ...(o.piel ? { huT: HUESOS_T } : {}),
    },
    vertexShader: VS_COSA,
    fragmentShader: FS_COSA,
    userData: { o },
  });
}
/**
 * El mismo material, para mallas repetidas: compartir uno entre ellas y las sueltas las dejaba en negro. De los que no son de `matG`, nada.
 */
const GEMELOS = new Map();
const gemelo = (m) => {
  if (!m.userData.o) return null;
  if (!GEMELOS.has(m)) GEMELOS.set(m, matG(m.userData.o));
  return GEMELOS.get(m);
};
const MAT = {
  madera: matG({ tz: VETA, k: 0.8, nieve: 1 }),
  piedra: matG({ tz: SILLAR, k: 0.75, nieve: 1 }),
  metal: matG({ tz: CHAPA, k: 0.6, me: 0.35, nieve: 0.8 }),
  /* lo fino, que no tapa a nadie: recortado se quedaba en un palo sin cabeza */
  poste: matG({ tz: CHAPA, k: 0.6, me: 0.35, nieve: 0.8, corta: false }),
  /* armas: con la identidad de quien las lleva no se distinguirían del cuerpo */
  arma: matG({ me: 0.35, corta: false }),
  tela: matG(),
  liso: matG(),
  pino: matG({ viento: 1, dos: 1 }),
  /* objetos sueltos: propio, porque compartir material entre mallas instanciadas y normales mezcla sus programas */
  objeto: matG({ corta: false }),
  nieve: matG({ corta: false, id: ID.nieve }),
  /* lo que se amontona: con los mismos tonos que el suelo del mapa. El color del vértice dice de cuál de los dos suelos es */
  manto: matG({ id: ID.nieve, me: -1 }),
  cuerda: matG({ corta: false }),
  malo: matG({ id: ID.malo, corta: false }),
  maloL: matG({ id: ID.malo, corta: false }),
  jug: matG({ id: ID.jugador, corta: false }),
  jugL: matG({ id: ID.jugador, corta: false }),
  /* los cuerpos de una sola malla: los suyos y el de quien se juega */
  piel: matG({ id: ID.malo, corta: false, piel: true }),
  pielJ: matG({ id: ID.jugador, corta: false, piel: true }),
};
/** Material de los lotes de luz: brilla y también se recorta delante del jugador, menos la de las farolas (`farol`). */
const deLuz = (rayo) => {
  const m = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  m.onBeforeCompile = (s) => {
    for (const k of ['camP', 'jugP', 'bomb']) s.uniforms[k] = UM[k];
    s.uniforms.rayo = rayo;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform vec3 camP,jugP;uniform vec4 rayo;uniform float bomb;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + GLSL_CORTA)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=bomb;');
  };
  m.customProgramCacheKey = () => 'luces';
  return conId(m, ID.luz);
};
const lucM = deLuz(UM.rayo),
  farolM = deLuz({ value: new T.Vector4(0, 0, 1, -1) });
/**
 * Silueta de quien queda tapado: se pinta solo donde hay algo al menos 2 m por delante; más en un jefe grande, que si no se tapa a sí mismo.
 * `mio`: la de quien se juega. A él lo tapan también los enemigos, que están más cerca, y va a rayas claras por encima de ellos, sin borrarlos.
 * Se pinta cuando ya están todos menos él (`DELANTE`): así ni su propio brazo ni su gorro lo tapan.
 */
const silueta = (mio, piel) =>
    new T.ShaderMaterial({
      /* la suya no va con lo transparente, que sale al final, pero se mezcla igual */
      transparent: !mio,
      ...(mio ? { blending: T.CustomBlending, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor } : {}),
      depthWrite: false,
      depthFunc: T.GreaterDepth,
      uniforms: { ...TAPADO, mio: { value: mio }, ...(piel ? { huT: HUESOS_T } : {}) },
      vertexShader:
        'uniform float mio;' +
        (piel
          ? GLSL_PIEL + 'void main(){vec4 v=viewMatrix*vec4(enPiel(),1.);float g=length(vec3(hA.x,hB.x,hC.x));'
          : GLSL_TELA +
            'void main(){vec3 l;mat4 m=suya(position,l);vec4 v=viewMatrix*(m*vec4(position,1.)+vec4(l,0.));float g=length(m[0].xyz);') +
        'gl_Position=projectionMatrix*v;v.z+=mio>.5?.6:max(2.,5.*g-3.);vec4 q=projectionMatrix*v;gl_Position.z=q.z/q.w*gl_Position.w;}',
      /* figura entera, a rayas de dos tonos y marcada como luz para que el pase la perfile: se ve que es alguien, no una mancha */
      fragmentShader:
        SIN_N +
        'uniform vec3 c;uniform float k,mio;void main(){vec2 p=gl_FragCoord.xy;float r=step(.52,fract((p.x+p.y)/9.));if(mio>.5){gl_FragColor=vec4(1.,.97,.86,.82*r);gN=vec4(0.);return;}vec3 t=mix(vec3(.3,.07,.15),c*.8,r);gl_FragColor=vec4(pow(t,vec3(1.25))*2.38,1.);gN=vec4(.5,.5,0.,1.);}',
    }),
  /** En qué orden se dibuja quien se juega: después de su silueta, que va en el 8. */
  DELANTE = 9,
  TAPADO = { c: { value: new T.Color('#ff5a3c') }, k: { value: 0.75 } },
  /* de los cuerpos por piezas y de los de una sola malla */
  siluM = silueta(0),
  siluMiaM = silueta(1),
  siluPiel = silueta(0, true),
  siluMia = silueta(1, true);
/** Con qué se dibuja la sombra de los cuerpos de una sola malla. */
const SOMBRA_PIEL = new T.ShaderMaterial({
  colorWrite: false,
  uniforms: { huT: HUESOS_T },
  vertexShader: GLSL_PIEL + 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(enPiel(),1.);}',
  fragmentShader: 'void main(){}',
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
  _mu.add(new T.Mesh(g, SOMBRA.una), new T.Mesh(g, PLANTA));
  for (const c of [null, new T.InstancedBufferAttribute(new Float32Array(3), 3)]) {
    const i = new T.InstancedMesh(g, c ? SOMBRA.tinta : SOMBRA.varias, 1);
    i.instanceColor = c;
    _mu.add(i);
  }
  /* las de sombra y la planta no escriben `gN`: se compilan, pero no se estrenan en la escena */
  for (const o of _mu.children.slice(2)) o.userData.otro = true;
  return _mu;
};
/**
 * Lo del suelo que no cambia, visto desde arriba: se dibuja una vez por mapa y cada fotograma solo lo lee. Calcularlo en cada píxel era más de
 * la mitad del fotograma. Canales: loma al sol, loma en sombra, segundo suelo y calvas; los tres primeros, estirados alrededor de su corte para
 * que el borde salga limpio aunque la lámina tenga diez centímetros por punto.
 * Las lomas las peina el viento: salen de la pendiente, no de la altura, y por eso se leen como relieve y no como manchas.
 */
const PLANTA = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: { rui: RUIDO, loma: UM.loma, tal: { value: 1 }, mar: { value: new T.Vector2() } },
  vertexShader:
    'attribute float man;varying float vM;varying vec2 p;uniform float tal;uniform vec2 mar;void main(){vM=man;p=position.xz;gl_Position=vec4(p.x/tal*2.,-p.y/tal*2.,0.,1.);p+=mar;}',
  fragmentShader: `varying float vM;varying vec2 p;uniform float loma;${GLSL_RUIDO}
void main(){float ma=vM>.02?vM+(vn(p*.55)-.5)*.5+(vn(p*2.3)-.5)*.18:0.;
vec3 g2=vnd(p*.43+7.);vec2 pe=vec2((p.x*.25+p.y*.97)*.40,(p.x*.97-p.y*.25)*.12)+g2.yz*vec2(.10,.05);
float g=(-vnd(pe).y+(vn(p*1.7)-.5)*.16)*mix(loma,1.,smoothstep(.46,.50,ma)*step(.01,loma));
gl_FragColor=vec4((g-.40)*1.25+.5,(-g-.52)*1.25+.5,(ma-.48)*1.5+.5,vn(p*.21+3.));}`,
});
/** Dibuja esa lámina para las baldosas del suelo `l`, que juntas miden `t` metros de lado. Quien la pide la suelta. */
const planta = (R, l, t, mar) => {
  const rt = new T.WebGLRenderTarget(1536, 1536, { depthBuffer: false }),
    e = new T.Scene(),
    p = R.getRenderTarget(),
    ss = R.shadowMap.autoUpdate;
  for (const { geometry } of l) e.add(Object.assign(new T.Mesh(geometry, PLANTA), { frustumCulled: false }));
  PLANTA.uniforms.tal.value = t;
  PLANTA.uniforms.mar.value = mar;
  R.shadowMap.autoUpdate = false;
  R.setRenderTarget(rt);
  R.render(e, NADIE);
  R.setRenderTarget(p);
  R.shadowMap.autoUpdate = ss;
  return rt;
};
const NADIE = new T.Camera();
/**
 * Suelo: tres tonos (`FX.suelo`), las lomas de `planta`, trazos de tinta (`lam`, de `laminaSuelo`) y las huellas que le estampa Rastro.
 * `u` es el tono: 0 sombra, 1 medio, 2 luz. Todo se mezcla con ese número y el color se saca al final: con colores eran el triple de cuentas.
 * Las luces se suman en cada vértice, que hay uno por metro.
 */
const matNieve = (ras, lam, tal, mar) =>
  new T.ShaderMaterial({
    uniforms: {
      ...UM,
      uId: { value: ID.suelo },
      ras: { value: ras.rt.texture },
      tam: { value: ras.tam },
      pla: { value: null },
      tal: { value: tal },
      lam: { value: lam },
      mar: { value: mar },
      sue: { value: FX.suelo },
    },
    vertexShader: `varying vec2 vV;varying vec3 vW,vF;${GLSL_FOCOS}
void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vV=(viewMatrix*vec4(normal,0.)).xy*.5+.5;vF=focos(vW,normal);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader: `${SALE}
varying vec2 vV;varying vec3 vW,vF;uniform sampler2D ras,lam,pla;uniform vec2 mar;uniform float tam,tal,surco,loma;uniform vec3 sue[7];
${GLSL_SOL}${GLSL_PUNTO}
float hu(vec2 p){return textureLod(ras,vec2(p.x/tam+.5,.5-p.y/tam),0.).r;}
void main(){vec2 p=vW.xz;float so=sombra(vW+vec3(0.,.05,0.)),ma=0.,su=1.-loma;
vec4 r=textureLod(pla,vec2(p.x/tal+.5,.5-p.y/tal),0.),z;vec2 e=(p+mar)*.1;
/* dos trozos distintos de la lámina, a manchas: con uno se veía que se repite cada diez metros. Donde se juntan el trazo se afina y se acaba,
así basta con leer uno */
z=texture(lam,r.w>.5?e:e*.83+vec2(.37,.61))*smoothstep(0.,.05,abs(r.w-.5));vec3 S=sue[0],M=sue[1],A=sue[2];
if(r.z>.4){ma=smoothstep(.47,.53,r.z);S=mix(S,sue[3],ma);M=mix(M,sue[4],ma);A=mix(A,sue[5],ma);z.xy=mix(z.xy,z.zw,ma);}
z.xy=clamp(z.xy*3.4-1.,0.,1.);vec2 w=1./(fwidth(r.xy)*1.4+2e-4),q=clamp((r.xy-.5)*w+.5,0.,1.);
float ro=clamp(r.w*3.8-1.3,0.,1.),h0=hu(p)*surco,he=(hu(p+normalize(solW.xz)*.1)*surco-h0)*1.4,pi=smoothstep(.34,.46,h0),
tz=z.x*mix(clamp(r.y*4.4,0.,1.),ro,su),cl=z.y*mix(clamp(r.x*4.,0.,1.),.35+.65*ro,su),hs=smoothstep(.10,.18,he),
u=mix(1.+max(q.x*(1.-.5*su),cl*.8),.8,q.y);u=mix(mix(mix(u,.45,pi),2.,smoothstep(.10,.18,-he)*.9),.1,hs);
u=mix(.10*q.x+.07*cl,u,so);vec3 c=(mix(S,M,min(u,1.))+(A-M)*max(u-1.,0.))*mix(1.-.13*pi-.16*hs,1.,so);
c=mix(c,S*(.62+.22*so),tz*(1.-pi)*.7);
float L=max(vF.r,max(vF.g,vF.b)),trama=(.16+.36*q.y)*smoothstep(.05,.5,r.y)*so;
if(L>.09){vec3 q=vF/L;L+=(r.w-.5)*.07+(r.x-.5)*.03;float lw=fwidth(L)+.002,f1=punto(smoothstep(.16,.66,L)),f2=smoothstep(1.05-lw,1.05+lw,L);
/* la luz de una farola aclara y templa; no pinta el suelo de naranja, ni borra la sombra de quien pasa. Se acaba en puntos, no en un corte */
vec3 k=mix(vec3(1.),q,.1);float de=mix(1.,.3,so);c=mix(c,mix(c,A,.55)*k*vec3(1.03,1.,.93),f1*de);c=mix(c,min(A*k*1.03,vec3(1.)),f2*de);trama*=1.-f1;}
gl_FragColor=vec4(lejos(c),1.);gN=vec4(vV,trama,uId-.08*ma);}`,
  });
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

export {
  DELANTE,
  HALO,
  HUESOS_T,
  LUCES,
  MAT,
  gemelo,
  Rastro,
  SOMBRA_PIEL,
  UM,
  brilla,
  farolM,
  lucM,
  matDibujo,
  matNieve,
  muestras,
  planta,
  reparte,
  siluM,
  siluMia,
  siluMiaM,
  siluPiel,
};
