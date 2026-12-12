'use strict';
/* ========== Herramientas y aviso de atención ========== */
ICON.tools = '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>';
let TM = { left: 0, total: 0, id: null }, GR = null, NEED = '';
const tmText = s => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
function tmPaint() {
  const e = $('#tmShow'); if (!e) return;
  e.textContent = tmText(TM.left);
  const b = $('#tmBar'); if (b) b.style.width = TM.total ? (100 - TM.left / TM.total * 100) + '%' : '0%';
  const g = $('#tmGo'); if (g) g.textContent = TM.id ? 'Pausar' : 'Iniciar';
}
function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(t => { const o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = 880; g.gain.value = .15; o.start(a.currentTime + t); o.stop(a.currentTime + t + .22); }); } catch (e) {}
}
function tmTick() {
  TM.left--; if (TM.left <= 0) { TM.left = 0; clearInterval(TM.id); TM.id = null; beep(); }
  tmPaint();
}
function groupsOf(c, size, byCount) {
  const a = c.students.map(s => s.name); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const n = byCount ? Math.max(1, Math.min(size, a.length)) : Math.max(1, Math.ceil(a.length / Math.max(1, size)));
  const out = Array.from({ length: n }, () => []); a.forEach((x, i) => out[i % n].push(x)); return out;
}
const todos = () => (S.settings.todos ||= []);
function viewHerramientas() {
  const c = cur(); if (!c) return needCourse();
  const opts = c.students.map(s => `<option value="${s.id}" ${s.id === NEED ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  return `<div class="wrap"><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr))">
  <div class="card" style="margin:0"><h3>⏱ Temporizador</h3>
    <div class="stat" id="tmShow" style="text-align:center;font-size:54px;font-variant-numeric:tabular-nums">${tmText(TM.left)}</div>
    <div class="bar" style="margin:10px 0 14px"><i id="tmBar" style="background:var(--pri);width:0"></i></div>
    <div class="row" style="justify-content:center">${[1, 5, 10, 15, 30].map(m => `<button class="btn sm" data-a="tmSet" data-m="${m}">${m} min</button>`).join('')}</div>
    <div class="row" style="justify-content:center;margin-top:10px"><input type="number" id="tmCustom" min="1" max="180" placeholder="min" style="width:90px"><button class="btn sm" data-a="tmCustomSet">Fijar</button><button class="btn pri" id="tmGo" data-a="tmGo">${TM.id ? 'Pausar' : 'Iniciar'}</button><button class="btn" data-a="tmReset">Reiniciar</button></div>
    <div class="mut small" style="text-align:center;margin-top:8px">Suena un aviso al terminar.</div></div>
  <div class="card" style="margin:0"><h3>👥 Grupos al azar</h3>
    ${c.students.length ? `<div class="row"><span class="mut">Hacer</span><input type="number" id="gN" min="1" max="30" value="4" style="width:80px"><select id="gMode" style="width:auto"><option value="size">alumnos por grupo</option><option value="count">grupos</option></select><button class="btn pri" data-a="makeGroups">Sortear</button></div>
    ${GR ? `<div style="margin-top:12px;display:grid;gap:8px">${GR.map((g, i) => `<div class="note" style="--c:${COLORS[i % COLORS.length]}"><b>Grupo ${i + 1}</b><div class="small">${g.map(esc).join(' · ')}</div></div>`).join('')}</div>` : ''}` : '<div class="empty">Esta clase no tiene alumnos.</div>'}</div>
  <div class="card" style="margin:0"><h3>🎯 ¿Qué nota necesita?</h3>
    ${c.students.length ? `<label style="margin-top:0">Alumno</label><select id="needS">${opts}</select>
    <div class="row"><div class="grow"><label>Peso de lo que falta (%)</label><input type="number" id="needW" value="40" min="1" max="100"></div><div class="grow"><label>Nota objetivo</label><input type="number" id="needT" value="5" min="0" max="10" step="0.5"></div></div>
    <button class="btn pri" style="margin-top:12px" data-a="needCalc">Calcular</button><div id="needOut" style="margin-top:12px"></div>` : '<div class="empty">Esta clase no tiene alumnos.</div>'}</div>
  <div class="card" style="margin:0"><h3>✅ Tareas pendientes</h3>
    <div class="row"><input type="text" id="todoIn" placeholder="Ej.: corregir exámenes de 2º B" class="grow" style="flex:1"><button class="btn pri" data-a="todoAdd">Añadir</button></div>
    <div class="list" style="margin-top:8px">${todos().map(t => `<div><input type="checkbox" data-a="todoToggle" data-id="${t.id}" ${t.done ? 'checked' : ''}><div class="grow" style="${t.done ? 'text-decoration:line-through;opacity:.55' : ''}">${esc(t.text)}</div><button class="btn sm ico bad" data-a="todoDel" data-id="${t.id}" title="Borrar">✕</button></div>`).join('') || '<div class="empty">Nada pendiente 🎉</div>'}</div></div>
  <div class="card" style="margin:0"><h3>📊 Estadísticas de una actividad</h3>
    ${c.acts.length ? `<select id="statA">${c.acts.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select><button class="btn pri" style="margin-top:12px" data-a="statShow">Ver estadísticas</button><div id="statOut" style="margin-top:12px"></div>` : '<div class="empty">Esta clase no tiene actividades.</div>'}</div>
  </div></div>`;
}
/* ========== Cuentas: la URL del servidor ya viene puesta ========== */
const DEFAULT_URL = 'https://script.google.com/macros/s/AKfycbxBdco0DE7j3psD20Cf8OtqXsn3uQVTd39LZEEABQzl0JjfvXb7naigIFIiVqow_JHZ/exec';
const _viewAjustes = viewAjustes;
viewAjustes = function () {
  return _viewAjustes().replace('<div class="wrap" style="max-width:680px">', '<div class="wrap" style="max-width:680px">' + installCard()).replace(/<p class="mut small">Pega la URL[\s\S]*?<label>URL del backend<\/label><input[^>]*>/,
    `<p class="mut small">Crea tu cuenta con tu correo y una contraseña de 6 caracteres o más. Tus datos se guardarán en la nube y los tendrás en todos tus dispositivos. Cada persona tiene su propia cuenta.</p>
    <details><summary class="mut small" style="cursor:pointer">Avanzado: servidor</summary><label>URL del servidor</label><input type="url" id="cUrl" value="${esc(cfg.url || DEFAULT_URL)}"></details>`);
};
/* ========== Instalar la app ========== */
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (['home', 'ajustes'].includes(ui.view)) render(); });
addEventListener('appinstalled', () => { deferredInstall = null; render(); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function installCard() {
  if (isStandalone()) return '';
  const how = deferredInstall ? '<button class="btn pri" data-a="install">📲 Instalar la app</button>'
    : isIOS() ? '<p class="small">En el iPhone o iPad, abre esta página en <b>Safari</b>, toca el botón <b>Compartir</b> (el cuadrado con la flecha hacia arriba) y elige <b>Añadir a pantalla de inicio</b>.</p>'
    : '<p class="small">En Chrome del móvil: menú <b>⋮</b> → <b>Instalar aplicación</b> (o <b>Añadir a pantalla de inicio</b>). En el ordenador: icono de instalar a la derecha de la barra de direcciones.</p>';
  return `<div class="card"><h3>📲 Instalar en el móvil o el ordenador</h3><p class="mut small">Se abre como una app, a pantalla completa y con su propio icono.</p>${how}</div>`;
}
function installBanner() {
  if (isStandalone() || localStorage.getItem('cd_noinstall')) return '';
  return `<div class="wrap"><div class="card row sp" style="border-color:var(--pri)"><div class="grow"><b>📲 Instala la app</b><div class="mut small">Ábrela como una app desde la pantalla de inicio.</div></div><div class="row">${deferredInstall ? '<button class="btn pri" data-a="install">Instalar</button>' : '<button class="btn pri" data-a="go" data-v="ajustes">Cómo instalar</button>'}<button class="btn" data-a="hideInstall">Ahora no</button></div></div></div>`;
}
const banners = () => installBanner() + loginBanner();
function loginBanner() {
  if (cfg.token || localStorage.getItem('cd_nobanner')) return '';
  return `<div class="wrap"><div class="card row sp" style="border-color:var(--pri)"><div class="grow"><b>☁️ Crea tu cuenta gratis</b><div class="mut small">Guarda tus datos en la nube y úsalos en el móvil y en el ordenador.</div></div><div class="row"><button class="btn pri" data-a="go" data-v="ajustes">Crear cuenta / Entrar</button><button class="btn" data-a="hideBanner">Ahora no</button></div></div></div>`;
}
function attention() {
  const rows = [];
  S.courses.forEach(c => c.students.forEach(s => {
    const f = finalAvg(c, s.id), a = absences(c, s.id), why = [];
    if (f != null && f < 5) why.push(`media ${fmt(f)}`);
    if (a.total >= 5 && a.pct < 85) why.push(`asistencia ${a.pct}%`);
    if (why.length) rows.push({ c, s, why: why.join(' · '), k: f == null ? 5 : f });
  }));
  rows.sort((x, y) => x.k - y.k);
  if (!rows.length) return '';
  return `<div class="wrap"><div class="card"><h3>⚠️ Requieren atención</h3><div class="list">${rows.slice(0, 8).map(r => `<div><span class="av">${esc(initials(r.s.name))}</span><div class="grow"><b>${esc(r.s.name)}</b><div class="mut small">${esc(r.c.name)} · ${esc(r.why)}</div></div><button class="btn sm" data-a="verFicha" data-id="${r.c.id}" data-s="${r.s.id}">Ver</button></div>`).join('')}</div></div></div>`;
}
function toolsClick(a, d) {
  const c = cur();
  switch (a) {
    case 'install': if (deferredInstall) { deferredInstall.prompt(); deferredInstall.userChoice.finally(() => { deferredInstall = null; render(); }); } break;
    case 'hideInstall': localStorage.setItem('cd_noinstall', '1'); render(); break;
    case 'hideBanner': localStorage.setItem('cd_nobanner', '1'); render(); break;
    case 'verFicha': ui.courseId = d.id; localStorage.setItem('cd_course', d.id); ui.studId = d.s; ui.view = 'alumnado'; render(); break;
    case 'todoAdd': { const t = $('#todoIn').value.trim(); if (!t) break; todos().unshift({ id: uid(), text: t, done: false }); save(); render(); break; }
    case 'todoToggle': { const t = todos().find(x => x.id === d.id); if (t) { t.done = !t.done; save(); render(); } break; }
    case 'todoDel': S.settings.todos = todos().filter(x => x.id !== d.id); save(); render(); break;
    case 'statShow': {
      const act = c.acts.find(x => x.id === $('#statA').value), out = $('#statOut');
      const v = c.students.map(s => actScore(c, act, s.id)).filter(x => x != null);
      if (!v.length) { out.innerHTML = '<span class="mut">Todavía no hay notas en esta actividad.</span>'; break; }
      const sus = v.filter(x => x < 5).length, avg = v.reduce((a, b) => a + b, 0) / v.length;
      const bins = [[0, 5, 'Suspenso'], [5, 7, 'Aprobado'], [7, 9, 'Notable'], [9, 10.01, 'Sobresaliente']].map(([a, b, n]) => [n, v.filter(x => x >= a && x < b).length]);
      out.innerHTML = `<div class="row"><span class="pill">Media ${fmt(avg)}</span><span class="pill">Máx ${fmt(Math.max(...v))}</span><span class="pill">Mín ${fmt(Math.min(...v))}</span><span class="pill">Aprobados ${Math.round((v.length - sus) / v.length * 100)}%</span></div>` + bins.map(([n, k]) => `<div class="row" style="margin-top:8px;flex-wrap:nowrap"><span class="small" style="width:100px">${n}</span><div class="bar grow"><i style="width:${k / v.length * 100}%;background:var(--pri)"></i></div><b style="width:24px;text-align:right">${k}</b></div>`).join('') + `<div class="mut small" style="margin-top:8px">${v.length} de ${c.students.length} alumnos con nota.</div>`;
      break;
    }
    case 'tmSet': clearInterval(TM.id); TM.id = null; TM.total = TM.left = +d.m * 60; tmPaint(); break;
    case 'tmCustomSet': { const v = Math.round(+$('#tmCustom').value); if (v > 0 && v <= 180) { clearInterval(TM.id); TM.id = null; TM.total = TM.left = v * 60; tmPaint(); } break; }
    case 'tmGo': if (TM.id) { clearInterval(TM.id); TM.id = null; } else if (TM.left > 0) TM.id = setInterval(tmTick, 1000); tmPaint(); break;
    case 'tmReset': clearInterval(TM.id); TM.id = null; TM.left = TM.total; tmPaint(); break;
    case 'makeGroups': { const n = Math.round(+$('#gN').value); if (n > 0) { GR = groupsOf(c, n, $('#gMode').value === 'count'); render(); } break; }
    case 'needCalc': {
      const sid = $('#needS').value, w = +$('#needW').value / 100, t = +$('#needT').value; NEED = sid;
      const f = finalAvg(c, sid), out = $('#needOut');
      if (f == null) { out.innerHTML = '<span class="mut">Este alumno aún no tiene notas.</span>'; break; }
      const need = (t - f * (1 - w)) / w;
      out.innerHTML = need > 10 ? `<b class="g-b">Aunque saque un 10 no llega a ${t} (máximo posible: ${fmt(f * (1 - w) + 10 * w)}).</b>`
        : need <= 0 ? `<b class="g-ok">Ya llega a ${t} aunque saque un 0.</b>`
        : `Con una media actual de <b>${fmt(f)}</b>, necesita un <b style="font-size:22px">${fmt(need)}</b> en lo que falta para llegar a ${t}.`;
      break;
    }
  }
}
