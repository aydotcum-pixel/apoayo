/* APO AYO · Get First Access
   Thousands of crystals fall and settle into the wordmark. A cursor or finger scatters them;
   they re-form. The gold dot lands last, over AYO's A, with a glint.
   WebGL first, Canvas 2D fallback, a still wordmark for reduced motion.
   Shown once per visit (sessionStorage), on the home page only. Add ?gate to the URL to see it again. */
(() => {
  'use strict';
  const gate = document.getElementById('gate');
  if (!gate) return;

  const KEY = 'apoayo_gate_seen';
  const force = /[?&]gate\b/.test(location.search);
  let seen = false;
  try { seen = sessionStorage.getItem(KEY) === '1'; } catch (_) {}
  if (seen && !force) { gate.remove(); return; }

  window.__gateOpen = true;
  document.body.classList.add('is-locked');
  gate.hidden = false;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = gate.querySelector('canvas');
  const glint = gate.querySelector('.gate-glint');
  const form = gate.querySelector('form');
  const input = form.querySelector('input[type=email]');
  const err = gate.querySelector('.gate-err');
  const skip = gate.querySelector('.gate-skip');

  const WM = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 0 2014 420"><g fill="none" stroke="#fff" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"><path d="M15,355 C45,215 83,118 155,118 C227,118 265,215 295,355"/><path d="M355,355 L355,125 L445,125 C515,125 545,155 545,190 C545,225 515,255 445,255 L355,255"/><circle cx="721" cy="240" r="116"/><path d="M1067,355 C1097,215 1135,118 1207,118 C1279,118 1317,215 1347,355"/><path d="M1425,125 L1536,240 L1647,125 M1536,240 L1536,355"/><circle cx="1823" cy="240" r="116"/></g><circle cx="1207" cy="65" r="24" fill="#f00"/></svg>';

  const rnd = (() => { let s = 1207 * 2026; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const ready = () => gate.classList.add('is-ready');
  let phase = 'form';
  let W = 0, H = 0, DPR = 1, mobile = false;
  let layout = { x: 0, y: 0, w: 0, h: 0 };
  let N = 0, NT = 0;            // particles total, of which targets (wordmark)
  let X, Y, VX, VY, TX, TY, DL, R, K, TW;   // typed arrays
  let goldIdx = [];
  let mx = -1e4, my = -1e4, pdown = false;
  let t0 = performance.now(), raf = 0, glinted = false, maxDelay = 0;
  let renderer = null;

  const measure = () => {
    W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); mobile = W < 561;
    const w = Math.min(W * (mobile ? 0.86 : 0.78), 760);
    const h = (w * 420) / 2014;
    layout = { w, h, x: (W - w) / 2, y: H * (mobile ? 0.34 : 0.4) - h / 2 };
  };

  const sample = (img, step) => {
    const c = document.createElement('canvas');
    c.width = Math.ceil(layout.w); c.height = Math.ceil(layout.h);
    const o = c.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0, c.width, c.height);
    const d = o.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    for (let y = 0; y < c.height; y += step) {
      for (let x = 0; x < c.width; x += step) {
        const i = (y * c.width + x) * 4;
        if (d[i + 3] > 120) {
          const gold = d[i] > 200 && d[i + 1] < 80;
          pts.push([x + (rnd() - 0.5) * step * 0.9, y + (rnd() - 0.5) * step * 0.9, gold]);
        }
      }
    }
    return pts;
  };

  const build = (img, keepFormed) => {
    measure();
    const gl = renderer && renderer.kind === 'gl';
    const step = gl ? (mobile ? 2 : Math.max(2, Math.round(layout.w / 340))) : (mobile ? 3 : 3);
    const pts = sample(img, step);
    // the gold dot gets extra, denser crystals
    const dot = pts.filter((p) => p[2]);
    const body = pts.filter((p) => !p[2]);
    const extra = [];
    if (dot.length) {
      const cx = dot.reduce((a, p) => a + p[0], 0) / dot.length, cy = dot.reduce((a, p) => a + p[1], 0) / dot.length;
      const rr = (24 / 2014) * layout.w * 1.02;
      for (let k = 0; k < (gl ? 90 : 40); k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * rr; extra.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, true]); }
    }
    const targets = body.concat(dot.length ? extra : []);
    const ambient = gl ? Math.round(Math.min(900, (W * H) / 1800)) : Math.round(Math.min(260, (W * H) / 6000));
    NT = targets.length; N = NT + ambient;
    X = new Float32Array(N); Y = new Float32Array(N); VX = new Float32Array(N); VY = new Float32Array(N);
    TX = new Float32Array(N); TY = new Float32Array(N); DL = new Float32Array(N); R = new Float32Array(N); K = new Uint8Array(N); TW = new Float32Array(N);
    goldIdx = [];
    maxDelay = 0;
    for (let i = 0; i < NT; i++) {
      const [x, y, g] = targets[i];
      TX[i] = layout.x + x; TY[i] = layout.y + y;
      K[i] = g ? 1 : 0;
      if (g) goldIdx.push(i);
      R[i] = g ? 1.25 + rnd() * 0.6 : 0.7 + rnd() * rnd() * 1.5;
      DL[i] = g ? 0 : 250 + (x / layout.w) * 1500 + rnd() * 1100;
      if (DL[i] > maxDelay) maxDelay = DL[i];
      TW[i] = rnd() * 6.283;
      if (keepFormed) { X[i] = TX[i]; Y[i] = TY[i]; }
      else { X[i] = TX[i] + (rnd() - 0.5) * W * 0.35; Y[i] = -20 - rnd() * H * 0.9; VY[i] = 1 + rnd() * 3; }
    }
    // the gold dot lands last
    for (const i of goldIdx) DL[i] = maxDelay + 500 + rnd() * 300;
    for (let i = NT; i < N; i++) {
      X[i] = rnd() * W; Y[i] = rnd() * H; VX[i] = (rnd() - 0.5) * 0.15; VY[i] = 0.12 + rnd() * 0.45;
      R[i] = 0.4 + rnd() * rnd() * 1.6; K[i] = rnd() < 0.25 ? 3 : 2; TW[i] = rnd() * 6.283;
    }
    if (renderer) renderer.alloc(N);
  };

  /* ---------------- simulation ---------------- */
  const step = (now) => {
    const t = now - t0;
    const rad = mobile ? 70 : 96, rad2 = rad * rad;
    let settled = 0, counted = 0, gx = 0, gy = 0, gs = 0;
    for (let i = 0; i < N; i++) {
      TW[i] += K[i] === 1 ? 0.045 : 0.03 + (i % 7) * 0.004;
      if (i >= NT) {
        X[i] += VX[i]; Y[i] += VY[i];
        if (phase !== 'form') VY[i] += 0.05;
        if (Y[i] > H + 8) { Y[i] = -8; X[i] = rnd() * W; if (phase !== 'form') VY[i] = 0.12 + rnd() * 0.45; }
        continue;
      }
      if (phase === 'form') {
        counted++;
        if (t > DL[i]) {
          VX[i] += (TX[i] - X[i]) * 0.022; VY[i] += (TY[i] - Y[i]) * 0.022;
          VX[i] *= 0.84; VY[i] *= 0.84;
        } else {
          VY[i] = Math.min(VY[i] + 0.16, 9); VX[i] *= 0.98;
        }
        const dx = X[i] - mx, dy = Y[i] - my, dd = dx * dx + dy * dy;
        if (dd < rad2) {
          const d = Math.sqrt(dd) + 0.001, f = (1 - d / rad) * (pdown ? 9 : 6);
          VX[i] += (dx / d) * f + (rnd() - 0.5) * f * 0.6; VY[i] += (dy / d) * f + (rnd() - 0.5) * f * 0.6;
        }
        X[i] += VX[i]; Y[i] += VY[i];
        if (Math.abs(TX[i] - X[i]) + Math.abs(TY[i] - Y[i]) < 1.2) settled++;
        if (K[i] === 1) { gx += X[i]; gy += Y[i]; gs += Math.abs(TX[i] - X[i]) + Math.abs(TY[i] - Y[i]); }
      } else {
        VY[i] += 0.22 + (i % 5) * 0.02; VX[i] += (rnd() - 0.5) * 0.3;
        X[i] += VX[i]; Y[i] += VY[i];
      }
    }
    if (phase === 'form') {
      if (counted && settled > counted * 0.9) ready();
      if (t > maxDelay + 600) ready();
      if (!glinted && goldIdx.length && t > maxDelay + 700 && gs / goldIdx.length < 1.5) {
        glinted = true;
        glint.style.left = gx / goldIdx.length + 'px'; glint.style.top = gy / goldIdx.length + 'px';
        glint.classList.add('is-on');
      }
    }
  };

  /* ---------------- WebGL renderer ---------------- */
  const makeGL = () => {
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const vs = `attribute vec2 p;attribute float s;attribute vec4 c;attribute float k;uniform vec2 res;uniform float dpr;
      varying vec4 vc;varying float vk;varying float vs;
      void main(){vec2 z=p/res*2.0-1.0;gl_Position=vec4(z.x,-z.y,0.0,1.0);float sz=s*(k>0.01?11.0:4.0);gl_PointSize=sz*dpr;vs=sz*dpr;vc=c;vk=k;}`;
    const fs = `precision mediump float;varying vec4 vc;varying float vk;varying float vs;
      void main(){vec2 q=(gl_PointCoord-0.5)*vs;float d=length(q);float r=vs/(vk>0.01?11.0:4.0)*0.62;
      float core=exp(-d*d/(r*r));float halo=exp(-d/(r*2.2))*0.22;
      float ax=abs(q.x),ay=abs(q.y);float L=vs*0.5;
      float cross=vk*(exp(-ay*1.4)*max(0.0,1.0-ax/L)+exp(-ax*1.4)*max(0.0,1.0-ay/L));
      float a=clamp((core+halo)*vc.a+cross*0.9,0.0,1.0);gl_FragColor=vec4(vc.rgb*a,a);}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const STR = 8 * 4;
    const at = (n, size, off) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, STR, off * 4); };
    at('p', 2, 0); at('s', 1, 2); at('c', 4, 3); at('k', 1, 7);
    const uRes = gl.getUniformLocation(pr, 'res'), uDpr = gl.getUniformLocation(pr, 'dpr');
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let data = new Float32Array(0);
    const CREAM = [0.97, 0.95, 0.9], ICE = [0.84, 0.9, 1.0], GOLD = [0.93, 0.79, 0.4], BLUE = [0.69, 0.76, 0.96];
    return {
      kind: 'gl',
      alloc(n) { data = new Float32Array(n * 8); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); },
      resize() { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); gl.viewport(0, 0, cv.width, cv.height); },
      draw(fade) {
        for (let i = 0, o = 0; i < N; i++, o += 8) {
          const k = K[i], tw = Math.sin(TW[i]);
          const col = k === 1 ? GOLD : k === 3 ? GOLD : k === 2 ? BLUE : (i % 3 ? CREAM : ICE);
          let a = k >= 2 ? 0.25 + 0.35 * Math.abs(tw) : 0.72 + 0.28 * tw;
          let sp = 0;
          if ((k === 0 && R[i] > 1.55) || k === 1 || (k >= 2 && R[i] > 1.4)) sp = Math.pow(Math.max(0, tw), 18) * (k === 1 ? 1 : 0.85);
          if (k === 1 && glinted) sp = Math.max(sp, 0.08);
          a *= fade;
          data[o] = X[i]; data[o + 1] = Y[i]; data[o + 2] = R[i];
          data[o + 3] = col[0]; data[o + 4] = col[1]; data[o + 5] = col[2]; data[o + 6] = a; data[o + 7] = sp * fade;
        }
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(uRes, W, H); gl.uniform1f(uDpr, DPR);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
        gl.drawArrays(gl.POINTS, 0, N);
      },
    };
  };

  /* ---------------- Canvas 2D renderer (fallback) ---------------- */
  const make2D = () => {
    const cx = cv.getContext('2d');
    if (!cx) return null;
    return {
      kind: '2d',
      alloc() {},
      resize() { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cx.setTransform(DPR, 0, 0, DPR, 0, 0); },
      draw(fade) {
        cx.clearRect(0, 0, W, H);
        for (let i = 0; i < N; i++) {
          const k = K[i], tw = Math.sin(TW[i]);
          cx.globalAlpha = Math.max(0, (k >= 2 ? 0.25 + 0.35 * Math.abs(tw) : 0.75 + 0.25 * tw) * fade);
          cx.fillStyle = k === 1 || k === 3 ? '#E3C565' : k === 2 ? '#AFC2F5' : '#F4EFE4';
          cx.beginPath(); cx.arc(X[i], Y[i], R[i], 0, 6.283); cx.fill();
          if ((R[i] > 1.55 || k === 1) && tw > 0.9) {
            cx.globalAlpha = (tw - 0.9) * 8 * fade; cx.fillRect(X[i] - 6, Y[i] - 0.4, 12, 0.8); cx.fillRect(X[i] - 0.4, Y[i] - 6, 0.8, 12);
          }
        }
      },
    };
  };

  /* ---------------- lifecycle ---------------- */
  let fade = 1, leaving = 0;
  const frame = (now) => {
    step(now);
    if (phase !== 'form') fade = Math.max(0, 1 - (now - leaving) / 1800);
    renderer.draw(fade);
    if (phase === 'form' || fade > 0) raf = requestAnimationFrame(frame);
  };

  const still = () => { gate.classList.add('is-still'); ready(); };

  let wmImg = null;
  const start = () => {
    measure();
    try { renderer = makeGL(); } catch (e) { renderer = null; }
    if (!renderer) renderer = make2D();
    if (!renderer) return still();
    renderer.resize();
    wmImg = new Image();
    wmImg.onload = () => {
      try { build(wmImg, false); renderer.resize(); t0 = performance.now(); raf = requestAnimationFrame(frame); }
      catch (e) { still(); }
    };
    wmImg.onerror = still;
    wmImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WM);
  };

  if (reduce) still(); else start();

  let rT = 0;
  addEventListener('resize', () => {
    if (!gate.isConnected || !renderer || !wmImg) return;
    clearTimeout(rT);
    rT = setTimeout(() => { measure(); renderer.resize(); if (phase === 'form') { build(wmImg, true); glinted = true; } }, 150);
  });

  const setP = (e) => { mx = e.clientX; my = e.clientY; };
  gate.addEventListener('pointermove', setP);
  gate.addEventListener('pointerdown', (e) => { setP(e); pdown = true; });
  addEventListener('pointerup', () => { pdown = false; if (matchMedia('(pointer: coarse)').matches) { mx = my = -1e4; } });
  gate.addEventListener('pointerleave', () => { mx = my = -1e4; pdown = false; });

  const enter = () => {
    if (phase !== 'form') return;
    phase = 'leave'; leaving = performance.now();
    try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
    for (let i = 0; i < NT; i++) { VX[i] = (rnd() - 0.5) * 3; VY[i] = -rnd() * 2.5; }
    gate.classList.add('is-gone');
    document.body.classList.remove('is-locked');
    window.__gateOpen = false;
    document.dispatchEvent(new Event('apoayo:enter'));
    setTimeout(() => { cancelAnimationFrame(raf); gate.remove(); }, 2300);
  };

  skip.addEventListener('click', enter);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && gate.isConnected && phase === 'form') enter(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    if (!window.ApoAyo.validEmail(input.value)) { err.textContent = 'Please enter a valid email address.'; input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    input.removeAttribute('aria-invalid');
    const b = form.querySelector('button'); b.disabled = true;
    try {
      const email = input.value.trim();
      // the Studio keeps the list; the email to hello@apoayo.com is the courtesy copy
      const saved = await window.ApoAyo.api('/api/signup', { email, list: 'First access' }).then(() => true, () => false);
      const mailed = await window.ApoAyo.send('First access · ' + email, { email, list: 'First access' }).then(() => true, () => false);
      if (!saved && !mailed) throw new Error('not delivered');
      try { localStorage.setItem('apoayo_email', input.value.trim()); } catch (_) {}
      gate.classList.add('is-joined');
      gate.querySelector('.gate-thanks').focus?.();
      setTimeout(enter, 2600);
    } catch (_) {
      err.textContent = 'That did not reach us. Please try once more, or write to hello@apoayo.com.';
      b.disabled = false;
    }
  });

  // gentle focus management: keep keyboard users inside the gate while it is open
  gate.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...gate.querySelectorAll('input, button')].filter((x) => x.offsetParent !== null && !x.disabled);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
