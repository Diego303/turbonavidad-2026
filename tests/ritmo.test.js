import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALIDAD, RITMO, Ritmo } from '../src/nucleo/ritmo.js';
import { clasifica, pasos } from '../src/nucleo/grafica.js';

/**
 * Juega `s` segundos en un equipo cuya gráfica tarda `fijo + pixel × escala²` y cuyo procesador tarda `cpu`, en una pantalla de `hz`.
 * `ve`: el navegador deja cronometrar la gráfica. `vaga`: lo que tarda como poco, porque baja de marcha si va desahogada. `otros`: lo que se lleva de ella el escritorio, que no sale en el cronómetro. Devuelve cuántas veces ha cambiado la escala y cuántos fotogramas han llegado tarde al final.
 */
const juega = (r, s, { fijo = 2, pixel = 8, cpu = 3, hz = 60, ve = true, otros = 0, pico = 0, vaga = 0 } = {}) => {
  const T = 1000 / hz;
  let cambios = 0,
    tarde = 0,
    n = 0;
  let i = 0;
  for (; i < 24; i++) r.refresco(T);
  for (let t = 0; t < s * 1000;) {
    const g = Math.max(vaga, fijo + pixel * r.escala ** 2);
    let ms = 0;
    /* `pico`: uno de cada tantos fotogramas le cuesta el doble al procesador */
    const cp = pico && i++ % pico === 0 ? cpu * 2 : cpu;
    /* el refresco siguiente a que acabe lo más lento de los dos, y que toque */
    do ms += T;
    while (ms < Math.max(g + otros, cp) - 1e-6 || !r.toca(ms));
    t += ms;
    if (t > s * 500) {
      n++;
      if (ms > T * r.cada + 1) tarde++;
    }
    if (r.mira(ms, ve ? g : 0, cp)) cambios++;
  }
  return { cambios, tarde: tarde / n };
};

test('un equipo justo baja la imagen lo que hace falta y llega siempre a tiempo', () => {
  for (const ve of [true, false]) {
    const r = new Ritmo();
    const q = juega(r, 20, { fijo: 3, pixel: 22, ve });
    assert.ok(q.tarde < 0.12, `tarde el ${(q.tarde * 100) | 0} %, a ${r.escala}`);
    assert.ok(r.escala > 0.6 && r.escala < 0.85, `se queda en ${r.escala}`);
  }
});

test('si el escritorio se lleva parte de la gráfica, aprende a dejarle sitio y no vuelve a tropezar cada rato', () => {
  const r = new Ritmo(1, 'auto', 1),
    q = { fijo: 3, pixel: 12, hz: 144, otros: 4.2 };
  juega(r, 20, q);
  const fin = juega(r, 120, q);
  assert.ok(fin.tarde < 0.03, `tarde el ${(fin.tarde * 100).toFixed(1)} %`);
  assert.ok(r.techo < RITMO.quiere && r.escala > 0.6, `techo ${r.techo}, escala ${r.escala}`);
});

test('si bajar la imagen no acelera la gráfica, no se pierde nitidez a cambio de nada', () => {
  /* una integrada en una pantalla de 144: por debajo de 11 ms no baja, y de vez en cuando se escapa un fotograma a cualquier escala */
  const r = new Ritmo();
  juega(r, 20, { fijo: 3, pixel: 11.5, hz: 144, cpu: 7.4, pico: 7, vaga: 11 });
  let s = 0;
  for (let i = 0; i < 20; i++) {
    juega(r, 3, { fijo: 3, pixel: 11.5, hz: 144, cpu: 7.4, pico: 7, vaga: 11 });
    s += r.escala / 20;
  }
  assert.ok(s > 0.7, `se queda en ${s.toFixed(2)}`);
});

test('en la máxima, si no se llega al compás, se dibuja en cuanto se puede', () => {
  const r = new Ritmo(1, 'alta');
  juega(r, 6, { fijo: 3, pixel: 11, hz: 144 });
  assert.ok(r.suelto && r.escala === 1);
  assert.ok(r.toca(1000 / 144), 'no espera al siguiente');
  juega(r, 6, { fijo: 2, pixel: 7, hz: 144 });
  assert.ok(!r.suelto && !r.toca(1000 / 144), 'y si afloja, vuelve a su paso');
});

test('si sobra equipo, la imagen vuelve a estar entera', () => {
  for (const ve of [true, false]) {
    const r = new Ritmo(0.5);
    juega(r, 40, { fijo: 2, pixel: 5, ve });
    assert.equal(r.escala, 1);
  }
});

test('si lo que va justo es el procesador, no se pierde nitidez', () => {
  const r = new Ritmo();
  juega(r, 20, { fijo: 2, pixel: 6, cpu: 24 });
  assert.equal(r.escala, 1);
});

test('en una pantalla rápida, una gráfica justa va a un compás fijo y una buena, a todo', () => {
  const a = new Ritmo(),
    b = new Ritmo(1, 'auto', 1.5);
  const q = juega(a, 30, { fijo: 3, pixel: 10.5, hz: 144 });
  assert.equal(a.cada, 2, 'a 72 por segundo');
  assert.ok(q.tarde < 0.05 && a.escala > 0.9);
  juega(b, 30, { fijo: 0.6, pixel: 2, hz: 144 });
  assert.equal(b.cada, 1, 'a 144');
  assert.ok(b.escala > 1.1, 'y con lo que sobra, la línea más fina');
});

test('con una gráfica de sobra y el procesador justo, no se queda a la mitad de fotogramas', () => {
  const r = new Ritmo(1, 'auto', 1.5),
    q = { fijo: 0.8, pixel: 1.6, hz: 144 };
  juega(r, 10, { ...q, cpu: 3 });
  /* combate lleno: seis milisegundos y pico de media, y uno de cada diez no llega */
  const a = juega(r, 40, { ...q, cpu: 6.4, pico: 10 });
  assert.equal(r.cada, 1, 'sigue a 144');
  assert.ok(a.tarde < 0.15, `tarde el ${(a.tarde * 100) | 0} %`);
  /* si de verdad no llega, al compás fijo; y cuando afloja, vuelve */
  juega(r, 20, { ...q, cpu: 9 });
  assert.equal(r.cada, 2, 'a 72');
  juega(r, 60, { ...q, cpu: 5.5 });
  assert.equal(r.cada, 1, 'otra vez a 144');
});

test('lo que tarda la pantalla se mide solo, y se nota si se cambia de pantalla', () => {
  const r = new Ritmo();
  for (let i = 0; i < 24; i++) r.refresco(i % 6 ? 6.94 : 30);
  assert.ok(Math.abs(r.T - 6.94) < 0.01);
  for (let i = 0; i < 48; i++) r.refresco(13.9);
  assert.ok(Math.abs(r.T - 6.94) < 0.01, 'jugando puede ser la gráfica, que no ha acabado');
  for (let i = 0; i < 24; i++) r.refresco(16.67, true);
  assert.ok(Math.abs(r.T - 16.67) < 0.01 && r.cada === 1);
});

test('los tirones de una carga no bajan la imagen', () => {
  const r = new Ritmo();
  for (let i = 0; i < 24; i++) r.refresco(1000 / 60);
  for (let i = 0; i < 400; i++) r.mira(i % 40 < 3 ? 180 : 16.7, 9, 4);
  r.mira(4000, 9, 4);
  assert.equal(r.escala, 1);
});

test('no se pasa la partida cambiando', () => {
  for (const ve of [true, false]) {
    const r = new Ritmo();
    juega(r, 20, { fijo: 4, pixel: 18, ve });
    assert.ok(juega(r, 120, { fijo: 4, pixel: 18, ve }).cambios < 50);
  }
});

test('cada ajuste de calidad se queda en lo suyo', () => {
  const alta = new Ritmo(0.6, 'alta'),
    baja = new Ritmo(1, 'baja');
  juega(alta, 20, { fijo: 4, pixel: 40 });
  assert.ok(alta.escala === 1 && !alta.ligera, 'la máxima no baja aunque vaya lenta');
  assert.ok(baja.escala === CALIDAD.baja[1] && baja.ligera);
  juega(baja, 60, { fijo: 1, pixel: 2 });
  assert.equal(baja.escala, CALIDAD.baja[1], 'la ligera no sube por mucho que sobre');
  assert.ok(baja.limita('alta') && baja.escala === 1);
  assert.ok(RITMO.suelo < RITMO.quiere && RITMO.quiere < RITMO.cima);
});

test('se reconoce la gráfica por lo que dice el navegador', () => {
  const l = {
    'ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)': ['Intel UHD Graphics', 'integrada'],
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Laptop GPU (0x00002520) Direct3D11 vs_5_0 ps_5_0, D3D11)': [
      'NVIDIA GeForce RTX 3060 Laptop GPU',
      'dedicada',
    ],
    'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)': ['AMD Radeon Graphics', 'integrada'],
    'ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)': ['AMD Radeon RX 6700 XT', 'dedicada'],
    'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)': ['Apple M2', ''],
    'ANGLE (Intel, Intel(R) HD Graphics Direct3D11 vs_5_0 ps_5_0), or similar': ['Intel HD Graphics', 'integrada'],
    'NVIDIA GeForce GTX 1650/PCIe/SSE2': ['NVIDIA GeForce GTX 1650', 'dedicada'],
    'Google SwiftShader': ['Google SwiftShader', 'ninguna'],
    'Apple GPU': ['Apple GPU', ''],
  };
  for (const [s, [n, clase]] of Object.entries(l)) assert.deepEqual(clasifica(s), { n, clase }, s);
  assert.equal(clasifica().n, '');
  assert.match(pasos('Mozilla/5.0 (Windows NT 10.0) Chrome/159.0 Edg/159.0')[1], /Microsoft Edge/);
});
