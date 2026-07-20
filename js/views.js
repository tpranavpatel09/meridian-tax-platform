/* ============================================================
   MERIDIAN — VIEWS
   ============================================================ */

function renderView() {
  const { view, parts, params } = APP.route;
  const main = document.getElementById('main');
  main.focus();
  if (view === 'dashboard') return renderDashboard(main);
  if (view === 'returns') return renderReturnsList(main);
  if (view === 'return') return renderReturnDetail(main, parts[1], parts[2] || 'overview');
  if (view === 'my-return') return renderMyReturn(main);
  if (view === 'documents') return renderDocumentLibrary(main, params);
  if (view === 'messages') return renderMessagesView(main, params);
  if (view === 'onboarding') return renderOnboarding(main);
  if (view === 'roles') return renderRoleGuide(main);
  main.innerHTML = `<div class="empty"><h3>Not found</h3><p>That screen doesn't exist yet.</p></div>`;
}

/* ============================================================
   DASHBOARD (challenge 7 — actionable, decision-oriented)
   ============================================================ */
const TODAY = new Date('2026-07-19');
function daysUntil(dateStr) { return Math.round((new Date(dateStr) - TODAY) / 86400000); }

function scoredTasks(filter) {
  let tasks = DATA.TASKS.map(t => ({ ...t }));
  if (filter === 'mine') tasks = tasks.filter(t => t.owner === APP.user.id || DATA.RETURNS.find(r => r.id === t.returnId)?.owner === APP.user.id);
  if (filter === 'blocking') tasks = tasks.filter(t => t.blocking);
  if (filter === 'overdue') tasks = tasks.filter(t => daysUntil(t.due) < 0);
  const weight = { high: 30, medium: 15, low: 5 };
  tasks.forEach(t => {
    const dleft = daysUntil(t.due);
    const urgency = dleft < 0 ? 40 : Math.max(0, 20 - dleft * 2);
    t._score = (t.blocking ? 100 : 0) + weight[t.priority] + urgency;
    t._daysLeft = dleft;
  });
  return tasks.sort((a, b) => b._score - a._score);
}

function renderDashboard(main) {
  const owned = DATA.RETURNS.filter(r => r.owner === APP.user.id || APP.user.role === 'admin');
  const blocking = DATA.TASKS.filter(t => t.blocking).length;
  const dueThisWeek = DATA.RETURNS.filter(r => daysUntil(r.due) <= 7 && daysUntil(r.due) >= 0).length;
  const aiPending = DATA.AI_OUTPUTS.filter(a => a.status === 'pending').length;
  const filter = APP.dash.filter;
  const tasks = scoredTasks(filter).slice(0, 8);

  main.innerHTML = `
    <div class="page-head">
      <h1>Good afternoon, ${APP.user.name.split(' ')[0]}.</h1>
      <p>Here's what actually needs a decision from you today — ranked, not just listed.</p>
    </div>

    <div class="kpi-row">
      <div class="card kpi"><div class="kpi__num">${owned.length}</div><div class="kpi__label">Returns you own${APP.user.role === 'admin' ? ' (firm-wide)' : ''}</div></div>
      <div class="card kpi kpi--alert"><div class="kpi__num">${blocking}</div><div class="kpi__label">Blocking open items</div></div>
      <div class="card kpi"><div class="kpi__num">${dueThisWeek}</div><div class="kpi__label">Due within 7 days</div></div>
      <div class="card kpi kpi--alert"><div class="kpi__num">${aiPending}</div><div class="kpi__label">AI flags awaiting review</div></div>
    </div>

    <div class="dash-grid">
      <div>
        <div class="section-title">Prioritized work</div>
        <div class="filter-bar" style="margin-bottom:12px;">
          ${['all','mine','blocking','overdue'].map(f => `<button class="chip ${filter===f?'is-active':''}" onclick="setDashFilter('${f}')">${f[0].toUpperCase()+f.slice(1)}</button>`).join('')}
        </div>
        <div class="card">
          ${tasks.length ? tasks.map(t => taskRow(t)).join('') : `<div class="empty"><h3>Nothing here</h3><p>No tasks match this filter right now.</p></div>`}
        </div>
      </div>

      <div>
        <div class="section-title">AI needs your judgment</div>
        <div style="margin-bottom:22px;">
          ${DATA.AI_OUTPUTS.filter(a => a.status === 'pending').slice(0, 3).map(a => aiCard(a, { compact: true })).join('') || `<div class="card card-pad empty" style="padding:24px;"><p>No pending AI flags.</p></div>`}
        </div>
        <div class="section-title">Returns at a glance</div>
        <div class="card">
          ${DATA.RETURNS.slice(0, 5).map(r => `
            <div class="return-card" onclick="goReturn('${r.id}')">
              <div class="return-card__main">
                <div class="return-card__title">${r.entity}</div>
                <div class="return-card__sub">${r.form} · FY${r.year}</div>
              </div>
              ${statusPill(r.status, 'internal')}
            </div>`).join('')}
          <div style="padding:10px 16px;"><button class="btn btn-ghost btn-sm" onclick="go('returns')">View all returns ${ICON.arrowRight}</button></div>
        </div>
      </div>
    </div>
  `;
}
function setDashFilter(f) { APP.dash.filter = f; renderDashboard(document.getElementById('main')); }

function taskRow(t) {
  const ret = DATA.RETURNS.find(r => r.id === t.returnId);
  const overdue = t._daysLeft < 0;
  return `
    <div class="priority-row" onclick="goReturn('${t.returnId}')">
      <div class="priority-row__flag p-${t.priority}"></div>
      <div class="priority-row__main">
        <div class="priority-row__title">${t.title}${t.blocking ? ' <span class=\"pill pill--red\" style=\"margin-left:6px;\">Blocking</span>' : ''}</div>
        <div class="priority-row__meta">${ret ? ret.entity : ''} · Owner: ${nameFor(t.owner)}</div>
      </div>
      <div class="priority-row__due ${overdue ? 'is-overdue' : ''}">${overdue ? `${Math.abs(t._daysLeft)}d overdue` : (t._daysLeft === 0 ? 'Due today' : `${t._daysLeft}d left`)}</div>
    </div>`;
}

/* ============================================================
   RETURNS LIST (staff)
   ============================================================ */
function renderReturnsList(main) {
  main.innerHTML = `
    <div class="page-head">
      <h1>Returns</h1>
      <p>Every return in the firm, with the status your client would see and the detail you need.</p>
    </div>
    <div class="card">
      ${DATA.RETURNS.map(r => `
        <div class="return-card" onclick="goReturn('${r.id}')">
          <div class="return-card__id mono">${r.id.split('-').pop().slice(0,4).toUpperCase()}</div>
          <div class="return-card__main">
            <div class="return-card__title">${r.entity}</div>
            <div class="return-card__sub">${r.form} · FY${r.year} · Due ${r.due} · ${r.openItems} open item${r.openItems===1?'':'s'}</div>
          </div>
          ${statusPill(r.status, 'internal')}
          <div class="return-card__owner">${avatarFor(r.owner)} ${nameFor(r.owner)}</div>
        </div>`).join('')}
    </div>
  `;
}

/* ============================================================
   AI CARD (challenge 10 — trustworthy AI, correction workflow)
   ============================================================ */
function aiCard(ai, opts = {}) {
  const isWarning = ai.type === 'warning';
  const confPct = Math.round(ai.confidence * 100);
  const typeLabel = { warning: 'Warning', recommendation: 'Recommendation', extraction: 'Extraction' }[ai.type];
  const ret = DATA.RETURNS.find(r => r.id === ai.returnId);
  return `
    <div class="ai-card ${isWarning ? 'is-warning' : ''}" id="aic-${ai.id}">
      <div class="ai-card__head">
        <span class="ai-card__icon">${ICON.ai}</span>
        <span class="ai-card__title">${ai.title}</span>
        <span class="ai-card__conf" title="How confident the model is in this output">${confPct}% confidence</span>
      </div>
      ${!opts.compact ? `<div class="eyebrow" style="margin-bottom:6px;">${typeLabel}${ret ? ' · ' + ret.entity : ''}</div>` : ''}
      <div class="confidence-bar" style="margin-bottom:8px;"><div class="confidence-bar__fill" style="width:${confPct}%; background:${isWarning ? 'var(--amber)' : 'var(--blue)'}"></div></div>
      <ul class="ai-card__evidence">${ai.evidence.map(e => `<li>${e}</li>`).join('')}</ul>
      <div class="ai-card__suggestion"><strong>Suggested action:</strong> ${ai.suggestion}</div>
      ${ai.status === 'pending' ? `
        <div class="ai-card__actions">
          <button class="btn btn-primary btn-sm" onclick="acceptAI('${ai.id}')">${ICON.check} Accept</button>
          <button class="btn btn-secondary btn-sm" onclick="toggleCorrect('${ai.id}')">Needs correction</button>
          ${ret ? `<button class="btn btn-ghost btn-sm" onclick="goReturn('${ret.id}','ai')">View in return</button>` : ''}
        </div>
        <div id="correct-${ai.id}" style="display:none;margin-top:10px;">
          <textarea class="thread-view__composer textarea" id="correct-input-${ai.id}" placeholder="What should this actually be? e.g. 'Only 2 of the 3 receipts are over the limit — third one is fully deductible client entertainment.'" style="width:100%;min-height:60px;border:1px solid var(--rule-strong);border-radius:4px;padding:8px;font-family:inherit;font-size:12.5px;box-sizing:border-box;"></textarea>
          <div style="margin-top:6px;"><button class="btn btn-primary btn-sm" onclick="saveCorrection('${ai.id}')">Save correction</button> <button class="btn btn-ghost btn-sm" onclick="toggleCorrect('${ai.id}')">Cancel</button></div>
        </div>
      ` : `<div class="ai-card__status">${ai.status === 'accepted' ? '✓ Accepted' : '✎ Corrected'}${ai.correction ? ' — ' + ai.correction : ''}</div>`}
    </div>`;
}
function acceptAI(id) {
  const ai = DATA.AI_OUTPUTS.find(a => a.id === id);
  ai.status = 'accepted';
  toast('Marked as accepted — applied to the return.');
  renderView();
}
function toggleCorrect(id) {
  const box = document.getElementById(`correct-${id}`);
  if (box) box.style.display = box.style.display === 'none' ? 'block' : 'none';
}
function saveCorrection(id) {
  const ai = DATA.AI_OUTPUTS.find(a => a.id === id);
  const val = document.getElementById(`correct-input-${id}`)?.value.trim();
  ai.status = 'corrected';
  ai.correction = val || 'Corrected by preparer';
  toast('Correction saved — thanks, this helps future extractions too.');
  renderView();
}

/* ============================================================
   RETURN DETAIL — Overview / Traceability / Documents / Messages / AI
   (challenges 1, 4, 6, 8, 10 converge here)
   ============================================================ */
function renderReturnDetail(main, id, tab) {
  if (APP.user.role === 'client') { go('my-return', {}, true); return; }
  const ret = DATA.RETURNS.find(r => r.id === id);
  if (!ret) { main.innerHTML = `<div class="empty"><h3>Return not found</h3></div>`; return; }
  const tabs = [
    ['overview', 'Overview'], ['trace', 'Traceability'], ['documents', 'Documents'],
    ['messages', 'Messages'], ['ai', 'AI review'],
  ];
  main.innerHTML = `
    <div class="page-head" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;">
      <div>
        <h1>${ret.entity}</h1>
        <p>${ret.form} · Tax year ${ret.year} · Owned by ${nameFor(ret.owner)} · Due ${ret.due}</p>
      </div>
      ${statusPill(ret.status, 'internal')}
    </div>
    <div style="margin-bottom:18px;">${statusTimeline(ret.status)}</div>
    <div class="filter-bar" style="border-bottom:1px solid var(--rule);margin-bottom:18px;padding-bottom:0;">
      ${tabs.map(([k,l]) => `<button class="chip" style="border-radius:6px 6px 0 0;border-bottom:${tab===k?'2px solid var(--ledger)':'2px solid transparent'};${tab===k?'background:var(--paper-raised);color:var(--ink);font-weight:700;':'background:none;border-top-color:transparent;border-left-color:transparent;border-right-color:transparent;'}" onclick="goReturn('${ret.id}','${k}')">${l}</button>`).join('')}
    </div>
    <div id="return-tab-body"></div>
  `;
  const body = document.getElementById('return-tab-body');
  if (tab === 'overview') return renderReturnOverview(body, ret);
  if (tab === 'trace') return renderTraceTab(body, ret);
  if (tab === 'documents') return renderReturnDocs(body, ret);
  if (tab === 'messages') return renderReturnMessages(body, ret);
  if (tab === 'ai') return renderReturnAI(body, ret);
}

function renderReturnOverview(body, ret) {
  const openAI = DATA.AI_OUTPUTS.filter(a => a.returnId === ret.id && a.status === 'pending');
  body.innerHTML = `
    <div class="dash-grid">
      <div>
        <div class="section-title">Open items</div>
        <div class="card" style="margin-bottom:22px;">
          ${DATA.TASKS.filter(t => t.returnId === ret.id).map(t => taskRow({...t, _daysLeft: daysUntil(t.due)})).join('') || `<div class="empty"><h3>All clear</h3><p>No open items on this return.</p></div>`}
        </div>
        <div class="section-title">Pending AI review</div>
        <div>${openAI.map(a => aiCard(a)).join('') || `<div class="card card-pad"><p style="color:var(--ink-soft);margin:0;">Nothing pending.</p></div>`}</div>
      </div>
      <div>
        <div class="section-title">Connected items</div>
        <div class="card card-pad">${connectedItemsHTML(ret.id)}</div>
      </div>
    </div>
  `;
}

function renderReturnDocs(body, ret) {
  const docs = DATA.DOCUMENTS.filter(d => d.returnId === ret.id);
  body.innerHTML = `
    <div class="lib-result-count">${docs.length} documents on this return</div>
    <div class="card">
      <table class="dtable">
        <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Pages</th><th>Status</th></tr></thead>
        <tbody>
          ${docs.map(d => `
            <tr class="is-clickable" onclick="openDocDrawer('${d.id}')">
              <td>${d.name}</td><td>${d.category}</td><td class="mono">${d.uploaded}</td><td class="mono">${d.pages}</td>
              <td>${d.flagged ? '<span class="pill pill--red">Flagged</span>' : d.reviewed ? '<span class="pill pill--green">Reviewed</span>' : '<span class="pill pill--amber">Needs review</span>'}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderReturnMessages(body, ret) {
  const threads = DATA.MESSAGE_THREADS.filter(t => t.returnId === ret.id);
  body.innerHTML = `
    <div class="card">
      ${threads.map(t => `
        <div class="return-card" onclick="go('messages', {thread: '${t.id}'})">
          <div class="return-card__main">
            <div class="return-card__title">${t.subject}</div>
            <div class="return-card__sub">${t.messages.length} message${t.messages.length===1?'':'s'} · Next action: ${t.owner ? nameFor(t.owner) : '—'}</div>
          </div>
          <span class="pill ${t.status==='open'?'pill--amber':'pill--green'}">${t.status==='open'?'Open':'Resolved'}</span>
        </div>`).join('') || `<div class="empty"><h3>No messages yet</h3><p>Nothing has come up on this return.</p></div>`}
    </div>
  `;
}

function renderReturnAI(body, ret) {
  const items = DATA.AI_OUTPUTS.filter(a => a.returnId === ret.id);
  body.innerHTML = items.length ? items.map(a => aiCard(a)).join('') : `<div class="empty"><h3>No AI activity</h3><p>Nothing was flagged or extracted by AI on this return.</p></div>`;
}

/* ---------- TRACEABILITY TAB (challenge 1, signature interaction) ---------- */
function renderTraceTab(body, ret) {
  if (ret.id !== 'r-1040-maria') {
    body.innerHTML = `
      <div class="card card-pad empty">
        <h3>Traceability demo is wired up on one sample return</h3>
        <p>To keep the case study focused, full field-to-source tracing runs on Maria Chen's 1040 — the interaction pattern is what's being demonstrated, and it's the same for every return.</p>
        <button class="btn btn-primary" style="margin-top:12px;" onclick="goReturn('r-1040-maria','trace')">Open the traceability demo ${ICON.arrowRight}</button>
      </div>`;
    return;
  }
  APP.trace.selectedField = APP.trace.selectedField || null;
  APP.trace.activeDoc = APP.trace.activeDoc || DATA.TRACE_DOCS[0].id;

  body.innerHTML = `
    <div class="trace-layout">
      <div class="return-pane">
        <div class="return-pane__inner" id="trace-fields">
          <div class="form-block">
            <div class="form-block__title">Form 1040</div>
            ${DATA.TRACE_FIELDS.filter(f => f.form === 'Form 1040').map(traceFieldRow).join('')}
          </div>
          <div class="form-block">
            <div class="form-block__title">Schedule A — Itemized Deductions</div>
            ${DATA.TRACE_FIELDS.filter(f => f.form === 'Schedule A').map(traceFieldRow).join('')}
          </div>
          <p style="color:var(--ink-soft);font-size:12px;margin-top:14px;">Click the <span class="mono">pin</span> next to any figure to see exactly where it came from.</p>
        </div>
      </div>
      <div class="doc-pane">
        <div class="doc-pane__tabs" id="trace-doctabs">
          ${DATA.TRACE_DOCS.map(d => `<div class="doc-tab ${APP.trace.activeDoc===d.id?'is-active':''}" onclick="selectDocTab('${d.id}')">${d.name}</div>`).join('')}
        </div>
        <div class="doc-pane__body" id="trace-docbody">${renderDocSheet()}</div>
        <div class="trace-detail" id="trace-detail">${renderTraceDetail()}</div>
      </div>
    </div>
  `;
  requestAnimationFrame(drawTraceThread);
}

function traceFieldRow(f) {
  const selected = APP.trace.selectedField === f.id;
  const stateClass = { ai_extracted: 'f-ai', verified: 'f-verified', needs_review: 'f-ai', locked: 'f-locked' }[f.state];
  return `
    <div class="field-row ${selected ? 'is-selected' : ''}" id="row-${f.id}">
      <div class="field-row__label">${f.label} ${f.state==='needs_review' ? dataBadge('needs_review') : dataBadge(f.state)}</div>
      <div class="field-row__value ${stateClass}">${f.value}</div>
      <button class="field-row__pin" id="pin-${f.id}" title="Trace this figure to its source" onclick="selectField('${f.id}')">◎</button>
    </div>`;
}

function selectField(fieldId) {
  const f = DATA.TRACE_FIELDS.find(x => x.id === fieldId);
  APP.trace.selectedField = fieldId;
  APP.trace.activeDoc = f.sourceDoc;
  document.querySelectorAll('.field-row').forEach(el => el.classList.remove('is-selected'));
  document.getElementById(`row-${fieldId}`)?.classList.add('is-selected');
  document.getElementById('trace-doctabs').innerHTML = DATA.TRACE_DOCS.map(d => `<div class="doc-tab ${APP.trace.activeDoc===d.id?'is-active':''}" onclick="selectDocTab('${d.id}')">${d.name}</div>`).join('');
  document.getElementById('trace-docbody').innerHTML = renderDocSheet();
  document.getElementById('trace-detail').innerHTML = renderTraceDetail();
  requestAnimationFrame(drawTraceThread);
}

function selectDocTab(docId) {
  APP.trace.activeDoc = docId;
  // deselect field if it doesn't belong to this doc, so highlight doesn't mismatch
  const f = DATA.TRACE_FIELDS.find(x => x.id === APP.trace.selectedField);
  if (!f || f.sourceDoc !== docId) APP.trace.selectedField = null;
  document.getElementById('trace-doctabs').innerHTML = DATA.TRACE_DOCS.map(d => `<div class="doc-tab ${APP.trace.activeDoc===d.id?'is-active':''}" onclick="selectDocTab('${d.id}')">${d.name}</div>`).join('');
  document.getElementById('trace-docbody').innerHTML = renderDocSheet();
  document.getElementById('trace-detail').innerHTML = renderTraceDetail();
  document.querySelectorAll('.field-row').forEach(el => el.classList.remove('is-selected'));
  if (f && f.sourceDoc === docId) document.getElementById(`row-${f.id}`)?.classList.add('is-selected');
  requestAnimationFrame(drawTraceThread);
}

function renderDocSheet() {
  const doc = DATA.TRACE_DOCS.find(d => d.id === APP.trace.activeDoc);
  const f = DATA.TRACE_FIELDS.find(x => x.id === APP.trace.selectedField && x.sourceDoc === APP.trace.activeDoc);
  return `
    <div class="doc-sheet" id="doc-sheet">
      <div style="text-align:center;color:var(--ink-faint);font-size:10px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:14px;">${doc.name}</div>
      ${fakeDocSheetRows()}
      ${f ? `<div class="doc-highlight" id="doc-highlight" style="left:${f.region.x}%;top:${f.region.y}%;width:${f.region.w}%;height:${f.region.h}%;"><span class="doc-highlight__tag">${f.box}</span></div>` : ''}
    </div>`;
}

function renderTraceDetail() {
  const f = DATA.TRACE_FIELDS.find(x => x.id === APP.trace.selectedField);
  if (!f) return `<div style="color:var(--ink-soft);">Select a figure on the left to trace it back to its source document, page, and any calculation applied.</div>`;
  return `
    <div class="trace-detail__row"><div class="trace-detail__k">Field</div><div><strong>${f.label}</strong> = ${f.value}</div></div>
    <div class="trace-detail__row"><div class="trace-detail__k">Source</div><div>${DATA.TRACE_DOCS.find(d=>d.id===f.sourceDoc).name}, page ${f.sourcePage} of ${DATA.TRACE_DOCS.find(d=>d.id===f.sourceDoc).pages}</div></div>
    <div class="trace-detail__row"><div class="trace-detail__k">Exact box</div><div>${f.box}</div></div>
    <div class="trace-detail__row"><div class="trace-detail__k">Transformation</div><div>${f.transform}</div></div>
    <div class="trace-detail__row"><div class="trace-detail__k">Confidence</div><div style="flex:1;">
      <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11px;"><span>${Math.round(f.confidence*100)}%</span></div>
      <div class="confidence-bar"><div class="confidence-bar__fill" style="width:${Math.round(f.confidence*100)}%;"></div></div>
    </div></div>
    <div class="trace-detail__row"><div class="trace-detail__k">Status</div><div>${dataBadge(f.state)} ${f.state !== 'verified' ? `<button class="btn btn-sm btn-secondary" style="margin-left:8px;" onclick="verifyField('${f.id}')">Mark verified</button>` : ''}</div></div>
  `;
}
function verifyField(id) {
  const f = DATA.TRACE_FIELDS.find(x => x.id === id);
  f.state = 'verified';
  toast(`${f.label} marked verified.`);
  document.getElementById('trace-fields').querySelector(`#row-${id}`).outerHTML = traceFieldRow(f);
  document.getElementById(`row-${id}`).classList.add('is-selected');
  document.getElementById('trace-detail').innerHTML = renderTraceDetail();
}

/* draws the literal "thread" connecting a selected field to its source
   highlight — the app's signature interaction for traceability. */
function drawTraceThread() {
  const svg = document.getElementById('trace-svg');
  if (!svg) return;
  svg.innerHTML = '<defs></defs>';
  const f = DATA.TRACE_FIELDS.find(x => x.id === APP.trace.selectedField);
  if (!f) return;
  const pin = document.getElementById(`pin-${f.id}`);
  const highlight = document.getElementById('doc-highlight');
  if (!pin || !highlight) return;
  const p1 = pin.getBoundingClientRect();
  const p2 = highlight.getBoundingClientRect();
  const x1 = p1.left + p1.width / 2, y1 = p1.top + p1.height / 2;
  const x2 = p2.left, y2 = p2.top + p2.height / 2;
  const midX = (x1 + x2) / 2;
  const path = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
  svg.insertAdjacentHTML('beforeend', `
    <path class="trace-thread" d="${path}"></path>
    <circle class="trace-node" cx="${x1}" cy="${y1}" r="3.5"></circle>
    <circle class="trace-node" cx="${x2}" cy="${y2}" r="3.5"></circle>
  `);
}
document.addEventListener('scroll', () => drawTraceThread(), true);

/* ============================================================
   MY RETURN — client-facing simplified view (challenge 6: shared
   status vocabulary, but told at the right altitude for a client)
   ============================================================ */
function renderMyReturn(main) {
  const returnId = APP.user.returnIds ? APP.user.returnIds[0] : null;
  const ret = DATA.RETURNS.find(r => r.id === returnId);
  if (!ret) { main.innerHTML = `<div class="empty"><h3>No return on file yet</h3></div>`; return; }
  const meta = DATA.STATUS_META[ret.status];
  const clientTasks = DATA.TASKS.filter(t => t.returnId === ret.id && t.type === 'client_action');
  const docs = DATA.DOCUMENTS.filter(d => d.returnId === ret.id);
  const openThread = DATA.MESSAGE_THREADS.find(t => t.returnId === ret.id && t.status === 'open');

  const nextActionCopy = {
    documents_needed: `We're waiting on a few documents from you before we can start preparing your return.`,
    in_preparation: `Your preparer is working through your documents. Nothing needed from you right now.`,
    ready_for_review: `Your return is with a reviewer for a second look before it comes to you.`,
    under_review: `Your return is with a reviewer for a second look before it comes to you.`,
    client_review: `Your return is ready — please review and sign so we can file.`,
    filed_accepted: `Filed and accepted by the IRS. Nothing further needed.`,
    not_started: `We haven't started yet — check back once your engagement is confirmed.`,
  }[ret.status];

  main.innerHTML = `
    <div class="page-head">
      <h1>${ret.entity === APP.user.name ? 'Your 2025 tax return' : ret.entity}</h1>
      <p>${ret.form} · Tax year ${ret.year}</p>
    </div>
    <div class="card card-pad" style="margin-bottom:20px;">
      ${statusTimeline(ret.status)}
      <div style="display:flex;align-items:center;gap:12px;margin-top:16px;">
        ${statusPill(ret.status, 'client')}
        <p style="margin:0;color:var(--ink-soft);">${nextActionCopy}</p>
      </div>
    </div>

    <div class="dash-grid">
      <div>
        ${clientTasks.length ? `
          <div class="section-title">Needs your action</div>
          <div class="card" style="margin-bottom:20px;">
            ${clientTasks.map(t => `
              <div class="priority-row" style="cursor:default;">
                <div class="priority-row__flag p-${t.priority}"></div>
                <div class="priority-row__main">
                  <div class="priority-row__title">${t.title}</div>
                  <div class="priority-row__meta">Due ${t.due}</div>
                </div>
                <button class="btn btn-primary btn-sm" onclick="toast('This would open the upload / e-sign flow.')">Take action</button>
              </div>`).join('')}
          </div>` : ''}

        ${openThread ? `
          <div class="section-title">Open conversation</div>
          <div class="card card-pad" style="margin-bottom:20px;cursor:pointer;" onclick="go('messages', {thread: '${openThread.id}'})">
            <div style="font-weight:600;">${openThread.subject}</div>
            <div style="color:var(--ink-soft);font-size:12.5px;margin-top:4px;">${openThread.messages.filter(m=>m.visibility==='client').length} message(s) · tap to open</div>
          </div>` : ''}
      </div>
      <div>
        <div class="section-title">Your documents</div>
        <div class="card card-pad">
          <p style="margin:0 0 10px;color:var(--ink-soft);font-size:12.5px;">${docs.length} on file</p>
          ${docs.slice(0, 5).map(d => `<div class="connected-item" onclick="openDocDrawer('${d.id}')"><span class="connected-item__icon">${ICON.docs}</span><span>${d.name}</span></div>`).join('')}
          <button class="btn btn-secondary btn-sm" style="margin-top:10px;width:100%;justify-content:center;" onclick="go('documents')">View all documents</button>
        </div>
      </div>
    </div>
  `;
}

/* ============================================================
   DOCUMENT LIBRARY (challenge 9 — complexity at scale)
   ============================================================ */
function scopedDocs() {
  return APP.user.role === 'client' ? DATA.DOCUMENTS.filter(d => APP.user.returnIds.includes(d.returnId)) : DATA.DOCUMENTS;
}
function libFilteredDocs() {
  let docs = scopedDocs();
  if (APP.lib.category !== 'all') docs = docs.filter(d => d.category === APP.lib.category);
  if (APP.lib.returnFilter && APP.lib.returnFilter !== 'all') docs = docs.filter(d => d.returnId === APP.lib.returnFilter);
  if (APP.lib.search) {
    const q = APP.lib.search.toLowerCase();
    docs = docs.filter(d => d.name.toLowerCase().includes(q) || d.type.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q));
  }
  return docs;
}

function renderDocumentLibrary(main, params) {
  APP.lib.returnFilter = APP.lib.returnFilter || 'all';
  const base = scopedDocs();
  const catCounts = {};
  base.forEach(d => catCounts[d.category] = (catCounts[d.category] || 0) + 1);
  const filtered = libFilteredDocs();
  const isFiltering = !!(APP.lib.search || APP.lib.category !== 'all' || APP.lib.returnFilter !== 'all');

  const grouped = {};
  filtered.forEach(d => { (grouped[d.returnId] = grouped[d.returnId] || []).push(d); });
  const groupIds = Object.keys(grouped);

  main.innerHTML = `
    <div class="page-head">
      <h1>Document library</h1>
      <p>${base.length} documents${APP.user.role !== 'client' ? ' across every return in the firm' : ' on your return'}. Search, filter, and drill in without losing your place.</p>
    </div>
    <div class="lib-layout">
      <div>
        ${APP.user.role !== 'client' ? `
        <div class="lib-facet">
          <div class="lib-facet__title">By return</div>
          <div class="lib-facet__opt ${APP.lib.returnFilter==='all'?'is-active':''}" onclick="setLibReturn('all')"><span>All returns</span><span class="lib-facet__count">${base.length}</span></div>
          ${DATA.RETURNS.map(r => {
            const c = base.filter(d => d.returnId === r.id).length;
            return `<div class="lib-facet__opt ${APP.lib.returnFilter===r.id?'is-active':''}" onclick="setLibReturn('${r.id}')"><span>${r.client}</span><span class="lib-facet__count">${c}</span></div>`;
          }).join('')}
        </div>` : ''}
        <div class="lib-facet">
          <div class="lib-facet__title">By category</div>
          <div class="lib-facet__opt ${APP.lib.category==='all'?'is-active':''}" onclick="setLibCategory('all')"><span>All categories</span><span class="lib-facet__count">${base.length}</span></div>
          ${DATA.RETURNS && Object.entries(catCounts).map(([c,n]) => `<div class="lib-facet__opt ${APP.lib.category===c?'is-active':''}" onclick="setLibCategory('${c}')"><span>${c}</span><span class="lib-facet__count">${n}</span></div>`).join('')}
        </div>
      </div>
      <div>
        <div class="filter-bar" style="margin-bottom:14px;">
          <input class="search-input" placeholder="Search documents by name or type…" value="${APP.lib.search}" oninput="handleLibSearch(this.value)">
          ${isFiltering ? `<button class="chip" onclick="clearLibFilters()">Clear filters ✕</button>` : ''}
        </div>
        <div class="lib-result-count">${filtered.length} result${filtered.length===1?'':'s'}${filtered.length !== base.length ? ` of ${base.length}` : ''}</div>
        ${groupIds.length ? groupIds.map((rid, idx) => {
          const ret = DATA.RETURNS.find(r => r.id === rid);
          const docs = grouped[rid];
          const flagged = docs.filter(d => d.flagged).length;
          const openAttr = (isFiltering || idx < (APP.user.role==='client'?1:2)) ? 'open' : '';
          return `
          <details class="card" style="margin-bottom:12px;" ${openAttr}>
            <summary style="padding:12px 16px;cursor:pointer;font-weight:600;font-size:13.5px;list-style:none;display:flex;justify-content:space-between;align-items:center;">
              <span>${ret ? ret.entity : rid} <span style="font-weight:400;color:var(--ink-soft);font-size:12px;">— ${docs.length} document${docs.length===1?'':'s'}${flagged?`, ${flagged} flagged`:''}</span></span>
              <span class="mono" style="font-size:11px;color:var(--ink-faint);">${ICON.chevron}</span>
            </summary>
            <table class="dtable">
              <thead><tr><th>Document</th><th>Category</th><th>Uploaded</th><th>Status</th></tr></thead>
              <tbody>
                ${docs.slice(0, 60).map(d => `
                  <tr class="is-clickable" onclick="openDocDrawer('${d.id}')">
                    <td>${d.name}</td><td>${d.category}</td><td class="mono">${d.uploaded}</td>
                    <td>${d.flagged ? '<span class="pill pill--red">Flagged</span>' : d.reviewed ? '<span class="pill pill--green">Reviewed</span>' : '<span class="pill pill--amber">Needs review</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </details>`;
        }).join('') : `<div class="empty"><h3>No documents match</h3><p>Try a different search term or clear your filters.</p></div>`}
      </div>
    </div>
  `;
  if (params.doc) openDocDrawer(params.doc);
}
function setLibCategory(c) { APP.lib.category = c; renderView(); }
function setLibReturn(r) { APP.lib.returnFilter = r; renderView(); }
function handleLibSearch(v) { APP.lib.search = v; renderView(); setTimeout(() => { const el = document.querySelector('.search-input'); if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; } }, 0); }
function clearLibFilters() { APP.lib.search = ''; APP.lib.category = 'all'; APP.lib.returnFilter = 'all'; renderView(); }

/* ============================================================
   MESSAGES (challenge 2 — collaboration, internal vs client)
   ============================================================ */
function threadsForUser() {
  if (APP.user.role === 'client') return DATA.MESSAGE_THREADS.filter(t => APP.user.returnIds.includes(t.returnId));
  return DATA.MESSAGE_THREADS;
}
function visibleMessages(thread) {
  return APP.user.role === 'client' ? thread.messages.filter(m => m.visibility === 'client') : thread.messages;
}

function renderMessagesView(main, params) {
  const threads = threadsForUser();
  const activeId = params.thread || threads.find(t => t.status === 'open')?.id || threads[0]?.id;
  APP.activeThread = activeId;
  const active = threads.find(t => t.id === activeId);

  main.innerHTML = `
    <div class="page-head">
      <h1>Messages</h1>
      <p>Every conversation tied to a document or issue — nothing floats in a generic inbox.</p>
    </div>
    <div class="thread-layout">
      <div class="thread-list">
        ${threads.map(t => {
          const ret = DATA.RETURNS.find(r => r.id === t.returnId);
          return `
          <div class="thread-item ${t.id===activeId?'is-active':''}" onclick="go('messages',{thread:'${t.id}'})">
            <div class="thread-item__subject">${t.subject}</div>
            <div class="thread-item__meta">
              <span class="pill ${t.status==='open'?'pill--amber':'pill--green'}">${t.status==='open'?'Open':'Resolved'}</span>
              <span>${ret ? ret.client : ''}</span>
            </div>
            ${t.owner ? `<div class="thread-item__meta" style="margin-top:3px;">Next: ${nameFor(t.owner)}</div>` : ''}
          </div>`;
        }).join('') || `<div class="empty" style="padding:30px 16px;"><p>No conversations yet.</p></div>`}
      </div>
      <div class="thread-view">
        ${active ? renderThreadView(active) : `<div class="empty"><h3>Select a conversation</h3></div>`}
      </div>
    </div>
  `;
}

function renderThreadView(thread) {
  const ret = DATA.RETURNS.find(r => r.id === thread.returnId);
  const msgs = visibleMessages(thread);
  const isStaff = APP.user.role !== 'client';
  return `
    <div class="thread-view__head">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:700;font-size:15px;">${thread.subject}</div>
          <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">${ret ? ret.entity : ''} ${thread.linkedIssue ? '· Issue: ' + thread.linkedIssue : ''}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;">
          <span class="pill ${thread.status==='open'?'pill--amber':'pill--green'}">${thread.status==='open'?'Open':'Resolved'}</span>
          ${thread.owner ? `<span class="pill pill--blue">Next: ${nameFor(thread.owner)}</span>` : ''}
        </div>
      </div>
      ${thread.linkedDoc || ret ? `
        <div style="margin-top:10px;">
          ${ret ? `<span class="connected-item" style="display:inline-flex;margin-right:8px;" onclick="goReturn('${ret.id}')">${ICON.returns} ${ret.form}</span>` : ''}
          ${thread.linkedDoc ? `<span class="connected-item" style="display:inline-flex;" onclick="openDocDrawer('${thread.linkedDoc}')">${ICON.docs} ${docLabel(thread.linkedDoc)}</span>` : ''}
        </div>` : ''}
    </div>
    <div class="thread-view__body">
      ${msgs.map(m => `
        <div class="msg msg--${m.visibility}">
          <div class="msg__meta">${avatarFor(m.author)} ${nameFor(m.author)} · ${m.ts} ${isStaff ? `<span class="pill ${m.visibility==='internal'?'pill--amber':'pill--green'}" style="margin-left:4px;">${m.visibility==='internal'?'Internal note':'Client-visible'}</span>` : ''}</div>
          <div>${m.body}</div>
        </div>`).join('')}
    </div>
    <div class="thread-view__composer">
      <textarea id="composer-input" placeholder="${isStaff ? 'Write a message or internal note…' : 'Write a message…'}" rows="2"></textarea>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
        ${isStaff ? `
        <label style="font-size:11px;display:flex;gap:5px;align-items:center;color:var(--ink-soft);">
          <input type="checkbox" id="composer-internal"> Internal note (team only)
        </label>` : ''}
        <button class="btn btn-primary btn-sm" onclick="sendMessage('${thread.id}')">Send</button>
      </div>
    </div>
  `;
}

function sendMessage(threadId) {
  const thread = DATA.MESSAGE_THREADS.find(t => t.id === threadId);
  const input = document.getElementById('composer-input');
  const body = input.value.trim();
  if (!body) return;
  const internal = document.getElementById('composer-internal')?.checked;
  thread.messages.push({
    author: APP.user.id,
    visibility: (APP.user.role !== 'client' && internal) ? 'internal' : 'client',
    ts: '2026-07-19 ' + new Date().toTimeString().slice(0,5),
    body,
  });
  thread.owner = APP.user.role === 'client' ? thread.owner : thread.owner; // ownership logic kept simple for demo
  renderView();
  toast(internal ? 'Internal note added.' : 'Message sent.');
}

/* ============================================================
   ONBOARDING (challenge 3 — first-time orientation)
   ============================================================ */
function renderOnboarding(main) {
  const steps = DATA.ONBOARDING_STEPS;
  const doneCount = steps.filter(s => s.done).length;
  main.innerHTML = `
    <div class="ob-hero">
      <div class="eyebrow" style="color:#B9D6C7;">Welcome to Meridian</div>
      <h1>Let's get your 2025 return started, ${APP.user.name.split(' ')[0]}.</h1>
      <p>Five short steps. Right now: <strong style="color:#fff;">${steps.find(s=>s.current)?.title}</strong>. That's the only thing that needs your attention today.</p>
    </div>
    <div class="section-title">Your checklist — ${doneCount} of ${steps.length} done</div>
    <div class="card" style="margin-bottom:20px;">
      ${steps.map(s => `
        <div class="ob-checklist__item ${s.done?'is-done':''} ${s.current?'is-current':''}">
          <div class="ob-check">${s.done ? ICON.check : ''}</div>
          <div style="flex:1;">
            <div class="ob-checklist__title">${s.title}</div>
            <div class="ob-checklist__blurb">${s.blurb}</div>
          </div>
          ${s.current ? `<button class="btn btn-primary btn-sm" onclick="advanceOnboarding('${s.id}')">Continue</button>` : (s.done ? `<span class="pill pill--green">Done</span>` : `<span class="pill pill--neutral">Not yet</span>`)}
        </div>`).join('')}
    </div>
    <div class="card card-pad" style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
      <div>
        <div style="font-weight:600;">Not ready to finish now?</div>
        <div style="color:var(--ink-soft);font-size:12.5px;">You can leave any time — we'll pick up right where you left off.</div>
      </div>
      <button class="btn btn-secondary" onclick="toast('Progress saved — come back any time.')">Save & exit</button>
    </div>
  `;
}
function advanceOnboarding(stepId) {
  const steps = DATA.ONBOARDING_STEPS;
  const idx = steps.findIndex(s => s.id === stepId);
  steps[idx].done = true;
  steps[idx].current = false;
  if (steps[idx+1]) { steps[idx+1].current = true; }
  else {
    // onboarding complete — the interface itself changes now (challenge 3 requirement)
    APP.user.isNewClient = false;
    renderRail();
    toast('All set! Your dashboard has replaced the onboarding checklist in the menu.');
    go('my-return', {}, true);
    return;
  }
  toast('Nice — on to the next step.');
  renderOnboarding(document.getElementById('main'));
}

/* ============================================================
   ROLE GUIDE (challenge 5 — one product, six roles)
   ============================================================ */
const ROLE_ICON = { client: 'home', preparer: 'clip', reviewer: 'flag', admin: 'roles', seasonal: 'docs' };
const ROLE_DESC = {
  client: 'Sees their own return, documents, and client-visible messages. No firm-internal data.',
  preparer: 'Builds returns, uploads/extracts documents, writes internal notes, messages clients.',
  reviewer: 'Everything a preparer sees, plus review queues across the returns they\'re assigned to check.',
  admin: 'Firm-wide visibility across every return, plus the role guide and staffing view.',
  seasonal: 'Same tools as a preparer, scoped to a smaller set of assigned returns, Jan–Apr only.',
};
const FEATURES = ['Dashboard', 'All returns', 'Internal notes', 'Client messaging', 'Role guide'];
const ROLE_PERMS = {
  client: [false, false, false, true, false],
  preparer: [true, true, true, true, false],
  reviewer: [true, true, true, true, false],
  admin: [true, true, true, true, true],
  seasonal: [true, false, true, true, false],
};

function renderRoleGuide(main) {
  const roles = Object.keys(ROLE_DESC);
  main.innerHTML = `
    <div class="page-head">
      <h1>One product, six roles</h1>
      <p>Same shell, same visual language — navigation, defaults, and what's visible change per role. Click a role to see it live.</p>
    </div>
    <div class="role-diagram">
      ${roles.map(r => `
        <div class="role-tile ${APP.user.role===r?'is-current':''}" onclick="jumpToRole('${r}')">
          <div class="role-tile__icon">${ICON[ROLE_ICON[r]]}</div>
          <div class="role-tile__name">${DATA.ROLE_LABELS[r]}</div>
          <div class="role-tile__desc">${ROLE_DESC[r]}</div>
        </div>`).join('')}
    </div>

    <div class="section-title">Permission matrix</div>
    <div class="card" style="margin-bottom:24px;overflow-x:auto;">
      <table class="dtable">
        <thead><tr><th>Feature</th>${roles.map(r=>`<th>${DATA.ROLE_LABELS[r]}</th>`).join('')}</tr></thead>
        <tbody>
          ${FEATURES.map((f,i) => `<tr><td>${f}</td>${roles.map(r => `<td>${ROLE_PERMS[r][i] ? ICON.check : ICON.lock}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </div>

    <div class="section-title">The dual-role case</div>
    <div class="card card-pad">
      <p style="margin:0 0 10px;">Priya Nair is a Senior Tax Preparer <em>and</em> a client of her own firm — she has a personal 1040 in the system. Rather than a second login, she keeps her preparer shell and gets one extra nav item, <strong>My personal return</strong>, which opens the same simplified, client-style view any other client would see for that one return. Her staff permissions never leak into it, and her personal data never leaks into her staff queues.</p>
      <button class="btn btn-secondary btn-sm" onclick="switchUser('u-priya'); go('my-return')">See it as Priya</button>
    </div>
  `;
}
function jumpToRole(role) {
  const u = DATA.USERS.find(u => u.role === role);
  if (u) switchUser(u.id);
}
