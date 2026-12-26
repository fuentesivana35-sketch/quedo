// Arma tu cuarto: controles, cuenta y choques funcionan siempre; la escena 3D se monta si hay WebGL.
import { PIEZAS, COLORES, pieza, dinero, medidas } from '../data/tienda.js';
import { LIMITES, revisar, cuenta, lugarLibre, alinear, huella, base } from './logica.js';
import { agregar } from '../tienda/estado.js';
import { volar } from '../tienda/vuelo.js';

const $ = (s) => document.querySelector(s);
const INICIAL = () => ({ cuarto: { ancho: 4, largo: 3.5, alto: 2.6 }, items: [] });

let estado = INICIAL();
let historia = [];
let sel = null;
let noche = false;
let vista = matchMedia('(max-width: 900px)').matches ? 'arriba' : 'tres';
let serie = 1;
let escena = null; // API de la escena 3D

const copia = () => JSON.parse(JSON.stringify(estado));
function recordar(previo = copia()) {
  historia.push(previo);
  if (historia.length > 60) historia.shift();
}
const elegida = () => estado.items.find((i) => i.uid === sel);

export function poner(id, color) {
  if (estado.items.length >= 30) return anunciar('Son muchas piezas. Quita alguna antes de agregar otra.');
  recordar();
  const p = pieza(id);
  const it = { uid: serie++, id, color: p.elegible && p.colores.includes(color) ? color : p.colores[0], rot: 0, x: 0, z: 0 };
  Object.assign(it, lugarLibre(it, estado.items, estado.cuarto));
  estado.items.push(it);
  sel = it.uid;
  pintar({ nueva: it.uid });
}

export function cargarCuarto(preset) {
  recordar();
  estado = { cuarto: { ...preset.cuarto }, items: preset.items.map(([id, x, z, rot = 0, color]) => ({ uid: serie++, id, x, z, rot, color: color || pieza(id).colores[0] })) };
  sel = null;
  pintar({ armarTodo: true });
}

function anunciar(t) { $('#armador-voz').textContent = t; }

function mover(it, dx, dz) {
  const W = estado.cuarto.ancho * 50 + 60, L = estado.cuarto.largo * 50 + 60;
  it.x = Math.max(-W, Math.min(W, it.x + dx));
  it.z = Math.max(-L, Math.min(L, it.z + dz));
}

const acciones = {
  girar() { const it = elegida(); if (!it) return; recordar(); it.rot = (it.rot + 1) % 4; Object.assign(it, alinear(it, estado.cuarto)); pintar(); },
  duplicar() { const it = elegida(); if (!it) return; poner(it.id, it.color); const n = elegida(); n.rot = it.rot; Object.assign(n, lugarLibre(n, estado.items.filter((x) => x !== n), estado.cuarto)); pintar(); },
  quitar() { if (!elegida()) return; recordar(); estado.items = estado.items.filter((i) => i.uid !== sel); sel = null; pintar(); },
  deshacer() { const a = historia.pop(); if (!a) return; estado = a; if (!elegida()) sel = null; pintar(); },
  reiniciar() { recordar(); estado = INICIAL(); sel = null; noche = false; pintar(); },
  comprar() {
    if (!estado.items.length) return;
    for (const it of estado.items) agregar(it.id, it.color);
    volar($('[data-accion=comprar]'), estado.items.map((i) => i.id));
    location.hash = '';
    location.hash = 'carrito';
    anunciar('Las piezas ya están en tu carrito.');
  },
  guardar() { escena?.guardar(cuenta(estado.items).texto); },
  luz() { noche = !noche; pintar(); },
  vista() { vista = vista === 'arriba' ? 'tres' : 'arriba'; pintar(); },
};

function pintar(cambios = {}) {
  const { cuarto, items } = estado;
  const avisos = revisar(items, cuarto);
  const malas = new Set(avisos.flatMap((a) => a.uids));
  if (!items.some((i) => pieza(i.id).lampara)) noche = false;

  for (const k of ['ancho', 'largo', 'alto']) {
    const el = $(`#cuarto-${k}`);
    if (document.activeElement !== el) el.value = cuarto[k];
  }
  $('#puestas').innerHTML = items.length ? items.map((i) => {
    const n = items.filter((o) => o.id === i.id);
    return `<li><button type="button" data-uid="${i.uid}" aria-pressed="${i.uid === sel}" class="${malas.has(i.uid) ? 'mal' : ''}">${pieza(i.id).nombre}${n.length > 1 ? ' ' + (n.indexOf(i) + 1) : ''}${malas.has(i.uid) ? ' · no cabe' : ''}</button></li>`;
  }).join('') : '<li>Todavía no hay piezas. Elige una arriba.</li>';

  const it = elegida();
  $('#acabados').hidden = !it;
  if (it) {
    const p = pieza(it.id);
    $('#acabados-nombre').textContent = `${p.nombre} · ${medidas(p)}`;
    $('#acabados-lista').innerHTML = p.elegible
      ? p.colores.map((c) => `<button type="button" class="muestra" style="--c:${COLORES[c].hex}" data-color="${c}" aria-pressed="${it.color === c}">${COLORES[c].nombre}</button>`).join('')
      : `<span>${p.materiales}. Un solo acabado.</span>`;
    if (p.cuelga) $('#acabados-nombre').textContent += ` · cuelga a ${base(it, items, cuarto)} cm del piso`;
  }
  $('#avisos').innerHTML = avisos.length
    ? avisos.map((a) => `<li>${a.texto}</li>`).join('')
    : `<li class="bien">${items.length ? 'Todo cabe, según las medidas.' : 'Las medidas se revisan al poner piezas.'}</li>`;
  const c = cuenta(items);
  $('#cuenta-filas').innerHTML = c.lineas.map((l) => `<tr><td>${l.nombre}${l.cantidad > 1 ? ' × ' + l.cantidad : ''}</td><td>${dinero(l.total)}</td></tr>`).join('');
  $('#cuenta-total').textContent = dinero(c.total);
  $('#nota-colchon').hidden = !items.some((i) => i.id === 'sueno');

  const hayLampara = items.some((i) => pieza(i.id).lampara);
  const bl = $('[data-accion=luz]');
  bl.hidden = !hayLampara;
  bl.textContent = noche ? 'Volver al día' : 'Encender las lámparas';
  $('#frase-noche').textContent = noche ? 'Hoy no salgas.' : '';
  $('.marco-3d').classList.toggle('noche', noche);
  $('[data-accion=vista]').textContent = vista === 'arriba' ? 'Admirar en 3D' : 'Vista desde arriba';
  $('[data-accion=deshacer]').disabled = !historia.length;
  $('[data-accion=comprar]').disabled = !items.length;
  for (const a of ['girar', 'duplicar', 'quitar']) $(`[data-accion=${a}]`).disabled = !it;
  if (avisos.length) anunciar(avisos.map((a) => a.texto).join(' '));
  else anunciar(it ? `${pieza(it.id).nombre} elegida. Total ${dinero(c.total)}.` : `Total ${dinero(c.total)}.`);
  escena?.actualizar({ estado, sel, noche, vista, malas, ...cambios });
}

export function iniciarArmador() {
  $('#catalogo-mini').innerHTML = PIEZAS.filter((p) => p.es3d)
    .map((p) => `<button type="button" data-id="${p.id}" aria-label="Agregar ${p.nombre}, ${p.tipo}, ${dinero(p.precio)}"><img src="/img/${p.id}-s.webp" alt="" loading="lazy">${p.nombre}</button>`).join('');
  $('#catalogo-mini').onclick = (e) => { const b = e.target.closest('button'); if (b) poner(b.dataset.id); };
  $('#puestas').onclick = (e) => { const b = e.target.closest('button'); if (b) { sel = +b.dataset.uid; pintar(); $(`#puestas [data-uid="${sel}"]`)?.focus(); } };
  $('#acabados-lista').onclick = (e) => {
    const b = e.target.closest('[data-color]'), it = elegida();
    if (!b || !it || it.color === b.dataset.color) return;
    recordar(); it.color = b.dataset.color; pintar({ ola: it.uid });
  };
  $('#armador').addEventListener('click', (e) => { const a = e.target.closest('[data-accion]'); if (a) acciones[a.dataset.accion](); });
  for (const k of ['ancho', 'largo', 'alto']) {
    $(`#cuarto-${k}`).addEventListener('change', (e) => {
      const [min, max] = LIMITES[k], v = parseFloat(String(e.target.value).replace(',', '.'));
      if (Number.isFinite(v)) { recordar(); estado.cuarto[k] = Math.round(Math.max(min, Math.min(max, v)) * 100) / 100; }
      e.target.value = estado.cuarto[k];
      pintar();
    });
  }
  // Teclado: flechas mueven, R gira, D duplica, Supr quita.
  $('#armador').addEventListener('keydown', (e) => {
    const it = elegida();
    if (!it || e.target.matches('input, select') || e.ctrlKey || e.metaKey) return;
    const paso = e.shiftKey ? 25 : 5;
    const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[e.key];
    if (d) { e.preventDefault(); recordar(); mover(it, ...d); pintar(); $(`#puestas [data-uid="${sel}"]`)?.focus(); }
    else if (e.key.toLowerCase() === 'r') acciones.girar();
    else if (e.key.toLowerCase() === 'd') acciones.duplicar();
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); acciones.quitar(); }
  });
  pintar();
}

export async function montarEscena(canvas) {
  const { crearEscena } = await import('./armador3d.js');
  escena = crearEscena(canvas, {
    elegir(uid) { sel = uid; pintar(); },
    luz() { acciones.luz(); },
    arrastrar(uid, x, z) { const it = estado.items.find((i) => i.uid === uid); if (it) { mover(it, x - it.x, z - it.z); pintar({ arrastrando: uid }); } },
    empezar: () => copia(),
    soltar(uid, previo) {
      const it = estado.items.find((i) => i.uid === uid);
      if (!it) return;
      recordar(previo);
      Object.assign(it, alinear(it, estado.cuarto));
      pintar();
    },
  });
  pintar();
}

export const huellaDe = huella;
export const depurar = () => ({ estado, sel, noche, vista });
