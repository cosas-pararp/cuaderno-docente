'use strict';
/* ========== Pegar varias notas de golpe (desde Excel / Sheets) ========== */
document.addEventListener('paste', e => {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains('g')) return;
  const txt = (e.clipboardData || window.clipboardData).getData('text');
  if (!/[\n\t]/.test(txt.replace(/[\r\n\t]+$/, ''))) return; // un solo valor: pegado normal
  e.preventDefault();
  const rows = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(r => r.split('\t'));
  const trs = [...document.querySelectorAll('#app tbody tr')].filter(tr => tr.querySelector('input.g'));
  const r0 = trs.indexOf(t.closest('tr'));
  const c0 = [...t.closest('tr').querySelectorAll('input.g')].indexOf(t);
  let n = 0;
  rows.forEach((vals, i) => {
    const tr = trs[r0 + i]; if (!tr) return;
    const ins = [...tr.querySelectorAll('input.g')];
    vals.forEach((v, j) => {
      const inp = ins[c0 + j]; if (!inp) return;
      v = v.trim().replace('%', '');
      if (v !== '' && isNaN(v.replace(',', '.'))) return;
      inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true })); n++;
    });
  });
  const s = document.getElementById('sync');
  if (s && n) { const old = s.textContent; s.textContent = `✔ ${n} notas pegadas`; setTimeout(() => { if (s.textContent.startsWith('✔')) s.textContent = old; }, 2500); }
});
