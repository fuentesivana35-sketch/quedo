// Visor de una pieza, para la ficha.
import * as THREE from 'three';
import { mueble } from './muebles.js';
import { crearRender, ambiente, sol, sombra, ajustar, hayWebGL } from './base.js';
import { pieza } from '../data/tienda.js';

export function crearVisor(contenedor, id, color) {
  if (!hayWebGL) throw new Error('Sin WebGL');
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Modelo en 3D. Usa las flechas o arrastra para girar.');
  contenedor.prepend(canvas);
  const render = crearRender(canvas, { alpha: true });
  const escena = new THREE.Scene();
  escena.environment = ambiente(render);
  escena.environmentIntensity = 0.75;
  const p = pieza(id), luz = sol(2.1, '#ffe0c2', 2.4);
  luz.position.set(-2.5, 3.5, 2);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.2 }));
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
  escena.add(luz, new THREE.HemisphereLight('#fff1e0', '#8a6a52', 0.75), piso, sombra(p.w / 100, p.d / 100));
  let obj = mueble(id, color), giro = 0.6, x0 = null, sucio = true;
  escena.add(obj);
  const camara = new THREE.PerspectiveCamera(24, 1, 0.05, 60);
  canvas.onpointerdown = (e) => { x0 = e.clientX; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = (e) => { if (x0 === null) return; giro += (e.clientX - x0) * 0.01; x0 = e.clientX; sucio = true; };
  canvas.onpointerup = canvas.onpointercancel = () => (x0 = null);
  canvas.onkeydown = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { giro += e.key === 'ArrowLeft' ? -0.2 : 0.2; sucio = true; e.preventDefault(); } };
  render.setAnimationLoop(() => {
    if (ajustar(render, camara)) sucio = true;
    if (!sucio) return;
    sucio = false;
    const radio = Math.hypot(p.w, p.d, p.h) / 200;
    const d = (radio / Math.sin((camara.fov * Math.PI) / 360)) * (camara.aspect < 1 ? 1.05 / camara.aspect : 1.05);
    camara.position.set(Math.sin(giro) * d, p.h / 200 + d * 0.28, Math.cos(giro) * d);
    camara.lookAt(0, p.h / 200, 0);
    render.render(escena, camara);
  });
  return {
    color(c) { escena.remove(obj); obj = mueble(id, c); escena.add(obj); sucio = true; },
    cerrar() { render.setAnimationLoop(null); render.dispose(); render.forceContextLoss(); canvas.remove(); },
  };
}
