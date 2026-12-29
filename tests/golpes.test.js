import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { monta } from './ayuda.js';
import { cam } from '../src/nucleo/render.js';
import { OP } from '../src/nucleo/util.js';

globalThis.innerWidth ??= 1600;
globalThis.innerHeight ??= 900;
const vivos = (j) => j.go.d.filter((q) => q.l > 0);

test('un proyectil deja su golpe donde choca, mirando hacia fuera', () => {
  const j = monta(1, 41);
  j.vivo = true;
  j.malos.length = 0;
  const p = j.jug.b.p.clone().setY(j.jug.b.p.y + 1.2);
  j.bala('baston', p, new Vector3(3, -30, 0), j, {});
  for (let i = 0; i < 60 && j.balas.length; i++) j.pasoBalas(1 / 120);
  assert.equal(vivos(j).length, 1);
  const q = vivos(j)[0];
  assert.ok(q.n.y > 0.9 && Math.abs(q.p.y - j.w.h(q.p.x, q.p.z)) < 0.2, 'en la nieve y hacia arriba');
  for (let i = 0; i < 20; i++) j.go.act(1 / 60);
  assert.equal(vivos(j).length, 0, 'dura dos décimas');
});

test('por muchos golpes que haya, no pasan del tope ni sale nada roto', () => {
  const j = monta(1, 41);
  for (let i = 0; i < 200; i++) j.go.pon(new Vector3(i, 1, 0), new Vector3(0, i % 2 ? 1 : 0, i % 2 ? 0 : -1), 0.6);
  j.go.act(1 / 60);
  assert.equal(vivos(j).length, 24);
  assert.ok(j.go.e.tu.t.m.array.every(Number.isFinite));
});

test('el golpe de cámara va hacia donde pegas, vuelve a su sitio y se puede quitar', () => {
  const j = monta(1, 41),
    antes = OP.tiembla,
    d = new Vector3(1, 0, 0);
  j.titulo = 0;
  j.cine = null;
  j.guia = () => {}; // escribe en la página
  const mide = (on) => {
    OP.tiembla = on;
    j.sac = 0;
    for (let i = 0; i < 240; i++) j.camara(1 / 60, 1);
    const x = cam.position.x;
    j.sacude(0.4);
    j.tumbo(d, 1);
    let m = 0;
    for (let i = 0; i < 90; i++) {
      j.camara(1 / 60, 1);
      m = Math.max(m, Math.abs(cam.position.x - x));
    }
    return [m, Math.abs(cam.position.x - x)];
  };
  const [m, fin] = mide(true),
    [quieta] = mide(false);
  OP.tiembla = antes;
  assert.ok(m > 0.05 && m < 0.7, `se mueve ${m}`);
  assert.ok(fin < 0.01, `se queda a ${fin}`);
  assert.ok(quieta < 0.01, `con la opción quitada se mueve ${quieta}`);
});
