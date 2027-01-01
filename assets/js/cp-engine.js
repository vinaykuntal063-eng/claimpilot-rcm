/* ClaimPilot engine: CSV import, rule evaluation, appeal/task generation and exports. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const { esc, toNum, isYes, formatDate, formatMoney, formatDateTime, sanitizeId, countWords, stripHtml, RULES, RULE_BY_KEY, OWNERS } = CP;

  const HEADER_ALIASES = {
    claim_id: ['claim_id', 'claim', 'claim_number', 'claim_no', 'claim_no_', 'id'],
    patient_name: ['patient_name', 'patient', 'member_name', 'name'],
    payer: ['payer', 'payer_name', 'insurance', 'insurance_name', 'plan', 'plan_name'],
    member_id: ['member_id', 'member', 'member_number', 'subscriber_id'],
    provider_name: ['provider_name', 'provider', 'rendering_provider', 'billing_provider', 'physician'],
    provider_npi: ['provider_npi', 'npi', 'rendering_npi', 'billing_npi'],
    date_of_service: ['date_of_service', 'dos', 'service_date', 'date'],
    cpt_code: ['cpt_code', 'cpt', 'procedure_code', 'hcpcs', 'hcpcs_code'],
    icd10_code: ['icd10_code', 'icd10', 'icd_10', 'diagnosis_code', 'dx_code'],
    billed_amount: ['billed_amount', 'billed', 'amount', 'charge', 'total_charge'],
    line_items_total: ['line_items_total', 'line_total', 'line_item_total', 'expected_total'],
    prior_auth_required: ['prior_auth_required', 'auth_required', 'prior_auth', 'preauth_required'],
    prior_auth_on_file: ['prior_auth_on_file', 'auth_on_file', 'authorization_on_file', 'prior_auth_number'],
    eligibility_status: ['eligibility_status', 'eligibility', 'coverage_status'],
    days_since_service: ['days_since_service', 'days_since_dos', 'days_from_service', 'claim_age_days'],
    claim_status: ['claim_status', 'status', 'claim_state'],
    denial_code: ['denial_code', 'denial_reason_code', 'carc', 'adjustment_code'],
    denial_reason: ['denial_reason', 'denial_description', 'remark']
  };

  function parseCsvRows(text) {
    const rows = [];
    let row = [], field = '', inQuotes = false;
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
        else field += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n') { row.push(field); field = ''; if (row.some((v) => v.trim() !== '')) rows.push(row); row = []; }
      else if (ch !== '\r') field += ch;
    }
    if (field.length || row.length) { row.push(field); if (row.some((v) => v.trim() !== '')) rows.push(row); }
    return rows;
  }
  const normalizeHeader = (h) => String(h == null ? '' : h).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

  function parseClaimsCsv(text) {
    const rows = parseCsvRows(String(text || ''));
    if (rows.length < 2) throw new Error('CSV needs a header row and at least one claim.');
    const headers = rows[0].map(normalizeHeader);
    const aliasToKey = {};
    Object.keys(HEADER_ALIASES).forEach((key) => HEADER_ALIASES[key].forEach((alias) => { aliasToKey[alias] = key; }));
    const mapped = headers.map((h) => aliasToKey[h] || null);
    if (!mapped.includes('claim_id') && !mapped.includes('patient_name')) {
      throw new Error('CSV is missing recognizable claim columns. Include headers such as claim_id, patient_name, payer, date_of_service.');
    }
    const claims = rows.slice(1).map((r, i) => {
      const obj = { __row: i + 2 };
      mapped.forEach((key, j) => { if (!key) return; const v = String(r[j] == null ? '' : r[j]).trim(); if (!(key in obj) || obj[key] === '') obj[key] = v; });
      if (!obj.claim_id) obj.claim_id = 'ROW-' + (i + 1);
      if (!obj.claim_status) obj.claim_status = 'Ready to submit';
      return obj;
    });
    if (!claims.length) throw new Error('No claim rows were found in the CSV.');
    if (claims.length > 500) throw new Error('Please upload 500 claims or fewer per batch in this browser workspace.');
    return claims;
  }

  function evaluateBatch(claims, enabled) {
    const rules = RULES.filter((r) => enabled[r.key] !== false);
    const ctx = { seen: new Map() };
    const results = claims.map((claim, index) => {
      const checks = rules.map((rule) => {
        let message = null;
        try { message = rule.test(claim, ctx, index) || null; } catch (e) { message = 'Check could not be evaluated.'; }
        return { key: rule.key, label: rule.label, status: message ? 'fail' : 'pass', message: message || rule.passMessage || 'Passed.' };
      });
      const issues = checks.filter((c) => c.status === 'fail');
      return { id: claim.claim_id, index, claim, checks, issues, clean: issues.length === 0, denied: /denied|rejected/i.test(String(claim.claim_status || '')) };
    });
    const stats = {
      total: results.length,
      clean: results.filter((r) => r.clean).length,
      flagged: results.filter((r) => !r.clean).length,
      denied: results.filter((r) => r.denied).length,
      issues: results.reduce((sum, r) => sum + r.issues.length, 0)
    };
    return { results, stats };
  }

  function computeRuleStats(results, enabled) {
    return RULES.map((rule) => {
      const on = enabled[rule.key] !== false;
      let passed = 0, failed = 0;
      if (on) results.forEach((r) => { const c = r.checks.find((x) => x.key === rule.key); if (!c) passed++; else if (c.status === 'fail') failed++; else passed++; });
      else passed = results.length;
      return { key: rule.key, label: rule.label, description: rule.description, enabled: on, passed, failed, total: results.length };
    });
  }

  function nextStepFor(r) {
    if (r.denied) return 'Appeal draft';
    if (r.issues.length) return 'Follow-up task';
    return 'Ready to submit';
  }
  CP.nextStepFor = nextStepFor;

  /* ---------- Appeal letter generation (grounded only in the CSV record) ---------- */
  function buildAppealHtml(c) {
    const claimId = c.claim_id;
    const patient = c.patient_name || 'Patient not supplied';
    const payer = c.payer || 'Payer not supplied';
    const dos = c.date_of_service ? formatDate(c.date_of_service) : 'not supplied';
    const amount = formatMoney(c.billed_amount);
    const cpt = c.cpt_code || 'not supplied';
    const icd = c.icd10_code || 'not supplied';
    const code = String(c.denial_code || '').trim();
    const reason = String(c.denial_reason || '').trim() || 'Denial reason not supplied — verify the remittance advice.';
    const days = String(c.days_since_service == null ? '' : c.days_since_service).trim();
    const codeLabel = code || 'Denial';
    const text = (code + ' ' + reason).toLowerCase();
    let body;
    if (/co-?29|timely|filing|time limit/.test(text)) {
      body = '<p>We respectfully request reconsideration of the denial referenced above. The remittance advice issued denial code ' + esc(codeLabel) + ', “' + esc(reason) + '”.</p>' +
        '<p>Our claim record shows a date of service of ' + esc(dos) + (days && Number.isFinite(toNum(days)) ? ' and ' + esc(days) + ' days from service to submission/review' : '') + '. We ask that the payer verify the original submission date against the applicable timely-filing limit and reconsider the claim if it was received within that limit.</p>' +
        '<p>Supporting documentation to attach: remittance advice, clearinghouse acceptance report, and the claim record. Our team will verify every attachment before submission.</p>';
    } else if (/co-?16|information|document/.test(text)) {
      body = '<p>We respectfully request reconsideration of the denial referenced above. The remittance advice issued denial code ' + esc(codeLabel) + ', “' + esc(reason) + '”.</p>' +
        '<p>The claim record for ' + esc(patient) + ' (date of service ' + esc(dos) + '; CPT ' + esc(cpt) + '; ICD-10 ' + esc(icd) + '; billed ' + esc(amount) + ') is complete in our workspace. If a specific data element or attachment is still required, please identify it so our team can supply it promptly.</p>' +
        '<p>Supporting documentation to attach: claim record, itemized documentation requested by the payer, and the remittance advice. Our team will confirm the missing item before submission.</p>';
    } else if (/co-?97|bundl|included in the payment|already been adjudicated/.test(text)) {
      body = '<p>We respectfully request reconsideration of the denial referenced above. The remittance advice issued denial code ' + esc(codeLabel) + ', “' + esc(reason) + '”.</p>' +
        '<p>Claim ' + esc(claimId) + ' for ' + esc(patient) + ' (date of service ' + esc(dos) + '; CPT ' + esc(cpt) + '; ICD-10 ' + esc(icd) + '; billed ' + esc(amount) + ') was submitted for separate reimbursement. We request a review of the coding and documentation to confirm whether separate payment applies under the plan’s payment policy.</p>' +
        '<p>Supporting documentation to attach: claim record, encounter documentation, and the remittance advice. A qualified coder will verify the documentation before submission.</p>';
    } else {
      body = '<p>We respectfully request reconsideration of the denial referenced above. The remittance advice issued denial code ' + esc(codeLabel) + ', “' + esc(reason) + '”.</p>' +
        '<p>Our records for claim ' + esc(claimId) + ' (patient ' + esc(patient) + '; date of service ' + esc(dos) + '; CPT ' + esc(cpt) + '; ICD-10 ' + esc(icd) + '; billed ' + esc(amount) + ') are enclosed for review. We ask that the denial be re-evaluated against the claim record and supporting documentation.</p>' +
        '<p>Supporting documentation to attach: remittance advice, claim record, and any documentation requested by the payer. Our team will verify every attachment before submission.</p>';
    }
    return '<p>' + esc(formatDate(new Date().toISOString().slice(0, 10))) + '</p>' +
      '<p><b>Re: Request for reconsideration — Claim ' + esc(claimId) + '</b><br>Patient: ' + esc(patient) + '<br>Payer: ' + esc(payer) + '<br>Date of service: ' + esc(dos) + '<br>Billed amount: ' + esc(amount) + '<br>Denial: ' + esc(codeLabel) + (code ? ' — ' + esc(reason) : '') + '</p>' +
      '<p>Dear ' + esc(payer) + ' Appeals Team,</p>' + body +
      '<p>Thank you for your review. Please contact our revenue cycle team if additional information is required.</p>' +
      '<p>Sincerely,<br>Summit RCM Services<br>Revenue Cycle Operations</p>';
  }

  function buildAppeal(c, usedIds) {
    const now = new Date().toISOString();
    let id = 'APL-' + sanitizeId(c.claim_id), n = 2;
    while (usedIds && usedIds.has(id)) { id = 'APL-' + sanitizeId(c.claim_id) + '-' + (n++); }
    if (usedIds) usedIds.add(id);
    const html = buildAppealHtml(c);
    return { id, claimId: c.claim_id, patient: c.patient_name || 'Unknown patient', payer: c.payer || 'Unknown payer', dos: c.date_of_service || '', billed: toNum(c.billed_amount) || 0, cpt: c.cpt_code || '', icd: c.icd10_code || '', denialCode: c.denial_code || '', denialReason: c.denial_reason || '', status: 'draft', checklist: { record: false, docs: false, reviewer: false }, html, createdAt: now, updatedAt: now, approvedAt: null, wordCount: countWords(stripHtml(html)) };
  }
  CP.buildAppealHtml = buildAppealHtml;

  const RULE_ACTIONS = {
    required_fields: { title: 'Complete missing claim fields', external: false },
    npi: { title: 'Correct provider NPI', external: false },
    icd10: { title: 'Correct ICD-10 diagnosis code', external: false },
    cpt: { title: 'Correct CPT procedure code', external: false },
    eligibility: { title: 'Verify active eligibility', external: true },
    prior_auth: { title: 'Obtain prior authorization', external: true },
    timely_filing: { title: 'Confirm timely filing window', external: true },
    duplicate: { title: 'Review possible duplicate claim', external: false },
    amount_consistency: { title: 'Reconcile billed amount and line items', external: false },
    date_of_service: { title: 'Correct date of service', external: false }
  };
  CP.RULE_ACTIONS = RULE_ACTIONS;
  const HIGH_RISK = new Set(['eligibility', 'prior_auth', 'timely_filing', 'duplicate']);
  const dueFor = (priority) => (priority === 'High' ? 'Today' : priority === 'Medium' ? 'Tomorrow' : 'In 3 days');

  function generateWorkFromResults(results) {
    const now = new Date().toISOString();
    const manual = (CP.state.tasks || []).filter((t) => t.source === 'manual');
    const usedTaskIds = new Set();
    const makeTaskId = (base) => { let id = base, n = 2; while (usedTaskIds.has(id)) { id = base + '-' + (n++); } usedTaskIds.add(id); return id; };
    const appeals = [], tasks = [];
    const usedAppealIds = new Set();
    let ownerIndex = 0;
    results.forEach((r) => {
      const c = r.claim;
      let appeal = null;
      if (r.denied) { appeal = buildAppeal(c, usedAppealIds); appeals.push(appeal); }
      r.issues.forEach((issue) => {
        const action = RULE_ACTIONS[issue.key] || { title: issue.label, external: false };
        const priority = HIGH_RISK.has(issue.key) || (toNum(c.billed_amount) || 0) >= 1000 ? 'High' : 'Medium';
        tasks.push({ id: makeTaskId('TSK-' + sanitizeId(c.claim_id) + '-' + issue.key), claimId: c.claim_id, patient: c.patient_name || 'Unknown patient', payer: c.payer || 'Unknown payer', title: action.title, detail: issue.message, owner: OWNERS[(ownerIndex++) % OWNERS.length], due: dueFor(priority), priority, status: 'open', source: 'batch', ruleKey: issue.key, external: !!action.external, billed: toNum(c.billed_amount) || 0, createdAt: now });
      });
      if (appeal) {
        const priority = /co-?29/i.test(String(c.denial_code || '')) || (toNum(c.billed_amount) || 0) >= 1000 ? 'High' : 'Medium';
        tasks.push({ id: makeTaskId('TSK-' + sanitizeId(c.claim_id) + '-appeal'), claimId: c.claim_id, patient: c.patient_name || 'Unknown patient', payer: c.payer || 'Unknown payer', title: 'Review and approve appeal draft', detail: (c.denial_code || 'Denial') + (c.denial_reason ? ' — ' + c.denial_reason : ''), owner: 'Alex Rivera', due: dueFor(priority), priority, status: 'open', source: 'batch', ruleKey: 'appeal', appealId: appeal.id, external: true, billed: toNum(c.billed_amount) || 0, createdAt: now });
      }
    });
    CP.state.appeals = appeals;
    CP.state.tasks = [...tasks, ...manual];
  }

  function regenerateAppeals() {
    if (!CP.state.batch) return 0;
    const used = new Set();
    const now = new Date().toISOString();
    CP.state.appeals = CP.state.batch.results.filter((r) => r.denied).map((r) => buildAppeal(r.claim, used));
    // Rebuilt drafts are unaudited again, so reopen any appeal review tasks that were closed by an earlier approval.
    (CP.state.tasks || []).forEach((t) => {
      if (t.ruleKey === 'appeal' && t.status === 'done') { t.status = 'open'; t.completedAt = null; t.updatedAt = now; }
    });
    CP.recordAudit('Appeal drafts regenerated', CP.state.appeals.length + ' draft(s) rebuilt from the latest batch · review tasks reopened', 'file-pen-line');
    CP.persist();
    CP.renderAll();
    return CP.state.appeals.length;
  }

  function runBatch(text, opts) {
    opts = opts || {};
    const fileName = opts.fileName || CP.SAMPLE_FILE;
    let rows;
    try { rows = parseClaimsCsv(text); } catch (err) { CP.state.batchError = err.message; CP.renderBatch(); if (!opts.silent && typeof toast === 'function') toast(err.message); return null; }
    CP.state.batchError = null;
    const enabled = CP.currentEnabled();
    const t0 = performance.now();
    const ev = evaluateBatch(rows, enabled);
    const durationMs = Math.max(Number((performance.now() - t0).toFixed(2)), 0.01);
    CP.state.batch = { fileName, source: opts.source || 'upload', runAt: new Date().toISOString(), durationMs, rows, results: ev.results, stats: ev.stats, ruleStats: computeRuleStats(ev.results, enabled) };
    generateWorkFromResults(ev.results);
    CP.recordAudit('Batch validation completed', ev.stats.total + ' claims processed · ' + ev.stats.clean + ' clean · ' + ev.stats.flagged + ' need review · ' + ev.stats.issues + ' issues found', 'scan-text');
    CP.recordAudit('Appeal drafts generated', CP.state.appeals.length + ' draft(s) from ' + ev.stats.denied + ' denied claim(s)', 'file-pen-line');
    CP.recordAudit('Follow-up tasks generated', CP.state.tasks.filter((t) => t.source === 'batch').length + ' task(s) added to the queue', 'list-checks');
    CP.persist();
    CP.renderAll();
    if (!opts.silent && typeof toast === 'function') toast('Batch complete — ' + ev.stats.total + ' claims, ' + ev.stats.issues + ' issues, ' + CP.state.appeals.length + ' appeal draft' + (CP.state.appeals.length === 1 ? '' : 's'));
    return CP.state.batch;
  }

  function revalidateCurrentBatch() {
    if (!CP.state.batch) { if (typeof toast === 'function') toast('Run a batch first'); return null; }
    const enabled = CP.currentEnabled();
    const t0 = performance.now();
    const ev = evaluateBatch(CP.state.batch.rows, enabled);
    const durationMs = Math.max(Number((performance.now() - t0).toFixed(2)), 0.01);
    CP.state.batch.results = ev.results;
    CP.state.batch.stats = ev.stats;
    CP.state.batch.ruleStats = computeRuleStats(ev.results, enabled);
    CP.state.batch.runAt = new Date().toISOString();
    CP.state.batch.durationMs = durationMs;
    generateWorkFromResults(ev.results);
    CP.recordAudit('Validation re-run', ev.stats.total + ' claims · ' + CP.enabledCount() + ' rules active · ' + ev.stats.issues + ' issues found', 'shield-check');
    CP.recordAudit('Appeal drafts regenerated', CP.state.appeals.length + ' draft(s) rebuilt from the latest run', 'file-pen-line');
    CP.persist();
    CP.renderAll();
    return ev.stats;
  }

  /* ---------- CSV downloads ---------- */
  function downloadCsv(filename, rows) {
    const csv = rows.map((row) => row.map((cell) => { const s = String(cell == null ? '' : cell); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function exportBatchCsv() {
    if (!CP.state.batch) return;
    const rows = [['Claim ID', 'Patient', 'Payer', 'DOS', 'Billed', 'Claim status', 'Validation', 'Issues', 'Denial code', 'Next step']];
    CP.state.batch.results.forEach((r) => { const c = r.claim; rows.push([c.claim_id, c.patient_name, c.payer, c.date_of_service, c.billed_amount, c.claim_status, r.clean ? 'Clean' : 'Needs review', r.issues.map((i) => i.label + ': ' + i.message).join(' | '), c.denial_code || '', nextStepFor(r)]); });
    downloadCsv('claimpilot-batch-results.csv', rows);
  }
  function exportDeniedCsv() {
    if (!CP.state.batch) return;
    const rows = [['Claim ID', 'Patient', 'Payer', 'DOS', 'Billed', 'Denial code', 'Denial reason', 'Appeal status']];
    CP.state.batch.results.filter((r) => r.denied).forEach((r) => { const c = r.claim; const a = CP.state.appeals.find((x) => x.claimId === c.claim_id); rows.push([c.claim_id, c.patient_name, c.payer, c.date_of_service, c.billed_amount, c.denial_code || '', c.denial_reason || '', a ? a.status : 'none']); });
    downloadCsv('claimpilot-denied-claims.csv', rows);
  }
  function exportAppealsCsv() {
    const rows = [['Appeal ID', 'Claim ID', 'Patient', 'Payer', 'DOS', 'Billed', 'Denial code', 'Denial reason', 'Status', 'Words', 'Updated']];
    CP.state.appeals.forEach((a) => rows.push([a.id, a.claimId, a.patient, a.payer, a.dos, a.billed, a.denialCode, a.denialReason, a.status, a.wordCount, a.updatedAt]));
    downloadCsv('claimpilot-appeal-drafts.csv', rows);
  }
  function exportTasksCsv() {
    const rows = [['Task ID', 'Claim ID', 'Patient', 'Payer', 'Task', 'Detail', 'Owner', 'Due', 'Priority', 'Status', 'Source']];
    CP.state.tasks.forEach((t) => rows.push([t.id, t.claimId, t.patient, t.payer, t.title, t.detail, t.owner, t.due, t.priority, t.status, t.source]));
    downloadCsv('claimpilot-follow-up-tasks.csv', rows);
  }
  function exportAuditCsv() {
    const rows = [['Time', 'Event', 'Detail', 'Icon']];
    CP.state.audit.forEach((e) => rows.push([e.at, e.title, e.detail, e.icon]));
    downloadCsv('claimpilot-audit-trail.csv', rows);
  }

  CP.parseCsvRows = parseCsvRows;
  CP.parseClaimsCsv = parseClaimsCsv;
  CP.evaluateBatch = evaluateBatch;
  CP.computeRuleStats = computeRuleStats;
  CP.generateWorkFromResults = generateWorkFromResults;
  CP.regenerateAppeals = regenerateAppeals;
  CP.runBatch = runBatch;
  CP.revalidateCurrentBatch = revalidateCurrentBatch;
  CP.downloadCsv = downloadCsv;
  CP.exportBatchCsv = exportBatchCsv;
  CP.exportDeniedCsv = exportDeniedCsv;
  CP.exportAppealsCsv = exportAppealsCsv;
  CP.exportTasksCsv = exportTasksCsv;
  CP.exportAuditCsv = exportAuditCsv;
})();
