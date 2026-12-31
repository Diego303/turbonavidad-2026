import { PAC, PACTOS } from '../src/juego/pactos.js';
import { NOCHES, REG, TRAVESURAS } from '../src/juego/travesuras.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BOTIN } from '../src/juego/botin.js';
import { AZAR, COSAS, OLLA, SUERTE } from '../src/juego/cosas.js';
import { EFE } from '../src/juego/efectos.js';
import { LOCURAS, TODAS } from '../src/juego/locuras.js';
import { PERSONAJES } from '../src/juego/personajes.js';
import { CHAPU } from '../src/juego/heroes/chapucero.js';
import { CHUPON } from '../src/juego/heroes/chupon.js';
import { OCAS } from '../src/juego/heroes/ocas.js';
import { TRAGA } from '../src/juego/heroes/tragaperras.js';
import { SKUP } from '../src/juego/heroes/skup.js';
import { VEN } from '../src/juego/heroes/veneno.js';
import { DIFICIL, ELITE, FRIO, RIE } from '../src/juego/riesgo.js';
import { JZO } from '../src/actores/jefazos.js';
import { RULETA } from '../src/juego/ruleta.js';
import { JEFES } from '../src/actores/jefes.js';

/* Las reglas están escritas en docs/MODOS.md: si un número cambia en un sitio y no en el otro, esto lo dice. */
import { REMATE, REMATES } from '../src/juego/remates.js';
const doc = readFileSync(new URL('../docs/MODOS.md', import.meta.url), 'utf8');
/** Filas de la tabla que empieza por la cabecera `t`. */
const tabla = (t, desde = 0) => {
  const l = doc.slice(doc.indexOf(`| ${t} `, desde)).split('\n'),
    o = [];
  for (const f of l.slice(2)) {
    if (!f.startsWith('|')) break;
    o.push(
      f
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim()),
    );
  }
  return o;
};
const num = (s) => {
  const n = s.replace(',', '.').match(/[\d.]+/)?.[0];
  return n && +n;
};
const dice = (s) => assert.ok(doc.includes(s), `MODOS.md no dice «${s}»`);

test('las habilidades de MODOS.md son las del juego, con sus recargas', () => {
  const t = tabla('Habilidad');
  assert.equal(t.length, 8);
  assert.equal(Object.keys(LOCURAS).length, 8);
  for (const [n, d, h, r, dura] of t) {
    const L = Object.values(LOCURAS).find((q) => q.n === n);
    assert.ok(L, n);
    assert.equal(L.co, d, n);
    assert.deepEqual([L.cd, L.cdR, L.dur || 0], [num(h), num(r), dura === 'un uso' ? 0 : num(dura)], n);
  }
  dice(`**${RULETA.activa} segundos con una habilidad al azar, ${RULETA.pausa} segundos sin nada**`);
  dice(`La primera llega a los ${RULETA.primera} segundos`);
});

test('los 40 objetos de MODOS.md son los del juego, con su rareza y su texto', () => {
  let i = 0,
    n = 0;
  for (const [r, t] of ['**Normales**', '**Raros**', '**Legendarios**'].entries()) {
    i = doc.indexOf(t);
    for (const [nom, d, s] of tabla('Objeto', i)) {
      const B = Object.values(BOTIN).find((q) => q.n === nom);
      assert.ok(B, nom);
      assert.deepEqual([B.r, B.d, B.s], [r, d, s], nom);
      n++;
    }
  }
  assert.equal(n, 40);
  assert.equal(Object.keys(BOTIN).length, 40);
});

test('precios, suertes, cúpulas, dificultad y jefes de MODOS.md son los del juego', () => {
  const px = Object.fromEntries(tabla('Cosa').map(([n, p, d]) => [n, [p, d]]));
  for (const [n, k] of [
    ['Cofre', 'cofre'],
    ['Cofre grande', 'cofreG'],
    ['Tenderete', 'puesto'],
    ['Mostrador caro', 'cara'],
    ['Saco de locuras', 'equipo'],
    ['Altar de la suerte', 'azar'],
  ])
    assert.equal(RIE.cofre * COSAS[k].px, num(px[n][0]), n);
  const por = (v) => `${Math.round(v * 100)} %`;
  for (const k of ['cofre', 'cofreG'])
    assert.equal(px[COSAS[k].n][1], `Un objeto: ${por(SUERTE[k][0])} raro, ${por(SUERTE[k][1])} legendario`);
  assert.equal(px['Altar de la suerte'][0], `18, sube un ${por(AZAR.sube - 1)} por uso`);
  assert.ok(px['Altar de la suerte'][1].startsWith(por(AZAR.sale)));
  dice(`${RIE.cupula} s, y ${RIE.cupulaMas} más por etapa`);
  dice(`cúpula de ${RIE.cupulaR} m`);
  dice(`**${OLLA[0].pide} normales dan un raro y ${OLLA[1].pide} raros, un legendario**`);
  dice(`Sale un ${por(RIE.tienda.sale)} de las veces, y seguro si llevas ${RIE.tienda.falta === 2 ? 'dos' : '?'} etapas sin verla`);
  for (const D of Object.values(DIFICIL)) dice(`${D.n} (${String(D.k).replace('.', ',')})`);
  dice(`tres cúpulas de ${RIE.totemR} m y ${RIE.totem} s cada una`);
  dice(`(1 + minutos × ${RIE.minuto.toFixed(2).replace('.', ',')} × dificultad) × ${String(RIE.etapa).replace('.', ',')}^(etapa − 1)`);
  dice(`desde ${String(RIE.elite.desde).replace('.', ',')}, los enemigos de élite`);
  const de = { Tirador: 'tira', 'Perro de nieve': 'perro', Tamborilero: 'tambor', 'Muñeco falso': 'falso' },
    en = tabla('Enemigo');
  assert.equal(en.length, Object.keys(RIE.coste).length + 1);
  for (const [n, v, d, c] of en) {
    const k = de[n] || n.toLowerCase();
    assert.deepEqual([num(v), num(d), num(c)], [RIE.vMalo[k], RIE.dMalo[k], k === 'falso' ? undefined : RIE.desde[k] || 1], n);
  }
  const E = RIE.elite,
    con = (v) => String(v).replace('.', ',');
  assert.deepEqual(
    tabla('Élite').map(([n]) =>
      n
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''),
    ),
    Object.keys(ELITE),
  );
  dice(`Aguantan ${con(E.vida)} veces más, pegan un ${por(E.dano - 1)} más`);
  dice(`Cada ${E.cura.cada} s cura un ${por(E.cura.k)} a los demás a ${con(E.cura.r)} m`);
  dice(`te quita un ${por(E.roba)} de las galletas`);
  dice(`te dejan ${E.turbio} s sin poder curarte`);
  dice(
    `Desde la etapa ${RIE.robo.desde} se queda al llegar con un ${por(RIE.robo.parte)} de tus objetos, entre ${RIE.robo.min} y ${RIE.robo.max}`,
  );
  dice(`Cada ${con(JZO.tio.cada * 100)} % de vida que le quitas suelta algo`);
  dice(`hasta perder un ${por(JZO.raton.abierto)} de vida o pasar ${JZO.raton.dura} s`);
  dice(`se marcan ${con(JZO.tren.aviso)} s antes`);
  dice(`Cada dos pasadas se queda parado ${con(JZO.tren.para)} s`);
  assert.equal(JZO.tren.pasa, 2);
  dice(`Se dan ${EFE.cadena.paso} golpes de rebote por paso`);
  const N = REG.noche,
    V = tabla('Noche');
  assert.deepEqual(
    V.map(([, q]) => q),
    NOCHES,
  );
  assert.deepEqual(
    V.map(([, , q]) => parseInt(q.replace('−', '-'))),
    [N.vida, N.cupula - 1, N.caro - 1, N.corre - 1, N.cura - 1, N.oro - 1, N.cad - 1, N.mella].map((v) => Math.round(v * 100)),
  );
  dice(`Nunca baja del ${por(N.minimo)} del total`);
  const P = tabla('Pacto');
  assert.deepEqual(
    P,
    Object.values(PACTOS).map((p) => [p.n, p.b, p.m]),
  );
  assert.deepEqual(
    [PAC.cuernos, PAC.plomo, PAC.corona.quita, PAC.vela.recarga, PAC.impaciente, PAC.espejo.cada, PAC.corazon.cura, PAC.robado.cad],
    [{ dano: 2, vida: 0.5 }, { vida: 2, vel: 0.65 }, 0.12, 0.5, { carga: 2, radio: 0.5 }, 60, 0.05, 1.5],
    'los textos de los pactos llevan estos números a mano',
  );
  dice(`Da ${PAC.corona.da} galleta la mitad de las veces`);
  assert.equal(PAC.corona.sale, 0.5);
  assert.deepEqual(
    tabla('Remate'),
    Object.values(REMATES).map((q) => [q.n, q.d]),
  );
  dice(`un ${por(REMATE.mas)} de galletas y experiencia`);
  dice(`con menos de ${REMATE.dura} s entre uno y otro`);
  dice(`durante ${REMATE.gancho} s desde el tirón`);
  const G = RIE.golpe;
  dice(`sale uno cada ${con(RIE.cad)} s`);
  dice(`cada uno vuelve a los ${con(RIE.vuelve)} s`);
  dice(`el ${por(G.baston)} del daño; en la cabeza, el ${por(G.cabeza)}, y una patada, el ${por(G.patada)}`);
  dice(`te notan a ${RIE.vig.ve} m`);
  dice(`tardan ${con(RIE.vig.tarda)} s en reaccionar`);
  assert.equal(RIE.vig.agacha, 0.5);
  dice(`a los que estén a ${RIE.vig.grito} m`);
  dice(`Vuelven ${con(RIE.regen)} por segundo y ${con(RIE.regenNiv)} más por nivel`);
  dice(`Encender un tótem devuelve un ${por(RIE.curaTotem)}`);
  dice(`exponente ${con(RIE.paga)} frente a 1,25`);
  dice(`en Nevadita, un ${por(DIFICIL.suave.cura - 1)} más; en Ventisca, un ${por(1 - DIFICIL.dura.cura)} menos`);
  assert.equal(BOTIN.caldo.d, `Si no te pegan en ${RIE.caldo.tras} s, recuperas ${RIE.caldo.da} de vida por segundo`);
  assert.equal(BOTIN.hucha.s, `+${por(RIE.bolsa.sale)}`);
  assert.equal(BOTIN.baston.s, `+${por(EFE.repuesto)}`);
  assert.equal(
    BOTIN.medianoche.d,
    `Tras usar la Q, tus golpes se guardan ${EFE.eco} s. Luego estallan juntos, un ${por(EFE.guarda)} más fuertes`,
  );
  assert.equal(PERSONAJES.cardo.hab.lento.cd, `${CHAPU.bajas} bajas`);
  dice(`${por(1 - CHAPU.sale[0] - CHAPU.sale[1])} normal, ${por(CHAPU.sale[0])} raro y ${por(CHAPU.sale[1])} legendario`);
  dice(`dura ${CHAPU.dura} s y se rompe`);
  dice(`${TODAS.reloj.n}: ${TODAS.reloj.co.toLowerCase()} durante ${TODAS.reloj.dur} s. Recarga: ${TODAS.reloj.cdR} s`);
  assert.equal(BOTIN.ponche.s, `+${EFE.ponche}`);
  assert.equal(BOTIN.caramelo.d, `Tu disparo rebota hacia otro enemigo (${por(G.rebote)})`);
  assert.equal(px['Altar del desafío'][1], `Cinco enemigos, sus galletas y ${RIE.desafio} más`);
  const T = tabla('Travesura');
  assert.deepEqual(
    T.map(([n, d]) => [n, d]),
    Object.values(TRAVESURAS).map((t) => [t.n, t.d]),
  );
  dice(`${REG.enjambre.tope} a la vez como mucho`);
  dice(`${con(REG.elites.vida)} veces la normal. Pagan ${con(REG.elites.por)}`);
  dice(`${por(REG.aguinaldo.sale)} cada uno; los élites, ${por(REG.aguinaldo.elite)}`);
  dice(`Avisa ${REG.rencor.av} s en el suelo`);
  dice(
    `hasta ${RIE.tope}, y ${RIE.topes
      .slice(0, -1)
      .map(([, n]) => n)
      .join(', ')} y ${RIE.topes.at(-1)[1]} en los cuatro últimos tramos`,
  );
  const f = FRIO.map(([, n]) => n);
  dice(`Tramos: ${f.slice(0, -1).join(', ')} y ${f.at(-1)}`);
  assert.deepEqual(
    tabla('Jefe').map(([n]) => n.split(',')[0]),
    Object.values(JEFES).map((q) => q.n),
  );
});

test('Skup: lo que dice MODOS.md es lo que hace', () => {
  const por = (v) => `${Math.round(v * 100)} %`;
  const { baba: B, salto: Z, croac: K, garra: A } = SKUP,
    C = VEN.charco,
    N = PERSONAJES.skup.num,
    co = (n) => String(n).replace('.', ',');
  dice(`${N.vida} de vida, más ${N.vidaNiv} por nivel`);
  dice(`De 1 a ${VEN.tope} dosis; cada una hace ${co(VEN.d)} × base por segundo durante ${VEN.t} s`);
  dice(`a los ${VEN.salta.n} más cercanos en ${VEN.salta.r} m. Con ${VEN.tose.con} dosis o más, tose cada ${VEN.tose.cada} s`);
  dice(`Vuela ${co(B.vuela)} s y cae en ${co(B.r)} m a la redonda: ${co(B.d)} × base y 1 dosis, cada ${co(B.cada)} s`);
  dice(`cerca en ${C.en} s, den o no a alguien. Dura ${C.t} s y pone 1 dosis cada ${co(C.cada)} s, hasta ${C.hasta}`);
  dice(`${co(A.d)} × base, más un ${por(A.mas)} por dosis`);
  dice(`Hasta ${Z.lejos} m en ${co(Z.t)} s`);
  dice(`el radio sube de ${K.r[0]} a ${K.r[1]} m y el aturdimiento, de ${co(K.at[0])} a ${co(K.at[1])} s`);
  dice(`Corre un ${por(SKUP.corre - 1)} más si lleva ${co(SKUP.tras)} s sin atacar`);
  assert.equal(PERSONAJES.skup.hab.gancho.cd, `${co(Z.cd)} s`);
  assert.equal(PERSONAJES.skup.hab.lento.cd, `${K.cd} s`);
});

test('Lord Chupón: lo que dice MODOS.md es lo que hace', () => {
  const { aguja: A, corte: C, desgarro, arpon: R, mordisco: M, sangre: G, marca: K, banquete: B } = CHUPON,
    N = PERSONAJES.chupon.num,
    co = (n) => String(n).replace('.', ',');
  dice(`${N.vida} de vida, más ${N.vidaNiv} por nivel, y **no se cura solo**`);
  assert.equal(N.regen + N.regenNiv, 0);
  dice(`Beber cura un ${co(+(G.cura * 100).toFixed(2))} % de la vida por punto; lo que sobra llena el depósito, de 0 a ${G.tope}`);
  dice(`con ${K.pide} o más en el depósito, lo vacía entero y sigue con un ${K.vida * 100} % de vida y ${co(K.libre)} s`);
  dice(`Una vez cada ${K.cada} s`);
  dice(`De 1 a ${C.tope}, durante ${C.t} s; cada uno hace ${co(C.d)} × base por segundo`);
  dice(`${co(A.d)} × base y 1 corte cada una, a ${A.lejos} m como mucho, cada ${co(A.cada)} s`);
  dice(`desgarra: ${co(desgarro)} × base por corte`);
  dice(`Recarga: ${R.malo} s si agarra a un enemigo, ${R.pared} s si es otra cosa y ${co(R.nada)} s si falla`);
  dice(`${co(M.d)} × base, más ${co(M.mas)} por corte, y se los gasta. Da ${M.san} de sangre, más ${M.sanC} por corte`);
  dice(`cuenta como ${M.vuelo} cortes más. A los demás los empuja con ${co(M.roza)} × base. Nada le da durante ${co(M.libre)} s`);
  dice(`Con ${B.pide} de sangre abre el pecho y saca dos sierras: gasta ${B.gasta} por segundo, ${B.max} s como mucho`);
  dice(`corta a todos en ${co(B.r)} m, ${co(B.d)} × base y 1 corte cada ${co(B.cada)} s`);
  dice(`Corre un ${Math.round((B.corre - 1) * 100)} % más y el arpón recarga en ${R.banquete} s`);
  dice(`cada mordisco devuelve ${B.da} al depósito`);
  dice(`Las agujas de Lord Chupón, un ${RIE.activa.aguja * 100} %`);
  assert.equal(PERSONAJES.chupon.hab.gancho.cd, `${R.malo} s`);
  assert.equal(PERSONAJES.chupon.hab.lento.cd, `${B.pide} de sangre`);
});

test('Las ocas: lo que dice MODOS.md es lo que hacen', () => {
  const { lanza: L, pica: P, enfado: F, vuelo: V, garrota: G, silbido: Q } = OCAS,
    N = PERSONAJES.ocas.num,
    co = (n) => String(n).replace('.', ','),
    por = (n) => Math.round(n * 100);
  dice(`${N.vida} de vida, más ${N.vidaNiv} por nivel. Corre un ${por(1 - OCAS.corre)} % menos que Cardo`);
  dice(`Van ${OCAS.n} detrás de él`);
  dice(`saltan solas a otro a menos de ${P.salta} m, una única vez`);
  dice(`si él se aleja más de ${OCAS.correa} m`);
  dice(`deja fuera ${OCAS.susto} s a las que pille sueltas`);
  dice(`Cada ${F.cada} s picando, un enfado más, hasta ${F.tope}. Con cada uno pega un ${por(F.mas)} % más`);
  dice(`Cada una que lleva al lado le quita un ${por(OCAS.guarda)} % del daño`);
  dice(
    `Lanza una a ${L.lejos} m, cada ${co(L.cada)} s: ${co(L.d)} × base al llegar y luego picotazos de ${co(P.d)} × base cada ${co(P.cada)} s`,
  );
  dice(`sale siempre la última y pega un ${por(OCAS.jefa - 1)} % más`);
  dice(`${V.lejos[0]} m él solo y ${V.lejos[1]} m con las cinco`);
  dice(`${co(G.d)} × base, y todas las sueltas van a por ese y pican un ${por(G.prisa - 1)} % más deprisa durante ${G.marca} s`);
  dice(`un pasillo de ${Q.largo} × ${Q.ancho} m hacia donde apunta: ${co(Q.d)} × base cada una, más ${co(Q.mas)} por enfado`);
  dice(`llega ${co(Q.culo.tarda)} s tarde y cae de culo en ${co(Q.culo.r)} m a la redonda`);
  dice(`una oca más, hasta ${OCAS.tope}. A partir de ahí, cada copia les da a todas un ${por(OCAS.sobra)} % de daño`);
  dice(`en el Silbido, un ${por(RIE.activa.uve)} %; a picotazos, un ${por(P.a)} %`);
  assert.equal(PERSONAJES.ocas.hab.gancho.cd, `${V.cd} s`);
  assert.equal(PERSONAJES.ocas.hab.lento.cd, `${Q.cd} s`);
});

test('Tragaperras: lo que dice MODOS.md es lo que hace', () => {
  const { moneda: M, empujon: E, golpe: G, cobro: Q, carrerilla: C } = TRAGA,
    N = PERSONAJES.tragaperras.num,
    co = (n) => String(n).replace('.', ',');
  dice(`${N.vida} de vida, más ${N.vidaNiv} por nivel: el más frágil. Corre un ${Math.round((TRAGA.corre - 1) * 100)} % más que Cardo`);
  dice(`Son ${TRAGA.bolsa} y nunca se pierden`);
  dice(`la que da en alguien bota ${M.bota} m hacia él`);
  dice(`vuelve sola a los ${TRAGA.vuelve} s`);
  dice(
    `suman 1, hasta ${C.tope}, durante ${co(C.t)} s. Cada una da un ${C.vel * 100} % de velocidad y un ${C.d * 100} % de daño. Un golpe le quita ${C.quita}`,
  );
  dice(`${co(M.d)} × base, a ${M.lejos} m como mucho, cada ${co(M.cada)} s`);
  dice(`sale ${E.lejos} m hacia donde se mueve; ${E.largo} m si tiene detrás`);
  dice(`${E.cargas} cargas, ${E.cd} s cada una`);
  dice(`${co(G.d)} × base, más ${co(G.mas)} por moneda en la riñonera`);
  dice(`${co(Q.d)} × base cada una a cada uno que pillen. Recarga: ${co(Q.cd)} s`);
  dice(`Las monedas de Tragaperras, un ${RIE.activa.moneda * 100} % al ir y un ${RIE.activa.cobro * 100} % al volver`);
  assert.equal(PERSONAJES.tragaperras.hab.gancho.cd, `${E.cargas} de ${E.cd} s`);
  assert.equal(PERSONAJES.tragaperras.hab.lento.cd, `${co(Q.cd)} s`);
});
