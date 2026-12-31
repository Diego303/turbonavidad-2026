/** Tebeo impreso: tinta gruesa, sombras planas en dos tonos y trama de puntos. */

const E_COMIC = {
  id: 'comic',
  nom: 'Tebeo',
  frase: 'Tinta gruesa, trama y golpes de color',
  mira: '#c4161f',
  miraK: 3.4, // la mira se pinta como luz: este brillo compensa el tono que le da el pase
  gordo: 1.12,
  cabeza: 1.16,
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
    dir: [-0.62, 0.62, 0.3],
    aurora: 0,
    estr: 0,
    puntos: 0.7,
    halos: 0.25,
    conos: 0,
    copo: '#ffffff',
    copos: 0.9,
    copoG: 1.4,
    blanda: 0.4,
    vista: [0.75, 0.75, 1, 1.25],
  },
  /** Suelo de nieve: sombra, media luz y luz. Un mapa puede traer otro, y un segundo suelo a manchas (`amb.suelo`). */
  suelo: ['#7092e2', '#d6e8ff', '#ffffff'],
  um: { nie: '#f6fbff', satu: 1.5, alb: 1.7, surco: 1.3, bomb: 0.55 },
  polvo: [0.95, 0.97, 1],
  humo: [0.75, 0.8, 0.92],
  pase: `
    /* personajes: la luz se corta en escalones, pero cada color guarda su valor. El negro es negro y el blanco, papel */
    vec3 figura(vec3 c,float o){float l=lum(c)+1e-3,v=(1.-exp(-l*mix(.75,1.,o)*4.2))*5.,q=max((floor(v)+smoothstep(.40,.60,fract(v)))/5.,.045);vec3 r=sat(c/l,.66)*q*mix(vec3(.86,.80,1.16),vec3(1.02,1.,.95),smoothstep(.1,.6,q));float m=max(r.r,max(r.g,r.b));return m>1.?mix(r/m,vec3(1.),min(.35,(m-1.)*.12)):r;}
    vec3 plano(vec2 p){vec3 c=C(p);float l=lum(c)+1e-3;vec3 k=c/l;float id=I(p);bool per=id>.5&&id<.9;if(per)return figura(c,ao(p));bool ni=id>.1&&id<.3;float ma=clamp((.2-id)*12.5,0.,1.);bool ob=id>.24;float t=l*mix(.55,1.,ao(p));float s=smoothstep(.27,.30,t),m=smoothstep(.62,.66,t);vec3 kn=mix(vec3(1.),k,.42);vec3 so=ni?(ob?vec3(.36,.50,.86):mix(sue[0],sue[3],ma)):sat(k,.34)*vec3(.20,.18,.27),me=ni?(ob?vec3(.80,.89,1.):mix(sue[1],sue[4],ma))*mix(vec3(1.),kn,.6):sat(k,1.25)*vec3(.50,.47,.50),al=ni?min(vec3(1.),(ob?vec3(1.):mix(sue[2],sue[5],ma))*kn/max(kn.r,max(kn.g,kn.b))*1.04):sat(k,1.15)*vec3(.86,.81,.74);if(ni){m=smoothstep(.92,.98,t+(fbm(W(p).xz*.5)-.5)*.5);}vec3 r=mix(so,me,s);r=mix(r,al,m);if(id>.9)r=min(sat(c,1.1)*.42,vec3(1.));if(id<.1)r=pow(min(c,vec3(1.)),vec3(.6));return clamp(r,vec3(0.),vec3(1.));}
    void main(){vec2 p=ondaT(u);float g=max(1.,esc);vec2 wo=(v4(gl_FragCoord.xy/g/26.).ra-.5)*1.6*g/re;vec3 c=plano(p);if(borr>.02){vec2 dv=vec2(sin(ti*1.1),cos(ti*.8)*.6)*.022*borr;c=mix(c,plano(p+dv),.42*min(1.,borr*2.));c=mix(c,c*vec3(1.08,1.,.72)+vec3(.05,.03,0.),borr*.5);}float l=lum(C(p))*mix(.5,1.,ao(p)),id=I(p);
      /* trama a 45 grados en la media sombra */vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(4.6*g);float d=length(fract(q)-.5),t=smoothstep(.62,.18,l)*.62;float pt=smoothstep(t+.08,t-.08,d);if(id>.1&&id<.9)c=mix(c,c*(id<.3?sue[6]:vec3(.45,.42,.62)),pt*step(.2,l)*.75);
      float b=borde(p+wo*.7,1.35*g);float gz=(id>.5&&id<.9)?1.:.92;c=mix(c,vec3(.055,.04,.10),b*gz);
      vec3 bl=texture(tB,p).rgb;c+=bl*.12*vec3(1.,.8,.5);
      /* líneas de velocidad durante el tiempo lento */if(lento>.01){vec2 r=(u-foco.xy)*vec2(re.x/re.y,1.);float a=atan(r.y,r.x),n=vn(vec2(a*34.,floor(ti*9.)*7.)),k=step(.62,n)*smoothstep(.36+.2*n,.95,length(r));c=mix(c,vec3(lum(c))*vec3(1.,.93,.72),lento*.45);c=mix(c,vec3(.06,.04,.12),k*lento);}
      /* fuera de la cúpula: gris por todas partes, menos lo rojo, que son avisos, y un marco rojo de tinta que late */if(fuera>.01){float r=length((u-.5)*vec2(1.,.92)),k=smoothstep(.40,.66,r+.018*sin(ti*5.)+.05*(vn(gl_FragCoord.xy/(26.*g))-.5))*fuera;c=mix(c,vec3(lum(c))*vec3(1.,.93,.95),.72*fuera*(1.-smoothstep(.18,.42,c.r-max(c.g,c.b))));c=mix(c,vec3(.80,.06,.09)*(.45+.55*lum(c)),k*.8);}
      /* golpe: estrella de tinta alrededor del impacto */if(gol.z>.01){vec2 r=(u-gol.xy)*vec2(re.x/re.y,1.);float l=length(r),a=atan(r.y,r.x),n=vn(vec2(a*9.+gol.x*50.,3.)),d=.05+.09*gol.z*(.5+n),k=step(.56,vn(vec2(a*17.+gol.y*90.,8.)))*step(d*.75,l)*step(l,d*1.9);c=mix(c,mix(vec3(1.,.96,.7),vec3(.06,.04,.12),step(.5,fract(a*7.))),k*step(.12,gol.z));}
      /* el ambiente tiñe el escenario; a los personajes, solo un poco */c*=(.985+.03*vn(gl_FragCoord.xy/1.7))*(id>.5?mix(vec3(1.),tono,.35):tono);sal=vec4(fin(pow(max(c,vec3(0.)),vec3(.80)),vec3(1.3,.08,.1)),1.);}`,
};

export { E_COMIC };
