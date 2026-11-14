/* Hero options — play each option when it is on screen, with a Replay button. */
(() => {
  const heroes = [...document.querySelectorAll('.hx')];
  const play = (h) => h.classList.add('is-play');
  const replay = (h) => { h.classList.remove('is-play'); void h.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => play(h))); };

  heroes.forEach((h) => {
    const tag = h.querySelector('.hx__tag');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Replay ↺';
    b.addEventListener('click', () => replay(h)); tag.appendChild(b);
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } }), { threshold: 0.55 });
    heroes.forEach((h) => io.observe(h));
  } else heroes.forEach(play);

  /* A · arch: dissolve between the photos */
  const arch = document.querySelectorAll('.hx-arch__img');
  if (arch.length > 1) {
    let n = 0;
    setInterval(() => { arch[n].classList.remove('is-on'); n = (n + 1) % arch.length; arch[n].classList.add('is-on'); }, 4500);
  }

  /* B · cards drift with the pointer */
  if (matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.hx--cards .v2-hero__panel').forEach((p) => {
      p.addEventListener('pointermove', (e) => {
        const r = p.getBoundingClientRect();
        p.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        p.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    });
  }
})();
