/* Home v2 — page behaviour (no dependencies). Shared things (reveal, count-up,
   video, lightbox, nav) come from ffpf.js; this only adds what v2 needs. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Manifesto: split into words, light them up as the paragraph scrolls past ── */
  document.querySelectorAll('[data-fill]').forEach((el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span'); s.className = 'fw'; s.textContent = part; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    const words = [...el.querySelectorAll('.fw')];
    if (reduce) { words.forEach((w) => w.classList.add('on')); return; }
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      // 0 when the top of the paragraph reaches 85% of the viewport, 1 when its bottom reaches 45%
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  });

  /* ── What we do: the active row drives the sticky photo (hover, focus, or scroll position) ── */
  const svc = document.querySelector('.v2-svc');
  if (svc) {
    const rows = [...svc.querySelectorAll('.v2-svc__row')];
    const figs = [...svc.querySelectorAll('.v2-svc__media figure')];
    const count = svc.querySelector('.v2-svc__count b');
    let current = '0';
    const setActive = (key) => {
      if (key === current) return; current = key;
      rows.forEach((r) => r.classList.toggle('is-active', r.dataset.key === key));
      figs.forEach((f) => f.classList.toggle('is-active', f.dataset.key === key));
      if (count) count.textContent = String(+key + 1).padStart(2, '0');
    };
    rows.forEach((r) => {
      r.addEventListener('mouseenter', () => setActive(r.dataset.key));
      r.addEventListener('focus', () => setActive(r.dataset.key));
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.dataset.key); });
      }, { rootMargin: '-45% 0px -45% 0px' });   // the row crossing the middle of the screen
      rows.forEach((r) => io.observe(r));
    }
  }

  /* ── Accordion (one open at a time) ── */
  document.querySelectorAll('[data-acc]').forEach((acc) => {
    const items = [...acc.querySelectorAll('.v2-acc__item')];
    items.forEach((item) => {
      const btn = item.querySelector('button');
      btn.addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        items.forEach((it) => { it.classList.remove('is-open'); it.querySelector('button').setAttribute('aria-expanded', 'false'); });
        if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      });
    });
  });

  /* ── Hero light follows the pointer, gently ── */
  const hero = document.querySelector('.v2-hero__panel');
  if (hero && !reduce && matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  }
})();
