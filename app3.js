'use strict';
/* ========== Render ========== */
const NAV = [['home', 'home', 'Inicio'], ['cuaderno', 'book', 'Cuaderno'], ['asistencia', 'check', 'Asistencia'], ['horario', 'clock', 'Horario'], ['calendario', 'calendar', 'Calendario'], ['diario', 'diary', 'Diario'], ['rubricas', 'rubric', 'Rúbricas'], ['alumnado', 'users', 'Alumnado'], ['informes', 'chart', 'Informes'], ['herramientas', 'tools', 'Herramientas'], ['ajustes', 'gear', 'Ajustes']];
const PRIMARY = ['home', 'cuaderno', 'asistencia', 'alumnado'];
ICON.more = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>';
function hero() {
  const h = new Date().getHours(), c = cur();
  const g = h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  const d = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<div class="wrap"><div class="hero"><div><div class="hello">${g} 👋</div><div class="date">${esc(d)}</div></div><div class="row">${c ? `<button class="btn" data-a="openCourse" data-id="${c.id}" data-v="asistencia">✅ Pasar lista</button><button class="btn" data-a="openCourse" data-id="${c.id}" data-v="cuaderno">📒 Cuaderno</button>` : ''}<button class="btn" data-a="go" data-v="calendario">🗓️ Calendario</button></div></div></div>`;
}
const VIEWS = { home: () => hero() + viewHome() + attention(), herramientas: viewHerramientas, cuaderno: viewCuaderno, asistencia: viewAsistencia, horario: viewHorario, calendario: viewCalendario, diario: viewDiario, rubricas: viewRubricas, alumnado: viewAlumnado, informes: viewInformes, ajustes: viewAjustes };
const WITH_COURSE = ['herramientas', 'cuaderno', 'asistencia', 'diario', 'rubricas', 'alumnado', 'informes'];
function render() {
  const keep = $('#app').scrollTop;
  $('#nav').innerHTML = '<div class="logo"><img src="icon.svg" alt=""><b>Cuaderno<br>Docente</b></div>'
    + NAV.map(([v, i, t]) => `<button class="${ui.view === v ? 'on' : ''} ${PRIMARY.includes(v) ? '' : 'sec'}" data-a="go" data-v="${v}">${ic(i)}<span>${t}</span></button>`).join('')
    + `<button class="morebtn ${PRIMARY.includes(ui.view) ? '' : 'on'}" data-a="more">${ic('more')}<span>Más</span></button><div class="sp"></div>`;
  let mo = $('#more'); if (!mo) { mo = document.createElement('div'); mo.id = 'more'; document.body.appendChild(mo); }
  mo.classList.remove('open');
  mo.innerHTML = NAV.filter(n => !PRIMARY.includes(n[0])).map(([v, i, t]) => `<button class="${ui.view === v ? 'on' : ''}" data-a="go" data-v="${v}">${ic(i)}<span>${t}</span></button>`).join('');
  $('#title').textContent = NAV.find(n => n[0] === ui.view)[2];
  const c = cur();
  $('#courseBar').innerHTML = WITH_COURSE.includes(ui.view) && S.courses.length ? `<select id="courseSel" title="Clase">${S.courses.map(x => `<option value="${x.id}" ${c && x.id === c.id ? 'selected' : ''}>${esc(x.name)}${x.subject ? ' · ' + esc(x.subject) : ''}</option>`).join('')}</select><button class="btn ico" data-a="editCourse" title="Editar clase">✎</button><button class="btn ico" data-a="newCourse" title="Nueva clase">＋</button>` : '';
  $('#app').innerHTML = (VIEWS[ui.view] || viewHome)();
  $('#app').scrollTop = keep;
  setStatus(syncState);
}

/* ========== Eventos ========== */
document.addEventListener('click', async e => {
  if (!e.target.closest('#more,.morebtn')) { const mo = $('#more'); if (mo) mo.classList.remove('open'); }
  const t = e.target.closest('[data-a]'); if (!t) return;
  if (t.tagName === 'A') e.preventDefault();
  if (t.classList.contains('chip')) e.stopPropagation();
  const a = t.dataset.a, c = cur(), d = t.dataset;
  switch (a) {
    case 'more': $('#more').classList.toggle('open'); break;
    case 'go': ui.view = d.v; if (d.v !== 'alumnado') ui.studId = null; if (d.v !== 'rubricas') ui.rubId = null; render(); break;
    case 'openCourse': ui.courseId = d.id; localStorage.setItem('cd_course', d.id); ui.view = d.v || 'cuaderno'; ui.evalId = null; ui.studId = null; ui.rubId = null; render(); break;
    case 'demo': demo(); break;
    case 'newCourse': addCourse(); break;
    case 'editCourse': addCourse(c); break;
    case 'evalSel': ui.evalId = d.id; render(); break;
    case 'newEval': addEval(); break;
    case 'editEval': addEval(c.evals.find(x => x.id === ui.evalId)); break;
    case 'editEvalId': addEval(c.evals.find(x => x.id === d.id)); break;
    case 'newAct': addAct(); break;
    case 'editAct': addAct(c.acts.find(x => x.id === d.id)); break;
    case 'pick': pickRandom(); break;
    case 'toggleColors': S.settings.colorCells = !S.settings.colorCells; save(); render(); break;
    case 'csv': exportCSV(c); break;
    case 'addStudents': addStudents(); break;
    case 'editStudent': editStudent(c.students.find(x => x.id === d.id)); break;
    case 'ficha': ui.studId = d.id; ui.view = 'alumnado'; render(); break;
    case 'fichaBack': ui.studId = null; render(); break;
    case 'toInforme': ui.repStud = d.id; ui.view = 'informes'; render(); break;
    case 'noteKind': ui.noteKind = d.k; { const tx = $('#noteText').value; render(); $('#noteText').value = tx; } break;
    case 'addNote': { const txt = $('#noteText').value.trim(); if (!txt) break; c.notes.push({ id: uid(), studId: ui.studId, date: today(), text: txt, kind: ui.noteKind }); save(); render(); break; }
    case 'delNote': c.notes = c.notes.filter(n => n.id !== d.id); save(); render(); break;
    case 'att': { const dd = c.attendance[ui.attDate] ||= {}; if (dd[d.s] === d.k) delete dd[d.s]; else dd[d.s] = d.k; save(); render(); break; }
    case 'allP': { const dd = c.attendance[ui.attDate] ||= {}; c.students.forEach(s => dd[s.id] = 'P'); save(); render(); break; }
    case 'attPrev': ui.attDate = addDays(ui.attDate, -1); render(); break;
    case 'attNext': ui.attDate = addDays(ui.attDate, 1); render(); break;
    case 'attToday': ui.attDate = today(); render(); break;
    case 'newSlot': addSlot(); break;
    case 'editSlot': addSlot(S.schedule.find(x => x.id === d.id)); break;
    case 'calPrev': case 'calNext': { let [y, m] = ui.calMonth.split('-').map(Number); m += a === 'calNext' ? 1 : -1; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } ui.calMonth = `${y}-${pad(m)}`; render(); break; }
    case 'calToday': ui.calMonth = today().slice(0, 7); render(); break;
    case 'newEvent': addEvent(); break;
    case 'day': addEvent(d.d); break;
    case 'editEv': addEvent(null, S.events.find(x => x.id === d.id)); break;
    case 'newDiary': addDiary(); break;
    case 'editDiary': addDiary(c.diary.find(x => x.id === d.id)); break;
    case 'toggleDiary': { const x = c.diary.find(y => y.id === d.id); x.done = !x.done; save(); render(); break; }
    case 'newRub': editRubric(); break;
    case 'editRub': editRubric(c.rubrics.find(x => x.id === d.id)); break;
    case 'evalRub': ui.rubId = d.id; render(); break;
    case 'rubBack': ui.rubId = null; render(); break;
    case 'rubLevel': {
      const r = c.rubrics.find(x => x.id === ui.rubId); const ev = (c.rubricEvals[r.id] ||= {}); const an = (ev[ui.rubStud] ||= {});
      if (an[d.crit] === +d.i) delete an[d.crit]; else an[d.crit] = +d.i;
      const sc = rubScore(r, an);
      if (ui.rubAct) { const act = c.acts.find(x => x.id === ui.rubAct); if (act) { const g = (c.grades[act.id] ||= {}); if (sc.done === sc.n) g[ui.rubStud] = String(Math.round(sc.score / 10 * act.max * 100) / 100); else delete g[ui.rubStud]; } }
      save(); render(); break;
    }
    case 'print': window.print(); break;
    case 'theme': localStorage.setItem('cd_theme', d.v); applyTheme(); render(); break;
    case 'themeToggle': localStorage.setItem('cd_theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); if (ui.view === 'ajustes') render(); break;
    case 'exportJson': download(`cuaderno-docente-${today()}.json`, JSON.stringify(S), 'application/json'); break;
    case 'importJson': $('#fileIn').click(); break;
    case 'syncNow': await syncNow(); render(); break;
    case 'logout': cfg.token = ''; saveCfg(); setStatus(''); render(); break;
    case 'login': case 'register': await auth(a); break;
    case 'wipe': if (confirm('Se borrarán TODOS tus datos. ¿Continuar?') && confirm('Última confirmación: esto no se puede deshacer.')) { S = norm(); ui.courseId = null; save(); ui.view = 'home'; render(); } break;
    default: toolsClick(a, d);
  }
});
document.addEventListener('change', e => {
  const t = e.target, c = cur();
  if (t.dataset.g) {
    const [aid, sid] = t.dataset.g.split('|'); const act = c.acts.find(x => x.id === aid);
    let v = t.value.trim().replace(',', '.');
    if (v !== '' && isNaN(v)) { t.value = c.grades[aid]?.[sid] ?? ''; return; }
    if (v !== '' && +v > act.max) v = String(act.max);
    if (v !== '' && +v < 0) v = '0';
    (c.grades[aid] ||= {})[sid] = v; t.value = v;
    if (v === '') delete c.grades[aid][sid];
    save();
    const td = t.closest('td'); td.className = tdClass(c, act, sid);
    const ev = c.evals.find(x => x.id === act.evalId);
    const ea = document.querySelector(`[data-ea="${sid}"]`), fa = document.querySelector(`[data-fa="${sid}"]`);
    const e1 = evalAvg(c, ev, sid), f1 = finalAvg(c, sid);
    ea.textContent = fmt(e1); ea.className = `avg ${bgc(e1)} ${cls(e1)}`; fa.textContent = fmt(f1); fa.className = `avg ${bgc(f1)} ${cls(f1)}`;
  } else if (t.id === 'courseSel') { ui.courseId = t.value; localStorage.setItem('cd_course', t.value); ui.evalId = null; ui.studId = null; ui.rubId = null; render(); }
  else if (t.id === 'attDate') { ui.attDate = t.value || today(); render(); }
  else if (t.id === 'repStud') { ui.repStud = t.value; render(); }
  else if (t.id === 'rubStud') { ui.rubStud = t.value; render(); }
  else if (t.id === 'rubAct') { ui.rubAct = t.value; }
  else if (t.id === 'fileIn') {
    const f = t.files[0]; if (!f) return;
    f.text().then(txt => { try { const d = JSON.parse(txt); if (!Array.isArray(d.courses)) throw 0; if (!confirm('Esto reemplazará los datos actuales. ¿Continuar?')) return; S = norm(d); ui.courseId = null; save(); render(); } catch (err) { alert('El archivo no es una copia válida.'); } });
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; const p = e.target.selectionStart; render(); const q = $('#q'); q.focus(); q.setSelectionRange(p, p); }
});
document.addEventListener('focusin', e => { if (e.target.classList?.contains('g')) e.target.select(); });
document.addEventListener('keydown', e => {
  const t = e.target;
  if (!t.classList?.contains('g') || !['Enter', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const all = [...document.querySelectorAll(`input.g[data-col="${t.dataset.col}"]`)];
  const i = all.indexOf(t) + (e.key === 'ArrowUp' ? -1 : 1);
  t.blur(); if (all[i]) all[i].focus();
});
async function auth(action) {
  const url = $('#cUrl').value.trim(), email = $('#cEmail').value.trim().toLowerCase(), pass = $('#cPass').value, msg = $('#cMsg');
  if (!url || !email || !pass) { msg.textContent = 'Rellena la URL, el correo y la contraseña.'; return; }
  msg.style.color = 'var(--mut)'; msg.textContent = 'Conectando…';
  try {
    cfg = { url, email, token: '' };
    const r = await api({ action, email, password: pass });
    if (!r.ok) throw new Error(r.error);
    cfg.token = r.token; saveCfg();
    await syncNow(); render();
  } catch (e) { msg.style.color = 'var(--bad)'; msg.textContent = 'Error: ' + e.message; }
}

/* ========== Inicio ========== */
function applyTheme() {
  const t = localStorage.getItem('cd_theme') || 'auto';
  const dark = t === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches : t === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0a1220' : '#0d2b4e';
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
render(); setStatus(''); syncNow();
