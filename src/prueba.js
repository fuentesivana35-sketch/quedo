import './estilos/sistema.css';
import * as THREE from 'three';
import { PIEZAS, COLORES, medidas } from './data/tienda.js';
import { mueble, separar } from './tres/muebles.js';
import { crearRender, ambiente, sol, sombra } from './tres/base.js';

const lienzo = document.getElementById('lienzo');
const render = crearRender(lienzo, { alpha: true });
const env = ambiente(render);
const vistas = [];
let sucio = true;

for (const p of PIEZAS.filter((x) => x.es3d)) {
  const fila = document.createElement('section');
  fila.className = 'prueba-fila';
  fila.id = p.id;
  fila.innerHTML = `<div class="prueba-3d" role="img" aria-label="Modelo de ${p.nombre}" tabindex="0"></div>
    <img src="/img/${p.id}.webp" alt="${p.nombre} en el catálogo" loading="lazy">
    <div class="prueba-pie"><h2>${p.nombre}</h2><span>${medidas(p)}</span><div class="muestras"></div>
    <label><input type="checkbox"> Separar piezas</label><output></output></div>`;
  document.getElementById('lista').append(fila);
  const caja = fila.querySelector('.prueba-3d');
  const escena = new THREE.Scene();
  escena.environment = env;
  escena.environmentIntensity = 0.75;
  const s = sol(2.2, '#ffe0c2', 2.2);
  s.position.set(-2.5, 3.5, 2);
  escena.add(s, new THREE.HemisphereLight('#fff1e0', '#8a6a52', 0.75));
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.22 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
  escena.add(piso, sombra(p.w / 100, p.d / 100));
  const v = { p, caja, escena, giro: 0.6, obj: null, sep: 0, meta: 0 };
  const poner = (color) => {
    if (v.obj) escena.remove(v.obj);
    v.obj = mueble(p.id, color);
    separar(v.obj, v.sep);
    escena.add(v.obj);
    const b = new THREE.Box3().setFromObject(v.obj).getSize(new THREE.Vector3()).multiplyScalar(100);
    if (!v.sep) fila.querySelector('output').textContent = `Modelo: ${b.x.toFixed(0)} × ${b.z.toFixed(0)} × ${b.y.toFixed(0)} cm`;
    sucio = true;
  };
  for (const c of p.elegible ? p.colores : [p.colores[0]]) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'muestra'; b.style.setProperty('--c', COLORES[c].hex);
    b.textContent = COLORES[c].nombre; b.onclick = () => poner(c);
    fila.querySelector('.muestras').append(b);
  }
  fila.querySelector('input').onchange = (e) => { v.meta = e.target.checked ? 1 : 0; sucio = true; };
  poner();
  let x0 = null;
  caja.onpointerdown = (e) => { x0 = e.clientX; caja.setPointerCapture(e.pointerId); };
  caja.onpointermove = (e) => { if (x0 === null) return; v.giro += (e.clientX - x0) * 0.01; x0 = e.clientX; sucio = true; };
  caja.onpointerup = caja.onpointercancel = () => (x0 = null);
  caja.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { v.giro += e.key === 'ArrowLeft' ? -0.2 : 0.2; sucio = true; e.preventDefault(); } };
  vistas.push(v);
}

const camara = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
function pintar() {
  requestAnimationFrame(pintar);
  for (const v of vistas) if (Math.abs(v.meta - v.sep) > 0.001) { v.sep += (v.meta - v.sep) * 0.08; separar(v.obj, v.sep); sucio = true; }
  if (!sucio) return;
  sucio = false;
  const w = lienzo.clientWidth, h = lienzo.clientHeight;
  render.setSize(w, h, false);
  render.setScissorTest(false);
  render.clear();
  render.setScissorTest(true);
  for (const v of vistas) {
    const r = v.caja.getBoundingClientRect();
    if (r.bottom < 0 || r.top > h) continue;
    render.setViewport(r.left, h - r.bottom, r.width, r.height);
    render.setScissor(r.left, h - r.bottom, r.width, r.height);
    camara.aspect = r.width / r.height;
    camara.updateProjectionMatrix();
    const { w: an, d, h: al } = v.p;
    const radio = Math.hypot(an, d, al) / 200;
    const dist = (radio / Math.sin((camara.fov * Math.PI) / 360)) * (camara.aspect < 1 ? 1.05 / camara.aspect : 1.02) * (1 + v.sep * 0.35);
    camara.position.set(Math.sin(v.giro) * dist, al / 200 + dist * 0.28, Math.cos(v.giro) * dist);
    camara.lookAt(0, al / 200, 0);
    render.render(v.escena, camara);
  }
}
addEventListener('scroll', () => (sucio = true), { passive: true });
addEventListener('resize', () => (sucio = true));
pintar();
window.__prueba = { vistas, ensuciar: () => (sucio = true) };
