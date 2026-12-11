'use strict';
/* ========== Mejoras: colores, buscador, gráficas, medias y orden ========== */
const ACC = { azul: ['#1e88e5', '#4aa3f0'], verde: ['#2e9e5b', '#4cc17f'], morado: ['#7c4dff', '#a384ff'], naranja: ['#ef6c00', '#ff9a3d'], rosa: ['#d81b60', '#f06292'] };
const ACC_NAMES = { azul: 'Azul', verde: 'Verde', morado: 'Morado', naranja: 'Naranja', rosa: 'Rosa' };
(function css() {
  const st = document.createElement('style');
  st.textContent = `
  html,body{overflow:hidden}#shell,main{min-height:0}
  .mean-row td{background:var(--head)!important;font-weight:800;position:sticky;bottom:0;z-index:2;border-top:2px solid var(--line);font-variant-numeric:tabular-nums}
  .mean-row td:first-child{z-index:5;color:var(--mut)}
  .evo{width:100%;height:auto;display:block}
  .evo text{fill:var(--mut);font-size:10px;font-family:inherit}
  .evo .gl{stroke:var(--line);stroke-width:1}
  .evo .pass{stroke:var(--warn);stroke-width:1;stroke-dasharray:4 4;opacity:.7}
  .evo .me{fill:none;stroke:var(--pri);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
  .evo .avg{fill:none;stroke:var(--mut);stroke-width:1.5;stroke-dasharray:5 4}
  .evo circle{fill:var(--card);stroke:var(--pri);stroke-width:2.5}
  .lgd{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--mut);margin-top:6px}
  .lgd i{display:inline-block;width:18px;height:0;border-top:3px solid var(--pri);vertical-align:middle;margin-right:5px}
  .lgd i.d{border-top:2px dashed var(--mut)}
  .stack{display:flex;height:12px;border-radius:99px;overflow:hidden;background:var(--line)}
  .stack i{display:block;height:100%}
  .sw{display:flex;gap:10px;flex-wrap:wrap}
  .sw button{display:flex;align-items:center;gap:8px;border:1px solid var(--line);background:var(--card);padding:8px 12px;border-radius:10px;cursor:pointer;font-weight:600}
  .sw button.on{border-color:var(--pri);box-shadow:0 0 0 3px var(--pri2)}
  .sw b{width:16px;height:16px;border-radius:50%;display:inline-block}
  #srch .box{max-width:560px}
  #srch .srow{display:flex;align-items:center;gap:12px;width:100%;text-align:left;border:0;background:none;padding:10px 8px;border-radius:10px;cursor:pointer}
  #srch .srow:hover,#srch .srow:focus{background:var(--pri2);outline:0}
  #srch .tag{font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin:12px 8px 2px}
  @media(max-width:760px){#srch.modal{align-items:flex-start;padding:0}#srch .box{border-radius:0 0 22px 22px;animation:fadein .15s;max-height:80dvh}}
  `;
  document.head.appendChild(st);
})();

/* ---- Color de la app ---- */
function applyAccent() {
  const k = localStorage.getItem('cd_accent') || 'azul', [l, d] = ACC[k] || ACC.azul;
  let el = $('#accStyle'); if (!el) { el = document.createElement('style'); el.id = 'accStyle'; document.head.appendChild(el); }
  el.textContent = `:root{--pri:${l};--pri2:color-mix(in srgb,${l} 13%,var(--card))}
  :root[data-theme=dark]{--pri:${d};--pri2:color-mix(in srgb,${d} 20%,var(--card))}
  .hero{background:linear-gradient(135deg,var(--pri) 0%,#0d2b4e 100%)}`;
}
applyAccent();
const _vAjustes = viewAjustes;
viewAjustes = function () {
  const k = localStorage.getItem('cd_accent') || 'azul';
  const card = `<div class="card"><h3>🎨 Color de la app</h3><div class="sw">${Object.keys(ACC).map(x => `<button class="${x === k ? 'on' : ''}" data-a="accent" data-v="${x}"><b style="background:${ACC[x][0]}"></b>${ACC_NAMES[x]}</button>`).join('')}</div></div>`;
  return _vAjustes().replace('<div class="card"><h3>Apariencia</h3>', card + '<div class="card"><h3>Apariencia</h3>');
};

/* ---- Orden de alumnos: nombre, apellidos o nota ---- */
const SORTS = ['nombre', 'apellidos', 'nota'], SORT_LABEL = { nombre: 'Nombre A–Z', apellidos: 'Apellidos A–Z', nota: 'Nota ↓' };
ui.sortBy = localStorage.getItem('cd_sort') || 'apellidos';
const _surn = n => { if (n.includes(',')) return n; const w = n.trim().split(/\s+/); return w.length > 1 ? w.slice(1).join(' ') + ' ' + w[0] : n; };
const _cmp = c => {
  if (ui.sortBy === 'nota') return (a, b) => (finalAvg(c, b.id) ?? -1) - (finalAvg(c, a.id) ?? -1) || a.name.localeCompare(b.name, 'es');
  if (ui.sortBy === 'apellidos') return (a, b) => _surn(a.name).localeCompare(_surn(b.name), 'es');
  return (a, b) => a.name.localeCompare(b.name, 'es');
};
const withOrder = fn => function () {
  const c = cur(); if (!c || !c.students.length) return fn();
  const orig = c.students; c.students = [...orig].sort(_cmp(c));
  try { return fn(); } finally { c.students = orig; }
};

/* ---- Cuaderno: fila de medias y botón de orden ---- */
const _vCuaderno = viewCuaderno;
viewCuaderno = function () {
  const c = cur(); if (!c || !c.students.length) return _vCuaderno();
  const orig = c.students; let h;
  c.students = [...orig].sort(_cmp(c));
  try { h = _vCuaderno(); } finally { c.students = orig; }
  const mean = arr => { const v = arr.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const cell = v => `<td class="avg ${bgc(v)} ${cls(v)}">${fmt(v)}</td>`;
  let foot = '';
  if (ui.evalId === 'final') {
    foot = `<td>Media de la clase</td>${c.evals.map(e => cell(mean(c.students.map(s => evalAvg(c, e, s.id))))).join('')}${cell(mean(c.students.map(s => finalAvg(c, s.id))))}<td class="avg"></td>`;
  } else {
    const ev = c.evals.find(e => e.id === ui.evalId), acts = ev ? c.acts.filter(a => a.evalId === ev.id) : [];
    if (ev) foot = `<td>Media de la clase</td>${acts.map(a => cell(mean(c.students.map(s => actScore(c, a, s.id))))).join('')}${cell(mean(c.students.map(s => evalAvg(c, ev, s.id))))}${cell(mean(c.students.map(s => finalAvg(c, s.id))))}`;
  }
  if (foot) h = h.replace('</tbody></table>', `</tbody><tfoot><tr class="mean-row">${foot}</tr></tfoot></table>`);
  h = h.replace('<th>Alumno</th>', '<th data-a="sortToggle" style="cursor:pointer" title="Cambiar el orden">Alumno ↕</th>');
  return h.replace('<button class="btn sm" data-a="pick">', `<button class="btn sm" data-a="sortToggle" title="Cambiar el orden de los alumnos">↕ ${SORT_LABEL[ui.sortBy]}</button><button class="btn sm" data-a="pick">`);
};

/* ---- Ficha del alumno: gráfica de evolución ---- */
function evoChart(c, s) {
  const acts = [...c.acts].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const pts = acts.map(a => ({ a, v: actScore(c, a, s.id) })).filter(p => p.v != null);
  if (pts.length < 2) return '';
  const avgOf = a => { const v = c.students.map(x => actScore(c, a, x.id)).filter(x => x != null); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  const W = 600, H = 200, L = 30, R = 14, T = 14, B = 40, n = pts.length;
  const X = i => L + i * (W - L - R) / (n - 1), Y = v => T + (H - T - B) * (1 - v / 10);
  const line = arr => arr.map((p, i) => p == null ? null : `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p).toFixed(1)}`).filter(Boolean).join(' ').replace(/ L/g, ' L');
  const cut = t => t.length > 11 ? t.slice(0, 10) + '…' : t;
  const lab = pts.map((p, i) => (n <= 8 || i === 0 || i === n - 1) ? `<text x="${X(i).toFixed(1)}" y="${H - 22}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(cut(p.a.name))}</text>` : '').join('');
  return `<div class="card"><h3>📈 Evolución</h3><svg class="evo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución de las notas">
  ${[0, 5, 10].map(v => `<line class="gl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join('')}
  <line class="pass" x1="${L}" x2="${W - R}" y1="${Y(5)}" y2="${Y(5)}"/>
  <path class="avg" d="${line(pts.map(p => avgOf(p.a)))}"/>
  <path class="me" d="${line(pts.map(p => p.v))}"/>
  ${pts.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4"><title>${esc(p.a.name)}: ${fmt(p.v)}</title></circle>`).join('')}${lab}</svg>
  <div class="lgd"><span><i></i>${esc(s.name.split(' ')[0])}</span><span><i class="d"></i>Media de la clase</span></div></div>`;
}
const _vAlumnado = withOrder(viewAlumnado);
viewAlumnado = function () {
  let h = _vAlumnado(); const c = cur(); const s = c && c.students.find(x => x.id === ui.studId); if (!s) return h;
  const mk = '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">';
  return h.replace(mk, evoChart(c, s) + mk);
};
viewAsistencia = withOrder(viewAsistencia);

/* ---- Inicio: notas por clase ---- */
const _vHome = viewHome;
viewHome = function () {
  let h = _vHome();
  const rows = S.courses.map(c => {
    const f = c.students.map(s => finalAvg(c, s.id)); const v = f.filter(x => x != null); if (!v.length) return '';
    const b = [v.filter(x => x < 5).length, v.filter(x => x >= 5 && x < 7).length, v.filter(x => x >= 7 && x < 9).length, v.filter(x => x >= 9).length];
    const col = ['var(--bad)', 'var(--warn)', 'color-mix(in srgb,var(--ok) 55%,var(--card))', 'var(--ok)'], nm = ['Insuf.', 'Suf./Bien', 'Notable', 'Sobres.'];
    const avg = v.reduce((p, q) => p + q, 0) / v.length;
    return `<div style="margin-bottom:16px"><div class="row sp" style="margin-bottom:6px"><b>${esc(c.name)}</b><span><span class="mut small">${v.length} alumnos · media </span><b class="${cls(avg)}">${fmt(avg)}</b></span></div>
    <div class="stack">${b.map((n, i) => n ? `<i style="width:${n / v.length * 100}%;background:${col[i]}" title="${nm[i]}: ${n}"></i>` : '').join('')}</div>
    <div class="lgd">${b.map((n, i) => `<span><i style="border-top-color:${col[i]}"></i>${nm[i]} ${n}</span>`).join('')}</div></div>`;
  }).join('');
  if (!rows) return h;
  const mk = '<div class="row sp" style="margin-bottom:10px"><b>Mis clases</b>';
  return h.replace(mk, `<div class="card"><h3>📊 Notas por clase</h3>${rows}</div>` + mk);
};

/* ---- Buscador (Ctrl+K) ---- */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function openSearch() {
  if ($('#srch')) return;
  const ov = document.createElement('div'); ov.className = 'modal'; ov.id = 'srch';
  ov.innerHTML = '<div class="box"><input id="sq" type="search" placeholder="Buscar alumno, actividad o evento…" autocomplete="off"><div id="sres"></div></div>';
  document.body.appendChild(ov);
  const out = ov.querySelector('#sres'), inp = ov.querySelector('#sq');
  const paint = () => {
    const q = _n(inp.value.trim());
    if (!q) { out.innerHTML = '<div class="empty small">Escribe un nombre para empezar.</div>'; return; }
    const st = [], ac = [], ev = [];
    S.courses.forEach(c => {
      c.students.forEach(s => { if (_n(s.name).includes(q)) st.push(`<button class="srow" data-a="verFicha" data-id="${c.id}" data-s="${s.id}"><span class="av">${esc(initials(s.name))}</span><span class="grow"><b>${esc(s.name)}</b><div class="mut small">${esc(c.name)} · nota ${fmt(finalAvg(c, s.id))}</div></span></button>`); });
      c.acts.forEach(a => { if (_n(a.name).includes(q)) ac.push(`<button class="srow" data-a="openCourse" data-id="${c.id}" data-v="cuaderno"><span class="pill k" style="--c:${TYPECOL[a.type] || '#888'}">${esc(a.type)}</span><span class="grow"><b>${esc(a.name)}</b><div class="mut small">${esc(c.name)}</div></span></button>`); });
    });
    S.events.forEach(e => { if (_n(e.title).includes(q)) ev.push(`<button class="srow" data-a="go" data-v="calendario"><span class="pill k" style="--c:${EVCOL[e.type] || '#888'}">${esc(fmtDate(e.date))}</span><span class="grow"><b>${esc(e.title)}</b></span></button>`); });
    const sec = (t, a) => a.length ? `<div class="tag">${t}</div>${a.slice(0, 8).join('')}` : '';
    out.innerHTML = sec('Alumnado', st) + sec('Actividades', ac) + sec('Eventos', ev) || '<div class="empty small">Sin resultados.</div>';
  };
  paint(); inp.addEventListener('input', paint); inp.focus();
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-a]')) ov.remove(); });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.remove(); });
}
(function btn() {
  const t = $('#themeBtn'); if (!t) return;
  t.insertAdjacentHTML('beforebegin', '<button class="btn ico" data-a="search" title="Buscar (Ctrl+K)" aria-label="Buscar">🔍</button>');
})();
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('.modal')) { e.preventDefault(); openSearch(); }
});

/* ---- Acciones nuevas ---- */
const _toolsClick = toolsClick;
toolsClick = function (a, d) {
  switch (a) {
    case 'search': openSearch(); return;
    case 'accent': localStorage.setItem('cd_accent', d.v); applyAccent(); render(); return;
    case 'sortToggle': ui.sortBy = SORTS[(SORTS.indexOf(ui.sortBy) + 1) % SORTS.length]; localStorage.setItem('cd_sort', ui.sortBy); render(); return;
  }
  _toolsClick(a, d);
};
