import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PIEZAS, pieza } from '../src/data/tienda.js';
import { revisar, cuenta, alinear, lugarLibre, base } from '../src/tres/logica.js';

const cuarto = { ancho: 4, largo: 3.5, alto: 2.6 };
let n = 0;
const it = (id, x = 0, z = 0, rot = 0) => ({ uid: ++n, id, x, z, rot });

test('catálogo: 25 muebles, 16 en 3D y precios de la lista', () => {
  assert.equal(PIEZAS.length, 25);
  assert.equal(PIEZAS.filter((p) => p.es3d).length, 16);
  assert.equal(PIEZAS.reduce((s, p) => s + p.precio, 0), 293200);
  assert.equal(pieza('siesta').precio, 32900);
});

test('cuenta del ejemplo: $32,600', () => {
  const c = cuenta([it('domingo'), it('sobremesa'), it('rincon')]);
  assert.equal(c.total, 32600);
  assert.equal(c.texto, 'Domingo $16,900 + Sobremesa $9,800 + Rincón $5,900 = $32,600');
});

test('choques con medidas exactas', () => {
  // Siesta (190) y Silencio (94): se tocan a 142 cm entre centros.
  assert.equal(revisar([it('siesta', 0, 0), it('silencio', 142, 0)], { ...cuarto, ancho: 6 }).length, 0);
  const a = revisar([it('siesta', 0, 0), it('silencio', 134, 0)], { ...cuarto, ancho: 6 });
  assert.equal(a.length, 1);
  assert.match(a[0].texto, /Siesta choca con Silencio.*8 cm/);
});

test('paredes, giro y techo', () => {
  assert.match(revisar([it('siesta', 120, 0)], cuarto)[0].texto, /se sale 15 cm por la pared derecha/);
  assert.equal(revisar([it('siesta', 157, 0, 1)], cuarto).length, 0);
  assert.match(revisar([it('mirada', 0, 0)], { ...cuarto, alto: 1.7 })[0].texto, /no cabe bajo un techo/);
});

test('círculos: dos piezas redondas en diagonal no chocan', () => {
  assert.equal(revisar([it('nube', 0, 0), it('nube', 55, 55)], cuarto).length, 0);
});

test('Luciérnaga se apoya sobre el buró y Luna cuelga', () => {
  const items = [it('vela', 0, 0), it('luciernaga', 0, 0), it('luna', 100, 0)];
  assert.equal(base(items[1], items, cuarto), 51);
  assert.equal(base(items[2], items, cuarto), 150);
  assert.equal(revisar(items, cuarto).length, 0);
});

test('la silla entra bajo la mesa, pero no con el respaldo', () => {
  assert.equal(revisar([it('merienda'), it('charla', 0, 55, 2)], cuarto).length, 0);
  assert.equal(revisar([it('merienda'), it('charla', 0, 55, 0)], cuarto).length, 1);
});

test('alinear a la pared y lugar libre', () => {
  assert.deepEqual(alinear(it('siesta', -100, -126), cuarto), { x: -105, z: -132 });
  const items = [it('siesta', 0, -132)];
  const libre = lugarLibre(it('domingo'), items, cuarto);
  assert.equal(revisar([...items, { uid: 99, id: 'domingo', rot: 0, ...libre }], cuarto).length, 0);
});

test('los tres cuartos de la casa caben sin avisos', async () => {
  const { CUARTOS } = await import('../src/data/cuartos.js');
  for (const [nombre, c] of Object.entries(CUARTOS)) {
    const items = c.items.map(([id, x, z, rot = 0]) => it(id, x, z, rot));
    assert.deepEqual(revisar(items, c.cuarto).map((a) => a.texto), [], nombre);
  }
});
