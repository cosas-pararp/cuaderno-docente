'use strict';
/* ========== Importar notas desde Excel / Google Sheets / CSV ========== */
(function () {
  const st = document.createElement('style');
  st.textContent = `.imp-prev{max-height:220px;overflow:auto;border:1px solid var(--line);border-radius:10px;margin-top:10px;font-size:12.5px}
  .imp-prev table{width:100%}.imp-prev th,.imp-prev td{padding:5px 8px;position:static;min-width:0;text-align:left;white-space:nowrap}
  .imp-prev td:first-child,.imp-prev th:first-child{position:static;min-width:0;font-weight:600}
  .imp-ok{color:var(--ok);font-weight:700}.imp-no{color:var(--bad);font-weight:700}
  .imp-box{max-width:560px!important}`;
  document.head.appendChild(st);
})();

const _nk = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
function parseTable(text) {
  text = String(text || '').replace(/^﻿/, '').replace(/\r/g, '');
  const first = text.split('\n').find(l => l.trim()) || '';
  const cnt = ch => (first.match(new RegExp(ch === '\t' ? '\t' : '\\' + ch, 'g')) || []).length;
  const d = cnt('\t') ? '\t' : cnt(';') >= cnt(',') && cnt(';') ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"' && !cell) q = true;
    else if (ch === d) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell); rows.push(row);
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ''));
}
const _skipCol = h => /^(media|promedio|nota final|total|average|calificaci|suma|%)/i.test(h) || /\b(media|promedio)\b/i.test(h);
function analyseImport(rows, maxN) {
  if (rows.length < 2) return null;
  const head = rows[0]; let nameCols = [0];
  if (head.length > 2 && /apell/i.test(head[0]) && /nombre/i.test(head[1])) nameCols = [1, 0];
  else if (head.length > 2 && /nombre/i.test(head[0]) && /apell/i.test(head[1])) nameCols = [0, 1];
  const start = nameCols.length;
  const cols = [];
  for (let j = start; j < head.length; j++) {
    const h = head[j]; if (!h || _skipCol(h)) continue;
    const vals = rows.slice(1).map(r => r[j] ?? '').filter(x => x !== '');
    if (!vals.length) continue;
    cols.push({ j, name: h });
  }
  const studs = [];
  rows.slice(1).forEach(r => {
    let nm = nameCols.map(k => r[k] || '').join(' ').trim();
    if (nameCols.length === 1 && nm.includes(',')) { const [a, b] = nm.split(',').map(x => x.trim()); nm = (b + ' ' + a).trim(); }
    if (!nm || /^(media|promedio|total)/i.test(nm)) return;
    const grades = {}; let bad = 0;
    cols.forEach(cl => {
      const raw = (r[cl.j] ?? '').trim(); if (raw === '') return;
      const v = raw.replace('%', '').replace(',', '.');
      if (v === '' || isNaN(v)) { bad++; return; }
      grades[cl.j] = +v;
    });
    studs.push({ name: nm, grades, bad });
  });
  const allV = studs.flatMap(s => Object.values(s.grades));
  const top = allV.length ? Math.max(...allV) : 0;
  return { cols, studs, top, bad: studs.reduce((a, s) => a + s.bad, 0) };
}
function applyImport(res, opt) {
  const c = cur(), evId = ui.evalId; let nStud = 0, nAct = 0, nGr = 0;
  const colAct = {};
  res.cols.forEach(cl => {
    let a = c.acts.find(x => x.evalId === evId && _nk(x.name) === _nk(cl.name));
    if (!a) {
      a = { id: uid(), evalId: evId, name: cl.name, type: opt.type, weight: 1, max: opt.max, date: today() };
      if (opt.tema) a.temaId = opt.tema;
      c.acts.push(a); nAct++;
    }
    colAct[cl.j] = a; c.grades[a.id] ||= {};
  });
  res.studs.forEach(s => {
    let st = c.students.find(x => _nk(x.name) === _nk(s.name));
    if (!st) { st = { id: uid(), name: s.name }; c.students.push(st); nStud++; }
    Object.entries(s.grades).forEach(([j, v]) => {
      const a = colAct[j], g = c.grades[a.id];
      if (!opt.over && g[st.id] !== undefined && g[st.id] !== '') return;
      g[st.id] = String(Math.round(Math.min(Math.max(v, 0), a.max) * 100) / 100); nGr++;
    });
  });
  save(); render();
  return { nStud, nAct, nGr };
}
function openImport() {
  const c = cur(); if (!c) return;
  if (!ui.evalId || ui.evalId === 'final') ui.evalId = c.evals[0].id;
  const ev = c.evals.find(e => e.id === ui.evalId), ts = temasOf(c, ev.id);
  const ov = document.createElement('div'); ov.className = 'modal';
  ov.innerHTML = `<div class="box imp-box"><h3>Importar notas</h3>
  <p class="mut small">Va a <b>${esc(ev.name)}</b> de <b>${esc(c.name)}</b>. En Excel o Google Sheets selecciona las celdas (la <b>primera fila con los nombres de las actividades</b> y la <b>primera columna con los alumnos</b>), copia con Ctrl+C y pega aquí. También sirve un archivo .csv o .xlsx.</p>
  <textarea id="imp_t" rows="6" placeholder="Alumno\tExamen 1\tTrabajo\nAna García\t7,5\t8\nLuis Pérez\t5\t6,5" style="white-space:pre;font-family:monospace;font-size:13px"></textarea>
  <div class="row" style="margin-top:8px"><input type="file" id="imp_f" accept=".csv,.tsv,.txt,.xlsx,.xls" style="flex:1"></div>
  <div class="row" style="margin-top:6px;gap:12px"><div style="flex:1;min-width:120px"><label>Categoría de las nuevas actividades</label><select id="imp_type">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></div>
  <div style="flex:1;min-width:120px"><label>Nota máxima</label><input id="imp_max" type="number" value="10"></div>
  ${ts.length ? `<div style="flex:1;min-width:120px"><label>Tema</label><select id="imp_tema"><option value="">— Sin tema —</option>${ts.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>` : ''}</div>
  <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-weight:600"><input type="checkbox" id="imp_over" checked style="width:auto"> Sobrescribir notas que ya existen</label>
  <div id="imp_sum" class="small mut" style="margin-top:10px">Pega o elige un archivo para ver la vista previa.</div><div id="imp_prev"></div>
  <div class="row sp" style="margin-top:16px"><span></span><span class="row"><button class="btn" id="imp_c">Cancelar</button><button class="btn pri" id="imp_ok" disabled>Importar</button></span></div></div>`;
  document.body.appendChild(ov);
  const $ = s => ov.querySelector(s); let res = null;
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  $('#imp_c').onclick = close;
  const upd = () => {
    const mx = Math.max(1, +$('#imp_max').value || 10);
    res = analyseImport(parseTable($('#imp_t').value), mx);
    const sum = $('#imp_sum'), prev = $('#imp_prev'), ok = $('#imp_ok');
    if (!res || !res.cols.length || !res.studs.length) { sum.className = 'small mut'; sum.textContent = $('#imp_t').value.trim() ? 'No encuentro alumnos y actividades. Revisa que la primera fila tenga los nombres de las actividades.' : 'Pega o elige un archivo para ver la vista previa.'; prev.innerHTML = ''; ok.disabled = true; res = null; return; }
    const known = res.studs.filter(s => c.students.some(x => _nk(x.name) === _nk(s.name))).length;
    const newA = res.cols.filter(cl => !c.acts.some(x => x.evalId === ev.id && _nk(x.name) === _nk(cl.name))).length;
    sum.className = 'small';
    sum.innerHTML = `<span class="imp-ok">${res.studs.length} alumnos</span> (${known} ya existen, ${res.studs.length - known} nuevos) · <span class="imp-ok">${res.cols.length} actividades</span> (${newA} nuevas)` + (res.bad ? ` · <span class="imp-no">${res.bad} celdas no numéricas ignoradas</span>` : '') + (res.top > mx ? `<br><span class="imp-no">Hay notas mayores que ${mx}: se limitarán a ${mx}. Cambia la “Nota máxima” si las notas son sobre otra escala.</span>` : '');
    prev.innerHTML = `<div class="imp-prev"><table><thead><tr><th>Alumno</th>${res.cols.map(x => `<th>${esc(x.name)}</th>`).join('')}</tr></thead><tbody>${res.studs.slice(0, 8).map(s => `<tr><td>${esc(s.name)}</td>${res.cols.map(x => `<td>${s.grades[x.j] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${res.studs.length > 8 ? `<div class="mut small">… y ${res.studs.length - 8} más</div>` : ''}`;
    ok.disabled = false;
  };
  $('#imp_t').addEventListener('input', upd); $('#imp_max').addEventListener('input', upd);
  $('#imp_f').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      if (/\.xlsx?$/i.test(f.name)) {
        if (!window.XLSX) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('x')); document.head.appendChild(s); });
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        $('#imp_t').value = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: '\t' });
      } else $('#imp_t').value = await f.text();
      upd();
    } catch (err) { $('#imp_sum').className = 'small imp-no'; $('#imp_sum').textContent = 'No he podido leer ese archivo. Abre el Excel, copia las celdas y pégalas en el cuadro.'; }
  });
  $('#imp_ok').onclick = () => {
    if (!res) return;
    const mx = Math.max(1, +$('#imp_max').value || 10);
    const r = applyImport(res, { type: $('#imp_type').value, max: mx, tema: $('#imp_tema') ? $('#imp_tema').value : '', over: $('#imp_over').checked });
    close(); alert(`Importado: ${r.nGr} notas, ${r.nAct} actividades nuevas y ${r.nStud} alumnos nuevos.`);
  };
  $('#imp_t').focus();
}
/* botón en el cuaderno + acción */
const _vcI = viewCuaderno;
viewCuaderno = function () {
  const h = _vcI();
  return ui.evalId === 'final' ? h : h.replace('<button class="btn sm" data-a="csv">CSV</button>', '<button class="btn sm" data-a="csv">CSV</button><button class="btn sm" data-a="importar" title="Importar notas desde Excel o Google Sheets">⬆ Importar</button>');
};
const _toolsClickI = toolsClick;
toolsClick = function (a, d) { if (a === 'importar') { openImport(); return; } _toolsClickI(a, d); };
