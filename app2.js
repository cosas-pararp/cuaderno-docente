'use strict';
/* ========== Vistas ========== */
const needCourse = () => `<div class="wrap"><div class="card empty"><p>Primero crea una clase para empezar.</p><div class="row" style="justify-content:center"><button class="btn pri" data-a="newCourse">+ Nueva clase</button><button class="btn" data-a="demo">Cargar datos de ejemplo</button></div></div></div>`;

function agenda(from, to) {
  const out = [];
  S.events.forEach(e => { if (e.date >= from && e.date <= to) out.push({ date: e.date, t: e.title, sub: e.type + (e.courseId ? ' · ' + (S.courses.find(c => c.id === e.courseId)?.name || '') : ''), col: EVCOL[e.type] || '#888' }); });
  S.courses.forEach(c => c.acts.forEach(a => { if (a.date >= from && a.date <= to) out.push({ date: a.date, t: a.name, sub: `${c.name} · ${a.type}`, col: TYPECOL[a.type] || c.color }); }));
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function viewHome() {
  const dow = new Date().getDay() - 1;
  const slots = S.schedule.filter(s => s.day === dow).sort((a, b) => a.start.localeCompare(b.start));
  const students = S.courses.reduce((n, c) => n + c.students.length, 0);
  const next = agenda(today(), addDays(today(), 14)).slice(0, 8);
  return `<div class="wrap">
  <div class="grid" style="margin-bottom:14px;grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">
    <div class="card" style="margin:0"><div class="stat">${S.courses.length}</div><div class="mut">Clases</div></div>
    <div class="card" style="margin:0"><div class="stat">${students}</div><div class="mut">Alumnos</div></div>
    <div class="card" style="margin:0"><div class="stat">${S.courses.reduce((n, c) => n + c.acts.length, 0)}</div><div class="mut">Actividades</div></div>
  </div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));margin-bottom:14px">
    <div class="card" style="margin:0"><h3>Hoy${dow >= 0 && dow < 5 ? ' · ' + DAYS[dow] : ''}</h3>
    ${slots.length ? `<div class="list">${slots.map(s => { const c = S.courses.find(x => x.id === s.courseId); if (!c) return ''; return `<div><span class="pill k" style="--c:${c.color}">${esc(s.start)}–${esc(s.end)}</span><div class="grow"><b>${esc(c.name)}</b> <span class="mut">${esc(c.subject)}${s.room ? ' · ' + esc(s.room) : ''}</span></div><button class="btn sm" data-a="openCourse" data-id="${c.id}" data-v="asistencia">Lista</button><button class="btn sm" data-a="openCourse" data-id="${c.id}" data-v="cuaderno">Cuaderno</button></div>`; }).join('')}</div>`
      : `<div class="empty">${S.schedule.length ? 'Hoy no tienes clases 🎉' : 'Aún no has configurado tu horario.'}</div>`}</div>
    <div class="card" style="margin:0"><h3>Próximos 14 días</h3>
    ${next.length ? `<div class="list">${next.map(e => `<div><span class="pill k" style="--c:${e.col}">${esc(fmtDate(e.date))}</span><div class="grow"><b>${esc(e.t)}</b><div class="mut small">${esc(e.sub)}</div></div></div>`).join('')}</div>` : '<div class="empty">Sin eventos próximos.</div>'}</div>
  </div>
  <div class="row sp" style="margin-bottom:10px"><b>Mis clases</b><span class="row"><button class="btn sm" data-a="demo">Datos de ejemplo</button><button class="btn pri sm" data-a="newCourse">+ Nueva clase</button></span></div>
  ${S.courses.length ? `<div class="grid">${S.courses.map(c => `<div class="card course" style="--c:${c.color}" data-a="openCourse" data-id="${c.id}" data-v="cuaderno"><h3>${esc(c.name)}</h3><div class="mut">${esc(c.subject) || 'Sin asignatura'}</div><div class="row" style="margin-top:10px"><span class="pill">${c.students.length} alumnos</span><span class="pill">Media ${fmt(courseAvg(c))}</span></div></div>`).join('')}</div>` : '<div class="card empty">Aún no hay clases.</div>'}
  </div>`;
}

function viewCuaderno() {
  const c = cur(); if (!c) return needCourse();
  if (!c.students.length) return `<div class="wrap"><div class="card empty"><p>Añade alumnos para empezar a evaluar.</p><button class="btn pri" data-a="addStudents">+ Añadir alumnos</button></div></div>`;
  if (!ui.evalId || (ui.evalId !== 'final' && !c.evals.find(e => e.id === ui.evalId))) ui.evalId = c.evals[0].id;
  const tabs = c.evals.map(e => `<button class="tab ${ui.evalId === e.id ? 'on' : ''}" data-a="evalSel" data-id="${e.id}">${esc(e.name)}</button>`).join('') + `<button class="tab ${ui.evalId === 'final' ? 'on' : ''}" data-a="evalSel" data-id="final">Final</button><button class="tab" data-a="newEval" title="Nueva evaluación">＋</button>`;
  const cc = S.settings.colorCells ? '' : 'nocolor';
  let tool, table;
  if (ui.evalId === 'final') {
    tool = `<span class="mut small">Resumen de todas las evaluaciones, ponderadas por su peso.</span>`;
    table = `<table><thead><tr><th>Alumno</th>${c.evals.map(e => `<th class="avg" data-a="editEvalId" data-id="${e.id}" style="cursor:pointer">${esc(e.name)}<div class="mut small">×${e.weight}</div></th>`).join('')}<th class="avg">Nota final</th><th class="avg">Calificación</th></tr></thead><tbody>${c.students.map(s => { const f = finalAvg(c, s.id); return `<tr class="${cc}"><td data-a="ficha" data-id="${s.id}">${esc(s.name)}</td>${c.evals.map(e => { const v = evalAvg(c, e, s.id); return `<td class="avg ${bgc(v)} ${cls(v)}">${fmt(v)}</td>`; }).join('')}<td class="avg ${bgc(f)} ${cls(f)}">${fmt(f)}</td><td class="avg ${bgc(f)}">${word(f)}</td></tr>`; }).join('')}</tbody></table>`;
  } else {
    const ev = c.evals.find(e => e.id === ui.evalId); const acts = c.acts.filter(a => a.evalId === ev.id);
    tool = `<span class="mut small">${esc(ev.name)} · peso ×${ev.weight} · <a href="#" data-a="editEval" style="color:var(--pri)">editar evaluación</a></span>`;
    const head = acts.map(a => `<th class="act" style="--tc:${TYPECOL[a.type] || '#888'}" data-a="editAct" data-id="${a.id}" title="Editar actividad">${esc(a.name)}<div class="mut small">${esc(a.type)} · ×${a.weight} · /${a.max}</div></th>`).join('');
    const rows = c.students.map(s => `<tr class="${cc}"><td data-a="ficha" data-id="${s.id}" title="Ver ficha">${esc(s.name)}</td>${acts.map(a => `<td class="${tdClass(c, a, s.id)}"><input class="g" inputmode="decimal" data-g="${a.id}|${s.id}" data-col="${a.id}" value="${esc(c.grades[a.id]?.[s.id] ?? '')}"></td>`).join('')}<td class="avg ${bgc(evalAvg(c, ev, s.id))} ${cls(evalAvg(c, ev, s.id))}" data-ea="${s.id}">${fmt(evalAvg(c, ev, s.id))}</td><td class="avg ${bgc(finalAvg(c, s.id))} ${cls(finalAvg(c, s.id))}" data-fa="${s.id}">${fmt(finalAvg(c, s.id))}</td></tr>`).join('');
    table = `<table><thead><tr><th>Alumno</th>${head}<th class="avg">Media ${esc(ev.name)}</th><th class="avg">Nota final</th></tr></thead><tbody>${rows}</tbody></table>${!acts.length ? '<div class="empty">Esta evaluación no tiene actividades. Pulsa “+ Actividad”.</div>' : ''}`;
  }
  return `<div class="wrap"><div class="tabs">${tabs}</div>
  <div class="row sp" style="margin-bottom:10px"><span>${tool}</span><span class="row">${ui.evalId !== 'final' ? '<button class="btn pri sm" data-a="newAct">+ Actividad</button>' : ''}<button class="btn sm" data-a="pick">🎲 Al azar</button><button class="btn sm" data-a="toggleColors">${S.settings.colorCells ? 'Quitar colores' : 'Poner colores'}</button><button class="btn sm" data-a="csv">CSV</button></span></div>
  <div class="tbl">${table}</div></div>`;
}

function viewAsistencia() {
  const c = cur(); if (!c) return needCourse();
  if (!c.students.length) return `<div class="wrap"><div class="card empty">Añade alumnos primero.</div></div>`;
  const day = c.attendance[ui.attDate] || {};
  const cnt = k => c.students.filter(s => day[s.id] === k).length;
  const btn = (s, k, t) => `<button class="${k} ${day[s.id] === k ? 'on' : ''}" data-a="att" data-s="${s.id}" data-k="${k}" title="${t}">${k}</button>`;
  return `<div class="wrap"><div class="card"><div class="row sp"><div class="row"><button class="btn ico" data-a="attPrev">‹</button><input type="date" id="attDate" value="${ui.attDate}" style="width:auto"><button class="btn ico" data-a="attNext">›</button><button class="btn sm" data-a="attToday">Hoy</button></div>
  <div class="row small"><span class="pill">P ${cnt('P')}</span><span class="pill">F ${cnt('F')}</span><span class="pill">R ${cnt('R')}</span><span class="pill">J ${cnt('J')}</span><button class="btn sm" data-a="allP">Todos presentes</button></div></div>
  <p class="mut small">P = presente · F = falta · R = retraso · J = justificada</p>
  <div class="list">${c.students.map(s => { const a = absences(c, s.id); return `<div><span class="av">${esc(initials(s.name))}</span><div class="grow">${esc(s.name)}<div class="mut small">${a.f} faltas · ${a.r} retrasos · ${a.j} justificadas</div></div><div class="att">${btn(s, 'P', 'Presente')}${btn(s, 'F', 'Falta')}${btn(s, 'R', 'Retraso')}${btn(s, 'J', 'Justificada')}</div></div>`; }).join('')}</div></div>
  <div class="card"><h3>Resumen de asistencia</h3><div class="list">${c.students.map(s => { const a = absences(c, s.id); return `<div><div class="grow">${esc(s.name)}</div><div style="width:140px"><div class="bar"><i style="width:${a.pct ?? 0}%;${(a.pct ?? 100) < 80 ? 'background:var(--bad)' : ''}"></i></div></div><b style="width:48px;text-align:right">${a.pct == null ? '–' : a.pct + '%'}</b></div>`; }).join('')}</div><p class="mut small" style="margin-bottom:0">El porcentaje descuenta solo las faltas no justificadas.</p></div></div>`;
}

function viewHorario() {
  const dow = new Date().getDay() - 1;
  const col = d => S.schedule.filter(s => s.day === d).sort((a, b) => a.start.localeCompare(b.start)).map(s => { const c = S.courses.find(x => x.id === s.courseId); if (!c) return ''; return `<div class="slot" style="--c:${c.color}" data-a="editSlot" data-id="${s.id}"><b>${esc(c.name)}</b><div class="small mut">${esc(s.start)}–${esc(s.end)}${s.room ? ' · ' + esc(s.room) : ''}</div></div>`; }).join('');
  return `<div class="wrap"><div class="row sp" style="margin-bottom:14px"><span class="mut">Horario semanal</span><button class="btn pri" data-a="newSlot">+ Añadir hora</button></div>
  <div class="sched">${DAYS.map((d, i) => `<div class="day card ${i === dow ? 'today' : ''}"><h4>${d}</h4>${col(i) || '<div class="empty small">—</div>'}</div>`).join('')}</div></div>`;
}

function viewCalendario() {
  const [y, m] = ui.calMonth.split('-').map(Number);
  const startDow = (new Date(y, m - 1, 1).getDay() + 6) % 7, days = new Date(y, m, 0).getDate();
  const items = d => {
    const a = [];
    S.events.filter(e => e.date === d).forEach(e => a.push({ t: e.title, c: EVCOL[e.type] || '#888', k: 'ev', id: e.id }));
    S.courses.forEach(c => {
      c.acts.filter(x => x.date === d).forEach(x => a.push({ t: `${x.name} · ${c.name}`, c: TYPECOL[x.type] || c.color, k: 'act', id: c.id }));
      c.diary.filter(x => x.date === d).forEach(x => a.push({ t: `📖 ${x.title}`, c: '#2e9e5b', k: 'dia', id: c.id }));
    });
    return a;
  };
  let cells = '';
  for (let i = 0; i < startDow; i++) cells += '<div class="d o"></div>';
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`, it = items(ds);
    cells += `<div class="d ${ds === today() ? 't' : ''}" data-a="day" data-d="${ds}"><span class="n">${d}</span>${it.slice(0, 3).map(x => `<span class="chip" style="--c:${x.c}" data-a="${x.k === 'ev' ? 'editEv' : 'openCourse'}" data-id="${x.id}" data-v="${x.k === 'dia' ? 'diario' : 'cuaderno'}" title="${esc(x.t)}">${esc(x.t)}</span>`).join('')}${it.length > 3 ? `<span class="mut small">+${it.length - 3} más</span>` : ''}</div>`;
  }
  return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><div class="row"><button class="btn ico" data-a="calPrev">‹</button><b style="min-width:150px;text-align:center;font-size:16px">${MONTHS[m - 1]} ${y}</b><button class="btn ico" data-a="calNext">›</button><button class="btn sm" data-a="calToday">Hoy</button></div><button class="btn pri sm" data-a="newEvent">+ Evento</button></div>
  <div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<div class="h">${x}</div>`).join('')}${cells}</div>
  <p class="mut small">Aquí aparecen tus eventos, las fechas de las actividades y las sesiones del diario. Toca un día para añadir un evento.</p></div>`;
}

function viewDiario() {
  const c = cur(); if (!c) return needCourse();
  const list = [...c.diary].sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><span class="mut">Planificación y diario de clase de <b>${esc(c.name)}</b></span><button class="btn pri sm" data-a="newDiary">+ Sesión</button></div>
  ${list.length ? list.map(d => `<div class="card note" style="--c:${d.done ? 'var(--ok)' : 'var(--warn)'};border-radius:var(--r)"><div class="row sp"><div class="row"><span class="pill">${esc(fmtDate(d.date))}</span><b>${esc(d.title)}</b></div><span class="row"><button class="btn sm" data-a="toggleDiary" data-id="${d.id}">${d.done ? '✓ Impartida' : '○ Pendiente'}</button><button class="btn sm" data-a="editDiary" data-id="${d.id}">Editar</button></span></div>${d.text ? `<div style="margin-top:8px" class="mut">${esc(d.text).replace(/\n/g, '<br>')}</div>` : ''}</div>`).join('') : '<div class="card empty">Aún no hay sesiones. Planifica tu primera clase.</div>'}</div>`;
}

function rubScore(r, ans) {
  const maxP = Math.max(...r.levels.map(l => l.points));
  const total = r.criteria.reduce((s, cr) => s + (ans && ans[cr.id] != null ? (r.levels[ans[cr.id]]?.points || 0) : 0), 0);
  const done = ans ? r.criteria.filter(cr => ans[cr.id] != null).length : 0;
  return { score: maxP * r.criteria.length ? total / (maxP * r.criteria.length) * 10 : 0, done, n: r.criteria.length };
}
function viewRubricas() {
  const c = cur(); if (!c) return needCourse();
  const r = c.rubrics.find(x => x.id === ui.rubId);
  if (!r) {
    return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><span class="mut">Rúbricas de <b>${esc(c.name)}</b></span><button class="btn pri sm" data-a="newRub">+ Rúbrica</button></div>
    ${c.rubrics.length ? `<div class="grid">${c.rubrics.map(x => `<div class="card"><h3>${esc(x.name)}</h3><div class="mut small">${x.criteria.length} criterios · ${x.levels.length} niveles</div><div class="row" style="margin-top:12px"><button class="btn pri sm" data-a="evalRub" data-id="${x.id}">Evaluar</button><button class="btn sm" data-a="editRub" data-id="${x.id}">Editar</button></div></div>`).join('')}</div>` : '<div class="card empty">Crea una rúbrica y evalúa a tus alumnos criterio por criterio. La nota se puede enviar al cuaderno automáticamente.</div>'}</div>`;
  }
  if (!c.students.length) return `<div class="wrap"><div class="card empty">Añade alumnos primero.</div></div>`;
  if (!ui.rubStud || !c.students.find(s => s.id === ui.rubStud)) ui.rubStud = c.students[0].id;
  const ans = c.rubricEvals[r.id]?.[ui.rubStud] || {}; const sc = rubScore(r, ans);
  return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><button class="btn sm" data-a="rubBack">← Rúbricas</button><button class="btn sm" data-a="editRub" data-id="${r.id}">Editar rúbrica</button></div>
  <div class="card"><h3>${esc(r.name)}</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><div><label style="margin-top:0">Alumno</label><select id="rubStud">${c.students.map(s => `<option value="${s.id}" ${s.id === ui.rubStud ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
  <div><label style="margin-top:0">Enviar la nota a la actividad</label><select id="rubAct"><option value="">— No enviar —</option>${c.acts.map(a => `<option value="${a.id}" ${a.id === ui.rubAct ? 'selected' : ''}>${esc(a.name)} (${esc(c.evals.find(e => e.id === a.evalId)?.name || '')})</option>`).join('')}</select></div></div></div>
  <div class="card rub">${r.criteria.map(cr => `<div style="margin-bottom:14px"><b>${esc(cr.name)}</b><div class="lv">${r.levels.map((l, i) => `<button class="${ans[cr.id] === i ? 'on' : ''}" data-a="rubLevel" data-crit="${cr.id}" data-i="${i}"><b>${esc(l.label)}</b>${l.points} pts</button>`).join('')}</div></div>`).join('')}
  <div class="row sp"><span class="mut">${sc.done}/${sc.n} criterios valorados</span><span class="stat ${cls(sc.score)}">${fmt(sc.score)}</span></div></div></div>`;
}

function viewAlumnado() {
  const c = cur(); if (!c) return needCourse();
  const s = c.students.find(x => x.id === ui.studId);
  if (s) return viewFicha(c, s);
  const q = ui.q.toLowerCase();
  const list = c.students.filter(x => x.name.toLowerCase().includes(q));
  return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><input type="search" id="q" placeholder="Buscar alumno…" value="${esc(ui.q)}" style="max-width:300px"><button class="btn pri sm" data-a="addStudents">+ Añadir alumnos</button></div>
  ${list.length ? `<div class="card"><div class="list">${list.map(x => { const a = absences(c, x.id), f = finalAvg(c, x.id); return `<div style="cursor:pointer" data-a="ficha" data-id="${x.id}"><span class="av">${esc(initials(x.name))}</span><div class="grow"><b>${esc(x.name)}</b><div class="mut small">${a.pct == null ? 'Sin asistencia registrada' : a.pct + '% asistencia · ' + a.f + ' faltas · ' + a.r + ' retrasos'}</div></div><span class="pill ${''}" style="background:none"><b class="${cls(f)}" style="font-size:16px">${fmt(f)}</b></span></div>`; }).join('')}</div></div>` : '<div class="card empty">No hay alumnos.</div>'}</div>`;
}
function viewFicha(c, s) {
  const a = absences(c, s.id), f = finalAvg(c, s.id);
  const notes = c.notes.filter(n => n.studId === s.id).sort((x, y) => y.date.localeCompare(x.date) || y.id.localeCompare(x.id));
  const KC = { pos: '#2e9e5b', neg: '#d93636', neu: '#607d8b' }, KI = { pos: '👍', neg: '👎', neu: '📝' };
  return `<div class="wrap"><div class="row sp" style="margin-bottom:12px"><button class="btn sm" data-a="fichaBack">← Alumnado</button><span class="row"><button class="btn sm" data-a="toInforme" data-id="${s.id}">Informe</button><button class="btn sm" data-a="editStudent" data-id="${s.id}">Editar</button></span></div>
  <div class="card"><div class="row"><span class="av lg">${esc(initials(s.name))}</span><div class="grow"><h2 style="margin:0">${esc(s.name)}</h2><div class="mut">${esc(c.name)}${c.subject ? ' · ' + esc(c.subject) : ''}</div></div><div style="text-align:right"><div class="stat ${cls(f)}">${fmt(f)}</div><div class="mut small">${word(f) || 'Sin notas'}</div></div></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
   <div class="card" style="margin:0"><h3>Notas</h3>${c.evals.map(ev => { const acts = c.acts.filter(x => x.evalId === ev.id); const ea = evalAvg(c, ev, s.id); return `<div style="margin-bottom:12px"><div class="row sp"><b>${esc(ev.name)}</b><b class="${cls(ea)}">${fmt(ea)}</b></div>${acts.length ? acts.map(x => `<div class="row sp small" style="padding:3px 0"><span><span class="pill k" style="--c:${TYPECOL[x.type] || '#888'}">${esc(x.type)}</span> ${esc(x.name)}</span><span class="${cls(actScore(c, x, s.id))}"><b>${esc(c.grades[x.id]?.[s.id] ?? '–')}</b>/${x.max}</span></div>`).join('') : '<div class="mut small">Sin actividades</div>'}</div>`; }).join('')}</div>
   <div class="card" style="margin:0"><h3>Asistencia</h3><div class="row" style="margin-bottom:8px"><span class="pill">${a.pct == null ? '–' : a.pct + '%'}</span><span class="pill">${a.p} presentes</span><span class="pill">${a.f} faltas</span><span class="pill">${a.r} retrasos</span><span class="pill">${a.j} justificadas</span></div>
   <h3 style="margin-top:16px">Observaciones</h3><div class="seg" style="margin-bottom:8px">${['pos', 'neu', 'neg'].map(k => `<button class="${ui.noteKind === k ? 'on' : ''}" data-a="noteKind" data-k="${k}">${KI[k]}</button>`).join('')}</div>
   <textarea id="noteText" rows="2" placeholder="Participación, incidencias, seguimiento…"></textarea><div style="margin:8px 0 14px"><button class="btn pri sm" data-a="addNote">Guardar observación</button></div>
   ${notes.map(n => `<div class="note" style="--c:${KC[n.kind || 'neu']}"><div class="row sp"><span class="mut small">${KI[n.kind || 'neu']} ${esc(fmtDate(n.date))}</span><button class="btn sm bad" data-a="delNote" data-id="${n.id}">✕</button></div>${esc(n.text).replace(/\n/g, '<br>')}</div>`).join('') || '<div class="mut small">Sin observaciones.</div>'}</div></div></div>`;
}

function viewInformes() {
  const c = cur(); if (!c) return needCourse();
  if (!c.students.length) return `<div class="wrap"><div class="card empty">Añade alumnos primero.</div></div>`;
  const s = c.students.find(x => x.id === ui.repStud);
  const sel = `<select id="repStud" style="max-width:280px"><option value="">Toda la clase</option>${c.students.map(x => `<option value="${x.id}" ${x.id === ui.repStud ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>`;
  let body;
  const date = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  if (s) {
    const a = absences(c, s.id), f = finalAvg(c, s.id);
    const notes = c.notes.filter(n => n.studId === s.id).sort((x, y) => y.date.localeCompare(x.date));
    body = `<div class="card report"><h2>Informe de evaluación</h2><div class="mut">${esc(c.name)}${c.subject ? ' · ' + esc(c.subject) : ''} · ${date}</div><h3 style="margin-top:16px">${esc(s.name)}</h3>
    <table><thead><tr><th>Evaluación</th><th>Actividad</th><th>Nota</th></tr></thead><tbody>${c.evals.map(ev => { const acts = c.acts.filter(x => x.evalId === ev.id); return acts.map((x, i) => `<tr><td>${i === 0 ? '<b>' + esc(ev.name) + '</b>' : ''}</td><td>${esc(x.name)} <span class="mut small">(${esc(x.type)})</span></td><td>${esc(c.grades[x.id]?.[s.id] ?? '–')}/${x.max}</td></tr>`).join('') + `<tr><td></td><td><b>Media ${esc(ev.name)}</b></td><td><b>${fmt(evalAvg(c, ev, s.id))}</b></td></tr>`; }).join('')}</tbody></table>
    <p><b>Nota final: ${fmt(f)}</b> ${f != null ? '· ' + word(f) : ''}</p>
    <p>Asistencia: ${a.pct == null ? 'sin datos' : a.pct + '%'} · ${a.f} faltas · ${a.r} retrasos · ${a.j} justificadas</p>
    ${notes.length ? '<h3>Observaciones</h3>' + notes.map(n => `<p style="margin:4px 0"><span class="mut">${esc(fmtDate(n.date))}:</span> ${esc(n.text)}</p>`).join('') : ''}</div>`;
  } else {
    body = `<div class="card report"><h2>Informe de clase</h2><div class="mut">${esc(c.name)}${c.subject ? ' · ' + esc(c.subject) : ''} · ${date}</div>
    <table style="margin-top:12px"><thead><tr><th>Alumno</th>${c.evals.map(e => `<th>${esc(e.name)}</th>`).join('')}<th>Final</th><th>Calificación</th><th>Asist.</th></tr></thead><tbody>${c.students.map(x => { const f = finalAvg(c, x.id), a = absences(c, x.id); return `<tr><td>${esc(x.name)}</td>${c.evals.map(e => `<td>${fmt(evalAvg(c, e, x.id))}</td>`).join('')}<td><b>${fmt(f)}</b></td><td>${word(f)}</td><td>${a.pct == null ? '–' : a.pct + '%'}</td></tr>`; }).join('')}</tbody></table>
    <p>Media de la clase: <b>${fmt(courseAvg(c))}</b></p></div>`;
  }
  return `<div class="wrap"><div class="row sp noprint" style="margin-bottom:12px"><span class="row"><span class="mut">Informe de</span>${sel}</span><span class="row"><button class="btn pri sm" data-a="print">🖨️ Imprimir / guardar PDF</button><button class="btn sm" data-a="csv">CSV</button></span></div>${body}</div>`;
}

function viewAjustes() {
  const logged = !!cfg.token;
  return `<div class="wrap" style="max-width:680px">
  <div class="card"><h3>☁️ Guardado en la nube</h3>
  ${logged ? `<p>Sesión iniciada como <b>${esc(cfg.email)}</b>. Tus datos se guardan solos en tu hoja de Google y se sincronizan entre todos tus dispositivos.</p><div class="row"><button class="btn pri" data-a="syncNow">Sincronizar ahora</button><button class="btn" data-a="logout">Cerrar sesión</button></div>`
  : `<p class="mut small">Pega la URL de tu backend (la que te da Google Apps Script al implementar, ver README) y entra con tu cuenta.</p>
  <label>URL del backend</label><input type="url" id="cUrl" value="${esc(cfg.url || '')}" placeholder="https://script.google.com/macros/s/.../exec">
  <label>Correo</label><input type="email" id="cEmail" value="${esc(cfg.email || '')}" autocomplete="username">
  <label>Contraseña</label><input type="password" id="cPass" autocomplete="current-password">
  <div class="row" style="margin-top:14px"><button class="btn pri" data-a="login">Iniciar sesión</button><button class="btn" data-a="register">Crear cuenta</button></div><p id="cMsg" class="small" style="color:var(--bad)"></p>`}
  </div>
  <div class="card"><h3>Apariencia</h3><div class="row"><div class="seg">${[['auto', '🌓 Automático'], ['light', '☀️ Claro'], ['dark', '🌙 Oscuro']].map(([v, t]) => `<button class="${(localStorage.getItem('cd_theme') || 'auto') === v ? 'on' : ''}" data-a="theme" data-v="${v}">${t}</button>`).join('')}</div><button class="btn" data-a="toggleColors">${S.settings.colorCells ? 'Quitar colores del cuaderno' : 'Poner colores en el cuaderno'}</button></div></div>
  <div class="card"><h3>Copia de seguridad</h3><div class="row"><button class="btn" data-a="exportJson">Descargar copia (.json)</button><button class="btn" data-a="importJson">Restaurar copia</button></div><input type="file" id="fileIn" accept=".json" hidden></div>
  <div class="card"><h3>Zona de peligro</h3><p class="mut small">Borra todos los datos de este dispositivo. Si tienes la nube activada, se borrarán también en cuanto se sincronice.</p><button class="btn bad" data-a="wipe">Borrar todos los datos</button></div>
  </div>`;
}
