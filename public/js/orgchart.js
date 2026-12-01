// ══════════════════════════════════════════════════════════════
// ORG CHART — HR module
// Who reports to whom. The chart is made of BOXES (job slots); a person sits
// in a box, or the box is vacant. Lines run box → box, so a leaver's box
// stays on the chart, just empty.
//
// Everyone sees it read-only. ADMIN gets: "+ Add box", click a box to edit,
// a small "+" under each box to add someone reporting to it, and a list of
// active staff not on the chart yet. (The API refuses edits from anyone
// else — hiding the buttons is only for tidiness.)
//
// Display only: nothing here changes what anyone can see in the app.
// Depends on: $, esc, msg, toast, isAdmin, matchesFilter, coBadge (shared.js)
// ══════════════════════════════════════════════════════════════

let OC_POSITIONS = [];   // flat list of boxes from the API (each has parentId)
let OC_UNPLACED  = [];   // active people with no box (admin to-do list)
let OC_DEPTS     = [];   // department names, for the editor dropdown
let OC_EDIT_ID   = null; // box open in the editor (null = adding a new one)
let OC_VIEW      = localStorage.getItem('pop-os-orgchart-view') || 'chart';
// What's being dragged — one of two shapes:
//   a box:    { id, oldParent, banned: Set of box ids it can't drop on }
//   a person: { personId }   (a name from the "not on the chart yet" strip)
let OC_DRAG      = null;
const OC_TOP_TIP = 'Tip: drag a box onto another box to change who it reports to.';

const ocTxt = s => esc(s ?? '');   // esc() turns null into the text "null"

// ── Tree connector lines ─────────────────────────────────────
// Classic CSS org chart: every box is an <li>; each <li> draws the
// horizontal line above itself with ::before (left half) and ::after (right
// half), and each nested <ul> draws the short vertical drop from its parent
// with ::before. First / last / only children trim the ends so the lines
// meet neatly. Plain CSS (not Tailwind) because it needs pseudo-elements;
// the colour comes from the theme so it follows day / night.
(function injectOrgChartCss() {
  const c = `color-mix(in srgb, ${window._theme?.muted || '#98a2b3'} 45%, transparent)`;
  const s = document.createElement('style');
  s.textContent = `
    .oc-tree ul { position: relative; display: flex; justify-content: center; padding-top: 20px; margin: 0; }
    .oc-tree > ul { padding-top: 0; }
    .oc-tree li { list-style: none; position: relative; padding: 20px 6px 0; display: flex; flex-direction: column; align-items: center; }
    .oc-tree li::before, .oc-tree li::after {
      content: ''; position: absolute; top: 0; right: 50%; width: 50%; height: 20px; border-top: 1.5px solid ${c};
    }
    .oc-tree li::after { right: auto; left: 50%; border-left: 1.5px solid ${c}; }
    .oc-tree li:only-child::before, .oc-tree li:only-child::after { display: none; }
    .oc-tree li:only-child { padding-top: 0; }
    .oc-tree li:first-child::before, .oc-tree li:last-child::after { border: 0 none; }
    .oc-tree li:last-child::before { border-right: 1.5px solid ${c}; border-radius: 0 8px 0 0; }
    .oc-tree li:first-child::after { border-radius: 8px 0 0 0; }
    .oc-tree ul ul::before {
      content: ''; position: absolute; top: 0; left: 50%; height: 20px; border-left: 1.5px solid ${c};
    }
    /* Drag and drop (admin): the box being dragged fades; a valid target
       under the pointer gets an accent outline. */
    .oc-dragging { opacity: .4; }
    .oc-drop-ok  { outline: 2px solid ${window._theme?.accent || '#465fff'}; outline-offset: 3px; }
  `;
  document.head.appendChild(s);
})();

// ── load + build ─────────────────────────────────────────────

async function loadOrgChart() {
  const data = await fetch('/api/org-chart').then(r => r.json()).catch(() => null);
  if (!data || data.statusCode) {
    $('oc-body').innerHTML = '<div class="text-muted text-sm text-center py-10">Could not load the org chart.</div>';
    return;
  }
  OC_POSITIONS = data.positions || [];
  OC_UNPLACED  = data.unplaced  || [];

  if (isAdmin() && !OC_DEPTS.length) {
    const d = await fetch('/api/departments').then(r => r.json()).catch(() => []);
    OC_DEPTS = Array.isArray(d) ? d.map(x => x.name) : [];
  }
  $('oc-add-btn').classList.toggle('hidden', !isAdmin());
  renderOrgChart();
}

// Turn the flat list into a tree: { ...box, children: [...] }, children in
// left-to-right order. A box whose parent is missing is treated as a root,
// so a bad row can never make part of the chart disappear.
function ocTree() {
  const byId = new Map(OC_POSITIONS.map(p => [p.id, { ...p, children: [] }]));
  const roots = [];
  for (const n of byId.values()) {
    const parent = n.parentId && byId.get(n.parentId);
    (parent ? parent.children : roots).push(n);
  }
  const order = (a, b) => (a.sortOrder - b.sortOrder) || a.createdAt.localeCompare(b.createdAt);
  const sortDeep = list => { list.sort(order); list.forEach(n => sortDeep(n.children)); };
  sortDeep(roots);
  return roots;
}

// ── render ───────────────────────────────────────────────────

function renderOrgChart() {
  renderOcStats();
  renderOcUnplaced();
  // View switch highlight
  for (const v of ['chart', 'list']) {
    $('oc-view-' + v).className = `px-3 py-1.5 cursor-pointer ${v === 'list' ? 'border-l border-line ' : ''}` +
      (OC_VIEW === v ? 'bg-accent text-bg' : 'text-muted hover:text-ink');
  }

  // Admin: a strip above the chart. Normally a tip; while dragging it
  // becomes the "drop here = top of chart (no manager)" target. Shown on
  // an empty chart too, so the first person can be dragged straight in.
  const topZone = isAdmin() ? `
    <div id="oc-top-drop" ${ocDropAttrs('TOP')}
      class="mb-4 px-4 py-2 rounded-lg border border-dashed border-line text-xs text-muted text-center">
      ${OC_TOP_TIP}
    </div>` : '';

  const roots = ocTree();
  if (!roots.length) {
    $('oc-body').innerHTML = topZone + `<div class="text-muted text-sm text-center py-10">${
      isAdmin()
        ? 'No boxes yet. Start with <b class="text-ink">+ Add box</b>, or drag the person at the top onto the strip above, then add the people who report to them.'
        : 'The org chart hasn\'t been set up yet.'}</div>`;
    return;
  }

  $('oc-body').innerHTML = topZone + (OC_VIEW === 'list'
    ? `<div class="space-y-1">${roots.map(n => ocListRow(n, 0)).join('')}</div>`
    // overflow-x-auto: a wide chart scrolls sideways instead of squashing.
    // min-w-max on the inner box keeps the branches from wrapping.
    : `<div class="overflow-x-auto pb-2"><div class="oc-tree min-w-max mx-auto w-fit"><ul>${roots.map(ocLi).join('')}</ul></div></div>`);
}

function renderOcStats() {
  const filled = OC_POSITIONS.filter(p => p.personId).length;
  const vacant = OC_POSITIONS.length - filled;
  const part = (n, label) => `<span class="text-ink font-semibold">${n}</span><span class="text-muted"> ${label}</span>`;
  const parts = [
    part(OC_POSITIONS.length, OC_POSITIONS.length === 1 ? 'box' : 'boxes'),
    part(filled, 'filled'),
    part(vacant, 'vacant'),
  ];
  if (isAdmin() && OC_UNPLACED.length) parts.push(`<span class="text-warm font-semibold">${OC_UNPLACED.length}</span><span class="text-muted"> not on chart</span>`);
  $('oc-stats').innerHTML = parts.join(' <span class="text-line mx-2">·</span> ');
}

// Admin to-do: active staff with no box. Click a name → new box, pre-filled.
function renderOcUnplaced() {
  const el = $('oc-unplaced');
  if (!isAdmin() || !OC_UNPLACED.length) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.innerHTML = `
    <div class="bg-panel border border-warm/40 rounded-xl px-5 py-3">
      <p class="text-xs text-muted mb-2">
        <b class="text-ink">${OC_UNPLACED.length} active ${OC_UNPLACED.length === 1 ? 'person isn\'t' : 'people aren\'t'} on the chart yet.</b>
        Drag a name onto a box (a vacant box: they fill it; a filled box: they report to it), or click a name to set up their box by hand.
      </p>
      <div class="flex flex-wrap gap-1.5">
        ${OC_UNPLACED.map(p => `
          <button onclick="openBoxModal(null, { personId: '${p.id}' })"
            draggable="true" ondragstart="ocPersonDragStart(event,'${p.id}')" ondragend="ocDragEnd()"
            class="text-xs px-2.5 py-1 rounded-lg bg-panel2 border border-line hover:border-accent/50 hover:text-ink text-muted cursor-grab">
            ${ocTxt(p.name)}<span class="opacity-60"> · ${ocTxt(p.role)}</span>
          </button>`).join('')}
      </div>
    </div>`;
}

// The company a box belongs to: the person's company if filled, else the
// box's own. Used for the badge and for dimming under the company filter.
const ocCompany = n => n.person?.company ?? n.company ?? null;

// One box in Chart view.
function ocBox(n) {
  const admin  = isAdmin();
  const p      = n.person;
  const dim    = !matchesFilter(ocCompany(n));
  const left   = p && p.status !== 'ACTIVE';   // resigned etc. — admin should vacate the box
  const dept   = n.department || p?.department;
  return `
    <div ${admin ? `onclick="openBoxModal('${n.id}')" ${ocDragAttrs(n.id)}` : ''}
      class="relative w-48 text-center rounded-xl px-3 py-2.5 bg-panel shadow-sm transition-colors
             ${p ? 'border border-line' : 'border-2 border-dashed border-line'}
             ${admin ? 'cursor-pointer hover:border-accent/60' : ''}
             ${dim ? 'opacity-35' : ''}">
      <div class="text-sm font-semibold leading-tight ${p ? 'text-ink' : 'text-muted italic'}">${p ? ocTxt(p.name) : 'Vacant'}</div>
      <div class="text-xs text-muted leading-snug mt-0.5">${ocTxt(n.title)}</div>
      <div class="mt-1 flex flex-wrap justify-center gap-1 empty:hidden">${[
        dept ? `<span class="badge bg-panel2 text-muted">${ocTxt(dept)}</span>` : '',
        coBadge(ocCompany(n)).replace(' ml-1', ''),
        left ? `<span class="badge bg-warm/15 text-warm">${ocTxt(p.status.replace('_', ' ').toLowerCase())}</span>` : '',
      ].join('')}</div>
      ${admin ? `
        <button title="Add someone reporting to this box"
          onclick="event.stopPropagation(); openBoxModal(null, { parentId: '${n.id}' })"
          class="absolute -bottom-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-panel border border-line
                 text-muted hover:text-accent hover:border-accent/60 text-sm leading-none cursor-pointer z-10">+</button>` : ''}
    </div>`;
}

function ocLi(n) {
  return `<li>${ocBox(n)}${n.children.length ? `<ul>${n.children.map(ocLi).join('')}</ul>` : ''}</li>`;
}

// One row in List view — an indented outline. Easier on a phone, and easier
// to scan when the chart gets wide.
function ocListRow(n, depth) {
  const p = n.person;
  const dim = !matchesFilter(ocCompany(n));
  const reports = n.children.length;
  return `
    <div ${isAdmin() ? `onclick="openBoxModal('${n.id}')" ${ocDragAttrs(n.id)}` : ''}
      class="flex flex-wrap items-center gap-x-2 gap-y-0.5 py-1.5 pr-2 rounded-lg ${isAdmin() ? 'cursor-pointer hover:bg-panel2' : ''} ${dim ? 'opacity-35' : ''}"
      style="padding-left:${0.5 + depth * 1.5}rem">
      <span class="text-muted">${depth ? '└' : '•'}</span>
      <span class="text-sm font-semibold ${p ? 'text-ink' : 'text-muted italic'}">${p ? ocTxt(p.name) : 'Vacant'}</span>
      <span class="text-xs text-muted">${ocTxt(n.title)}</span>
      ${coBadge(ocCompany(n))}
      ${p && p.status !== 'ACTIVE' ? `<span class="badge bg-warm/15 text-warm">${ocTxt(p.status.replace('_', ' ').toLowerCase())}</span>` : ''}
      ${reports ? `<span class="text-[11px] text-muted">· ${reports} report${reports === 1 ? '' : 's'}</span>` : ''}
    </div>
    ${n.children.map(c => ocListRow(c, depth + 1)).join('')}`;
}

function setOcView(v) {
  OC_VIEW = v;
  localStorage.setItem('pop-os-orgchart-view', v);
  renderOrgChart();
}

// ── drag and drop (admin) ────────────────────────────────────
// Drag a box onto another box → it now reports to that box. Drop it on the
// strip above the chart → top of chart, no manager. Uses the browser's own
// drag-and-drop (no library); it saves through the same PATCH as the
// editor, so the loop check, audit log and timeline entry all still apply.
// Phones/tablets don't support this kind of drag — the editor still works there.

// A box being dragged: draggable + start/end. A box is also a drop target.
function ocDragAttrs(id) {
  return `draggable="true" ondragstart="ocDragStart(event,'${id}')" ondragend="ocDragEnd()" ${ocDropAttrs(id)}`;
}
function ocDropAttrs(id) {
  return `ondragover="ocDragOver(event,'${id}')" ondragleave="ocDragLeave(event)" ondrop="ocDrop(event,'${id}')"`;
}

function ocDragStart(e, id) {
  const box = OC_POSITIONS.find(p => p.id === id);
  // Its own subtree is off limits — dropping onto it would make a loop.
  OC_DRAG = { id, oldParent: box?.parentId ?? null, banned: ocDescendantIds(id) };
  e.dataTransfer.setData('text/plain', id);   // Firefox won't start a drag without data
  e.dataTransfer.effectAllowed = 'move';
  e.currentTarget.classList.add('oc-dragging');
  const top = $('oc-top-drop');
  if (top) {
    top.textContent = OC_DRAG.oldParent
      ? 'Drop here to put it at the top of the chart (no manager)'
      : 'This box is already at the top';
    top.classList.add('text-ink');
  }
}

// Dragging a name from the "not on the chart yet" strip.
function ocPersonDragStart(e, personId) {
  OC_DRAG = { personId };
  e.dataTransfer.setData('text/plain', personId);
  e.dataTransfer.effectAllowed = 'copy';
  e.currentTarget.classList.add('oc-dragging');
  const top = $('oc-top-drop');
  if (top) {
    top.textContent = 'Drop here to add them at the top of the chart (no manager)';
    top.classList.add('text-ink');
  }
}

function ocDragEnd() {
  document.querySelectorAll('.oc-dragging, .oc-drop-ok').forEach(el => el.classList.remove('oc-dragging', 'oc-drop-ok'));
  const top = $('oc-top-drop');
  if (top) {
    top.textContent = OC_TOP_TIP;
    top.classList.remove('text-ink');
  }
  OC_DRAG = null;
}

// Would dropping here change anything (and be allowed)?
function ocCanDrop(targetId) {
  if (!OC_DRAG) return false;
  if (OC_DRAG.personId) return true;   // a person can go on any box, or the top strip
  if (targetId === 'TOP') return OC_DRAG.oldParent !== null;
  return !OC_DRAG.banned.has(targetId) && targetId !== OC_DRAG.oldParent;
}

// The browser only allows a drop where dragover calls preventDefault().
function ocDragOver(e, targetId) {
  if (!ocCanDrop(targetId)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = OC_DRAG.personId ? 'copy' : 'move';
  e.currentTarget.classList.add('oc-drop-ok');
}

// dragleave also fires when moving over the box's own text — ignore those.
function ocDragLeave(e) {
  if (e.currentTarget.contains(e.relatedTarget)) return;
  e.currentTarget.classList.remove('oc-drop-ok');
}

async function ocDrop(e, targetId) {
  e.preventDefault();
  const drag = OC_DRAG;
  if (!ocCanDrop(targetId)) return ocDragEnd();
  ocDragEnd();
  if (drag.personId) return ocPlacePerson(drag.personId, targetId === 'TOP' ? null : targetId);
  await ocSetParent(drag.id, targetId === 'TOP' ? null : targetId, drag.oldParent);
}

// A person dropped onto the chart:
//   • on a VACANT box → they sit in it (fills the vacancy)
//   • on a FILLED box → a new box for them, reporting to that box
//   • on the top strip (targetId null) → a new box at the top
// A new box takes title / department / company from their People record —
// click it afterwards to adjust.
async function ocPlacePerson(personId, targetId) {
  const person = OC_UNPLACED.find(p => p.id === personId);
  const target = targetId ? OC_POSITIONS.find(p => p.id === targetId) : null;
  if (!person) return;
  const json = { 'Content-Type': 'application/json' };

  const fillsVacancy = target && !target.personId;
  const res = fillsVacancy
    ? await fetch(`/api/org-chart/${target.id}`, {
        method: 'PATCH', headers: json, body: JSON.stringify({ personId }),
      })
    : await fetch('/api/org-chart', {
        method: 'POST', headers: json,
        body: JSON.stringify({
          title:      person.role || 'Staff',
          department: person.department || null,
          company:    person.company || null,
          personId,
          parentId:   targetId,
        }),
      });
  if (!res.ok) return toast(esc(await ocError(res)), 'err');
  const saved = await res.json();

  const name = `<b>${ocTxt(person.name)}</b>`;
  const text = fillsVacancy
    ? `${name} now fills the vacant <b>${ocTxt(target.title)}</b> box.`
    : target
      ? `${name} added, reporting to <b>${ocTxt(target.person.name)} (${ocTxt(target.title)})</b>.`
      : `${name} added at the top of the chart.`;
  // Undo: empty the box again, or delete the box that was just made.
  const undo = fillsVacancy ? `ocUndoPlace('${target.id}', 'vacate', this)` : `ocUndoPlace('${saved.id}', 'delete', this)`;
  toast(`${text} <button onclick="${undo}" class="ml-1 underline text-accent cursor-pointer">Undo</button>`, 'ok', 8000);
  await loadOrgChart();
}

async function ocUndoPlace(boxId, how, btn) {
  btn?.closest('div.pointer-events-auto')?.remove();   // close the toast
  const res = how === 'vacate'
    ? await fetch(`/api/org-chart/${boxId}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ personId: null }),
      })
    : await fetch(`/api/org-chart/${boxId}`, { method: 'DELETE' });
  if (!res.ok) return toast(esc(await ocError(res)), 'err');
  toast('Undone.', 'ok', 4000);
  await loadOrgChart();
}

// Save the new manager, then offer Undo (which is the same call, back again).
async function ocSetParent(id, newParent, oldParent, isUndo = false) {
  const res = await fetch(`/api/org-chart/${id}`, {
    method:  'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ parentId: newParent }),
  });
  if (!res.ok) return toast(esc(await ocError(res)), 'err');

  const label = bid => {
    const b = OC_POSITIONS.find(p => p.id === bid);
    return b ? `${b.person ? b.person.name : 'Vacant'} (${b.title})` : '';
  };
  const what = `<b>${ocTxt(label(id))}</b>`;
  const where = newParent ? `now reports to <b>${ocTxt(label(newParent))}</b>` : 'is now at the top of the chart';
  const undo = isUndo ? '' :
    ` <button onclick="ocSetParent('${id}', ${oldParent ? `'${oldParent}'` : 'null'}, null, true); this.closest('div.pointer-events-auto')?.remove()"
        class="ml-1 underline text-accent cursor-pointer">Undo</button>`;
  toast(`${what} ${where}.${undo}`, 'ok', 8000);
  await loadOrgChart();
}

// ── editor (admin) ───────────────────────────────────────────

// id = box to edit, or null to add one. preset = { parentId?, personId? }.
function openBoxModal(id, preset = {}) {
  if (!isAdmin()) return;
  OC_EDIT_ID = id;
  const box = id ? OC_POSITIONS.find(p => p.id === id) : null;
  const personId = box ? box.personId : (preset.personId || null);
  const prePerson = !box && personId ? OC_UNPLACED.find(p => p.id === personId) : null;

  $('oc-modal-title').textContent = box ? 'Edit box' : 'Add a box';
  $('oc-f-title').value = box?.title ?? prePerson?.role ?? '';

  // Who sits here: vacant, the current person, or anyone not yet placed.
  const people = [...(box?.person ? [box.person] : []), ...OC_UNPLACED];
  $('oc-f-person').innerHTML = `<option value="">— Vacant —</option>` +
    people.map(p => `<option value="${p.id}">${ocTxt(p.name)} · ${ocTxt(p.role)}</option>`).join('');
  $('oc-f-person').value = personId || '';
  // Picking someone for a new box fills in title / department / company
  // from their People record — only the fields still empty.
  $('oc-f-person').onchange = () => {
    const p = people.find(x => x.id === $('oc-f-person').value);
    if (!p) return;
    if (!$('oc-f-title').value.trim()) $('oc-f-title').value = p.role || '';
    if (!$('oc-f-dept').value)    ocSetDept(p.department);
    if (!$('oc-f-company').value) $('oc-f-company').value = p.company || '';
  };

  // Reports to: every box except this one and the boxes under it (picking
  // one of those would make a loop — the API refuses that too).
  const banned = id ? ocDescendantIds(id) : new Set();
  const opts = [];
  const walk = (nodes, depth) => nodes.forEach(n => {
    if (!banned.has(n.id)) {
      opts.push(`<option value="${n.id}">${'  '.repeat(depth)}${ocTxt(n.title)} — ${n.person ? ocTxt(n.person.name) : 'vacant'}</option>`);
    }
    walk(n.children, depth + 1);
  });
  walk(ocTree(), 0);
  $('oc-f-parent').innerHTML = `<option value="">— Nobody (top of chart) —</option>` + opts.join('');
  $('oc-f-parent').value = box ? (box.parentId || '') : (preset.parentId || '');

  ocSetDept(box?.department ?? prePerson?.department ?? '');
  $('oc-f-company').value = box?.company ?? prePerson?.company ?? '';

  $('oc-f-order').classList.toggle('hidden', !box);
  $('oc-f-order').classList.toggle('flex', !!box);
  $('oc-f-delete').classList.toggle('hidden', !box);
  $('oc-modal-msg').textContent = '';
  $('oc-modal').classList.remove('hidden');
  $('oc-f-title').focus();
}

// Department dropdown = the studio's Department list, plus the current
// value if it's an old one no longer on the list (so it isn't lost).
function ocSetDept(value) {
  const names = [...OC_DEPTS];
  if (value && !names.includes(value)) names.push(value);
  $('oc-f-dept').innerHTML = `<option value="">—</option>` +
    names.map(n => `<option value="${ocTxt(n)}">${ocTxt(n)}</option>`).join('');
  $('oc-f-dept').value = value || '';
}

function ocDescendantIds(id) {
  const out = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of OC_POSITIONS) {
      if (p.parentId && out.has(p.parentId) && !out.has(p.id)) { out.add(p.id); grew = true; }
    }
  }
  return out;
}

function closeBoxModal() {
  $('oc-modal').classList.add('hidden');
  OC_EDIT_ID = null;
}

// The API's error message (Nest sends an array for validation errors).
async function ocError(res) {
  const j = await res.json().catch(() => ({}));
  return Array.isArray(j.message) ? j.message.join(', ') : (j.message || 'Something went wrong');
}

async function saveBox() {
  const title = $('oc-f-title').value.trim();
  if (!title) return msg($('oc-modal-msg'), 'Give the box a job title.', 'err');

  const body = {
    title,
    personId:   $('oc-f-person').value  || null,
    parentId:   $('oc-f-parent').value  || null,
    department: $('oc-f-dept').value    || null,
    company:    $('oc-f-company').value || null,
  };
  const res = await fetch(OC_EDIT_ID ? `/api/org-chart/${OC_EDIT_ID}` : '/api/org-chart', {
    method:  OC_EDIT_ID ? 'PATCH' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
  });
  if (!res.ok) return msg($('oc-modal-msg'), await ocError(res), 'err');

  toast(OC_EDIT_ID ? 'Box saved.' : 'Box added.');
  closeBoxModal();
  loadOrgChart();
}

async function deleteBox() {
  const box = OC_POSITIONS.find(p => p.id === OC_EDIT_ID);
  if (!box) return;
  const n = OC_POSITIONS.filter(p => p.parentId === box.id).length;
  const who = box.person ? ` (${box.person.name})` : '';
  const warn = n ? `\n\nThe ${n} box${n === 1 ? '' : 'es'} reporting to it will move up a level.` : '';
  if (!confirm(`Delete the "${box.title}" box${who}?${warn}`)) return;

  const res = await fetch(`/api/org-chart/${box.id}`, { method: 'DELETE' });
  if (!res.ok) return msg($('oc-modal-msg'), await ocError(res), 'err');
  toast('Box deleted.');
  closeBoxModal();
  loadOrgChart();
}

// Nudge left / right among siblings. Saves straight away; the editor stays
// open so you can keep nudging.
async function moveBox(direction) {
  if (!OC_EDIT_ID) return;
  const res = await fetch(`/api/org-chart/${OC_EDIT_ID}/move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction }),
  });
  if (!res.ok) return msg($('oc-modal-msg'), await ocError(res), 'err');
  await loadOrgChart();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('oc-modal').classList.contains('hidden')) closeBoxModal();
});
