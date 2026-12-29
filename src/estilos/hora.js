/** Base. Noche azul bajo la aurora: el aspecto de la maqueta «Hora helada», con oclusión y luz más ricas. */

const E_HORA = {
  id: 'hora',
  nom: 'Hora helada',
  frase: 'Noche azul, aurora y luces de feria',
  luz: {
    alto: '#050b1c',
    bajo: '#0f2a44',
    niebla: '#11283f',
    dens: 0.0075,
    hc: '#7f9cc8',
    hs: '#1c2638',
    hi: 1.15,
    sol: '#bcd8f4',
    si: 1.95,
    vista: [1, 0.95, 1, 0.72],
    dir: [-0.4, 0.7, 0.42],
    aurora: 1.2,
    puntos: 1.15,
    halos: 1,
    conos: 0.55,
  },
  um: { nie: '#b9c6dc', rim: 0.8 },
  siluK: 0.6,
  polvo: [0.42, 0.55, 0.78],
  pases: [
    `void main(){vec2 p=ondaT(u),d=p-.5;float ca=.0012+lento*.0035+dano*.006;vec3 c=vec3(C(p+d*ca).r,C(p).g,C(p-d*ca).b);float o=ao(p);c*=mix(vec3(.18,.24,.42),vec3(1.),o);c+=texture(tB,p).rgb*.5;c=mix(c,lum(c)*vec3(.62,.95,1.45),lento*.5);c=aces(c*1.02);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.45);c=sat(c,.88);c*=mix(.62,1.,vin(.4,1.15));c+=(h1(gl_FragCoord.xy+ti)-.5)*.018;sal=vec4(fin(c,vec3(1.2,.1,.08)),1.);}`,
  ],
};

export { E_HORA };
