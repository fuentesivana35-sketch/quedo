// Render, ambiente, sombras y calidad automática, compartidos por todas las escenas.
import * as THREE from 'three';
import { fijarDetalle, mueble } from './muebles.js';

export const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export const hayWebGL = (() => {
  if (new URLSearchParams(location.search).has('sin3d')) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
})();

const movil = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
const flojo = (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
export const CALIDAD = movil || flojo ? (flojo ? 0 : 1) : 2; // 0 baja, 1 media, 2 alta
fijarDetalle([0.4, 0.5, 0.7][CALIDAD]);

export const respirar = () => new Promise((r) => setTimeout(r, 0));
// Genera las piezas de una en una para no congelar la página.
export async function preparar(lista) {
  for (const [id, color] of lista) { mueble(id, color); await respirar(); }
}

export function crearRender(canvas, opciones = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', ...opciones });
  r.setPixelRatio(Math.min(devicePixelRatio, [1, 1.4, 1.75][CALIDAD]));
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  return r;
}

// Ambiente cálido precalculado: un cuarto con paneles de luz para los reflejos.
export function ambiente(render) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#6a5546');
  const panel = (w, h, color, k, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(6, 4, '#ffe6cc', 2.6, -5, 3, 3);
  panel(3, 5, '#fff2e2', 1.6, 6, 2, 1);
  panel(8, 3, '#ffdcb8', 1.2, 0, 6, 0);
  panel(9, 3, '#c99a72', 0.9, 0, 0, 7);
  panel(12, 12, '#3a2416', 1, 0, -5, 0);
  const pm = new THREE.PMREMGenerator(render);
  const t = pm.fromScene(s, 0.05).texture;
  pm.dispose();
  return t;
}

export function sol(intensidad = 2.4, color = '#ffe0c2', radio = 4) {
  const l = new THREE.DirectionalLight(color, intensidad);
  l.castShadow = true;
  const n = [512, 1024, 2048][CALIDAD];
  l.shadow.mapSize.set(n, n);
  Object.assign(l.shadow.camera, { left: -radio, right: radio, top: radio, bottom: -radio, near: 0.1, far: 30 });
  l.shadow.bias = -0.0004;
  l.shadow.normalBias = 0.012;
  l.shadow.radius = 5;
  return l;
}

let sombraTex;
// Sombra de contacto precalculada bajo cada mueble.
export function sombra(w, d, opacidad = 0.34) {
  if (!sombraTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    gr.addColorStop(0, 'rgba(30,14,6,1)'); gr.addColorStop(0.55, 'rgba(30,14,6,.6)'); gr.addColorStop(1, 'rgba(30,14,6,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    sombraTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.35, d * 1.35), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, opacity: opacidad, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = 1;
  return m;
}

export function ajustar(render, camara) {
  const c = render.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
  const pr = render.getPixelRatio();
  if (c.width === Math.floor(w * pr) && c.height === Math.floor(h * pr)) return false;
  render.setSize(w, h, false);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
  return true;
}

// Baja la calidad si los cuadros tardan demasiado.
export function vigilante(render, escena) {
  let n = 0, suma = 0, antes = 0, nivel = 0;
  return (t) => {
    const d = t - antes; antes = t;
    if (d > 200) return;
    suma += d; n++;
    if (n < 90) return;
    if (suma / n > 26 && nivel < 3) {
      nivel++;
      if (nivel < 3) render.setPixelRatio(Math.max(0.75, render.getPixelRatio() * 0.75));
      else {
        render.shadowMap.enabled = false;
        escena.traverse((o) => o.material && (o.material.needsUpdate = true));
      }
    }
    n = suma = 0;
  };
}
