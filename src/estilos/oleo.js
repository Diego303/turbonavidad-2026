/** Óleo: pinceladas que siguen la forma, pasta con relieve y tela debajo. */

const E_OLEO = {
  id: 'oleo',
  nom: 'Óleo',
  frase: 'Pincelada gorda, pasta y barniz',
  luz: {
    alto: '#16294f',
    bajo: '#c98a4a',
    niebla: '#4d668c',
    dens: 0.006,
    hc: '#7f9fd4',
    hs: '#6a4a5a',
    hi: 1.45,
    sol: '#ffc98a',
    si: 3.6,
    dir: [-0.6, 0.42, 0.5],
    aurora: 0,
    estr: 0.6,
    puntos: 1.8,
    halos: 0.9,
    conos: 0.6,
    copo: '#fff2dc',
    copos: 1,
    copoG: 2.4,
    vista: [0.8, 0.7, 1, 1],
  },
  um: { nie: '#dfe3ee', det: 0.7, rim: 0.7, rimC: '#c98a5a', satu: 1.55, alb: 1.5, bri: 0, surco: 1.5, bomb: 0.8, trama: 0 },
  polvo: [0.72, 0.74, 0.84],
  humo: [0.4, 0.38, 0.45],
  pases: [
    `/* Kuwahara girado según la dirección local de la imagen */
    vec3 T0(vec2 p){vec3 c=C(p)*mix(vec3(.30,.20,.34),vec3(1.),ao(p))+texture(tB,p).rgb*.42;return pow(aces(c*.74),vec3(.4545));}
    void main(){vec2 p=ondaT(u),e=2.2*max(1.,esc)/re;float g=max(1.,esc);float l1=lum(C(p+vec2(e.x,0.))),l2=lum(C(p-vec2(e.x,0.))),l3=lum(C(p+vec2(0.,e.y))),l4=lum(C(p-vec2(0.,e.y)));vec2 gr=vec2(l1-l2,l3-l4);float id=I(p);vec3 w=W(p);float an=length(gr)>.05?atan(gr.y,gr.x)+1.57:(rv(w.xz*.32+w.y*.2)*5.+.6);an+=(rv(gl_FragCoord.xy/g/15.)-.5)*1.1;float ca=cos(an),sa=sin(an);mat2 R0=mat2(ca,sa,-sa,ca);float me=1e9;vec3 r=vec3(0.);float tam=(id>.5&&id<.9)?.8:(id>.3&&id<.5)?1.15:1.8;
      for(int k=0;k<4;k++){vec2 s=vec2(k==0||k==3?1.:-1.,k<2?1.:-1.);vec3 m=vec3(0.);float v=0.;for(int i=0;i<4;i++)for(int j=0;j<3;j++){vec3 c=T0(p+R0*(vec2(float(i)*1.9,float(j)*1.15)*s)*tam*g/re);m+=c;v+=dot(c,c);}m/=12.;v=v/12.-dot(m,m);if(v<me){me=v;r=m;}}vec2 ce=gl_FragCoord.xy/g/34.;ce+=vec2(rv(ce*1.7),rv(ce*1.7+20.))*1.3;float a2=floor((rv(ce)*2.2+rv(w.xz*.12)*2.)*3.)/3.;sal=vec4(r,a2);}`,
    `float al(vec2 p,float an,float g){vec2 q=p*re/g;float ca=cos(an),sa=sin(an);vec2 r=vec2(q.x*ca+q.y*sa,-q.x*sa+q.y*ca);return lum(texture(tP,p).rgb)*.9+rv(r*vec2(.045,.62))*.26+rv(r*vec2(.03,.24)+9.)*.22;}
    void main(){float g=max(1.,esc);vec4 a=texture(tP,u);vec2 e=1.1*g/re;float an=a.a;float hx=al(u+vec2(e.x,0.),an,g)-al(u-vec2(e.x,0.),an,g),hy=al(u+vec2(0.,e.y),an,g)-al(u-vec2(0.,e.y),an,g);vec3 n=normalize(vec3(-hx*1.9,-hy*1.9,1.));vec3 L=normalize(vec3(-.55,.65,.75));float df=dot(n,L)/L.z,sp=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),46.);vec3 c=a.rgb;c=mix(c,vec3(lum(c))*vec3(.72,.86,1.25),lento*.5);c=sat(c,1.22);c*=mix(1.,df,.62);c+=sp*.10;vec2 t=gl_FragCoord.xy/g/1.7;c*=.955+.045*(sin(t.x*3.14)*sin(t.y*3.14)*.5+.5)*1.6;c*=mix(.52,1.,vin(.42,1.12));c=mix(c,c*vec3(1.05,.98,.84),.5);sal=vec4(fin(c,vec3(1.1,.12,.08)),1.);}`,
  ],
};

export { E_OLEO };
