/* ClaimPilot appeal drafts: generated from denied claims, editable and approval-gated. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const { esc, formatDate, formatMoney, countWords, stripHtml } = CP;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => Array.from(root.querySelectorAll(s));

  function pageHeading(eyebrow, title, subtitle, actions) {
    return '<div class="page-heading"><div><div class="eyebrow">' + eyebrow + '</div><h1>' + title + '</h1><p>' + subtitle + '</p></div><div class="heading-actions">' + actions + '</div></div>';
  }

  async function copyText(text, okMessage) {
    try { await navigator.clipboard.writeText(text); if (typeof toast === 'function') toast(okMessage); return; }
    catch (e) { /* fall through to legacy copy */ }
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); if (typeof toast === 'function') toast(okMessage); } catch (err) { if (typeof toast === 'function') toast('Copy failed — select the draft text manually'); }
    ta.remove();
  }
  function downloadText(filename, text) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function appealQueueItem(a, selected) {
    const approved = a.status === 'approved';
    return '<button type="button" class="appeal-item ' + (selected ? 'selected' : '') + '" data-appeal-id="' + esc(a.id) + '"><div class="appeal-item-top"><b>' + esc(a.claimId) + '</b><span class="tag ' + (approved ? 'success' : 'pending') + '">' + (approved ? 'Approved' : 'Draft') + '</span></div><small>' + esc(a.patient) + ' · ' + esc(a.payer) + '</small><span class="denial-pill">' + esc(a.denialCode || 'Denial') + ' · ' + esc(formatMoney(a.billed)) + '</span></button>';
  }

  function checklistComplete(a) { return !!(a.checklist && a.checklist.record && a.checklist.docs && a.checklist.reviewer); }

  function renderAppeals() {
    const page = q('#page-appeals');
    if (!page) return;
    const appeals = CP.state.appeals || [];
    if (!CP.ui.selectedAppealId || !appeals.some((a) => a.id === CP.ui.selectedAppealId)) CP.ui.selectedAppealId = appeals[0] ? appeals[0].id : null;
    const selected = appeals.find((a) => a.id === CP.ui.selectedAppealId) || null;
    const appealNav = q('.nav-item[data-page="appeals"]');
    if (appealNav) { let em = q('em', appealNav); if (!em) { em = document.createElement('em'); appealNav.appendChild(em); } em.textContent = appeals.length; }

    const header = pageHeading('WORKSPACE / APPEAL DRAFTS', 'Appeal drafts', 'Grounded reconsideration letters generated from denied claims in your batch. Every draft needs a human decision before it leaves this workspace.', '<button class="outline-btn" id="exportAppealsBtn"><i data-lucide="download"></i> Export queue</button><button class="primary-btn" id="generateAppeal"><i data-lucide="sparkles"></i> Regenerate drafts</button>');

    if (!appeals.length) {
      page.innerHTML = header + '<div class="appeal-layout"><div class="card source-card"><div class="card-head"><div><h2>Appeal queue</h2><p>No denied claims in the latest batch</p></div><span class="tag neutral-tag">0 drafts</span></div><div class="empty-state">Denied claims in an uploaded CSV automatically become appeal drafts here.</div></div><div class="card editor-card"><div class="empty-state big-empty"><i data-lucide="file-pen-line"></i><h3>No appeal drafts yet</h3><p>Run the 15-claim sample or upload a CSV that includes denied claims with a denial code and reason.</p><button class="primary-btn" id="goBatchFromAppeals"><i data-lucide="layers"></i> Open batch validation</button></div></div></div>';
      bindStatic(page);
      if (typeof iconRefresh === 'function') iconRefresh();
      return;
    }

    const approved = selected.status === 'approved';
    const checks = selected.checklist || { record: false, docs: false, reviewer: false };
    const checklistItems = [
      ['record', 'Record data verified against the claim'],
      ['docs', 'Supporting documentation attached'],
      ['reviewer', 'Qualified reviewer sign-off']
    ];
    const listHTML = appeals.map((a) => appealQueueItem(a, a.id === selected.id)).join('');
    const editorHTML =
      '<div class="editor-head"><div><span class="eyebrow">APPEAL DRAFT · ' + esc(selected.id) + '</span><div class="tag-row"><span class="tag ' + (approved ? 'success' : 'pending') + '">' + (approved ? 'Approved for review' : 'Draft · not approved') + '</span><span class="tag neutral-tag">' + esc(selected.denialCode || 'Denial') + '</span></div></div><div class="editor-actions"><button class="icon-btn" id="copyAppealBtn" title="Copy draft"><i data-lucide="copy"></i></button><button class="icon-btn" id="downloadAppealBtn" title="Download draft"><i data-lucide="download"></i></button><button class="outline-btn" id="saveAppealBtn" ' + (approved ? 'disabled' : '') + '><i data-lucide="save"></i> Save</button><button class="primary-btn" id="approveAppealBtn" ' + (approved ? 'disabled' : '') + '><i data-lucide="' + (approved ? 'check-check' : 'check') + '"></i> ' + (approved ? 'Approved for review' : 'Approve for review') + '</button></div></div>' +
      '<div class="appeal-meta-strip"><div><small>PATIENT</small><b>' + esc(selected.patient) + '</b></div><div><small>PAYER</small><b>' + esc(selected.payer) + '</b></div><div><small>DATE OF SERVICE</small><b>' + esc(formatDate(selected.dos)) + '</b></div><div><small>BILLED AMOUNT</small><b>' + esc(formatMoney(selected.billed)) + '</b></div><div><small>DENIAL</small><b>' + esc(selected.denialCode || 'Not supplied') + '</b></div></div>' +
      '<div class="appeal-reason"><span class="fact-label"><i data-lucide="file-check-2"></i> DENIAL REASON FROM RECORD</span><p>' + esc(selected.denialReason || 'Denial reason not supplied — verify the remittance advice.') + '</p></div>' +
      '<div class="editor ' + (approved ? 'locked' : '') + '" id="appealEditor" contenteditable="' + (approved ? 'false' : 'true') + '" spellcheck="false">' + selected.html + '</div>' +
      '<div class="editor-footer"><span><i data-lucide="info"></i> Verify every statement and attach supporting evidence before submission.</span><span id="wordCount">' + countWords(stripHtml(selected.html)) + ' words</span></div>' +
      '<div class="review-checklist" id="reviewChecklist"><div class="checklist-head"><b>Review checklist</b><small>All three items are required before approval</small></div>' + checklistItems.map(([key, label]) => '<label><input type="checkbox" data-check="' + key + '" ' + (checks[key] ? 'checked' : '') + ' ' + (approved ? 'disabled' : '') + '> ' + label + '</label>').join('') + '</div>';

    page.innerHTML = header +
      '<div class="appeal-layout"><div class="appeal-side"><div class="card appeal-queue-card"><div class="card-head"><div><h2>Appeal queue</h2><p>' + appeals.length + ' draft' + (appeals.length === 1 ? '' : 's') + ' from denied claims</p></div><span class="tag neutral-tag">Human review</span></div><div class="appeal-list" id="appealList">' + listHTML + '</div></div>' +
      '<div class="card grounding-card"><div class="card-head"><div><h2>Grounded generation</h2><p>Built only from record data</p></div><span class="tag success"><i data-lucide="shield-check"></i> Grounded</span></div><div class="grounding-body"><div class="grounding-item"><b>Claim facts</b><small>Patient, payer, DOS, billed amount, CPT and ICD-10 come from the uploaded CSV.</small></div><div class="grounding-item"><b>Denial facts</b><small>The denial code and reason are copied from the claim record, not invented.</small></div><div class="grounding-item"><b>No invented evidence</b><small>Attachments are listed for your team to verify and add before submission.</small></div></div><div class="grounding-foot"><i data-lucide="lock-keyhole"></i> No external submission. Approving marks the draft for internal review only; nothing is transmitted to a payer.</div></div></div>' +
      '<div class="card editor-card">' + editorHTML + '</div></div>';

    bindStatic(page);
    const editor = q('#appealEditor', page);
    if (editor) {
      editor.addEventListener('input', () => {
        const a = currentAppeal(); if (!a || a.status === 'approved') return;
        a.html = editor.innerHTML; a.updatedAt = new Date().toISOString(); a.wordCount = countWords(editor.innerText);
        const wc = q('#wordCount', page); if (wc) wc.textContent = a.wordCount + ' words';
        CP.persist();
      });
    }
    const copyBtn = q('#copyAppealBtn', page);
    if (copyBtn) copyBtn.addEventListener('click', () => copyText(editor ? editor.innerText : stripHtml(selected.html), 'Appeal draft copied to clipboard'));
    const downloadBtn = q('#downloadAppealBtn', page);
    if (downloadBtn) downloadBtn.addEventListener('click', () => { downloadText('appeal-' + selected.claimId + '.txt', editor ? editor.innerText : stripHtml(selected.html)); if (typeof toast === 'function') toast('Appeal draft downloaded'); });
    const saveBtn = q('#saveAppealBtn', page);
    if (saveBtn) saveBtn.addEventListener('click', () => {
      const a = currentAppeal(); if (!a) return;
      if (editor) a.html = editor.innerHTML; a.updatedAt = new Date().toISOString(); a.wordCount = countWords(stripHtml(a.html));
      CP.recordAudit('Appeal draft saved', a.claimId + ' · ' + a.patient + ' · edited by Jordan Miller', 'save');
      CP.persist();
      if (typeof toast === 'function') toast('Appeal draft saved');
    });
    const checklist = q('#reviewChecklist', page);
    if (checklist) checklist.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-check]'); const a = currentAppeal(); if (!cb || !a || a.status === 'approved') return;
      a.checklist = a.checklist || {}; a.checklist[cb.dataset.check] = cb.checked; a.updatedAt = new Date().toISOString(); CP.persist();
      if (checklistComplete(a)) checklist.classList.remove('needs-attention');
    });
    const approveBtn = q('#approveAppealBtn', page);
    if (approveBtn) approveBtn.addEventListener('click', () => {
      const a = currentAppeal(); if (!a || a.status === 'approved') return;
      if (!checklistComplete(a)) {
        const box = q('#reviewChecklist', page); if (box) { box.classList.add('needs-attention'); box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
        if (typeof toast === 'function') toast('Complete the review checklist before approving');
        return;
      }
      if (editor) a.html = editor.innerHTML;
      if (typeof openModal === 'function') openModal('<div class="eyebrow">HUMAN APPROVAL CONTROL</div><h2>Approve appeal draft?</h2><p>This marks the draft for <b>' + esc(a.claimId) + ' · ' + esc(a.patient) + '</b> as reviewed. ClaimPilot does not send, submit, or transmit anything to a payer.</p><div class="disclaimer"><i data-lucide="shield-check"></i> Confirm that every statement is supported by the record and that required evidence is attached.</div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Go back</button><button class="primary-btn" id="confirmAppealApproval"><i data-lucide="check"></i> Approve for review</button></div>');
      const confirm = q('#confirmAppealApproval');
      if (confirm) confirm.addEventListener('click', () => {
        if (typeof closeModal === 'function') closeModal();
        const current = currentAppeal(); if (!current) return;
        current.html = editor ? editor.innerHTML : current.html; current.wordCount = countWords(stripHtml(current.html));
        current.status = 'approved'; current.approvedAt = new Date().toISOString(); current.updatedAt = current.approvedAt;
        CP.recordAudit('Appeal draft approved for review', current.claimId + ' · ' + current.patient + ' · ' + current.payer + ' · internal review only', 'check');
        // Approving the draft closes the matching "Review and approve appeal draft" task.
        let closed = 0;
        (CP.state.tasks || []).forEach((t) => {
          if (t.ruleKey === 'appeal' && t.claimId === current.claimId && t.status === 'open') {
            t.status = 'done'; t.completedAt = current.approvedAt; t.updatedAt = current.approvedAt; closed++;
          }
        });
        if (closed) CP.recordAudit('Follow-up task completed', current.claimId + ' · Review and approve appeal draft · closed by draft approval', 'check-check');
        CP.persist(); CP.renderAll();
        if (typeof toast === 'function') toast('Appeal draft approved for internal review');
      });
      if (typeof iconRefresh === 'function') iconRefresh();
    });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function currentAppeal() {
    return (CP.state.appeals || []).find((a) => a.id === CP.ui.selectedAppealId) || null;
  }

  function bindStatic(page) {
    const list = q('#appealList', page);
    if (list) list.addEventListener('click', (e) => { const b = e.target.closest('[data-appeal-id]'); if (!b) return; CP.ui.selectedAppealId = b.dataset.appealId; renderAppeals(); });
    const exportBtn = q('#exportAppealsBtn', page);
    if (exportBtn) exportBtn.addEventListener('click', () => { CP.exportAppealsCsv(); if (typeof toast === 'function') toast('Appeal queue exported as CSV'); });
    const gen = q('#generateAppeal', page);
    if (gen) gen.addEventListener('click', () => {
      if (!CP.state.batch) { if (typeof toast === 'function') toast('Run a batch first'); return; }
      const approvedCount = (CP.state.appeals || []).filter((a) => a.status === 'approved').length;
      const doRegen = () => { const n = CP.regenerateAppeals(); if (typeof toast === 'function') toast(n + ' appeal draft' + (n === 1 ? '' : 's') + ' regenerated from the latest batch'); };
      if (!approvedCount) { doRegen(); return; }
      if (typeof openModal === 'function') openModal('<div class="eyebrow">REGENERATE APPEAL DRAFTS</div><h2>Replace ' + approvedCount + ' approved draft' + (approvedCount === 1 ? '' : 's') + '?</h2><p>Regenerating rebuilds every appeal draft from the latest batch results. Approved drafts return to draft status and checklist progress is reset.</p><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Cancel</button><button class="primary-btn" id="confirmRegenAppeals"><i data-lucide="sparkles"></i> Regenerate drafts</button></div>');
      const confirm = q('#confirmRegenAppeals');
      if (confirm) confirm.addEventListener('click', () => { if (typeof closeModal === 'function') closeModal(); doRegen(); });
      if (typeof iconRefresh === 'function') iconRefresh();
    });
    const goBatch = q('#goBatchFromAppeals', page);
    if (goBatch) goBatch.addEventListener('click', () => { if (typeof showPage === 'function') showPage('batch'); });
  }

  CP.copyText = copyText;
  CP.downloadText = downloadText;
  CP.renderAppeals = renderAppeals;
  CP.focusAppeal = function (claimId) { const a = (CP.state.appeals || []).find((x) => x.claimId === claimId); if (a) CP.ui.selectedAppealId = a.id; renderAppeals(); };
})();
