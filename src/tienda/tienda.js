// Tienda y ficha. No depende del 3D: el visor se carga solo si se pide.
import { PIEZAS, COLORES, CATEGORIAS, pieza, dinero, medidas, cuidados } from '../data/tienda.js';
import { agregar } from './estado.js';
import { volar } from './vuelo.js';

const $ = (s) => document.querySelector(s);
const ANCHAS = ['siesta', 'sueno', 'merienda'];
const MATERIALES = ['Roble', 'Nogal', 'Laca', 'Latón', 'Bouclé', 'Espejo'];
const PRECIOS = { todos: [0, Infinity], a: [0, 5000], b: [5000, 10000], c: [10000, 20000], d: [20000, Infinity] };
const tiene = (p, m) => {
  const t = p.materiales.toLowerCase();
  return m === 'Laca' ? /laca|laquead/.test(t) : t.includes(m.toLowerCase());
};

function pintar() {
  const cat = $('#f-cat').value, mat = $('#f-mat').value, [min, max] = PRECIOS[$('#f-precio').value], orden = $('#f-orden').value;
  const lista = PIEZAS.filter((p) => (!cat || p.cat === cat) && (!mat || tiene(p, mat)) && p.precio >= min && p.precio < max);
  if (orden) lista.sort((a, b) => (orden === 'menor' ? a.precio - b.precio : b.precio - a.precio));
  $('#repisa').innerHTML = lista.map((p) => `<article class="tarjeta${ANCHAS.includes(p.id) ? ' ancha' : ''}">
    <button type="button" class="abrir" data-id="${p.id}">
      <span class="nicho"><img src="/img/${p.id}-s.webp" alt="${p.nombre}, ${p.tipo.toLowerCase()}" loading="lazy" width="640" height="640"></span>
      <h3><span>${p.nombre}</span><span>${dinero(p.precio)}</span></h3>
      <span class="tipo">${p.tipo} · ${medidas(p)}</span>
    </button></article>`).join('');
  $('#cuantas').textContent = lista.length ? `${lista.length} ${lista.length === 1 ? 'pieza' : 'piezas'}` : 'Ninguna pieza con esos filtros. Cambia uno.';
}

// Frente (ancho × alto) y planta (ancho × fondo), a escala.
function esquema(p) {
  const k = 170 / Math.max(p.w, p.h, p.d), w = p.w * k, h = p.h * k, d = p.d * k, x2 = w + 70;
  const t = (x, y, txt, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${txt}</text>`;
  return `<svg class="esquema" viewBox="-6 -22 ${x2 + w + 50} ${Math.max(h, d) + 52}" role="img" aria-label="Ancho ${p.w}, fondo ${p.d} y alto ${p.h} centímetros" fill="none" stroke="currentColor" stroke-width="1.5">
  <rect x="0" y="0" width="${w}" height="${h}" rx="4"/><path d="M-6 ${h}H${w + 6}" stroke-width="4"/>
  <rect x="${x2}" y="0" width="${w}" height="${d}" rx="${['nube', 'sobremesa', 'cafecito', 'vela', 'rincon', 'luciernaga', 'ratito'].includes(p.id) ? d / 2 : 4}"/>
  <g fill="currentColor" stroke="none" font-family="Familjen Grotesk, sans-serif" font-size="11">
  ${t(w / 2, h + 18, `${p.w} cm`)}${t(w + 6, h / 2, `${p.h}`, 'start')}${t(x2 + w / 2, d + 18, `${p.w} cm`)}${t(x2 + w + 6, d / 2 + 4, `${p.d}`, 'start')}
  ${t(w / 2, -10, 'Frente')}${t(x2 + w / 2, -10, 'Desde arriba')}</g></svg>`;
}

let visor = null;
export function abrirFicha(id) {
  const p = pieza(id), d = $('#ficha');
  let color = p.colores[0];
  d.innerHTML = `<button type="button" class="cerrar" aria-label="Cerrar ficha">×</button>
  <div class="ficha-cuerpo">
    <div class="ficha-vista"><img src="/img/${p.id}.webp" alt="${p.nombre} en el catálogo">
      ${p.es3d ? '<button type="button" class="boton claro" data-girar>Girar en 3D</button>' : ''}</div>
    <div class="ficha-texto">
      <h2 id="ficha-titulo">${p.nombre}</h2><p class="etiqueta">${p.tipo}</p>
      <p class="entrada">${p.desc}</p>
      <p class="etiqueta">${medidas(p)} (ancho × fondo × alto)</p>${esquema(p)}
      <h3>Materiales</h3><p>${p.materiales}.${p.nota ? ' ' + p.nota : ''}</p>
      <h3>Cuidado</h3><ul>${cuidados(p).map((c) => `<li>${c}</li>`).join('')}</ul>
      <h3>${p.elegible ? 'Color' : 'Acabado'}</h3>
      <div class="muestras">${p.colores.map((c) => p.elegible
        ? `<button type="button" class="muestra" style="--c:${COLORES[c].hex}" data-color="${c}" aria-pressed="${c === color}">${COLORES[c].nombre}</button>`
        : `<span class="muestra" style="--c:${COLORES[c].hex}">${COLORES[c].nombre}</span>`).join('')}</div>
      <p class="precio">${dinero(p.precio)}</p>
      <p><button type="button" class="boton" data-quedo>Me quedo con ella</button>
      ${p.es3d ? '<button type="button" class="boton linea" data-probar>Probar en mi cuarto</button>' : ''}</p>
      <p class="etiqueta" role="status" data-voz></p>
    </div></div>`;
  d.querySelector('.cerrar').onclick = () => d.close();
  d.onclick = async (e) => {
    if (e.target === d) return d.close();
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.color) {
      color = b.dataset.color;
      d.querySelectorAll('[data-color]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      visor?.color(color);
    } else if ('quedo' in b.dataset) {
      agregar(p.id, color);
      volar(d.querySelector('.ficha-vista'), [p.id]);
      d.querySelector('[data-voz]').textContent = `${p.nombre} ya está en tu carrito.`;
    } else if ('probar' in b.dataset) {
      d.close();
      const { poner } = await import('../tres/armador.js');
      poner(p.id, color);
      document.getElementById('armador').scrollIntoView();
    } else if ('girar' in b.dataset) {
      b.disabled = true;
      try {
        const { crearVisor } = await import('../tres/visor.js');
        if (!d.open) return;
        visor = crearVisor(d.querySelector('.ficha-vista'), p.id, color);
        d.querySelector('.ficha-vista img').hidden = true;
        b.textContent = 'Arrastra para girar';
      } catch { b.textContent = 'No se pudo abrir el 3D'; }
    }
  };
  d.onclose = () => { visor?.cerrar(); visor = null; d.innerHTML = ''; };
  d.showModal();
}

export function iniciarTienda() {
  $('#f-cat').innerHTML += CATEGORIAS.map((c) => `<option>${c}</option>`).join('');
  $('#f-mat').innerHTML += MATERIALES.map((c) => `<option>${c}</option>`).join('');
  $('#filtros').onchange = pintar;
  $('#filtros').onsubmit = (e) => e.preventDefault();
  $('#repisa').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) abrirFicha(b.dataset.id); };
  // Las piezas pasan de lado, con nombre y precio.
  $('#carril').innerHTML = PIEZAS.map((p) => `<button type="button" data-id="${p.id}"><img src="/img/${p.id}-s.webp" alt="" loading="lazy" width="640" height="640"><span><b>${p.nombre}</b><b>${dinero(p.precio)}</b></span></button>`).join('');
  $('#carril').onclick = (e) => { const b = e.target.closest('[data-id]'); if (b) abrirFicha(b.dataset.id); };
  pintar();
}
