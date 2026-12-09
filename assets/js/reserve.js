/* APO AYO · Reserve: hold your number
   The numbers come from the Studio service. Only the current release (thirty at a time) can be chosen;
   1 to 10 are kept by the founder; a hold is confirmed by the server, so no number is ever held twice. */
(() => {
  'use strict';
  const nums = document.getElementById('nums');
  if (!nums) return;
  const A = window.ApoAyo;
  const big = document.getElementById('no-big');
  const hidden = document.getElementById('number');
  const status = document.getElementById('release');
  const pad = (n) => String(n).padStart(3, '0');
  const WORDS = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
  const fromHash = parseInt((location.hash.match(/\d+/) || [])[0], 10);
  let pick = 0, S = null;

  nums.innerHTML = Array.from({ length: 100 }, (_, i) =>
    `<button type="button" data-n="${i + 1}" aria-pressed="false" disabled aria-label="Number ${i + 1}">${i + 1}</button>`).join('');
  const btn = (n) => nums.querySelector(`[data-n="${n}"]`);

  const set = (n) => {
    pick = n;
    big.textContent = n ? pad(n) : '';
    hidden.value = n ? 'No. ' + pad(n) : '';
    nums.querySelectorAll('button').forEach((b) => {
      const on = +b.dataset.n === n;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on || (!n && b === nums.querySelector('.is-open')) ? 0 : -1;
    });
  };

  const render = (state, keep) => {
    S = state;
    const open = new Set(state.open), taken = new Set(state.taken);
    nums.querySelectorAll('button').forEach((b) => {
      const n = +b.dataset.n;
      const isOpen = open.has(n);
      b.disabled = !isOpen;
      b.className = isOpen ? 'is-open' : taken.has(n) ? 'is-taken' : 'is-later';
      b.setAttribute('aria-label', `Number ${n}, ${isOpen ? 'open' : taken.has(n) ? 'taken' : 'opens in a later release'}`);
    });
    const left = state.open.length;
    const which = WORDS[state.release] || 'next';
    status.innerHTML = left
      ? `The ${which} release is open. <b>${left} of ${state.size}</b> numbers remain.`
      : 'Every number is held. Write to hello@apoayo.com and we will keep your name for the next edition.';
    if (keep && open.has(pick)) return set(pick);
    const want = open.has(fromHash) ? fromHash : state.open[Math.floor(Math.random() * left)] || 0;
    set(want);
  };

  nums.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) set(+b.dataset.n); });
  // arrow keys move through the open numbers
  nums.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (!step || !S) return;
    e.preventDefault();
    let n = pick || 1;
    for (let i = 0; i < 100; i++) {
      n += step;
      if (n < 1 || n > 100) return;
      if (S.open.includes(n)) { set(n); btn(n).focus(); return; }
    }
  });

  const load = (keep) => A.api('/api/numbers').then((s) => render(s, keep)).catch(() => {
    status.textContent = 'The numbers did not load. Please refresh, or write to hello@apoayo.com.';
  });
  load(false);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(true); });

  const hold = document.getElementById('hold');
  const form = hold.querySelector('form');
  const err = hold.querySelector('.form-err');
  const nm = form.elements.name, em = form.elements.email;
  try { const saved = localStorage.getItem('apoayo_email'); if (saved && !em.value) em.value = saved; } catch (_) {}

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    [nm, em].forEach((f) => f.removeAttribute('aria-invalid'));
    if (!nm.value.trim()) { nm.setAttribute('aria-invalid', 'true'); err.textContent = 'Please tell us your name.'; nm.focus(); return; }
    if (!A.validEmail(em.value)) { em.setAttribute('aria-invalid', 'true'); err.textContent = 'Please enter a valid email address.'; em.focus(); return; }
    if (form.elements._honey && form.elements._honey.value) return;
    if (!pick) { err.textContent = 'Please choose an open number first.'; return; }
    const colour = (form.querySelector('input[name=colourway]:checked') || {}).value || 'Not yet decided';
    const name = nm.value.trim(), email = em.value.trim();
    hold.classList.add('is-sending');
    try {
      const res = await A.api('/api/hold', { number: pick, name, email, colour });
      const n = res.number;
      // courtesy copy to hello@apoayo.com; the hold itself is already safe in the Studio
      A.send(`Founders' Edition · No. ${pad(n)} · ${name}`, { name, email, number: 'No. ' + pad(n), colourway: colour, list: 'Reservation' }).catch(() => {});
      try { localStorage.setItem('apoayo_email', email); } catch (_) {}
      if (res.state) render(res.state, false);
      hold.querySelector('.no-held').textContent = 'No. ' + pad(n);
      hold.classList.add('is-sent');
      hold.querySelector('.done').focus();
    } catch (x) {
      const d = x.data || {};
      if (d.error === 'taken' && d.state) { render(d.state, false); err.textContent = d.message + ` We have chosen No. ${pad(pick)} for you instead.`; }
      else if (d.error === 'already') { err.textContent = d.message; }
      else err.textContent = d.message || 'That did not reach us. Please try once more, or write to hello@apoayo.com.';
    } finally {
      hold.classList.remove('is-sending');
    }
  });
})();
