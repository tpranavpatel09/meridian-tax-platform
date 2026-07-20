/* ============================================================
   MERIDIAN — CORE APP (state, shell, router, shared helpers)
   View-specific rendering lives in views.js
   ============================================================ */

const APP = {
  user: null,
  route: { view: 'dashboard', params: {} },
  history: [],              // simple "came from" stack for orientation (#4)
  trace: { selectedField: null, activeDoc: null },
  lib: { search: '', category: 'all', typeFilter: 'all' },
  dash: { filter: 'all' },
  activeThread: null,
};

/* ---------- BOOT ---------- */
document.addEventListener('DOMContentLoaded', () => {
  const savedUserId = localStorage.getItem('meridian_user'); // demo-only persistence, see README
  APP.user = DATA.USERS.find(u => u.id === savedUserId) || DATA.USERS[0];
  buildShell();
  window.addEventListener('hashchange', route);
  route();
  window.addEventListener('resize', () => drawTraceThread());
});

/* ---------- ROLE-AWARE NAV CONFIG ---------- */
function navItemsFor(user) {
  if (user.role === 'client') {
    const items = [];
    if (user.isNewClient) items.push({ id: 'onboarding', label: 'Get started', icon: 'home' });
    items.push({ id: 'my-return', label: 'My return', icon: 'returns' });
    items.push({ id: 'documents', label: 'Documents', icon: 'docs' });
    items.push({ id: 'messages', label: 'Messages', icon: 'messages', badge: unreadForUser(user) });
    return items;
  }
  // staff roles (preparer / reviewer / admin / seasonal)
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'returns', label: 'Returns', icon: 'returns' },
    { id: 'documents', label: 'Documents', icon: 'docs' },
    { id: 'messages', label: 'Messages', icon: 'messages', badge: openThreadCount() },
  ];
  if (user.role === 'admin') items.push({ id: 'roles', label: 'Role guide', icon: 'roles' });
  if (user.staffReturnIds) items.push({ id: 'my-return', label: 'My personal return', icon: 'home' });
  return items;
}
function unreadForUser() { return DATA.MESSAGE_THREADS.filter(t => t.status === 'open').length; }
function openThreadCount() { return DATA.MESSAGE_THREADS.filter(t => t.status === 'open').length; }

/* ---------- SHELL ---------- */
function buildShell() {
  document.getElementById('shell-root').innerHTML = `
    <div class="brand">
      ${ICON.mark}
      <span class="brand__name">Meridian</span>
    </div>
    <div class="topbar" id="topbar"></div>
    <nav class="rail" id="rail"></nav>
    <main class="main" id="main" tabindex="-1"></main>
    <div class="drawer-backdrop" id="drawer-backdrop" onclick="closeDrawer()"></div>
    <aside class="drawer" id="drawer"></aside>
    <svg id="trace-svg"><defs></defs></svg>
    <div id="toast"></div>
  `;
  renderTopbar();
  renderRail();
}

function renderRail() {
  const items = navItemsFor(APP.user);
  document.getElementById('rail').innerHTML = `
    <div class="rail__section" style="flex:1">
      <div class="rail__label">${DATA.ROLE_LABELS[APP.user.role]}</div>
      ${items.map(it => `
        <button class="rail__item ${APP.route.view === it.id ? 'is-active' : ''}" onclick="go('${it.id}')">
          ${ICON[it.icon]}<span>${it.label}</span>
          ${it.badge ? `<span class="rail__badge">${it.badge}</span>` : ''}
        </button>`).join('')}
    </div>
    <div class="rail__foot">
      Signed in as <strong style="color:#fff">${APP.user.name}</strong><br>
      ${APP.user.title}
    </div>
  `;
}

function renderTopbar() {
  document.getElementById('topbar').innerHTML = `
    <div class="breadcrumb" id="breadcrumb"></div>
    <div style="display:flex;align-items:center;gap:14px;flex-shrink:0;">
      <button class="btn btn-ghost btn-sm" title="Notifications" style="padding:6px;">${ICON.bell}</button>
      <div class="role-switch">
        <button class="role-switch__btn" onclick="toggleRoleMenu(event)">
          <span class="avatar">${APP.user.initials}</span>
          <span class="role-switch__meta">
            <div class="role-switch__name">${APP.user.name}</div>
            <div class="role-switch__role">${DATA.ROLE_LABELS[APP.user.role]}</div>
          </span>
          ${ICON.chevron}
        </button>
        <div class="role-menu" id="role-menu">
          <div class="eyebrow" style="padding:6px 8px 4px;">Switch account (demo)</div>
          ${DATA.USERS.map(u => `
            <button class="role-menu__item ${u.id === APP.user.id ? 'is-current' : ''}" onclick="switchUser('${u.id}')">
              <span class="avatar">${u.initials}</span>
              <span>
                <div style="font-weight:600;font-size:12.5px;">${u.name}</div>
                <div class="role-menu__hint">${u.title}</div>
              </span>
            </button>`).join('')}
          <hr class="role-menu__divider">
          <div class="role-menu__hint" style="padding:4px 8px 6px;">Six roles share this shell — nav, permissions and defaults change per role. Priya (preparer) also has a personal return, showing the dual-role case.</div>
        </div>
      </div>
    </div>
  `;
}

function toggleRoleMenu(e) {
  e.stopPropagation();
  document.getElementById('role-menu').classList.toggle('is-open');
}
document.addEventListener('click', () => document.getElementById('role-menu')?.classList.remove('is-open'));

function switchUser(id) {
  APP.user = DATA.USERS.find(u => u.id === id);
  localStorage.setItem('meridian_user', id);
  renderRail();
  renderTopbar();
  const defaultView = APP.user.role === 'client' ? (APP.user.isNewClient ? 'onboarding' : 'my-return') : 'dashboard';
  go(defaultView, {}, true);
  toast(`Switched to ${APP.user.name} — ${DATA.ROLE_LABELS[APP.user.role]} view`);
}

/* ---------- ROUTER ---------- */
// Deep-linkable hash routes, e.g. #/return/r-1040-maria/trace, #/documents?doc=doc-14
function go(view, params = {}, replace = false) {
  const q = Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : '';
  const hash = `#/${view}${q}`;
  if (replace) { history.replaceState(null, '', hash); route(); } else { window.location.hash = hash; }
}
// Path-style deep link for a specific return + tab, e.g. #/return/r-1040-maria/trace
function goReturn(id, tab) {
  window.location.hash = `#/return/${id}/${tab || 'overview'}`;
}

function route() {
  const raw = window.location.hash.replace(/^#\//, '') || (APP.user.role === 'client' ? (APP.user.isNewClient ? 'onboarding' : 'my-return') : 'dashboard');
  const [pathPart, queryPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const view = parts[0] || 'dashboard';
  const params = Object.fromEntries(new URLSearchParams(queryPart || ''));
  APP.route = { view, parts, params };
  closeDrawer();
  renderRail();
  renderBreadcrumb();
  renderView();
  document.getElementById('main').scrollTop = 0;
}

function renderBreadcrumb() {
  const crumbs = buildCrumbs();
  document.getElementById('breadcrumb').innerHTML = crumbs.map((c, i) => {
    const isLast = i === crumbs.length - 1;
    return `${i > 0 ? `<span class="sep">/</span>` : ''}${isLast ? `<span class="current">${c.label}</span>` : `<button onclick="${c.action}">${c.label}</button>`}`;
  }).join('');
}

function buildCrumbs() {
  const { view, parts, params } = APP.route;
  const home = APP.user.role === 'client' ? { label: 'Meridian', action: `go('${APP.user.isNewClient ? 'onboarding' : 'my-return'}')` } : { label: 'Meridian', action: `go('dashboard')` };
  const crumbs = [home];
  if (view === 'dashboard') crumbs.push({ label: 'Dashboard' });
  else if (view === 'returns') crumbs.push({ label: 'Returns' });
  else if (view === 'return') {
    const ret = DATA.RETURNS.find(r => r.id === parts[1]);
    crumbs.push({ label: 'Returns', action: `go('returns')` });
    crumbs.push({ label: ret ? ret.entity : 'Return' });
  } else if (view === 'my-return') {
    crumbs.push({ label: 'My return' });
  } else if (view === 'documents') {
    crumbs.push({ label: 'Document library' });
    if (params.doc) crumbs.push({ label: docLabel(params.doc) });
  } else if (view === 'messages') {
    crumbs.push({ label: 'Messages' });
  } else if (view === 'onboarding') {
    crumbs.push({ label: 'Get started' });
  } else if (view === 'roles') {
    crumbs.push({ label: 'Role guide' });
  }
  return crumbs;
}
function docLabel(id) { const d = DATA.DOCUMENTS.find(x => x.id === id); return d ? d.name : id; }

/* ---------- SHARED COMPONENTS ---------- */
function statusPill(statusKey, audience) {
  const meta = DATA.STATUS_META[statusKey];
  const label = audience === 'client' ? meta.client : meta.internal;
  return `<span class="pill pill--${meta.tone}">${label}</span>`;
}

function statusTimeline(statusKey) {
  const meta = DATA.STATUS_META[statusKey];
  return `<div class="timeline">
    ${DATA.STATUS_STEPS.map((label, i) => {
      const done = i < meta.step || (i === meta.step && meta.tone === 'green');
      const current = i === meta.step && meta.tone !== 'green';
      return `<div class="timeline__step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}">
        <div class="timeline__line"></div>
        <div class="timeline__dot"></div>
        <div class="timeline__label">${label}</div>
      </div>`;
    }).join('')}
  </div>`;
}

function dataBadge(state) {
  const map = {
    ai_extracted: { cls: 'ai', icon: 'sparkle', label: 'AI-extracted' },
    verified: { cls: 'verified', icon: 'check', label: 'Verified' },
    locked: { cls: 'locked', icon: 'lock', label: 'Locked' },
    needs_review: { cls: 'review', icon: 'flag', label: 'Needs review' },
  };
  const m = map[state];
  return `<span class="dbadge dbadge--${m.cls}">${ICON[m.icon]}${m.label}</span>`;
}

function avatarFor(userId) {
  const u = DATA.USERS.find(x => x.id === userId);
  if (!u) return `<span class="avatar" style="background:var(--ink-faint)">?</span>`;
  return `<span class="avatar" title="${u.name}">${u.initials}</span>`;
}
function nameFor(userId) { const u = DATA.USERS.find(x => x.id === userId); return u ? u.name : userId; }

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('is-shown');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('is-shown'), 2600);
}

/* ---------- DRAWER (used for "connected item" quick views) ---------- */
function openDrawer(html) {
  document.getElementById('drawer').innerHTML = html;
  document.getElementById('drawer').classList.add('is-open');
  document.getElementById('drawer-backdrop').classList.add('is-open');
}
function closeDrawer() {
  document.getElementById('drawer')?.classList.remove('is-open');
  document.getElementById('drawer-backdrop')?.classList.remove('is-open');
}

/* ---------- CONNECTED ITEMS (challenge 4: cross-object navigation) ---------- */
function connectedItemsFor(returnId, excludeType) {
  const items = [];
  DATA.DOCUMENTS.filter(d => d.returnId === returnId).slice(0, 3).forEach(d =>
    items.push({ type: 'document', icon: 'docs', label: d.name, action: `openDocDrawer('${d.id}')` }));
  DATA.MESSAGE_THREADS.filter(t => t.returnId === returnId).forEach(t =>
    items.push({ type: 'message', icon: 'messages', label: t.subject, action: `go('messages', {thread: '${t.id}'})` }));
  DATA.TASKS.filter(t => t.returnId === returnId).slice(0, 3).forEach(t =>
    items.push({ type: 'task', icon: 'clip', label: t.title, action: `goReturn('${returnId}')` }));
  return items.filter(i => i.type !== excludeType);
}
function connectedItemsHTML(returnId, excludeType) {
  const items = connectedItemsFor(returnId, excludeType);
  if (!items.length) return `<div style="color:var(--ink-soft);font-size:12.5px;">No connected items yet.</div>`;
  return `<div class="connected-list">${items.map(i => `
    <div class="connected-item" onclick="${i.action}">
      <span class="connected-item__icon">${ICON[i.icon]}</span>
      <span>${i.label}</span>
    </div>`).join('')}</div>`;
}

function openDocDrawer(docId) {
  const d = DATA.DOCUMENTS.find(x => x.id === docId);
  if (!d) return;
  const ret = DATA.RETURNS.find(r => r.id === d.returnId);
  openDrawer(`
    <div class="drawer__head">
      <div>
        <div class="eyebrow">${d.type}</div>
        <h3 style="font-size:16px;margin-top:2px;">${d.name}</h3>
      </div>
      <button class="drawer__close" onclick="closeDrawer()">✕</button>
    </div>
    <div class="drawer__body">
      <div class="doc-sheet" style="margin-bottom:16px;">${fakeDocSheetRows()}</div>
      <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
        <span class="pill pill--neutral">${d.pages} page${d.pages > 1 ? 's' : ''}</span>
        <span class="pill ${d.reviewed ? 'pill--green' : 'pill--amber'}">${d.reviewed ? 'Reviewed' : 'Needs review'}</span>
        ${d.flagged ? `<span class="pill pill--red">Flagged</span>` : ''}
      </div>
      <div class="section-title">On return</div>
      <div class="connected-item" style="margin-bottom:16px;" onclick="closeDrawer(); goReturn('${ret.id}')">
        <span class="connected-item__icon">${ICON.returns}</span>
        <span>${ret.entity} — ${ret.form}</span>
      </div>
      <div class="section-title">Connected items</div>
      ${connectedItemsHTML(d.returnId, 'document')}
    </div>
  `);
}
function fakeDocSheetRows() {
  const rows = ['Payer / Employer', 'Recipient', 'Tax year', 'Box 1', 'Box 2', 'Account #'];
  return rows.map(r => `<div class="doc-sheet__row"><span>${r}</span><span>••••••</span></div>`).join('');
}
