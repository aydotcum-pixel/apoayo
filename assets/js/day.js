/* APO AYO · Her day
   Scroll moves the hours from dawn to midnight. The bag's colour is hers to choose, at any moment. */
(() => {
  'use strict';
  const day = document.getElementById('day');
  if (!day) return;
  const stage = day.querySelector('.day-stage');
  const caps = [...day.querySelectorAll('.day-cap')];
  const ticks = [...day.querySelectorAll('.day-clock li')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = stage.style;

  // sky keyframes: [progress, top colour, bottom colour]
  const K = [
    [0.0, [236, 196, 176], [249, 232, 216]],   // dawn
    [0.22, [244, 241, 234], [252, 250, 246]],  // morning, the office
    [0.46, [208, 222, 239], [246, 240, 229]],  // afternoon
    [0.7, [40, 58, 124], [205, 146, 116]],     // evening
    [0.9, [6, 11, 32], [16, 31, 82]],          // midnight
    [1.0, [5, 9, 28], [12, 24, 66]],
  ];
  const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
  const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, f) => a + (b - a) * f;

  let lastCap = -1, nightF = 0, ticking = false;
  const update = () => {
    ticking = false;
    const r = day.getBoundingClientRect();
    const span = day.offsetHeight - stage.offsetHeight;
    const p = Math.min(1, Math.max(0, -r.top / span));
    let k = 0;
    while (k < K.length - 2 && p > K[k + 1][0]) k++;
    const f = ss(0, 1, (p - K[k][0]) / (K[k + 1][0] - K[k][0]));
    st.setProperty('--s1', `rgb(${mix(K[k][1], K[k + 1][1], f)})`);
    st.setProperty('--s2', `rgb(${mix(K[k][2], K[k + 1][2], f)})`);
    const dark = ss(0.6, 0.7, p);
    nightF = ss(0.66, 0.9, p);
    st.setProperty('--tx', dark > 0.5 ? '#F3EEE4' : '#14151B');
    st.setProperty('--ptx', dark > 0.5 ? '#14151B' : '#FBF8F2');
    st.setProperty('--gi', dark > 0.5 ? '#EAD18A' : '#7D600C');
    st.setProperty('--gc', `rgba(${dark > 0.5 ? '227,197,101' : '35,64,142'},${lerp(0.13, 0.09, dark).toFixed(3)})`);
    // the sun rises from the left, crosses, and sets into the evening
    const sp = Math.min(1, p / 0.72);
    st.setProperty('--ox', lerp(16, 86, sp).toFixed(2) + '%');
    st.setProperty('--oy', (42 - Math.sin(sp * Math.PI) * 30).toFixed(2) + '%');
    st.setProperty('--oo', (1 - ss(0.62, 0.72, p)).toFixed(3));
    st.setProperty('--o2', p < 0.15 || p > 0.55 ? 'rgba(246,176,120,.95)' : 'rgba(255,226,160,.9)');
    st.setProperty('--mo', ss(0.76, 0.9, p).toFixed(3));
    st.setProperty('--sx', (((p * 5) % 1) * 160 - 30).toFixed(1) + '%');
    st.setProperty('--cue', p < 0.03 ? '.75' : '0');
    st.setProperty('--p', p.toFixed(4));
    const ci = Math.min(4, Math.floor(p * 5 + 0.0001));
    if (ci !== lastCap) {
      caps.forEach((c, i) => { c.classList.toggle('is-on', i === ci); c.setAttribute('aria-hidden', String(i !== ci)); });
      ticks.forEach((c, i) => c.classList.toggle('is-on', i === ci));
      lastCap = ci;
    }
  };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  update();

  /* her colour: light wash or black, any time */
  const seg = day.querySelector('.seg');
  const pill = seg.querySelector('.seg-pill');
  const btns = [...seg.querySelectorAll('button')];
  const placePill = () => {
    const on = btns.find((b) => b.getAttribute('aria-pressed') === 'true');
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft - 4}px)`;
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    stage.dataset.colour = b.dataset.colour;
    btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    placePill();
  }));
  new ResizeObserver(placePill).observe(seg);
  document.fonts?.ready.then(placePill);

  /* after dark, the crystals keep falling */
  const cv = stage.querySelector('canvas');
  const cx = cv.getContext('2d');
  const rnd = (() => { let s = 777; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  let W = 0, H = 0, S = [], on = false, raf = 0;
  new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0);
    S = Array.from({ length: Math.min(320, Math.round((W * H) / 5000)) }, () => ({ x: rnd() * W, y: rnd() * H, r: 0.4 + rnd() * rnd() * 2, v: 0.1 + rnd() * 0.4, t: rnd() * 6.28, g: rnd() < 0.25 }));
  }).observe(cv);
  const draw = () => {
    cx.clearRect(0, 0, W, H);
    if (nightF > 0.01) {
      for (const q of S) {
        if (!reduce) { q.y += q.v; q.t += 0.035; if (q.y > H + 6) { q.y = -6; q.x = rnd() * W; } }
        const tw = Math.sin(q.t);
        cx.globalAlpha = nightF * (0.25 + 0.55 * Math.abs(tw));
        cx.fillStyle = q.g ? '#E3C565' : '#DDE6FF';
        cx.beginPath(); cx.arc(q.x, q.y, q.r, 0, 6.283); cx.fill();
        if (q.r > 1.5 && tw > 0.9) { cx.globalAlpha = nightF * (tw - 0.9) * 9; cx.fillRect(q.x - 6, q.y - 0.4, 12, 0.8); cx.fillRect(q.x - 0.4, q.y - 6, 0.8, 12); }
      }
    }
    if (on) raf = requestAnimationFrame(draw);
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(draw); }).observe(day);
})();
