/* ClaimPilot follow-up queue: generated tasks, manual tasks, message drafts and completion. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const { esc, formatDate, formatMoney, initials, sanitizeId } = CP;
  const q = (s, root = document) => root.querySelector(s);
  const qa = (s, root = document) => Array.from(root.querySelectorAll(s));

  function isoLocal(d) { const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0'); return y + '-' + m + '-' + day; }
  function taskCounts(tasks) {
    return {
      all: tasks.length,
      open: tasks.filter((t) => t.status === 'open').length,
      high: tasks.filter((t) => t.status === 'open' && t.priority === 'High').length,
      today: tasks.filter((t) => t.status === 'open' && t.due === 'Today').length,
      completed: tasks.filter((t) => t.status === 'done').length
    };
  }
  function filteredTasks() {
    const tasks = CP.state.tasks || [];
    const filter = CP.ui.followFilter || 'all';
    const term = (CP.ui.followSearch || '').trim().toLowerCase();
    const rank = { High: 0, Medium: 1, Low: 2 };
    return tasks.filter((t) => {
      if (filter === 'open' && t.status !== 'open') return false;
      if (filter === 'high' && !(t.status === 'open' && t.priority === 'High')) return false;
      if (filter === 'today' && !(t.status === 'open' && t.due === 'Today')) return false;
      if (filter === 'completed' && t.status !== 'done') return false;
      if (term) { const hay = [t.title, t.detail, t.claimId, t.patient, t.payer, t.owner, t.priority, t.due].join(' ').toLowerCase(); if (!hay.includes(term)) return false; }
      return true;
    }).sort((a, b) => (a.status === 'done' ? 1 : 0) - (b.status === 'done' ? 1 : 0) || (rank[a.priority] || 0) - (rank[b.priority] || 0));
  }
  function avatarClass(owner) { if (owner === 'Jordan Miller') return 'blue-avatar'; if (owner === 'Sam Kim') return 'green-avatar'; return ''; }
  function priorityClass(p) { return p === 'High' ? 'high' : p === 'Medium' ? 'pending' : 'low'; }

  function renderFollowupRows() {
    const tbody = q('#taskRows');
    if (!tbody) return;
    const all = CP.state.tasks || [];
    const rows = filteredTasks();
    const meta = q('#followupMeta');
    if (meta) meta.textContent = 'Showing ' + rows.length + ' of ' + all.length + ' task' + (all.length === 1 ? '' : 's') + ' · ' + taskCounts(all).open + ' open';
    if (!rows.length) { tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state">No tasks match this view. Try another filter or create a task.</div></td></tr>'; return; }
    tbody.innerHTML = rows.map((t) => {
      const done = t.status === 'done';
      return '<tr class="' + (done ? 'task-done' : '') + '"><td><b>' + esc(t.title) + '</b><small>' + esc(t.claimId) + ' · ' + esc(t.patient) + ' · ' + esc(t.payer) + '</small><small class="task-detail">' + esc(t.detail) + '</small></td><td><span class="owner"><span class="avatar small-avatar ' + avatarClass(t.owner) + '">' + esc(initials(t.owner)) + '</span>' + esc(t.owner) + '</span></td><td><span class="due ' + (!done && t.priority === 'High' && t.due === 'Today' ? 'overdue' : '') + '">' + esc(t.due) + '</span></td><td><span class="tag ' + priorityClass(t.priority) + '">' + esc(t.priority) + '</span></td><td><span class="tag ' + (done ? 'success' : 'neutral-tag') + '">' + (done ? 'Completed' : 'Open') + '</span></td><td class="task-actions"><button class="outline-btn small" data-task-msg="' + esc(t.id) + '">Draft message</button><button class="outline-btn small" data-task-toggle="' + esc(t.id) + '">' + (done ? 'Reopen' : 'Mark done') + '</button></td></tr>';
    }).join('');
  }

  function renderFollowups() {
    const page = q('#page-followup');
    if (!page) return;
    const tasks = CP.state.tasks || [];
    const counts = taskCounts(tasks);
    const filter = CP.ui.followFilter || 'all';
    const navEm = q('.nav-item[data-page="followup"] em'); if (navEm) navEm.textContent = counts.open;
    const stats = [
      ['blue-icon', 'list-todo', counts.open, 'Open tasks'],
      ['red-icon', 'triangle-alert', counts.high, 'High priority'],
      ['orange-icon', 'clock-3', counts.today, 'Due today'],
      ['green-icon', 'check-check', counts.completed, 'Completed']
    ];
    const defs = [['all', 'All'], ['open', 'Open'], ['high', 'High priority'], ['today', 'Due today'], ['completed', 'Completed']];
    const mapCount = { all: counts.all, open: counts.open, high: counts.high, today: counts.today, completed: counts.completed };
    page.innerHTML = '<div class="page-heading"><div><div class="eyebrow">WORKSPACE / FOLLOW-UP QUEUE</div><h1>Follow-up queue</h1><p>Every validation exception and denied claim has an owner, a due date, and an approval gate before any message is sent.</p></div><div class="heading-actions"><button class="outline-btn" id="exportTasksBtn"><i data-lucide="download"></i> Export CSV</button><button class="primary-btn" id="assignBtn"><i data-lucide="plus"></i> Create task</button></div></div>' +
      '<div class="queue-stats">' + stats.map(([cls, icon, value, label]) => '<div class="mini-stat"><span class="' + cls + '"><i data-lucide="' + icon + '"></i></span><div><b>' + value + '</b><small>' + label + '</small></div></div>').join('') + '</div>' +
      '<div class="card queue-card"><div class="card-head"><div><h2>Follow-up tasks</h2><p id="followupMeta"></p></div><div class="table-tools"><div class="search"><i data-lucide="search"></i><input id="followSearch" placeholder="Search claim, task, owner" value="' + esc(CP.ui.followSearch || '') + '"></div></div></div>' +
      '<div class="filters follow-filters" id="followFilters">' + defs.map(([key, label]) => '<button class="filter ' + (filter === key ? 'active' : '') + '" data-ffilter="' + key + '">' + label + ' <span>' + mapCount[key] + '</span></button>').join('') + '</div>' +
      '<div class="table-wrap"><table class="follow-table"><thead><tr><th>TASK / CLAIM</th><th>OWNER</th><th>DUE</th><th>PRIORITY</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody id="taskRows"></tbody></table></div></div>' +
      '<div class="approval-note"><i data-lucide="shield-check"></i><div><b>Approval controls are on</b><p>No emails or external actions are connected. Draft messages and task changes are logged to the audit trail; nothing leaves this workspace without a human decision.</p></div></div>';

    const filters = q('#followFilters', page);
    if (filters) filters.addEventListener('click', (e) => { const b = e.target.closest('[data-ffilter]'); if (!b) return; CP.ui.followFilter = b.dataset.ffilter; renderFollowups(); });
    const search = q('#followSearch', page);
    if (search) search.addEventListener('input', () => { CP.ui.followSearch = search.value; renderFollowupRows(); });
    const tbody = q('#taskRows', page);
    if (tbody) tbody.addEventListener('click', (e) => {
      const msg = e.target.closest('[data-task-msg]'); if (msg) { openTaskMessage(msg.dataset.taskMsg); return; }
      const toggle = e.target.closest('[data-task-toggle]'); if (toggle) toggleTask(toggle.dataset.taskToggle);
    });
    const exportBtn = q('#exportTasksBtn', page);
    if (exportBtn) exportBtn.addEventListener('click', () => { CP.exportTasksCsv(); if (typeof toast === 'function') toast('Follow-up tasks exported as CSV'); });
    const assign = q('#assignBtn', page);
    if (assign) assign.addEventListener('click', openCreateTaskModal);
    renderFollowupRows();
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function openCreateTaskModal() {
    if (typeof openModal !== 'function') return;
    const results = CP.state.batch ? CP.state.batch.results : [];
    const options = results.map((r) => '<option value="' + esc(r.claim.claim_id) + '">' + esc(r.claim.claim_id) + ' · ' + esc(r.claim.patient_name || 'Unknown patient') + '</option>').join('') || '<option value="">No batch loaded</option>';
    const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    openModal('<div class="eyebrow">FOLLOW-UP QUEUE</div><h2>Create a follow-up task</h2><p>Assign a next step to a teammate. External actions stay disabled in this workspace.</p><div class="modal-form"><label>Claim<select id="taskClaim">' + options + '</select></label><label>Task title<input id="taskTitle" value="Confirm claim status with payer" maxlength="90"></label><label>Owner<select id="taskOwner"><option>Jordan Miller</option><option>Alex Rivera</option><option>Sam Kim</option></select></label><label>Priority<select id="taskPriority"><option>High</option><option selected>Medium</option><option>Low</option></select></label><label>Due date<input id="taskDue" type="date" value="' + isoLocal(tomorrow) + '"></label></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Cancel</button><button class="primary-btn" id="createTaskSave"><i data-lucide="plus"></i> Create task</button></div>');
    const save = q('#createTaskSave');
    if (save) save.addEventListener('click', () => {
      const claimId = q('#taskClaim') ? q('#taskClaim').value : '';
      const title = (q('#taskTitle') ? q('#taskTitle').value : '').trim();
      const owner = q('#taskOwner') ? q('#taskOwner').value : 'Jordan Miller';
      const priority = q('#taskPriority') ? q('#taskPriority').value : 'Medium';
      const dueRaw = q('#taskDue') ? q('#taskDue').value : '';
      if (!title) { if (typeof toast === 'function') toast('Add a task title before saving'); const input = q('#taskTitle'); if (input) input.focus(); return; }
      const result = results.find((r) => r.claim.claim_id === claimId);
      const today = isoLocal(new Date());
      const due = !dueRaw ? 'Tomorrow' : dueRaw === today ? 'Today' : dueRaw === isoLocal(tomorrow) ? 'Tomorrow' : formatDate(dueRaw);
      const task = { id: 'TSK-MAN-' + Date.now(), claimId: claimId || 'MANUAL', patient: result ? result.claim.patient_name : 'General', payer: result ? result.claim.payer : 'Internal', title, detail: 'Manual follow-up task created by Jordan Miller', owner, due, priority, status: 'open', source: 'manual', ruleKey: 'manual', external: false, billed: result ? (CP.toNum(result.claim.billed_amount) || 0) : 0, createdAt: new Date().toISOString() };
      CP.state.tasks.unshift(task);
      CP.recordAudit('Follow-up task created', task.claimId + ' · ' + task.title + ' · assigned to ' + task.owner, 'list-checks');
      CP.persist();
      if (typeof closeModal === 'function') closeModal();
      CP.renderAll();
      if (typeof toast === 'function') toast('Task created and assigned to ' + owner);
    });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  function toggleTask(taskId) {
    const task = (CP.state.tasks || []).find((t) => t.id === taskId);
    if (!task) return;
    const wasDone = task.status === 'done';
    task.status = wasDone ? 'open' : 'done';
    task.completedAt = wasDone ? null : new Date().toISOString();
    task.updatedAt = new Date().toISOString();
    CP.recordAudit(wasDone ? 'Follow-up task reopened' : 'Follow-up task completed', task.claimId + ' · ' + task.title + ' · ' + task.owner, wasDone ? 'rotate-ccw' : 'check');
    CP.persist();
    CP.renderAll();
    if (typeof toast === 'function') toast(wasDone ? 'Task reopened and returned to the queue' : 'Task marked complete');
  }

  function openTaskMessage(taskId) {
    const task = (CP.state.tasks || []).find((t) => t.id === taskId);
    if (!task || typeof openModal !== 'function') return;
    const result = (CP.state.batch ? CP.state.batch.results : []).find((r) => r.claim.claim_id === task.claimId);
    const c = result ? result.claim : {};
    const patient = c.patient_name || task.patient;
    const payer = c.payer || task.payer;
    const amount = formatMoney(c.billed_amount != null ? c.billed_amount : task.billed);
    const dos = c.date_of_service ? formatDate(c.date_of_service) : 'the date of service on record';
    const subject = task.external ? 'Claim ' + task.claimId + ' — ' + task.title : 'Internal follow-up — ' + task.claimId + ' · ' + task.title;
    let finding;
    if (task.ruleKey === 'eligibility') finding = 'Our record shows the eligibility status as ' + (c.eligibility_status || 'unknown') + '. Please verify active coverage for the date of service and confirm any correction required.';
    else if (task.ruleKey === 'prior_auth') finding = 'Our record indicates prior authorization is required for CPT ' + (c.cpt_code || 'the service') + ' and an authorization is not currently on file. Please confirm the authorization requirements and whether a retro-authorization request can be initiated.';
    else if (task.ruleKey === 'timely_filing') finding = 'Our record shows ' + (c.days_since_service || 'many') + ' days since the date of service. Please confirm the filing deadline in the applicable plan policy and the current status of the claim.';
    else if (task.ruleKey === 'appeal') finding = 'An appeal draft has been prepared for internal review. Please confirm the appeal mailing address or portal and any supporting documentation required.';
    else if (task.ruleKey === 'manual') finding = 'Please confirm the current status of this follow-up and tell us what is needed to resolve it.';
    else finding = 'Our review identified the following item: ' + (task.detail || task.title) + '. Please confirm what is needed to resolve it.';
    let body;
    if (task.external) {
      body = '<p>Hello ' + esc(payer) + ' Provider Services team,</p><p>We are following up on claim ' + esc(task.claimId) + ' for ' + esc(patient) + ' (date of service ' + esc(dos) + '; billed ' + esc(amount) + '). ' + esc(finding) + '</p><p>Thank you,<br>Summit RCM Services<br>Revenue Cycle Operations</p>';
    } else {
      body = '<p>Hello team,</p><p>Internal follow-up for claim ' + esc(task.claimId) + ' — ' + esc(patient) + '. Task: ' + esc(task.title) + '. Finding: ' + esc(task.detail || 'manual follow-up') + '. Please update the record and re-run validation once this is resolved.</p><p>Thank you,<br>Summit RCM Services<br>Revenue Cycle Operations</p>';
    }
    openModal('<div class="eyebrow">FOLLOW-UP DRAFT · ' + esc(task.claimId) + '</div><h2>Review message before approval</h2><p>Generated from the task and claim record. No email is sent from this workspace.</p><div class="draft-preview"><b>To:</b> ' + esc(task.external ? payer + ' Provider Services' : 'Revenue Cycle Team') + '<br><b>Subject:</b> ' + esc(subject) + '</div><div class="draft-preview">' + body + '</div><div class="disclaimer"><i data-lucide="info"></i> Suggested copy only. Verify claim details before approving.</div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Close</button><button class="primary-btn" id="confirmTaskMessage"><i data-lucide="check"></i> Approve draft</button></div>');
    const confirm = q('#confirmTaskMessage');
    if (confirm) confirm.addEventListener('click', () => {
      task.draftApprovedAt = new Date().toISOString();
      task.updatedAt = task.draftApprovedAt;
      CP.recordAudit('Follow-up draft approved', task.claimId + ' · ' + task.title + ' · internal review only', 'check');
      CP.persist();
      if (typeof closeModal === 'function') closeModal();
      if (typeof toast === 'function') toast('Follow-up draft approved and logged');
    });
    if (typeof iconRefresh === 'function') iconRefresh();
  }

  CP.renderFollowups = renderFollowups;
  CP.openCreateTaskModal = openCreateTaskModal;
})();
