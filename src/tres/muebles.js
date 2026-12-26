// Los 16 muebles modelados con código, con las medidas del catálogo.
// Se construyen en centímetros: origen en el centro del piso, ancho X, fondo Z (frente +Z), alto Y.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { material } from './materiales.js';
import { pieza } from '../data/tienda.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let DETALLE = 1; // 1 alto, 0.6 medio, 0.4 bajo
export const fijarDetalle = (d) => (DETALLE = d);
const seg = (n) => Math.max(8, Math.round(n * DETALLE));

// UV por proyección en centímetros. eje = dirección de la veta.
function uvs(geo, escala, eje = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(a.clone().sub(b));
    const m = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const cara = m.indexOf(Math.max(...m));
    let ejes = [0, 1, 2].filter((k) => k !== cara);
    if (ejes.includes(eje)) ejes = [ejes.find((k) => k !== eje), eje];
    [a, b, c].forEach((v, j) => {
      uv[(i + j) * 2] = v.getComponent(ejes[0]) / escala;
      uv[(i + j) * 2 + 1] = v.getComponent(ejes[1]) / escala;
    });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function malla(geo, mat, eje = 1) {
  const tela = ['boucle', 'malva', 'caramelo'].includes(mat);
  const m = new THREE.Mesh(uvs(geo, tela ? 17 : 48, eje), material(mat));
  m.castShadow = m.receiveShadow = mat !== 'luz';
  return m;
}

// Rizo en la silueta: desplaza los vértices de un volumen de tela.
function rizar(geo, amp = 0.32) {
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  const g = mergeVertices(geo, 0.01);
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = Math.sin(x * 2.9 + Math.sin(y * 2.1)) * Math.sin(y * 3.3 + Math.sin(z * 2.4)) * Math.sin(z * 3.1 + Math.sin(x * 1.9));
    const d = (k - 0.15) * amp;
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  g.computeVertexNormals();
  return g;
}

// Caja redondeada con vértices repartidos para que el rizo se note.
function cojin(w, h, d, r, mat) {
  const paso = 1.5 / DETALLE;
  const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / paso), Math.ceil(h / paso), Math.ceil(d / paso));
  const p = g.attributes.position, v = V(0, 0, 0), c = V(0, 0, 0);
  const lim = V(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.copy(v).clamp(lim.clone().negate(), lim);
    v.sub(c).normalize().multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return malla(rizar(g), mat);
}

const caja = (w, h, d, mat, r = 0.8, eje = 1) => malla(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), mat, eje);

// Sólido de revolución con orillas redondas: radio, altura y radios de canto. Base en y=0.
function disco(radio, alto, r1, mat, r2 = r1, esTela = false) {
  const pts = [new THREE.Vector2(0.001, 0)];
  const paso = esTela ? Math.max(6, seg(12)) : 6;
  for (let i = 0; i <= paso; i++) {
    const a = -Math.PI / 2 + (i / paso) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radio - r1 + Math.cos(a) * r1, r1 + Math.sin(a) * r1));
  }
  for (let i = 0; i <= paso; i++) {
    const a = (i / paso) * (Math.PI / 2);
    pts.push(new THREE.Vector2(radio - r2 + Math.cos(a) * r2, alto - r2 + Math.sin(a) * r2));
  }
  pts.push(new THREE.Vector2(0.001, alto));
  if (esTela) {
    // Subdivide los tramos rectos para que el rizo cubra tapas y costados.
    const fino = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const k = Math.ceil(pts[i].distanceTo(pts[i + 1]) / (1.6 / DETALLE));
      for (let j = 0; j < k; j++) fino.push(pts[i].clone().lerp(pts[i + 1], j / k));
    }
    fino.push(pts.at(-1));
    return malla(rizar(new THREE.LatheGeometry(fino, Math.max(64, Math.ceil((radio * 6.28) / (1.5 / DETALLE))))), mat);
  }
  return malla(new THREE.LatheGeometry(pts, seg(72)), mat);
}

const cilindro = (radio, alto, mat, n = 32) => malla(new THREE.CylinderGeometry(radio, radio, alto, seg(n)), mat);

// Extrusión de un contorno sin crecer fuera de él.
function extruir(forma, grosor, mat, bisel = 0.6, eje = 1) {
  const g = new THREE.ExtrudeGeometry(forma, {
    depth: grosor - bisel * 2, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel,
    bevelSegments: 3, curveSegments: Math.max(48, seg(64)),
  });
  g.translate(0, 0, -(grosor - bisel * 2) / 2);
  return malla(g, mat, eje);
}

function anilloForma(R, r) {
  const s = new THREE.Shape();
  s.absarc(0, 0, R, 0, Math.PI * 2);
  const h = new THREE.Path();
  h.absarc(0, 0, r, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

const en = (o, x, y, z) => (o.position.set(x, y, z), o);

// Parte = grupo con nombre y vector para separarla.
function parte(raiz, tipo, sep, ...hijos) {
  const g = new THREE.Group();
  g.name = tipo;
  g.userData.sep = V(...sep);
  g.add(...hijos);
  raiz.add(g);
  return g;
}

const MADERA = (c) => (c === 'nogal' ? 'nogal' : 'roble');

const FAB = {
  pausa(g, color) {
    const mad = MADERA(color), R = 20, r = 11.2, cy = 42;
    for (const lado of [-1, 1]) {
      const x = lado * 22;
      // Perfil = isotipo: anillo, pata delantera corta y poste trasero alto (z negativo).
      // Las patas son un pelo más delgadas que el anillo y quedan metidas en él.
      const tira = (x0, x1, y1) => {
        const s = new THREE.Shape();
        s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, y1); s.lineTo(x0, y1);
        const m = extruir(s, 5.9, mad, 0.7); m.rotation.y = -Math.PI / 2; m.position.x = x;
        return m;
      };
      const aro = extruir(anilloForma(R, r), 6, mad, 0.7);
      aro.rotation.y = -Math.PI / 2; aro.position.set(x, cy, 0);
      parte(g, 'anillo', [lado * 16, 0, 0], aro);
      parte(g, 'poste', [lado * 16, 0, 14], tira(r, R, cy));
      parte(g, 'poste', [lado * 16, 0, -14], tira(-R, -r, 84));
      const tapa = disco(11.1, 3.2, 1.2, 'boucle', 1.2, true);
      tapa.rotation.z = -lado * Math.PI / 2; tapa.position.set(lado * 20.8, cy, 0);
      parte(g, 'cojin', [lado * 33, 0, 0], tapa);
    }
    const rollo = disco(17.4, 38, 3, 'boucle', 3, true);
    rollo.rotation.z = -Math.PI / 2; rollo.position.set(-19, cy, 0);
    parte(g, 'cojin', [0, 17, 4], rollo);
    parte(g, 'cojin', [0, 27, -10], en(cojin(37.6, 24, 7, 3, 'boucle'), 0, 71.4, -15.4));
  },

  charla(g, color) {
    const mad = MADERA(color);
    for (const x of [-17, 17]) {
      parte(g, 'poste', [x * 0.7, -6, 10], en(cilindro(2.3, 41, mad, 24), x, 20.5, 16));
      parte(g, 'poste', [x * 0.7, -6, -10], en(cilindro(2.3, 79, mad, 24), x, 39.5, -18.5));
    }
    parte(g, 'cojin', [0, 8, 6], en(disco(23, 9, 4.2, 'boucle', 4.2, true), 0, 39.5, 1));
    const s = new THREE.Shape();
    s.moveTo(-25, 0); s.lineTo(25, 0); s.absellipse(0, 0, 25, 24, 0, Math.PI, false);
    const resp = extruir(s, 6.4, 'boucle', 2.6);
    resp.position.set(0, 61, -20.8);
    parte(g, 'cojin', [0, 17, -8], resp);
  },

  ratito(g, color) {
    const mad = color === 'nogal' ? 'nogal' : 'roble';
    const s = new THREE.Shape();
    s.moveTo(-20, 0); s.lineTo(-11.5, 0); s.lineTo(-11.5, 3);
    s.absarc(0, 3, 11.5, Math.PI, 0, true);
    s.lineTo(11.5, 0); s.lineTo(20, 0); s.lineTo(20, 38); s.lineTo(-20, 38);
    parte(g, 'arco', [0, -4, 0], extruir(s, 40, mad, 0.9));
    parte(g, 'cojin', [0, 16, 0], en(disco(21.5, 10.4, 5, color === 'malva' ? 'malva' : 'boucle', 5, true), 0, 37.6, 0));
  },

  nube(g, color) {
    parte(g, 'losa', [0, -10, 0], disco(27, 7, 1.2, 'nogal'));
    parte(g, 'cojin', [0, 14, 0], en(disco(37, 36, 15, color || 'caramelo', 15, true), 0, 6, 0));
  },

  siesta(g, color) {
    const tela = color || 'boucle';
    for (const lado of [-1, 1]) {
      const aro = extruir(anilloForma(33, 9.5), 9, 'roble', 1.6);
      aro.rotation.y = Math.PI / 2; aro.position.set(lado * 90.5, 33, 0);
      parte(g, 'anillo', [lado * 38, 0, 0], aro);
    }
    parte(g, 'losa', [0, -8, 0], en(caja(172, 6, 76, 'roble', 1.5, 0), 0, 11, 0));
    parte(g, 'cojin', [0, 14, 8], en(cojin(172, 25, 80, 11, tela), 0, 26.3, 3));
    for (const x of [-43, 43]) parte(g, 'cojin', [x * 0.35, 34, -10], en(cojin(84, 41, 19, 8.5, tela), x, 59.3, -33.2));
  },

  domingo(g, color) {
    const tela = color || 'malva';
    parte(g, 'losa', [0, -10, 0], disco(34, 14, 1.4, 'nogal'));
    parte(g, 'cojin', [0, 10, 6], en(disco(46, 29, 13.5, tela, 13.5, true), 0, 12.5, 0));
    const R = 36, rt = 12, a0 = -0.34, a1 = Math.PI + 0.34, cz = 1.6;
    class Arco extends THREE.Curve {
      getPoint(t, o = V(0, 0, 0)) { const a = a0 + (a1 - a0) * t; return o.set(Math.cos(a) * R, 0, cz - Math.sin(a) * R); }
    }
    const brazo = new THREE.Group();
    brazo.add(malla(rizar(new THREE.TubeGeometry(new Arco(), seg(130), rt, seg(48), false)), tela));
    for (const t of [0, 1]) {
      const punta = new THREE.Mesh(), c = new Arco().getPoint(t);
      const esf = malla(rizar(new THREE.SphereGeometry(rt, seg(48), seg(32))), tela);
      esf.position.copy(c); brazo.add(esf); punta.visible = false;
    }
    brazo.position.y = 52;
    parte(g, 'anillo', [0, 30, -6], brazo);
  },

  merienda(g, color) {
    const mad = MADERA(color);
    const s = new THREE.Shape(), a = 100 - 47.5;
    s.absarc(a, 0, 47.5, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(-a, 0, 47.5, Math.PI / 2, Math.PI * 1.5, false);
    const tapa = extruir(s, 5.6, mad, 2, 0);
    tapa.rotation.x = -Math.PI / 2; tapa.position.y = 71.2;
    parte(g, 'losa', [0, 22, 0], tapa);
    for (const x of [-62, 62]) {
      const l = new THREE.Shape();
      l.moveTo(-28, 0); l.lineTo(-15, 0); l.lineTo(-15, 40);
      l.bezierCurveTo(-15, 52, -6, 59, 0, 61); l.bezierCurveTo(6, 59, 15, 52, 15, 40);
      l.lineTo(15, 0); l.lineTo(28, 0); l.lineTo(28, 68.5); l.lineTo(-28, 68.5);
      const pata = extruir(l, 11, mad, 1);
      pata.rotation.y = Math.PI / 2; pata.position.x = x;
      parte(g, 'arco', [Math.sign(x) * 30, 0, 0], pata);
    }
  },

  sobremesa(g, color) {
    const mat = color === 'malva' ? 'laca-malva' : 'laca';
    parte(g, 'losa', [0, 20, 0], en(disco(46, 7, 3, mat), 0, 29, 0));
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * Math.PI * 2) / 3 + Math.PI;
      const x = Math.cos(a) * 26, z = -Math.sin(a) * 26;
      parte(g, 'poste', [x * 0.8, 0, z * 0.8], en(disco(8, 29.4, 1, mat), x, 0, z));
    }
  },

  cafecito(g, color) {
    const mat = color === 'laca' ? 'laca' : 'laca-malva';
    parte(g, 'losa', [0, -8, 0], disco(19, 8.5, 3.2, mat));
    parte(g, 'poste', [26, 0, 0], en(cilindro(5.6, 37.8, mat), 0, 27.2, 0));
    parte(g, 'losa', [0, 18, 0], en(disco(23.5, 5.2, 2.4, mat), 0, 45.8, 0));
  },

  sueno(g) {
    parte(g, 'losa', [0, -8, 0],
      en(caja(148, 5, 186, 'nogal', 0.5, 2), 0, 2.5, 6),
      en(caja(168, 23, 208, 'roble', 2.2, 0), 0, 16, 6));
    for (const x of [-42.2, 42.2]) {
      const d = disco(41.4, 12, 5, 'boucle', 5, true);
      d.rotation.x = Math.PI / 2; d.position.set(x, 70.4, -110);
      parte(g, 'anillo', [x * 0.9, 24, 0], d);
    }
    // Ambientación: colchón y ropa de cama, no incluidos.
    const amb = parte(g, 'ambiente', [0, 40, 0],
      en(caja(154, 21, 194, 'blanco', 7), 0, 37, 1),
      en(cojin(158, 18, 112, 7, 'malva'), 0, 40.5, 46),
      en(caja(64, 12, 34, 'blanco', 5.8), -37, 51.5, -73),
      en(caja(64, 12, 34, 'blanco', 5.8), 37, 51.5, -73));
    amb.userData.decor = true;
  },

  vela(g) {
    parte(g, 'arco', [0, -6, 0], disco(21.4, 46.4, 1, 'nogal'));
    const aro = malla(new THREE.TorusGeometry(3.1, 0.85, 12, seg(40)), 'laton');
    aro.position.set(0, 32, 22.65);
    parte(g, 'losa', [0, 0, 24], en(caja(23, 17, 6, 'nogal', 1, 0), 0, 32, 19.8), aro);
    parte(g, 'losa', [0, 18, 0], en(disco(23.5, 5, 2.4, 'laca'), 0, 46, 0));
  },

  silencio(g) {
    const W = 94, H = 135, D = 33, t = 3.6;
    for (const x of [-(W - t) / 2, 0, (W - t) / 2]) parte(g, 'poste', [x * 0.5, 0, 0], en(caja(t, H, D, 'roble', 0.6), x, H / 2, 0));
    for (let i = 0; i < 4; i++) {
      const y = t / 2 + (i * (H - t)) / 3;
      parte(g, 'losa', [0, (i - 1.5) * 9, 16], en(caja(W - 0.2, t, D - 0.2, 'roble', 0.5, 0), 0, y, 0));
    }
    parte(g, 'losa', [0, 0, -24], en(caja(W - 2, H - 2, 1.4, 'roble', 0.3), 0, H / 2, -D / 2 + 1));
    const amb = parte(g, 'ambiente', [0, 0, 40],
      en(cilindro(4, 17, 'laton'), -24, 102, 0),
      en(disco(6.5, 12, 1.5, 'laca'), 23, 47.4, 0),
      en(malla(new THREE.TorusGeometry(7, 3.6, 16, seg(40)), 'boucle'), -22, 14.2, 0));
    amb.userData.decor = true;
  },

  rincon(g) {
    parte(g, 'losa', [0, -10, 0], disco(14, 3, 1, 'laton'));
    parte(g, 'poste', [30, 0, 0], en(cilindro(1.15, 143, 'laton', 16), 0, 74, 0));
    cupula(g, 21, 145);
    const foco = en(malla(new THREE.SphereGeometry(9, seg(32), seg(24)), 'luz'), 0, 143.5, 0);
    foco.userData.foco = true;
    parte(g, 'anillo', [0, 12, 30], foco);
  },

  luciernaga(g) {
    parte(g, 'losa', [0, -5, 0], disco(11, 6, 2.6, 'laca'));
    parte(g, 'poste', [16, 0, 0], en(cilindro(3.4, 20, 'laca'), 0, 16, 0));
    cupula(g, 17, 29);
    const foco = en(malla(new THREE.SphereGeometry(7.4, seg(32), seg(24)), 'luz'), 0, 28.4, 0);
    foco.userData.foco = true;
    parte(g, 'anillo', [0, 4, 18], foco);
  },

  luna(g) {
    const R = 29, r = 17;
    const dif = extruir(anilloForma(R - 1, r), 8, 'luz', 1.4);
    dif.position.y = R; dif.userData.foco = true;
    parte(g, 'anillo', [0, 0, 18], dif);
    const banda = [new THREE.Vector2(R - 1.1, -4.5), new THREE.Vector2(R, -4.5), new THREE.Vector2(R, 4.5), new THREE.Vector2(R - 1.1, 4.5), new THREE.Vector2(R - 1.1, -4.5)];
    const aro = malla(new THREE.LatheGeometry(banda, seg(96)), 'laton');
    aro.rotation.x = Math.PI / 2; aro.position.y = R;
    parte(g, 'anillo', [0, 0, -18], aro);
  },

  mirada(g) {
    const arco = (w, h) => {
      const s = new THREE.Shape(), R = w / 2;
      s.moveTo(-R, 0); s.lineTo(R, 0); s.lineTo(R, h - R); s.absarc(0, h - R, R, 0, Math.PI, false); s.lineTo(-R, 0);
      return s;
    };
    const marco = arco(74, 178);
    const hueco = arco(64, 168).getPoints(seg(48)).map((p) => new THREE.Vector2(p.x, p.y + 5));
    marco.holes.push(new THREE.Path(hueco));
    parte(g, 'arco', [0, 0, 16], extruir(marco, 5, 'roble', 0.8));
    const luna = new THREE.Mesh(new THREE.ShapeGeometry(arco(64.4, 168.4), seg(48)), material('espejo'));
    luna.position.set(0, 4.8, 0.6); luna.name = 'vidrio';
    parte(g, 'losa', [0, 0, -18], luna);
  },
};

function cupula(g, R, y) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * R + 0.001, Math.sin(a) * (R)));
  }
  for (let i = 18; i >= 0; i--) {
    const a = (i / 18) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * (R - 0.9) + 0.001, Math.sin(a) * (R - 0.9)));
  }
  pts.push(pts[0].clone());
  parte(g, 'arco', [0, 30, 0], en(malla(new THREE.LatheGeometry(pts, seg(64)), 'laton'), 0, y, 0));
}

const cacheModelos = new Map();

// Devuelve un grupo en metros. Comparte geometrías entre copias.
export function mueble(id, color) {
  const info = pieza(id);
  const c = info.elegible && info.colores.includes(color) ? color : info.colores[0];
  const clave = `${id}|${c}|${DETALLE}`;
  if (!cacheModelos.has(clave)) {
    const cm = new THREE.Group();
    FAB[id](cm, c);
    cacheModelos.set(clave, cm);
  }
  const interior = cacheModelos.get(clave).clone(true);
  interior.scale.setScalar(0.01);
  const g = new THREE.Group();
  g.add(interior);
  g.name = id;
  g.userData = { id, color: c, partes: interior.children };
  interior.children.forEach((p, i) => {
    p.userData = { sep: cacheModelos.get(clave).children[i].userData.sep.clone(), decor: cacheModelos.get(clave).children[i].userData.decor };
  });
  return g;
}

export const MODELOS = Object.keys(FAB);

// k = 0 armado, 1 separado.
export function separar(obj, k, porParte = null) {
  obj.userData.partes.forEach((p, i) => {
    const t = porParte ? porParte(i, obj.userData.partes.length) : k;
    p.position.copy(p.userData.sep).multiplyScalar(t);
  });
}
