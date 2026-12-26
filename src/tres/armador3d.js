// Escena 3D del armador: cuarto a escala, armado de piezas, ola de material, día y noche.
import * as THREE from 'three';
import gsap from 'gsap';
import { mueble, separar } from './muebles.js';
import { pieza } from '../data/tienda.js';
import { huella, base } from './logica.js';
import { crearRender, ambiente, sol, sombra, ajustar, vigilante, reducido } from './base.js';

export function crearEscena(canvas, api) {
  const render = crearRender(canvas, { alpha: true });
  render.localClippingEnabled = true;
  render.toneMappingExposure = 1.2;
  const escena = new THREE.Scene();
  escena.environment = ambiente(render);
  const camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const hemi = new THREE.HemisphereLight('#fff0dd', '#7a5640', 0.55);
  const luzSol = sol(1.9, '#ffdcb8', 6);
  escena.add(hemi, luzSol, luzSol.target);
  // Cuatro luces fijas para las lámparas: su número no cambia, así no se recompila nada.
  const focos = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffb368', 0, 6, 1.6); escena.add(l); return l; });

  const cuartoG = new THREE.Group();
  escena.add(cuartoG);
  const matPiso = new THREE.MeshStandardMaterial({ color: '#B89574', roughness: 0.85 });
  const matMuro = new THREE.MeshStandardMaterial({ color: '#C79A73', roughness: 0.95 });
  let cuartoClave = '';

  function construirCuarto(c) {
    const clave = `${c.ancho}|${c.largo}|${c.alto}`;
    if (clave === cuartoClave) return;
    cuartoClave = clave;
    cuartoG.traverse((o) => o.geometry?.dispose());
    cuartoG.clear();
    const { ancho: W, largo: L, alto: H } = c;
    const plano = (w, h, m, x, y, z, rx, ry) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; cuartoG.add(p);
      return p;
    };
    plano(W, L, matPiso, 0, 0, 0, -Math.PI / 2, 0);
    plano(W, H, matMuro, 0, H / 2, -L / 2, 0, 0);
    plano(L, H, matMuro, -W / 2, H / 2, 0, 0, Math.PI / 2);
    // Cuadrícula de 50 cm y cotas.
    const pts = [];
    for (let x = -W / 2; x <= W / 2 + 0.001; x += 0.5) pts.push(x, 0.002, -L / 2, x, 0.002, L / 2);
    for (let z = -L / 2; z <= L / 2 + 0.001; z += 0.5) pts.push(-W / 2, 0.002, z, W / 2, 0.002, z);
    pts.push(W / 2, 0.002, -L / 2, W / 2, 0.002, L / 2, -W / 2, 0.002, L / 2, W / 2, 0.002, L / 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    cuartoG.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2B1A10', transparent: true, opacity: 0.18 })));
    cuartoG.add(cota(`${W.toFixed(2)} m`, 0, 0.02, L / 2 + 0.2), cota(`${L.toFixed(2)} m`, W / 2 + 0.3, 0.02, 0), cota(`${H.toFixed(2)} m`, -W / 2 + 0.06, H + 0.14, -L / 2));
    Object.assign(luzSol.shadow.camera, { left: -Math.max(W, L), right: Math.max(W, L), top: Math.max(W, L), bottom: -Math.max(W, L) });
    luzSol.shadow.camera.updateProjectionMatrix();
  }

  function cota(texto, x, y, z) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72;
    const g = c.getContext('2d');
    g.fillStyle = '#EFE8DB'; g.beginPath(); g.roundRect(20, 8, 216, 56, 28); g.fill();
    g.fillStyle = '#2B1A10'; g.font = '700 34px "Familjen Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 128, 38);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
    s.scale.set(0.95, 0.267, 1); s.position.set(x, y, z); s.renderOrder = 5;
    return s;
  }

  const objetos = new Map(); // uid -> {g, obj, marca, color}
  let ultimo = null, sucio = true, animando = 0;

  function marcaDe(it) {
    const h = huella({ ...it, rot: 0 });
    const forma = h.redonda ? new THREE.RingGeometry(h.w / 200, h.w / 200 + 0.035, 64) : marco(h.w / 100, h.d / 100, 0.035);
    const m = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ color: '#EFE8DB', side: THREE.DoubleSide, depthTest: false, transparent: true }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.008; m.renderOrder = 3; m.visible = false;
    return m;
  }
  function marco(w, d, t) {
    const s = new THREE.Shape(), a = w / 2 + t, b = d / 2 + t;
    s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b);
    const h = new THREE.Path(); h.moveTo(-w / 2, -d / 2); h.lineTo(-w / 2, d / 2); h.lineTo(w / 2, d / 2); h.lineTo(w / 2, -d / 2);
    s.holes.push(h);
    return new THREE.ShapeGeometry(s);
  }

  const redibujar = (tween) => { animando++; tween.eventCallback('onComplete', () => animando--); };

  // Las formas entran desde los lados, se unen y la pieza se asienta.
  function armar(o, retraso = 0) {
    if (reducido()) return;
    const n = o.obj.userData.partes.length, prog = { t: 0 };
    const paso = () => {
      separar(o.obj, 0, (i) => 1 - THREE.MathUtils.smootherstep(prog.t * 1.8 - (i / n) * 0.8, 0, 1));
      o.obj.userData.partes.forEach((p, i) => {
        p.position.x += (i % 2 ? 1 : -1) * (1 - THREE.MathUtils.smootherstep(prog.t * 1.8 - (i / n) * 0.8, 0, 1)) * 90;
        p.visible = prog.t * 1.8 - (i / n) * 0.8 > 0;
      });
      o.obj.position.y = 0.06 * (1 - THREE.MathUtils.smoothstep(prog.t, 0.75, 1));
    };
    paso();
    redibujar(gsap.to(prog, { t: 1, duration: 1.2, delay: retraso, ease: 'none', onUpdate: paso }));
  }

  // El nuevo acabado sube por la pieza como una ola.
  function ola(o, it) {
    const viejo = o.obj, nuevo = mueble(it.id, it.color);
    o.g.add(nuevo);
    if (reducido()) { o.g.remove(viejo); o.obj = nuevo; return; }
    o.g.updateWorldMatrix(true, true);
    const caja = new THREE.Box3().setFromObject(nuevo);
    const abajo = new THREE.Plane(new THREE.Vector3(0, -1, 0), caja.min.y);
    const arriba = new THREE.Plane(new THREE.Vector3(0, 1, 0), -caja.min.y);
    const originales = [];
    const cortar = (obj, plano) => obj.traverse((m) => {
      if (!m.isMesh) return;
      originales.push([m, m.material]);
      m.material = m.material.clone();
      m.material.clippingPlanes = [plano];
    });
    cortar(nuevo, abajo); cortar(viejo, arriba);
    const banda = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: '#FFDDAE', transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    banda.rotation.x = -Math.PI / 2;
    const h = huella({ ...it, rot: 0 });
    banda.scale.set(h.w / 170, h.d / 170, 1);
    o.g.add(banda);
    o.obj = nuevo;
    const prog = { y: caja.min.y };
    redibujar(gsap.to(prog, {
      y: caja.max.y + 0.02, duration: 1.2, ease: 'power2.inOut',
      onUpdate() {
        abajo.constant = prog.y; arriba.constant = -prog.y;
        banda.position.y = prog.y - o.g.position.y;
        banda.material.opacity = 0.9 * Math.sin(Math.PI * this.progress());
      },
    }));
    setTimeout(() => {
      for (const [m, mat] of originales) { m.material.dispose(); m.material = mat; }
      o.g.remove(viejo, banda); banda.geometry.dispose(); banda.material.dispose(); sucio = true;
    }, 1350);
  }

  const luzEstado = { n: 0 };
  let nocheActual = false;
  function aplicarLuz() {
    const n = luzEstado.n, mez = (a, b) => a + (b - a) * n;
    hemi.intensity = mez(0.55, 0.09);
    luzSol.intensity = mez(1.9, 0.22);
    escena.environmentIntensity = mez(0.62, 0.16);
    const W = ultimo.estado.cuarto.ancho, L = ultimo.estado.cuarto.largo;
    // El sol baja al anochecer y las sombras crecen.
    luzSol.position.set(mez(W * 0.45, W * 1.4), mez(5.5, 1.7), mez(L * 0.55, L * 0.2));
    const lamparas = ultimo.estado.items.filter((i) => pieza(i.id).lampara);
    focos.forEach((f, i) => {
      const it = lamparas[i];
      f.intensity = it ? mez(0.15, it.id === 'luciernaga' ? 2.2 : 4.5) : 0;
      if (!it) return;
      const y = base(it, ultimo.estado.items, ultimo.estado.cuarto) / 100;
      const alto = { rincon: 1.4, luciernaga: 0.27, luna: 0.29 }[it.id];
      f.position.set(it.x / 100, y + alto, it.z / 100 + (it.id === 'luna' ? 0.12 : 0));
      f.castShadow = false;
    });
  }

  function actualizar(d) {
    ultimo = d;
    const { estado, sel, noche, malas } = d;
    construirCuarto(estado.cuarto);
    for (const [uid, o] of objetos) if (!estado.items.some((i) => i.uid === uid)) { escena.remove(o.g); o.marca.geometry.dispose(); objetos.delete(uid); }
    estado.items.forEach((it, k) => {
      let o = objetos.get(it.uid);
      const y = base(it, estado.items, estado.cuarto) / 100;
      if (!o) {
        const g = new THREE.Group(), obj = mueble(it.id, it.color), marca = marcaDe(it);
        g.add(obj, marca);
        const h = huella({ ...it, rot: 0 });
        if (!pieza(it.id).cuelga && it.id !== 'luciernaga') g.add(sombra(h.w / 100, h.d / 100, 0.3));
        let cable = null;
        if (pieza(it.id).cuelga) {
          cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 8), new THREE.MeshStandardMaterial({ color: '#C6A45C', metalness: 1, roughness: 0.4 }));
          g.add(cable);
        }
        g.position.set(it.x / 100, y, it.z / 100); g.rotation.y = (it.rot * Math.PI) / 2;
        escena.add(g);
        o = { g, obj, marca, cable, color: it.color, rot: it.rot };
        objetos.set(it.uid, o);
        if (d.nueva === it.uid) armar(o);
        else if (d.armarTodo) armar(o, k * 0.14);
      }
      if (o.cable) {
        const largo = Math.max(0.01, estado.cuarto.alto - y - 0.57);
        o.cable.scale.y = largo; o.cable.position.y = 0.57 + largo / 2;
      }
      if (o.color !== it.color) { o.color = it.color; d.ola === it.uid ? ola(o, it) : (o.g.remove(o.obj), (o.obj = mueble(it.id, it.color)), o.g.add(o.obj)); }
      // Posición: directa al arrastrar, suave al alinear o girar.
      gsap.killTweensOf([o.g.position, o.g.rotation]);
      if (d.arrastrando === it.uid || reducido()) { o.g.position.set(it.x / 100, y, it.z / 100); o.g.rotation.y = (it.rot * Math.PI) / 2; }
      else {
        let giro = (it.rot * Math.PI) / 2;
        while (giro - o.g.rotation.y > Math.PI) giro -= Math.PI * 2;
        while (giro - o.g.rotation.y < -Math.PI) giro += Math.PI * 2;
        const t = gsap.timeline();
        t.to(o.g.position, { x: it.x / 100, y, z: it.z / 100, duration: 0.6, ease: 'power3.out' }, 0);
        t.to(o.g.rotation, { y: giro, duration: 0.6, ease: 'power3.out' }, 0);
      }
      o.marca.visible = it.uid === sel || malas.has(it.uid);
      o.marca.material.color.set(malas.has(it.uid) ? '#5c1206' : '#FFF4DF');
    });
    animando++; setTimeout(() => animando--, 700);
    if (noche !== nocheActual) {
      nocheActual = noche;
      redibujar(gsap.to(luzEstado, { n: noche ? 1 : 0, duration: reducido() ? 0.01 : 1.2, ease: 'power2.inOut', onUpdate: aplicarLuz }));
    }
    aplicarLuz();
    sucio = true;
  }

  function encuadrar() {
    const { ancho: W, largo: L, alto: H } = ultimo.estado.cuarto;
    const t = Math.tan((camara.fov * Math.PI) / 360);
    if (ultimo.vista === 'arriba') {
      const dist = Math.max((L + 0.9) / 2 / t, (W + 1.25) / 2 / t / camara.aspect);
      camara.up.set(0, 0, -1);
      camara.position.set(0, dist, 0.001);
      camara.lookAt(0, 0, 0);
    } else {
      const radio = Math.hypot(W, L, H * 0.7) / 2;
      const dist = (radio / t) * (camara.aspect < 1.2 ? 1.02 / camara.aspect : 0.82);
      camara.up.set(0, 1, 0);
      camara.position.set(dist * 0.5, H * 0.3 + dist * 0.52, dist * 0.69);
      camara.lookAt(0, H * 0.22, 0);
    }
  }

  // Arrastre. En táctil solo se frena el scroll cuando el dedo cae sobre una pieza.
  const rayo = new THREE.Raycaster(), punto = new THREE.Vector2(), piso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function apuntar(x, y) {
    const r = canvas.getBoundingClientRect();
    punto.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(punto, camara);
  }
  function piezaEn(x, y) {
    apuntar(x, y);
    let mejor = null, d = Infinity;
    for (const [uid, o] of objetos) {
      const i = rayo.intersectObject(o.obj, true)[0];
      if (i && i.distance < d) { d = i.distance; mejor = uid; }
    }
    return mejor;
  }
  let arrastre = null;
  canvas.addEventListener('touchstart', (e) => { if (piezaEn(e.touches[0].clientX, e.touches[0].clientY) !== null) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => {
    const uid = piezaEn(e.clientX, e.clientY);
    if (uid === null) return api.elegir(null);
    const it = ultimo.estado.items.find((i) => i.uid === uid);
    piso.constant = -objetos.get(uid).g.position.y;
    const p = rayo.ray.intersectPlane(piso, hit);
    arrastre = { uid, dx: it.x - (p ? p.x * 100 : it.x), dz: it.z - (p ? p.z * 100 : it.z), x0: e.clientX, y0: e.clientY, movio: false, antes: api.empezar(), lampara: pieza(it.id).lampara };
    canvas.setPointerCapture(e.pointerId);
    api.elegir(uid);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!arrastre) { canvas.style.cursor = piezaEn(e.clientX, e.clientY) !== null ? 'grab' : 'default'; return; }
    if (!arrastre.movio && Math.hypot(e.clientX - arrastre.x0, e.clientY - arrastre.y0) < 6) return;
    arrastre.movio = true;
    apuntar(e.clientX, e.clientY);
    const p = rayo.ray.intersectPlane(piso, hit);
    if (p) api.arrastrar(arrastre.uid, Math.round(p.x * 100 + arrastre.dx), Math.round(p.z * 100 + arrastre.dz));
  });
  const soltar = () => {
    if (!arrastre) return;
    const a = arrastre; arrastre = null;
    if (a.movio) api.soltar(a.uid, a.antes);
    else if (a.lampara) api.luz();
  };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sucio = true; }).observe(canvas);
  const medir = vigilante(render, escena);
  render.setAnimationLoop((t) => {
    if (!visible || !ultimo) return;
    if (ajustar(render, camara)) sucio = true;
    if (!sucio && !animando) return;
    sucio = false;
    if (animando) medir(t);
    encuadrar();
    render.render(escena, camara);
  });

  return {
    actualizar,
    guardar(texto) {
      encuadrar();
      render.render(escena, camara);
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height + Math.round(canvas.width * 0.09);
      const g = c.getContext('2d'), f = canvas.width / 45;
      g.fillStyle = ultimo.noche ? '#190e08' : '#6e5340'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(canvas, 0, 0);
      g.fillStyle = '#EFE8DB'; g.fillRect(0, canvas.height, c.width, c.height - canvas.height);
      g.fillStyle = '#2B1A10'; g.font = `700 ${f}px "Familjen Grotesk", sans-serif`;
      g.fillText('Mi cuarto en Quedo', f, canvas.height + f * 1.6);
      g.font = `500 ${f * 0.7}px "Familjen Grotesk", sans-serif`;
      g.fillText(texto || 'Cuarto vacío', f, canvas.height + f * 3, c.width - f * 2);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png'); a.download = 'mi-cuarto-quedo.png'; a.click();
    },
  };
}
