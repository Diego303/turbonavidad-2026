import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';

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
const ancla = (j, i) => {
  const q = j.anclas[i],
    p = j.jug.b.p,
    f = new Vector3(q.p.x - p.x, 0, q.p.z - p.z).normalize();
  j.gancho.cd = 0;
  assert.ok(j.gancho.lanza(new Vector3(p.x, p.y + 1, p.z), f));
  assert.equal(j.gancho.q?.o, q, `el gancho no elige la argolla ${i}`);
  anda(j, 1.1);
  assert.ok(p.distanceTo(q.sube) < 1.6, `argolla ${i}: acaba a ${p.distanceTo(q.sube)}`);
  assert.ok(p.y > q.sube.y - 0.3, `argolla ${i}: se cae`);
};

/** Deja saltar a la segunda tanda de la plataforma `i` y la tumba. La argolla siguiente no se abre hasta entonces. */
const relevo = (j, i) => {
  const c = j.w.plats[i],
    q = j.anclas[i + 1],
    n = j.malos.length,
    p = j.jug.b.p.clone();
  assert.ok(!q.on, `la argolla ${i + 1} ya estaba abierta`);
  anda(j, 1.8);
  const l = j.malos.slice(n);
  assert.equal(l.length, 2, `plataforma ${i}: no salta la segunda tanda`);
  for (const m of l) {
    assert.ok(Math.abs(m.b.p.y - c.y1) < 0.4, `cae a ${m.b.p.y}, no a ${c.y1}`);
    assert.ok(m.b.p.x > c.x - c.hx && m.b.p.x < c.x + c.hx && m.b.p.z > c.z - c.hz && m.b.p.z < c.z + c.hz);
  }
  assert.ok(!q.on);
  l.forEach(tumba);
  anda(j, 0.1);
  assert.ok(q.on, `la argolla ${i + 1} no se abre`);
  j.jug.b.p.copy(p);
};

test('torre: de argolla en argolla se llega arriba y se calla la voz', () => {
  const j = monta(8, 41);
  j.malos.forEach(tumba);
  j.jug.b.p.set(0, 0, 14);
  for (let i = 0; i < 4; i++) {
    ancla(j, i);
    j.vivos[i].golpe(F);
    if (i < 3) relevo(j, i);
  }
  assert.ok(j.jug.b.p.y > 12);
  assert.equal(j.fin, 'bien');
});

test('torre: ni las patadas ni las explosiones pasan de una altura a otra', () => {
  const j = monta(8, 41),
    p = j.jug.b.p,
    [a, , c] = j.w.plats,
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
    [m, k] = j.malos.filter((q) => q.plat === j.w.plats[1].lim);
  m.b.p.set(5, 0, 5);
  k.b.p.set(j.w.plats[2].x, 1.72, j.w.plats[2].z);
  j.jug.b.p.set(j.w.plats[0].x, 1.7, j.w.plats[0].z);
  anda(j, 0.3);
  assert.ok(m.b.p.z > 7, `sigue en ${m.b.p.z}`);
  assert.ok(Math.abs(k.b.p.z - j.w.plats[2].z) < 5.4, 'vuelve de un salto a su remolque');
  anda(j, 14);
  assert.ok(m.ko, `sigue de pie en ${m.b.p.z}`);
});

test('afinador: no vigila, así que no se le dibuja cono', () => {
  assert.equal(monta(7, 41).afin.est, 'caza');
});

test('convoy: se avanza con el gancho; al que se cae se lo lleva la carretera, pero puede volver a subir', () => {
  const j = monta(13, 41);
  assert.ok(j.malos.length >= 10 && j.malos.every((m) => m.b.p.y > 1.5));
  j.malos.forEach(tumba);
  const p = j.jug.b.p;
  for (let i = 1; i < 5; i++) {
    p.set(j.w.plats[i - 1].x, 1.7, j.w.plats[i - 1].z - 4.6);
    if (i > 1) relevo(j, i - 1);
    ancla(j, i);
  }
  j.vivos[0].golpe(F);
  assert.equal(j.fin, 'bien');
  const k = monta(13, 41);
  k.malos.forEach(tumba);
  k.jug.b.p.set(4.5, 0, 24);
  anda(k, 0.5);
  assert.ok(k.jug.b.p.z > 28);
  k.jug.b.p.set(3, 0, 36);
  ancla(k, 0);
  k.jug.b.p.set(5, 0, 36);
  anda(k, 1);
  assert.equal(k.fin, 'mal');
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
