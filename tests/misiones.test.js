import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { olvida } from '../src/nucleo/entrada.js';
import { conSemilla, monta, palanca } from './ayuda.js';

const DT = 1 / 120;
const F = new Vector3(0, 0, -1);
/** Avanza `s` segundos; `f` se llama en cada paso. Cardo no puede caer. */
const anda = (j, s, f) => {
  j.vivo = true;
  for (let i = 0; i < s / DT && !j.fin; i++) {
    j.inv = 9;
    f?.();
    j.paso(DT);
  }
};
/* sin dibujar, los cuerpos no avanzan: uno lanzado ('boom', 'patada') se quedaría en el aire derribando a quien pase */
const tumba = (m) => {
  m.hp = 1;
  m.cae(F.clone(), 5, 2, 'fuego');
};

test('vecinos: si nadie la defiende la casa cae; si aguanta un minuto, amanece', () => {
  const a = monta(3, 41);
  anda(a, 70);
  assert.equal(a.fin, 'mal');
  assert.ok(a.motivo);
  const b = monta(3, 41);
  anda(b, 62, () => b.malos.forEach((m) => !m.ko && m.b.p.length() < 12 && tumba(m)));
  assert.equal(b.fin, 'bien');
  assert.ok(b.casa.hp > 0);
});

test('cazador: tres oleadas que van a por ti, y se gana al tumbar a todas', () => {
  const j = monta(9, 41);
  let v = 0;
  anda(j, 120, () => {
    v = Math.max(v, j.ol.i + 1);
    for (const m of j.malos) if (!m.ko && m.tipo !== 'vigia' && m.t > 1) (assert.equal(m.est, 'caza'), tumba(m));
  });
  assert.equal(v, 3);
  assert.equal(j.fin, 'bien');
  assert.equal(j.malos.filter((m) => m.tipo !== 'vigia').length, j.def.enemigos);
});

test('correo: las sacas vienen con el gancho y, si se acaba el tiempo, las queman', () => {
  const j = monta(4, 41),
    p = j.jug.b.p,
    s = j.sueltos.filter((q) => q.tipo === 'saca');
  j.malos.forEach(tumba);
  j.sueltos.forEach((q) => q.tipo !== 'saca' && (q.no = true));
  j.w.cols.forEach((c) => (c.no = true));
  j.vivo = true;
  s[0].p.set(p.x, j.w.h(p.x, p.z - 8), p.z - 8);
  assert.ok(j.gancho.lanza(new Vector3(p.x, p.y + 1, p.z), F));
  anda(j, 1.2);
  assert.equal(j.obj[0].v, 1);
  for (const q of s.slice(1)) q.coge();
  assert.ok(j.obj[0].h && j.sal.on);
  const k = monta(4, 41);
  k.malos.forEach(tumba);
  anda(k, 91);
  assert.equal(k.fin, 'mal');
});

test('farolas: se apagan solas y hay que tener las cinco a la vez', () => {
  const j = monta(11, 41);
  j.malos.forEach(tumba);
  j.vivo = true;
  j.faros.slice(0, 4).forEach((f) => f.golpe(F));
  assert.equal(j.obj[0].v, 4);
  anda(j, 61);
  assert.equal(j.obj[0].v, 0);
  assert.ok(j.faros.every((f) => f.viva));
  j.faros.forEach((f) => f.golpe(F));
  assert.ok(j.obj[0].h && j.sal.on);
  anda(j, 61);
  assert.ok(j.obj[0].h, 'una vez encendidas, ya no se pierde');
});

test('a oscuras y con ventisca los guardias ven menos', () => {
  assert.ok(monta(6, 41).vistaK < 1);
  const j = monta(12, 41);
  assert.ok(j.vistaK < 1 && j.ruidos);
});

/* ── niveles a mano ── */
/**
 * Juega siguiendo la flecha y solo andando: ni gancho, ni finta, ni tiempo lento. A quien sale en el camino lo tumba al
 * llegar a su altura, y golpea lo que toque romper. Devuelve por dónde ha pasado y cuánto ha tardado.
 */
const sigue = (j, tope, f, sem = 5) => {
  const p = j.jug.b.p,
    r = { t: 0, abre: [], caida: 0 };
  let y = p.y,
    choca = 0,
    rodea = 0;
  olvida();
  const cada = () => {
    r.t += DT;
    let g = j.mis.guia(j)?.[0];
    /* con un cajón delante, medio segundo hacia el centro del tramo y otra vez: es lo que hace cualquiera */
    choca = j.jug.b.pared ? choca + DT : 0;
    const c = j.tramos.find((q) => Math.abs(p.x - q.x) < q.hx && Math.abs(p.z - q.z) < q.hz && Math.abs(p.y - q.y1) < 0.5);
    if (choca > 0.5) [rodea, choca] = [0.5, 0];
    if ((rodea -= DT) > 0 && c) g = c;
    g ? palanca(j, g.x, g.z) : palanca(j);
    for (const m of j.malos) if (!m.ko && Math.abs(m.b.p.y - p.y) < 1 && m.b.p.distanceTo(p) < 3) tumba(m);
    for (const v of j.vivos) if (v.viva && v.p.distanceTo(p) < v.r + 1.6) v.golpe(F);
    j.pasos.forEach((q, i) => q.on && !r.abre.includes(i) && r.abre.push(i));
    r.caida = Math.max(r.caida, y - p.y);
    y = Math.max(y, p.y);
    f?.();
  };
  conSemilla(sem, () => anda(j, tope, cada));
  palanca(j);
  return r;
};

test('torre: se sube andando, siguiendo la flecha, y cada altura se abre al vaciarla', () => {
  for (const sem of [41, 7, 1234, 99]) {
    const j = monta(8, sem),
      n = j.malos.length;
    assert.ok(!j.anclas, 'no queda nada a lo que subir con la cuerda');
    const r = sigue(j, 90);
    assert.equal(j.fin, 'bien', `semilla ${sem}: a los 90 s sigue en ${j.jug.b.p.toArray().map((v) => v.toFixed(1))}`);
    assert.ok(j.jug.b.p.y > 11, `acaba a ${j.jug.b.p.y}`);
    assert.deepEqual(r.abre, [0, 1, 2]);
    assert.ok(r.caida < 0.7, `se ha caído ${r.caida} m`);
    assert.equal(j.malos.length, n + 6, 'han saltado las tres segundas tandas');
    assert.ok(
      j.malos.slice(n).every((m) => m.b.p.y > 2),
      'la segunda tanda cae en su sitio',
    );
  }
});

test('torre: con gente en pie, la barrera no deja pasar; las barandillas paran al que anda', () => {
  const j = monta(8, 41),
    p = j.jug.b.p;
  j.malos.forEach((m) => (m.piensa = () => {}));
  j.tramos.forEach((c, i) => {
    p.set(c.x, c.y1, c.z);
    j.jug.b.v.set(0, 0, 0);
    for (const m of j.malos) if (m.plat === c.lim) m.b.p.set(c.x, c.y1, c.z);
    /* en las ocho direcciones y sin soltar la palanca, nadie sale por donde no debe */
    for (let k = 0; k < 8; k++) {
      p.set(c.x, c.y1, c.z);
      anda(j, 1.4, () => palanca(j, c.x + Math.sin(k * 0.785) * 40, c.z + Math.cos(k * 0.785) * 40));
      assert.ok(p.y > c.y1 - 2.2, `altura ${i}, rumbo ${k}: cae a ${p.y}`);
    }
    if (j.pasos[i]) {
      const q = j.pasos[i].p,
        s = Math.sign(q.x);
      p.set(q.x + s * 2, c.y1, q.z);
      anda(j, 1.5, () => palanca(j, q.x - s * 9, q.z));
      assert.ok((p.x - q.x) * s > 0, `altura ${i}: se cruza la barrera cerrada`);
    }
  });
  palanca(j);
});

test('torre: ni las patadas ni las explosiones pasan de una altura a otra', () => {
  const j = monta(8, 41),
    p = j.jug.b.p,
    [a, , c] = j.tramos,
    en = (q) => j.malos.filter((m) => !m.ko && Math.abs(m.b.p.y - q.y1) < 0.5).length,
    n = en(c);
  assert.ok(n > 0);
  p.set(a.x, a.y1, a.z);
  j.vivo = true;
  for (const f of [F, F.clone().negate(), new Vector3(1, 0, 0), new Vector3(-1, 0, 0)]) {
    j.pataH = new Set();
    j.pataHaz(f);
  }
  assert.ok(!j.vivos[0].viva, 'la de su altura sí se rompe');
  assert.ok(j.vivos[2].viva);
  /* una bomba contra el techo revienta debajo */
  j.explota({ p: new Vector3(c.x, c.y1 - 0.3, c.z) });
  anda(j, 0.2);
  assert.equal(en(c), n);
  assert.ok(j.vivos[2].viva);
  j.explota({ p: new Vector3(c.x, c.y1, c.z) });
  anda(j, 0.2);
  assert.ok(en(c) < n, 'en su altura sí alcanza');
});

test('convoy: al guardia que cae a la carretera se lo lleva; el que cambia de remolque se queda en él', () => {
  const j = monta(13, 41),
    [m, k] = j.malos.filter((q) => q.plat === j.tramos[1].lim);
  m.b.p.set(5, 0, 5);
  k.b.p.set(j.tramos[2].x, 1.72, j.tramos[2].z);
  j.jug.b.p.set(j.tramos[0].x, 1.7, j.tramos[0].z);
  anda(j, 0.3);
  assert.ok(m.b.p.z > 7, `sigue en ${m.b.p.z}`);
  assert.ok(Math.abs(k.b.p.z - j.tramos[2].z) < 5.4, 'vuelve de un salto a su remolque');
  anda(j, 14);
  assert.ok(m.ko, `sigue de pie en ${m.b.p.z}`);
});

test('afinador: no vigila, así que no se le dibuja cono', () => {
  assert.equal(monta(7, 41).afin.est, 'caza');
});

test('convoy: se cruza andando de remolque en remolque; al que se cae se lo lleva la carretera, pero puede volver a subir', () => {
  for (const sem of [41, 7, 1234, 99]) {
    const j = monta(13, sem);
    assert.ok(j.malos.length >= 10 && j.malos.every((m) => m.b.p.y > 1.5));
    const r = sigue(j, 60);
    assert.equal(j.fin, 'bien', `semilla ${sem}: a los 60 s sigue en ${j.jug.b.p.toArray().map((v) => v.toFixed(1))}`);
    assert.deepEqual(r.abre, [0, 1, 2]);
    assert.ok(r.caida < 0.7, `se ha caído ${r.caida} m`);
  }
  /* desde la carretera, a un lado o a otro: con seguir la flecha basta */
  for (const [x, z] of [
    [-4.5, 20],
    [4.5, 20],
    [0.5, 4],
  ]) {
    const k = monta(13, 41);
    k.malos.forEach(tumba);
    k.jug.b.p.set(x, 0, z);
    anda(k, 0.4);
    assert.ok(k.jug.b.p.z > z + 1.5, 'la carretera se lo lleva');
    let arriba = false;
    sigue(k, 8, () => (arriba ||= k.jug.b.suelo && k.jug.b.p.y > 1.6));
    assert.ok(arriba, `desde (${x}, ${z}) no vuelve a subir`);
    k.fin = undefined;
    k.jug.b.p.set(5, 0, 36);
    anda(k, 1);
    assert.equal(k.fin, 'mal');
  }
});

test('aduana: sin que te vean se sale; si te ven, hay que acabar con todos', () => {
  const a = monta(5, 41);
  a.malos.forEach((m) => (m.piensa = () => {}));
  a.jug.b.p.copy(a.sal.p);
  anda(a, 0.1);
  assert.equal(a.fin, 'bien');
  const b = monta(5, 41);
  b.malos.forEach((m) => (m.piensa = () => {}));
  b.vivo = true;
  b.malos[3].alerta(false);
  b.jug.b.p.copy(b.sal.p);
  anda(b, 0.2);
  assert.equal(b.fin, undefined);
  b.malos.forEach(tumba);
  anda(b, 0.2);
  assert.equal(b.fin, 'bien');
});

test('afinador: no cae a golpes, se ata con el gancho y te sigue hasta la salida', () => {
  const j = monta(7, 41),
    a = j.afin,
    p = j.jug.b.p;
  j.malos.forEach((m) => m !== a && tumba(m));
  a.cae(F.clone(), 9, 3, 'baston');
  a.cae(F.clone(), 9, 3, 'boom');
  assert.ok(!a.ko);
  p.set(0, 0, 30);
  a.b.p.set(0, j.w.h(0, 23), 23);
  a.b.v.set(0, 0, 0);
  a.atur = 3;
  j.vivo = true;
  assert.ok(j.gancho.lanza(new Vector3(p.x, p.y + 1, p.z), F));
  assert.equal(j.gancho.q.o, a);
  anda(j, 1.2);
  assert.ok(a.atado && j.obj[0].h);
  anda(j, 1.5, () => {
    p.x = Math.max(-5, p.x - 6 * DT);
  });
  assert.ok(a.b.p.distanceTo(p) < 6, `se queda a ${a.b.p.distanceTo(p)}`);
  p.copy(j.sal.p);
  anda(j, 2);
  assert.equal(j.fin, 'bien');
});

test('reloj: sin tiempo lento hasta recuperarlo, y entonces te buscan todos', () => {
  const j = monta(10, 41);
  j.vivo = true;
  j.jug.alterna();
  j.jug.reloj(5);
  assert.ok(!j.jug.lento && j.jug.lt === 0);
  j.vivos[0].golpe(F);
  j.sueltos.find((s) => s.tipo === 'reloj').coge();
  assert.equal(j.jug.lt, j.jug.ltM);
  j.jug.alterna();
  assert.ok(j.jug.lento);
  j.jug.alterna();
  /* junto al reloj: en la entrada, la salida recién abierta acabaría la partida */
  j.jug.b.p.set(0, j.w.h(0, 3), 3);
  j.inv = 99;
  anda(j, 4);
  assert.equal(j.fin, undefined);
  assert.ok(j.malos.filter((m) => !m.ko).every((m) => m.est === 'caza'));
});

test('la jaula: tres candados y se termina al llegar arriba', () => {
  const j = monta(14, 41);
  j.malos.forEach(tumba);
  assert.ok(j.jug.b.p.y < 1 && j.sal.p.y > 7, 'es cuesta arriba');
  j.vivo = true;
  j.vivos.forEach((v) => v.golpe(F));
  j.jug.b.p.copy(j.sal.p);
  anda(j, 0.1);
  assert.equal(j.fin, 'bien');
  assert.ok(j.def.vozFin.length);
});

/* ── enemigos nuevos ── */
const solo = (tipo) => {
  const j = monta(1, 41);
  j.malos.forEach(tumba);
  j.w.cols.forEach((c) => (c.no = true));
  j.sueltos.forEach((s) => (s.no = true));
  const p = j.jug.b.p,
    m = j.entra(tipo, new Vector3(p.x, 0, p.z - 7));
  j.vivo = true;
  m.b.p.set(p.x, j.w.h(p.x, p.z - 7), p.z - 7);
  m.yaw = 0;
  return { j, m, p };
};

test('escudo: de frente no entra nada; por la espalda o tras el gancho, cae', () => {
  const a = solo('escudo').m;
  a.cae(new Vector3(0, 0, -1), 9, 3, 'baston');
  assert.ok(!a.ko);
  a.cae(new Vector3(0, 0, 1), 9, 3, 'baston');
  assert.ok(a.ko);
  const { j, m, p } = solo('escudo');
  assert.ok(j.gancho.lanza(new Vector3(p.x, p.y + 1, p.z), F));
  anda(j, 0.7);
  assert.equal(m.c.escudo, false);
  m.cae(new Vector3(0, 0, -1), 9, 3, 'patada');
  assert.ok(m.ko);
});

test('cencerro: huye, alerta a los demás y pide refuerzos', () => {
  const { j, m, p } = solo('cencerro');
  const otro = j.entra('tira', new Vector3(p.x + 5, 0, p.z - 16));
  otro.yaw = Math.PI;
  const n = j.malos.length;
  m.alerta(false);
  anda(j, 3.5);
  assert.ok(Math.hypot(m.b.p.x - p.x, m.b.p.z - p.z) > 9);
  assert.equal(otro.est, 'caza');
  assert.ok(j.malos.length > n, 'llegan refuerzos');
});

test('perro: sigue las huellas, y agachado no se dejan', () => {
  const { j, m, p } = solo('perro');
  m.yaw = Math.PI;
  m.b.p.set(p.x, 0, p.z - 20);
  for (let i = 0; i < 12; i++) j.rastro.push({ x: p.x, z: p.z - 18 + i * 1.4, t: i * 0.1 });
  j.t = 2;
  anda(j, 0.6);
  assert.notEqual(m.est, 'ronda');
  anda(j, 3);
  assert.ok(m.b.p.distanceTo(p) < 13);
});
