import test from 'node:test';
import assert from 'node:assert/strict';
import { monta, alcanza } from './ayuda.js';
import { NIVELES, nivel } from '../src/juego/niveles.js';

const SEMILLAS = [1, 41, 777, 20261224];

for (const sem of SEMILLAS)
  test(`cada nivel tiene objetivos, salida y enemigos alcanzables, semilla ${sem}`, () => {
    for (let n = 1; n <= NIVELES.length; n++) {
      const j = monta(n, sem);
      /* el convoy no se anda: tiene su propia prueba */
      if (j.def.mision === 'convoy') continue;
      const p = j.jug.b.p,
        ve = alcanza(j.w, p.x, p.z),
        id = `nivel ${n}, semilla ${sem}`;
      assert.ok(j.w.libre(p.x, p.z, 0.4), `${id}: el jugador nace dentro de algo`);
      assert.ok(ve(j.sal.p.x, j.sal.p.z), `${id}: no se llega a la salida`);
      const cuenta = j.mis.pone && j.def.mision !== 'afinador';
      const cosas = j.vivos.length + j.sueltos.filter((s) => s.tipo === 'saca').length;
      if (cuenta && j.mis.celdas !== 0) assert.equal(cosas, j.obj[0].n, `${id}: faltan objetivos`);
      for (const s of j.sueltos) if (s.coge) assert.ok(ve(s.p.x, s.p.z), `${id}: ${s.tipo} fuera de alcance`);
      for (const e of j.entradas || []) assert.ok(ve(e.x, e.z), `${id}: entrada de oleada encerrada`);
      for (const v of j.vivos.filter((q) => q.p.y < j.w.h(q.p.x, q.p.z) + 2))
        assert.ok(
          [
            [2.6, 0],
            [-2.6, 0],
            [0, 2.6],
            [0, -2.6],
          ].some(([a, b]) => ve(v.p.x + a, v.p.z + b)),
          `${id}: objetivo encerrado`,
        );
      for (const m of j.malos) if (m.tipo !== 'vigia' && !m.plat) assert.ok(ve(m.b.p.x, m.b.p.z), `${id}: enemigo encerrado`);
      assert.ok(j.carta && ve(j.carta.p.x, j.carta.p.z), `${id}: carta fuera de alcance`);
      const n0 = j.malos.length + (j.ol ? j.ol.l.flat().length : 0);
      assert.ok(n0 >= 6 && n0 <= 28, `${id}: ${n0} enemigos`);
      for (const m of j.malos) assert.ok(Math.hypot(m.b.p.x - p.x, m.b.p.z - p.z) > 10, `${id}: enemigo pegado a la entrada`);
    }
  });

test('la misma semilla da el mismo nivel', () => {
  const foto = (j) => JSON.stringify([j.w.cols.map((c) => [c.x, c.z]), j.malos.map((m) => [m.tipo, m.b.p.x, m.b.p.z])]);
  assert.equal(foto(monta(8, 99)), foto(monta(8, 99)));
  assert.notEqual(foto(monta(8, 99)), foto(monta(8, 100)));
});

test('la campaña tiene 15 niveles, ninguno repite misión con el anterior y la dificultad nunca baja', () => {
  assert.equal(NIVELES.length, 15);
  for (let n = 2; n <= NIVELES.length; n++) {
    const a = nivel(n - 1, 1),
      b = nivel(n, 1);
    assert.notEqual(a.mision, b.mision, `nivel ${n}`);
    assert.ok(b.acto >= a.acto && b.cad <= a.cad && b.turnos >= a.turnos, `nivel ${n}`);
  }
});
