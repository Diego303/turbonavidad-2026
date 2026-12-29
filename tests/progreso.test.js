/** Lo que hace distinta cada partida: contrapartidas, parejas, caminos, galletas y reto. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';

const datos = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)) },
});
const { Partida } = await import('../src/juego/partida.js');
const { nivel, NIVELES } = await import('../src/juego/niveles.js');
const { MEJORAS, PAREJAS, completa, junto } = await import('../src/juego/mejoras.js');
const { RUTAS, cruce, retoDe } = await import('../src/juego/rutas.js');
const { DESPENSA, apuntaReto, despensa, premio, suma, toca } = await import('../src/juego/despensa.js');
const { GORROS } = await import('../src/actores/trajes.js');
const { CIERRE, TONO, frase } = await import('../src/juego/guion.js');
const { mem } = await import('../src/nucleo/util.js');
const { guarda, recupera } = await import('../src/juego/guardado.js');
const con = (mej, ruta) => {
  const j = new Partida(nivel(1, 41, RUTAS[ruta]), { niv: 1, mej, sem: 41 });
  j.monta();
  return j;
};
const F = new Vector3(0, 0, -1);

test('las mejoras con contrapartida dan una cosa y quitan otra', () => {
  const a = con({}),
    b = con({ cristal: 1, prisa: 1, abrigo: 1, barco: 1 });
  assert.equal(b.bastM, a.bastM - 1);
  assert.equal(b.hpM, a.hpM + 2);
  assert.equal(b.jug.ltM, a.jug.ltM - 1);
  assert.equal(b.gancho.al, a.gancho.al + 6);
  b.ataca(new Vector3(0, 1, 0), F.clone());
  assert.equal(b.balas[0].per, 2);
  for (const [k, q] of Object.entries(MEJORAS)) assert.equal(!!q.pero, /pero|También/.test(q.d), k);
});

test('las parejas se avisan al completarlas y cambian lo que hacen', () => {
  for (const [id, q] of Object.entries(PAREJAS)) {
    const [x, y] = q.de;
    assert.ok(MEJORAS[x] && MEJORAS[y]);
    assert.equal(completa({ [x]: 1 }, y), q);
    assert.equal(completa({}, y), undefined);
    assert.ok(junto({ [x]: 1, [y]: 1 }, id) && !junto({ [x]: 1 }, id));
  }
  const j = con({ plomo: 1, pata: 1 });
  const [m, o] = j.malos.filter((e) => e.tipo !== 'vigia' && e.hp === 1);
  j.w.cols.forEach((c) => (c.no = true));
  m.b.p.copy(j.jug.b.p).z -= 1.5;
  o.b.p.copy(m.b.p).x += 1.8;
  o.b.p.z -= 2;
  m.atur = 1;
  j.pataH = new Set();
  j.pataHaz(F.clone());
  assert.ok(m.ko && o.ko, 'el yunque tumba al de al lado');
});

test('los dos caminos son distintos, salen siempre los mismos y cambian el nivel', () => {
  for (let niv = 1; niv < NIVELES.length; niv++) {
    const l = cruce({ sem: 5, niv });
    assert.deepEqual(l, cruce({ sem: 5, niv }));
    assert.notEqual(l[0], l[1]);
  }
  const n = nivel(4, 1);
  assert.equal(nivel(4, 1, RUTAS.mayor).enemigos, n.enemigos + 3);
  assert.ok(nivel(4, 1, RUTAS.tiro).cad < n.cad);
  assert.equal(con({}, 'puente').bastM, 2);
  guarda({ niv: 3, sem: 1, mej: {}, ruta: 'hielo', pag: 3 }, 3);
  const q = recupera();
  assert.ok(q.pend === 3 && q.run.ruta === 'hielo' && q.run.pag === 3);
});

test('despensa: se compra una vez, se pone y se quita, y aguanta datos estropeados', () => {
  assert.equal(toca('copa'), false);
  suma(20);
  assert.ok(toca('copa'));
  assert.deepEqual([despensa().g, despensa().gorro], [20 - DESPENSA.copa.p, 'copa']);
  toca('copa');
  assert.equal(despensa().gorro, null);
  assert.equal(despensa().g, 20 - DESPENSA.copa.p);
  for (const k in DESPENSA) if (DESPENSA[k].t === 'gorro') assert.ok(GORROS[k], k);
  for (const q of ['x', 4, { g: -3, tiene: 'no' }, { g: 1.5, tiene: ['toString'], gorro: 'turron' }]) {
    mem.set('desp', q);
    assert.deepEqual([despensa().g, despensa().tiene, despensa().gorro], [0, [], null]);
  }
  assert.ok(premio('S', 0, RUTAS.tiro) > premio('C', 3));
});

test('reto: el mismo para todos ese día, distinto al siguiente, y solo paga una vez', () => {
  const a = retoDe(new Date(2026, 11, 24)),
    b = retoDe(new Date(2026, 11, 24, 23)),
    c = retoDe(new Date(2026, 11, 25));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.sem, c.sem);
  for (let d = 1; d < 29; d++) {
    const q = retoDe(new Date(2027, 0, d));
    assert.ok(NIVELES[q.niv - 1] && q.niv > 1 && RUTAS[q.ruta] && Object.keys(q.mej).length);
  }
  assert.equal(apuntaReto(a.reto, 50).galletas, 3);
  const otra = apuntaReto(a.reto, 60);
  assert.deepEqual([otra.galletas, otra.nueva, otra.mejor], [0, false, 50]);
  assert.ok(apuntaReto(a.reto, 40).nueva);
});

test('la historia se entiende sin leer nada fuera: cada nivel tiene conversación y cierre, y Krampus no vuelve a ser la Voz', () => {
  assert.equal(CIERRE.length, NIVELES.length);
  NIVELES.forEach((n, i) => {
    assert.ok(n.voz?.length >= 2, `el nivel ${i + 1} empieza sin decir nada`);
    const l = [frase(i + 1, true, 0), ...[0, 1, 2, 3, 4, 5].map((b) => frase(i + 1, false, b)), ...(i > 7 ? n.voz : [])];
    for (const [q, s] of l) {
      assert.ok(TONO[q] && s);
      if (i >= 7) assert.notEqual(q, 'Voz', `nivel ${i + 1}`);
    }
  });
});
