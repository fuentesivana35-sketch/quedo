import './estilos/sistema.css';
import 'lenis/dist/lenis.css';
import { logo, isotipo } from './marca/logo.js';
import { pieza, dinero, medidas, DIRECCION, ENVIO, RECOGER } from './data/tienda.js';
import { CUARTOS } from './data/cuartos.js';
import { iniciarTienda, abrirFicha } from './tienda/tienda.js';
import { iniciarCarrito } from './tienda/carrito.js';
import { agregar } from './tienda/estado.js';
import { iniciarArmador, montarEscena, cargarCuarto, depurar } from './tres/armador.js';

const $ = (s) => document.querySelector(s);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Probar WebGL despierta la tarjeta gráfica: se hace hasta que haga falta.
const hayWebGL = () => !new URLSearchParams(location.search).has('sin3d') && !!document.createElement('canvas').getContext('webgl2');

// El logotipo de la portada se retira al armarse, esté o no listo el 3D.
setTimeout(() => ($('#portada-logo').style.opacity = 0), 1100);
document.querySelectorAll('[data-logo]').forEach((el) => (el.innerHTML = logo()));
$('[data-logo-arma]').innerHTML = logo(quieto ? '' : 'arma');
$('#marca-final').innerHTML = isotipo();
$('#marca-final svg').style.cssText = 'height:100%;width:auto';
$('[data-direccion]').innerHTML = DIRECCION.join('<br>');
$('[data-entregas]').innerHTML = `${ENVIO.nombre}: ${dinero(ENVIO.precio)} (precio ficticio)<br>${RECOGER.nombre}: gratis`;
// El logotipo del pie se arma cuando llegas a él.
new IntersectionObserver(([x], o) => {
  if (!x.isIntersecting) return;
  o.disconnect();
  x.target.querySelector('svg').classList.add('arma');
  x.target.classList.remove('espera');
}, { threshold: 0.4 }).observe($('.pie-firma'));
if (!quieto) $('.pie-firma').classList.add('espera');

// La tienda, el carrito y el armador quedan bajo la portada: se llenan después del primer pintado.
// Cada parte va en su propio turno para no trabar el teléfono.
const porLlenar = [iniciarTienda, iniciarCarrito, iniciarArmador];
function iniciarContenido() { while (porLlenar.length) porLlenar.shift()(); }
function llenarDeAPoco() {
  porLlenar.shift()?.();
  if (porLlenar.length) setTimeout(llenarDeAPoco, 60);
}

// El movimiento (gsap y Lenis) se descarga junto con el 3D.
let lenis = null, ScrollTrigger = null;
async function prepararMovimiento() {
  const [{ default: gsap }, st, { default: Lenis }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('lenis')]);
  ScrollTrigger = st.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  if (quieto) return;
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

function irA(id) {
  const destino = document.getElementById(id);
  if (!destino) return;
  // En la casa se llega con la luz ya encendida.
  const extra = id === 'la-casa' && !$('#pelicula').classList.contains('fija') ? innerHeight * 0.45 : 0;
  const margen = destino.closest('#pelicula') ? 0 : parseFloat(getComputedStyle(destino).scrollMarginTop) || 0;
  const y = destino.getBoundingClientRect().top + scrollY - margen + extra;
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else scrollTo(0, y);
  ScrollTrigger?.update();
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1);
  history.pushState(null, '', '#' + id);
  irA(id);
  const d = document.getElementById(id);
  d?.setAttribute('tabindex', '-1');
  d?.focus({ preventScroll: true });
});
addEventListener('hashchange', () => irA(location.hash.slice(1)));
// Mientras la ficha está abierta, el fondo no se mueve.
new MutationObserver(() => ($('#ficha').open ? lenis?.stop() : lenis?.start())).observe($('#ficha'), { attributes: true, attributeFilter: ['open'] });
$('#ficha').setAttribute('data-lenis-prevent', '');

document.querySelectorAll('[data-llevar]').forEach((b) => (b.onclick = () => { cargarCuarto(CUARTOS[b.dataset.llevar]); irA('armador'); }));

function fichaCasa(id) {
  const f = $('#ficha-casa');
  f.hidden = !id;
  if (!id) return;
  const p = pieza(id);
  f.innerHTML = `<h3>${p.nombre}</h3><p class="etiqueta">${p.tipo} · ${medidas(p)}<br>${p.materiales}</p><p><b>${dinero(p.precio)}</b></p>
    <div class="acciones"><button type="button" class="boton" data-q>Me quedo con ella</button><button type="button" class="boton linea" data-f>Ver ficha</button></div><p class="etiqueta" role="status"></p>`;
  f.querySelector('[data-q]').onclick = () => { agregar(id); f.querySelector('[role=status]').textContent = 'Ya está en tu carrito.'; };
  f.querySelector('[data-f]').onclick = () => abrirFicha(id);
}

// Sin 3D o con movimiento reducido: imágenes fijas y fundidos de luz.
function versionFija(contenedor) {
  if (contenedor.id === 'pelicula') $('#inicio').append(...document.querySelectorAll('#rotulos [data-de=repisa]'));
  contenedor.classList.add('fija');
  contenedor.style.background = '#160c06';
  const ver = new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting && x.target.classList.add('a-la-vista')), { threshold: 0.15 });
  contenedor.querySelectorAll('.escena').forEach((s) => {
    s.style.marginTop = '0';
    s.insertAdjacentHTML('afterbegin', `<img class="fondo" src="/img/${s.dataset.fondo}.webp" alt="" loading="lazy">`);
    ver.observe(s);
  });
}

async function montar() {
  iniciarContenido();
  const webgl = hayWebGL();
  if (!webgl) {
    await prepararMovimiento();
    versionFija($('#pelicula'));
    versionFija($('#cierre'));
    $('.marco-3d').innerHTML = '<p style="color:#efe8db;padding:24px">Tu equipo no puede mostrar 3D. Las medidas, los choques y la cuenta funcionan igual.</p>';
    return;
  }
  if (quieto) { versionFija($('#pelicula')); versionFija($('#cierre')); await prepararMovimiento(); }
  else {
    await prepararMovimiento();
    const { crearPelicula, crearCierre } = await import('./tres/pelicula.js');
    $('#rotulos').append(...$('#pelicula').querySelectorAll('.escena .rotulo'));
    window.__peli = await crearPelicula({ contenedor: $('#pelicula'), canvas: $('#cine'), velo: $('#velo'), capaPuntos: $('#puntos'), alElegir: fichaCasa, portadaLogo: $('#portada-logo') });
    // El cierre se prepara cuando se acerca.
    $('#rotulo-cierre').append($('#rotulo-final'));
    new IntersectionObserver(async ([x], o) => {
      if (!x.isIntersecting) return;
      o.disconnect();
      await crearCierre({ contenedor: $('#cierre'), canvas: $('#cine-cierre'), marca: $('#marca-final'), rotulo: $('#rotulo-final') });
      ScrollTrigger.refresh();
    }, { rootMargin: '150% 0px' }).observe($('#cierre'));
    ScrollTrigger.refresh();
  }
  // El armador se monta al acercarse.
  new IntersectionObserver(([x], o) => {
    if (!x.isIntersecting) return;
    o.disconnect();
    montarEscena($('#cuarto'));
  }, { rootMargin: '100% 0px' }).observe($('#armador'));
}

// El 3D pesa: se prepara con la primera señal de la persona. Mientras tanto se ve su primer cuadro como imagen.
const SENALES = ['pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown', 'scroll', 'click', 'focusin'];
let activado = false;
function activar() {
  if (activado) return;
  activado = true;
  SENALES.forEach((s) => removeEventListener(s, activar, true));
  // Con todo maquetado, las posiciones de los enlaces y del recorrido son exactas.
  document.documentElement.classList.add('activo');
  iniciarContenido();
  montar().then(() => {
    if (location.hash) requestAnimationFrame(() => irA(location.hash.slice(1)));
    document.documentElement.dataset.listo = '1';
  }).catch((e) => {
    console.error(e);
    versionFija($('#pelicula'));
    versionFija($('#cierre'));
  });
}
SENALES.forEach((s) => addEventListener(s, activar, { capture: true, passive: true }));
// Sin 3D pedido, con movimiento reducido o con un ancla no hay nada que esperar.
// (Si el navegador recupera la posición a media página, eso ya llega como "scroll".)
if (quieto || location.hash || location.search.includes('sin3d')) activar();
else addEventListener('load', () => setTimeout(llenarDeAPoco, 200), { once: true });
window.__armador = depurar;
