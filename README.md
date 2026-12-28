# Quedo · sitio de demostración (marca ficticia)

## Verlo
    npm install     (solo la primera vez)
    npm run dev     → http://localhost:5273  (y la dirección de red, para abrirlo en el celular)
    npm run build   → carpeta dist, lista para hosting estático
    npm test        → choques, paredes, precios y cuartos de la casa

- Sitio: `/`
- Los 16 muebles junto al catálogo: `/prueba.html`
- Ver la versión sin 3D: `/?sin3d`

## Editar
- Muebles, precios, envío y dirección: `src/data/tienda.js`
- Cuartos de la casa: `src/data/cuartos.js`
- Colores, tipografía y movimiento: `src/estilos/sistema.css`
- Forma de cada mueble: `src/tres/muebles.js`

## Rendimiento (no romper)
- El 3D, gsap y Lenis cargan hasta el primer toque, movimiento o desplazamiento; antes se ve `public/img/portada-*.webp`.
- Si cambia la repisa de la portada, regenerar esas imágenes: `pruebas/capturar-portada.mjs`.
- No leer medidas de la página ni crear contextos WebGL al cargar.
