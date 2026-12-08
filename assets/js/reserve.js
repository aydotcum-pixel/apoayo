/* APO AYO · Reserve: hold your number */
(() => {
  'use strict';
  const nums = document.getElementById('nums');
  if (!nums) return;
  const big = document.getElementById('no-big');
  const hidden = document.getElementById('number');
  const pad = (n) => String(n).padStart(3, '0');
  const fromHash = parseInt((location.hash.match(/\d+/) || [])[0], 10);
  let pick = fromHash >= 1 && fromHash <= 100 ? fromHash : 27;

  nums.innerHTML = Array.from({ length: 100 }, (_, i) =>
    `<button type="button" data-n="${i + 1}" aria-pressed="${i + 1 === pick}" aria-label="Number ${i + 1}">${i + 1}</button>`).join('');
  const set = (n) => {
    pick = n;
    big.textContent = pad(n);
    hidden.value = 'No. ' + pad(n);
    nums.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
  };
  nums.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(+b.dataset.n); });
  // arrow keys move through the grid
  nums.addEventListener('keydown', (e) => {
    const m = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (!m) return;
    const b = e.target.closest('button'); if (!b) return;
    const n = Math.min(100, Math.max(1, +b.dataset.n + m));
    e.preventDefault(); set(n); nums.querySelector(`[data-n="${n}"]`).focus();
  });
  set(pick);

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
    if (!window.ApoAyo.validEmail(em.value)) { em.setAttribute('aria-invalid', 'true'); err.textContent = 'Please enter a valid email address.'; em.focus(); return; }
    if (form.elements._honey && form.elements._honey.value) return;
    const colour = (form.querySelector('input[name=colourway]:checked') || {}).value || 'Not yet decided';
    hold.classList.add('is-sending');
    try {
      await window.ApoAyo.send(`Founders' Edition · No. ${pad(pick)} · ${nm.value.trim()}`, {
        name: nm.value.trim(), email: em.value.trim(), number: 'No. ' + pad(pick), colourway: colour, list: 'Reservation',
      });
      hold.querySelector('.no-held').textContent = 'No. ' + pad(pick);
      hold.classList.add('is-sent');
      hold.querySelector('.done').focus();
    } catch (_) {
      err.textContent = 'That did not reach us. Please try once more, or write to hello@apoayo.com.';
    } finally {
      hold.classList.remove('is-sending');
    }
  });
})();
