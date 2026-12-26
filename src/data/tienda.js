// ÚNICO archivo para editar muebles, precios, envío y dirección.
// Medidas en centímetros: ancho × fondo × alto. Precios ficticios en pesos mexicanos.

export const ENVIO = { nombre: 'Envío a domicilio en San Luis Potosí', precio: 590 };
export const RECOGER = { nombre: 'Recoger en tienda', precio: 0 };

export const DIRECCION = [
  'Quedo San Luis Potosí',
  'Calle del Buen Descanso 84, Col. Los Anillos',
  'C.P. 00000, San Luis Potosí, S.L.P.',
];

export const COLORES = {
  roble: { nombre: 'Roble', hex: '#BC8C5F' },
  nogal: { nombre: 'Nogal', hex: '#4A2D1C' },
  laca: { nombre: 'Laca', hex: '#7A3F14' },
  laton: { nombre: 'Latón', hex: '#C6A45C' },
  boucle: { nombre: 'Bouclé', hex: '#EFE8DB' },
  malva: { nombre: 'Malva', hex: '#B0868C' },
  caramelo: { nombre: 'Caramelo', hex: '#944F20' },
};

export const CUIDADO = {
  roble: 'Roble: aceite mate. Se limpia con paño seco.',
  nogal: 'Nogal: evita el sol directo.',
  laca: 'Laca: usa portavasos con lo caliente.',
  laton: 'Latón: cambia de tono con el tiempo. No lleva pulidor.',
  boucle: 'Bouclé: funda desmontable, lavado en frío.',
};

export const CATEGORIAS = ['Sillas y bancos', 'Sofás y sillones', 'Mesas', 'Recámara y guardado', 'Luz y detalles'];

// colores: círculos del catálogo. elegible: false cuando describen la composición.
const p = (id, nombre, tipo, cat, w, d, h, precio, materiales, colores, desc, extra = {}) =>
  ({ id, nombre, tipo, cat: CATEGORIAS[cat], w, d, h, precio, materiales, colores, desc, elegible: colores.length > 1, es3d: false, ...extra });
const tres = { es3d: true };
const fijo = { es3d: true, elegible: false };

export const PIEZAS = [
  p('pausa', 'Pausa', 'Silla', 0, 50, 40, 84, 8900, 'Roble macizo y bouclé', ['roble', 'nogal'], 'La pieza que dio forma a nuestro logotipo. Se reconoce de perfil.', tres),
  p('charla', 'Charla', 'Silla de comedor', 0, 50, 48, 85, 4200, 'Roble y bouclé', ['roble', 'nogal'], 'Para la sobremesa que se alarga. Respaldo de media luna.', tres),
  p('ratito', 'Ratito', 'Taburete', 0, 43, 43, 48, 3400, 'Roble y bouclé', ['roble', 'nogal', 'malva'], 'Asiento, buró de paso o mesa para el café. Según el rato.', tres),
  p('visita', 'Visita', 'Banca', 0, 110, 36, 42, 6800, 'Roble macizo', ['roble'], 'Dos arcos y una losa. Va en la entrada, en el comedor o al pie de la cama.'),
  p('antojo', 'Antojo', 'Banco alto', 0, 42, 42, 78, 3900, 'Nogal, latón y bouclé', ['nogal', 'caramelo'], 'A la altura de la barra, con aro de latón para los pies.', { elegible: false }),
  p('nube', 'Nube', 'Puf', 0, 74, 74, 42, 3900, 'Bouclé y base de nogal', ['caramelo', 'malva', 'boucle'], 'Redondo por todos lados. No tiene un frente, así que nunca está mal puesto.', tres),
  p('siesta', 'Siesta', 'Sofá de tres plazas', 1, 190, 86, 80, 32900, 'Roble y bouclé', ['boucle', 'malva'], 'Brazos de anillo y cojines hondos. Deja que alguien se acueste entero.', tres),
  p('domingo', 'Domingo', 'Sillón', 1, 96, 92, 64, 16900, 'Bouclé y base de nogal', ['malva', 'caramelo', 'boucle'], 'Un respaldo que abraza. Se llama Domingo; trátalo como tal.', tres),
  p('duo', 'Dúo', 'Sofá de dos plazas', 1, 140, 86, 80, 24500, 'Roble, nogal y bouclé', ['malva', 'boucle'], 'El hermano compacto de Siesta, para salas chicas o lecturas compartidas.'),
  p('novela', 'Novela', 'Diván', 1, 175, 74, 72, 21900, 'Bouclé y base de roble', ['boucle', 'caramelo'], 'Un rollo para la cabeza y metro y medio para lo demás.'),
  p('merienda', 'Merienda', 'Mesa de comedor', 2, 200, 95, 74, 24900, 'Roble macizo', ['roble', 'nogal'], 'Seis personas sin esquinas de por medio.', tres),
  p('sobremesa', 'Sobremesa', 'Mesa de centro', 2, 92, 92, 36, 9800, 'Madera laqueada', ['laca', 'malva'], 'Laca brillante sobre tres columnas. Refleja la tarde.', tres),
  p('cafecito', 'Cafecito', 'Mesa auxiliar', 2, 47, 47, 51, 3200, 'Madera laqueada', ['malva', 'laca'], 'Lo justo para una taza, un libro y los lentes.', tres),
  p('desvelo', 'Desvelo', 'Escritorio', 2, 135, 60, 75, 14500, 'Roble, nogal y latón', ['roble'], 'Un arco de un lado, dos cajones del otro y espacio libre para las piernas.'),
  p('paso', 'Paso', 'Consola', 2, 125, 34, 85, 8700, 'Nogal macizo', ['nogal', 'roble'], 'Cuatro anillos sostienen una repisa. Para dejar las llaves con ceremonia.'),
  p('sueno', 'Sueño', 'Cama', 3, 168, 220, 112, 28900, 'Roble y bouclé', ['roble', 'boucle'], 'Dos respaldos redondos, uno por persona. Para colchón queen, no incluido.', { ...fijo, nota: 'Colchón y ropa de cama no incluidos.' }),
  p('vela', 'Vela', 'Buró', 3, 47, 47, 51, 4600, 'Nogal, laca y latón', ['nogal'], 'Un cilindro con cajón y tapa de laca.', tres),
  p('orden', 'Orden', 'Cómoda', 3, 92, 47, 104, 15900, 'Roble y laca', ['roble'], 'Cuatro cajones anchos. Lo demás es cosa tuya.'),
  p('tertulia', 'Tertulia', 'Credenza', 3, 165, 44, 75, 19800, 'Nogal y latón', ['nogal'], 'Tres puertas con aro de latón. Guarda la vajilla buena y también la otra.'),
  p('silencio', 'Silencio', 'Librero', 3, 94, 33, 135, 12400, 'Roble macizo', ['roble'], 'Seis nichos iguales. Recomendamos dejar uno vacío.', tres),
  p('rincon', 'Rincón', 'Lámpara de pie', 4, 42, 42, 166, 5900, 'Latón cepillado', ['laton'], 'Una cúpula y un tallo. Convierte cualquier esquina en lugar.', { ...tres, lampara: true }),
  p('luciernaga', 'Luciérnaga', 'Lámpara de mesa', 4, 34, 34, 46, 2800, 'Latón y laca', ['laton', 'laca'], 'La versión de buró de Rincón, con base laqueada.', { ...fijo, lampara: true }),
  p('luna', 'Luna', 'Lámpara colgante', 4, 58, 9, 58, 4700, 'Latón y difusor blanco', ['laton'], 'Un anillo de luz con aro de latón. Cuelga sobre la mesa y no pide nada más.', { ...tres, lampara: true, cuelga: true }),
  p('bienvenida', 'Bienvenida', 'Perchero', 4, 40, 40, 176, 2900, 'Nogal, latón y laca', ['nogal'], 'Tres brazos, tres colores. El abrigo se queda aquí.'),
  p('mirada', 'Mirada', 'Espejo de piso', 4, 74, 5, 178, 6900, 'Roble y espejo', ['roble'], 'Un arco de cuerpo entero que duplica la luz.', tres),
];

export const pieza = (id) => PIEZAS.find((x) => x.id === id);
export const dinero = (n) => '$' + n.toLocaleString('en-US');
export const medidas = (x) => `${x.w} × ${x.d} × ${x.h} cm`;

export function cuidados(x) {
  const t = x.materiales.toLowerCase();
  const lista = [];
  if (t.includes('roble')) lista.push(CUIDADO.roble);
  if (t.includes('nogal')) lista.push(CUIDADO.nogal);
  if (t.includes('laca') || t.includes('laquead')) lista.push(CUIDADO.laca);
  if (t.includes('latón')) lista.push(CUIDADO.laton);
  if (t.includes('bouclé')) lista.push(CUIDADO.boucle);
  return lista;
}
