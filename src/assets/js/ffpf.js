/* Freedom From Poverty Foundation — site behaviour (no dependencies) */
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  /* ── Inner-page hero: wrap each word of the title so it can rise out of its own line ── */
  document.querySelectorAll('.phero__title[data-split]').forEach((h) => {
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        let text = n.textContent;
        /* punctuation right after an element (the "." after </em>) joins that element's last word,
           so it can never wrap onto a line of its own */
        const lead = text.match(/^[.,;:!?…»”’)]+/), prev = n.previousSibling;
        const last = lead && prev && prev.nodeType === 1 ? [...prev.querySelectorAll('.w > span')].pop() : null;
        if (last) { const p = document.createElement('span'); p.className = 'p'; p.textContent = lead[0]; last.appendChild(p); text = text.slice(lead[0].length); }
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; w.style.setProperty('--i', i++);
          const inner = document.createElement('span'); inner.textContent = part; w.appendChild(inner); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    h.setAttribute('aria-label', h.textContent.trim());
    walk(h);
    [...h.querySelectorAll('.w')].forEach((w) => w.setAttribute('aria-hidden', 'true'));
    h.classList.add('is-split');
    /* once the last word has risen, drop the masks (nothing is clipped at rest) */
    const words = h.querySelectorAll('.w > span'), lastWord = words[words.length - 1];
    if (lastWord) lastWord.addEventListener('transitionend', (e) => { if (e.target === lastWord) h.classList.add('is-risen'); });
  });
  /* the hero photo slides up when it is on screen (immediately if it already is) */
  document.querySelectorAll('.phero__shot').forEach((el) => {
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); } }), { threshold: 0 });
    io.observe(el);
  });

  /* ── Intro loader → hero. The hero's entrance (is-loaded) waits for the curtain. ── */
  const startHero = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));
  const intro = document.getElementById('intro3');
  if (intro && root.classList.contains('intro-clean')) {
    /* Mark loader. Drops of the logo red drift in and drain into one (one continuous clock, so nothing
       jumps between phases; the centre's size eases toward its target instead of stepping), the drop
       becomes the logo's square (soft and crisp shapes cross-fade), the hands reach in and the letters
       rise, then the page opens from the middle of the mark through an even-odd clip-path hole. */
    const NS = 'http://www.w3.org/2000/svg';
    const goo = intro.querySelector('.intro3__goo'), sq = intro.querySelector('.intro3__sq');
    const mark = intro.querySelector('.intro3__mark'), name = intro.querySelector('.intro3__name');
    const part = (k) => mark.querySelector(`[data-part="${k}"]`);
    const P = { text: part('text'), left: part('left'), right: part('right') };
    const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const lerp = (a, b, k) => a + (b - a) * k;
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const sine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
    const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const out = (t) => 1 - Math.pow(1 - t, 3);
    let done = false;
    const tw = (dur, fn, ease = io) => new Promise((res) => {
      const t0 = performance.now();
      const f = (now) => { if (done) return res(); const r = clamp((now - t0) / dur); fn(ease(r), r); r < 1 ? requestAnimationFrame(f) : res(); };
      requestAnimationFrame(f);
    });
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const ir = intro.getBoundingClientRect();             // the loader's own box: the drawing and the opening share it
    const W = ir.width || window.innerWidth, H = ir.height || window.innerHeight, sc = Math.max(W, H) / 1000, cx = W / 2, cy = H / 2;
    const squeeze = clamp(W / H, 0.55, 1);                 // keep the drops on screen in portrait
    const A = 66;                                          // half-size of the mark, in loader units
    const setRect = (n, h, rx) => { n.setAttribute('x', -h); n.setAttribute('y', -h); n.setAttribute('width', 2 * h); n.setAttribute('height', 2 * h); n.setAttribute('rx', rx); };

    const finish = () => {
      if (done) return; done = true;
      try { sessionStorage.setItem('ffpf-intro', '1'); } catch (e) {}
      startHero();
      root.classList.remove('intro-clean'); intro.remove();
    };
    const skip = () => { if (done) return; startHero(); intro.classList.add('is-skipped'); setTimeout(finish, 400); };

    const run = async () => {
      /* drops: start point, size, curl of the path */
      const D = [[-330, -170, 16, 0.8], [300, -210, 14, -0.7], [-120, -290, 13, 0.6], [360, 120, 17, -0.9], [-280, 200, 15, 0.7], [90, 270, 13, -0.6], [-400, 30, 12, 0.9], [220, -40, 12, -0.5], [-60, 180, 11, 0.5]]
        .map(([x, y, r, c], i) => ({ x: x * squeeze, y, r, c, s0: 480 + i * 165 }));
      const R0 = 16, RF = 58, TRAVEL = 950, APPEAR = 600;
      const share = (RF * RF - R0 * R0) / D.reduce((s, q) => s + q.r * q.r, 0);
      /* every drop is a rounded square (same area as the old circle); it turns as it travels and comes in straight */
      const blob = () => { const n = document.createElementNS(NS, 'rect'); goo.appendChild(n); return n; };
      const SQ = Math.sqrt(Math.PI) / 2, RR = 0.3;          // circle → square of equal area; corner radius as a share of the half-size
      const seed = blob(), C = D.map(blob);
      /* the morph into the square starts while the last drop is still draining in, on the same clock, with
         an ease that starts from rest, so there's no stall and no jolt between "drop" and "square" */
      const MS = D[D.length - 1].s0 + TRAVEL * 0.72, MORPH = 780, END = MS + MORPH;
      let rShow = 0, last = 0;
      await tw(END, (k, r) => {
        const now = r * END, dt = now - last; last = now;
        let area = R0 * R0 * sm(0, APPEAR, now);
        D.forEach((d, i) => {
          const grow = sm(i * 35, i * 35 + APPEAR, now);
          const t = clamp((now - d.s0) / TRAVEL), e = sine(t);
          const mx = d.x * 0.5 - d.y * 0.35 * d.c, my = d.y * 0.5 + d.x * 0.35 * d.c;
          const still = 1 - sm(0, 0.55, t);
          const x = (1 - e) * (1 - e) * d.x + 2 * (1 - e) * e * mx + Math.sin(now * 0.0016 + i * 1.7) * 6 * still;
          const y = (1 - e) * (1 - e) * d.y + 2 * (1 - e) * e * my + Math.cos(now * 0.0013 + i * 2.3) * 6 * still;
          const f = sm(0.66, 1, t);                          // how much of this drop has joined
          const hs = d.r * SQ * grow * Math.sqrt(1 - f);
          setRect(C[i], hs, hs * RR); C[i].setAttribute('transform', `translate(${x} ${y}) rotate(${d.c * 50 * (1 - e)})`);
          area += d.r * d.r * share * f;
        });
        rShow += (Math.sqrt(area) - rShow) * (1 - Math.exp(-Math.max(0, dt) / 90));
        const m = sm(MS, END, now), mr = sm(MS, MS + MORPH * 0.8, now);
        const h = lerp(rShow * SQ, A, m), rx = lerp(h * RR, A * 0.16, mr);
        setRect(seed, h, rx); setRect(sq, h, rx);
        sq.setAttribute('opacity', sm(MS + MORPH * 0.5, END, now));   // the crisp square takes over from the soft one
      }, (x) => x);
      if (done) return;
      goo.style.display = 'none'; sq.setAttribute('opacity', 1); setRect(sq, A, A * 0.16);
      /* the hands reach in toward each other, the letters rise */
      const s = (2 * A) / 192;
      mark.setAttribute('transform', `translate(${-A} ${-A}) scale(${s})`); mark.style.opacity = 1;
      [P.text, P.left, P.right].forEach((n) => { n.style.opacity = 0; });
      await tw(760, (k, r) => {
        const a = out(clamp(r / 0.8)), b = out(clamp((r - 0.12) / 0.8)), c = out(clamp((r - 0.3) / 0.7));
        P.left.style.opacity = a; P.left.setAttribute('transform', `translate(${lerp(-26, 0, a)} ${lerp(10, 0, a)})`);
        P.right.style.opacity = b; P.right.setAttribute('transform', `translate(${lerp(26, 0, b)} ${lerp(-6, 0, b)})`);
        P.text.style.opacity = c; P.text.setAttribute('transform', `translate(0 ${lerp(12, 0, c)})`);
      }, (x) => x);
      name.classList.add('is-on');
      await wait(1150);                                    // let the finished mark and the name be read
      if (done) return;
      /* the page opens from inside the mark: the square takes the hero's own colour, then becomes the
         opening and grows, edges and corner radii together, until it lands exactly on the hero box */
      name.classList.remove('is-on');
      await tw(180, (k) => { mark.style.opacity = 1 - k; }, out);
      const hole = window.CSS && CSS.supports && CSS.supports('clip-path', 'path(evenodd, "M0 0H1V1H0Z")');
      const box = document.querySelector('.v2-hero__panel') || document.querySelector('header.sheet.intro') || document.querySelector('main > :first-child');
      if (!hole || !box) { skip(); return; }
      const rgb = (c) => (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);
      const mix = (p, q, k) => `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], k))).join(',')})`;
      const bs = getComputedStyle(box), page = rgb(getComputedStyle(document.body).backgroundColor);
      const fill = bs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(bs.backgroundColor) ? rgb(bs.backgroundColor) : page;
      const red = [236, 27, 36], mist = rgb(getComputedStyle(intro).backgroundColor);
      const T = box.getBoundingClientRect();
      const R = { tl: parseFloat(bs.borderTopLeftRadius) || 0, tr: parseFloat(bs.borderTopRightRadius) || 0, br: parseFloat(bs.borderBottomRightRadius) || 0, bl: parseFloat(bs.borderBottomLeftRadius) || 0 };
      const q0 = A * 0.16 * sc, h0 = A * sc;
      await tw(300, (k) => { sq.style.fill = mix(red, fill, k); sq.setAttribute('filter', k > 0.6 ? '' : 'url(#intro3-shadow)'); }, io);
      intro.style.background = mix(mist, mist, 0);
      setTimeout(startHero, 480);                          // the hero's own entrance begins as the box settles
      await tw(850, (k) => {
        const x0 = lerp(cx - h0, T.left, k), x1 = lerp(cx + h0, T.right, k), y0 = lerp(cy - h0, T.top, k), y1 = lerp(cy + h0, T.bottom, k);
        const lim = Math.min(x1 - x0, y1 - y0) / 2, c = (r) => Math.min(lerp(q0, r, k), lim);
        const tl = c(R.tl), tr = c(R.tr), br = c(R.br), bl = c(R.bl);
        intro.style.clipPath = `path(evenodd, "M-2000 -2000H${W + 2000}V${H + 2000}H-2000Z M${x0 + tl} ${y0}H${x1 - tr}A${tr} ${tr} 0 0 1 ${x1} ${y0 + tr}V${y1 - br}A${br} ${br} 0 0 1 ${x1 - br} ${y1}H${x0 + bl}A${bl} ${bl} 0 0 1 ${x0} ${y1 - bl}V${y0 + tl}A${tl} ${tl} 0 0 1 ${x0 + tl} ${y0}Z")`;
        intro.style.background = mix(mist, page, k);
        sq.setAttribute('opacity', k < 0.02 ? 1 : 0);
      });
      finish();
    };
    run();
    setTimeout(skip, 9000);                                // safety net
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') skip(); });
  } else {
    if (intro) intro.remove();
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

  /* ── Contact form: sends to its action (site.contactForm.endpoint) as JSON-answering POST; says so plainly if none is set ── */
  document.querySelectorAll('.cform__form').forEach((form) => {
    const status = form.querySelector('.cform__status');
    const btn = form.querySelector('button[type="submit"]');
    const d = form.dataset;
    const say = (text, withContact, ok) => {
      status.className = 'cform__status' + (ok ? ' is-ok' : '');
      status.textContent = text;
      if (withContact) {
        const a = document.createElement('a'); a.href = 'mailto:' + d.email; a.textContent = d.email;
        status.append(a, d.orcall + d.phone + '.');
      }
    };
    const fields = [...form.querySelectorAll('input[required], textarea[required]')];
    fields.forEach((f) => f.addEventListener('input', () => { if (f.checkValidity()) f.removeAttribute('aria-invalid'); }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bad = fields.filter((f) => { f.value = f.value.trim(); const v = f.checkValidity(); if (v) f.removeAttribute('aria-invalid'); else f.setAttribute('aria-invalid', 'true'); return !v; });
      if (bad.length) { say(d.invalid); bad[0].focus(); return; }
      const action = form.getAttribute('action');
      if (!action) { say(d.offline, true); return; }
      btn.disabled = true; say(d.sending);
      try {
        const res = await fetch(action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        form.reset(); say(d.sent, false, true);
      } catch (err) {
        say(d.failed, true);
      } finally { btn.disabled = false; }
    });
  });

  /* ── Footer year ── */
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
