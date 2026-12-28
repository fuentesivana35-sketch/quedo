// La pieza cruza un anillo y se queda en el carrito. Entra despacio, sin rebotes.

export async function volar(origen, ids) {
  const { default: gsap } = await import('gsap');
  const meta = document.querySelector('header.menu a[href="#carrito"]');
  if (!meta || !origen) return;
  const a = origen.getBoundingClientRect(), b = meta.getBoundingClientRect();
  const fin = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  const capa = document.createElement('div');
  capa.className = 'vuelo';
  capa.popover = 'manual'; // queda por encima de la ficha abierta
  capa.setAttribute('aria-hidden', 'true');
  capa.innerHTML = '<span class="vuelo-luz"></span><span class="vuelo-anillo"></span>';
  document.body.append(capa);
  capa.showPopover?.();
  const anillo = capa.querySelector('.vuelo-anillo'), luz = capa.querySelector('.vuelo-luz');
  gsap.set([anillo, luz], { left: fin.x, top: fin.y, xPercent: -50, yPercent: -50 });

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const piezas = quieto ? [] : [...new Set(ids)].slice(0, 4);
  const tl = gsap.timeline({ onComplete: () => capa.remove() });
  tl.fromTo(anillo, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, 0);

  const x0 = a.left + a.width / 2, y0 = Math.min(Math.max(a.top + a.height / 2, 120), innerHeight - 90);
  piezas.forEach((id, i) => {
    const img = document.createElement('img');
    img.src = `/img/${id}-s.webp`;
    img.alt = '';
    capa.append(img);
    gsap.set(img, { left: 0, top: 0, xPercent: -50, yPercent: -50, x: x0, y: y0, opacity: 0 });
    const t = i * 0.2;
    tl.to(img, { opacity: 1, duration: 0.3 }, t)
      // Dos curvas distintas dibujan un arco.
      .to(img, { x: fin.x, duration: 1.2, ease: 'power2.in' }, t + 0.15)
      .to(img, { y: fin.y, duration: 1.2, ease: 'power2.out' }, t + 0.15)
      .to(img, { scale: 0.18, duration: 1.2, ease: 'power2.inOut' }, t + 0.15)
      .to(img, { opacity: 0, duration: 0.25 }, t + 1.15);
  });

  const llegada = quieto ? 0.4 : 1.2 + (piezas.length - 1) * 0.2;
  tl.fromTo(luz, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }, llegada)
    .add(() => meta.querySelector('.cuenta')?.animate([{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: quieto ? 1 : 600, easing: 'cubic-bezier(.22,.8,.2,1)' }), llegada)
    .to([luz, anillo], { opacity: 0, duration: 0.9 }, llegada + 0.7);
}
