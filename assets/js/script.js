/* DaxxyOS desktop controller: isolated browser-only lab. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], desktop = $('#desktop'), wins = $$('.os-window'), key = 'daxxyos.v2';
  // Build portfolio shortcuts from the public configuration before binding desktop events.
  const reserved = new Set(['terminal', 'recyclebin', 'browser', '__proto__', 'constructor', 'prototype']);
  const container = $('#desktopIcons');
  for (const link of window.CTFCredentials.links || []) {
    try {
      const id = String(link.id || ''), label = String(link.label || '').trim(), url = new URL(link.url);
      if (!/^[A-Za-z0-9_-]+$/.test(id) || reserved.has(id.toLowerCase()) || !label || !['https:', 'http:'].includes(url.protocol)) throw Error('Invalid or duplicate shortcut');
      reserved.add(id.toLowerCase());
      const el = document.createElement('div'); el.className = 'icon'; el.dataset.id = id; el.dataset.url = url.href; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', label);
      const tile = document.createElement('div'); tile.className = 'tile custom-tile'; tile.setAttribute('aria-hidden', 'true');
      if (/^#[0-9a-f]{6}$/i.test(link.color || '')) tile.style.background = link.color;
      const fallback = () => { const text = document.createElement('span'); text.className = 'icon-fallback'; text.textContent = label.slice(0, 2).toUpperCase(); tile.replaceChildren(text); };
      if (typeof link.icon === 'string' && /^\.\/assets\/icons\/[A-Za-z0-9_./-]+\.(svg|png|webp|ico|jpe?g)$/i.test(link.icon) && !link.icon.split('/').includes('..')) {
        const img = document.createElement('img'); img.alt = ''; img.draggable = false; img.addEventListener('error', fallback, { once: true }); img.src = link.icon; tile.append(img);
      } else fallback();
      const name = document.createElement('span'); name.className = 'label'; name.textContent = label; el.append(tile, name); container.insertBefore(el, container.querySelector('[data-id=recyclebin]'));
    } catch (e) { console.warn('DaxxyOS: skipped invalid shortcut', link?.id, e.message); }
  }
  const icons = $$('.desktop-icons .icon');
  const originals = icons.filter(i => !['recyclebin', 'terminal'].includes(i.dataset.id)).map(i => i.dataset.id);
  const defaults = () => ({ deleted: [...originals], knownLinks: [...originals], labels: {}, positions: {}, grid: true, auto: false, wallpaper: 'ocean', steps: [], hintUsage: {}, power: false }); let state = defaults();
  const oldKeys = ['icon-deleted', 'icon-labels', 'icon-order', 'align-grid', 'auto-arrange', 'power-on'];
  try { const params = new URLSearchParams(location.search); if (params.get('utm_source') === 'clever-gang.github.io') { [key, ...oldKeys].forEach(k => localStorage.removeItem(k)); params.delete('utm_source'); history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash); } else { const stored = JSON.parse(localStorage.getItem(key) || 'null'); if (stored && typeof stored === 'object') state = { ...state, ...stored, knownLinks: Array.isArray(stored.knownLinks) ? stored.knownLinks : ["linkedin", "portfolio", "github", "credly", "behance", "Facebook", "Instagram", "YouTube", "TryHackMe", "HackTheBox", "Leetcode", "HackerRank"] }; else if (localStorage.getItem('icon-deleted') !== null) { const old = JSON.parse(localStorage.getItem('icon-deleted')); if (Array.isArray(old)) state.deleted = old; state.labels = JSON.parse(localStorage.getItem('icon-labels') || '{}'); } } } catch { }
  state.deleted = Array.isArray(state.deleted) ? [...new Set(state.deleted.filter(i => originals.includes(i)))] : [...originals]; if (!Array.isArray(state.steps)) state.steps = []; if (!state.steps.includes(4)) { for (const id of originals) if (!state.knownLinks.includes(id) && !state.deleted.includes(id)) state.deleted.push(id); } state.knownLinks = [...originals]; if (!state.labels || typeof state.labels !== 'object') state.labels = {}; if (!state.positions || typeof state.positions !== 'object') state.positions = {}; if (!['ocean', 'dusk', 'forest'].includes(state.wallpaper)) state.wallpaper = 'ocean';
  function save() { try { localStorage.setItem(key, JSON.stringify(state)); } catch { } }
  let z = 10, selected = null, unlocked = false, failures = 0, timer;
  const lab = window.CTFLab, steps = lab.missions;
  state.steps = [...new Set(state.steps.filter(id => steps.some(m => m.id === id)))];
  state.hintUsage = Object.fromEntries(steps.map(m => [m.id, lab.hintCount(m, state.hintUsage)]));
  const snapshot = () => lab.score(state.steps, state.hintUsage);
  const current = () => steps.find(m => !state.steps.includes(m.id));
  const used = m => lab.hintCount(m, state.hintUsage);
  function requestHint(id) { const m = id === undefined ? current() : steps.find(x => x.number === id); if (!m) return id === undefined ? 'All objectives are complete.' : `Invalid objective. Use hint 1 through hint ${steps.length}.`; if (state.steps.includes(m.id)) return 'Objective already complete. No hint deduction applied. ' + m.guidance; const n = used(m); if (n >= m.hints.length) return 'No hints remaining for this objective in this session. ' + m.guidance; state.hintUsage[m.id] = n + 1; save(); progress(); return `Objective ${m.number} · Hint ${n + 1}/${m.hints.length} (−${m.hintCost} points)\n${m.hints[n]}\n${m.guidance}\n${n + 1 === m.hints.length ? 'No further hints available for this objective.' : `${m.hints.length - n - 1} hint(s) remaining.`}`; }
  function submitFlag(key, flag) { if (!key) return { ok: false, message: 'Usage: submit <flag> or submit <mission-id> <flag>. Mission IDs: profile, sqli, phishing, auth, integrity, network, timeline.' }; if (flag === undefined) { flag = key; const matches = lab.detect(flag); if (matches.length > 1) return { ok: false, message: 'Flag matches multiple missions. Specify the mission ID: submit <mission-id> <flag>.' }; if (matches.length !== 1) return { ok: false, message: 'Flag rejected. Review the evidence. Usage: submit <flag> or submit <mission-id> <flag>.' }; key = matches[0]; } const id = lab.validate(key, flag); if (!id) return { ok: false, message: 'Flag rejected. Review the evidence and mission ID.' }; if (state.steps.includes(id)) return { ok: true, message: 'Already verified. No additional points awarded.' }; const m = steps.find(x => x.number === id); markStep(id); return { ok: true, message: `Flag accepted. Objective verified. +${m.points} objective points; ${used(m) * m.hintCost} hint points deducted for this objective. Net score: ${snapshot().net}/${snapshot().total}.` }; }
  function renderResults() { const sc = snapshot(), f = lab.feedback(sc.percent); $('#resultTier').textContent = f.tier; $('#resultPercent').textContent = `${Number(sc.percent.toFixed(1))}%`; $('#resultTitle').textContent = f.title; $('#resultMessage').textContent = f.message; $('#resultScore').textContent = `${sc.net} / ${sc.total}`; $('#resultEarned').textContent = sc.earned; $('#resultDeducted').textContent = `−${sc.deductions}`; $('#resultHints').textContent = sc.hints; const list = $('#resultBreakdown'); list.replaceChildren(); steps.forEach(m => { const row = document.createElement('div'), name = document.createElement('span'), value = document.createElement('strong'); name.textContent = m.title; value.textContent = `${m.points - used(m) * m.hintCost} / ${m.points}`; row.append(name, value); list.append(row); }); }

  function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(timer); timer = setTimeout(() => el.hidden = true, 2600); }
  function progress() { const done = steps.filter(s => state.steps.includes(s.id)), n = done.length, sc = snapshot(); $('#widgetProgress').textContent = `${n} / ${steps.length}`; $('#progressFill').style.width = `${n / steps.length * 100}%`; $('#missionComplete').hidden = n !== steps.length; $('#viewResults').hidden = n !== steps.length; $('#missionScore').textContent = `${sc.net} / ${sc.total} points`; $('#scoreDetails').textContent = `${sc.earned} objective points earned · ${sc.deductions} deducted · ${sc.hints} hints revealed`; const next = current(); $('#hintBtn').disabled = !next || used(next) >= next.hints.length; $('#hintBtn').textContent = !next ? 'All objectives complete' : used(next) >= next.hints.length ? 'No hints remaining for current objective' : 'Hint for current objective'; const list = $('#missionSteps'); list.replaceChildren(); let group = ''; steps.forEach(s => { if (group !== s.group) { group = s.group; const h = document.createElement('h3'); h.className = 'mission-group'; h.textContent = group; list.append(h); } const completed = state.steps.includes(s.id), row = document.createElement('div'); row.className = 'step' + (completed ? ' done' : '');[completed ? '✓' : s.number, s.title, `${s.points} pts`].forEach((t, j) => { const e = document.createElement(j === 2 ? 'small' : 'span'); e.textContent = t; row.append(e); }); list.append(row); const panel = document.createElement('div'); panel.className = 'objective-panel'; if (s.task) { const p = document.createElement('p'); p.className = 'mission-task'; p.textContent = s.task; panel.append(p); } const guidance = document.createElement('p'); guidance.className = 'objective-guidance'; guidance.textContent = s.guidance; panel.append(guidance); const h = document.createElement('button'); h.type = 'button'; h.className = 'secondary objective-hint'; h.dataset.hint = s.number; h.disabled = completed || used(s) >= s.hints.length; h.textContent = completed ? 'Objective complete' : used(s) >= s.hints.length ? 'No hints remaining this session' : `Reveal hint ${used(s) + 1}/${s.hints.length} (−${s.hintCost} pts)`; h.addEventListener('click', () => { requestHint(s.number); list.querySelector(`[data-hint="${s.number}"]`)?.focus({ preventScroll: true }); }); panel.append(h); if (used(s)) { const ol = document.createElement('ol'); ol.className = 'revealed-hints'; s.hints.slice(0, used(s)).forEach(t => { const li = document.createElement('li'); li.textContent = t; ol.append(li); }); panel.append(ol); } if (!completed && ['sqli', 'phishing'].includes(s.key)) { const launch = document.createElement('button'); launch.className = 'secondary'; launch.type = 'button'; launch.textContent = 'Open Clever Browse'; launch.addEventListener('click', () => open('browser')); panel.append(launch); } if (s.key && !completed) { const form = document.createElement('form'); form.className = 'flag-form'; const input = document.createElement('input'); input.type = 'text'; input.placeholder = 'DaxxyOS{...}'; input.required = true; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('aria-label', `Flag for ${s.title}`); const b = document.createElement('button'); b.className = 'primary'; b.textContent = 'Submit flag'; const status = document.createElement('p'); status.className = 'flag-status'; status.setAttribute('role', 'status'); form.append(input, b, status); form.addEventListener('submit', e => { e.preventDefault(); const result = submitFlag(s.key, input.value.trim()); if (!result.ok) status.textContent = result.message; }); panel.append(form); } list.append(panel); }); if (n === steps.length) renderResults(); }
  function markStep(n) { if (steps.some(s => s.id === n) && !state.steps.includes(n)) { state.steps.push(n); $('#hintText').hidden = true; save(); progress(); toast(n === 4 ? 'All shortcuts recovered.' : 'Mission objective completed.'); if (state.steps.length === steps.length) open('results'); } }
  icons.forEach(i => i.dataset.defaultLabel = i.querySelector('.label').textContent.trim()); const label = i => String(state.labels[i.dataset.id] || i.dataset.defaultLabel);
  const visible = () => icons.filter(i => !i.hidden); function grid() { return innerWidth <= 700 ? { w: 86, h: 92, p: 8 } : { w: 104, h: 104, p: 15 }; }
  function point(n) { const { w, h, p } = grid(), rows = Math.max(1, Math.floor((desktop.clientHeight - 2 * p) / h)); return { x: p + Math.floor(n / rows) * w, y: p + n % rows * h }; }
  function place(i, p) { const x = Math.max(0, Math.min(desktop.clientWidth - i.offsetWidth, Number(p.x) || 0)), y = Math.max(0, Math.min(desktop.clientHeight - i.offsetHeight, Number(p.y) || 0)); i.style.left = x + 'px'; i.style.top = y + 'px'; return { x, y }; }
  function arrange() { if (sleeping) return; desktop.classList.toggle('crowded', visible().length > 2); const rank = i => i.dataset.id === 'recyclebin' ? 0 : i.dataset.id === 'terminal' ? 1 : 2; visible().sort((a, b) => rank(a) - rank(b)).forEach((i, n) => place(i, (!state.auto && state.positions[i.dataset.id]) || point(n))); }
  function renderIcons() { icons.forEach(i => { i.hidden = state.deleted.includes(i.dataset.id); i.querySelector('.label').textContent = label(i); i.setAttribute('aria-label', label(i)); }); arrange(); }
  function select(i) { selected = i; icons.forEach(x => x.classList.toggle('selected', x === i)); }
  function focus(w) { wins.forEach(x => x.classList.toggle('focused', x === w)); w.style.zIndex = ++z; $('#activeApp').textContent = w.getAttribute('aria-label'); }
  function fit(w) { if (sleeping) return; if (w.dataset.maximized === 'true') { Object.assign(w.style, { left: '0px', top: '0px', width: desktop.clientWidth + 'px', height: desktop.clientHeight + 'px' }); return; } if (!w.style.width) return; const width = Math.min(parseFloat(w.style.width), desktop.clientWidth - 8), height = Math.min(parseFloat(w.style.height), desktop.clientHeight - 8); Object.assign(w.style, { width: width + 'px', height: height + 'px', left: Math.max(0, Math.min(parseFloat(w.style.left) || 0, desktop.clientWidth - width)) + 'px', top: Math.max(0, Math.min(parseFloat(w.style.top) || 0, desktop.clientHeight - height)) + 'px' }); }
  function dock(id, on) { $(`.dock [data-open="${id}"]`)?.classList.toggle('running', on); }
  // Enter focus mode from a mission launch without toggling an active fullscreen off.
  async function enterMissionFullscreen() {
    if (document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      toast('Fullscreen is unavailable. Mission Control is still open.');
    }
  }
  function open(id) { const w = $(`[data-window="${id}"]`); if (!w) return; if (id === 'results' && state.steps.length !== steps.length) return; if (!w.style.width) { const [a, b] = { terminal: [730, 480], recyclebin: [610, 470], mission: [680, 670], settings: [475, 400], results: [640, 700], browser: [920, 720] }[id]; const width = Math.min(a, desktop.clientWidth - 16), height = Math.min(b, desktop.clientHeight - 16); Object.assign(w.style, { width: width + 'px', height: height + 'px', left: Math.max(8, (desktop.clientWidth - width) * .38) + 'px', top: Math.max(8, (desktop.clientHeight - height) * .4) + 'px' }); } fit(w); w.hidden = false; focus(w); dock(id, true); if (id === 'mission') void enterMissionFullscreen(); if (id === 'terminal') window.DaxxyTerminal?.focus(); if (id === 'recyclebin') { renderBin(); if (!unlocked) $('#recycleBinPasswordInput').focus(); } }
  function closeWindow(id, min = false) { const w = $(`[data-window="${id}"]`); w.hidden = true; if (!min) { dock(id, false); if (id === 'terminal') window.DaxxyTerminal?.endSession(); if (id === 'recyclebin') { unlocked = false; failures = 0; $('#recycleBinPasswordInput').value = ''; $('#recycleBinErrorMsg').textContent = ''; renderBin(); } } const next = wins.filter(w => !w.hidden).sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0]; if (next) focus(next); else $('#activeApp').textContent = 'Desktop'; }
  function maximize(w) { if (w.dataset.maximized === 'true') { Object.assign(w.style, JSON.parse(w.dataset.geometry)); w.dataset.maximized = 'false'; } else { const { left, top, width, height } = w.style; w.dataset.geometry = JSON.stringify({ left, top, width, height }); w.dataset.maximized = 'true'; } fit(w); }
  function pointerDrag(el, e, move, end = () => { }) { el.setPointerCapture(e.pointerId); const start = { x: e.clientX, y: e.clientY }; const handler = ev => move(ev.clientX - start.x, ev.clientY - start.y); const stop = ev => { el.removeEventListener('pointermove', handler); el.removeEventListener('pointerup', stop); el.removeEventListener('pointercancel', stop); end(ev); }; el.addEventListener('pointermove', handler); el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop); }
  wins.forEach(w => { w.addEventListener('pointerdown', () => focus(w)); $$('[data-action]', w).forEach(b => b.addEventListener('click', () => b.dataset.action === 'maximize' ? maximize(w) : closeWindow(w.dataset.window, b.dataset.action === 'minimize'))); const bar = $('.window-bar', w); bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) maximize(w); });[bar, $('.resize-handle', w)].forEach((el, idx) => el.addEventListener('pointerdown', e => { if (e.button !== 0 || e.target.closest('button') || w.dataset.maximized === 'true') return; e.preventDefault(); const x = w.offsetLeft, y = w.offsetTop, a = w.offsetWidth, b = w.offsetHeight; pointerDrag(el, e, (dx, dy) => { if (idx) { w.style.width = Math.min(desktop.clientWidth - x, Math.max(290, a + dx)) + 'px'; w.style.height = Math.min(desktop.clientHeight - y, Math.max(220, b + dy)) + 'px'; } else { w.style.left = Math.max(0, Math.min(desktop.clientWidth - a, x + dx)) + 'px'; w.style.top = Math.max(0, Math.min(desktop.clientHeight - b, y + dy)) + 'px'; } }); })); });
  function launch(i) { if (['terminal', 'recyclebin'].includes(i.dataset.id)) open(i.dataset.id); else window.open(i.dataset.url, '_blank', 'noopener,noreferrer'); }
  icons.forEach(i => { i.addEventListener('click', () => select(i)); i.addEventListener('dblclick', () => launch(i)); i.addEventListener('keydown', e => { if (['Enter', ' '].includes(e.key)) { e.preventDefault(); launch(i); } }); i.addEventListener('pointerdown', e => { if (e.button !== 0) return; select(i); const x = i.offsetLeft, y = i.offsetTop; let moved = false; pointerDrag(i, e, (dx, dy) => { if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (moved && !state.auto) place(i, { x: x + dx, y: y + dy }); }, ev => { if (moved && !state.auto) { let p = { x: i.offsetLeft, y: i.offsetTop }; if (state.grid) { const { w, h, p: pad } = grid(); p = { x: pad + Math.max(0, Math.round((p.x - pad) / w)) * w, y: pad + Math.max(0, Math.round((p.y - pad) / h)) * h }; } const final = place(i, p), other = visible().find(o => o !== i && Math.abs(o.offsetLeft - final.x) < i.offsetWidth * .7 && Math.abs(o.offsetTop - final.y) < i.offsetHeight * .7); if (other && state.grid) state.positions[other.dataset.id] = place(other, { x, y }); state.positions[i.dataset.id] = final; save(); } else if (ev.type === 'pointerup' && e.pointerType === 'touch') launch(i); }); }); });
  const dialog = $('#actionDialog'); function ask(title, text, value = null, ok = 'Continue') { return new Promise(resolve => { $('#dialogTitle').textContent = title; $('#dialogText').textContent = text; const i = $('#dialogInput'); i.hidden = value === null; i.value = value || ''; $('#dialogOK').textContent = ok; dialog.returnValue = 'cancel'; dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok' ? (value === null ? true : i.value.trim()) : false), { once: true }); dialog.showModal(); if (value !== null) { i.focus(); i.select(); } }); }
  async function rename(i) { const v = await ask('Rename shortcut', 'Enter a new display name.', label(i), 'Rename'); if (typeof v === 'string' && v) { state.labels[i.dataset.id] = v; save(); renderIcons(); } }
  async function remove(i) { if (!originals.includes(i.dataset.id)) { toast('System shortcuts cannot be deleted.'); return; } if (await ask('Move to Recycle Bin?', `Move ${label(i)} to the Recycle Bin?`, null, 'Move')) { if (!state.deleted.includes(i.dataset.id)) state.deleted.push(i.dataset.id); delete state.positions[i.dataset.id]; save(); select(null); renderIcons(); renderBin(); toast('Shortcut moved to Recycle Bin.'); } }
  function restore(ids) { if (!unlocked) return; state.deleted = state.deleted.filter(id => !ids.includes(id)); state.positions = {}; save(); renderIcons(); renderBin(); if (!state.deleted.length) markStep(4); else toast(`${ids.length} shortcut restored.`); }
  function renderBin() { const list = $('#recycleBinList'); $('#recycleBinPasswordWrap').hidden = unlocked; list.hidden = !unlocked; $('#restoreAllBtn').disabled = !unlocked || !state.deleted.length; $('#binStatus').textContent = unlocked ? `${state.deleted.length} deleted shortcuts` : 'Storage locked'; list.replaceChildren(); if (!unlocked) return; if (!state.deleted.length) { const p = document.createElement('p'); p.textContent = 'Recycle Bin is empty. All shortcuts are restored.'; p.className = 'muted'; list.append(p); return; } state.deleted.forEach(id => { const i = icons.find(x => x.dataset.id === id); if (!i) return; const row = document.createElement('div'), name = document.createElement('span'), b = document.createElement('button'); row.className = 'bin-item'; name.className = 'bin-name'; name.textContent = label(i); b.className = 'secondary'; b.textContent = 'Restore'; b.addEventListener('click', () => restore([id])); row.append($('.tile', i).cloneNode(true), name, b); list.append(row); }); }
  $('#recycleBinPasswordWrap').addEventListener('submit', e => { e.preventDefault(); const i = $('#recycleBinPasswordInput'); if (i.value === window.CTFCredentials.recycleBinPassword) { unlocked = true; failures = 0; i.value = ''; $('#recycleBinErrorMsg').textContent = ''; markStep(3); renderBin(); if (!state.deleted.length) markStep(4); } else { failures++; $('#recycleBinErrorMsg').textContent = failures >= 3 ? 'Incorrect password. Explore the terminal for the hidden clue.' : 'Incorrect password. Try again.'; i.select(); } });
  $('#restoreAllBtn').addEventListener('click', () => restore([...state.deleted])); $('#hintBtn').addEventListener('click', () => { const t = $('#hintText'); t.hidden = false; t.textContent = requestHint(); });
  function settings() { document.body.dataset.wallpaper = state.wallpaper; $('#wallpaperSelect').value = state.wallpaper; $('#wallpaperValue').textContent = $('#wallpaperSelect').selectedOptions[0]?.textContent || 'Ocean glass'; $('#gridToggle').checked = state.grid; $('#autoToggle').checked = state.auto; }
  function toggleGrid() { state.grid = !state.grid; if (!state.grid) state.auto = false; state.positions = {}; save(); settings(); arrange(); } function toggleAuto() { state.auto = !state.auto; if (state.auto) state.grid = true; state.positions = {}; save(); settings(); arrange(); }
  $('#gridToggle').addEventListener('change', toggleGrid); $('#autoToggle').addEventListener('change', toggleAuto); $('#wallpaperSelect').addEventListener('change', e => { state.wallpaper = e.target.value; save(); settings(); }); $('#fullscreenBtn').addEventListener('click', async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); } catch { toast('Fullscreen is unavailable.'); } });
  async function reset() { if (await ask('Reset the challenge?', 'Progress, shortcuts and settings will return to their initial state.', null, 'Reset')) { try { [key, ...oldKeys].forEach(k => localStorage.removeItem(k)); } catch { } state = defaults(); save(); location.reload(); } } $('#resetBtn').addEventListener('click', reset); $('#resultReset').addEventListener('click', reset);
  // The boot login is presentation only: no real credentials or authentication.
  const powerOverlay = $('#powerOverlay'), powerBtn = $('#powerBtn'), bootLogin = $('#bootLogin'), bootUsername = $('#bootUsername'), bootPassword = $('#bootPassword'), bootLoginBtn = $('#bootLoginBtn'), bootLoading = $('#bootLoading');
  let bootRun = 0, sleeping = false, lastAppFocus = null, sleepViewport = null;
  // Independent of mission progress: resetting the lab must not reset onboarding.
  const bootKey = 'daxxyos.boot.completed';
  // One-shot, per-tab marker: explicit power actions differ from normal refresh.
  const restartKey = 'daxxyos.restart.login';
  function takePowerAction() {
    try {
      const pending = sessionStorage.getItem(restartKey);
      sessionStorage.removeItem(restartKey);
      return pending;
    } catch { return false; }
  }
  function hasBooted() { try { return localStorage.getItem(bootKey) === '1' && document.cookie.split(';').some(c => c.trim() === bootKey + '=1'); } catch { return false; } }
  function rememberBoot() {
    try { localStorage.setItem(bootKey, '1'); } catch { }
    try { document.cookie = bootKey + '=1; Path=/; Max-Age=34560000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : ''); } catch { }
  }
  function power(on, loginOnly = false) {
    const action = takePowerAction();
    if (action === 'shutdown') on = false;
    if (on && action === '1') {
      power(false, true);
      void boot();
      return;
    }
    bootRun++; state.power = on; save(); powerOverlay.hidden = on; $('#workspace').inert = !on;
    bootLogin.hidden = true; bootUsername.value = ''; bootPassword.value = ''; bootLoginBtn.disabled = false; bootLoading.hidden = true; powerBtn.hidden = on || loginOnly;
    if (on) { desktop.focus({ preventScroll: true }); }
    else { wins.forEach(w => closeWindow(w.dataset.window)); hideMenu(); select(null); $('#toast').hidden = true; if (!loginOnly) powerBtn.focus({ preventScroll: true }); }
  }
  const bootWait = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function boot() {
    if (state.power || !bootLogin.hidden) return;
    const run = ++bootRun; powerBtn.hidden = true; bootLogin.hidden = false;
    await bootWait(250); if (run !== bootRun) return;
    for (const character of 'daxxyOS') { bootUsername.value += character; await bootWait(75); if (run !== bootRun) return; }
    await bootWait(140); if (run !== bootRun) return;
    const password = Array.from(crypto.getRandomValues(new Uint8Array(10)), n => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[n % 62]).join('');
    for (const character of password) { bootPassword.value += character; await bootWait(45); if (run !== bootRun) return; }
    await bootWait(180); if (run !== bootRun) return;
    bootLoginBtn.disabled = true; bootLoading.hidden = false;
    await bootWait(850); if (run !== bootRun) return;
    rememberBoot(); power(true);
  }
  // Sleep is a presentation-only overlay, not a reload or a cold boot.
  document.addEventListener('focusin', e => {
    if (e.target.closest?.('.os-window')) lastAppFocus = e.target;
  });
  function sleepDesktop() {
    if (!state.power || sleeping) return;
    hideMenu();
    save();
    sleeping = true;
    sleepViewport = [desktop.clientWidth, desktop.clientHeight];
    state.power = false;
    $('#workspace').inert = true;
    powerOverlay.hidden = false;
    bootLogin.hidden = true;
    powerBtn.hidden = false;
    powerBtn.setAttribute('aria-label', 'Wake desktop');
    powerBtn.focus({ preventScroll: true });
  }
  function wakeDesktop() {
    if (!sleeping) return;
    sleeping = false;
    state.power = true;
    powerOverlay.hidden = true;
    powerBtn.hidden = true;
    powerBtn.setAttribute('aria-label', 'Power on');
    $('#workspace').inert = false;
    if (sleepViewport && (sleepViewport[0] !== desktop.clientWidth || sleepViewport[1] !== desktop.clientHeight)) {
      arrange();
      wins.forEach(fit);
    }
    sleepViewport = null;
    save();
    const active = wins.find(w => !w.hidden && w.classList.contains('focused'));
    if (active?.contains(lastAppFocus) && !lastAppFocus.closest('[hidden], [inert]') && !lastAppFocus.matches(':disabled')) {
      lastAppFocus.focus({ preventScroll: true });
    } else if (active?.dataset.window === 'terminal') {
      window.DaxxyTerminal?.focus();
    } else {
      desktop.focus({ preventScroll: true });
    }
  }
  powerBtn.addEventListener('click', () => sleeping ? wakeDesktop() : boot());
  async function restart() {
    if (!await ask('Restart desktop?', 'Your mission progress will be saved.', null, 'Restart')) return;
    save();
    try {
      sessionStorage.setItem(restartKey, '1');
    } catch {
      // Storage-restricted browsers can still replay login in the current page.
      power(false, true);
      void boot();
      return;
    }
    location.reload();
  }
  async function shutdown() {
    if (!await ask('Shut down desktop?', 'Your mission progress will be saved.', null, 'Shut down')) return;
    save();
    try {
      sessionStorage.setItem(restartKey, 'shutdown');
    } catch {
      power(false);
      return;
    }
    location.reload();
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied to clipboard.'); } catch { toast('Clipboard unavailable.'); } }
  const menu = $('#iconContextMenu');
  let anchoredMenu = null;
  function hideMenu() { menu.hidden = true; if (anchoredMenu) anchoredMenu.setAttribute('aria-expanded', 'false'); anchoredMenu = null; }
  function showMenu(x, y, items) { hideMenu(); menu.replaceChildren(); items.forEach(item => { if (!item) { menu.append(document.createElement('hr')); return; } const [glyph, text, fn, danger] = item, b = document.createElement('button'); b.setAttribute('role', 'menuitem'); if (danger) b.className = 'danger';[glyph, text].forEach(t => { const s = document.createElement('span'); s.textContent = t; b.append(s); }); b.addEventListener('click', () => { hideMenu(); fn(); }); menu.append(b); }); menu.hidden = false; menu.style.left = Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4)) + 'px'; menu.style.top = Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4)) + 'px'; menu.querySelector('button')?.focus({ preventScroll: true }); }
  // Reuse the same styled menu for the wallpaper picker and power actions.
  function toggleAnchoredMenu(button, items) {
    if (anchoredMenu === button && !menu.hidden) { hideMenu(); return; }
    const rect = button.getBoundingClientRect();
    showMenu(rect.left, rect.bottom + 5, items);
    menu.style.left = Math.max(4, Math.min(rect.right - menu.offsetWidth, innerWidth - menu.offsetWidth - 4)) + 'px';
    if (rect.bottom + 5 + menu.offsetHeight > innerHeight && rect.top > menu.offsetHeight + 5) {
      menu.style.top = (rect.top - menu.offsetHeight - 5) + 'px';
    }
    anchoredMenu = button;
    button.setAttribute('aria-expanded', 'true');
  }
  const desktopItems = () => [['↗', 'Open Terminal', () => open('terminal')], ['◎', 'Mission Control', () => open('mission')], null, [state.grid ? '✓' : '□', 'Align icons to grid', toggleGrid], [state.auto ? '✓' : '□', 'Auto arrange icons', toggleAuto], ['↻', 'Refresh desktop', () => { renderIcons(); toast('Desktop refreshed.'); }], null, ['⚙', 'Personalize', () => open('settings')]];
  const iconItems = i => [['↗', 'Open', () => launch(i)], ...(originals.includes(i.dataset.id) ? [['▣', 'Copy link', () => copy(i.dataset.url)]] : []), null, ['✎', 'Rename', () => rename(i)], ['⌫', 'Move to Recycle Bin', () => remove(i), true]];
  $('#terminalOutput').addEventListener('contextmenu', e => { e.preventDefault(); const input = $('#terminalInput'); const selection = window.getSelection()?.toString() || ''; showMenu(e.clientX, e.clientY, [['▣', 'Copy selection', () => selection ? copy(selection) : toast('Select terminal text to copy.')], ['▤', 'Paste', async () => { try { const text = await navigator.clipboard.readText(); input.focus(); input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end'); } catch { toast('Clipboard access unavailable. Use your keyboard paste shortcut.'); } }], ['↻', 'Clear screen', () => { $('#terminalLog').replaceChildren(); input.focus(); }]]); });
  desktop.addEventListener('contextmenu', e => { if (e.target.closest('.os-window,.desktop-widget')) return; e.preventDefault(); const i = e.target.closest('.icon'); select(i); showMenu(e.clientX, e.clientY, i ? iconItems(i) : desktopItems()); }); desktop.addEventListener('click', e => { if (!e.target.closest('.icon,.os-window,.desktop-widget')) select(null); }); document.addEventListener('pointerdown', e => { if (!e.target.closest('#iconContextMenu,#powerMenuBtn,#wallpaperMenuBtn')) hideMenu(); });
  // Suppress the browser menu inside the simulated OS without stopping custom handlers.
  document.addEventListener('contextmenu', e => {
    if (e.target instanceof Element && e.target.closest('#workspace, #iconContextMenu, #actionDialog, #powerOverlay')) {
      e.preventDefault();
    }
  }, true);
  // Reserve Tab for terminal completion and visible Clever Browse controls.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault(); // Also blocks focus escape during terminal password/busy states.
    const target = e.target;
    const terminal = $('#terminalModal'), browser = $('#browserModal');
    if (state.power && !terminal.hidden && terminal.classList.contains('focused') && terminal.contains(target)) {
      const input = $('#terminalInput');
      if (target !== input) input.focus({ preventScroll: true });
      return; // The terminal input's existing handler still performs completion.
    }
    if (!state.power || browser.hidden || !browser.classList.contains('focused') || !browser.contains(target)) return;
    const controls = $$('button, input, select, textarea, a[href], [tabindex]', browser)
      .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[hidden], [inert]') &&
        el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    if (!controls.length) return;
    const index = controls.indexOf(document.activeElement);
    const next = index < 0 ? (e.shiftKey ? controls.length - 1 : 0) :
      (index + (e.shiftKey ? -1 : 1) + controls.length) % controls.length;
    controls[next].focus();
  }, true);
  document.addEventListener('keydown', e => { if (!state.power) return; if (e.key === 'Escape') hideMenu(); if (!menu.hidden && ['ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); const bs = $$('button', menu), idx = bs.indexOf(document.activeElement); bs[(idx + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length]?.focus(); } if (e.target.closest('input,textarea,select,dialog,.os-window') || !menu.hidden) return; if (e.key === 'Delete' && selected) remove(selected); if (e.key === 'F2' && selected) { e.preventDefault(); rename(selected); } if (e.key === 'F5') { e.preventDefault(); renderIcons(); } if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = selected?.getBoundingClientRect(); showMenu(r?.left || 20, r?.bottom || 50, selected ? iconItems(selected) : desktopItems()); } });
  $$('#workspace [data-open]').forEach(b => b.addEventListener('click', () => open(b.dataset.open))); $('#systemMenu').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); showMenu(r.left, r.bottom + 3, [['◎', 'Mission Control', () => open('mission')], ['⚙', 'System Settings', () => open('settings')]]); }); $$('[data-menu]').forEach(b => b.addEventListener('click', e => { const r = b.getBoundingClientRect(); showMenu(r.left, r.bottom + 3, b.dataset.menu === 'view' ? desktopItems() : [['↗', 'Open Terminal', () => open('terminal')], ['◎', 'Mission Control', () => open('mission')], null, ['↻', 'Reset CTF session', reset]]); })); $('#controlCenter').addEventListener('click', () => open('settings'));
  $('#wallpaperMenuBtn').addEventListener('click', e => {
    const button = e.currentTarget, select = $('#wallpaperSelect');
    toggleAnchoredMenu(button, [...select.options].map(option => [
      option.value === select.value ? '✓' : ' ', option.textContent, () => {
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        button.focus({ preventScroll: true });
      }
    ]));
  });
  $('#powerMenuBtn').addEventListener('click', e => {
    toggleAnchoredMenu(e.currentTarget, [
      ['☾', 'Sleep', sleepDesktop],
      ['↻', 'Restart desktop', restart],
      null,
      ['⏻', 'Shut down', shutdown, true]
    ]);
  });
  function tick() { $('#clockCenter').textContent = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date()); } tick(); setInterval(tick, 15000); window.addEventListener('resize', () => { arrange(); wins.forEach(fit); }); save(); renderIcons(); progress(); renderBin(); settings(); const returning = hasBooted(); if (returning) rememberBoot(); power(returning); window.DaxxyOS = { markStep, closeWindow, toast, completed: () => [...state.steps], requestHint, submitFlag, score: snapshot, hintRemaining: id => { const m = steps.find(s => s.id === id); return m ? m.hints.length - used(m) : 0; }, showResults: () => open('results') };
})();
