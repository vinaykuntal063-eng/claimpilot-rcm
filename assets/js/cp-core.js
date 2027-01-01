/* ClaimPilot core: constants, helpers, validation rules and local state. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const OWNERS = ['Jordan Miller', 'Alex Rivera', 'Sam Kim'];
  const STORAGE_KEY = 'claimpilot.workspace.v2';
  const SAMPLE_FILE = 'claims-15-sample.csv';

  // Embedded copy so the 15-claim demo also works when index.html is opened from disk.
  const SAMPLE_CSV = `claim_id,patient_name,payer,member_id,provider_name,provider_npi,date_of_service,cpt_code,icd10_code,billed_amount,line_items_total,prior_auth_required,prior_auth_on_file,eligibility_status,days_since_service,claim_status,denial_code,denial_reason
CLM-20401,Maya Patel,Northstar Health Plan,MEM-20401-01,Dr. Maya Patel,1234567893,2024-09-16,99214,E11.9,185.00,185.00,No,No,Active,12,Ready to submit,,
CLM-20402,Aaron Lee,Aetna Commercial,MEM-20402-04,Dr. Aaron Lee,1467829036,2024-09-18,99213,I10,140.00,140.00,No,No,Active,8,Ready to submit,,
CLM-20403,Sofia Nguyen,United Healthcare,MEM-20403-07,Dr. Sofia Nguyen,1283391047,2024-09-20,99214,J06.9,210.00,210.00,No,No,Active,15,Denied,CO-29,The time limit for filing has expired.
CLM-20404,Ethan Brooks,Cigna Commercial,,Dr. Maya Patel,1234567893,2024-09-22,99215,R10.9,260.00,260.00,No,No,Active,10,Ready to submit,,
CLM-20405,Priya Shah,BlueCross Midwest,MEM-20405-12,Dr. Aaron Lee,1467829031,2024-09-23,99214,M54.5,175.00,175.00,No,No,Active,9,Ready to submit,,
CLM-20406,Marcus Reed,Northstar Health Plan,MEM-20406-15,Dr. Sofia Nguyen,1283391047,2024-09-24,99213,E1.9,150.00,150.00,No,No,Active,7,Ready to submit,,
CLM-20407,Lena Ortiz,Aetna Commercial,MEM-20407-18,Dr. Maya Patel,1234567893,2024-09-25,9921,I10,120.00,120.00,No,No,Active,6,Ready to submit,,
CLM-20408,Daniel Kim,United Healthcare,MEM-20408-21,Dr. Aaron Lee,1467829036,2024-09-26,99214,E11.65,195.00,195.00,No,No,Inactive,5,Ready to submit,,
CLM-20409,Grace Turner,BlueCross Midwest,MEM-20409-24,Dr. Sofia Nguyen,1283391047,2024-09-27,70553,R51.9,1150.00,1150.00,Yes,No,Active,10,Ready to submit,,
CLM-20410,Omar Hassan,Cigna Commercial,MEM-20410-27,Dr. Maya Patel,1234567893,2023-08-22,97110,M54.5,95.00,95.00,No,No,Active,400,Ready to submit,,
CLM-20411,Nina Patel,Northstar Health Plan,MEM-20411-30,Dr. Aaron Lee,1467829036,2024-09-20,99214,J06.9,180.00,180.00,No,No,Active,11,Denied,CO-16,Claim lacks information needed for adjudication.
CLM-20412,Nina Patel,Northstar Health Plan,MEM-20411-30,Dr. Aaron Lee,1467829036,2024-09-20,99214,J06.9,180.00,180.00,No,No,Active,11,Ready to submit,,
CLM-20413,Lucas Meyer,Aetna Commercial,MEM-20413-33,Dr. Sofia Nguyen,1283391047,2024-09-29,99213,S93.4,240.00,210.00,No,No,Active,3,Ready to submit,,
CLM-20414,Hannah Cole,United Healthcare,MEM-20414-36,Dr. Maya Patel,1234567893,2024-09-15,90834,F41.1,130.00,130.00,No,No,Active,20,Denied,CO-97,The benefit for this service is included in the payment/allowance for another service or procedure that has already been adjudicated.
CLM-20415,Robert Evans,Cigna Commercial,MEM-20415-39,Dr. Aaron Lee,1467829036,2024-09-12,27447,M17.11,6800.00,6800.00,Yes,No,Active,25,Ready to submit,,`;

  CP.SAMPLE_FILE = SAMPLE_FILE;
  CP.SAMPLE_CSV = SAMPLE_CSV;
  CP.OWNERS = OWNERS;
  CP.STORAGE_KEY = STORAGE_KEY;
  CP.ui = { batchFilter: 'all', batchSearch: '', followFilter: 'all', followSearch: '', auditSearch: '', selectedAppealId: null, selectedDenialId: null };

  /* ---------- Small DOM and formatting helpers ---------- */
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const toNum = (value) => {
    if (typeof value === 'number') return value;
    const cleaned = String(value == null ? '' : value).replace(/[$,%\s]/g, '');
    if (cleaned === '') return NaN;
    return Number(cleaned);
  };
  const isYes = (value) => ['yes', 'y', 'true', '1', 'required'].includes(String(value == null ? '' : value).trim().toLowerCase());
  const parseDateValue = (value) => {
    const s = String(value == null ? '' : value).trim();
    if (!s) return null;
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) { const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return isNaN(d.getTime()) ? null : d; }
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) { const d = new Date(Date.UTC(+m[3], +m[1] - 1, +m[2])); return isNaN(d.getTime()) ? null : d; }
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  };
  const formatDate = (value) => {
    const d = parseDateValue(value);
    if (!d) return value ? String(value) : '—';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  };
  const formatMoney = (value) => {
    const n = toNum(value);
    if (!Number.isFinite(n)) return value ? String(value) : '—';
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const formatDuration = (ms) => {
    const n = Math.max(Number(ms) || 0, 0.01);
    if (n < 10) return n.toFixed(2) + ' ms';
    if (n < 1000) return n.toFixed(1) + ' ms';
    return (n / 1000).toFixed(2) + ' s';
  };
  const formatDateTime = (iso) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const formatClock = (iso) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };
  const timeAgo = (iso) => {
    const t = new Date(iso).getTime();
    if (!Number.isFinite(t)) return '—';
    const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (sec < 45) return 'Just now';
    if (sec < 3600) return Math.round(sec / 60) + ' min ago';
    if (sec < 86400) return Math.round(sec / 3600) + ' hr ago';
    return formatDate(iso);
  };
  const formatAuditTime = (iso) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return sameDay ? formatClock(iso) : formatDate(iso) + ' · ' + formatClock(iso);
  };
  const stripHtml = (html) => { const d = document.createElement('div'); d.innerHTML = String(html || '').replace(/<\/(p|div|li|h[1-6])>/gi, '\n').replace(/<br\s*\/?>/gi, '\n'); return (d.textContent || '').replace(/\n{3,}/g, '\n\n').trim(); };
  const countWords = (text) => { const m = String(text || '').trim().match(/\S+/g); return m ? m.length : 0; };
  const sanitizeId = (value) => String(value == null ? '' : value).replace(/[^A-Za-z0-9_-]/g, '_');
  const initials = (name) => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '—';

  CP.esc = esc;
  CP.toNum = toNum;
  CP.isYes = isYes;
  CP.parseDateValue = parseDateValue;
  CP.formatDate = formatDate;
  CP.formatMoney = formatMoney;
  CP.formatDuration = formatDuration;
  CP.formatDateTime = formatDateTime;
  CP.formatClock = formatClock;
  CP.timeAgo = timeAgo;
  CP.formatAuditTime = formatAuditTime;
  CP.stripHtml = stripHtml;
  CP.countWords = countWords;
  CP.sanitizeId = sanitizeId;
  CP.initials = initials;

  /* ---------- Validation rule set (10 real, deterministic checks) ---------- */
  const RULES = [
    {
      key: 'required_fields', label: 'Required fields', description: 'Claim ID, patient, payer, member ID, provider, NPI, DOS, CPT, ICD-10 and amount must be present.',
      recommendation: 'Complete the missing field(s) from the source record before submission.',
      passMessage: 'All required fields are present.',
      test: (c) => {
        const required = [['claim_id', 'Claim ID'], ['patient_name', 'Patient name'], ['payer', 'Payer'], ['member_id', 'Member ID'], ['provider_name', 'Provider'], ['provider_npi', 'Provider NPI'], ['date_of_service', 'Date of service'], ['cpt_code', 'CPT code'], ['icd10_code', 'ICD-10 code'], ['billed_amount', 'Billed amount']];
        const missing = required.filter(([key]) => String(c[key] == null ? '' : c[key]).trim() === '').map(([, label]) => label);
        return missing.length ? 'Missing required field' + (missing.length > 1 ? 's' : '') + ': ' + missing.join(', ') + '.' : null;
      }
    },
    {
      key: 'eligibility', label: 'Eligibility status', description: 'Coverage must be active on the claim record before work continues.',
      recommendation: 'Re-verify coverage with the payer or eligibility response and update the record.',
      passMessage: 'Eligibility status is Active.',
      test: (c) => {
        const status = String(c.eligibility_status || '').trim();
        if (/^active$/i.test(status)) return null;
        return 'Eligibility status is ' + (status || 'missing') + '; verify coverage before submission.';
      }
    },
    {
      key: 'npi', label: 'Provider NPI', description: '10 digits with a valid Luhn check digit using the 80840 prefix.',
      recommendation: 'Correct the provider NPI from the enrollment record and re-run validation.',
      passMessage: 'NPI passes the 10-digit Luhn check.',
      test: (c) => {
        const npi = String(c.provider_npi || '').trim();
        if (!/^\d{10}$/.test(npi)) return 'NPI “' + (npi || 'missing') + '” must contain exactly 10 digits.';
        const base = '80840' + npi.slice(0, 9);
        let sum = 0;
        for (let i = base.length - 1, j = 1; i >= 0; i--, j++) {
          let d = +base[i];
          if (j % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
          sum += d;
        }
        const check = (10 - (sum % 10)) % 10;
        return check === +npi[9] ? null : 'NPI ' + npi + ' fails the Luhn check digit validation.';
      }
    },
    {
      key: 'icd10', label: 'ICD-10 format', description: 'Diagnosis code must follow ICD-10-CM structure (letter, digits, optional decimal).',
      recommendation: 'Correct the ICD-10 code from the signed encounter documentation.',
      passMessage: 'ICD-10 code format is valid.',
      test: (c) => {
        const code = String(c.icd10_code || '').trim().toUpperCase();
        if (!code) return 'ICD-10 code is missing.';
        return /^[A-TV-Z][0-9][0-9A-Z](?:\.[0-9A-Z]{1,4})?$/.test(code) ? null : 'ICD-10 code “' + code + '” is not in a valid format.';
      }
    },
    {
      key: 'cpt', label: 'CPT / HCPCS format', description: 'Procedure code must be a 5-digit CPT/HCPCS code.',
      recommendation: 'Correct the procedure code from the charge master or encounter note.',
      passMessage: 'Procedure code is a valid 5-digit format.',
      test: (c) => {
        const code = String(c.cpt_code || '').trim();
        if (!code) return 'Procedure code is missing.';
        return /^\d{5}$/.test(code) ? null : 'CPT code “' + code + '” must be 5 digits.';
      }
    },
    {
      key: 'date_of_service', label: 'Date of service', description: 'Service date must be a valid calendar date that is not in the future.',
      recommendation: 'Correct the date of service from the encounter record.',
      passMessage: 'Date of service is valid and not in the future.',
      test: (c) => {
        const d = parseDateValue(c.date_of_service);
        if (!d) return 'Date of service “' + (c.date_of_service || '') + '” is missing or not a valid date.';
        const now = new Date();
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        return d.getTime() > today ? 'Date of service is in the future.' : null;
      }
    },
    {
      key: 'timely_filing', label: 'Timely filing', description: 'Days from service to submission must not exceed the 365-day demo threshold.',
      recommendation: 'Confirm the original submission date and file an appeal with timely-filing evidence if the deadline has passed.',
      passMessage: 'Within the 365-day timely-filing threshold.',
      test: (c) => {
        const raw = String(c.days_since_service == null ? '' : c.days_since_service).trim();
        if (raw === '') return null;
        const days = toNum(raw);
        if (!Number.isFinite(days)) return 'Days since service “' + raw + '” is not numeric.';
        if (days < 0) return 'Days since service cannot be negative.';
        return days > 365 ? 'Timely filing risk: ' + days + ' days since service exceeds the 365-day threshold.' : null;
      }
    },
    {
      key: 'prior_auth', label: 'Prior authorization', description: 'When authorization is required, the authorization must be on file.',
      recommendation: 'Obtain the authorization or retro-authorization from the payer, or re-check the requirement for the plan.',
      passMessage: 'Prior authorization requirement is satisfied or not applicable.',
      test: (c) => {
        if (!isYes(c.prior_auth_required)) return null;
        if (isYes(c.prior_auth_on_file)) return null;
        return 'Prior authorization is required for CPT ' + (c.cpt_code || '—') + ' but is not on file.';
      }
    },
    {
      key: 'duplicate', label: 'Duplicate claim', description: 'Detects a second claim with the same patient, DOS, payer and CPT.',
      recommendation: 'Confirm whether this is a duplicate; void or correct the claim before resubmission.',
      passMessage: 'No duplicate claim detected.',
      test: (c, ctx) => {
        const patient = String(c.patient_name || '').trim().toLowerCase();
        const dos = String(c.date_of_service || '').trim().toLowerCase();
        const payer = String(c.payer || '').trim().toLowerCase();
        const cpt = String(c.cpt_code || '').trim().toLowerCase();
        if (!patient || !dos || !payer || !cpt) return null;
        const key = [patient, dos, payer, cpt].join('|');
        const first = ctx.seen.get(key);
        if (first) return 'Possible duplicate of ' + first + ' (same patient, DOS, payer and CPT).';
        ctx.seen.set(key, c.claim_id || 'earlier row');
        return null;
      }
    },
    {
      key: 'amount_consistency', label: 'Amount consistency', description: 'Billed amount must be positive and match the line-item total when supplied.',
      recommendation: 'Reconcile the billed amount with the charge line items and correct the claim record.',
      passMessage: 'Billed amount is positive and matches line items.',
      test: (c) => {
        const billed = toNum(c.billed_amount);
        if (!Number.isFinite(billed) || billed <= 0) return 'Billed amount must be greater than $0.00.';
        const lineRaw = String(c.line_items_total == null ? '' : c.line_items_total).trim();
        if (lineRaw === '') return null;
        const line = toNum(lineRaw);
        if (!Number.isFinite(line)) return 'Line-item total “' + lineRaw + '” is not numeric.';
        return Math.abs(billed - line) > 0.01 ? 'Billed amount ' + formatMoney(billed) + ' does not match line-item total ' + formatMoney(line) + '.' : null;
      }
    }
  ];

  const RULE_BY_KEY = {};
  RULES.forEach((r) => { RULE_BY_KEY[r.key] = r; });
  CP.RULES = RULES;
  CP.RULE_BY_KEY = RULE_BY_KEY;

  /* ---------- State, persistence and audit trail ---------- */
  function defaultState() {
    const enabledRules = {};
    RULES.forEach((r) => { enabledRules[r.key] = true; });
    return { version: 2, batch: null, appeals: [], tasks: [], audit: [], settings: { minutesPerClaim: 8, hourlyCost: 24, enabledRules } };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 2) return defaultState();
      const base = defaultState();
      return {
        version: 2,
        batch: parsed.batch && Array.isArray(parsed.batch.rows) ? parsed.batch : null,
        appeals: Array.isArray(parsed.appeals) ? parsed.appeals : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        settings: { minutesPerClaim: Math.min(30, Math.max(2, Number(parsed.settings && parsed.settings.minutesPerClaim) || 8)), hourlyCost: Math.min(60, Math.max(15, Number(parsed.settings && parsed.settings.hourlyCost) || 24)), enabledRules: Object.assign(base.settings.enabledRules, parsed.settings && parsed.settings.enabledRules) }
      };
    } catch (e) { return defaultState(); }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(CP.state)); } catch (e) { /* storage unavailable: keep in-memory state */ }
  }
  CP.defaultState = defaultState;
  CP.persist = persist;
  CP.currentEnabled = function () {
    const enabled = {};
    RULES.forEach((r) => { enabled[r.key] = !CP.state || !CP.state.settings || CP.state.settings.enabledRules[r.key] !== false; });
    return enabled;
  };
  CP.enabledCount = function () { return RULES.filter((r) => CP.currentEnabled()[r.key]).length; };

  const AUDIT_COLORS = { check: 'green', 'check-check': 'green', 'scan-text': 'blue', 'shield-check': 'blue', 'file-pen-line': 'purple', sparkles: 'purple', 'list-checks': 'blue', 'list-todo': 'blue', 'upload-cloud': 'blue', save: 'blue', mail: 'blue', 'circle-alert': 'orange', 'triangle-alert': 'orange', 'rotate-ccw': 'gray', 'settings-2': 'gray', 'shield-alert': 'gray', copy: 'gray', info: 'gray', 'clipboard-check': 'green', 'user-check': 'green' };

  function renderAudit() {
    const list = document.getElementById('auditList');
    if (!list) return;
    const term = (CP.ui.auditSearch || '').trim().toLowerCase();
    const events = (CP.state.audit || []).filter((e) => !term || (e.title + ' ' + e.detail + ' ' + e.icon).toLowerCase().includes(term));
    const count = document.getElementById('auditCount');
    if (count) count.textContent = events.length + ' event' + (events.length === 1 ? '' : 's');
    list.innerHTML = events.length ? events.map((e) => '<div class="audit-event"><span class="audit-line"></span><span class="audit-symbol ' + (AUDIT_COLORS[e.icon] || 'gray') + '"><i data-lucide="' + esc(e.icon || 'sparkles') + '"></i></span><div><b>' + esc(e.title) + '</b><p>' + esc(e.detail) + '</p></div><time>' + esc(formatAuditTime(e.at)) + '</time></div>').join('') : '<div class="empty-state">No audit events match your search.</div>';
    if (typeof iconRefresh === 'function') iconRefresh();
  }
  function recordAudit(title, detail, icon) {
    if (!CP.state) return;
    CP.state.audit = CP.state.audit || [];
    CP.state.audit.unshift({ id: 'AUD-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), title, detail, icon: icon || 'sparkles', at: new Date().toISOString() });
    if (CP.state.audit.length > 150) CP.state.audit.length = 150;
    persist();
    renderAudit();
    if (typeof CP.syncOverview === 'function') CP.syncOverview();
  }
  CP.AUDIT_COLORS = AUDIT_COLORS;
  CP.renderAudit = renderAudit;
  CP.recordAudit = recordAudit;
  // Route every legacy addAudit call (from main.js handlers) through the persisted audit trail.
  window.addAudit = function (title, detail, icon) { recordAudit(title, detail, icon || 'sparkles'); };

  CP.initState = function () {
    CP.state = loadState();
    const defaults = {};
    RULES.forEach((r) => { defaults[r.key] = true; });
    CP.state.settings.enabledRules = Object.assign(defaults, CP.state.settings.enabledRules || {});
    if (CP.state.batch && Array.isArray(CP.state.batch.rows)) {
      // Recompute checks from stored raw rows so the rule engine and UI always stay in sync.
      const enabled = CP.currentEnabled();
      const ev = CP.evaluateBatch ? CP.evaluateBatch(CP.state.batch.rows, enabled) : null;
      if (ev) {
        CP.state.batch.results = ev.results;
        CP.state.batch.stats = ev.stats;
        CP.state.batch.ruleStats = CP.computeRuleStats ? CP.computeRuleStats(ev.results, enabled) : [];
      }
    }
  };
})();
