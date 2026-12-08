'use strict';
/* ========== Utilidades ========== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return ymd(d); };
const fmtDate = s => new Date(s + 'T00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAYS = ['Lunes','Martes','Miércoles','Jueves','Viernes'];
const COLORS = ['#1e88e5','#00acc1','#43a047','#fb8c00','#e53935','#d81b60','#8e24aa','#546e7a'];
const TYPES = ['Examen','Trabajo','Ejercicios','Actitud','Proyecto','Rúbrica','Otro'];
const TYPECOL = { Examen: '#e53935', Trabajo: '#1e88e5', Ejercicios: '#43a047', Actitud: '#fb8c00', Proyecto: '#8e24aa', 'Rúbrica': '#00897b', Otro: '#607d8b' };
const EVTYPES = ['Examen','Recordatorio','Reunión','Festivo'];
const EVCOL = { Examen: '#e53935', Recordatorio: '#fb8c00', 'Reunión': '#00acc1', Festivo: '#8e24aa' };
const initials = n => n.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

const ICON = {
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h12"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  diary: '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  rubric: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.6 3.1-6 7-6s7 2.4 7 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.3c2.2.7 4 2.4 4 5.7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;

/* ========== Estado y almacenamiento ========== */
const KEY = 'cd_state_v1', CFG = 'cd_cfg_v1';
const blank = () => ({ updatedAt: 0, courses: [], schedule: [], events: [], settings: { colorCells: true } });
function norm(s) {
  s = Object.assign(blank(), s || {});
  s.events ||= []; s.schedule ||= [];
  s.settings = Object.assign({ colorCells: true }, s.settings);
  (s.courses ||= []).forEach(c => {
    c.students ||= []; c.acts ||= []; c.grades ||= {}; c.attendance ||= {}; c.notes ||= [];
    c.rubrics ||= []; c.rubricEvals ||= {}; c.diary ||= [];
    if (!c.evals || !c.evals.length) c.evals = [{ id: uid(), name: '1ª Evaluación', weight: 1 }];
  });
  return s;
}
function loadState() { try { return norm(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return norm(); } }
let S = loadState();
let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(CFG)) || {}; } catch (e) {}
const saveCfg = () => localStorage.setItem(CFG, JSON.stringify(cfg));
let ui = { view: 'home', courseId: localStorage.getItem('cd_course') || null, evalId: null, attDate: today(), noteKind: 'neu', studId: null, rubId: null, rubStud: null, rubAct: '', calMonth: today().slice(0, 7), q: '', repStud: '' };
let syncTimer, syncState = '';

function save() {
  S.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(S));
  queueSync();
}

/* ========== Nube (Google Apps Script + Google Sheets) ========== */
function setStatus(s, msg) {
  syncState = s;
  const t = { '': cfg.token ? '☁️ Conectado' : '💾 Solo en este dispositivo', pending: '☁️ Cambios pendientes…', syncing: '☁️ Sincronizando…', ok: '☁️ Guardado en la nube', error: '⚠️ Sin conexión con la nube' };
  const el = $('#sync'); el.textContent = t[s] ?? ''; el.title = msg || '';
}
async function api(body) {
  const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  return r.json();
}
function queueSync() {
  if (!cfg.token || !cfg.url) return;
  setStatus('pending'); clearTimeout(syncTimer); syncTimer = setTimeout(push, 1500);
}
async function push() {
  try {
    setStatus('syncing');
    const r = await api({ action: 'save', email: cfg.email, token: cfg.token, data: JSON.stringify(S), updatedAt: S.updatedAt });
    if (!r.ok) throw new Error(r.error);
    setStatus('ok');
  } catch (e) { setStatus('error', e.message); }
}
async function pull() {
  const r = await api({ action: 'load', email: cfg.email, token: cfg.token });
  if (!r.ok) throw new Error(r.error);
  if (r.data) {
    const remote = JSON.parse(r.data);
    if ((remote.updatedAt || 0) > S.updatedAt) {
      S = norm(remote);
      localStorage.setItem(KEY, JSON.stringify(S));
      return 'remote';
    }
  }
  return 'local';
}
async function syncNow() {
  if (!cfg.token || !cfg.url) return;
  try {
    setStatus('syncing');
    const w = await pull();
    if (w === 'local') await push(); else { setStatus('ok'); render(); }
  } catch (e) {
    if (/sesi/i.test(e.message)) { cfg.token = ''; saveCfg(); }
    setStatus('error', e.message);
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
window.addEventListener('online', syncNow);

/* ========== Cálculo de notas ========== */
const num = v => (v === '' || v == null || isNaN(v)) ? null : +v;
const fmt = v => v == null ? '–' : String(Math.round(v * 100) / 100);
const cls = v => v == null ? '' : v < 5 ? 'g-b' : v < 7 ? 'g-w' : 'g-ok';
const bgc = v => v == null ? '' : v < 5 ? 'c1' : v < 7 ? 'c2' : v < 9 ? 'c3' : 'c4';
const word = v => v == null ? '' : v < 5 ? 'Insuficiente' : v < 6 ? 'Suficiente' : v < 7 ? 'Bien' : v < 9 ? 'Notable' : 'Sobresaliente';
function actScore(c, a, sid) { const v = num(c.grades?.[a.id]?.[sid]); return v == null ? null : v / (a.max || 10) * 10; }
function evalAvg(c, ev, sid) {
  let s = 0, w = 0;
  c.acts.filter(a => a.evalId === ev.id).forEach(a => { const v = actScore(c, a, sid); if (v != null) { s += v * a.weight; w += a.weight; } });
  return w ? s / w : null;
}
function finalAvg(c, sid) {
  let s = 0, w = 0;
  c.evals.forEach(ev => { const v = evalAvg(c, ev, sid); if (v != null) { s += v * ev.weight; w += ev.weight; } });
  return w ? s / w : null;
}
function absences(c, sid) {
  let p = 0, f = 0, r = 0, j = 0;
  Object.values(c.attendance || {}).forEach(d => { const x = d[sid]; if (x === 'P') p++; else if (x === 'F') f++; else if (x === 'R') r++; else if (x === 'J') j++; });
  const total = p + f + r + j;
  return { p, f, r, j, total, pct: total ? Math.round((total - f) / total * 100) : null };
}
function courseAvg(c) {
  const v = c.students.map(s => finalAvg(c, s.id)).filter(x => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
const cur = () => {
  let c = S.courses.find(x => x.id === ui.courseId);
  if (!c && S.courses.length) { c = S.courses[0]; ui.courseId = c.id; }
  return c || null;
};
function tdClass(c, a, sid) { const v = actScore(c, a, sid); return bgc(v); }

/* ========== Modal genérico ========== */
function modal(title, fields, onOk, opts = {}) {
  const ov = document.createElement('div'); ov.className = 'modal';
  const fh = fields.map(f => {
    const id = 'f_' + f.k;
    if (f.type === 'select') return `<label>${esc(f.label)}</label><select id="${id}">${f.options.map(o => `<option value="${esc(o.v)}" ${o.v == f.value ? 'selected' : ''}>${esc(o.t)}</option>`).join('')}</select>`;
    if (f.type === 'textarea') return `<label>${esc(f.label)}</label><textarea id="${id}" rows="${f.rows || 5}" placeholder="${esc(f.ph || '')}">${esc(f.value || '')}</textarea>`;
    if (f.type === 'color') return `<label>${esc(f.label)}</label><div class="dots" id="${id}" data-v="${f.value || COLORS[0]}">${COLORS.map(c => `<i style="--c:${c}" data-c="${c}" class="${c === (f.value || COLORS[0]) ? 'on' : ''}"></i>`).join('')}</div>`;
    return `<label>${esc(f.label)}</label><input id="${id}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" placeholder="${esc(f.ph || '')}" ${f.step ? `step="${f.step}"` : ''}>`;
  }).join('');
  ov.innerHTML = `<div class="box"><h3>${esc(title)}</h3>${opts.text ? `<p class="mut small">${esc(opts.text)}</p>` : ''}${fh}<div class="row sp" style="margin-top:18px"><span>${opts.onDelete ? '<button class="btn bad" id="m_del">Eliminar</button>' : ''}</span><span class="row"><button class="btn" id="m_c">Cancelar</button><button class="btn pri" id="m_ok">${opts.ok || 'Guardar'}</button></span></div></div>`;
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); const d = e.target.closest('.dots i'); if (d) { const p = d.parentElement; p.dataset.v = d.dataset.c; p.querySelectorAll('i').forEach(i => i.classList.toggle('on', i === d)); } });
  ov.querySelector('#m_c').onclick = close;
  if (opts.onDelete) ov.querySelector('#m_del').onclick = () => { if (confirm('¿Seguro que quieres eliminarlo?')) { close(); opts.onDelete(); } };
  ov.querySelector('#m_ok').onclick = () => {
    const v = {}; fields.forEach(f => { const el = ov.querySelector('#f_' + f.k); v[f.k] = f.type === 'color' ? el.dataset.v : el.value; });
    if (onOk(v) !== false) close();
  };
  const first = ov.querySelector('input,textarea,select'); if (first) first.focus();
}

/* ========== Acciones (altas y ediciones) ========== */
function addCourse(c) {
  modal(c ? 'Editar clase' : 'Nueva clase', [
    { k: 'name', label: 'Nombre (ej. 2º ESO B)', value: c?.name },
    { k: 'subject', label: 'Asignatura', value: c?.subject },
    { k: 'color', label: 'Color', type: 'color', value: c?.color }
  ], v => {
    if (!v.name.trim()) return false;
    if (c) Object.assign(c, { name: v.name.trim(), subject: v.subject.trim(), color: v.color });
    else {
      const n = norm({ courses: [{ id: uid(), name: v.name.trim(), subject: v.subject.trim(), color: v.color }] }).courses[0];
      S.courses.push(n); ui.courseId = n.id;
    }
    save(); render();
  }, c ? { onDelete: () => { S.courses = S.courses.filter(x => x !== c); S.schedule = S.schedule.filter(s => s.courseId !== c.id); S.events = S.events.filter(e => e.courseId !== c.id); ui.courseId = null; save(); render(); } } : {});
}
function addEval(ev) {
  const c = cur();
  modal(ev ? 'Editar evaluación' : 'Nueva evaluación', [
    { k: 'name', label: 'Nombre', value: ev?.name, ph: '2ª Evaluación' },
    { k: 'weight', label: 'Peso en la nota final', type: 'number', step: '0.1', value: ev?.weight ?? 1 }
  ], v => {
    if (!v.name.trim()) return false;
    const w = Math.max(0.1, +v.weight || 1);
    if (ev) Object.assign(ev, { name: v.name.trim(), weight: w });
    else { const n = { id: uid(), name: v.name.trim(), weight: w }; c.evals.push(n); ui.evalId = n.id; }
    save(); render();
  }, ev && c.evals.length > 1 ? { onDelete: () => { c.acts.filter(a => a.evalId === ev.id).forEach(a => delete c.grades[a.id]); c.acts = c.acts.filter(a => a.evalId !== ev.id); c.evals = c.evals.filter(e => e !== ev); ui.evalId = null; save(); render(); } } : {});
}
function addAct(a) {
  const c = cur();
  modal(a ? 'Editar actividad' : 'Nueva actividad', [
    { k: 'name', label: 'Nombre', value: a?.name, ph: 'Examen tema 3' },
    { k: 'type', label: 'Categoría', type: 'select', value: a?.type || 'Examen', options: TYPES.map(x => ({ v: x, t: x })) },
    { k: 'weight', label: 'Peso dentro de la evaluación', type: 'number', step: '0.1', value: a?.weight ?? 1 },
    { k: 'max', label: 'Nota máxima', type: 'number', value: a?.max ?? 10 },
    { k: 'date', label: 'Fecha', type: 'date', value: a?.date || today() }
  ], v => {
    if (!v.name.trim()) return false;
    const d = { name: v.name.trim(), type: v.type, weight: Math.max(0.1, +v.weight || 1), max: Math.max(1, +v.max || 10), date: v.date };
    if (a) Object.assign(a, d); else c.acts.push(Object.assign({ id: uid(), evalId: ui.evalId }, d));
    save(); render();
  }, a ? { onDelete: () => { c.acts = c.acts.filter(x => x !== a); delete c.grades[a.id]; save(); render(); } } : {});
}
function addStudents() {
  const c = cur();
  modal('Añadir alumnos', [{ k: 'names', label: 'Un alumno por línea (puedes pegar una lista desde Excel)', type: 'textarea', rows: 8, ph: 'Ana García\nLuis Pérez' }], v => {
    const names = v.names.split('\n').map(s => s.split('\t')[0].trim()).filter(Boolean);
    if (!names.length) return false;
    names.forEach(n => c.students.push({ id: uid(), name: n }));
    c.students.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    save(); render();
  });
}
function editStudent(s) {
  const c = cur();
  modal('Editar alumno', [{ k: 'name', label: 'Nombre', value: s.name }], v => {
    if (!v.name.trim()) return false; s.name = v.name.trim(); c.students.sort((a, b) => a.name.localeCompare(b.name, 'es')); save(); render();
  }, { onDelete: () => {
    c.students = c.students.filter(x => x !== s);
    Object.values(c.grades).forEach(g => delete g[s.id]);
    Object.values(c.attendance).forEach(d => delete d[s.id]);
    c.notes = c.notes.filter(n => n.studId !== s.id); ui.studId = null; save(); render();
  } });
}
function addSlot(sl) {
  const opts = S.courses.map(c => ({ v: c.id, t: `${c.name}${c.subject ? ' · ' + c.subject : ''}` }));
  if (!opts.length) return alert('Primero crea una clase.');
  modal(sl ? 'Editar hora' : 'Nueva hora de clase', [
    { k: 'courseId', label: 'Clase', type: 'select', value: sl?.courseId, options: opts },
    { k: 'day', label: 'Día', type: 'select', value: sl?.day ?? 0, options: DAYS.map((d, i) => ({ v: i, t: d })) },
    { k: 'start', label: 'Inicio', type: 'time', value: sl?.start || '08:00' },
    { k: 'end', label: 'Fin', type: 'time', value: sl?.end || '09:00' },
    { k: 'room', label: 'Aula', value: sl?.room }
  ], v => {
    const d = { courseId: v.courseId, day: +v.day, start: v.start, end: v.end, room: v.room.trim() };
    if (sl) Object.assign(sl, d); else S.schedule.push(Object.assign({ id: uid() }, d));
    save(); render();
  }, sl ? { onDelete: () => { S.schedule = S.schedule.filter(x => x !== sl); save(); render(); } } : {});
}
function addEvent(date, ev) {
  modal(ev ? 'Editar evento' : 'Nuevo evento', [
    { k: 'title', label: 'Título', value: ev?.title, ph: 'Examen de fracciones' },
    { k: 'type', label: 'Tipo', type: 'select', value: ev?.type || 'Recordatorio', options: EVTYPES.map(x => ({ v: x, t: x })) },
    { k: 'date', label: 'Fecha', type: 'date', value: ev?.date || date || today() },
    { k: 'courseId', label: 'Clase (opcional)', type: 'select', value: ev?.courseId || '', options: [{ v: '', t: '— Todas —' }].concat(S.courses.map(c => ({ v: c.id, t: c.name }))) }
  ], v => {
    if (!v.title.trim()) return false;
    const d = { title: v.title.trim(), type: v.type, date: v.date, courseId: v.courseId };
    if (ev) Object.assign(ev, d); else S.events.push(Object.assign({ id: uid() }, d));
    save(); render();
  }, ev ? { onDelete: () => { S.events = S.events.filter(x => x !== ev); save(); render(); } } : {});
}
function addDiary(d) {
  const c = cur();
  modal(d ? 'Editar sesión' : 'Nueva sesión de clase', [
    { k: 'date', label: 'Fecha', type: 'date', value: d?.date || today() },
    { k: 'title', label: 'Título / unidad', value: d?.title, ph: 'Tema 4 · Fracciones equivalentes' },
    { k: 'text', label: 'Contenidos, actividades, tareas…', type: 'textarea', rows: 6, value: d?.text },
    { k: 'done', label: 'Estado', type: 'select', value: d?.done ? '1' : '0', options: [{ v: '0', t: 'Pendiente' }, { v: '1', t: 'Impartida' }] }
  ], v => {
    if (!v.title.trim()) return false;
    const n = { date: v.date, title: v.title.trim(), text: v.text.trim(), done: v.done === '1' };
    if (d) Object.assign(d, n); else c.diary.push(Object.assign({ id: uid() }, n));
    save(); render();
  }, d ? { onDelete: () => { c.diary = c.diary.filter(x => x !== d); save(); render(); } } : {});
}
function editRubric(r) {
  const c = cur();
  modal(r ? 'Editar rúbrica' : 'Nueva rúbrica', [
    { k: 'name', label: 'Nombre', value: r?.name, ph: 'Exposición oral' },
    { k: 'crit', label: 'Criterios (uno por línea)', type: 'textarea', rows: 5, value: r ? r.criteria.map(x => x.name).join('\n') : 'Contenido\nExpresión\nPresentación' },
    { k: 'lv', label: 'Niveles (Nombre:puntos, uno por línea)', type: 'textarea', rows: 5, value: r ? r.levels.map(l => `${l.label}:${l.points}`).join('\n') : 'Insuficiente:1\nRegular:2\nBien:3\nExcelente:4' }
  ], v => {
    const crit = v.crit.split('\n').map(s => s.trim()).filter(Boolean);
    const levels = v.lv.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const [l, p] = s.split(':'); return { label: (l || '').trim(), points: +(p || 0) }; }).filter(l => l.label);
    if (!v.name.trim() || !crit.length || levels.length < 2) { alert('Pon un nombre, al menos un criterio y dos niveles.'); return false; }
    const criteria = crit.map((n, i) => ({ id: r?.criteria[i]?.id || uid(), name: n }));
    if (r) Object.assign(r, { name: v.name.trim(), criteria, levels }); else c.rubrics.push({ id: uid(), name: v.name.trim(), criteria, levels });
    save(); render();
  }, r ? { onDelete: () => { c.rubrics = c.rubrics.filter(x => x !== r); delete c.rubricEvals[r.id]; ui.rubId = null; save(); render(); } } : {});
}
function pickRandom() {
  const c = cur(); if (!c || !c.students.length) return;
  const ov = document.createElement('div'); ov.className = 'modal';
  const pick = () => c.students[Math.floor(Math.random() * c.students.length)].name;
  ov.innerHTML = `<div class="box" style="text-align:center"><div class="mut small">Alumno al azar</div><div style="font-size:30px;font-weight:800;margin:18px 0" id="rn">${esc(pick())}</div><div class="row" style="justify-content:center"><button class="btn" id="r_again">Otro</button><button class="btn pri" id="r_close">Cerrar</button></div></div>`;
  document.body.appendChild(ov);
  ov.querySelector('#r_again').onclick = () => { ov.querySelector('#rn').textContent = pick(); };
  ov.querySelector('#r_close').onclick = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
}
function download(name, text, mime) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportCSV(c) {
  const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const head = ['Alumno']; c.evals.forEach(ev => { c.acts.filter(a => a.evalId === ev.id).forEach(a => head.push(`${ev.name} - ${a.name}`)); head.push(`Media ${ev.name}`); }); head.push('Nota final', 'Faltas', 'Retrasos', '% asistencia');
  const rows = c.students.map(s => {
    const r = [s.name];
    c.evals.forEach(ev => { c.acts.filter(a => a.evalId === ev.id).forEach(a => r.push(c.grades[a.id]?.[s.id] ?? '')); r.push(fmt(evalAvg(c, ev, s.id)).replace('–', '')); });
    const ab = absences(c, s.id); r.push(fmt(finalAvg(c, s.id)).replace('–', ''), ab.f, ab.r, ab.pct ?? ''); return r;
  });
  download(`${c.name}.csv`, '﻿' + [head, ...rows].map(r => r.map(q).join(';')).join('\n'), 'text/csv');
}
function demo() {
  const names = ['Ana García', 'Luis Pérez', 'Marta Soler', 'Pau Ferrer', 'Laia Vidal', 'Jordi Roca', 'Nora Gil', 'Hugo Martín', 'Carla Ruiz', 'Marc Puig'].sort((a, b) => a.localeCompare(b, 'es'));
  const e1 = uid(), e2 = uid();
  const c = norm({ courses: [{ id: uid(), name: '2º ESO B', subject: 'Matemáticas', color: COLORS[0], students: names.map(n => ({ id: uid(), name: n })), evals: [{ id: e1, name: '1ª Evaluación', weight: 1 }, { id: e2, name: '2ª Evaluación', weight: 1 }] }] }).courses[0];
  const mk = (ev, name, type, weight, off) => {
    const a = { id: uid(), evalId: ev, name, type, weight, max: 10, date: addDays(today(), off) };
    c.acts.push(a); c.grades[a.id] = {};
    if (off <= 0) c.students.forEach(s => { if (Math.random() > .07) c.grades[a.id][s.id] = String(Math.round((3 + Math.random() * 7) * 10) / 10); });
  };
  mk(e1, 'Examen Tema 1', 'Examen', 3, -60); mk(e1, 'Trabajo de geometría', 'Trabajo', 2, -45); mk(e1, 'Ejercicios en clase', 'Ejercicios', 1, -40); mk(e1, 'Actitud', 'Actitud', 1, -35);
  mk(e2, 'Examen Tema 4', 'Examen', 3, -10); mk(e2, 'Proyecto estadística', 'Proyecto', 2, -3); mk(e2, 'Examen Tema 5', 'Examen', 3, 6);
  for (let i = 1; i <= 8; i++) { const d = addDays(today(), -i); c.attendance[d] = {}; c.students.forEach(s => { const r = Math.random(); c.attendance[d][s.id] = r < .86 ? 'P' : r < .92 ? 'R' : r < .96 ? 'J' : 'F'; }); }
  c.rubrics.push({ id: uid(), name: 'Exposición oral', criteria: [{ id: uid(), name: 'Contenido' }, { id: uid(), name: 'Expresión' }, { id: uid(), name: 'Presentación' }], levels: [{ label: 'Insuficiente', points: 1 }, { label: 'Regular', points: 2 }, { label: 'Bien', points: 3 }, { label: 'Excelente', points: 4 }] });
  c.diary.push({ id: uid(), date: today(), title: 'Tema 5 · Probabilidad', text: 'Experimentos aleatorios y regla de Laplace. Ejercicios 1–6.', done: false });
  S.courses.push(c); ui.courseId = c.id;
  S.schedule.push({ id: uid(), courseId: c.id, day: 0, start: '09:00', end: '10:00', room: 'Aula 12' }, { id: uid(), courseId: c.id, day: 2, start: '11:30', end: '12:30', room: 'Aula 12' });
  S.events.push({ id: uid(), title: 'Reunión de equipo docente', type: 'Reunión', date: addDays(today(), 3), courseId: '' });
  save(); render();
}
