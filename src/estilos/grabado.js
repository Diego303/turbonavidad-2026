/** Grabado antiguo a dos tintas: rayado que sigue las formas sobre papel envejecido, como una postal de Krampus. */

const E_GRAB = {
  id: 'grabado',
  nom: 'Grabado',
  frase: 'Plumilla y tinta roja sobre papel viejo',
  luz: {
    alto: '#8a8a8a',
    bajo: '#e8e8e8',
    niebla: '#d8d8d8',
    dens: 0.006,
    hc: '#ffffff',
    hs: '#8a8a8a',
    hi: 1.0,
    sol: '#ffffff',
    si: 3.4,
    dir: [-0.66, 0.6, 0.28],
    aurora: 0,
    estr: 0,
    disco: 0,
    puntos: 0.55,
    halos: 0.12,
    conos: 0,
    copo: '#241a14',
    copos: 0.75,
    copoG: 1.1,
    blanda: 0.8,
    vista: [0.7, 0.12, 0.6, 1.1],
  },
  um: { nie: '#f4f4f4', det: 0.35, rim: 0, satu: 1.2, alb: 1.5, bri: 0, surco: 1.8, bomb: 0.6, trama: 0 },
  mira: '#7a100a',
  silu: '#e02a18',
  siluK: 0.85,
  polvo: [0.86, 0.86, 0.86],
  humo: [0.35, 0.35, 0.35],
  pases: [
    `
    float raya(vec2 q,float a,float f,float w){float x=(q.x*cos(a)+q.y*sin(a))*f+(rv(q*2.2+a*9.)-.5)*.55;float d=abs(fract(x)-.5)*2.,aa=clamp(fwidth(x)*2.,.02,.9);float an=w*(.8+.5*rv(vec2(-q.x*sin(a)+q.y*cos(a),x)*vec2(3.,.6)));return smoothstep(an+aa,an-aa,d)*smoothstep(.0,.12,w);}
    void main(){vec2 p=ondaT(u);float g=max(1.,esc);vec3 c=C(p);float id=I(p),l=lum(c)*mix(.35,1.,pow(ao(p),1.4));vec3 w=W(p);vec4 nv=texture(tN,p);vec3 dx=dFdx(w),dy=dFdy(w),n=abs(normalize(cross(dx,dy)));vec2 q=n.y>.62?w.xz:(n.x>n.z?w.zy:w.xy);bool per=id>.5&&id<.9;
      float t=per?l*2.:(id<.3?l*2.9:l*1.35);float f=per?13.:7.;float z=clamp(1.-t*.95,0.,1.);float ti0=0.;
      if(id>.1&&id<.95){ti0=max(ti0,raya(q,.72,f,smoothstep(.22,.95,z)*.72));ti0=max(ti0,raya(q,-.62,f*1.06,smoothstep(.52,1.,z)*.62));ti0=max(ti0,raya(q,1.57,f*1.2,smoothstep(.72,1.,z)*.6));ti0=max(ti0,smoothstep(.90,.985,z)*.9);}
      if(id<.1){float y=u.y;ti0=raya(gl_FragCoord.xy/g/60.,1.57,7.,.12+.4*(1.-smoothstep(.0,.9,l)));}
      vec2 wo=(vec2(rv(gl_FragCoord.xy/g/18.),rv(gl_FragCoord.xy/g/18.+30.))-.5)*1.7*g/re;float b=borde(p+wo,1.05*g);ti0=max(ti0,b*(id<.1?.4:.96));
      /* plancha roja, un poco desregistrada */vec2 r=p+vec2(1.6,-1.1)*g/re;vec3 k=C(r);float m=max(k.r,max(k.g,k.b))+1e-3;float ir=I(r);float rojo=smoothstep(.18,.5,(k.r-max(k.g*.92,k.b))/m)*step(.05,k.r);if(ir>.9)rojo=smoothstep(.25,.6,(k.r-k.b)/m)*.85;rojo*=.82+.18*rv(gl_FragCoord.xy/g/2.);
      vec3 pa=mix(vec3(.80,.73,.60),vec3(.89,.83,.71),fbm(gl_FragCoord.xy/g/90.));pa*=.965+.07*fbm(gl_FragCoord.xy/g/2.4);float ma=fbm(gl_FragCoord.xy/g/210.+7.);pa=mix(pa,pa*vec3(.86,.76,.60),smoothstep(.52,.8,ma)*.7);pa*=mix(.70,1.,vin(.55,1.15));
      vec3 o=mix(pa,pa*vec3(.80,.17,.12),rojo*.93);o=mix(o,pa*vec3(.62,.78,.80),lento*.4*(1.-rojo));vec3 tin=vec3(.115,.075,.065);o=mix(o,tin,ti0*(.90+.10*rv(gl_FragCoord.xy/g)));sal=vec4(fin(o,vec3(.95,.1,.07)),1.);}`,
  ],
};

export { E_GRAB };
