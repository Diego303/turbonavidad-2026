/**
 * Menos llamadas de dibujo, que es en lo que se va el procesador con la pantalla llena. Nada de esto se ve: la imagen sale igual.
 *   Juntos       cajones, barriles y regalos iguales, en una sola llamada. Cada uno sigue siendo su malla: se mueve, se esconde y se rompe igual.
 *   sombraJunta  la sombra de lo que no se mueve, una malla por baldosa: a la sombra el material le da lo mismo.
 */
import * as T from 'three';
import { TURNOS, Turnos, gemela, sube } from '../actores/turnos.js';
import { brilla, gemelo } from './materiales.js';

/** Con cuántos iguales merece la pena, y cuántos más caben de los que lleguen luego. */
const MINIMO = 2,
  HUECO = 12;
const _es = new T.Sphere(),
  _v = new T.Vector3();
/**
 * En la escena se dibujan las `v` primeras copias y en la sombra, las `n`: detrás van las que no se ven pero echan la suya a la vista.
 */
const copias = (m, v, n) => {
  m.userData.ve = v;
  m.userData.som = n;
  m.count = v;
  m.visible = n > 0;
  m.onBeforeShadow = alDar;
  m.onAfterShadow = alQuitar;
};
function alDar() {
  this.count = this.userData.som;
}
function alQuitar() {
  this.count = this.userData.ve;
}

class Juntos {
  constructor(w) {
    this.w = w;
    this.g = new Map();
    const n = new Map();
    for (const o of w.esc.children) if (this.vale(o)) n.set(o.geometry, (n.get(o.geometry) || 0) + 1);
    for (const o of [...w.esc.children]) if (n.get(o.geometry) >= MINIMO && this.vale(o)) this.mete(o, n.get(o.geometry) + HUECO);
  }
  /** Una malla suelta, sin nada colgando, de una forma que comparten varias. */
  vale(o) {
    const u = o.userData;
    if (!o.isMesh || o.isInstancedMesh || !u.comun || u.turnos || u.junto) return false;
    return !o.children.length && o.castShadow && o.matrixAutoUpdate && !!gemelo(o.material);
  }
  /** `n`: cuántos cabrán, si es el primero de su clase. */
  mete(o, n) {
    let q = this.g.get(o.geometry);
    if (!q) {
      if (!n) return;
      const l = Array.from({ length: TURNOS }, () => ({
          g: gemela(o.geometry),
          m: new T.InstancedBufferAttribute(new Float32Array(n * 16), 16),
          c: new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3),
        })),
        m = new T.InstancedMesh(o.geometry, gemelo(o.material), n);
      o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere();
      q = { m, n, mat: o.material, l: [], tu: new Turnos(m, l), e: o.geometry.boundingSphere };
      m.castShadow = m.receiveShadow = m.userData.comun = true;
      m.frustumCulled = m.matrixAutoUpdate = false;
      m.count = 0;
      this.w.esc.add(m);
      this.g.set(o.geometry, q);
    }
    if (q.l.length >= q.n || q.mat !== o.material) return;
    q.l.push(o);
    o.userData.junto = true;
    o.matrixAutoUpdate = false; // la suya se calcula aquí
  }
  /** Coloca a los que se ven y, detrás, a los que solo echan su sombra a la vista. */
  act(ve) {
    const { w } = this,
      fuera = (this.fuera ??= []);
    for (const [geo, q] of this.g) {
      q.tu.pasa();
      const a = q.tu.t.m;
      let n = 0;
      fuera.length = 0;
      for (let i = q.l.length - 1; i >= 0; i--) {
        const o = q.l[i];
        /* se ha ido, o ha cambiado de forma o de color: vuelve a dibujarse él */
        if (o.parent !== this.w.esc || o.geometry !== geo || o.material !== q.mat || o.children.length) {
          q.l.splice(i, 1);
          o.userData.junto = false;
          o.matrixAutoUpdate = true;
          o.layers.set(0);
          continue;
        }
        o.layers.mask = 0;
        if (!o.visible) continue;
        o.updateMatrix();
        _es.copy(q.e).applyMatrix4(o.matrix);
        if (ve.intersectsSphere(_es)) o.matrix.toArray(a.array, n++ * 16);
        else if (w.sombraVe(ve, _v.copy(_es.center), _es.radius)) fuera.push(o);
      }
      const v = n;
      for (const o of fuera) o.matrix.toArray(a.array, n++ * 16);
      copias(q.m, v, n);
      if (n) sube(a, n * 16);
    }
  }
}

/** Material de lo que solo echa sombra, de los que ya hay: uno nuevo sería otro programa que compilar. Se enciende al ir a dibujarla y se apaga al acabar (`soloSombra`): en la escena no cuesta nada. */
const SOMBRAS = [T.FrontSide, T.DoubleSide].map((side) => brilla('#000', { side, visible: false }));
const soloSombra = (esc, sol) => {
  const s = sol.shadow,
    f = s.updateMatrices;
  s.updateMatrices = function (...a) {
    for (const m of SOMBRAS) m.visible = true;
    return f.apply(this, a);
  };
  esc.onBeforeRender = () => {
    for (const m of SOMBRAS) m.visible = false;
  };
};
/** `l`: lo fundido, con su baldosa en `userData.b`. Devuelve las mallas que echan la sombra por todas ellas. */
const sombraJunta = (l) => {
  const C = new Map();
  for (const o of l) {
    const k = o.geometry.userData.b + (o.material.side === T.DoubleSide ? 'd' : '');
    if (!C.has(k)) C.set(k, []);
    C.get(k).push(o);
  }
  const r = [];
  for (const os of C.values()) {
    if (os.length < 2) continue;
    let np = 0,
      ni = 0;
    for (const { geometry: g } of os) ((np += g.attributes.position.count), (ni += g.index.count));
    const p = new Float32Array(np * 3),
      ix = new (np > 65535 ? Uint32Array : Uint16Array)(ni);
    np = ni = 0;
    for (const o of os) {
      const { position: a } = o.geometry.attributes,
        x = o.geometry.index.array;
      p.set(a.array.subarray(0, a.count * 3), np * 3);
      for (let i = 0; i < x.length; i++) ix[ni + i] = x[i] + np;
      np += a.count;
      ni += x.length;
      o.castShadow = false;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setIndex(new T.BufferAttribute(ix, 1));
    const m = new T.Mesh(g, SOMBRAS[+(os[0].material.side === T.DoubleSide)]);
    m.castShadow = true;
    m.userData.otro = true; // no se estrena: en la escena no se dibuja nunca
    r.push(m);
  }
  return r;
};

export { Juntos, SOMBRAS, copias, soloSombra, sombraJunta };
