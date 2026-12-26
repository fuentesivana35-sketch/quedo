// Materiales PBR generados en el navegador: veta, rizo de bouclé, laca y latón cepillado.
import * as THREE from 'three';

function azar(semilla) {
  return () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646;
}

function lienzo(n) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

function textura(c, color) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Veta recta a lo largo de V.
function veta(base, oscuro, claro, semilla) {
  const n = 512, [c, g] = lienzo(n), r = azar(semilla);
  g.fillStyle = base;
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 260; i++) {
    const x = r() * n, ancho = 0.6 + r() * r() * 9, fase = r() * 6.28, onda = 1 + r() * 4;
    g.strokeStyle = r() > 0.45 ? oscuro : claro;
    g.globalAlpha = 0.05 + r() * 0.2;
    g.lineWidth = ancho;
    for (const dx of [-n, 0, n]) {
      g.beginPath();
      for (let y = 0; y <= n; y += 16) g.lineTo(x + dx + Math.sin((y / n) * 6.2832 + fase) * onda, y);
      g.stroke();
    }
  }
  g.globalAlpha = 0.14;
  g.fillStyle = oscuro;
  for (let i = 0; i < 2600; i++) g.fillRect(r() * n, r() * n, 1, 3 + r() * 9);
  return textura(c, true);
}

// Rizo: campo de alturas con bucles redondos, convertido a mapa normal y sombra.
let rizoCache;
function rizo() {
  if (rizoCache) return rizoCache;
  const n = 512, h = new Float32Array(n * n), r = azar(77);
  for (let i = 0; i < 4200; i++) {
    const cx = r() * n, cy = r() * n, rad = 4 + r() * 5, alto = 0.55 + r() * 0.45;
    for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) {
      const d = (x * x + y * y) / (rad * rad);
      if (d >= 1) continue;
      const k = (((cy + y) | 0) + n) % n * n + ((((cx + x) | 0) + n) % n);
      h[k] = Math.max(h[k], Math.sqrt(1 - d) * alto);
    }
  }
  const [cn, gn] = lienzo(n), [cc, gc] = lienzo(n);
  const dn = gn.createImageData(n, n), dc = gc.createImageData(n, n);
  const en = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    const nx = (en(x - 1, y) - en(x + 1, y)) * 2.2, ny = (en(x, y + 1) - en(x, y - 1)) * 2.2;
    const l = Math.hypot(nx, ny, 1);
    dn.data.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128, 255], i);
    const v = 196 + en(x, y) * 59;
    dc.data.set([v, v, v, 255], i);
  }
  gn.putImageData(dn, 0, 0);
  gc.putImageData(dc, 0, 0);
  return (rizoCache = { normal: textura(cn), color: textura(cc, true) });
}

let cepilloCache;
function cepillo() {
  if (cepilloCache) return cepilloCache;
  const n = 256, [c, g] = lienzo(n), r = azar(9);
  g.fillStyle = '#c0c0c0';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 1800; i++) {
    const v = (120 + r() * 135) | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(r() * n, r() * n, 20 + r() * 90, 1);
  }
  return (cepilloCache = textura(c));
}

const cache = new Map();
// Cada llamada con el mismo nombre comparte material.
export function material(nombre) {
  if (cache.has(nombre)) return cache.get(nombre);
  let m;
  const tela = (color) => {
    const t = rizo();
    return new THREE.MeshPhysicalMaterial({
      color, map: t.color, normalMap: t.normal, normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.96, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(color),
    });
  };
  const laca = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.07 });
  if (nombre === 'roble') m = new THREE.MeshStandardMaterial({ map: veta('#C49A72', '#9A6E48', '#DEC09C', 11), roughness: 0.52 });
  else if (nombre === 'nogal') m = new THREE.MeshStandardMaterial({ map: veta('#4F2B18', '#24100A', '#7A482A', 23), roughness: 0.45 });
  else if (nombre === 'boucle') m = tela('#F6F2EA');
  else if (nombre === 'malva') m = tela('#B5929A');
  else if (nombre === 'caramelo') m = tela('#9C5524');
  else if (nombre === 'laca') m = laca('#7A3512');
  else if (nombre === 'laca-malva') m = laca('#C69199');
  else if (nombre === 'laton') m = new THREE.MeshStandardMaterial({ color: '#D2AA5A', metalness: 1, roughness: 0.36, roughnessMap: cepillo() });
  else if (nombre === 'espejo') m = new THREE.MeshStandardMaterial({ color: '#E8DCCD', metalness: 1, roughness: 0.05, emissive: '#6d5a4a', envMapIntensity: 1.6 });
  else if (nombre === 'blanco') m = new THREE.MeshStandardMaterial({ color: '#EFE6D6', roughness: 0.92 });
  else if (nombre === 'luz') m = new THREE.MeshStandardMaterial({ color: '#FFF6E6', emissive: '#FFE9C8', emissiveIntensity: 1.35, roughness: 0.6 });
  else throw new Error('Material desconocido: ' + nombre);
  m.name = nombre;
  cache.set(nombre, m);
  return m;
}
