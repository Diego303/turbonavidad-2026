/** Dibujar juntos los objetos iguales y la sombra del mapa no puede cambiar lo que se ve ni cómo se usan. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { MAT, gemelo } from '../src/mundo/materiales.js';
import { cam } from '../src/nucleo/render.js';
import { montaRiesgo } from './ayuda.js';

/** La cámara mira desde muy arriba: se ve el mapa entero. */
const mira = (w) => {
  cam.position.set(0, 400, 1);
  cam.lookAt(0, 0, 0);
  cam.far = 900;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  for (let i = 0; i < 4; i++) w.alumbra(cam, new T.Vector3());
};
const grupo = (w, o) => w.jun.g.get(o.geometry);
/** En qué hueco de la tanda está `o`, o −1. */
const donde = (q, o) => {
  const a = q.m.instanceMatrix.array;
  for (let i = 0; i < q.m.count; i++)
    if (Math.hypot(a[i * 16 + 12] - o.position.x, a[i * 16 + 13] - o.position.y, a[i * 16 + 14] - o.position.z) < 1e-3) return i;
  return -1;
};

test('un cajón que va con los demás se mueve, se esconde y se va como siempre', () => {
  const w = montaRiesgo(1, 5).w;
  mira(w);
  const q = [...w.jun.g.values()].sort((a, b) => b.l.length - a.l.length)[0],
    o = q.l[0],
    n = q.m.count;
  assert.ok(n >= 2 && q.l.length === n, 'están todos');
  assert.ok(!o.layers.test(cam.layers), 'no se dibuja dos veces');
  assert.ok(donde(q, o) >= 0);
  o.position.x += 3;
  o.position.y += 1;
  mira(w);
  assert.ok(donde(q, o) >= 0, 'va donde lo muevan');
  o.visible = false;
  mira(w);
  assert.equal(q.m.count, n - 1);
  o.visible = true;
  w.esc.remove(o);
  mira(w);
  assert.equal(q.m.count, n - 1);
  assert.ok(!q.l.includes(o) && o.layers.test(cam.layers), 'suelto, se dibuja solo');
  w.esc.add(o);
  mira(w);
  assert.ok(donde(q, o) >= 0, 'y si vuelve, vuelve con los demás');
});

test('si a uno le cambian el material o le cuelgan algo, se dibuja él', () => {
  const w = montaRiesgo(1, 5).w;
  mira(w);
  const q = [...w.jun.g.values()].find((q) => q.l.length > 3),
    [a, b] = q.l;
  a.material = new T.MeshBasicMaterial();
  b.add(new T.Object3D());
  mira(w);
  for (const o of [a, b]) {
    assert.ok(!q.l.includes(o));
    assert.ok(o.layers.test(cam.layers) && o.matrixAutoUpdate);
  }
});

test('la sombra junta tiene los mismos triángulos que lo que sustituye, y nadie la echa dos veces', () => {
  const w = montaRiesgo(1, 5).w,
    tri = (o) => o.geometry.index.count / 3,
    solo = w.esc.children.filter((o) => o.userData.otro && o.castShadow),
    del = new Set(solo),
    fijas = w.esc.children.filter((o) => o.isMesh && o.geometry.userData.b !== undefined && !del.has(o));
  assert.ok(solo.length > 4 && solo.length < fijas.length / 2, `${solo.length} por ${fijas.length}`);
  const callan = fijas.filter((o) => !o.castShadow && !o.material.isMeshBasicMaterial);
  assert.equal(
    solo.reduce((a, o) => a + tri(o), 0),
    callan.reduce((a, o) => a + tri(o), 0),
  );
  /* apagadas al dibujar la escena y encendidas al ir a la sombra */
  w.esc.onBeforeRender();
  assert.ok(solo.every((o) => !o.material.visible));
  w.sol.shadow.updateMatrices(w.sol);
  assert.ok(solo.every((o) => o.material.visible));
});

test('no se deja de dibujar nada que se vea, ni la sombra de nada que caiga a la vista', () => {
  const w = montaRiesgo(1, 5).w,
    f = new T.Frustum(),
    p = new T.Vector3(),
    q = new T.Vector3(),
    dentro = (o, i, baja) => {
      p.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld);
      return f.containsPoint(baja ? q.copy(p).addScaledVector(w.dir, -Math.max(0, p.y - w.h(p.x, p.z)) / w.dir.y) : p);
    };
  let tapadas = 0,
    calladas = 0;
  for (const [x, z] of [
    [0, 0],
    [24, -18],
    [-30, 26],
  ]) {
    cam.position.set(x + 14, 20, z + 14);
    cam.lookAt(x, 0, z);
    cam.far = 200;
    cam.updateProjectionMatrix();
    w.alumbra(cam, new T.Vector3(x, 0, z));
    w.poda();
    f.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const o of w.fijas)
      if (!o.visible) {
        tapadas++;
        for (let i = 0; i < o.geometry.attributes.position.count; i += 7) assert.ok(!dentro(o, i), 'falta un trozo del mapa');
      }
    for (const o of w.esc.children)
      if (o.userData.lejos && !o.isInstancedMesh && !o.userData.junto) {
        calladas++;
        for (let i = 0; i < o.geometry.attributes.position.count; i += 7) assert.ok(!dentro(o, i, true), 'falta una sombra');
      }
    /* los de las tandas: delante los que se ven; detrás, los que solo echan sombra */
    for (const g of w.jun.g.values()) {
      const { ve, som } = g.m.userData;
      assert.ok(ve <= som && g.m.count === ve);
      for (const o of g.l) if (f.containsPoint(o.position)) assert.ok(donde(g, o) >= 0, 'falta un objeto a la vista');
    }
  }
  assert.ok(tapadas > 20 && calladas > 10, `${tapadas} y ${calladas}`);
});

test('el gemelo de un material lleva lo mismo y comparte lo que cambia en la partida', () => {
  const a = MAT.madera,
    b = gemelo(a);
  assert.notEqual(a, b);
  assert.equal(gemelo(a), b);
  assert.deepEqual(a.defines, b.defines);
  assert.deepEqual(a.uniforms.pa.value, b.uniforms.pa.value);
  assert.equal(a.uniforms.somM, b.uniforms.somM);
  assert.equal(gemelo(new T.MeshBasicMaterial()), null);
});
