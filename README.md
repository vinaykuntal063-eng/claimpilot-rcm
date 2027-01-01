# ClaimPilot — Healthcare Revenue Cycle Automation

**Live workspace:** https://vinaykuntal063-eng.github.io/claimpilot-rcm/

An interactive B2B SaaS operations workspace for medical billing and RCM teams. It currently runs with synthetic records and connector-ready workflows so it can be safely configured before real healthcare data is enabled.

## The real 15-claim sample test

Open the workspace and it automatically runs the bundled synthetic dataset `assets/sample-data/claims-15-sample.csv` (also embedded in `assets/js/cp-core.js`) the first time no saved batch exists. The CSV is parsed and every claim is evaluated in the browser against 10 active rules — nothing is hardcoded.

Expected results (verified, see `VERIFICATION.md`):

| Metric | Expected |
| --- | --- |
| Claims processed | 15 |
| Clean claims | 5 (`CLM-20401`, `20402`, `20403`, `20411`, `20414`) |
| Claims needing review | 10 |
| Validation issues found | 10 (one per flagged claim) |
| Denied claims with appeal drafts | 3 (`CLM-20403` CO-29, `CLM-20411` CO-16, `CLM-20414` CO-97) |
| Follow-up tasks created | 13 (10 issue tasks + 3 appeal review tasks) |

What you can do with the batch:

- **Batch validation** page: inspect the run status, rule coverage, before/after comparison (manual baseline vs. ClaimPilot, editable minutes/cost assumptions), filter/search results, open a claim to see all 10 rule checks and missing values, export results as CSV, or upload your own CSV with the same columns.
- **Claim validation** page: toggle rules and re-run; issues, clean counts, appeal drafts, and follow-up tasks update from the new results.
- **Denial analysis** page: review the confirmed denial facts from the record alongside clearly labelled automated suggestions, then open the matching appeal draft.
- **Appeal drafts** page: grounded letters built only from record fields (denial code/reason, patient, payer, DOS, billed amount, CPT/ICD-10). Drafts are editable, copyable, downloadable, tracked by word count, gated by a 3-item human review checklist, and approved only via a confirmation modal. Approval marks the draft for internal review and closes its follow-up task; nothing is transmitted to a payer.
- **Follow-up queue** page: 13 generated tasks with owner, due date, priority, and status. Users can create manual tasks, draft a message from record data (never sent), approve that draft, and mark tasks done or reopen them. CSV export is available.
- **Overview / ROI / 30-day pilot**: metrics, pending-review counts, outcome mix, pipeline, audit activity, and ROI assumptions stay in sync with the latest batch and baseline settings. Workspace state persists in browser `localStorage`.

## Included workflows

- Real CSV batch validation with 10 configurable rules, per-claim findings, claim detail modal, rule coverage, before/after comparison, and CSV export.
- Document upload demo with a clearly labelled simulated extraction preview (no OCR is performed).
- Configurable claim validation rules with explanations and recommended corrections, wired to live re-runs.
- Denial queue with confirmed-record facts separated from automated suggestions.
- Grounded appeal draft generation with editing, checklist-gated human approval, CSV export, and internal-review-only status.
- Follow-up task queue generated from batch exceptions and denials, with assignees, due dates, reviewable message drafts, completion tracking, and CSV export.
- Eligibility and benefits verification queue with coverage and benefit summaries.
- Payment posting and EOB/ERA extraction queue with reconciliation exceptions.
- AR workbench with aging buckets, priority ranking, and next actions.
- Coding quality queue with documentation checks and qualified-coder approval.
- Credentialing and payer-enrollment tracker with expiration and renewal tasks.
- Patient billing, statements, collections correspondence, and account review.
- Service desk for call notes, emails, portal requests, triage, and response approval.
- Configurable ROI model for volume, labor cost, automation rate, operating cost, and implementation cost.
- Measured 30-day pilot plan with baseline definition and verified-savings scorecard.
- Human-review queue, audit trail, responsive navigation, and protected-data safeguards.

## Run locally

The workspace is intentionally dependency-free for easy deployment. Open `index.html` in a browser, or serve the folder with any static web server.

On Windows, double-click `index.html` to open it in your browser. Do not double-click `assets\js\main.js`; that file is loaded by the browser from `index.html` and is not a standalone Windows Script Host program.

```powershell
# If Python is available
python -m http.server 8000

# Then visit http://localhost:8000
```

The browser UI uses Lucide icons and Google Fonts from CDNs when online; it remains usable if those resources are unavailable.

## Safety / production notes

All records in the UI are synthetic. No payer, EHR, clearinghouse, email, or other external healthcare integration is enabled. The interface explicitly labels savings as simulated estimates, does not guarantee reimbursement, separates confirmed facts from suggestions, and requires human approval before simulated external actions.

For production, replace the demo handlers in `assets/js/main.js` with calls to a secure backend API. Put LLM credentials and document processing keys on that backend only; never ship them in frontend code. Add authentication, tenant isolation, encryption, PHI controls, retention policies, and validated integrations before using real data.

## Verification

An automated browser verification (Chromium via Playwright, run against the local static server) exercised 156 checks across the full workspace and all passed with zero page or console errors. Coverage includes the auto sample run, batch filters/search/modal, rule disabling and re-run, denial analysis, appeal editing/saving/checklist approval/regeneration, follow-up task creation/draft approval/completion, audit trail updates and search, CSV/TXT exports and downloads, custom CSV upload and invalid CSV handling, overview/ROI/pilot synchronization, persistence across reload, document demo labelling, and 390px mobile overflow checks. The check-by-check record is in `VERIFICATION.md`.

