/** Tebeo impreso: tinta gruesa, sombras planas en dos tonos y trama de puntos. */

const E_COMIC = {
  id: 'comic',
  nom: 'Tebeo',
  frase: 'Tinta gruesa, trama y golpes de color',
  mira: '#c4161f',
  miraK: 3.4, // la mira se pinta como luz: este brillo compensa el tono que le da el pase
  /* de caricatura: cabeza, manos y pies mandan en la silueta, que es lo que se reconoce desde lejos */
  gordo: 1.12,
  cabeza: 1.32,
  mano: 1.26,
  pie: 1.14,
  luz: {
    alto: '#2a3f8f',
    bajo: '#f2a65a',
    niebla: '#8fb4dc',
    dens: 0.003,
    hc: '#7f9be0',
    hs: '#4a3c80',
    hi: 1.15,
    sol: '#fff0d2',
    si: 4.2,
    dir: [-0.34, 0.66, 0.56],
    aurora: 0,
    estr: 0,
    puntos: 0.7,
    halos: 0.25,
    copo: '#ffffff',
    copos: 0.9,
    copoG: 1.4,
    blanda: 0.4,
    vista: [0.75, 0.75, 1, 1.25],
  },
  /** Suelo de nieve: sombra, media luz y luz. Un mapa puede traer otro, y un segundo suelo a manchas (`amb.suelo`). */
  suelo: ['#7092e2', '#d6e8ff', '#ffffff'],
  um: { nie: '#eef4ff', satu: 1.22, alb: 1.06, surco: 1.3, bomb: 0.55 },
  polvo: [0.95, 0.97, 1],
  humo: [0.75, 0.8, 0.92],
  pase: `
    /* lo dibujado ya trae sus tonos del material: aquí solo la luz propia y el fondo, que no los tienen */
    vec3 plano(vec2 p,float id){vec3 c=C(p);if(id>.9)return pow(min(max(c*1.1-.1*lum(c),vec3(0.))*.42,vec3(1.)),vec3(.8));if(id<.1)return pow(min(c,vec3(1.)),vec3(.48));return c;}
    void main(){
#ifdef EFECTOS
      vec2 p=ondaT(u);
#else
      vec2 p=u;
#endif
      float g=max(1.,esc);vec4 n=lee(tN,p,kC);float id=n.a;bool fig=id>.5&&id<.9,sol=id>.1&&id<.9;
      /* cuánto detalle cabe en un cuerpo: de cerca, todo; a la distancia de juego, planos limpios y un contorno bien gordo */
      float cer=fig?smoothstep(20.,8.,Z(p)):1.;vec3 c=plano(p,id);
#ifdef EFECTOS
      if(borr>.02){vec2 dv=vec2(sin(ti*1.1),cos(ti*.8)*.6)*.022*borr;c=mix(c,plano(p+dv,I(p+dv)),.42*min(1.,borr*2.));c=mix(c,c*vec3(1.08,1.,.72)+vec3(.05,.03,0.),borr*.5);}
#endif
      /* donde dos cosas se tocan, la sombra se cierra: primero puntos, luego mancha */
      float pt=n.b,o=1.-ao(p);if(sol)pt*=.8;if(sol&&o>.16){c*=mix(vec3(1.),id<.3?vec3(.66,.74,.94):vec3(.58,.54,.74),smoothstep(.42,.50,o));pt=max(pt,smoothstep(.16,.42,o)*.9*(1.-smoothstep(.42,.5,o)));}
      /* trama a 45 grados */if(sol&&pt>.02){vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(4.6*g);float d=length(fract(q)-.5),t=pt*.62*(.35+.65*cer);c=mix(c,c*(id<.3?sue[6]:vec3(.56,.52,.72)),smoothstep(t+.10,t-.10,d)*.8);}
      /* un filo claro separa a quien se juega de lo que tenga detrás: hierba, sangre o un aviso rojo */
      if(foco.z>12.&&!(id>.7&&id<.9)){vec2 h=(p-foco.xy)*vec2(re.x/re.y,1.)*foco.z;if(dot(h,h)<7.){vec2 w=3.3*g/re,y=w*.7071;vec2 a=vec2(w.x,0.),b=vec2(0.,w.y),d=vec2(y.x,-y.y);
        /* los ocho de alrededor, sin bucle: con él costaba el doble */
        vec4 k=step(abs(vec4(I(p+a),I(p-a),I(p+b),I(p-b))-.8),vec4(.05))+step(abs(vec4(I(p+y),I(p-y),I(p+d),I(p-d))-.8),vec4(.05));c=mix(c,vec3(1.,.985,.93),min(dot(k,vec4(1.)),1.)*.92);}}
      /* tinta: la línea engorda y afina sola, como la de un pincel. Fuera, negra; dentro, del color de lo que pisa */
      vec4 r4=textureLod(rui,gl_FragCoord.xy/(8704.*g),0.);vec2 b=borde(p+(r4.ra-.5)*1.1*g/re,n,(fig?1.25+.35*(1.-cer):1.15)*g*(.62+.76*r4.g));
      c=mix(c,c*c*vec3(.34,.26,.42)+vec3(.02,.012,.04),b.y*(1.-b.x)*(fig?.28+.57*cer:.72));c=mix(c,vec3(.040,.028,.075),b.x*(fig?1.:.95));
      vec3 bl=lee(tB,p,kB).rgb;c+=bl*.12*vec3(1.,.8,.5);
#ifdef EFECTOS
      /* líneas de velocidad durante el tiempo lento */if(lento>.01){vec2 r=(u-foco.xy)*vec2(re.x/re.y,1.);float a=atan(r.y,r.x),n=vn(vec2(a*34.,floor(ti*9.)*7.)),k=step(.62,n)*smoothstep(.56+.2*n,1.02,length(r));c=mix(c,vec3(lum(c))*vec3(1.,.93,.72),lento*.45);c=mix(c,vec3(.06,.04,.12),k*lento);}
      /* fuera de la cúpula: gris por todas partes, menos lo rojo, que son avisos, y un marco rojo de tinta que late */if(fuera>.01){float r=length((u-.5)*vec2(1.,.92)),k=smoothstep(.40,.64,r+.014*sin(ti*5.))*fuera;k=smoothstep(-.1,.1,k*.86-length(fract(mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(9.*g))-.5));c=mix(c,vec3(lum(c))*vec3(1.,.93,.95),.72*fuera*(1.-smoothstep(.18,.42,c.r-max(c.g,c.b))));c=mix(c,vec3(.80,.06,.09)*(.5+.5*lum(c)),k*.86);}
      /* golpe: estrella de tinta alrededor del impacto */if(gol.z>.01){vec2 r=(u-gol.xy)*vec2(re.x/re.y,1.);float l=length(r),a=atan(r.y,r.x),n=vn(vec2(a*9.+gol.x*50.,3.)),d=.05+.075*min(gol.z,1.1)*(.5+n),v=vn(vec2(a*17.+gol.y*90.,8.)),f=fwidth(v),k=smoothstep(.56-f,.56+f,v)*step(d*.75,l)*step(l,d*1.75)*step(id,.5);c=mix(c,mix(vec3(1.,.96,.7),vec3(.06,.04,.12),step(.5,fract(a*7.))),k*step(.12,gol.z));}
#endif
      /* el ambiente tiñe el escenario; a los personajes, solo un poco */c*=id>.5?mix(vec3(1.),tono,.35):tono;
#ifdef EFECTOS
      c=fin(c,vec3(1.3,.08,.1));
#else
      c*=1.-neg;
#endif
      sal=vec4(c,max(b.x,b.y));}`,
};

export { E_COMIC };
