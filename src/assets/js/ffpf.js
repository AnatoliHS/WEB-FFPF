/* Freedom From Poverty Foundation — site behaviour (no dependencies) */
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  /* ── Intro reel loader → hero. The hero's entrance (is-loaded) waits for the curtain. ── */
  const loader = document.getElementById('loader');
  const startHero = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));
  if (loader && root.classList.contains('intro-on')) {
    const unused = document.getElementById('intro2'); if (unused) unused.remove();
    const video = loader.querySelector('video');
    const bar = loader.querySelector('.loader__bar i');
    let done = false, raf = 0;
    const finish = () => {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      try { sessionStorage.setItem('ffpf-intro', '1'); } catch (e) {}
      loader.classList.add('is-leaving');
      setTimeout(startHero, 450);                      // hero rises while the curtain lifts
      setTimeout(() => { root.classList.remove('intro-on'); loader.remove(); }, 1900);
    };
    const track = () => { if (video.duration) bar.style.transform = `scaleX(${Math.min(1, video.currentTime / video.duration)})`; raf = requestAnimationFrame(track); };
    loader.classList.add('is-playing');
    video.addEventListener('ended', finish);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') finish(); }); // keyboard users can still end it
    // If the reel can't play (autoplay blocked, data saver, slow network), show the poster + logo briefly, then go.
    let fallback = false;
    const useFallback = () => {
      if (fallback || done) return; fallback = true;
      bar.style.transition = 'transform 2.6s linear'; bar.style.transform = 'scaleX(1)';
      setTimeout(finish, 2600);
    };
    const played = video.play();
    if (played && played.then) played.then(() => { raf = requestAnimationFrame(track); }).catch(useFallback);
    setTimeout(() => { if (video.paused || video.currentTime === 0) useFallback(); }, 1300);
    setTimeout(finish, 9000);                           // safety net if the video stalls mid-way
  } else if (document.getElementById('intro2') && root.classList.contains('intro-clean')) {
    /* Clean intro: the counter climbs 00 → 99 (fast, then easing to a slow finish) while the verbs roll,
       both finishing together; after a short hold on the last word, everything lifts away into the hero. */
    const intro = document.getElementById('intro2');
    const count = intro.querySelector('.intro2__count');
    if (loader) loader.remove();
    const we = intro.querySelector('.intro2__we');
    const verbs = [...intro.querySelectorAll('.intro2__reel > span')];
    const DELAY = 450, STEP = 1050, HOLD = 1200;       // a verb every ~1s; rest on the last one before leaving
    const DUR = STEP * (verbs.length - 1) + 450;        // the count lands on 99 as the last verb settles
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    let done = false, t0 = 0, cur = -1;
    const swap = (list, n) => {
      if (cur >= 0 && list[cur]) { list[cur].classList.remove('is-on'); list[cur].classList.add('is-off'); }
      if (list[n]) { list[n].classList.remove('is-off'); list[n].classList.add('is-on'); }
    };
    const show = (n) => { swap(verbs, n); cur = n; };
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    const leave = () => {
      if (done) return; done = true;
      try { sessionStorage.setItem('ffpf-intro', '1'); } catch (e) {}
      [we, verbs[cur]].forEach((el) => { if (el) { el.classList.remove('is-on'); el.classList.add('is-off'); } });
      intro.classList.add('is-leaving');
      setTimeout(startHero, 700);                      // hero rises as the curtain lifts
      setTimeout(() => { root.classList.remove('intro-clean'); intro.remove(); }, 1700);
    };
    const tick = (now) => {
      if (!t0) t0 = now;
      const t = now - t0 - DELAY;
      const k = Math.min(1, Math.max(0, t / DUR));
      const p = easeOut(k);
      intro.style.setProperty('--p', p.toFixed(4));
      count.firstChild.nodeValue = String(Math.round(p * 99)).padStart(2, '0');
      const n = Math.min(verbs.length - 1, Math.floor(Math.max(0, t + 150) / STEP));
      if (t > -150 && n !== cur) show(n);
      if (k < 1) requestAnimationFrame(tick);
      else fontsReady.then(() => setTimeout(leave, HOLD));   // rest on the last verb, then go
    };
    intro.classList.add('is-in');
    setTimeout(() => we.classList.add('is-on'), 150);
    requestAnimationFrame(tick);
    setTimeout(leave, 8000);                            // safety net
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') leave(); });
  } else {
    if (loader) loader.remove();
    const i2 = document.getElementById('intro2'); if (i2) i2.remove();
    startHero();
  }

  /* ── Nav: solid when scrolled, hides on scroll down (desktop) ── */
  const nav = document.getElementById('nav');
  if (nav) {
    let last = 0;
    const onScroll = () => {
      const y = Math.max(window.scrollY, 0);
      nav.classList.toggle('is-scrolled', y > 40);
      const menuOpen = root.classList.contains('menu-open');
      if (!menuOpen && window.innerWidth > 1120) {
        if (y > last && y > 240) nav.classList.add('is-hidden');
        else if (y < last) nav.classList.remove('is-hidden');
      } else nav.classList.remove('is-hidden');
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Mobile menu ── */
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');
  if (burger && menu) {
    const set = (open) => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
      menu.inert = !open;
    };
    menu.inert = true;
    burger.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  /* ── Menu: accordion toggles + the hovered/focused section (drives the hover photo) ── */
  if (menu) {
    menu.querySelectorAll('.menu__toggle').forEach((btn) => btn.addEventListener('click', () => {
      const item = btn.closest('.menu__item');
      const open = !item.classList.contains('is-open');
      menu.querySelectorAll('.menu__item.is-open').forEach((o) => { o.classList.remove('is-open'); o.querySelector('.menu__toggle')?.setAttribute('aria-expanded', 'false'); });
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    }));
    const setActive = (key) => {
      menu.dataset.active = key;
      menu.querySelectorAll('.menu__item, .menu__media figure').forEach((el) => el.classList.toggle('is-active', el.dataset.key === key));
    };
    menu.querySelectorAll('.menu__item').forEach((item) => {
      item.addEventListener('mouseenter', () => setActive(item.dataset.key));
      item.addEventListener('focusin', () => setActive(item.dataset.key));
    });
    setActive('0');
  }

  /* ── Scroll reveal ── */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('is-in'));

  /* ── YouTube: load the player only when asked ── */
  document.querySelectorAll('.video[data-yt]').forEach((v) => {
    const play = () => {
      if (v.querySelector('iframe')) return;
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${v.dataset.yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      f.title = v.dataset.title || 'Video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      v.innerHTML = '';
      v.appendChild(f);
    };
    v.addEventListener('click', play);
    v.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(); } });
  });

  /* ── Lightbox for any [data-lightbox] group ── */
  const groups = {};
  document.querySelectorAll('[data-lightbox]').forEach((el) => {
    const g = el.dataset.lightbox;
    (groups[g] = groups[g] || []).push(el);
  });
  if (Object.keys(groups).length) {
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.innerHTML = `
      <img alt="">
      <button class="lightbox__btn lightbox__close" aria-label="Close">×</button>
      <button class="lightbox__btn lightbox__prev" aria-label="Previous">‹</button>
      <button class="lightbox__btn lightbox__next" aria-label="Next">›</button>
      <p class="lightbox__cap"></p>`;
    document.body.appendChild(lb);
    const img = lb.querySelector('img');
    const cap = lb.querySelector('.lightbox__cap');
    let list = [], i = 0, opener = null;
    const show = () => {
      const el = list[i];
      img.src = el.dataset.full;
      img.alt = el.dataset.alt || '';
      cap.textContent = (el.dataset.alt ? el.dataset.alt + ' · ' : '') + `${i + 1} / ${list.length}`;
      lb.querySelector('.lightbox__prev').hidden = lb.querySelector('.lightbox__next').hidden = list.length < 2;
    };
    const open = (g, idx, from) => { list = groups[g]; i = idx; opener = from; show(); lb.classList.add('is-open'); lb.querySelector('.lightbox__close').focus(); };
    const close = () => { lb.classList.remove('is-open'); img.removeAttribute('src'); opener && opener.focus(); };
    const step = (d) => { i = (i + d + list.length) % list.length; show(); };
    Object.entries(groups).forEach(([g, els]) => els.forEach((el, idx) => el.addEventListener('click', () => open(g, idx, el))));
    lb.querySelector('.lightbox__close').addEventListener('click', close);
    lb.querySelector('.lightbox__prev').addEventListener('click', () => step(-1));
    lb.querySelector('.lightbox__next').addEventListener('click', () => step(1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ── Carousel arrows ── */
  document.querySelectorAll('.carousel').forEach((c) => {
    const track = c.querySelector('.carousel__track');
    const slides = [...track.children];
    const count = c.querySelector('.carousel__count');
    const by = (d) => track.scrollBy({ left: d * (slides[0].offsetWidth + 12), behavior: 'smooth' });
    c.querySelector('[data-prev]')?.addEventListener('click', () => by(-1));
    c.querySelector('[data-next]')?.addEventListener('click', () => by(1));
    if (count) {
      const upd = () => {
        const idx = Math.round(track.scrollLeft / (slides[0].offsetWidth + 12));
        count.textContent = `${String(Math.min(idx + 1, slides.length)).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      };
      track.addEventListener('scroll', upd, { passive: true });
      upd();
    }
  });

  /* ── Count-up figures ([data-count]; data-plain = no thousands separator) ── */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const fmt = new Intl.NumberFormat(root.lang || 'en-CA');
    const show = (el, v) => { el.textContent = el.hasAttribute('data-plain') ? String(v) : fmt.format(v); };
    const cio = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, start = el.hasAttribute('data-plain') ? Math.round(end * 0.97) : 0;
      const t0 = performance.now(), dur = 1600;
      const tick = (t) => { const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3); show(el, Math.round(start + (end - start) * ease)); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      cio.unobserve(el);
    }), { threshold: 0.5 });
    counters.forEach((el) => cio.observe(el));
  }

  /* ── Footer year ── */
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
