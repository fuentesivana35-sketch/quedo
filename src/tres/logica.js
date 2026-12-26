// Reglas del armador, sin 3D: huellas, choques, paredes, alturas y cuenta. Todo en centímetros.
// El origen es el centro del cuarto; x = ancho, z = largo.
import { pieza, dinero } from '../data/tienda.js';

export const REDONDAS = ['nube', 'sobremesa', 'ratito', 'cafecito', 'vela', 'rincon', 'luciernaga'];
const APOYOS = ['vela', 'cafecito', 'sobremesa', 'merienda', 'ratito'];
const SILLAS = ['charla', 'pausa'];
const MESAS = ['merienda'];
const HOLGURA = 0.5;

export const LIMITES = { ancho: [1.5, 9], largo: [1.5, 9], alto: [1.8, 4] };

export function huella(it) {
  const p = pieza(it.id), girado = it.rot % 2 === 1;
  return { x: it.x, z: it.z, w: girado ? p.d : p.w, d: girado ? p.w : p.d, redonda: REDONDAS.includes(it.id) };
}

export const dentroDe = (x, z, h) =>
  h.redonda ? Math.hypot(x - h.x, z - h.z) <= h.w / 2 : Math.abs(x - h.x) <= h.w / 2 && Math.abs(z - h.z) <= h.d / 2;

// Profundidad de encimado entre dos huellas (0 si no se tocan).
export function encimado(a, b) {
  if (a.redonda && b.redonda) return Math.max(0, a.w / 2 + b.w / 2 - Math.hypot(a.x - b.x, a.z - b.z));
  if (a.redonda !== b.redonda) {
    const c = a.redonda ? a : b, r = a.redonda ? b : a;
    const dx = Math.max(Math.abs(c.x - r.x) - r.w / 2, 0), dz = Math.max(Math.abs(c.z - r.z) - r.d / 2, 0);
    if (dx || dz) return Math.max(0, c.w / 2 - Math.hypot(dx, dz));
    return c.w / 2 + Math.min(r.w / 2 - Math.abs(c.x - r.x), r.d / 2 - Math.abs(c.z - r.z));
  }
  const ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x), oz = (a.d + b.d) / 2 - Math.abs(a.z - b.z);
  return ox > 0 && oz > 0 ? Math.min(ox, oz) : 0;
}

// Altura de la base de cada pieza: piso, sobre un mueble, o colgada del techo.
export function base(it, items, cuarto) {
  const p = pieza(it.id);
  if (p.cuelga) return Math.max(0, Math.min(150, cuarto.alto * 100 - p.h - 20));
  if (it.id === 'luciernaga') {
    let y = 0;
    for (const o of items) if (o !== it && APOYOS.includes(o.id) && dentroDe(it.x, it.z, huella(o))) y = Math.max(y, pieza(o.id).h);
    return y;
  }
  return 0;
}

// Una silla puede entrar bajo la mesa mientras el respaldo quede fuera.
function bajoLaMesa(a, b) {
  const [s, m] = SILLAS.includes(a.id) ? [a, b] : [b, a];
  if (!SILLAS.includes(s.id) || !MESAS.includes(m.id)) return false;
  const p = pieza(s.id), atras = [[0, -1], [-1, 0], [0, 1], [1, 0]][s.rot % 4];
  const resp = { x: s.x + atras[0] * (p.d / 2 - 5), z: s.z + atras[1] * (p.d / 2 - 5), w: s.rot % 2 ? 10 : p.w, d: s.rot % 2 ? p.w : 10, redonda: false };
  return encimado(resp, huella(m)) <= HOLGURA;
}

const cm = (n) => Math.max(1, Math.ceil(n - 0.001));

export function revisar(items, cuarto) {
  const W = cuarto.ancho * 100, L = cuarto.largo * 100, H = cuarto.alto * 100;
  const avisos = [];
  const nombre = (it) => {
    const iguales = items.filter((o) => o.id === it.id);
    return pieza(it.id).nombre + (iguales.length > 1 ? ` ${iguales.indexOf(it) + 1}` : '');
  };
  items.forEach((it) => {
    const h = huella(it), p = pieza(it.id);
    const fuera = [
      ['la pared izquierda', -W / 2 - (h.x - h.w / 2)], ['la pared derecha', h.x + h.w / 2 - W / 2],
      ['la pared del fondo', -L / 2 - (h.z - h.d / 2)], ['el frente', h.z + h.d / 2 - L / 2],
    ].filter(([, v]) => v > HOLGURA);
    for (const [lado, v] of fuera) avisos.push({ uids: [it.uid], texto: `${nombre(it)} se sale ${cm(v)} cm por ${lado}.` });
    const y = base(it, items, cuarto);
    if (y + p.h > H + HOLGURA) avisos.push({ uids: [it.uid], texto: `${nombre(it)} mide ${p.h} cm de alto y no cabe bajo un techo de ${cuarto.alto.toFixed(2)} m.` });
  });
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    const ya = base(a, items, cuarto), yb = base(b, items, cuarto);
    if (ya >= yb + pieza(b.id).h - HOLGURA || yb >= ya + pieza(a.id).h - HOLGURA) continue;
    const e = encimado(huella(a), huella(b));
    if (e > HOLGURA && !bajoLaMesa(a, b)) avisos.push({ uids: [a.uid, b.uid], texto: `${nombre(a)} choca con ${nombre(b)}. Sepáralos al menos ${cm(e)} cm.` });
  }
  return avisos;
}

// Acerca suavemente a la pared cuando queda a menos de 12 cm.
export function alinear(it, cuarto, margen = 12) {
  const h = huella(it), W = cuarto.ancho * 50, L = cuarto.largo * 50;
  const out = { x: it.x, z: it.z };
  if (pieza(it.id).cuelga) return out;
  if (Math.abs(h.x - h.w / 2 + W) < margen) out.x = -W + h.w / 2;
  else if (Math.abs(W - h.x - h.w / 2) < margen) out.x = W - h.w / 2;
  if (Math.abs(h.z - h.d / 2 + L) < margen) out.z = -L + h.d / 2;
  else if (Math.abs(L - h.z - h.d / 2) < margen) out.z = L - h.d / 2;
  return out;
}

// Primer lugar libre, buscando desde la pared del fondo.
export function lugarLibre(nueva, items, cuarto) {
  const W = cuarto.ancho * 100, L = cuarto.largo * 100, h = huella(nueva);
  if (pieza(nueva.id).cuelga) return { x: 0, z: 0 };
  if (nueva.id === 'luciernaga') {
    const apoyo = items.find((o) => APOYOS.includes(o.id) && !items.some((l) => l.id === 'luciernaga' && dentroDe(l.x, l.z, huella(o))));
    if (apoyo) return { x: apoyo.x, z: apoyo.z };
  }
  for (let z = -L / 2 + h.d / 2; z <= L / 2 - h.d / 2; z += 10) {
    for (let k = 0; k <= W / 2; k += 10) for (const x of k ? [-k, k] : [0]) {
      if (Math.abs(x) + h.w / 2 > W / 2) continue;
      const c = { x, z, w: h.w + 6, d: h.d + 6, redonda: h.redonda };
      if (!items.some((o) => !pieza(o.id).cuelga && encimado(c, huella(o)) > 0)) return { x, z };
    }
  }
  return { x: 0, z: 0 };
}

export function cuenta(items) {
  const lineas = [];
  for (const it of items) {
    const p = pieza(it.id);
    let l = lineas.find((x) => x.id === it.id);
    if (!l) lineas.push((l = { id: it.id, nombre: p.nombre, cantidad: 0, total: 0 }));
    l.cantidad++;
    l.total += p.precio;
  }
  const total = lineas.reduce((s, l) => s + l.total, 0);
  return { lineas, total, texto: lineas.map((l) => `${l.nombre}${l.cantidad > 1 ? ' × ' + l.cantidad : ''} ${dinero(l.total)}`).join(' + ') + (lineas.length ? ` = ${dinero(total)}` : '') };
}
