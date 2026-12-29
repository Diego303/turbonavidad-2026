/** Hielo negro y neón: el suelo refleja la escena y cada bando tiene su color. */

const E_NEON = {
  id: 'neon',
  nom: 'Hielo neón',
  frase: 'Suelo de espejo y tubos encendidos',
  luz: {
    alto: '#04010f',
    bajo: '#1a0838',
    niebla: '#12082a',
    dens: 0.012,
    hc: '#4a3aa0',
    hs: '#2a0c3c',
    hi: 0.95,
    sol: '#5f7dff',
    si: 0.9,
    dir: [-0.4, 0.7, 0.42],
    aurora: 1.6,
    estr: 1,
    puntos: 2.2,
    halos: 1.3,
    conos: 1.1,
    copo: '#8fdcff',
    copos: 0.7,
    jug: 0.5,
    vista: [1.1, 0.1, 6, 0.3],
  },
  um: { nie: '#8f9cd8', osc: 1, det: 0.3, rim: 1.5, rimC: '#4a5cff', satu: 0.9, alb: 0.55, bri: 1.6, bomb: 1.7, trama: 0 },
  silu: '#ff2f8e',
  polvo: [0.3, 0.35, 0.8],
  humo: [0.12, 0.08, 0.24],
  pases: [
    `void main(){vec2 p=ondaT(u);float id=I(p),g=max(1.,esc);vec3 c=C(p)*mix(.25,1.,ao(p));
      if(id>.1&&id<.3){vec3 w=W(p),vd=normalize(w-W(vec2(p.x,p.y))+1e-5);vec4 n0=iVP*vec4(p*2.-1.,-1.,1.);vec3 o=n0.xyz/n0.w;vd=normalize(w-o);vec2 q=w.xz*3.;vec3 n=normalize(vec3((rv(q)-rv(q+7.))*.05,1.,(rv(q+3.)-rv(q+11.))*.05));vec3 r=reflect(vd,n);float s=.35+h1(gl_FragCoord.xy)*.3,hit=0.;vec2 hp=p;for(int i=0;i<22;i++){vec3 x=w+r*s;vec4 k=VP*vec4(x,1.);vec2 t=k.xy/k.w*.5+.5;if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)break;float z=Z(t),kz=k.w;if(z<kz-.05&&kz-z<1.6+s*.2&&I(t)>.3){hit=1.;hp=t;break;}s*=1.24;}
        float f=.16+.84*pow(1.-max(0.,-vd.y),2.2);vec3 rf=vec3(0.);if(hit>.5){for(int i=-2;i<3;i++)rf+=min(C(hp+vec2(float(i)*1.6*g*(1.+s*.3),0.)/re),vec3(6.));rf/=5.;rf*=1.-smoothstep(5.,16.,s);}else rf=texture(tB,vec2(p.x,min(1.,p.y+.10))).rgb*.35;c=c*.8+rf*f*1.35;}
      sal=vec4(c,1.);}`,
    `void main(){float g=max(1.,esc);vec2 p=ondaT(u);float ca=.0016+lento*.006+dano*.01;vec2 d=(p-.5)*ca;vec3 c=vec3(texture(tP,u+d).r,texture(tP,u).g,texture(tP,u-d).b);float id=I(p),b=borde(p,1.1*g),b2=borde(p,3.2*g);float al=W(p).y;vec3 k=es(id,.6)?vec3(3.2,.18,1.1):es(id,.8)?vec3(.25,3.2,2.2):es(id,.4)?mix(vec3(.25,.45,2.3),vec3(1.4,.2,2.4),smoothstep(0.,6.,al)):vec3(.10,.22,.7);float in2=es(id,.6)||es(id,.8)?1.:.55;c+=k*(b*.85+b2*.12)*in2*exp(-max(0.,Z(p)-foco.z)*.03);c+=texture(tB,p).rgb*.72;c=mix(c,vec3(lum(c))*vec3(.35,1.3,1.6),lento*.45);c=aces(c*1.05);c=pow(c,vec3(.4545));c=sat(c,1.15);c*=mix(.5,1.,vin(.38,1.1));c*=1.-.05*step(.5,fract(gl_FragCoord.y/(3.*g)));sal=vec4(fin(c,vec3(1.4,.05,.4)),1.);}`,
  ],
};

export { E_NEON };
