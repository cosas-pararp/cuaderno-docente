'use strict';
/* ========== Reutilizar cuadernos de otras clases o cursos ========== */
function reuseStructure(src, dst, opt) {
  const nk = s => _nk(s); let nE = 0, nT = 0, nA = 0, nS = 0, nR = 0;
  if (opt.struct) {
    const emap = {}, tmap = {};
    src.evals.forEach(e => {
      let d = dst.evals.find(x => nk(x.name) === nk(e.name));
      if (!d) { d = { id: uid(), name: e.name, weight: e.weight }; dst.evals.push(d); nE++; }
      emap[e.id] = d;
    });
    (src.temas || []).forEach(t => {
      const de = emap[t.evalId]; if (!de) return;
      const list = (dst.temas ||= []);
      let d = list.find(x => x.evalId === de.id && nk(x.name) === nk(t.name));
      if (!d) { d = { id: uid(), evalId: de.id, name: t.name, weight: t.weight }; list.push(d); nT++; }
      tmap[t.id] = d;
    });
    src.acts.forEach(a => {
      const de = emap[a.evalId]; if (!de) return;
      if (dst.acts.some(x => x.evalId === de.id && nk(x.name) === nk(a.name))) return;
      const n = { id: uid(), evalId: de.id, name: a.name, type: a.type, weight: a.weight, max: a.max, date: opt.keepDates ? a.date : today() };
      if (a.temaId && tmap[a.temaId]) n.temaId = tmap[a.temaId].id;
      dst.acts.push(n); dst.grades[n.id] = {}; nA++;
    });
  }
  if (opt.students) src.students.forEach(s => {
    if (!dst.students.some(x => nk(x.name) === nk(s.name))) { dst.students.push({ id: uid(), name: s.name }); nS++; }
  });
  if (opt.rubrics) (src.rubrics || []).forEach(r => {
    if (!(dst.rubrics ||= []).some(x => nk(x.name) === nk(r.name))) { dst.rubrics.push(Object.assign(JSON.parse(JSON.stringify(r)), { id: uid() })); nR++; }
  });
  return { nE, nT, nA, nS, nR };
}
function openReuse() {
  const cur0 = cur(), others = S.courses.filter(c => !cur0 || c.id !== cur0.id);
  if (!S.courses.length) { alert('Primero crea una clase.'); return; }
  const srcs = S.courses.filter(c => c.id !== cur0?.id).concat(cur0 ? [cur0] : []);
  const label = c => `${c.name}${c.subject ? ' · ' + c.subject : ''} (${c.acts.length} actividades, ${c.students.length} alumnos)`;
  const ov = document.createElement('div'); ov.className = 'modal';
  ov.innerHTML = `<div class="box"><h3>Reutilizar un cuaderno</h3>
  <p class="mut small">Copia la estructura (evaluaciones, temas, actividades con sus pesos) de otra clase o curso, <b>sin las notas</b>. Lo que ya exista con el mismo nombre no se duplica.</p>
  <label>Copiar desde</label><select id="ru_src">${srcs.map(c => `<option value="${c.id}">${esc(label(c))}</option>`).join('')}</select>
  <label>Copiar a</label><select id="ru_dst">${cur0 ? `<option value="cur">Esta clase (${esc(cur0.name)})</option>` : ''}<option value="new">Una clase nueva</option></select>
  <div id="ru_newbox" style="display:none"><label>Nombre de la clase nueva</label><input id="ru_name" placeholder="Ej. 6B"></div>
  <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ru_struct" checked style="width:auto"> Evaluaciones, temas y actividades</label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ru_dates" style="width:auto"> Mantener las fechas de las actividades</label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ru_rub" style="width:auto"> Rúbricas</label>
  <label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="ru_stu" style="width:auto"> Lista de alumnos (sin notas)</label>
  <div class="row sp" style="margin-top:16px"><span></span><span class="row"><button class="btn" id="ru_c">Cancelar</button><button class="btn pri" id="ru_ok">Copiar</button></span></div></div>`;
  document.body.appendChild(ov);
  const $ = s => ov.querySelector(s), close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  $('#ru_c').onclick = close;
  const chk = () => { $('#ru_newbox').style.display = $('#ru_dst').value === 'new' ? 'block' : 'none'; };
  $('#ru_dst').onchange = chk; if (!cur0) { chk(); }
  $('#ru_ok').onclick = () => {
    const src = S.courses.find(c => c.id === $('#ru_src').value); let dst;
    if ($('#ru_dst').value === 'new' || !cur0) {
      const nm = $('#ru_name').value.trim(); if (!nm) { $('#ru_name').focus(); return; }
      dst = norm({ courses: [{ id: uid(), name: nm, subject: src.subject || '', color: src.color }] }).courses[0];
      dst.evals = []; S.courses.push(dst);
    } else dst = cur0;
    if (dst === src && $('#ru_struct').checked && !confirm('Vas a copiar esta clase sobre sí misma: no se añadirá nada que ya exista. ¿Continuar?')) return;
    const r = reuseStructure(src, dst, { struct: $('#ru_struct').checked, keepDates: $('#ru_dates').checked, students: $('#ru_stu').checked, rubrics: $('#ru_rub').checked });
    if (!dst.evals.length) dst.evals.push({ id: uid(), name: '1ª Evaluación', weight: 1 });
    ui.courseId = dst.id; ui.evalId = dst.evals[0].id; save(); close(); render();
    alert(`Copiado a ${dst.name}: ${r.nE} evaluaciones, ${r.nT} temas, ${r.nA} actividades, ${r.nS} alumnos, ${r.nR} rúbricas.`);
  };
}
const _vcR = viewCuaderno;
viewCuaderno = function () {
  let h = _vcR();
  h = h.replace('<button class="btn pri" data-a="addStudents">+ Añadir alumnos</button>', '<div class="row" style="justify-content:center"><button class="btn pri" data-a="addStudents">+ Añadir alumnos</button><button class="btn" data-a="importar">⬆ Importar notas</button><button class="btn" data-a="reutilizar">⧉ Reutilizar otra clase</button></div>');
  return h.replace('<button class="btn sm" data-a="csv">CSV</button>', '<button class="btn sm" data-a="reutilizar" title="Copiar la estructura de otra clase o curso">⧉ Reutilizar</button><button class="btn sm" data-a="csv">CSV</button>');
};
const _toolsClickR = toolsClick;
toolsClick = function (a, d) { if (a === 'reutilizar') { openReuse(); return; } _toolsClickR(a, d); };
