// Mapa, fachada y entrega, dibujados con las cuatro formas: anillo, poste, arco y losa.
const C = { boucle: '#efe8db', lino: '#ddd0bb', roble: '#bc8c5f', nogal: '#2b1a10', laca: '#7a3f14', malva: '#b0868c', laton: '#c6a45c' };
const anillo = (x, y, r, c, g = r * 0.45) => `<circle cx="${x}" cy="${y}" r="${r - g / 2}" fill="none" stroke="${c}" stroke-width="${g}"/>`;
const poste = (x, y, h, c, w = 10) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const losa = (x, y, w, c, h = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${c}"/>`;
const arco = (x, y, w, h, c) => `<path d="M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z" fill="${c}"/>`;

export function mapa() {
  const arbol = (x, y, c) => poste(x - 4, y, 34, C.nogal, 8) + anillo(x, y - 8, 20, c);
  const casa = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>` + arco(x + w / 2 - 12, y + h - 38, 24, 38, C.boucle) + losa(x - 6, y - 10, w + 12, C.nogal);
  return `<svg class="ilustracion" viewBox="0 0 640 420" role="img" aria-label="Mapa ilustrado y ficticio: Quedo está en la esquina de la Calle del Buen Descanso, en la Colonia Los Anillos">
  <rect width="640" height="420" fill="${C.lino}"/>
  <path d="M0 250H640M250 0V420" stroke="${C.boucle}" stroke-width="54" fill="none"/>
  ${casa(40, 80, 80, 90, C.roble)}${casa(140, 110, 70, 60, C.malva)}${casa(310, 70, 90, 100, C.roble)}${casa(450, 100, 110, 70, C.malva)}${casa(50, 320, 130, 70, C.malva)}${casa(470, 310, 100, 80, C.roble)}
  ${anillo(250, 250, 44, C.roble, 12)}
  ${arbol(230, 90, C.laca)}${arbol(280, 160, C.malva)}${arbol(580, 200, C.laca)}${arbol(30, 200, C.malva)}${arbol(420, 350, C.laca)}
  <g><rect x="300" y="284" width="150" height="104" fill="${C.laca}"/>${arco(352, 316, 46, 72, C.laton)}${losa(290, 272, 170, C.nogal, 16)}
  ${anillo(322, 332, 14, C.boucle, 6)}${anillo(428, 332, 14, C.boucle, 6)}</g>
  <g font-family="Familjen Grotesk, sans-serif" fill="${C.nogal}" font-weight="700" font-size="15">
  <text x="14" y="255">Calle del Buen Descanso</text><text x="262" y="24">Col. Los Anillos</text><text x="300" y="408">Quedo · núm. 84</text></g></svg>`;
}

export function fachada() {
  const nicho = (x, y, forma) => `<rect x="${x}" y="${y}" width="74" height="66" fill="${C.laton}" opacity=".85"/>${forma}${losa(x - 4, y + 62, 82, C.nogal, 8)}`;
  return `<svg class="ilustracion" viewBox="0 0 640 360" role="img" aria-label="Fachada ilustrada: un arco de entrada y la estantería encendida en el escaparate">
  <rect width="640" height="360" fill="${C.roble}"/>
  <rect x="40" y="52" width="560" height="276" fill="${C.laca}"/>${losa(20, 36, 600, C.nogal, 22)}
  <g>${nicho(72, 150, anillo(109, 186, 24, C.laca))}${nicho(158, 150, arco(173, 172, 44, 40, C.roble))}${nicho(244, 150, losa(252, 186, 58, C.boucle, 18) + poste(276, 200, 12, C.nogal))}${nicho(330, 150, poste(362, 160, 52, C.nogal, 7) + anillo(365, 172, 16, C.boucle))}
  ${nicho(72, 232, losa(80, 270, 58, C.malva, 24))}${nicho(158, 232, '')}${nicho(244, 232, anillo(281, 268, 24, C.boucle))}${nicho(330, 232, arco(350, 250, 34, 44, C.nogal))}</g>
  ${arco(450, 126, 110, 202, C.nogal)}${arco(462, 138, 86, 190, C.boucle)}${anillo(532, 250, 9, C.laton, 4)}
  <g transform="translate(236 68) scale(.36)" fill="none" stroke="${C.boucle}" stroke-width="19.49"><circle cx="98.3" cy="50" r="34.54"/><path d="M132.84 6V143M171.81 6V50a34.55 34.55 0 0 0 69.1 0M240.9 6V94M275.44 50H344.5a34.55 34.55 0 1 0-10 24"/><circle cx="410.07" cy="50" r="34.54"/><path d="M444.61 94V-43"/><circle cx="513.7" cy="50" r="34.54"/></g>
  <rect y="328" width="640" height="32" fill="${C.nogal}"/></svg>`;
}

export function escenaEntrega() {
  return `<svg class="ilustracion entrega-anim" viewBox="0 0 640 260" role="img" aria-label="La caja sale de la tienda, cruza la calle y llega a tu puerta. Al abrir, el cuarto se ilumina.">
  <rect width="640" height="260" fill="${C.lino}"/>
  <rect x="24" y="80" width="130" height="130" fill="${C.laca}"/>${losa(14, 66, 150, C.nogal, 16)}${arco(64, 130, 50, 80, C.laton)}
  <g id="casa-destino"><rect x="470" y="60" width="150" height="150" fill="${C.roble}"/>${losa(460, 46, 170, C.nogal, 16)}
    ${arco(510, 110, 70, 100, C.nogal)}<g class="luz-casa" opacity="0">${arco(510, 110, 70, 100, '#ffd48f')}${anillo(545, 158, 18, C.laca)}${losa(520, 196, 50, C.nogal, 8)}</g>
    <rect class="puerta" x="510" y="145" width="70" height="65" fill="${C.malva}"/></g>
  <rect y="210" width="640" height="50" fill="${C.roble}"/>${losa(200, 230, 50, C.boucle, 8)}${losa(300, 230, 50, C.boucle, 8)}${losa(400, 230, 50, C.boucle, 8)}
  <g class="paquete" transform="translate(62 154)"><rect width="56" height="56" fill="#c99a6b"/><rect width="56" height="12" fill="${C.laca}"/>${anillo(16, 6, 4, C.boucle, 2)}${anillo(36, 6, 4, C.boucle, 2)}${anillo(28, 34, 9, C.nogal, 4)}${poste(35, 24, 22, C.nogal, 4)}</g>
  <rect class="noche" width="640" height="260" fill="${C.nogal}" opacity="0" style="mix-blend-mode:multiply"/></svg>`;
}
