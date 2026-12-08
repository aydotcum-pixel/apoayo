/* APO AYO · The Bag: touch a gold point */
(() => {
  'use strict';
  const map = document.getElementById('map');
  if (!map) return;
  const card = document.getElementById('detail-card');
  const dots = document.getElementById('detail-dots');
  const back = map.querySelector('.explore-back');
  const img = map.querySelector('img');

  // x/y are percentages of the bag photograph (assets/img/bag-light-*.webp, 4:5)
  const D = [
    { x: 63.5, y: 17, img: 'crop-chain-light-700', t: 'The handles', p: 'Rolled leather wound in gold chain, standing ten inches above the bag so it rests easily on the shoulder, even over a coat.' },
    { x: 78, y: 39.5, img: 'crop-band-600', t: 'The crystal band', p: 'Set so closely that the denim disappears beneath the light.' },
    { x: 41, y: 51.5, img: 'crop-crystal-600', t: 'The crystal fall', p: 'Below the band the crystals loosen like falling stars: generous where the light lands first, rare toward the base.' },
    { x: 23.5, y: 60, img: 'crop-twilly-300', t: 'The Madison Arches twilly', p: 'Our own silk, printed with camellias and slender arches, knotted at the handle. Its navy ends carry the AYO mark.' },
    { x: 48, y: 33.5, img: 'crop-zip-700', t: 'The zip', p: 'The pull is the AYO mark itself, cut in gold.' },
    { x: 74.5, y: 84.5, img: 'crop-logo-600', t: 'One small gold mark', p: 'A single AYO at the lower corner. Nothing louder anywhere.' },
    { x: 14.5, y: 91, img: 'crop-feet-600', t: 'The base', p: 'Four gold feet and a stiffened base keep her standing, square and composed, even when empty.' },
  ];

  map.insertAdjacentHTML('beforeend', D.map((d, i) =>
    `<button type="button" class="pt" style="left:${d.x}%;top:${d.y}%;--dl:${(i * 0.37).toFixed(2)}s" data-i="${i}" aria-pressed="false" aria-label="${d.t}"><span></span></button>`).join(''));
  dots.innerHTML = D.map((d, i) => `<button type="button" data-i="${i}" aria-label="${d.t}"></button>`).join('');
  const pts = [...map.querySelectorAll('.pt')];
  const dbs = [...dots.querySelectorAll('button')];
  const pad = (n) => String(n).padStart(2, '0');

  let cur = 0;
  const show = (i, zoom) => {
    cur = (i + D.length) % D.length;
    const d = D[cur];
    card.classList.remove('is-swap'); void card.offsetWidth; card.classList.add('is-swap');
    card.innerHTML =
      `<div class="arch"><img src="assets/img/${d.img}.webp" alt="Close-up: ${d.t.toLowerCase()}" width="600" height="600"></div>` +
      `<div><span class="n">${pad(cur + 1)} / ${pad(D.length)}</span><h3>${d.t}</h3><p>${d.p}</p></div>`;
    pts.forEach((b, k) => b.setAttribute('aria-pressed', String(k === cur)));
    dbs.forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
    if (zoom) {
      img.style.transformOrigin = `${d.x}% ${d.y}%`;
      map.classList.add('is-zoom');
    }
  };
  const unzoom = () => map.classList.remove('is-zoom');

  map.addEventListener('click', (e) => {
    const b = e.target.closest('.pt');
    if (!b) return;
    show(+b.dataset.i, true);
    if (innerWidth < 900) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  back.addEventListener('click', () => { unzoom(); pts[cur].focus({ preventScroll: true }); });
  dots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) show(+b.dataset.i, map.classList.contains('is-zoom')); });
  document.getElementById('prev').addEventListener('click', () => show(cur - 1, map.classList.contains('is-zoom')));
  document.getElementById('next').addEventListener('click', () => show(cur + 1, map.classList.contains('is-zoom')));
  map.addEventListener('keydown', (e) => { if (e.key === 'Escape') unzoom(); });
  show(0, false);
})();
