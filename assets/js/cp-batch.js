/* ClaimPilot batch validation page, claim review modal and overview sync. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const { esc, formatDate, formatMoney, formatDuration, formatDateTime, timeAgo, formatMoney: money } = CP;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => Array.from(root.querySelectorAll(s));

  function withButtonBusy(btn, busyText, fn, delay) {
    if (!btn || btn.dataset.busy) return;
    btn.dataset.busy = '1';
    const prev = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader-circle"></i> ' + busyText;
    if (typeof iconRefresh === 'function') iconRefresh();
    setTimeout(() => {
      try { fn(); } finally {
        btn.disabled = false;
        delete btn.dataset.busy;
        btn.innerHTML = prev;
        if (typeof iconRefresh === 'function') iconRefresh();
      }
    }, delay || 420);
  }
  CP.withButtonBusy = withButtonBusy;

  const BATCH_PAGE_HTML = `
  <section class="page module-page" id="page-batch">
    <div class="page-heading">
      <div><div class="eyebrow">WORKSPACE / BATCH VALIDATION</div><h1>Batch validation</h1><p>Validate every claim against your rule set, then generate appeal drafts and follow-up tasks from the exceptions.</p></div>
      <div class="heading-actions">
        <a class="outline-btn" id="downloadSampleCsv" href="assets/sample-data/claims-15-sample.csv" download="claims-15-sample.csv"><i data-lucide="download"></i> Sample CSV</a>
        <button class="outline-btn" id="runSampleTop"><i data-lucide="play"></i> Run 15-claim sample</button>
        <button class="primary-btn" id="uploadClaimsBtn"><i data-lucide="upload-cloud"></i> Upload claims CSV</button>
        <input type="file" id="claimsFileInput" accept=".csv,text/csv" hidden>
      </div>
    </div>
    <div class="batch-status-bar" id="batchStatusBar"></div>
    <div class="module-metrics batch-metrics" id="batchMetrics"></div>
    <div class="batch-grid">
      <div class="card batch-upload-card">
        <div class="card-head"><div><h2>Load a claims file</h2><p>Drop a CSV anywhere in the box, or use the synthetic 15-claim sample.</p></div><span class="tag neutral-tag">Stays in your browser</span></div>
        <div class="batch-drop" id="batchDrop" role="button" tabindex="0" aria-label="Upload claims CSV">
          <i data-lucide="file-spreadsheet"></i>
          <div><b>Drop your claims CSV here</b><small>claim_id, patient_name, payer, DOS, CPT, ICD-10, billed amount and more</small></div>
          <span class="outline-btn small"><i data-lucide="folder-open"></i> Choose file</span>
        </div>
        <div class="batch-run-meta" id="batchRunMeta"></div>
        <div class="batch-quick-actions">
          <button class="text-btn" id="runSampleInline"><i data-lucide="play-circle"></i> Run the 15-claim sample</button>
          <button class="text-btn" data-batch-go="validation"><i data-lucide="settings-2"></i> Configure validation rules</button>
        </div>
      </div>
      <div class="card beforeafter-card">
        <div class="card-head"><div><h2>Before vs after</h2><p>Illustrative manual baseline — adjust the inputs to match your workflow</p></div><span class="tag simulated"><i data-lucide="flask-conical"></i> Illustrative</span></div>
        <div class="baseline-inputs">
          <label>Manual minutes per claim<input id="baselineMinutes" type="number" min="2" max="30" step="1"></label>
          <label>Loaded hourly cost ($)<input id="baselineCost" type="number" min="15" max="60" step="1"></label>
        </div>
        <div class="beforeafter-table" id="beforeAfter"></div>
        <div class="assumption-note"><i data-lucide="info"></i> Manual baseline values are editable assumptions, not measured customer results. ClaimPilot processing time is measured in your browser for this batch.</div>
      </div>
    </div>
    <div class="card batch-rules-card">
      <div class="card-head"><div><h2>Rule coverage</h2><p>Every claim is checked against the active rule set</p></div><button class="text-btn" data-batch-go="validation">View exceptions <i data-lucide="arrow-right"></i></button></div>
      <div class="rule-stat-grid" id="batchRulesGrid"></div>
    </div>
    <div class="card batch-results-card">
      <div class="card-head"><div><h2>Claim-level results</h2><p id="batchResultsMeta"></p></div><div class="batch-toolbar"><div class="search"><i data-lucide="search"></i><input id="batchSearch" placeholder="Search claim, patient, payer"></div><button class="outline-btn small" id="exportBatchCsv"><i data-lucide="download"></i> Export results</button></div></div>
      <div class="filters batch-filters" id="batchFilters"></div>
      <div class="table-wrap"><table class="batch-table"><thead><tr><th>CLAIM / PATIENT</th><th>PAYER</th><th>DOS</th><th>BILLED</th><th>VALIDATION</th><th>FINDINGS</th><th>NEXT STEP</th><th></th></tr></thead><tbody id="batchRows"></tbody></table></div>
    </div>
    <div class="batch-next-grid" id="batchNextGrid"></div>
  </section>`;

  function handleClaimsFile(file) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { if (typeof toast === 'function') toast('CSV is larger than 2 MB. Split the file and try again.'); return; }
    const reader = new FileReader();
    reader.onload = (e) => CP.runBatch(String(e.target.result || ''), { fileName: file.name, source: 'upload' });
    reader.onerror = () => { if (typeof toast === 'function') toast('Could not read that file. Please try again.'); };
    reader.readAsText(file);
  }

  function injectBatchPage() {
    const content = q('.content');
    if (!content || q('#page-batch')) return;
    content.insertAdjacentHTML('beforeend', BATCH_PAGE_HTML);
    const btn = q('#uploadClaimsBtn');
    const input = q('#claimsFileInput');
    const drop = q('#batchDrop');
    if (btn && input) btn.addEventListener('click', () => input.click());
    if (drop && input) {
      drop.addEventListener('click', () => input.click());
      drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
      ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('drag-over'); }));
      ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('drag-over'); }));
      drop.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) handleClaimsFile(f); });
    }
    if (input) input.addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) handleClaimsFile(f); e.target.value = ''; });
    qa('#runSampleTop, #runSampleInline').forEach((b) => b.addEventListener('click', () => withButtonBusy(b, 'Validating 15 claims', () => CP.runBatch(CP.SAMPLE_CSV, { fileName: CP.SAMPLE_FILE, source: 'sample' }))));
    const exportBtn = q('#exportBatchCsv');
    if (exportBtn) exportBtn.addEventListener('click', () => { CP.exportBatchCsv(); if (typeof toast === 'function') toast('Batch results exported as CSV'); });
    const search = q('#batchSearch');
    if (search) search.addEventListener('input', () => { CP.ui.batchSearch = search.value; renderBatchRows(); });
    const filters = q('#batchFilters');
    if (filters) filters.addEventListener('click', (e) => { const b = e.target.closest('[data-bfilter]'); if (!b) return; CP.ui.batchFilter = b.dataset.bfilter; renderBatchRows(); });
    const rows = q('#batchRows');
    if (rows) rows.addEventListener('click', (e) => { const b = e.target.closest('[data-view-claim]'); if (!b) return; openClaimModal(Number(b.dataset.viewClaim)); });
    const next = q('#batchNextGrid');
    if (next) next.addEventListener('click', (e) => { const b = e.target.closest('[data-batch-go]'); if (!b) return; if (typeof showPage === 'function') showPage(b.dataset.batchGo); });
    const mins = q('#baselineMinutes'), cost = q('#baselineCost');
    if (mins) mins.addEventListener('input', () => { const v = Math.min(30, Math.max(2, Number(mins.value) || 8)); CP.state.settings.minutesPerClaim = v; CP.persist(); renderBeforeAfter(); syncOverview(); syncPilot(); });
    if (cost) cost.addEventListener('input', () => { const v = Math.min(60, Math.max(15, Number(cost.value) || 24)); CP.state.settings.hourlyCost = v; CP.persist(); renderBeforeAfter(); syncOverview(); syncPilot(); });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function renderBatchMetrics() {
    const el = q('#batchMetrics');
    if (!el) return;
    const batch = CP.state.batch;
    const stats = batch ? batch.stats : { total: 0, clean: 0, flagged: 0, denied: 0, issues: 0 };
    const appeals = batch ? CP.state.appeals.length : 0;
    const tasks = batch ? CP.state.tasks.length : 0;
    const cards = [
      ['blue-icon', 'layers', stats.total, 'Claims processed'],
      ['green-icon', 'circle-check', stats.clean, 'Clean claims'],
      ['orange-icon', 'triangle-alert', stats.flagged, 'Need review'],
      ['red-icon', 'list-x', stats.issues, 'Issues detected'],
      ['purple-icon', 'file-pen-line', appeals, 'Appeal drafts'],
      ['blue-icon', 'list-checks', tasks, 'Follow-up tasks']
    ];
    el.innerHTML = cards.map(([cls, icon, value, label]) => '<div class="module-stat"><span class="' + cls + '"><i data-lucide="' + icon + '"></i></span><div><b>' + value + '</b><small>' + label + '</small></div></div>').join('');
  }

  function renderBeforeAfter() {
    const el = q('#beforeAfter');
    if (!el) return;
    const batch = CP.state.batch;
    const settings = CP.state.settings;
    const minsInput = q('#baselineMinutes'), costInput = q('#baselineCost');
    if (minsInput && document.activeElement !== minsInput) minsInput.value = settings.minutesPerClaim;
    if (costInput && document.activeElement !== costInput) costInput.value = settings.hourlyCost;
    if (!batch) { el.innerHTML = '<div class="empty-state">Run a batch to see the comparison.</div>'; return; }
    const stats = batch.stats;
    const manualMin = stats.total * Number(settings.minutesPerClaim || 0);
    const manualCost = manualMin / 60 * Number(settings.hourlyCost || 0);
    const autoMin = (batch.durationMs || 0) / 60000;
    const savedMin = Math.max(0, manualMin - autoMin);
    const savedPct = manualMin > 0 ? Math.max(0, (1 - autoMin / manualMin) * 100) : 0;
    const rows = [
      ['Claims reviewed', String(stats.total), String(stats.total), 'Same sample', 'neutral'],
      ['Review time', manualMin.toFixed(1) + ' min', formatDuration(batch.durationMs), '−' + savedMin.toFixed(2) + ' min (' + savedPct.toFixed(1) + '%)', 'positive'],
      ['Estimated labor cost', money(manualCost), '< $0.01', '−' + money(manualCost), 'positive'],
      ['Exceptions identified', 'Manual review', stats.issues + ' issue' + (stats.issues === 1 ? '' : 's'), stats.flagged + ' claim' + (stats.flagged === 1 ? '' : 's') + ' flagged', 'positive'],
      ['Appeal drafts prepared', '0', String(CP.state.appeals.length), '+' + CP.state.appeals.length + ' ready for review', 'positive'],
      ['Follow-up tasks created', '0', String(CP.state.tasks.length), '+' + CP.state.tasks.length + ' assigned', 'positive'],
      ['Audit trail', 'Manual notes', 'Logged automatically', 'Traceable', 'positive']
    ];
    el.innerHTML = '<table class="compare-table"><thead><tr><th>METRIC</th><th>BEFORE · MANUAL</th><th>AFTER · CLAIMPILOT</th><th>DIFFERENCE</th></tr></thead><tbody>' + rows.map((r) => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td><b>' + esc(r[2]) + '</b></td><td><span class="delta ' + r[4] + '">' + esc(r[3]) + '</span></td></tr>').join('') + '</tbody></table>';
  }

  function renderBatchRules() {
    const el = q('#batchRulesGrid');
    if (!el) return;
    const batch = CP.state.batch;
    if (!batch) { el.innerHTML = '<div class="empty-state">Run a batch to see rule coverage.</div>'; return; }
    const stats = batch.ruleStats && batch.ruleStats.length ? batch.ruleStats : CP.computeRuleStats(batch.results, CP.currentEnabled());
    el.innerHTML = stats.map((r) => {
      const pct = r.total ? Math.round((r.passed / r.total) * 100) : 0;
      const tag = !r.enabled ? '<span class="tag neutral-tag">Disabled</span>' : r.failed ? '<span class="tag pending">' + r.failed + ' flagged</span>' : '<span class="tag success">All passed</span>';
      return '<div class="rule-stat ' + (r.failed ? 'has-fail' : '') + (r.enabled ? '' : ' is-off') + '"><div class="rule-stat-top"><b>' + esc(r.label) + '</b>' + tag + '</div><p>' + esc(r.description) + '</p><div class="progress"><i style="width:' + (r.enabled ? pct : 0) + '%"></i></div><small>' + (r.enabled ? r.passed + ' / ' + r.total + ' passed' : 'Not active in the next run') + '</small></div>';
    }).join('');
  }

  function filteredBatchResults() {
    const batch = CP.state.batch;
    if (!batch) return [];
    const filter = CP.ui.batchFilter || 'all';
    const term = (CP.ui.batchSearch || '').trim().toLowerCase();
    return batch.results.filter((r) => {
      if (filter === 'flagged' && r.clean) return false;
      if (filter === 'clean' && !r.clean) return false;
      if (filter === 'denied' && !r.denied) return false;
      if (term) {
        const c = r.claim;
        const hay = [c.claim_id, c.patient_name, c.payer, c.denial_code, c.denial_reason, c.cpt_code, c.icd10_code, r.issues.map((i) => i.label + ' ' + i.message).join(' ')].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }

  function renderBatchRows() {
    const batch = CP.state.batch;
    const filters = q('#batchFilters');
    const tbody = q('#batchRows');
    const meta = q('#batchResultsMeta');
    if (!tbody) return;
    if (!batch) {
      if (filters) filters.innerHTML = '';
      if (meta) meta.textContent = 'No batch has been run yet.';
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">Upload a claims CSV or run the 15-claim sample to begin.</div></td></tr>';
      return;
    }
    const stats = batch.stats;
    const counts = { all: stats.total, flagged: stats.flagged, clean: stats.clean, denied: stats.denied };
    const defs = [['all', 'All'], ['flagged', 'Needs review'], ['clean', 'Clean'], ['denied', 'Denied']];
    if (filters) filters.innerHTML = defs.map(([key, label]) => '<button class="filter ' + ((CP.ui.batchFilter || 'all') === key ? 'active' : '') + '" data-bfilter="' + key + '">' + label + ' <span>' + counts[key] + '</span></button>').join('');
    const rows = filteredBatchResults();
    if (meta) meta.textContent = 'Showing ' + rows.length + ' of ' + stats.total + ' claims · ' + stats.clean + ' clean · ' + stats.flagged + ' need review';
    if (!rows.length) { tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state">No claims match this view.</div></td></tr>'; return; }
    tbody.innerHTML = rows.map((r) => {
      const c = r.claim;
      const tags = (r.clean ? '<span class="tag success">Clean</span>' : '<span class="tag pending">Needs review</span>') + (r.denied ? ' <span class="tag high">Denied</span>' : '');
      const chips = r.issues.length ? r.issues.slice(0, 2).map((i) => '<span class="finding-chip">' + esc(i.label) + '</span>').join('') + (r.issues.length > 2 ? '<span class="finding-chip">+' + (r.issues.length - 2) + '</span>' : '') : '<span class="muted-text">No exceptions</span>';
      const next = r.denied ? '<span class="tag pending">Appeal draft</span>' : r.issues.length ? '<span class="tag neutral-tag">Follow-up task</span>' : '<span class="tag success">Ready to submit</span>';
      return '<tr><td><b>' + esc(c.claim_id) + '</b><small>' + esc(c.patient_name || 'Unknown patient') + ' · ' + esc(c.claim_status || 'Ready to submit') + '</small></td><td>' + esc(c.payer || '—') + '</td><td>' + esc(formatDate(c.date_of_service)) + '</td><td><b>' + esc(formatMoney(c.billed_amount)) + '</b></td><td>' + tags + '</td><td>' + chips + '</td><td>' + next + '</td><td><button class="outline-btn small" data-view-claim="' + r.index + '">View</button></td></tr>';
    }).join('');
  }

  function renderBatchNext() {
    const el = q('#batchNextGrid');
    if (!el) return;
    const batch = CP.state.batch;
    if (!batch) { el.innerHTML = ''; return; }
    const denied = batch.results.filter((r) => r.denied).map((r) => r.claim.claim_id);
    const approved = CP.state.appeals.filter((a) => a.status === 'approved').length;
    const openTasks = CP.state.tasks.filter((t) => t.status === 'open').length;
    const highTasks = CP.state.tasks.filter((t) => t.status === 'open' && t.priority === 'High').length;
    el.innerHTML = '<div class="card next-card"><span class="next-icon purple"><i data-lucide="file-pen-line"></i></span><div><span class="eyebrow">APPEAL DRAFTS</span><h3>' + CP.state.appeals.length + ' draft' + (CP.state.appeals.length === 1 ? '' : 's') + ' ready for review</h3><p>' + (denied.length ? 'Generated from denied claims ' + esc(denied.join(', ')) + '. ' + approved + ' approved for internal review.' : 'No denied claims in this batch.') + '</p></div><button class="outline-btn" data-batch-go="appeals">Open appeal drafts <i data-lucide="arrow-right"></i></button></div>' +
      '<div class="card next-card"><span class="next-icon blue"><i data-lucide="list-checks"></i></span><div><span class="eyebrow">FOLLOW-UP QUEUE</span><h3>' + openTasks + ' open task' + (openTasks === 1 ? '' : 's') + ' · ' + highTasks + ' high priority</h3><p>Each exception has an owner, a due date and an approval gate before any message is sent.</p></div><button class="outline-btn" data-batch-go="followup">Open follow-up queue <i data-lucide="arrow-right"></i></button></div>';
  }

  function renderBatch() {
    const page = q('#page-batch');
    if (!page) return;
    const batch = CP.state.batch;
    const status = q('#batchStatusBar');
    if (status) {
      if (CP.state.batchError) {
        status.className = 'batch-status-bar error';
        status.innerHTML = '<i data-lucide="triangle-alert"></i><div><b>Could not process that CSV</b><small>' + esc(CP.state.batchError) + '</small></div><span class="tag high">Upload issue</span>';
      } else if (!batch) {
        status.className = 'batch-status-bar';
        status.innerHTML = '<span class="status-dot"></span><div><b>No batch loaded</b><small>Run the 15-claim sample or upload a CSV.</small></div><span class="tag neutral-tag">Waiting</span>';
      } else {
        status.className = 'batch-status-bar';
        status.innerHTML = '<span class="status-dot"></span><div><b>Batch complete · ' + esc(batch.fileName) + '</b><small>' + batch.stats.total + ' claims · processed in ' + formatDuration(batch.durationMs) + ' · ' + esc(formatDateTime(batch.runAt)) + '</small></div><span class="tag success"><i data-lucide="check"></i> Recorded to audit trail</span>';
      }
    }
    const meta = q('#batchRunMeta');
    if (meta && batch) {
      meta.innerHTML = '<div><span>RUN ID</span><b>' + esc(batch.runAt.replace(/[-:T.Z]/g, '').slice(0, 14)) + '</b></div><div><span>SOURCE</span><b>' + (batch.source === 'sample' ? '15-claim sample' : esc(batch.fileName)) + '</b></div><div><span>ROWS</span><b>' + batch.stats.total + '</b></div><div><span>RULES ACTIVE</span><b>' + CP.enabledCount() + ' / ' + CP.RULES.length + '</b></div>';
    } else if (meta) meta.innerHTML = '<div><span>SOURCE</span><b>None yet</b></div>';
    renderBatchMetrics();
    renderBeforeAfter();
    renderBatchRules();
    renderBatchRows();
    renderBatchNext();
    const search = q('#batchSearch');
    if (search && document.activeElement !== search) search.value = CP.ui.batchSearch || '';
    const navCount = q('#navBatchCount');
    if (navCount) navCount.textContent = batch ? batch.stats.total : '15';
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function openClaimModal(index) {
    const batch = CP.state.batch;
    if (!batch) return;
    const r = batch.results.find((x) => x.index === index) || batch.results[index];
    if (!r) return;
    const c = r.claim;
    const appeal = CP.state.appeals.find((a) => a.claimId === c.claim_id);
    const tasks = CP.state.tasks.filter((t) => t.claimId === c.claim_id);
    const fields = [
      ['Payer', c.payer || 'Missing'], ['Member ID', c.member_id || 'Missing'], ['Date of service', formatDate(c.date_of_service)], ['Billed amount', formatMoney(c.billed_amount)],
      ['CPT', c.cpt_code || 'Missing'], ['ICD-10', c.icd10_code || 'Missing'], ['Provider', c.provider_name || 'Missing'], ['Provider NPI', c.provider_npi || 'Missing'],
      ['Eligibility', c.eligibility_status || 'Missing'], ['Prior auth', CP.isYes(c.prior_auth_required) ? (CP.isYes(c.prior_auth_on_file) ? 'On file' : 'Required · not on file') : 'Not required'],
      ['Days since service', c.days_since_service || '—'], ['Claim status', c.claim_status || 'Ready to submit']
    ];
    const checks = r.checks.map((ch) => '<div class="check-row ' + (ch.status === 'fail' ? 'bad' : 'ok') + '"><span class="check-icon"><i data-lucide="' + (ch.status === 'fail' ? 'x' : 'check') + '"></i></span><div><b>' + esc(ch.label) + '</b><small>' + esc(ch.message) + '</small></div><span class="tag ' + (ch.status === 'fail' ? 'pending' : 'success') + '">' + (ch.status === 'fail' ? 'Review' : 'Passed') + '</span></div>').join('');
    const html = '<div class="eyebrow">CLAIM REVIEW · ' + esc(c.claim_id) + '</div><h2>' + esc(c.patient_name || 'Unknown patient') + '</h2><p>' + esc(c.payer || 'Payer missing') + ' · ' + esc(formatDate(c.date_of_service)) + ' · ' + esc(formatMoney(c.billed_amount)) + '</p>' +
      '<div class="modal-tags">' + (r.clean ? '<span class="tag success">Clean</span>' : '<span class="tag pending">' + r.issues.length + ' finding' + (r.issues.length === 1 ? '' : 's') + '</span>') + (r.denied ? ' <span class="tag high">Denied</span>' : '') + ' <span class="tag neutral-tag">' + esc(c.claim_status || 'Ready to submit') + '</span></div>' +
      '<div class="claim-detail-grid">' + fields.map(([k, v]) => '<div><small>' + esc(k.toUpperCase()) + '</small><b class="' + (String(v).includes('Missing') ? 'missing-value' : '') + '">' + esc(v) + '</b></div>').join('') + '</div>' +
      (r.denied ? '<div class="modal-denial"><b>Denial on record: ' + esc(c.denial_code || 'Code not supplied') + '</b><span>' + esc(c.denial_reason || 'Reason not supplied — verify the remittance advice.') + '</span></div>' : '') +
      '<h3>Rule checks</h3><div class="check-list">' + checks + '</div>' +
      '<div class="modal-buttons">' + (appeal ? '<button class="primary-btn" id="claimOpenAppeal"><i data-lucide="file-pen-line"></i> Open appeal draft</button>' : '') + (tasks.length ? '<button class="outline-btn" id="claimOpenTasks"><i data-lucide="list-checks"></i> Follow-up task' + (tasks.length > 1 ? 's' : '') + ' (' + tasks.length + ')</button>' : '') + '<button class="outline-btn" id="cancelModal">Close</button></div>';
    if (typeof openModal === 'function') openModal(html);
    const openAppeal = q('#claimOpenAppeal');
    if (openAppeal) openAppeal.addEventListener('click', () => { if (typeof closeModal === 'function') closeModal(); if (typeof CP.focusAppeal === 'function') CP.focusAppeal(c.claim_id); if (typeof showPage === 'function') showPage('appeals'); });
    const openTasks = q('#claimOpenTasks');
    if (openTasks) openTasks.addEventListener('click', () => { if (typeof closeModal === 'function') closeModal(); CP.ui.followFilter = 'all'; CP.ui.followSearch = c.claim_id; if (typeof CP.renderFollowups === 'function') CP.renderFollowups(); if (typeof showPage === 'function') showPage('followup'); });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function syncOverview() {
    const batch = CP.state && CP.state.batch;
    const page = q('#page-overview');
    if (!batch || !page) return;
    const stats = batch.stats;
    const settings = CP.state.settings;
    const manualMin = stats.total * Number(settings.minutesPerClaim || 0);
    const manualCost = manualMin / 60 * Number(settings.hourlyCost || 0);
    const appealPending = CP.state.appeals.filter((a) => a.status !== 'approved').length;
    const openTasks = CP.state.tasks.filter((t) => t.status === 'open').length;
    const doneTasks = CP.state.tasks.filter((t) => t.status === 'done').length;
    const pending = appealPending + openTasks;
    const totalWork = CP.state.appeals.length + CP.state.tasks.length;
    const pct = totalWork ? Math.round((pending / totalWork) * 100) : 0;

    const eyebrow = q('.page-heading .eyebrow', page);
    if (eyebrow) eyebrow.innerHTML = 'LIVE WORKSPACE · SAMPLE BATCH <span class="live-dot"></span> ' + esc(formatDate(new Date().toISOString().slice(0, 10)));
    const h1 = q('.page-heading h1', page);
    if (h1) h1.textContent = 'Revenue cycle command center';
    const sub = q('.page-heading p', page);
    if (sub) sub.textContent = 'Here’s what ClaimPilot completed on the latest ' + stats.total + '-claim batch while your team focuses on exceptions.';

    const cards = qa('.metric-grid .metric-card', page);
    const metricData = [
      ['Claims in batch', String(stats.total), 'positive', 'VALIDATED', 'from ' + batch.fileName],
      ['Needs attention', String(stats.flagged), 'negative', stats.denied + ' denied', 'validation exceptions to review'],
      ['Time returned', (manualMin / 60).toFixed(1) + ' hrs', 'positive', 'EST. THIS BATCH', 'vs. manual baseline · illustrative'],
      ['Batch labor value', '$' + Math.round(manualCost).toLocaleString(), 'neutral', 'ILLUSTRATIVE', 'before platform costs']
    ];
    cards.forEach((card, i) => {
      const d = metricData[i]; if (!d) return;
      const label = q('.metric-label', card);
      if (label) label.innerHTML = esc(d[0]) + ' <i data-lucide="info"></i>';
      const strong = q('strong', card); if (strong) strong.textContent = d[1];
      const span = q('span', card); if (span) { span.className = d[2]; span.textContent = d[3]; }
      const small = q('small', card); if (small) small.textContent = d[4];
    });

    const banner = q('.approval-banner', page);
    if (banner) {
      const p = q('p', banner);
      if (p) p.textContent = pending + ' item' + (pending === 1 ? '' : 's') + ' waiting for human review: ' + appealPending + ' appeal draft' + (appealPending === 1 ? '' : 's') + ' and ' + openTasks + ' open follow-up task' + (openTasks === 1 ? '' : 's') + '.';
    }

    const actionCard = q('.action-card', page);
    if (actionCard) {
      const stat = q('.review-stat', actionCard);
      if (stat) {
        const strong = q('strong', stat); if (strong) strong.textContent = pending;
        const span = q('span', stat); if (span) span.textContent = 'items awaiting review';
        const bar = q('.progress i', stat); if (bar) bar.style.width = pct + '%';
        const small = q('small', stat); if (small) small.textContent = pct + '% of batch-generated work is awaiting review';
      }
      const items = qa('.review-list > div', actionCard);
      const data = [
        ['Appeal drafts', CP.state.appeals.length, CP.state.appeals.filter((a) => a.status === 'approved').length + ' approved · ' + appealPending + ' pending'],
        ['Validation exceptions', stats.issues, stats.flagged + ' claims flagged · ' + stats.denied + ' denied'],
        ['Follow-up tasks', CP.state.tasks.length, doneTasks + ' completed · ' + openTasks + ' open']
      ];
      items.forEach((item, i) => {
        const d = data[i]; if (!d) return;
        const b = q('section b', item); if (b) b.textContent = d[0];
        const s = q('section small', item); if (s) s.textContent = d[2];
        const strong = q(':scope > strong', item); if (strong) strong.textContent = d[1];
      });
    }

    // Replace the static work chart with a live batch outcome mix.
    const workflow = q('.workflow-card', page);
    if (workflow) {
      const cleanPct = stats.total ? Math.round((stats.clean / stats.total) * 100) : 0;
      const bars = [
        ['Clean', stats.clean, stats.total, 'green'],
        ['Needs review', stats.flagged, stats.total, 'orange'],
        ['Denied → appeal', stats.denied, stats.total, 'red'],
        ['Follow-ups created', CP.state.tasks.length, Math.max(stats.total, CP.state.tasks.length), 'blue']
      ];
      workflow.innerHTML = '<div class="card-head"><div><h2>Batch outcome mix</h2><p>' + esc(batch.fileName) + ' · ' + stats.total + ' claims</p></div><span class="tag neutral-tag">Latest run</span></div><div class="mix-body"><div class="mix-total"><strong>' + cleanPct + '%</strong><small>first-pass clean</small></div><div class="mix-bars">' + bars.map(([label, value, total, color]) => '<div class="mix-row"><span>' + label + '</span><div class="mix-track"><i class="' + color + '" style="width:' + (total ? Math.round((value / total) * 100) : 0) + '%"></i></div><b>' + value + '</b></div>').join('') + '</div></div><div class="mix-foot"><span><i class="key primary-key"></i>' + stats.clean + ' clean · ' + stats.flagged + ' need review · ' + stats.issues + ' issues</span><button class="text-btn" data-go="batch">Open batch validation <i data-lucide="arrow-right"></i></button></div>';
      const b = q('[data-go="batch"]', workflow);
      if (b) b.addEventListener('click', () => { if (typeof showPage === 'function') showPage('batch'); });
    }

    const activity = q('#activityList', page);
    if (activity) {
      const tagMap = (icon) => CP.AUDIT_COLORS[icon] === 'green' ? ['success', 'Completed'] : CP.AUDIT_COLORS[icon] === 'orange' ? ['high', 'Attention'] : CP.AUDIT_COLORS[icon] === 'purple' ? ['pending', 'Review needed'] : ['neutral-tag', 'Logged'];
      activity.innerHTML = CP.state.audit.slice(0, 3).map((e) => { const t = tagMap(e.icon); return '<div><span class="activity-icon ' + (CP.AUDIT_COLORS[e.icon] || 'blue') + '"><i data-lucide="' + esc(e.icon) + '"></i></span><section><b>' + esc(e.title) + '</b><small>' + esc(e.detail) + ' · ' + esc(timeAgo(e.at)) + '</small></section><label class="tag ' + t[0] + '">' + t[1] + '</label></div>'; }).join('') || '<div class="empty-state">No activity yet.</div>';
    }

    const pipeline = q('.pipeline', page);
    if (pipeline) {
      const data = [
        ['Claims processed', 'Batch validated in browser', stats.total],
        ['Validation exceptions', 'Rule exceptions found', stats.flagged],
        ['Denied → appeal queue', 'Awaiting human review', stats.denied],
        ['Clean claims', 'Ready to submit', stats.clean]
      ];
      qa(':scope > div', pipeline).forEach((row, i) => {
        const d = data[i]; if (!d) return;
        const b = q('section b', row); if (b) b.textContent = d[0];
        const s = q('section small', row); if (s) s.textContent = d[1];
        const strong = q('strong', row); if (strong) strong.textContent = d[2];
      });
    }
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function syncPilot() {
    const batch = CP.state && CP.state.batch;
    const page = q('#page-pilot');
    if (!batch || !page) return;
    const stats = batch.stats;
    const bannerTag = q('.pilot-banner .tag', page);
    if (bannerTag) { bannerTag.className = 'tag success'; bannerTag.textContent = 'Batch baseline loaded'; }
    const bannerB = q('.pilot-banner b', page); if (bannerB) bannerB.textContent = 'Sample batch baseline captured';
    const bannerP = q('.pilot-banner p', page); if (bannerP) bannerP.textContent = stats.total + ' claims validated · ' + stats.clean + ' clean · ' + stats.issues + ' issues · ' + CP.state.appeals.length + ' appeal drafts. Use this as the starting point for a measured 30-day pilot.';
    const cells = qa('.score-grid > div', page);
    const data = [
      ['ITEMS PROCESSED', String(stats.total), 'Latest sample batch'],
      ['TIME PER ITEM', formatDuration(batch.durationMs / Math.max(stats.total, 1)), 'Automated processing per claim'],
      ['QUALITY RATE', (stats.total ? Math.round((stats.clean / stats.total) * 100) : 0) + '%', stats.clean + ' clean before human review'],
      ['VERIFIED SAVINGS', 'Pending', '30-day measurement required']
    ];
    cells.forEach((cell, i) => {
      const d = data[i]; if (!d) return;
      cell.innerHTML = '<small>' + d[0] + '</small><b class="ready">' + esc(d[1]) + '</b><span>' + esc(d[2]) + '</span>';
    });
  }

  CP.injectBatchPage = injectBatchPage;
  CP.renderBatch = renderBatch;
  CP.openClaimModal = openClaimModal;
  CP.syncOverview = syncOverview;
  CP.syncPilot = syncPilot;
})();
