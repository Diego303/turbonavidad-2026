/** El andar, los golpes y las paradas: lo que se dibuja, no lo que leen las reglas. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cuerpo } from '../src/actores/cuerpo.js';
import { ANDAR, PORTE, posaPerro } from '../src/actores/poses.js';
import { pesa } from '../src/actores/peso.js';
import { ARMAS, TRAJE } from '../src/actores/trajes.js';
import { TI } from '../src/nucleo/util.js';

const H = 1 / 60,
  GENTE = Object.keys(TRAJE).filter((t) => !new Cuerpo({ tipo: t }).f.posa),
  HUESO = [
    [3, 4, 0.29],
    [4, 5, 0.28],
    [6, 7, 0.29],
    [7, 8, 0.28],
  ];
/** Anda `s` segundos a `v` metros por segundo hacia `a` mirando a `yaw`. Llama a `ve` en cada fotograma con lo que se dibuja. */
const anda = (c, s, v, a = 0, ve) => {
  for (let i = 0; i < s * 60; i++) {
    TI.value += H;
    c.vel.set(Math.sin(a) * v, 0, Math.cos(a) * v);
    c.p.addScaledVector(c.vel, H);
    c.posa(H, null);
    const q = pesa(c);
    ve?.(q, i);
  }
};

test('el pie que pisa no patina, ande o corra, y corriendo hay momentos en el aire', () => {
  for (const [v, aire] of [
    [1.9, false],
    [6.6, true],
  ]) {
    const c = new Cuerpo({ tipo: 'tira' }),
      ant = [null, null];
    let pat = 0,
      n = 0,
      vuela = 0,
      tot = 0;
    anda(c, 2, v);
    anda(c, 3, v, 0, (q) => {
      let pisa = 0;
      [11, 14].forEach((i, k) => {
        const suelo = q[i].y - c.p.y < 0.1 * c.esc;
        pisa += q[i].y - c.p.y < 0.13 * c.esc;
        if (suelo && ant[k]) ((pat += Math.abs(q[i].z - ant[k].z)), n++);
        ant[k] = suelo ? q[i].clone() : null;
      });
      vuela += !pisa;
      tot++;
    });
    assert.ok(n > 20, 'pisa');
    assert.ok(pat / n < v * H * 0.12, `a ${v} m/s patina ${((pat / n) * 1000).toFixed(1)} mm por fotograma`);
    assert.equal(vuela / tot > 0.08, aire, `en el aire el ${((vuela / tot) * 100) | 0} %`);
  }
});

test('ningún brazo ni ninguna pierna se descoyunta, haga lo que haga', () => {
  for (const tipo of GENTE)
    for (const arma of [null, 'lanza', 'maza', 'baston']) {
      const c = new Cuerpo({ tipo, arma, jug: tipo === 'cardo' });
      let k = 0;
      anda(c, 1.6, 5, 0.4, (q) => {
        k++;
        c.yaw = k * 0.05;
        c.golpeA = k > 30 && k < 66 ? 1 - (k - 30) / 36 : 0;
        c.at = k > 70 && k < 88 ? 1 - (k - 70) / 18 : 0;
        c.apunta = k > 60 ? 0.5 : 0;
        c.agacha = k > 80 ? 0.8 : 0;
        for (const p of q) assert.ok(Number.isFinite(p.x + p.y + p.z), `${tipo}: se ha roto`);
        for (const [a, b, l] of HUESO) {
          const d = q[a].distanceTo(q[b]),
            m = l * c.f.bra * c.esc;
          assert.ok(Math.abs(d - m) < 0.06, `${tipo} con ${arma}: brazo de ${d.toFixed(2)} y no de ${m.toFixed(2)}`);
        }
        for (const [a, b] of [
          [9, 10],
          [10, 11],
          [12, 13],
          [13, 14],
        ])
          assert.ok(Math.abs(q[a].distanceTo(q[b]) - 0.45 * c.f.alto * c.esc) < 0.06, `${tipo}: pierna`);
      });
    }
});

test('corriendo de lado, las caderas miran a donde va y el pecho, a donde apunta', () => {
  const c = new Cuerpo({ tipo: 'tira' });
  let gi = 0;
  anda(c, 1, 6, Math.PI / 2, () => (gi = c.peso.an.gp));
  assert.ok(gi > 0.6, `caderas a ${gi.toFixed(2)}`);
  anda(c, 1, 6, Math.PI, () => (gi = c.peso.an.gp));
  assert.ok(Math.abs(gi) < 0.15, 'de espaldas no se retuerce');
});

test('al parar, los pies vuelven a su sitio de uno en uno y se quedan quietos', () => {
  const c = new Cuerpo({ tipo: 'bruto' });
  anda(c, 1, 5);
  anda(c, 1.2, 0);
  const fin = [];
  anda(c, 1, 0, 0, (q) => fin.push([q[11].clone(), q[14].clone()]));
  for (const k of [0, 1]) assert.ok(fin[0][k].distanceTo(fin.at(-1)[k]) < 1e-6, 'clavados');
  assert.ok(fin[0][1].x - fin[0][0].x > 0.15 * c.esc, 'uno a cada lado');
  /* al girar en el sitio, da pasitos */
  let dos = 0;
  for (let i = 0; i < 90; i++) {
    c.yaw += 0.03;
    anda(c, H, 0, 0, () => (dos += c.peso.an.fp[0].t < 0.7 && c.peso.an.fp[1].t < 0.7));
  }
  assert.ok(fin.at(-1)[0].distanceTo(pesa(c)[11]) > 0.05, 'los pies siguen al cuerpo');
  assert.equal(dos, 0, 'nunca los dos a la vez');
});

test('el golpe carga atrás y arriba, y ya ha bajado cuando la regla hace daño', () => {
  for (const arma of ['pala', 'maza']) {
    const c = new Cuerpo({ tipo: arma === 'maza' ? 'bruto' : 'pala', arma });
    anda(c, 1, 0);
    let alto = 0,
      punta = 0;
    for (let i = 0; i <= 36; i++) {
      c.golpeA = 1 - i / 36;
      anda(c, H, 0, 0, (q) => {
        const y = q[8].y - c.p.y;
        if (c.golpeA > 0.55) alto = Math.max(alto, y);
        else if (c.golpeA <= 0.36 && !punta) punta = { y, d: c.peso.an.wd.y };
      });
    }
    assert.ok(alto > 1.45 * c.esc, `${arma}: la sube a ${alto.toFixed(2)}`);
    assert.ok(punta.y < 1.1 * c.esc && punta.d < 0, `${arma}: a la hora del daño va por ${punta.y.toFixed(2)}`);
  }
});

test('quien trae su propia postura la conserva: el perro va a cuatro patas', () => {
  const c = new Cuerpo({ tipo: 'perro' });
  c.posa = (dt) => posaPerro(c, dt);
  for (const v of [0, 1.9, 7])
    anda(c, 1.5, v, 0, (q) => {
      assert.ok(q[1].y - c.p.y < 0.95 && q[2].y - c.p.y < 1.25, 'bajo');
      for (const i of [5, 8, 11, 14]) assert.ok(q[i].y - c.p.y < 0.4, 'las cuatro patas abajo');
      q.forEach((p, i) => assert.ok(p.distanceTo(c.j[i]) < 0.02, 'se dibuja lo que dice su postura'));
    });
});

test('los protagonistas con postura propia pisan firme, y su tronco va con sus piernas', () => {
  for (const tipo of ['tragaperras', 'ocas', 'chupon', 'skup']) {
    const c = new Cuerpo({ tipo, jug: true }),
      pies = tipo === 'skup' ? [5, 8, 11, 14] : [11, 14],
      /* a Lord Chupón el tobillo le queda en alto: lo que pisa es la garra */
      pie = (q, i) => (tipo === 'chupon' ? c.chu.pie[i === 14 ? 1 : 0] : q[i]),
      v = 6.6,
      ant = [];
    let pat = 0,
      n = 0;
    anda(c, 2, v);
    anda(c, 3, v, 0, (q) => {
      pies.forEach((i, k) => {
        const p = pie(q, i),
          pisa = p.y - c.p.y < 0.1 * c.esc;
        if (pisa && ant[k]) ((pat += Math.abs(p.z - ant[k].z)), n++);
        ant[k] = pisa ? p.clone() : null;
      });
      const tor = q[0].distanceTo(q[1]);
      assert.ok(tor > 0.35 * c.esc && tor < 0.75 * c.esc, `${tipo}: tronco de ${tor.toFixed(2)}`);
      assert.ok(q[1].distanceTo(q[2]) < 0.5 * c.esc, `${tipo}: la cabeza, en su sitio`);
    });
    assert.ok(n > 15, `${tipo} pisa`);
    assert.ok(pat / n < v * H * 0.14, `${tipo} patina ${((pat / n) * 1000).toFixed(1)} mm por fotograma`);
  }
});

test('las maneras de andar y de llevar el arma son de gente y armas que existen', () => {
  for (const k in ANDAR) assert.ok(TRAJE[k], k);
  for (const k in PORTE) assert.ok(ARMAS[k], k);
});
