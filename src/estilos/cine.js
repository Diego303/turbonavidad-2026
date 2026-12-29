/** Película nocturna: casi todo a oscuras, la luz manda, desenfoque de objetivo y grano. */

const E_CINE = {
  id: 'cine',
  nom: 'Cine negro',
  frase: 'Oscuridad, faroles y grano de película',
  luz: {
    alto: '#020307',
    bajo: '#07090d',
    niebla: '#0a1016',
    dens: 0.016,
    hc: '#24435a',
    hs: '#0a0a0c',
    hi: 0.85,
    sol: '#6fa6c4',
    si: 0.75,
    dir: [-0.55, 0.6, 0.2],
    aurora: 0,
    estr: 0.4,
    disco: 0.3,
    puntos: 3,
    halos: 1.5,
    conos: 2.6,
    copo: '#ffd9a8',
    copos: 0.8,
    blanda: 2.5,
    jug: 1,
    vista: [0.9, 0.62, 0.7, 0.34],
  },
  um: { nie: '#b9c3cf', rim: 1, rimC: '#3c7d92', satu: 0.75, alb: 0.9, bri: 0.6, ruSu: 0.6, bomb: 1.3 },
  polvo: [0.3, 0.27, 0.24],
  humo: [0.1, 0.1, 0.11],
  pases: [
    `void main(){vec2 p=ondaT(u);vec3 c=C(p)*mix(.12,1.,pow(ao(p),1.3))+texture(tB,p).rgb*.62;float n=fbm(W(p).xz*.22+ti*.12);c+=texture(tB,p).rgb*n*.35;float k=clamp((Z(p)-foco.z)/14.,-1.,1.);sal=vec4(c,k);}`,
    `void main(){vec4 a=texture(tP,u);float R0=9.*esc,w=1.;vec3 s=a.rgb;float ck=smoothstep(.3,1.2,abs(a.a)+pow(abs(u.y-foco.y)*1.5,3.)*.8);for(int i=1;i<30;i++){float f=sqrt(float(i)/30.),g=float(i)*2.39996;vec2 o=vec2(cos(g),sin(g))*f*R0/re;vec4 b=texture(tP,u+o*max(ck,.0));float q=smoothstep(.12,.9,abs(b.a))*.7+.3;s+=b.rgb*q*(1.+lum(b.rgb)*.4);w+=q*(1.+lum(b.rgb)*.4);}vec3 c=s/w;c=mix(c,lum(c)*vec3(.55,.95,1.2),lento*.6);c=aces(c*1.35);float l=lum(c);c=mix(c*mix(vec3(.62,.98,1.12),vec3(1.12,1.,.8),smoothstep(.04,.42,l)),c,.25);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.6);c*=mix(.32,1.,vin(.28,1.05));float g=h1(floor(gl_FragCoord.xy/max(1.,esc*1.2))+fract(ti)*91.)-.5;c+=g*.085*(1.-l*.7);sal=vec4(fin(c,vec3(1.1,.05,.03)),1.);}`,
  ],
};

export { E_CINE };
