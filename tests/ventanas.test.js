import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lee = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ui = lee('src/ui/ui.js'),
  css = lee('src/ui/estilos.css'),
  html = lee('index.html');
/** Lo que declara la primera regla con ese selector exacto. */
const regla = (s) => css.match(new RegExp(`(?:^|\\n)${s.replace(/[.#]/g, '\\$&')} \\{([^}]*)\\}`))?.[1] || '';

test('ventanas: todas salen de la misma hoja, que nunca pasa del alto de la pantalla', () => {
  const l = ui.split(/\bcapa\(/).slice(1);
  assert.ok(l.length >= 13, `solo hay ${l.length}`);
  /* `hoja` va nada más abrir el paréntesis o tras elegir cuál de las dos */
  for (const q of l) assert.match(q.slice(0, 60), /hoja\(/, 'una ventana sin `hoja` se puede cortar');
  /* título y botones fijos; se desliza lo de en medio, y nada más */
  assert.match(regla('#capa'), /overflow: hidden/);
  assert.match(regla('#capa'), /minmax\(0, 1fr\)/);
  assert.match(regla('.pa'), /max-height: 100%/);
  assert.match(regla('.cu'), /min-height: 0/);
  assert.match(regla('.cu'), /overflow: hidden auto/);
  assert.match(regla('.fi'), /flex: none/);
});

test('ventanas: con Esc o la B del mando se sale de todas, menos de los finales y de las que piden elegir', () => {
  /* cada hoja, hasta la siguiente */
  const sin = ui
    .split(/\bhoja\(/)
    .slice(1)
    .filter((q) => !q.includes('data-esc'))
    .map((q) => q.match(/'([^']+)'/)?.[1]);
  assert.deepEqual(sin, ['Has caído', 'En casa para cenar', '¿Por dónde vas?', 'Elige dos mejoras']);
});

test('menú: dos modos, el reto, el baúl y los ajustes', () => {
  const m = html.match(/<div id="menu"[\s\S]*?<\/ul>/)?.[0] || html;
  const l = [...m.matchAll(/<button[^>]*id="(\w+)"/g)].map((q) => q[1]).filter((q) => /^(jugar|a[A-Z]|reto|seguir|nueva|desp)/.test(q));
  assert.deepEqual(l, ['jugar', 'aRie', 'reto', 'aBau', 'aAj']);
  for (const k of ['despensa', 'cuaderno', 'lab']) assert.ok(ui.includes(`opcion('${k}'`), `falta ${k} en el baúl`);
});
