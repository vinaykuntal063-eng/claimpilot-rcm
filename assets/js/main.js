const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
let toastTimer;
const toast = (message) => { const el=$('#toast'); $('.toast span',el).textContent=message; clearTimeout(toastTimer); el.classList.add('show'); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); };
const iconRefresh = () => { if(window.lucide) lucide.createIcons(); };

const pageNames = {overview:'Overview',documents:'Document processing',validation:'Claim validation',denials:'Denial analysis',appeals:'Appeal drafts',followup:'Follow-up queue',roi:'ROI & cost savings',audit:'Audit trail'};
function showPage(name) {
  $$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));
  $$('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.page===name));
  $('#crumb').textContent=pageNames[name] || name;
  $('#sidebar').classList.remove('open');
  window.scrollTo({top:0,behavior:'smooth'});
  iconRefresh();
}
$$('.nav-item').forEach(btn=>btn.addEventListener('click',()=>showPage(btn.dataset.page)));
$$('[data-go]').forEach(btn=>btn.addEventListener('click',()=>showPage(btn.dataset.go)));
$('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('open'));

function openModal(html) { $('#modalContent').innerHTML=html; $('#modalBackdrop').classList.remove('hidden'); iconRefresh(); }
function closeModal() { $('#modalBackdrop').classList.add('hidden'); }
$('#modalClose').addEventListener('click',closeModal);
$('#modalBackdrop').addEventListener('click',e=>{if(e.target.id==='modalBackdrop')closeModal()});

function showUploadResult(name='Claim_CLM-10482.pdf') {
  $('#documentResult').classList.remove('hidden');
  const subtitle=$('#documentResult .card-head p');
  subtitle.innerHTML=`<span class="tag simulated">Demo preview</span> ${name} · sample fields shown`;
  toast('Sample extraction preview loaded — no OCR was performed');
  iconRefresh();
}
$('#uploadBtn').addEventListener('click',()=>$('#fileInput').click());
$('#newDocBtn').addEventListener('click',()=>{showPage('documents');setTimeout(()=>$('#uploadZone').scrollIntoView({behavior:'smooth',block:'center'}),50)});
$('#fileInput').addEventListener('change',e=>{if(e.target.files[0])showUploadResult(e.target.files[0].name)});
$('#sampleDocBtn').addEventListener('click',()=>showUploadResult());
$('#uploadZone').addEventListener('dragover',e=>{e.preventDefault();$('#uploadZone').style.borderColor='var(--primary)'});
$('#uploadZone').addEventListener('dragleave',()=>$('#uploadZone').style.borderColor='');
$('#uploadZone').addEventListener('drop',e=>{e.preventDefault();$('#uploadZone').style.borderColor='';if(e.dataTransfer.files[0])showUploadResult(e.dataTransfer.files[0].name)});
$('#editExtractBtn').addEventListener('click',e=>{
  const on=e.currentTarget.classList.toggle('editing');
  $$('.extraction-grid b').forEach(b=>{b.contentEditable=on;b.style.outline=on?'1px solid #aaa7ff':''});
  e.currentTarget.innerHTML=on?'<i data-lucide="check"></i> Done editing':'<i data-lucide="pencil"></i> Edit fields'; iconRefresh();
});
$('#saveExtractBtn').addEventListener('click',()=>{toast('Claim saved to workspace');$('#documentResult .finding').classList.add('hidden')});

$('#runValidation').addEventListener('click',()=>{
  const b=$('#runValidation');b.innerHTML='<i data-lucide="loader-circle"></i> Running checks';iconRefresh();
  setTimeout(()=>{b.innerHTML='<i data-lucide="check"></i> Run validation';$('#validationTime').textContent='Completed just now';toast('Validation complete — 2 items need attention');iconRefresh()},900);
});

$$('.denial-row').forEach(row=>row.addEventListener('click',()=>{
  $$('.denial-row').forEach(r=>r.classList.remove('selected'));row.classList.add('selected');
  const claim=row.dataset.denial; const h=$('.analysis-card .eyebrow');h.textContent=`ANALYSIS · CLM-${claim}`;
  toast(`Loaded denial record CLM-${claim}`);
}));
$('#analyzeBtn').addEventListener('click',e=>{e.currentTarget.innerHTML='<i data-lucide="loader-circle"></i> Analyzing';iconRefresh();setTimeout(()=>{e.currentTarget.innerHTML='<i data-lucide="sparkles"></i> Re-analyze denial';toast('Analysis ready — human decision required');iconRefresh()},800)});

$('#generateAppeal').addEventListener('click',e=>{
  e.currentTarget.innerHTML='<i data-lucide="loader-circle"></i> Drafting';iconRefresh();
  setTimeout(()=>{e.currentTarget.innerHTML='<i data-lucide="sparkles"></i> Regenerate draft';toast('Grounded appeal draft generated');iconRefresh()},850);
});
$('#approveAppeal').addEventListener('click',()=>{
  openModal(`<div class="eyebrow">HUMAN APPROVAL CONTROL</div><h2>Approve appeal draft?</h2><p>This will mark the draft approved for your team’s next step. ClaimPilot does not send or submit anything in this workspace.</p><div class="disclaimer"><i data-lucide="shield-check"></i> Confirm that every statement is supported by the record and that required evidence is attached.</div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Go back</button><button class="primary-btn" id="confirmApprove"><i data-lucide="check"></i> Approve for review</button></div>`);
  $('#cancelModal').addEventListener('click',closeModal);$('#confirmApprove').addEventListener('click',()=>{closeModal();toast('Appeal draft approved and logged');addAudit('Human approved appeal draft','CLM-10471 · Jordan Miller approved for internal review','check')});
  iconRefresh();
});

$$('[data-draft]').forEach(btn=>btn.addEventListener('click',()=>{
  openModal(`<div class="eyebrow">FOLLOW-UP DRAFT · CLM-10471</div><h2>Review email before approval</h2><p>Generated suggestion based on the task record. No email will be sent from this workspace.</p><div class="draft-preview"><b>Subject: Request for claim submission status — CLM-10471</b><p style="margin-top:10px">Hello Northstar Health Plan team,<br><br>We’re following up on the submission status for claim CLM-10471, date of service September 28, 2024. Could you confirm whether the claim was received and provide the current status?<br><br>Thank you,<br>Summit RCM Services</p></div><div class="disclaimer"><i data-lucide="info"></i> Suggested copy only. Verify claim details before approving.</div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Close</button><button class="primary-btn" id="confirmEmail"><i data-lucide="check"></i> Approve draft</button></div>`);
  $('#cancelModal').addEventListener('click',closeModal);$('#confirmEmail').addEventListener('click',()=>{closeModal();toast('Follow-up draft approved and logged');addAudit('Human approved follow-up email draft','CLM-10471 · Jordan Miller approved draft for internal review','check')});iconRefresh();
}));
$('#assignBtn').addEventListener('click',()=>openModal(`<div class="eyebrow">FOLLOW-UP QUEUE</div><h2>Create a follow-up task</h2><p>Assign a next step to a teammate. External actions remain disabled in this workspace.</p><div class="modal-form"><label>Claim ID<input value="CLM-10482"></label><label>Task<input value="Verify payer eligibility response"></label><label>Owner<select><option>Jordan Miller</option><option>Alex Rivera</option><option>Sam Kim</option></select></label><label>Due date<input type="date" value="2024-10-16"></label></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Cancel</button><button class="primary-btn" id="saveTask">Create task</button></div>`));
document.addEventListener('click',e=>{if(e.target.id==='cancelModal')closeModal();if(e.target.id==='saveTask'){closeModal();toast('Task created and assigned to Jordan Miller')}});

function updateROI(){
  const volume=+$('#volumeInput').value, mins=+$('#minutesInput').value, cost=+$('#costInput').value, rate=+$('#rateInput').value;
  const manual=volume*mins/60*cost*12, remaining=manual*(1-rate/100), gross=manual-remaining, net=gross-28800-18000;
  $('#volumeOut').textContent=volume.toLocaleString();$('#minutesOut').textContent=`${mins} min`;$('#costOut').textContent=`$${cost} / hr`;$('#rateOut').textContent=`${rate}%`;
  $('#manualCost').textContent=`$${Math.round(manual).toLocaleString()}`;$('#remainingCost').textContent=`$${Math.round(remaining).toLocaleString()}`;
  $('#annualSavings').textContent=`$${Math.round(gross).toLocaleString()}`;$('#netSavings').textContent=`$${Math.round(net).toLocaleString()}`;$('#ringRate').textContent=`${rate}%`;
  $('.ring').style.background=`conic-gradient(var(--primary) 0 ${rate}%,#eaecf2 ${rate}%)`;
}
$$('.calculator-card input').forEach(i=>i.addEventListener('input',updateROI));

function addAudit(title,detail,icon='sparkles'){const list=$('#auditList');if(!list)return;const el=document.createElement('div');el.className='audit-event';el.innerHTML=`<span class="audit-line"></span><span class="audit-symbol green"><i data-lucide="${icon}"></i></span><div><b>${title}</b><p>${detail}</p></div><time>Just now</time>`;list.prepend(el);iconRefresh()}

iconRefresh();updateROI();

/*
 * Operational modules
 * -------------------
 * These modules make the workspace cover the complete RCM operating model:
 * eligibility, payment posting, AR, coding QA, credentialing, patient billing,
 * support triage, and a measured pilot plan. They use the same human-review
 * pattern as the core claim workflow. Backend connectors can be attached to
 * these stable UI actions without changing the operator experience.
 */
Object.assign(pageNames, {
  eligibility:'Eligibility & benefits',
  payments:'Payment posting & EOB',
  ar:'AR workbench',
  coding:'Coding quality',
  credentialing:'Credentialing',
  billing:'Patient billing',
  support:'Service desk',
  pilot:'30-day pilot'
});

const operationalNav = `
  <small class="nav-label module-label">OPERATIONS</small>
  <button class="nav-item" data-page="eligibility"><i data-lucide="badge-check"></i>Eligibility & benefits <em>6</em></button>
  <button class="nav-item" data-page="payments"><i data-lucide="receipt-text"></i>Payment posting <em>4</em></button>
  <button class="nav-item" data-page="ar"><i data-lucide="wallet-cards"></i>AR workbench <em class="warn">19</em></button>
  <button class="nav-item" data-page="coding"><i data-lucide="stethoscope"></i>Coding quality</button>
  <button class="nav-item" data-page="credentialing"><i data-lucide="id-card"></i>Credentialing</button>
  <button class="nav-item" data-page="billing"><i data-lucide="file-heart"></i>Patient billing</button>
  <button class="nav-item" data-page="support"><i data-lucide="headset"></i>Service desk <em>9</em></button>
  <small class="nav-label space">INSIGHTS</small>`;
const insightsLabel = $('.nav-label.space');
if (insightsLabel) {
  insightsLabel.insertAdjacentHTML('beforebegin', operationalNav);
  insightsLabel.remove();
}
const insightsNav = $('.nav');
if (insightsNav) {
  insightsNav.insertAdjacentHTML('beforeend', '<button class="nav-item" data-page="pilot"><i data-lucide="calendar-range"></i>30-day pilot</button>');
}

const operationalPages = `
<section class="page module-page" id="page-eligibility">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / ELIGIBILITY</div><h1>Eligibility & benefits</h1><p>Verify coverage, organize benefits, and route exceptions before claims are worked.</p></div><button class="primary-btn" id="verifyEligibility"><i data-lucide="badge-check"></i> Verify selected record</button></div>
  <div class="module-metrics"><div class="module-stat"><span class="blue-icon"><i data-lucide="users"></i></span><div><b>6</b><small>Checks in queue</small></div></div><div class="module-stat"><span class="green-icon"><i data-lucide="circle-check"></i></span><div><b>94%</b><small>Responses matched</small></div></div><div class="module-stat"><span class="orange-icon"><i data-lucide="clock-3"></i></span><div><b>18 min</b><small>Avg. turnaround</small></div></div><div class="module-stat"><span class="purple-icon"><i data-lucide="triangle-alert"></i></span><div><b>2</b><small>Need review</small></div></div></div>
  <div class="grid-two module-grid"><div class="card eligibility-form"><div class="card-head"><div><h2>Coverage check</h2><p>Use an eligibility response or verify through a configured payer connection.</p></div><span class="tag neutral-tag">Human review</span></div><div class="form-grid"><label>Member ID<input id="memberId" value="MEM-10482-77"></label><label>Payer<select id="eligibilityPayer"><option>Northstar Health Plan</option><option>Aetna Commercial</option><option>United Healthcare</option></select></label><label>Date of service<input type="date" value="2024-09-28"></label><label>Provider NPI<input value="1467829031"></label></div><button class="outline-btn" id="importEligibility"><i data-lucide="upload"></i> Import response</button><div class="eligibility-result" id="eligibilityResult"><div class="result-top"><span class="tag success">Active coverage</span><b>Response matched</b><small>Checked against the supplied record</small></div><div class="benefit-grid"><div><small>PLAN TYPE</small><b>Commercial PPO</b></div><div><small>ACTIVE FROM</small><b>01/01/2024</b></div><div><small>DEDUCTIBLE</small><b>$1,500 · $420 met</b></div><div><small>COINSURANCE</small><b>20% after deductible</b></div></div><div class="review-note"><i data-lucide="info"></i> Coverage verification is administrative support. Confirm payer requirements before relying on this result.</div></div></div>
  <div class="card"><div class="card-head"><div><h2>Verification queue</h2><p>Eligibility records ready for processing</p></div><button class="filter-btn"><i data-lucide="list-filter"></i> Filter</button></div><table><thead><tr><th>MEMBER / CLAIM</th><th>PAYER</th><th>DOS</th><th>STATUS</th></tr></thead><tbody><tr><td><b>MEM-10482-77</b><small>CLM-10482 · Maya Patel</small></td><td>Northstar Health</td><td>Sep 28, 2024</td><td><span class="tag success">Verified</span></td></tr><tr><td><b>MEM-10471-20</b><small>CLM-10471 · Coverage check</small></td><td>Aetna Commercial</td><td>Sep 28, 2024</td><td><span class="tag pending">Needs review</span></td></tr><tr><td><b>MEM-10439-11</b><small>CLM-10439 · Benefits inquiry</small></td><td>United Healthcare</td><td>Oct 02, 2024</td><td><span class="tag neutral-tag">Queued</span></td></tr></tbody></table></div></div>
</section>
<section class="page module-page" id="page-payments">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / CASH POSTING</div><h1>Payment posting & EOB</h1><p>Extract remittance details, reconcile line items, and route exceptions to the right owner.</p></div><button class="primary-btn" id="postPayment"><i data-lucide="check-check"></i> Post selected payment</button></div>
  <div class="module-metrics"><div class="module-stat"><span class="green-icon"><i data-lucide="badge-dollar-sign"></i></span><div><b>$84,260</b><small>Ready to post</small></div></div><div class="module-stat"><span class="blue-icon"><i data-lucide="file-output"></i></span><div><b>38</b><small>EOBs extracted</small></div></div><div class="module-stat"><span class="orange-icon"><i data-lucide="triangle-alert"></i></span><div><b>4</b><small>Exceptions</small></div></div><div class="module-stat"><span class="purple-icon"><i data-lucide="clock-3"></i></span><div><b>1.6 days</b><small>Posting cycle</small></div></div></div>
  <div class="grid-two module-grid"><div class="card eob-card"><div class="card-head"><div><span class="eyebrow">EOB EXTRACTION · ERA-20418</span><h2>Northstar remittance</h2><p>835_Remittance_20418.pdf · 97% extraction confidence</p></div><span class="tag pending" id="postingStatus">Ready to post</span></div><div class="eob-summary"><div><small>PAYMENT DATE</small><b>10/14/2024</b></div><div><small>CHECK / EFT</small><b>EFT-884201</b></div><div><small>PAYMENT TOTAL</small><b>$12,480.00</b></div><div><small>CLAIMS IN FILE</small><b>18</b></div></div><div class="line-items"><div><span>CLM-10482 · Allowed amount</span><b>$1,040.00</b><em class="tag success">Matched</em></div><div><span>CLM-10471 · Denied amount</span><b>$2,840.00</b><em class="tag pending">Route to denial</em></div><div><span>CLM-10456 · Patient responsibility</span><b>$184.00</b><em class="tag neutral-tag">Review</em></div></div><div class="review-note"><i data-lucide="shield-check"></i> Posting creates an internal record. Reconcile against the bank and practice-management system before finalization.</div></div><div class="card"><div class="card-head"><div><h2>Remittance queue</h2><p>Extracted payment files and exceptions</p></div><button class="outline-btn" id="uploadEob"><i data-lucide="upload"></i> Upload EOB</button></div><table><thead><tr><th>FILE</th><th>PAYER</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody><tr><td><b>835_Remittance_20418.pdf</b><small>18 claims · 2 min ago</small></td><td>Northstar Health</td><td>$12,480.00</td><td><span class="tag pending">Ready to post</span></td></tr><tr><td><b>ERA_United_8821.edi</b><small>42 claims · 34 min ago</small></td><td>United Healthcare</td><td>$28,940.00</td><td><span class="tag success">Posted</span></td></tr><tr><td><b>Payment_batch_1014.csv</b><small>11 claims · 1 hr ago</small></td><td>Aetna Commercial</td><td>$8,620.00</td><td><span class="tag high">4 exceptions</span></td></tr></tbody></table></div></div>
</section>
<section class="page module-page" id="page-ar">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / ACCOUNTS RECEIVABLE</div><h1>AR workbench</h1><p>Prioritize outstanding balances, keep owners accountable, and move every claim toward resolution.</p></div><button class="primary-btn" data-go="followup"><i data-lucide="list-checks"></i> Open follow-up queue</button></div>
  <div class="aging-grid"><div class="aging-card"><small>0–30 DAYS</small><b>$184,220</b><span>142 claims</span><i style="width:82%"></i></div><div class="aging-card"><small>31–60 DAYS</small><b>$92,840</b><span>68 claims</span><i style="width:54%"></i></div><div class="aging-card warning"><small>61–90 DAYS</small><b>$48,610</b><span>31 claims</span><i style="width:34%"></i></div><div class="aging-card danger"><small>90+ DAYS</small><b>$27,940</b><span>19 claims</span><i style="width:20%"></i></div></div>
  <div class="card"><div class="card-head"><div><h2>Priority AR inventory</h2><p>Worklist ranked by age, value, and next action</p></div><div class="filters"><button class="filter active">All <span>19</span></button><button class="filter">Over 60 days <span>7</span></button><button class="filter">My queue <span>5</span></button></div></div><table><thead><tr><th>CLAIM</th><th>AGE</th><th>BALANCE</th><th>LAST ACTION</th><th>OWNER</th><th>NEXT STEP</th></tr></thead><tbody><tr><td><b>CLM-10377</b><small>Cigna Commercial</small></td><td><span class="due overdue">96 days</span></td><td><b>$4,820</b></td><td>Portal inquiry · Oct 11</td><td>Alex Rivera</td><td><button class="outline-btn small" data-go="followup">Assign task</button></td></tr><tr><td><b>CLM-10398</b><small>BlueCross Midwest</small></td><td><span class="due overdue">74 days</span></td><td><b>$1,120</b></td><td>Denial received · Oct 12</td><td>Sam Kim</td><td><button class="outline-btn small" data-go="denials">Analyze</button></td></tr><tr><td><b>CLM-10439</b><small>United Healthcare</small></td><td>42 days</td><td><b>$680</b></td><td>Eligibility checked · Oct 13</td><td>Jordan Miller</td><td><button class="outline-btn small" data-go="eligibility">Verify</button></td></tr><tr><td><b>CLM-10456</b><small>Northstar Health</small></td><td>29 days</td><td><b>$2,440</b></td><td>Records requested · Oct 14</td><td>Jordan Miller</td><td><button class="outline-btn small" data-go="followup">Follow up</button></td></tr></tbody></table></div>
</section>
<section class="page module-page" id="page-coding">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / CODING QUALITY</div><h1>Coding quality</h1><p>Support coders with documentation checks, consistency rules, and a clear approval trail.</p></div><button class="primary-btn" id="approveCoding"><i data-lucide="check-check"></i> Approve reviewed case</button></div>
  <div class="grid-two module-grid"><div class="card coding-case"><div class="card-head"><div><span class="eyebrow">CASE · ENC-20881</span><h2>Outpatient visit QA</h2><p>Dr. Maya Patel · DOS 09/28/2024</p></div><span class="tag pending" id="codingStatus">Coder review</span></div><div class="code-row"><span><b>Suggested code</b><small>Derived from supplied documentation</small></span><strong>99214</strong><span class="tag neutral-tag">Review level</span></div><div class="code-row"><span><b>Diagnosis reference</b><small>Documentation reference detected</small></span><strong>R10.9</strong><span class="tag success">Supported</span></div><div class="quality-checks"><label><input type="checkbox" checked> Documentation supports selected service level</label><label><input type="checkbox" checked> Provider and date of service match</label><label><input type="checkbox"> Modifier requirements confirmed by qualified coder</label><label><input type="checkbox" checked> No duplicate encounter detected</label></div><div class="review-note"><i data-lucide="shield-alert"></i> Coding suggestions require qualified coder approval. ClaimPilot does not make final coding or clinical decisions.</div></div><div class="card"><div class="card-head"><div><h2>Coding QA queue</h2><p>Cases with documentation or consistency checks</p></div><button class="filter-btn"><i data-lucide="list-filter"></i> Filter</button></div><table><thead><tr><th>ENCOUNTER</th><th>SPECIALTY</th><th>CHECKS</th><th>STATUS</th></tr></thead><tbody><tr><td><b>ENC-20881</b><small>CLM-10482</small></td><td>Internal medicine</td><td>4 / 4</td><td><span class="tag pending">Coder review</span></td></tr><tr><td><b>ENC-20876</b><small>CLM-10467</small></td><td>Radiology</td><td>3 / 4</td><td><span class="tag high">Exception</span></td></tr><tr><td><b>ENC-20860</b><small>CLM-10439</small></td><td>Behavioral health</td><td>4 / 4</td><td><span class="tag success">Passed</span></td></tr></tbody></table></div></div>
</section>
<section class="page module-page" id="page-credentialing">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / PROVIDER ADMINISTRATION</div><h1>Credentialing & enrollment</h1><p>Track provider files, payer enrollment, licenses, and renewal deadlines in one queue.</p></div><button class="primary-btn" id="addCredentialTask"><i data-lucide="plus"></i> Add credential task</button></div>
  <div class="module-metrics"><div class="module-stat"><span class="blue-icon"><i data-lucide="users-round"></i></span><div><b>48</b><small>Active providers</small></div></div><div class="module-stat"><span class="green-icon"><i data-lucide="circle-check"></i></span><div><b>41</b><small>Fully enrolled</small></div></div><div class="module-stat"><span class="orange-icon"><i data-lucide="calendar-clock"></i></span><div><b>5</b><small>Expiring in 90 days</small></div></div><div class="module-stat"><span class="red-icon"><i data-lucide="triangle-alert"></i></span><div><b>2</b><small>Missing documents</small></div></div></div>
  <div class="card credential-card"><div class="card-head"><div><h2>Provider and payer roster</h2><p>Renewal dates and enrollment status require owner review</p></div><div class="filters"><button class="filter active">All <span>48</span></button><button class="filter">Expiring soon <span>5</span></button><button class="filter">Exceptions <span>2</span></button></div></div><table><thead><tr><th>PROVIDER</th><th>PAYER</th><th>DOCUMENT</th><th>EXPIRATION</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody><tr><td><b>Dr. Maya Patel</b><small>NPI 1467829031</small></td><td>Northstar Health</td><td>CAQH attestation</td><td><span class="due overdue">Nov 04, 2024</span></td><td><span class="tag pending">Renewal due</span></td><td><button class="outline-btn small" data-credential="renew">Create renewal task</button></td></tr><tr><td><b>Dr. Aaron Lee</b><small>NPI 1283391042</small></td><td>Aetna Commercial</td><td>State license</td><td>Jan 19, 2025</td><td><span class="tag success">Current</span></td><td><button class="outline-btn small" data-credential="view">View file</button></td></tr><tr><td><b>Dr. Sofia Nguyen</b><small>NPI 1728049910</small></td><td>United Healthcare</td><td>Payer enrollment</td><td>Missing</td><td><span class="tag high">Exception</span></td><td><button class="outline-btn small" data-credential="renew">Resolve</button></td></tr></tbody></table></div>
</section>
<section class="page module-page" id="page-billing">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / PATIENT ACCOUNTS</div><h1>Patient billing & correspondence</h1><p>Organize statements, balances, collections work, and reviewable patient communications.</p></div><button class="primary-btn" id="billingDraft"><i data-lucide="mail-plus"></i> Draft correspondence</button></div>
  <div class="module-metrics"><div class="module-stat"><span class="blue-icon"><i data-lucide="file-text"></i></span><div><b>126</b><small>Statements queued</small></div></div><div class="module-stat"><span class="orange-icon"><i data-lucide="clock-3"></i></span><div><b>$42,180</b><small>Patient balance</small></div></div><div class="module-stat"><span class="green-icon"><i data-lucide="send"></i></span><div><b>38</b><small>Correspondence ready</small></div></div><div class="module-stat"><span class="purple-icon"><i data-lucide="message-square"></i></span><div><b>7</b><small>Needs approval</small></div></div></div>
  <div class="grid-two module-grid"><div class="card statement-card"><div class="card-head"><div><h2>Account summary</h2><p>Selected account · synthetic record</p></div><span class="tag pending">Review required</span></div><div class="account-summary"><div><small>ACCOUNT</small><b>ACCT-10456</b></div><div><small>OPEN BALANCE</small><b>$184.00</b></div><div><small>LAST STATEMENT</small><b>Oct 08, 2024</b></div><div><small>CONTACT PREF.</small><b>Portal message</b></div></div><div class="statement-actions"><button class="outline-btn" id="previewStatement"><i data-lucide="eye"></i> Preview statement</button><button class="primary-btn" id="approveBilling"><i data-lucide="check"></i> Approve correspondence</button></div><div class="review-note"><i data-lucide="shield-check"></i> Patient communications remain drafts until a team member verifies the amount, recipient, and supporting account notes.</div></div><div class="card"><div class="card-head"><div><h2>Patient account queue</h2><p>Statements and collections work by next action</p></div><button class="filter-btn"><i data-lucide="list-filter"></i> Filter</button></div><table><thead><tr><th>ACCOUNT</th><th>BALANCE</th><th>AGE</th><th>NEXT ACTION</th><th>STATUS</th></tr></thead><tbody><tr><td><b>ACCT-10456</b><small>CLM-10456 · Patient responsibility</small></td><td>$184.00</td><td>29 days</td><td>Send portal message</td><td><span class="tag pending">Needs approval</span></td></tr><tr><td><b>ACCT-10433</b><small>CLM-10433 · Statement returned</small></td><td>$620.00</td><td>61 days</td><td>Verify address</td><td><span class="tag neutral-tag">Assigned</span></td></tr><tr><td><b>ACCT-10398</b><small>CLM-10398 · Payment plan</small></td><td>$240.00</td><td>42 days</td><td>Review payment plan</td><td><span class="tag success">Current</span></td></tr></tbody></table></div></div>
</section>
<section class="page module-page" id="page-support">
  <div class="page-heading"><div><div class="eyebrow">OPERATIONS / CUSTOMER SERVICE</div><h1>Service desk</h1><p>Triage calls, emails, and support tickets into an organized queue with reviewable responses.</p></div><button class="primary-btn" id="newTicket"><i data-lucide="plus"></i> New ticket</button></div>
  <div class="module-metrics"><div class="module-stat"><span class="blue-icon"><i data-lucide="inbox"></i></span><div><b>9</b><small>Open tickets</small></div></div><div class="module-stat"><span class="orange-icon"><i data-lucide="clock-3"></i></span><div><b>3</b><small>Due today</small></div></div><div class="module-stat"><span class="green-icon"><i data-lucide="circle-check"></i></span><div><b>92%</b><small>Within SLA</small></div></div><div class="module-stat"><span class="purple-icon"><i data-lucide="file-pen-line"></i></span><div><b>4</b><small>Draft replies</small></div></div></div>
  <div class="support-layout"><div class="card ticket-list"><div class="card-head"><div><h2>Incoming queue</h2><p>Email, call notes, and portal requests</p></div><button class="filter-btn"><i data-lucide="list-filter"></i> Filter</button></div><div class="ticket-row selected" data-ticket="T-2081"><span class="ticket-icon orange"><i data-lucide="phone"></i></span><div><b>Claim status request</b><small>Caller · CLM-10471 · 12 min ago</small></div><span class="tag high">Urgent</span></div><div class="ticket-row" data-ticket="T-2078"><span class="ticket-icon blue"><i data-lucide="mail"></i></span><div><b>Statement question</b><small>Portal message · ACCT-10456 · 31 min ago</small></div><span class="tag pending">Needs reply</span></div><div class="ticket-row" data-ticket="T-2074"><span class="ticket-icon purple"><i data-lucide="message-square"></i></span><div><b>Records request</b><small>Email · CLM-10439 · 1 hr ago</small></div><span class="tag neutral-tag">Assigned</span></div><button class="text-btn centered">View all tickets <i data-lucide="arrow-right"></i></button></div><div class="card ticket-detail"><div class="card-head"><div><span class="eyebrow">TICKET T-2081 · TRIAGE</span><h2>Claim status request</h2><p>Inbound call note · assigned to Jordan Miller</p></div><button class="primary-btn" id="triageTicket"><i data-lucide="sparkles"></i> Triage ticket</button></div><div class="ticket-body"><div class="transcript"><span class="fact-label">CALL / MESSAGE SUMMARY</span><p>Caller requested an update on claim CLM-10471 and asked whether additional information is required. No outbound response has been sent.</p></div><div class="triage-grid"><div><small>INTENT</small><b>Claim status</b></div><div><small>RELATED CLAIM</small><b>CLM-10471</b></div><div><small>PRIORITY</small><b>High</b></div><div><small>OWNER</small><b>Jordan Miller</b></div></div><div class="next-action"><div><span><i data-lucide="arrow-right"></i></span><div><b>Suggested next action</b><p>Review the clearinghouse status, then approve a response with the latest verified claim status.</p></div></div><span class="tag pending">Human review</span></div></div><div class="approval-note"><i data-lucide="shield-check"></i><div><b>Response approval required</b><p>Call notes and messages can be summarized and routed, but no response is sent without approval.</p></div></div></div></div>
</section>
<section class="page module-page" id="page-pilot">
  <div class="page-heading"><div><div class="eyebrow">IMPLEMENTATION / CONTROLLED ROLLOUT</div><h1>30-day measured pilot</h1><p>Establish a baseline, run one queue, and verify operational impact before scaling.</p></div><button class="primary-btn" id="startPilot"><i data-lucide="play-circle"></i> Start pilot plan</button></div>
  <div class="pilot-banner"><div class="banner-icon"><i data-lucide="calendar-range"></i></div><div><b>One workflow. One baseline. Verified results.</b><p>Use the controls below to define the queue, owners, and success measures before the first day.</p></div><span class="tag neutral-tag">Not started</span></div>
  <div class="pilot-grid"><div class="card pilot-steps"><div class="card-head"><div><h2>Pilot plan</h2><p>Recommended rollout sequence</p></div></div><div class="pilot-step"><span class="step-number active">1</span><div><b>Days 1–5 · Baseline</b><small>Measure volume, handling time, error rate, backlog, and labor cost.</small></div><span class="tag pending">Prepare</span></div><div class="pilot-step"><span class="step-number">2</span><div><b>Days 6–10 · Configure</b><small>Load rules, claim formats, owners, approval policies, and exception paths.</small></div><span class="tag neutral-tag">Next</span></div><div class="pilot-step"><span class="step-number">3</span><div><b>Days 11–25 · Operate</b><small>Run one queue with human review and compare every result to baseline.</small></div><span class="tag neutral-tag">Planned</span></div><div class="pilot-step"><span class="step-number">4</span><div><b>Days 26–30 · Verify</b><small>Review time saved, quality, adoption, exceptions, and validated savings.</small></div><span class="tag neutral-tag">Planned</span></div></div><div class="card pilot-form"><div class="card-head"><div><h2>Baseline definition</h2><p>Required before savings are reported</p></div><span class="tag pending">3 fields missing</span></div><label>Primary workflow<select><option>Denial intake and follow-up</option><option>Claims document processing</option><option>EOB extraction and payment posting</option><option>Eligibility and benefits verification</option><option>Patient billing correspondence</option></select></label><label>Monthly volume<input value="12000"></label><label>Current handling time<input value="8 minutes per item"></label><label>Process owner<select><option>Jordan Miller</option><option>Alex Rivera</option><option>Sam Kim</option></select></label><div class="review-note"><i data-lucide="info"></i> Savings are reported only after baseline and post-pilot results are approved by the customer.</div></div></div>
  <div class="card pilot-scorecard"><div class="card-head"><div><h2>Success scorecard</h2><p>Track verified impact rather than modeled assumptions</p></div></div><div class="score-grid"><div><small>ITEMS PROCESSED</small><b>—</b><span>Baseline required</span></div><div><small>TIME PER ITEM</small><b>—</b><span>Baseline required</span></div><div><small>QUALITY RATE</small><b>—</b><span>Human review required</span></div><div><small>VERIFIED SAVINGS</small><b>—</b><span>Not calculated</span></div></div></div>
</section>`;
$('.content').insertAdjacentHTML('beforeend', operationalPages);

// Bind navigation for the modules added above.
$$('.nav-item[data-page]').forEach(btn => {
  if (!btn.dataset.bound) {
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  }
});
$$('[data-go]').forEach(btn => {
  if (!btn.dataset.bound) {
    btn.dataset.bound = 'true';
    btn.addEventListener('click', () => showPage(btn.dataset.go));
  }
});

const setModuleButton = (selector, loadingText, successText, eventTitle) => {
  const btn = $(selector);
  if (!btn) return;
  btn.addEventListener('click', () => {
    const original = btn.innerHTML;
    btn.innerHTML = `<i data-lucide="loader-circle"></i> ${loadingText}`;
    iconRefresh();
    setTimeout(() => {
      btn.innerHTML = `<i data-lucide="check"></i> ${successText}`;
      toast(successText);
      addAudit(eventTitle, 'Workspace action completed and queued for human review', 'check');
      iconRefresh();
    }, 700);
  });
};
setModuleButton('#verifyEligibility', 'Checking record', 'Verification ready', 'Eligibility verification completed');
setModuleButton('#postPayment', 'Reconciling batch', 'Payment batch reconciled', 'Payment batch reconciled');
setModuleButton('#approveCoding', 'Saving QA result', 'Case approved', 'Coding QA case approved');
setModuleButton('#triageTicket', 'Triage in progress', 'Ticket triaged', 'Support ticket triaged');

$('#importEligibility')?.addEventListener('click', () => toast('Eligibility response imported for review'));
$('#uploadEob')?.addEventListener('click', () => toast('EOB upload ready — select a file to extract'));
$('#previewStatement')?.addEventListener('click', () => {
  openModal('<div class="eyebrow">PATIENT STATEMENT · ACCT-10456</div><h2>Statement preview</h2><p>Review the balance and recipient details before approving a patient communication.</p><div class="draft-preview"><b>Summit RCM Services · Account ACCT-10456</b><p style="margin-top:10px">Balance due: $184.00<br>Date of service: September 28, 2024<br>Reference: CLM-10456<br><br>This is a statement preview. Verify account details and supporting notes before sending.</p></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Close</button><button class="primary-btn" id="confirmStatement">Approve preview</button></div>');
  $('#confirmStatement')?.addEventListener('click', () => { closeModal(); toast('Statement preview approved and logged'); addAudit('Patient statement approved', 'ACCT-10456 · Jordan Miller approved the preview', 'check'); });
});
$('#approveBilling')?.addEventListener('click', () => toast('Correspondence requires final account verification'));
$('#billingDraft')?.addEventListener('click', () => {
  openModal('<div class="eyebrow">PATIENT CORRESPONDENCE · ACCT-10456</div><h2>Review statement message</h2><p>This draft is based on the account record and remains internal until approved.</p><div class="draft-preview"><b>Subject: Statement available for review</b><p style="margin-top:10px">Hello,<br><br>Your current account balance is $184.00 for the statement dated October 8, 2024. Please review the statement through your approved patient channel or contact our billing team with questions.<br><br>Thank you,<br>Summit RCM Services</p></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Close</button><button class="primary-btn" id="confirmBilling">Approve draft</button></div>');
  $('#confirmBilling')?.addEventListener('click', () => { closeModal(); toast('Patient correspondence approved and logged'); addAudit('Patient billing correspondence approved', 'ACCT-10456 · Draft approved for internal release', 'check'); });
});
$('#addCredentialTask')?.addEventListener('click', () => {
  openModal('<div class="eyebrow">CREDENTIALING WORK QUEUE</div><h2>Create credential task</h2><p>Assign an owner and due date for a provider, payer, license, or enrollment item.</p><div class="modal-form"><label>Provider<input value="Dr. Maya Patel"></label><label>Task<select><option>Renew CAQH attestation</option><option>Upload state license</option><option>Complete payer enrollment</option><option>Verify DEA expiration</option></select></label><label>Owner<select><option>Jordan Miller</option><option>Alex Rivera</option><option>Sam Kim</option></select></label><label>Due date<input type="date" value="2024-10-25"></label></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Cancel</button><button class="primary-btn" id="saveCredential">Create task</button></div>');
  $('#saveCredential')?.addEventListener('click', () => { closeModal(); toast('Credentialing task created'); addAudit('Credentialing task created', 'Dr. Maya Patel · Renewal assigned to Jordan Miller', 'id-card'); });
});
$$('[data-credential]').forEach(btn => btn.addEventListener('click', () => toast(btn.dataset.credential === 'renew' ? 'Renewal task ready for assignment' : 'Provider file opened for review')));
$('#newTicket')?.addEventListener('click', () => {
  openModal('<div class="eyebrow">SERVICE DESK</div><h2>Create support ticket</h2><p>Capture a call, email, or portal request and route it to an owner.</p><div class="modal-form"><label>Channel<select><option>Phone call</option><option>Email</option><option>Patient portal</option></select></label><label>Subject<input value="Claim status request"></label><label>Related claim<input value="CLM-10471"></label><label>Owner<select><option>Jordan Miller</option><option>Alex Rivera</option><option>Sam Kim</option></select></label></div><div class="modal-buttons"><button class="outline-btn" id="cancelModal">Cancel</button><button class="primary-btn" id="saveTicket">Create ticket</button></div>');
  $('#saveTicket')?.addEventListener('click', () => { closeModal(); toast('Service ticket created and assigned'); addAudit('Service ticket created', 'Claim status request · Assigned to Jordan Miller', 'inbox'); });
});
$$('.ticket-row').forEach(row => row.addEventListener('click', () => {
  $$('.ticket-row').forEach(item => item.classList.remove('selected'));
  row.classList.add('selected');
  toast(`Loaded ticket ${row.dataset.ticket}`);
}));
$('#startPilot')?.addEventListener('click', () => {
  toast('Pilot plan started — baseline fields are required');
  addAudit('30-day pilot plan started', 'Denial intake and follow-up selected as the primary workflow', 'calendar-range');
});
iconRefresh();

