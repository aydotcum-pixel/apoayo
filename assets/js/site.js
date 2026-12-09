/* APO AYO · shared behaviour (every page) */
(() => {
  'use strict';

  /* ---------------------------------------------------------------
     Form delivery. Every form on the site posts here.
     FormSubmit forwards each submission to hello@apoayo.com.
     The FIRST submission triggers a one-time activation email to that
     inbox: it was activated on 8 Dec 2026, so every submission now arrives.
     To use Formspree instead, set ENDPOINT to https://formspree.io/f/<your-id>
     --------------------------------------------------------------- */
  const ENDPOINT = 'https://formsubmit.co/ajax/ef0886f0679bb36a436b31bc82cdf722';
  /* Numbers, holds and sign-ups live in the Apo Ayo Studio service (Cloudflare Worker + D1).
     The Studio itself: https://apoayo.chefayode.workers.dev/studio */
  const API = 'https://apoayo.chefayode.workers.dev';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ApoAyo = (window.ApoAyo = { reduce });

  ApoAyo.send = async (subject, fields) => {
    const body = Object.assign({ _subject: subject, _template: 'table', _captcha: 'false', page: location.pathname }, fields);
    if (fields.email) body._replyto = fields.email;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return true;
    } finally {
      clearTimeout(timer);
    }
  };
  ApoAyo.api = async (path, body) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(API + path, body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal }
        : { signal: ctrl.signal, cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { const e = new Error(data.message || 'HTTP ' + res.status); e.data = data; e.status = res.status; throw e; }
      return data;
    } finally {
      clearTimeout(timer);
    }
  };
  ApoAyo.validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());

  /* ---------- header: transparent over the dark openings, cream once you scroll ---------- */
  const header = document.querySelector('.site-header');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    const solidAt = document.body.classList.contains('page-index') ? innerHeight * 0.82 : 60;
    header.classList.toggle('is-solid', y > solidAt || document.body.dataset.forceSolid === '1');
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (goingDown && y > innerHeight * 1.2 && !document.body.classList.contains('menu-open')) header.classList.add('is-hidden');
    if (goingUp || y < 200) header.classList.remove('is-hidden');
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (btn && menu) {
    const label = btn.querySelector('.menu-label');
    const setOpen = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('menu-open', open);
      document.body.classList.toggle('is-locked', open);
      if (label) label.textContent = open ? 'Close' : 'Menu';
      if (open) {
        menu.hidden = false;
        requestAnimationFrame(() => menu.classList.add('is-open'));
        setTimeout(() => menu.querySelector('a')?.focus({ preventScroll: true }), 300);
      } else {
        menu.classList.remove('is-open');
        setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800);
      }
    };
    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setOpen(false); btn.focus(); } });
    matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
  }

  /* ---------- reveals ---------- */
  document.querySelectorAll('.lines').forEach((el) => {
    el.querySelectorAll('.ln > span').forEach((s, i) => s.style.setProperty('--i', i));
  });
  const targets = document.querySelectorAll('[data-reveal], .lines');
  if ('IntersectionObserver' in window && !reduce) {
    /* An arch reveal starts fully clipped (clip-path: inset(100% 0 0 0)). Chrome measures
       intersection after clip-path, so the clipped arch never "enters" and stayed blank.
       Watch its unclipped parent instead and reveal the arch when that enters. */
    const proxy = new Map();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        (proxy.get(e.target) || [e.target]).forEach((t) => t.classList.add('is-in'));
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach((t) => {
      const watch = t.dataset.reveal === 'arch' && t.parentElement ? t.parentElement : t;
      if (!proxy.has(watch)) proxy.set(watch, []);
      proxy.get(watch).push(t);
      io.observe(watch);
    });
  } else {
    targets.forEach((t) => t.classList.add('is-in'));
  }

  /* ---------- hero entrance ---------- */
  const hero = document.querySelector('.hero');
  if (hero) document.addEventListener('DOMContentLoaded', () => {
    const live = () => hero.classList.add('is-live');
    const img = hero.querySelector('img');
    if (window.__gateOpen) document.addEventListener('apoayo:enter', live, { once: true });
    else if (img && !img.complete) { img.addEventListener('load', live, { once: true }); setTimeout(live, 1200); }
    else requestAnimationFrame(live);
  });

  /* ---------- crystal dust: slow drifting crystals behind midnight sections ---------- */
  const rnd = (() => { let s = 20261208; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  document.querySelectorAll('canvas.dust').forEach((cv) => {
    const cx = cv.getContext('2d');
    if (!cx) return;
    let W = 0, H = 0, P = [], on = false, raf = 0;
    const size = () => {
      const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.min(260, Math.round((W * H) / 5200));
      P = Array.from({ length: n }, () => ({ x: rnd() * W, y: rnd() * H, r: 0.4 + rnd() * 1.5, v: 0.08 + rnd() * 0.32, t: rnd() * 6.28, s: 0.01 + rnd() * 0.03, g: rnd() < 0.22, dx: (rnd() - 0.5) * 0.12 }));
      if (reduce) draw();
    };
    const draw = () => {
      cx.clearRect(0, 0, W, H);
      for (const p of P) {
        if (!reduce) { p.y += p.v; p.x += p.dx; p.t += p.s; if (p.y > H + 6) { p.y = -6; p.x = rnd() * W; } }
        const tw = Math.sin(p.t);
        cx.globalAlpha = 0.18 + 0.5 * Math.abs(tw) * (p.r / 1.9);
        cx.fillStyle = p.g ? '#E3C565' : '#DCE5FF';
        cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
        if (p.r > 1.45 && tw > 0.92) {
          cx.globalAlpha = (tw - 0.92) * 9;
          cx.fillRect(p.x - 7, p.y - 0.4, 14, 0.8); cx.fillRect(p.x - 0.4, p.y - 7, 0.8, 14);
        }
      }
    };
    const loop = () => { draw(); if (on) raf = requestAnimationFrame(loop); };
    new ResizeObserver(size).observe(cv);
    if (!reduce) {
      new IntersectionObserver(([e]) => {
        on = e.isIntersecting && !document.hidden;
        cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(loop);
      }).observe(cv);
    }
  });

  /* ---------- silk ribbon (Atelier): the twilly unrolls as you scroll ---------- */
  const ribbon = document.querySelector('[data-ribbon]');
  if (ribbon && !reduce) {
    const img = ribbon.querySelector('img');
    const sec = ribbon.closest('section');
    const tick = () => {
      const r = sec.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight)));
      const travel = Math.max(0, img.offsetHeight - ribbon.offsetHeight);
      img.style.setProperty('--ry', (-p * travel).toFixed(1) + 'px');
    };
    addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
    addEventListener('resize', tick);
    img.complete ? tick() : img.addEventListener('load', tick);
  }

  /* ---------- films: play muted while on screen; sound only when asked ---------- */
  document.querySelectorAll('[data-film]').forEach((fig) => {
    const v = fig.querySelector('video');
    const play = fig.querySelector('.film-play');
    const snd = fig.querySelector('.film-sound');
    const sndL = snd && snd.querySelector('.film-sound-l');
    if (!v) return;
    let visible = false, wanted = !reduce; // reduced motion: nothing moves until asked
    const sync = () => fig.classList.toggle('is-playing', !v.paused);
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    const go = () => { if (v.preload === 'none') v.preload = 'auto'; const p = v.play(); if (p && p.catch) p.catch(() => sync()); };
    const setSound = (on) => {
      v.muted = !on;
      if (snd) { snd.setAttribute('aria-pressed', String(on)); if (sndL) sndL.textContent = on ? 'Sound off' : 'Play with sound'; }
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && wanted) go(); else if (!visible) { v.pause(); if (!v.muted) setSound(false); }
      }, { threshold: 0.35 }).observe(fig);
    }
    play && play.addEventListener('click', () => { wanted = true; go(); });
    v.addEventListener('click', () => { if (v.paused) { wanted = true; go(); } else { wanted = false; v.pause(); } });
    snd && snd.addEventListener('click', () => {
      const on = v.muted;
      setSound(on);
      if (on) { wanted = true; v.currentTime = 0; go(); }
    });
  });

  /* a short silent loop (home, Story door): runs only while on screen */
  document.querySelectorAll('video[data-loop]').forEach((v) => {
    if (reduce || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
    }, { threshold: 0.2 }).observe(v);
  });

  /* ---------- year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
})();
