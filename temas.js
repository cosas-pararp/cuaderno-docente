'use strict';
/* ========== Temas, media por tema y mover columnas ========== */
(function css() {
  const st = document.createElement('style');
  st.textContent = `
  th.tema{background:var(--pri2)!important;color:var(--pri);font-weight:800;height:34px;padding:0 12px;border-top:0}
  th.tema[data-a]{cursor:pointer}
  th.tema small{opacity:.7;font-weight:600;margin-left:4px}
  thead tr.r2 th{top:34px}
  th.tm,td.tmc{border-left:2px solid var(--line);border-right:2px solid var(--line);min-width:88px}
  .mv{display:flex;gap:6px;justify-content:center;margin-top:6px}
  .mv button{border:1px solid var(--line);background:var(--card);border-radius:8px;width:36px;height:32px;font-weight:800;cursor:pointer}
  .mv button:disabled{opacity:.35;cursor:default}
  th.mv-on,th.tema.mv-on{cursor:grab}
  .over{outline:3px dashed var(--pri);outline-offset:-3px}
  `;
  document.head.appendChild(st);
})();

const temasOf = (c, evId) => (c.temas ||= []).filter(t => t.evalId === evId);
function colGroups(c, ev) {
  const acts = c.acts.filter(a => a.evalId === ev.id), ts = temasOf(c, ev.id);
  if (!ts.length) return [{ key: '_', tema: null, acts, plain: true }];
  const g = ts.map(t => ({ key: t.id, tema: t, acts: acts.filter(a => a.temaId === t.id) }));
  const loose = acts.filter(a => !ts.some(t => t.id === a.temaId));
  if (loose.length) g.push({ key: '_', tema: null, acts: loose });
  return g;
}
function wavg(c, acts, sid) {
  let s = 0, w = 0;
  acts.forEach(a => { const v = actScore(c, a, sid); if (v != null) { s += v * a.weight; w += a.weight; } });
  return w ? s / w : null;
}
/* La media de la evaluación es la media de las medias de cada tema (si hay temas) */
evalAvg = function (c, ev, sid) {
  const gs = colGroups(c, ev);
  if (gs[0].plain) return wavg(c, gs[0].acts, sid);
  let s = 0, w = 0;
  gs.forEach(g => { const v = wavg(c, g.acts, sid); if (v != null) { const k = g.tema ? (+g.tema.weight || 1) : 1; s += v * k; w += k; } });
  return w ? s / w : null;
};
const _meanOf = arr => { const v = arr.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/* ---- Alta y edición de temas y actividades ---- */
function addTema(t) {
  const c = cur(), evId = ui.evalId, first = !t && !temasOf(c, evId).length;
  modal(t ? 'Editar tema' : 'Nuevo tema', [
    { k: 'name', label: 'Nombre del tema', value: t?.name, ph: 'Tema 1 · Fracciones' },
    { k: 'weight', label: 'Peso del tema en la media (normalmente 1)', type: 'number', step: '0.1', value: t?.weight ?? 1 }
  ], v => {
    if (!v.name.trim()) return false;
    const d = { name: v.name.trim(), weight: Math.max(0.1, +v.weight || 1) };
    if (t) Object.assign(t, d);
    else {
      const n = Object.assign({ id: uid(), evalId: evId }, d); (c.temas ||= []).push(n); ui.lastTema = n.id;
      if (first) c.acts.filter(a => a.evalId === evId).forEach(a => { a.temaId = n.id; });
    }
    save(); render();
  }, Object.assign({ text: first ? 'Las actividades que ya tienes en esta evaluación pasarán a este primer tema.' : '' },
    t ? { onDelete: () => { c.acts.forEach(a => { if (a.temaId === t.id) delete a.temaId; }); c.temas = c.temas.filter(x => x !== t); save(); render(); } } : {}));
}
addAct = function (a) {
  const c = cur(), evId = a ? a.evalId : ui.evalId, ts = temasOf(c, evId);
  const fields = [
    { k: 'name', label: 'Nombre', value: a?.name, ph: 'Examen tema 3' },
    { k: 'type', label: 'Categoría', type: 'select', value: a?.type || 'Examen', options: TYPES.map(x => ({ v: x, t: x })) }
  ];
  if (ts.length) fields.push({ k: 'tema', label: 'Tema', type: 'select', value: a ? (a.temaId || '') : (ts.some(t => t.id === ui.lastTema) ? ui.lastTema : ''), options: [{ v: '', t: '— Sin tema —' }].concat(ts.map(t => ({ v: t.id, t: t.name }))) });
  fields.push(
    { k: 'weight', label: 'Peso dentro del tema', type: 'number', step: '0.1', value: a?.weight ?? 1 },
    { k: 'max', label: 'Nota máxima', type: 'number', value: a?.max ?? 10 },
    { k: 'date', label: 'Fecha', type: 'date', value: a?.date || today() });
  modal(a ? 'Editar actividad' : 'Nueva actividad', fields, v => {
    if (!v.name.trim()) return false;
    const d = { name: v.name.trim(), type: v.type, weight: Math.max(0.1, +v.weight || 1), max: Math.max(1, +v.max || 10), date: v.date };
    if (ts.length) { ui.lastTema = v.tema || ''; if (v.tema) d.temaId = v.tema; }
    if (a) { Object.assign(a, d); if (ts.length && !v.tema) delete a.temaId; }
    else c.acts.push(Object.assign({ id: uid(), evalId: ui.evalId }, d));
    save(); render();
  }, a ? { onDelete: () => { c.acts = c.acts.filter(x => x !== a); delete c.grades[a.id]; save(); render(); } } : {});
};

/* ---- Mover columnas ---- */
function moveAct(c, id, dir) {
  const act = c.acts.find(a => a.id === id); if (!act) return;
  const ev = c.evals.find(e => e.id === act.evalId), g = colGroups(c, ev).find(x => x.acts.includes(act));
  const j = g.acts.indexOf(act) + dir, other = g.acts[j]; if (!other) return;
  const i1 = c.acts.indexOf(act), i2 = c.acts.indexOf(other);
  [c.acts[i1], c.acts[i2]] = [c.acts[i2], c.acts[i1]]; save();
}
function moveTema(c, id, dir) {
  const t = c.temas.find(x => x.id === id); if (!t) return;
  const ts = temasOf(c, t.evalId), other = ts[ts.indexOf(t) + dir]; if (!other) return;
  const i1 = c.temas.indexOf(t), i2 = c.temas.indexOf(other);
  [c.temas[i1], c.temas[i2]] = [c.temas[i2], c.temas[i1]]; save();
}
function dropAct(id, to) {
  const c = cur(), act = c.acts.find(a => a.id === id); if (!act) return;
  if (to.startsWith('tema:')) {
    const tid = to.slice(5); if (tid === '_') delete act.temaId; else act.temaId = tid;
    const i = c.acts.indexOf(act); c.acts.splice(i, 1);
    let last = -1; c.acts.forEach((x, k) => { if (x.evalId === act.evalId && (x.temaId || '_') === tid) last = k; });
    c.acts.splice(last + 1 || c.acts.length, 0, act);
  } else {
    const tg = c.acts.find(a => a.id === to); if (!tg || tg === act || tg.evalId !== act.evalId) return;
    if (temasOf(c, act.evalId).length) { if (tg.temaId) act.temaId = tg.temaId; else delete act.temaId; }
    const i1 = c.acts.indexOf(act), i2 = c.acts.indexOf(tg);
    c.acts.splice(i1, 1); const ni = c.acts.indexOf(tg); c.acts.splice(i1 < i2 ? ni + 1 : ni, 0, act);
  }
  save(); render();
}
let _dragId = null;
document.addEventListener('dragstart', e => { const t = e.target.closest && e.target.closest('[data-drag]'); if (!t) return; _dragId = t.dataset.drag; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', _dragId); } catch (_) {} });
document.addEventListener('dragover', e => { if (!_dragId) return; const t = e.target.closest('[data-drop]'); if (!t) return; e.preventDefault(); document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); t.classList.add('over'); });
document.addEventListener('drop', e => { if (!_dragId) return; const t = e.target.closest('[data-drop]'); if (!t) return; e.preventDefault(); const id = _dragId; _dragId = null; dropAct(id, t.dataset.drop); });
document.addEventListener('dragend', () => { _dragId = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });

/* ---- Cuaderno ---- */
viewCuaderno = function () {
  const c = cur(); if (!c) return needCourse();
  if (!c.students.length) return `<div class="wrap"><div class="card empty"><p>Añade alumnos para empezar a evaluar.</p><button class="btn pri" data-a="addStudents">+ Añadir alumnos</button></div></div>`;
  if (!ui.evalId || (ui.evalId !== 'final' && !c.evals.find(e => e.id === ui.evalId))) ui.evalId = c.evals[0].id;
  const tabs = c.evals.map(e => `<button class="tab ${ui.evalId === e.id ? 'on' : ''}" data-a="evalSel" data-id="${e.id}">${esc(e.name)}</button>`).join('') + `<button class="tab ${ui.evalId === 'final' ? 'on' : ''}" data-a="evalSel" data-id="final">Final</button><button class="tab" data-a="newEval" title="Nueva evaluación">＋</button>`;
  const cc = S.settings.colorCells ? '' : 'nocolor', studs = [...c.students].sort(_cmp(c));
  const cell = (v, attr = '', extra = '') => `<td class="avg ${bgc(v)} ${cls(v)} ${extra}" ${attr}>${fmt(v)}</td>`;
  const sortTh = '<th data-a="sortToggle" style="cursor:pointer" title="Cambiar el orden">Alumno ↕</th>';
  let tool, table;
  if (ui.evalId === 'final') {
    tool = `<span class="mut small">Resumen de todas las evaluaciones, ponderadas por su peso.</span>`;
    table = `<table><thead><tr>${sortTh}${c.evals.map(e => `<th class="avg" data-a="editEvalId" data-id="${e.id}" style="cursor:pointer">${esc(e.name)}<div class="mut small">×${e.weight}</div></th>`).join('')}<th class="avg">Nota final</th><th class="avg">Calificación</th></tr></thead><tbody>${studs.map(s => { const f = finalAvg(c, s.id); return `<tr class="${cc}"><td data-a="ficha" data-id="${s.id}">${esc(s.name)}</td>${c.evals.map(e => cell(evalAvg(c, e, s.id))).join('')}${cell(f)}<td class="avg ${bgc(f)}">${word(f)}</td></tr>`; }).join('')}</tbody><tfoot><tr class="mean-row"><td>Media de la clase</td>${c.evals.map(e => cell(_meanOf(studs.map(s => evalAvg(c, e, s.id))))).join('')}${cell(_meanOf(studs.map(s => finalAvg(c, s.id))))}<td class="avg"></td></tr></tfoot></table>`;
  } else {
    const ev = c.evals.find(e => e.id === ui.evalId), gs = colGroups(c, ev), multi = !gs[0].plain, rm = !!ui.reorder;
    tool = `<span class="mut small">${esc(ev.name)} · peso ×${ev.weight} · <a href="#" data-a="editEval" style="color:var(--pri)">editar evaluación</a>${multi ? ' · la nota es la media de los temas' : ''}</span>`;
    const actTh = (a, i, n) => `<th class="act ${rm ? 'mv-on' : ''}" style="--tc:${TYPECOL[a.type] || '#888'}" ${rm ? `draggable="true" data-drag="${a.id}" data-drop="${a.id}"` : `data-a="editAct" data-id="${a.id}" title="Editar actividad"`}>${esc(a.name)}<div class="mut small">${esc(a.type)} · ×${a.weight} · /${a.max}</div>${rm ? `<div class="mv"><button data-a="actMove" data-id="${a.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Mover a la izquierda">‹</button><button data-a="actMove" data-id="${a.id}" data-dir="1" ${i === n - 1 ? 'disabled' : ''} title="Mover a la derecha">›</button></div>` : ''}</th>`;
    const temaTh = (g, i, n) => {
      const span = g.acts.length + 1, nm = g.tema ? esc(g.tema.name) : 'Sin tema', w = g.tema && g.tema.weight != 1 ? `<small>×${g.tema.weight}</small>` : '';
      const mv = rm && g.tema ? ` <span class="mv" style="display:inline-flex;margin:0 0 0 8px"><button data-a="temaMove" data-id="${g.tema.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>‹</button><button data-a="temaMove" data-id="${g.tema.id}" data-dir="1" ${i >= n - 1 || !gs[i + 1].tema ? 'disabled' : ''}>›</button></span>` : '';
      return `<th class="tema ${rm ? 'mv-on' : ''}" colspan="${span}" ${rm ? `data-drop="tema:${g.key}"` : (g.tema ? `data-a="editTema" data-id="${g.tema.id}" title="Editar tema"` : '')}>${nm}${w}${mv}</th>`;
    };
    let thead;
    if (multi) {
      thead = `<tr class="r1"><th rowspan="2">Alumno ↕</th>${gs.map((g, i) => temaTh(g, i, gs.length)).join('')}<th class="avg" rowspan="2">Media ${esc(ev.name)}</th><th class="avg" rowspan="2">Nota final</th></tr>
      <tr class="r2">${gs.map(g => g.acts.map((a, i) => actTh(a, i, g.acts.length)).join('') + '<th class="avg tm">Media tema</th>').join('')}</tr>`;
      thead = thead.replace('<th rowspan="2">Alumno ↕</th>', sortTh.replace('<th ', '<th rowspan="2" '));
    } else {
      const acts = gs[0].acts;
      thead = `<tr>${sortTh}${acts.map((a, i) => actTh(a, i, acts.length)).join('')}<th class="avg">Media ${esc(ev.name)}</th><th class="avg">Nota final</th></tr>`;
    }
    const rows = studs.map(s => `<tr class="${cc}"><td data-a="ficha" data-id="${s.id}" title="Ver ficha">${esc(s.name)}</td>${gs.map(g => g.acts.map(a => `<td class="${tdClass(c, a, s.id)}"><input class="g" inputmode="decimal" data-g="${a.id}|${s.id}" data-col="${a.id}" value="${esc(c.grades[a.id]?.[s.id] ?? '')}"></td>`).join('') + (multi ? cell(wavg(c, g.acts, s.id), `data-tm="${g.key}|${s.id}"`, 'tmc') : '')).join('')}${cell(evalAvg(c, ev, s.id), `data-ea="${s.id}"`)}${cell(finalAvg(c, s.id), `data-fa="${s.id}"`)}</tr>`).join('');
    const foot = `<td>Media de la clase</td>${gs.map(g => g.acts.map(a => cell(_meanOf(studs.map(s => actScore(c, a, s.id))), `data-fm="a|${a.id}"`)).join('') + (multi ? cell(_meanOf(studs.map(s => wavg(c, g.acts, s.id))), `data-fm="t|${g.key}"`, 'tmc') : '')).join('')}${cell(_meanOf(studs.map(s => evalAvg(c, ev, s.id))), 'data-fm="e|"')}${cell(_meanOf(studs.map(s => finalAvg(c, s.id))), 'data-fm="f|"')}`;
    const none = !c.acts.some(a => a.evalId === ev.id) ? '<div class="empty">Esta evaluación no tiene actividades. Pulsa “+ Actividad”.</div>' : '';
    table = `<table><thead>${thead}</thead><tbody>${rows}</tbody><tfoot><tr class="mean-row">${foot}</tr></tfoot></table>${none}`;
  }
  const isFinal = ui.evalId === 'final';
  return `<div class="wrap"><div class="tabs">${tabs}</div>
  <div class="row sp" style="margin-bottom:10px"><span>${tool}</span><span class="row">${isFinal ? '' : `<button class="btn pri sm" data-a="newAct">+ Actividad</button><button class="btn sm" data-a="newTema">+ Tema</button><button class="btn sm ${ui.reorder ? 'pri' : ''}" data-a="toggleReorder" title="Cambiar el orden de las columnas">↔ ${ui.reorder ? 'Listo' : 'Mover columnas'}</button>`}<button class="btn sm" data-a="sortToggle" title="Cambiar el orden de los alumnos">↕ ${SORT_LABEL[ui.sortBy]}</button><button class="btn sm" data-a="pick">🎲 Al azar</button><button class="btn sm" data-a="toggleColors">${S.settings.colorCells ? 'Quitar colores' : 'Poner colores'}</button><button class="btn sm" data-a="csv">CSV</button></span></div>
  ${ui.reorder && !isFinal ? '<p class="mut small" style="margin:0 0 10px">Usa ‹ › para mover una columna. En el ordenador también puedes arrastrarla sobre otra, o sobre un tema para cambiarla de tema.</p>' : ''}
  <div class="tbl">${table}</div></div>`;
};

/* Al cambiar una nota se actualizan las medias de tema y de la fila de la clase */
function refreshMeans() {
  const c = cur(); if (!c || ui.view !== 'cuaderno' || ui.evalId === 'final') return;
  const ev = c.evals.find(e => e.id === ui.evalId); if (!ev) return; const gs = colGroups(c, ev);
  const set = (el, v) => { el.textContent = fmt(v); el.className = el.className.replace(/\b(c[1-4]|g-b|g-w|g-ok)\b/g, '').trim() + ' ' + bgc(v) + ' ' + cls(v); };
  document.querySelectorAll('[data-tm]').forEach(el => { const [k, sid] = el.dataset.tm.split('|'); const g = gs.find(x => x.key === k); if (g) set(el, wavg(c, g.acts, sid)); });
  document.querySelectorAll('[data-fm]').forEach(el => {
    const [t, k] = el.dataset.fm.split('|'); let v = null;
    if (t === 'a') { const a = c.acts.find(x => x.id === k); if (a) v = _meanOf(c.students.map(s => actScore(c, a, s.id))); }
    else if (t === 't') { const g = gs.find(x => x.key === k); if (g) v = _meanOf(c.students.map(s => wavg(c, g.acts, s.id))); }
    else if (t === 'e') v = _meanOf(c.students.map(s => evalAvg(c, ev, s.id)));
    else v = _meanOf(c.students.map(s => finalAvg(c, s.id)));
    set(el, v);
  });
}
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.g) setTimeout(refreshMeans, 0); });

/* ---- Acciones ---- */
const _toolsClickT = toolsClick;
toolsClick = function (a, d) {
  const c = cur();
  switch (a) {
    case 'newTema': addTema(); return;
    case 'editTema': addTema(c.temas.find(t => t.id === d.id)); return;
    case 'toggleReorder': ui.reorder = !ui.reorder; render(); return;
    case 'actMove': moveAct(c, d.id, +d.dir); render(); return;
    case 'temaMove': moveTema(c, d.id, +d.dir); render(); return;
  }
  _toolsClickT(a, d);
};
