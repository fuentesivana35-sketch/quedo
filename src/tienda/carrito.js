// Carrito, entrega, dirección y pago simulado. Funciona sin 3D.
import { COLORES, pieza, dinero, ENVIO, RECOGER, DIRECCION } from '../data/tienda.js';
import { carrito, alCambiar, cantidad, cambiarColor, elegirEntrega, vaciar, totales } from './estado.js';
import { mapa, fachada, escenaEntrega } from './dibujos.js';
import { icono } from '../marca/logo.js';

const $ = (s) => document.querySelector(s);
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function pintar() {
  const t = totales();
  document.querySelectorAll('[data-unidades]').forEach((el) => { el.textContent = t.unidades; el.hidden = !t.unidades; });
  $('#renglones').innerHTML = carrito.lineas.length ? carrito.lineas.map((l, i) => {
    const p = pieza(l.id);
    return `<li class="renglon" data-i="${i}"><img src="/img/${p.id}-s.webp" alt="">
      <div><h3>${p.nombre} <small>${p.tipo}</small></h3><div class="controles">
        ${p.elegible ? `<select aria-label="Color de ${p.nombre}">${p.colores.map((c) => `<option value="${c}"${c === l.color ? ' selected' : ''}>${COLORES[c].nombre}</option>`).join('')}</select>` : `<small>${p.materiales}</small>`}
        <button type="button" class="paso" data-n="-1" aria-label="Quitar una ${p.nombre}">−</button><output>${l.n}</output><button type="button" class="paso" data-n="1" aria-label="Agregar una ${p.nombre}">+</button>
      </div>${p.nota ? `<small>${p.nota}</small>` : ''}</div>
      <strong>${dinero(p.precio * l.n)}</strong></li>`;
  }).join('') : '<li>Tu carrito está vacío. <a href="#tienda">Ver las piezas</a></li>';
  document.querySelectorAll('[name=entrega]').forEach((r) => (r.checked = r.value === carrito.entrega));
  const envio = carrito.entrega === 'envio';
  $('#resumen').innerHTML = `Muebles ${dinero(t.muebles)} + ${envio ? `envío ${dinero(t.envio)}` : 'recoger en tienda $0'} = <strong>${dinero(t.total)}</strong>`;
  $('#pagar').disabled = !carrito.lineas.length;
}

let animacion;
async function animar(envio) {
  const caja = $('#entrega-anim');
  caja.hidden = false;
  caja.querySelector('.escena-svg').innerHTML = envio ? escenaEntrega() : fachada();
  if (!envio) return;
  const s = (q) => caja.querySelector(q);
  const { default: gsap } = await import('gsap');
  animacion?.kill();
  if (quieto()) {
    gsap.set(s('.paquete'), { attr: { transform: 'translate(440 154)' } });
    gsap.set(s('.puerta'), { opacity: 0 }); gsap.set(s('.luz-casa'), { opacity: 1 });
    return;
  }
  const pos = { x: 62 };
  animacion = gsap.timeline()
    .to(s('.noche'), { opacity: 0.45, duration: 0.9 })
    .to(pos, { x: 440, duration: 1.8, ease: 'power2.inOut', onUpdate: () => s('.paquete').setAttribute('transform', `translate(${pos.x} 154)`) })
    .to(s('.puerta'), { attr: { height: 0 }, duration: 0.9, ease: 'power3.out' })
    .to(s('.luz-casa'), { opacity: 1, duration: 0.9 }, '<')
    .to(s('.noche'), { opacity: 0, duration: 1.2 }, '<');
}

export function iniciarCarrito() {
  $('#mapa').innerHTML = mapa();
  $('#fachada').innerHTML = fachada();
  $('#direccion').innerHTML = DIRECCION.join('<br>');
  $('#e-envio').textContent = `${ENVIO.nombre}: ${dinero(ENVIO.precio)} (precio ficticio)`;
  $('#e-recoger').textContent = `${RECOGER.nombre}: gratis`;
  $('#e-envio').insertAdjacentHTML('beforebegin', icono('envio'));
  $('#e-recoger').insertAdjacentHTML('beforebegin', icono('tienda'));
  $('#renglones').onclick = (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    const i = +b.closest('[data-i]').dataset.i, signo = b.dataset.n;
    cantidad(i, carrito.lineas[i].n + +signo);
    $(`#renglones [data-i="${i}"] [data-n="${signo}"]`)?.focus();
  };
  $('#renglones').onchange = (e) => { if (e.target.matches('select')) cambiarColor(+e.target.closest('[data-i]').dataset.i, e.target.value); };
  document.querySelectorAll('[name=entrega]').forEach((r) => (r.onchange = () => { elegirEntrega(r.value); $('#confirmacion').hidden = true; $('#entrega-anim').hidden = true; }));
  // Pago de mentira: nada se envía ni se guarda.
  $('#pago').onsubmit = (e) => {
    e.preventDefault();
    if (!carrito.lineas.length) return;
    const t = totales(), envio = carrito.entrega === 'envio';
    e.target.reset();
    const c = $('#confirmacion');
    c.hidden = false;
    c.innerHTML = `<h3>Pedido simulado</h3><p>No se hizo ningún cobro ni se guardaron tus datos. Quedo es una marca ficticia.</p>
      <p>Total simulado: <strong>${dinero(t.total)}</strong>. ${envio ? 'Envío a domicilio en San Luis Potosí.' : 'Recoges en ' + DIRECCION.join(', ') + ' (dirección ficticia).'}</p>`;
    vaciar();
    animar(envio);
    c.focus();
  };
  $('#repetir').onclick = () => animar(!!$('#entrega-anim .paquete'));
  alCambiar(pintar);
}
