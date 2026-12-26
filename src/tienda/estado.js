// Carrito y entrega. Solo guarda piezas, colores y cantidades; ningún dato personal.
import { PIEZAS, pieza, ENVIO, RECOGER } from '../data/tienda.js';

const CLAVE = 'quedo-carrito';
const leer = () => {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE));
    return { lineas: (d?.lineas || []).filter((l) => PIEZAS.some((p) => p.id === l.id) && l.n > 0), entrega: d?.entrega === 'recoger' ? 'recoger' : 'envio' };
  } catch { return { lineas: [], entrega: 'envio' }; }
};
export const carrito = leer();
const oyentes = [];
export const alCambiar = (f) => (oyentes.push(f), f());
function cambio() {
  try { localStorage.setItem(CLAVE, JSON.stringify(carrito)); } catch { /* sin almacenamiento */ }
  oyentes.forEach((f) => f());
}

export function agregar(id, color, n = 1) {
  const p = pieza(id), c = p.colores.includes(color) && p.elegible ? color : p.colores[0];
  const l = carrito.lineas.find((x) => x.id === id && x.color === c);
  if (l) l.n = Math.min(99, l.n + n);
  else carrito.lineas.push({ id, color: c, n });
  cambio();
}
export function cantidad(i, n) {
  if (n <= 0) carrito.lineas.splice(i, 1);
  else carrito.lineas[i].n = Math.min(99, n);
  cambio();
}
export function cambiarColor(i, color) {
  const l = carrito.lineas[i];
  const otra = carrito.lineas.find((x) => x !== l && x.id === l.id && x.color === color);
  if (otra) { otra.n = Math.min(99, otra.n + l.n); carrito.lineas.splice(i, 1); }
  else l.color = color;
  cambio();
}
export const elegirEntrega = (e) => { carrito.entrega = e; cambio(); };
export const vaciar = () => { carrito.lineas = []; cambio(); };

export function totales() {
  const muebles = carrito.lineas.reduce((s, l) => s + pieza(l.id).precio * l.n, 0);
  const envio = muebles && carrito.entrega === 'envio' ? ENVIO.precio : RECOGER.precio;
  return { muebles, envio, total: muebles + envio, unidades: carrito.lineas.reduce((s, l) => s + l.n, 0) };
}
