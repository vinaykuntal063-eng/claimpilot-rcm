/* ClaimPilot app bootstrap: navigation, page routing, audit wiring and first-run sample. */
(function () {
  'use strict';

  const CP = (window.ClaimPilot = window.ClaimPilot || {});
  const q = (selector, root = document) => root.querySelector(selector);

  function injectNav() {
    const nav = q('.nav');
    if (!nav || q('.nav-item[data-page="batch"]', nav)) return;
    const overview = q('.nav-item[data-page="overview"]', nav);
    const html = '<button class="nav-item" data-page="batch"><i data-lucide="layers"></i>Batch validation <em id="navBatchCount">15</em></button>';
    if (overview) overview.insertAdjacentHTML('afterend', html);
    else nav.insertAdjacentHTML('afterbegin', html);
    const btn = q('.nav-item[data-page="batch"]', nav);
    if (btn) btn.addEventListener('click', () => { if (typeof showPage === 'function') showPage('batch'); });
  }

  function renderPage(name) {
    if (!CP.state) return;
    if (name === 'batch' && CP.renderBatch) CP.renderBatch();
    else if (name === 'validation' && CP.renderValidation) CP.renderValidation();
    else if (name === 'denials' && CP.renderDenials) CP.renderDenials();
    else if (name === 'appeals' && CP.renderAppeals) CP.renderAppeals();
    else if (name === 'followup' && CP.renderFollowups) CP.renderFollowups();
    else if (name === 'audit' && CP.renderAudit) CP.renderAudit();
    else if (name === 'overview' && CP.syncOverview) CP.syncOverview();
    else if (name === 'pilot' && CP.syncPilot) CP.syncPilot();
    else if (name === 'roi') syncRoiSliders();
  }

  function syncRoiSliders() {
    const mins = q('#minutesInput'), cost = q('#costInput');
    if (!mins || !cost || !CP.state || !CP.state.settings) return;
    mins.value = CP.state.settings.minutesPerClaim;
    cost.value = CP.state.settings.hourlyCost;
    if (typeof updateROI === 'function') updateROI();
  }

  function renderAll() {
    if (!CP.state) return;
    if (CP.renderBatch) CP.renderBatch();
    if (CP.renderValidation) CP.renderValidation();
    if (CP.renderDenials) CP.renderDenials();
    if (CP.renderAppeals) CP.renderAppeals();
    if (CP.renderFollowups) CP.renderFollowups();
    if (CP.renderAudit) CP.renderAudit();
    if (CP.syncOverview) CP.syncOverview();
    if (CP.syncPilot) CP.syncPilot();
    if (typeof iconRefresh === 'function') iconRefresh();
  }
  CP.renderAll = renderAll;
  CP.renderPage = renderPage;

  function wireAuditPage() {
    const page = q('#page-audit');
    if (!page) return;
    const exportBtn = q('.page-heading .outline-btn', page);
    if (exportBtn && !exportBtn.dataset.bound) {
      exportBtn.dataset.bound = '1';
      exportBtn.addEventListener('click', () => {
        CP.exportAuditCsv();
        if (typeof toast === 'function') toast('Audit trail exported as CSV');
      });
    }
    const search = q('.audit-toolbar .search input', page);
    if (search && !search.dataset.bound) {
      search.dataset.bound = '1';
      search.placeholder = 'Search by event or detail';
      search.addEventListener('input', () => { CP.ui.auditSearch = search.value; CP.renderAudit(); });
    }
    const filterButtons = page.querySelectorAll('.audit-toolbar .filter-btn');
    filterButtons.forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => { if (typeof toast === 'function') toast('The audit trail currently shows every recorded event'); });
    });
  }

  function wireRoiSync() {
    const vol = q('#volumeInput'), mins = q('#minutesInput'), cost = q('#costInput');
    if (!vol || !mins || !cost) return;
    if (CP.state && CP.state.settings) {
      mins.value = CP.state.settings.minutesPerClaim;
      cost.value = CP.state.settings.hourlyCost;
      if (typeof updateROI === 'function') updateROI();
    }
    [mins, cost].forEach((slider) => {
      slider.addEventListener('input', () => {
        const settings = CP.state.settings;
        if (slider === mins) settings.minutesPerClaim = Number(mins.value) || 8;
        if (slider === cost) settings.hourlyCost = Number(cost.value) || 24;
        CP.persist();
        if (CP.renderBatch) CP.renderBatch();
        if (CP.syncOverview) CP.syncOverview();
        if (CP.syncPilot) CP.syncPilot();
      });
    });
  }

  function boot() {
    if (CP.booted) return;
    CP.booted = true;

    try { pageNames.batch = 'Batch validation'; } catch (e) { /* pageNames lives in main.js global scope */ }

    CP.initState();
    injectNav();
    if (CP.injectBatchPage) CP.injectBatchPage();
    wireAuditPage();
    wireRoiSync();

    const baseShowPage = window.showPage;
    if (typeof baseShowPage === 'function') {
      window.showPage = function (name) {
        renderPage(name);
        return baseShowPage(name);
      };
    }

    if (!CP.state.batch) {
      // First visit: run the synthetic 15-claim sample so the workspace is live immediately.
      CP.runBatch(CP.SAMPLE_CSV, { fileName: CP.SAMPLE_FILE, source: 'sample', silent: true });
    } else {
      renderAll();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
