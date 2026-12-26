// Logotipo, isotipo, iconos y patrones, con la geometría del manual.
import { LETRA_U, LETRA_E } from './trazos.js';

export function logo(clase = '', titulo = 'quedo') {
  return `<svg class="${clase}" viewBox="54 108 505 198" role="img" aria-label="${titulo}" fill="none" stroke="currentColor" stroke-width="19.49">
  <circle class="anillo" cx="98.3" cy="207" r="34.54"/><path class="pata" d="M132.84 162.71V300"/>
  <path class="resto" d="${LETRA_U}"/><path class="resto" d="${LETRA_E}"/>
  <circle class="anillo" cx="410.07" cy="207" r="34.54"/><path class="respaldo" d="M444.61 251.29V114"/>
  <circle class="anillo" cx="513.7" cy="207" r="34.54"/></svg>`;
}

export function isotipo(clase = '') {
  return `<svg class="${clase}" viewBox="54 54 150 315" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="33">
  <circle cx="129" cy="211.5" r="58.5"/><path d="M187.5 54V369M70.5 211.5V369"/></svg>`;
}

// Iconos: un solo grosor (8 sobre 96), remates rectos, sin rellenos.
const ICONOS = {
  envio: '<path d="M10 26h46v40H10zM56 40h18l12 14v12H56"/><circle cx="26" cy="68" r="8"/><circle cx="68" cy="68" r="8"/>',
  medidas: '<path d="M10 34h76v28H10zM28 34v14M48 34v14M68 34v14"/>',
  tienda: '<path d="M16 84V44a32 32 0 0 1 64 0v40zM36 84V60a12 12 0 0 1 24 0v24"/>',
  carrito: '<path d="M18 36h60v48H18zM34 36V26a14 14 0 0 1 28 0v10"/>',
};
export const icono = (n) => `<svg viewBox="0 0 96 96" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="8">${ICONOS[n]}</svg>`;
