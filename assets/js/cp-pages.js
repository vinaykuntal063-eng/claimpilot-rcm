/* ClaimPilot validation workbench and denial analysis pages. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const { esc, formatDate, formatMoney, formatDuration } = CP;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => Array.from(root.querySelectorAll(s));

  function pageHeading(eyebrow, title, subtitle, actions) {
    return '<div class="page-heading"><div><div class="eyebrow">' + eyebrow + '</div><h1>' + title + '</h1><p>' + subtitle + '</p></div>' + (actions ? '<div class="heading-actions">' + actions + '</div>' : '') + '</div>';
  }

  function renderValidation() {
    const page = q('#page-validation');
    if (!page) return;
    const batch = CP.state && CP.state.batch;
    if (!batch) {
      page.innerHTML = pageHeading('WORKSPACE / CLAIM VALIDATION', 'Claim validation', 'Run a claims batch first, then review the rule results here.', '') + '<div class="card"><div class="empty-state">No batch loaded yet. Run the 15-claim sample in Batch validation.</div></div>';
      return;
    }
    const enabled = CP.currentEnabled();
    const enabledCount = CP.enabledCount();
    const stats = batch.stats;
    const dirty = !!CP.ui.rulesDirty;
    const rulesHTML = CP.RULES.map((r) => '<label class="rule"><span><i data-lucide="check"></i></span><div><b>' + esc(r.label) + '</b><small>' + esc(r.description) + '</small></div><input type="checkbox" data-rule="' + r.key + '" ' + (enabled[r.key] ? 'checked' : '') + ' aria-label="' + esc(r.label) + '"></label>').join('');
    const exceptions = [];
    batch.results.forEach((r) => r.issues.forEach((iss) => exceptions.push({ r, iss, rule: CP.RULE_BY_KEY[iss.key] })));
    const passLine = '<div class="result-item pass"><span class="result-mark"><i data-lucide="check"></i></span><div><b>' + stats.clean + ' of ' + stats.total + ' claims passed every active rule</b><p>' + stats.flagged + ' claim' + (stats.flagged === 1 ? '' : 's') + ' need review with ' + stats.issues + ' total finding' + (stats.issues === 1 ? '' : 's') + ' across ' + enabledCount + ' active rule' + (enabledCount === 1 ? '' : 's') + '.</p></div><span class="tag success">' + stats.clean + ' clean</span></div>';
    const exceptionHTML = exceptions.map((x) => '<div class="result-item issue"><span class="result-mark"><i data-lucide="x"></i></span><div><b>' + esc(x.r.claim.claim_id) + ' · ' + esc(x.iss.label) + '</b><p><strong>Finding:</strong> ' + esc(x.iss.message) + '</p><div class="suggestion"><i data-lucide="lightbulb"></i><span><b>Recommended correction</b> ' + esc((x.rule && x.rule.recommendation) || 'Review the claim record and correct the source data.') + '</span></div></div><span class="tag pending">Needs review</span></div>').join('');
    const ruleNote = dirty ? 'Rule settings changed — click <b>Run validation</b> to apply them. Re-running rebuilds appeal drafts and follow-up tasks.' : 'Changes apply when you click <b>Run validation</b>. Re-running rebuilds appeal drafts and follow-up tasks from the latest results.';
    page.innerHTML = pageHeading('WORKSPACE / CLAIM VALIDATION', 'Claim validation', 'Configure the rule set and run it against the current batch of ' + stats.total + ' claims.', '<button class="outline-btn" id="resetRulesBtn"><i data-lucide="rotate-ccw"></i> Reset rules</button><button class="primary-btn" id="runValidation"><i data-lucide="play"></i> Run validation</button>') +
      '<div class="validation-layout"><div class="card rules-card"><div class="card-head"><div><h2>Validation rules</h2><p><span id="rulesCount">' + enabledCount + '</span> of ' + CP.RULES.length + ' enabled for the next run</p></div><span class="tag neutral-tag">' + stats.total + ' claims</span></div>' + rulesHTML + '<div class="rule-note ' + (dirty ? 'dirty' : '') + '" id="ruleNote">' + ruleNote + '</div></div>' +
      '<div class="card validation-results"><div class="card-head"><div><h2>Validation results <span class="tag neutral-tag">' + esc(batch.fileName) + '</span></h2><p>' + stats.total + ' claims · ' + enabledCount + ' active rules · last run ' + esc(CP.timeAgo(batch.runAt)) + '</p></div><span class="tag ' + (stats.issues ? 'pending' : 'success') + '">' + stats.issues + ' issue' + (stats.issues === 1 ? '' : 's') + ' found</span></div>' +
      '<div class="validation-summary-strip"><div><small>CLEAN</small><b>' + stats.clean + '</b></div><div><small>NEEDS REVIEW</small><b>' + stats.flagged + '</b></div><div><small>ISSUES</small><b>' + stats.issues + '</b></div><div><small>PROCESSING TIME</small><b>' + esc(formatDuration(batch.durationMs)) + '</b></div></div>' +
      '<div class="validation-exceptions">' + passLine + exceptionHTML + '</div><div class="disclaimer"><i data-lucide="info"></i> Validation identifies administrative inconsistencies. It does not guarantee insurance reimbursement.</div></div></div>';
    qa('[data-rule]', page).forEach((cb) => cb.addEventListener('change', () => {
      CP.state.settings.enabledRules[cb.dataset.rule] = cb.checked;
      CP.ui.rulesDirty = true;
      CP.persist();
      const count = q('#rulesCount', page); if (count) count.textContent = CP.enabledCount();
      const note = q('#ruleNote', page);
      if (note) { note.classList.add('dirty'); note.innerHTML = 'Rule settings changed — click <b>Run validation</b> to apply them. Re-running rebuilds appeal drafts and follow-up tasks.'; }
    }));
    const reset = q('#resetRulesBtn', page);
    if (reset) reset.addEventListener('click', () => { CP.RULES.forEach((r) => { CP.state.settings.enabledRules[r.key] = true; }); CP.ui.rulesDirty = true; CP.persist(); renderValidation(); if (typeof toast === 'function') toast('All rules enabled — click Run validation to apply'); });
    const run = q('#runValidation', page);
    if (run) run.addEventListener('click', () => CP.withButtonBusy(run, 'Running checks', () => { CP.ui.rulesDirty = false; const s = CP.revalidateCurrentBatch(); if (s && typeof toast === 'function') toast('Validation complete — ' + s.issues + ' issue' + (s.issues === 1 ? '' : 's') + ' found'); }, 520));
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function denialCategory(code, reason) {
    const text = String(code || '') + ' ' + String(reason || '');
    if (/co-?29|timely|filing|time limit/i.test(text)) return 'Timely filing';
    if (/co-?16|information|document/i.test(text)) return 'Missing information';
    if (/co-?97|bundl|already been adjudicated|included in the payment/i.test(text)) return 'Bundling / payment inclusion';
    return 'Denial review';
  }
  function denialNextStep(code, reason) {
    const cat = denialCategory(code, reason);
    if (cat === 'Timely filing') return 'Verify the original submission date and appeal with timely-filing evidence before the appeal deadline.';
    if (cat === 'Missing information') return 'Identify the missing data element, attach supporting documentation, and submit a corrected claim or appeal.';
    if (cat === 'Bundling / payment inclusion') return 'Have a qualified coder review the documentation and request reconsideration if the services were distinct and separately reportable.';
    return 'Review the remittance advice and supporting documentation, then assign an owner for the next step.';
  }

  function renderDenials() {
    const page = q('#page-denials');
    if (!page) return;
    const batch = CP.state && CP.state.batch;
    const denied = batch ? batch.results.filter((r) => r.denied) : [];
    const navEm = q('.nav-item[data-page="denials"] em');
    if (navEm) navEm.textContent = denied.length;
    if (!batch) {
      page.innerHTML = pageHeading('WORKSPACE / DENIAL ANALYSIS', 'Denial analysis', 'Review denied claims and route the next best action.', '') + '<div class="card"><div class="empty-state">Run a claims batch to see denial analysis.</div></div>';
      return;
    }
    let selected = denied.find((r) => r.claim.claim_id === CP.ui.selectedDenialId) || denied[0] || null;
    if (selected) CP.ui.selectedDenialId = selected.claim.claim_id;
    const listHTML = denied.length ? denied.map((r) => {
      const c = r.claim;
      const high = (CP.toNum(c.billed_amount) || 0) >= 1000 || /co-?29/i.test(String(c.denial_code || ''));
      return '<div class="denial-row ' + (selected && selected.claim.claim_id === c.claim_id ? 'selected' : '') + '" data-denial-claim="' + esc(c.claim_id) + '"><div class="claim-avatar ' + (high ? 'red' : 'orange') + '">CL</div><div><b>' + esc(c.claim_id) + '</b><small>' + esc(c.payer || '—') + ' · ' + esc(formatMoney(c.billed_amount)) + '</small></div><span class="tag ' + (high ? 'high' : 'medium') + '">' + (high ? 'High' : 'Medium') + '</span><i data-lucide="chevron-right"></i></div>';
    }).join('') : '<div class="empty-state">No denied claims in the latest batch.</div>';
    let analysis = '<div class="empty-state">Select a denied claim to review the recommended next step.</div>';
    if (selected) {
      const c = selected.claim;
      const code = c.denial_code || 'Code not supplied';
      const reason = c.denial_reason || 'Denial reason not supplied — verify the remittance advice.';
      const category = denialCategory(code, reason);
      const passed = selected.checks.filter((x) => x.status === 'pass').length;
      const totalChecks = selected.checks.length || 1;
      const appeal = CP.state.appeals.find((a) => a.claimId === c.claim_id);
      const pct = Math.round((passed / totalChecks) * 100);
      analysis = '<div class="card-head"><div><span class="eyebrow">ANALYSIS · ' + esc(c.claim_id) + '</span><h2>' + esc(category) + '</h2><p>' + esc(c.payer || '—') + ' · ' + esc(formatMoney(c.billed_amount)) + ' · DOS ' + esc(formatDate(c.date_of_service)) + '</p></div>' + (appeal ? '<button class="primary-btn" id="openDenialAppeal"><i data-lucide="file-pen-line"></i> Open appeal draft</button>' : '') + '</div>' +
        '<div class="analysis-confidence"><span>Rule checks passed</span><strong>' + passed + ' / ' + totalChecks + '</strong><div class="progress"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="fact-box"><span class="fact-label"><i data-lucide="file-check-2"></i> CONFIRMED FROM RECORD</span><h3>' + esc(code) + ' · ' + esc(category) + '</h3><p>' + esc(reason) + '</p></div>' +
        '<h3 class="section-title">Record summary</h3><div class="denial-facts"><div><small>PATIENT</small><b>' + esc(c.patient_name || 'Unknown') + '</b></div><div><small>PROVIDER</small><b>' + esc(c.provider_name || '—') + '</b></div><div><small>CPT / ICD-10</small><b>' + esc(c.cpt_code || '—') + ' · ' + esc(c.icd10_code || '—') + '</b></div><div><small>APPEAL STATUS</small><b>' + (appeal ? (appeal.status === 'approved' ? 'Approved for review' : 'Draft · human review required') : 'No draft') + '</b></div></div>' +
        '<div class="next-action"><div><span><i data-lucide="arrow-right"></i></span><div><b>Suggested next step</b><p>' + esc(denialNextStep(code, reason)) + '</p></div></div><span class="tag pending">Human decision</span></div>' +
        '<div class="ai-note"><i data-lucide="sparkles"></i><span><b>Automated suggestion, not a confirmed fact.</b> ClaimPilot has not accessed payer systems or verified policy requirements.</span></div>';
    }
    page.innerHTML = pageHeading('WORKSPACE / DENIAL ANALYSIS', 'Denial analysis', 'Understand the likely administrative cause and choose the next best action.', '<button class="outline-btn" id="exportDeniedCsv"><i data-lucide="download"></i> Export report</button>') +
      '<div class="denial-layout"><div class="card denial-list"><div class="card-head"><div><h2>Denied claims</h2><p>' + denied.length + ' denied claim' + (denied.length === 1 ? '' : 's') + ' · from latest batch</p></div><span class="tag neutral-tag">' + denied.length + ' open</span></div>' + listHTML + '</div><div class="card analysis-card">' + analysis + '</div></div>';
    qa('[data-denial-claim]', page).forEach((row) => row.addEventListener('click', () => { CP.ui.selectedDenialId = row.dataset.denialClaim; renderDenials(); if (typeof toast === 'function') toast('Loaded denial record ' + row.dataset.denialClaim); }));
    const exportBtn = q('#exportDeniedCsv', page);
    if (exportBtn) exportBtn.addEventListener('click', () => { CP.exportDeniedCsv(); if (typeof toast === 'function') toast('Denied claims exported as CSV'); });
    const openAppeal = q('#openDenialAppeal', page);
    if (openAppeal) openAppeal.addEventListener('click', () => { if (CP.ui.selectedDenialId && typeof CP.focusAppeal === 'function') CP.focusAppeal(CP.ui.selectedDenialId); if (typeof showPage === 'function') showPage('appeals'); });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  CP.renderValidation = renderValidation;
  CP.renderDenials = renderDenials;
})();
