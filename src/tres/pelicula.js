// La película: repisa, Pausa, el anillo y la casa. Las escenas cambian al apagarse y encenderse la luz.
import * as THREE from 'three';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mueble, separar } from './muebles.js';
import { material } from './materiales.js';
import { crearRender, ambiente, sol, sombra, ajustar, vigilante, preparar, respirar, CALIDAD } from './base.js';
import { pieza } from '../data/tienda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const suave = (a, b, x) => THREE.MathUtils.smootherstep(x, a, b);
const mezcla = THREE.MathUtils.lerp;

function escenario(canvas) {
  const render = crearRender(canvas);
  const escena = new THREE.Scene();
  escena.environment = ambiente(render);
  escena.background = new THREE.Color('#160c06');
  const camara = new THREE.PerspectiveCamera(34, 1, 0.01, 80);
  const hemi = new THREE.HemisphereLight('#fff0dd', '#6b4428', 0.5);
  const luz = sol(2, '#ffdcb8', 5);
  escena.add(hemi, luz, luz.target);
  const focos = Array.from({ length: 4 }, () => { const l = new THREE.PointLight('#ffb368', 0, 5, 1.6); escena.add(l); return l; });
  const foco = (i, x, y, z, k, alcance = 5) => { focos[i].position.set(x, y, z); focos[i].intensity = k; focos[i].distance = alcance; };
  // Luz direccional relativa a un punto, para que las sombras sigan al escenario.
  const solEn = (cx, cz, dx, dy, dz, k) => { luz.target.position.set(cx, 0, cz); luz.position.set(cx + dx, dy, cz + dz); luz.intensity = k; };
  return { render, escena, camara, hemi, luz, focos, foco, solEn };
}

function poner(grupo, id, x, z, giro = 0, color, y = 0, conSombra = true) {
  const o = mueble(id, color);
  o.position.set(x, y, z); o.rotation.y = giro;
  grupo.add(o);
  if (conSombra && !y) {
    const p = pieza(id), s = sombra(p.w / 100, p.d / 100);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = giro; g.add(s); grupo.add(g);
  }
  return o;
}

const plano = (w, h, color, x, y, z, rx = 0, ry = 0, rug = 0.95) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color, roughness: rug }));
  m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true;
  return m;
};

/* ───────── Repisa 4 × 2 (2 × 4 en vertical) ───────── */
function crearRepisa(vertical) {
  const g = new THREE.Group();
  const A = 1.15, H = 1.05, F = 0.62, T = 0.06;
  const cols = vertical ? 2 : 4, filas = vertical ? 4 : 2;
  const celdas = vertical
    ? [['pausa', 0, 0], ['domingo', 1, 0], ['sobremesa', 0, 1], ['ratito', 1, 1], ['siesta', 0, 2, 2], ['nube', 0, 3], [null, 1, 3]]
    : [['pausa', 0, 0], ['domingo', 1, 0], ['sobremesa', 2, 0], ['ratito', 3, 0], ['siesta', 0, 1, 2], ['nube', 2, 1], [null, 3, 1]];
  const W = cols * A, alto = filas * H;
  const madera = material('roble');
  const tabla = (w, h, d, x, y, z) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, w * 2), uv.getY(i) * Math.max(1, h * 2));
    const m = new THREE.Mesh(geo, madera); m.position.set(x, y, z); m.receiveShadow = true; g.add(m);
  };
  tabla(W + T, alto, 0.04, 0, alto / 2, -F / 2);
  for (let f = 0; f <= filas; f++) tabla(W + T, T, F, 0, f * H, 0);
  for (let c = 0; c <= cols; c++) for (let f = 0; f < filas; f++) {
    const ancho = celdas.some(([, x, y, n]) => n === 2 && filas - 1 - y === f && c === x + 1);
    if (!ancho) tabla(T, H, F, -W / 2 + c * A, f * H + H / 2, 0);
  }
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = 128;
  const cx = lienzo.getContext('2d'), gr = cx.createRadialGradient(64, 0, 4, 64, 0, 120);
  gr.addColorStop(0, '#ffd39a'); gr.addColorStop(0.5, '#6b3a14'); gr.addColorStop(1, '#000');
  cx.fillStyle = gr; cx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(lienzo);
  const nichos = celdas.map(([id, c, f, n = 1]) => {
    const ancho = A * n, x = -W / 2 + c * A + ancho / 2, y = (filas - 1 - f) * H + T / 2;
    if (id) {
      const o = poner(g, id, x, 0, id === 'pausa' ? -0.9 : id === 'siesta' ? 0 : -0.25, undefined, y, false);
      // Domingo y Nube se ajustan apenas al nicho.
      if (o && id !== 'siesta') o.scale.setScalar(0.96);
      const s = sombra(Math.min(ancho * 0.7, pieza(id).w / 100), 0.45, 0.45); s.position.set(x, y + 0.004, 0); g.add(s);
    }
    const resplandor = new THREE.Mesh(new THREE.PlaneGeometry(ancho - T, H - T), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0, depthWrite: false }));
    resplandor.position.set(x, y + H / 2 - T / 2, -F / 2 + 0.025);
    const tira = new THREE.Mesh(new THREE.BoxGeometry(ancho * 0.8, 0.012, 0.03), new THREE.MeshBasicMaterial({ color: '#ffe0ae', transparent: true, opacity: 0 }));
    tira.position.set(x, y + H - T - 0.008, F / 2 - 0.09);
    const sombraNicho = new THREE.Mesh(new THREE.PlaneGeometry(ancho - T, H - T), new THREE.MeshBasicMaterial({ color: '#0d0603', transparent: true, opacity: 0.82, depthWrite: false }));
    sombraNicho.position.set(x, y + H / 2 - T / 2, F / 2 + 0.01); sombraNicho.renderOrder = 4;
    g.add(resplandor, tira, sombraNicho);
    return (k) => { resplandor.material.opacity = 0.55 * k; tira.material.opacity = k; sombraNicho.material.opacity = 0.84 * (1 - k); };
  });
  return { g, nichos, W, alto, vertical };
}

/* ───────── Paisaje de rizos ───────── */
function crearRizos() {
  const g = new THREE.Group();
  const n = [7000, 12000, 18000][CALIDAD];
  const geo = new THREE.TorusGeometry(0.8, 0.5, 5, 9, 4.9); // bucle abierto
  const mat = new THREE.MeshStandardMaterial({ color: '#EFE6D6', roughness: 1 });
  const im = new THREE.InstancedMesh(geo, mat, n);
  const colina = (x, z) => Math.sin(x * 1.7) * 0.09 + Math.sin(z * 1.1 + x) * 0.12 + Math.abs(x) * 0.07;
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const cols = Math.round(Math.sqrt(n * 0.55)), filas = Math.floor(n / cols);
  for (let i = 0; i < n; i++) {
    const x = ((i % cols) / cols - 0.5) * 4 + (r() - 0.5) * 0.05, z = -(Math.floor(i / cols) / filas) * 7 + 1.6 + (r() - 0.5) * 0.05;
    const t = [0.034, 0.027, 0.024][CALIDAD] * (0.75 + r() * 0.5);
    q.setFromEuler(e.set(-1.57 + (r() - 0.5) * 2.2, (r() - 0.5) * 2.2, r() * 6.28));
    m.compose(V(x, colina(x, z) + (r() - 0.5) * 0.03, z), q, V(t * 1.15, t, t * 1.3));
    im.setMatrixAt(i, m);
  }
  g.add(im);
  g.add(plano(9, 12, '#D8CCB6', 0, -0.2, -3, -Math.PI / 2));
  return g;
}

/* ───────── La casa ───────── */
function muro(ancho, alto, hueco, color) {
  const s = new THREE.Shape();
  s.moveTo(-ancho / 2, 0); s.lineTo(ancho / 2, 0); s.lineTo(ancho / 2, alto); s.lineTo(-ancho / 2, alto);
  if (hueco) {
    const [x, w, h] = hueco, R = w / 2, p = new THREE.Path();
    p.moveTo(x - R, 0.001); p.lineTo(x - R, h - R); p.absarc(x, h - R, R, Math.PI, 0, true); p.lineTo(x + R, 0.001);
    s.holes.push(p);
  }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 48), new THREE.MeshStandardMaterial({ color, roughness: 0.96, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}
const tapete = (r, x, z) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), material('boucle')); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.002, z); m.receiveShadow = true; return m; };

function crearCasa() {
  const g = new THREE.Group();
  const puntos = [];
  const punto = (cuarto, obj, id, alto) => puntos.push({ cuarto, obj, id, pos: V(obj.position.x, obj.position.y + alto, obj.position.z) });

  g.add(plano(22, 26, '#A87A55', 1.5, 0, -6, -Math.PI / 2));
  const m1 = muro(14, 5, [3, 2.6, 2.9], '#BD8862'); m1.position.set(0, 0, -3); g.add(m1);
  const hueco = muro(14, 5, [3, 0.66, 1.74], '#99603C'); hueco.position.set(0, 0, -9.2); g.add(hueco);
  const fondo = muro(14, 5, null, '#8A5F6B'); fondo.position.set(3, 0, -14.75); g.add(fondo);

  // Sala
  g.add(tapete(1.7, 0, -0.5));
  punto(0, poner(g, 'siesta', 0, -1.6, 0), 'siesta', 0.55);
  punto(0, poner(g, 'sobremesa', 0.05, -0.35), 'sobremesa', 0.4);
  punto(0, poner(g, 'domingo', 1.55, -0.6, -0.75), 'domingo', 0.55);
  punto(0, poner(g, 'rincon', -1.45, -1.75), 'rincon', 1.55);

  // Comedor: Luna cuelga sobre la mesa.
  punto(1, poner(g, 'merienda', 3, -6.9), 'merienda', 0.78);
  for (const [dx, dz, giro] of [[-0.46, 0.62, Math.PI], [0.46, 0.62, Math.PI], [-0.46, -0.62, 0], [0.46, -0.62, 0]]) {
    const o = poner(g, 'charla', 3 + dx, -6.9 + dz, giro);
    if (dx < 0 && dz > 0) punto(1, o, 'charla', 0.85);
  }
  punto(1, poner(g, 'cafecito', 4.75, -7.4), 'cafecito', 0.56);
  const luna = poner(g, 'luna', 3, -6.35, 0, undefined, 1.45, false);
  punto(1, luna, 'luna', 0.06);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 3, 8), material('laton'));
  cable.position.set(3, 1.45 + 0.57 + 1.5, -6.35); g.add(cable);

  // Recámara, al otro lado del espejo.
  const espejo = poner(g, 'mirada', 3, -9.2, 0, undefined, 0, false);
  let vidrio;
  espejo.traverse((o) => { if (o.name === 'vidrio') { o.traverse((m) => m.isMesh && (vidrio = m)); } });
  if (!vidrio) espejo.traverse((o) => { if (o.isMesh && o.material.name === 'espejo') vidrio = o; });
  vidrio.material = vidrio.material.clone(); vidrio.material.transparent = true; vidrio.material.side = THREE.DoubleSide;
  punto(1, espejo, 'mirada', 1.2);
  g.add(tapete(1.8, 3, -12.6));
  punto(2, poner(g, 'sueno', 3, -13.55), 'sueno', 0.75);
  for (const x of [1.78, 4.22]) {
    const v = poner(g, 'vela', x, -14.35);
    const l = poner(g, 'luciernaga', x, -14.35, 0, undefined, 0.51, false);
    if (x < 3) punto(2, v, 'vela', 0.4);
    else punto(2, l, 'luciernaga', 0.42);
  }
  punto(2, poner(g, 'ratito', 1.75, -12.25, 0.4), 'ratito', 0.55);
  return { g, puntos, vidrio };
}

// Recorrido de la cámara: [posición, mirada].
const VISTA = {
  sala: [V(-0.35, 1.7, 4.9), V(0.05, 0.6, -1)],
  sala2: [V(0.3, 1.62, 4.3), V(0.25, 0.6, -1.1)],
  puerta: [V(3, 1.79, -2.4), V(3, 1.5, -7)],
  comedor: [V(3, 2.0, -2.45), V(3, 0.95, -7)],
  comedor2: [V(3, 1.9, -3.4), V(3, 1.15, -7)],
  aro: [V(3, 1.74, -6.35), V(3, 1.45, -9.2)],
  espejo: [V(3, 1.12, -8.4), V(3, 1.0, -12)],
  cruce: [V(3, 1.15, -9.3), V(3, 0.9, -12.5)],
  cama: [V(2.3, 2.05, -9.55), V(3, 0.35, -13.3)],
  cama2: [V(3.6, 1.85, -9.8), V(3, 0.4, -13.4)],
};
function camino(claves, t) {
  const n = claves.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i;
  const a = VISTA[claves[i]], b = VISTA[claves[i + 1]];
  return [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k)];
}

/* ───────── Motor ───────── */
export async function crearPelicula({ contenedor, canvas, velo, alElegir, capaPuntos, portadaLogo }) {
  const e = escenario(canvas);
  const { render, escena, camara, hemi, foco, solEn, focos } = e;
  const vertical = () => innerWidth / innerHeight < 0.85;
  material('roble'); await respirar();
  material('nogal'); await respirar();
  material('boucle'); await respirar();
  await preparar([['pausa'], ['domingo'], ['sobremesa'], ['ratito'], ['siesta'], ['nube']]);
  let repisa = crearRepisa(vertical());
  repisa.g.position.set(-30, 0, 0);

  const estudio = new THREE.Group(); // Pausa
  estudio.position.set(-20, 0, 0);
  estudio.add(plano(20, 20, '#7a3f14', 0, 0, 0, -Math.PI / 2), plano(20, 8, '#7a3f14', 0, 4, -3));
  const pausa = mueble('pausa', 'roble');
  estudio.add(pausa);
  const sombraPausa = sombra(0.5, 0.4, 0.4); estudio.add(sombraPausa);

  escena.add(repisa.g, estudio);
  let rizos = new THREE.Group(), casa = { g: new THREE.Group(), puntos: [], vidrio: null }, lista = false;

  const secciones = [...contenedor.querySelectorAll('.escena')];
  const rotulos = [...contenedor.querySelectorAll('.rotulo')];
  let actual = 0, p = 0, sucio = true, inicio = performance.now(), elegido = null, visible = true;

  secciones.forEach((s, i) => ScrollTrigger.create({
    trigger: s, start: 'top top', end: i === secciones.length - 1 ? 'bottom bottom' : 'bottom top',
    onUpdate: (t) => { if (t.isActive) actual = i; if (actual === i) { p = t.progress; sucio = true; } },
    onToggle: (t) => { if (t.isActive) { actual = i; p = t.progress; sucio = true; if (elegido) elegir(null); } },
    onRefresh: (t) => { if (t.isActive) { actual = i; p = t.progress; sucio = true; } },
  }));

  const nombres = secciones.map((s) => s.dataset.escena);
  const cuartoDe = { sala: 0, comedor: 1, recamara: 2 };

  let botones = [];
  const crearBotones = () => (botones = casa.puntos.map((pt) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'punto'; b.hidden = true;
    b.setAttribute('aria-label', `Ver ficha de ${pieza(pt.id).nombre}`);
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => elegir(elegido === pt ? null : pt);
    capaPuntos.append(b);
    return b;
  }));
  function elegir(pt) {
    elegido = pt; sucio = true;
    botones.forEach((b, i) => b.setAttribute('aria-pressed', String(casa.puntos[i] === pt)));
    alElegir(pt ? pt.id : null);
  }

  function mirar(pos, obj, abre = 0.68) {
    camara.position.copy(pos); camara.lookAt(obj);
    // En vertical se aleja para que quepa el ancho de la escena.
    const a = camara.aspect;
    camara.fov = a < 1 ? Math.min(76, 34 / Math.pow(a, abre)) : 34;
    camara.updateProjectionMatrix();
  }

  const dibujar = {
    repisa(p) {
      const R = repisa;
      const fov = (34 * Math.PI) / 180;
      camara.fov = 34; camara.updateProjectionMatrix();
      const margenArriba = R.vertical ? 0.64 : 0.57; // fracción útil para la estantería
      const dist = Math.max(R.alto / margenArriba / 2 / Math.tan(fov / 2), (R.W * 1.06) / 2 / Math.tan(fov / 2) / camara.aspect);
      const vistaAlto = 2 * dist * Math.tan(fov / 2);
      const cy = R.alto / 2 + vistaAlto * (R.vertical ? 0.065 : 0.1);
      const acerca = 1 - 0.07 * suave(0, 1, p);
      camara.position.set(-30, cy, dist * acerca + 0.3); camara.lookAt(-30, cy, 0);
      R.nichos.forEach((n, i) => n(suave(0.04 + i * 0.105, 0.16 + i * 0.105, p)));
      hemi.intensity = 0.42; escena.environmentIntensity = 0.45;
      solEn(-30, 0, -2, 4.5, 4, 1.1);
      foco(0, -30, R.alto + 0.5, 1.4, 2.5, 8);
      // Sin fundido desde negro: el lienzo releva a la imagen de portada, que ya es este cuadro.
      return { brillo: 1, fondo: '#160c06' };
    },

    pausa(p) {
      const sep = suave(0.08, 0.28, p), n = pausa.userData.partes.length;
      separar(pausa, sep, (i) => sep * (1 - suave(0.36 + (i / n) * 0.26, 0.48 + (i / n) * 0.26, p)));
      const giro = -Math.PI / 2 * suave(0.32, 0.74, p);
      pausa.rotation.y = giro;
      sombraPausa.rotation.z = giro;
      const vert = camara.aspect < 1;
      const d = mezcla(4.6, 2.65, suave(0, 0.16, p)) * (1 + 0.28 * sep * (1 - suave(0.6, 0.8, p)));
      mirar(V(-20, 0.78, d * (vert ? 1.12 : 1)), V(-20, vert ? 0.56 : 0.5, 0));
      const cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!vert) camara.setViewOffset(cw, ch, -cw * 0.17 * suave(0.3, 0.5, p), 0, cw, ch);
      hemi.intensity = 0.38; escena.environmentIntensity = 0.55;
      solEn(-20, 0, -2.6, 2.8, 1.8, 2.4);
      foco(0, -19, 1.3, 0.8, 1.4);
      return { brillo: suave(0, 0.07, p), fondo: '#4a240b' };
    },

    anillo(p) {
      if (p < 0.46) {
        separar(pausa, 0);
        pausa.rotation.y = -Math.PI / 2;
        const k = suave(0, 0.44, p);
        const disco = V(-20, 0.42, 0.24);
        mirar(V(-20, mezcla(0.78, 0.425, suave(0, 0.3, p)), mezcla(2.65, 0.3, Math.pow(k, 0.55))), V(-20, mezcla(0.5, 0.42, suave(0, 0.25, p)), 0).lerp(disco, k));
        hemi.intensity = 0.3; escena.environmentIntensity = mezcla(0.55, 0.3, k);
        solEn(-20, 0, mezcla(-2.6, -3, k), mezcla(2.8, 1, k), mezcla(1.8, 0.7, k), 2.4);
        foco(0, -19, 1.3, 0.8, 1.4 * (1 - k));
        return { brillo: 1 - suave(0.38, 0.46, p), fondo: '#4a240b' };
      }
      const k = (p - 0.46) / 0.54;
      mirar(V(-10, mezcla(0.62, 0.5, k), mezcla(1.5, -3.4, k)), V(-10, 0.22, mezcla(-0.4, -5.8, k)));
      hemi.intensity = 0.16; escena.environmentIntensity = 0.25;
      solEn(-10, -2, -5, 1.1, -0.5, 2.6); // luz rasante
      foco(0, -10, 0.8, -6.4, 14 * suave(0.2, 0.9, k), 7);
      return { brillo: suave(0.46, 0.56, p), fondo: '#24130a', velo: suave(0.86, 1, p) };
    },

    casa(cuarto, p) {
      const [pos, obj] = cuarto === 0
        ? (p < 0.55 ? camino(['sala', 'sala2'], p / 0.55) : camino(['sala2', 'puerta', 'comedor'], suave(0.55, 1, p)))
        : cuarto === 1
          ? (p < 0.5 ? camino(['comedor', 'comedor2'], p / 0.5) : camino(['comedor2', 'aro', 'espejo'], suave(0.5, 1, p)))
          : (p < 0.4 ? camino(['espejo', 'cruce', 'cama'], suave(0, 0.4, p)) : camino(['cama', 'cama2'], (p - 0.4) / 0.6));
      const abre = cuarto === 0 ? mezcla(0.95, 0.68, suave(0.55, 1, p)) : cuarto === 1 ? mezcla(0.68, 0.84, suave(0.55, 1, p)) : 0.84;
      mirar(pos, obj, abre);
      const z = pos.z;
      const aCom = THREE.MathUtils.clamp((0.5 - z) / 3.5, 0, 1);
      const aRec = THREE.MathUtils.clamp((-7.4 - z) / 2.2, 0, 1);
      const dim = elegido ? 0.4 : 1;
      hemi.intensity = mezcla(mezcla(0.55, 0.36, aCom), 0.16, aRec) * dim;
      escena.environmentIntensity = mezcla(mezcla(0.62, 0.42, aCom), 0.18, aRec) * dim;
      const cz = z > -2 ? -1 : z > -8.2 ? -6.8 : -13;
      solEn(z > -2 ? 0 : 3, cz, -3.5, mezcla(3.2, 4.5, aCom), 2.5, mezcla(mezcla(2.3, 1.3, aCom), 0.28, aRec) * dim);
      foco(0, -1.45, 1.42, -1.72, aCom < 1 ? 2.2 * dim : 0);
      foco(1, 3, 1.74, -6.2, aCom > 0 && aRec < 1 ? 2.8 * dim : 0);
      foco(2, 1.78, 0.82, -14.15, aRec > 0 ? 1.5 * dim : 0);
      foco(3, 4.22, 0.82, -14.15, aRec > 0 ? 1.5 * dim : 0);
      if (elegido) foco(z > -2 ? 1 : 0, elegido.pos.x + 0.3, elegido.pos.y + 0.55, elegido.pos.z + 0.7, 4, 3);
      casa.vidrio.material.opacity = THREE.MathUtils.clamp((-z - 7.2) * -0.9 + 0.82, 0, 0.82);
      casa.vidrio.visible = z > -9.1;
      const entra = cuarto === 0 ? suave(0, 0.08, p) : 1;
      return { brillo: entra, fondo: aRec > 0.5 ? '#3a211d' : '#6e4128', velo: cuarto === 0 ? 1 - suave(0, 0.12, p) : 0 };
    },
  };

  function cuadro(t) {
    const nombre = nombres[actual];
    camara.clearViewOffset();
    focos.forEach((f) => (f.intensity = 0));
    repisa.g.visible = nombre === 'repisa';
    estudio.visible = nombre === 'pausa' || (nombre === 'anillo' && p < 0.46);
    rizos.visible = nombre === 'anillo' && p >= 0.46;
    casa.g.visible = nombre in cuartoDe;
    // Mientras la casa termina de prepararse, la luz sigue apagada.
    const r = nombre in cuartoDe ? (lista ? dibujar.casa(cuartoDe[nombre], p) : { brillo: 0, fondo: '#160c06' }) : dibujar[nombre](p, t);
    render.toneMappingExposure = r.brillo;
    escena.background.set(r.fondo).multiplyScalar(r.brillo);
    velo.style.opacity = r.velo || 0;

    // Rótulos y puntos.
    for (const el of rotulos) {
      const [de, a, b] = [el.dataset.de, +el.dataset.desde || 0, +el.dataset.hasta || 1.01];
      el.classList.toggle('visible', de === nombre && p >= a && p < b);
    }
    if (portadaLogo) portadaLogo.style.opacity = nombre === 'repisa' && p < 0.02 && performance.now() < 1100 ? 1 : 0;

    render.render(escena, camara);
    const cuarto = cuartoDe[nombre];
    const quieto = cuarto === 0 ? p < 0.6 : cuarto === 1 ? p < 0.55 : p > 0.38;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    casa.puntos.forEach((pt, i) => {
      const v = pt.pos.clone().project(camara);
      const ver = cuarto === pt.cuarto && quieto && v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.82;
      botones[i].hidden = !ver;
      if (ver) botones[i].style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    });
  }

  new IntersectionObserver(([x]) => { visible = x.isIntersecting; sucio = true; }).observe(contenedor);
  addEventListener('resize', () => {
    if (vertical() !== repisa.vertical) {
      escena.remove(repisa.g);
      repisa = crearRepisa(vertical()); repisa.g.position.set(-30, 0, 0); escena.add(repisa.g);
    }
    sucio = true;
  });
  focos.forEach((f) => (f.intensity = 1));
  await render.compileAsync(escena, camara);
  inicio = performance.now();
  // El resto se prepara por partes, con la repisa ya en pantalla.
  (async () => {
    await preparar([['rincon'], ['merienda'], ['charla'], ['cafecito'], ['luna'], ['mirada'], ['sueno'], ['vela'], ['luciernaga']]);
    const nuevosRizos = crearRizos(); nuevosRizos.position.set(-10, 0, 0); await respirar();
    const nuevaCasa = crearCasa(); await respirar();
    await render.compileAsync(nuevosRizos, camara, escena);
    await render.compileAsync(nuevaCasa.g, camara, escena);
    rizos = nuevosRizos; casa = nuevaCasa; lista = true;
    escena.add(rizos, casa.g);
    crearBotones();
    // Un cuadro con todo visible sube geometrías y sombras antes del primer recorrido.
    const antes = [rizos.visible, casa.g.visible, estudio.visible];
    rizos.visible = casa.g.visible = estudio.visible = true;
    render.render(escena, camara);
    [rizos.visible, casa.g.visible, estudio.visible] = antes;
    sucio = true;
  })();
  const medir = vigilante(render, escena);
  render.setAnimationLoop((ms) => {
    if (!visible || document.hidden) return;
    const t = (ms - inicio) / 1000;
    if (ajustar(render, camara)) sucio = true;
    if (!sucio && t > 0.8 && performance.now() > 3000) return;
    if (sucio) medir(ms);
    sucio = false;
    cuadro(t);
  });
  return { elegir, depurar: () => ({ escena: nombres[actual], p }) };
}

/* ───────── Se queda: se apagan las luces y Pausa se vuelve isotipo ───────── */
export async function crearCierre({ contenedor, canvas, marca, rotulo }) {
  const e = escenario(canvas);
  const { render, escena, camara, hemi, foco, solEn, focos } = e;
  const g = new THREE.Group();
  escena.add(g);
  await preparar([['pausa'], ['domingo'], ['rincon'], ['siesta'], ['sobremesa']]);
  g.add(plano(24, 24, '#8a5230', 0, 0, 0, -Math.PI / 2), plano(24, 10, '#8a5230', 0, 5, -3.2));
  const pausa = poner(g, 'pausa', 0, 0, -Math.PI / 2);
  const otros = [
    [poner(g, 'domingo', -1.5, -0.7, 0.5), -1.5, 1.2, 0],
    [poner(g, 'rincon', 1.15, -1.1), 1.15, 1.4, -1],
    [poner(g, 'siesta', -0.3, -2.3), -0.3, 1.5, -1.7],
    [poner(g, 'sobremesa', 1.55, -0.2), 1.55, 1.0, 0.3],
  ];
  let p = 0, sucio = true, visible = false;
  ScrollTrigger.create({ trigger: contenedor, start: 'top top', end: 'bottom bottom', onUpdate: (t) => { p = t.progress; sucio = true; }, onRefresh: (t) => { p = t.progress; sucio = true; } });
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; sucio = true; }).observe(contenedor);
  addEventListener('resize', () => (sucio = true));
  focos.forEach((f) => (f.intensity = 1));
  await render.compileAsync(escena, camara);
  render.setAnimationLoop(() => {
    if (!visible || document.hidden) return;
    if (ajustar(render, camara)) sucio = true;
    if (!sucio) return;
    sucio = false;
    const apagado = otros.map((_, i) => 1 - suave(0.06 + i * 0.1, 0.14 + i * 0.1, p));
    const resto = apagado.reduce((a, b) => a + b, 0) / 4;
    focos.forEach((f) => (f.intensity = 0));
    hemi.intensity = 0.02 + 0.35 * resto;
    escena.environmentIntensity = 0.06 + 0.45 * resto;
    otros.forEach(([, x, y, z], i) => foco(i, x, y, z + 0.6, 4 * apagado[i], 2.6));
    solEn(0, 0, -1.5, 3, 3, 0.25 + 1.3 * resto + 0.9 * suave(0.45, 0.6, p));
    otros.forEach(([o]) => (o.visible = p < 0.6));
    // Teleobjetivo de perfil, como el isotipo.
    camara.fov = 14;
    const alto = 0.84, fraccion = camara.aspect < 1 ? 0.32 : 0.42;
    const d = alto / fraccion / 2 / Math.tan((7 * Math.PI) / 180);
    const k = suave(0.4, 0.66, p);
    camara.position.set(0, mezcla(2.2, 0.42, k), d * mezcla(1.55, 1, k));
    camara.lookAt(0, 0.42, 0);
    camara.setViewOffset(canvas.clientWidth, canvas.clientHeight, 0, canvas.clientHeight * 0.06, canvas.clientWidth, canvas.clientHeight);
    camara.updateProjectionMatrix();
    const f = suave(0.7, 0.84, p);
    render.toneMappingExposure = 1 - f;
    escena.background.set('#2B1A10');
    canvas.style.opacity = 1 - f;
    render.render(escena, camara);
    // El isotipo cae justo sobre la silla.
    const h = canvas.clientHeight, w = canvas.clientWidth;
    const arriba = V(0, 0.84, 0).project(camara), abajo = V(0, 0, 0).project(camara);
    const y1 = ((1 - arriba.y) / 2) * h, y2 = ((1 - abajo.y) / 2) * h;
    Object.assign(marca.style, { opacity: f, height: `${y2 - y1}px`, top: `${y1}px`, left: `${w / 2}px` });
    rotulo.classList.toggle('visible', p > 0.82);
  });
}
