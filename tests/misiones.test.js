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
const tumba = (m) => {
  m.hp = 1;
  m.cae(F.clone(), 5, 2, 'boom');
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
