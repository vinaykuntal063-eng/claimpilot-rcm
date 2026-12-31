# ClaimPilot — Healthcare Revenue Cycle Automation

**Live workspace:** https://vinaykuntal063-eng.github.io/claimpilot-rcm/

An interactive B2B SaaS operations workspace for medical billing and RCM teams. It currently runs with synthetic records and connector-ready workflows so it can be safely configured before real healthcare data is enabled.

## Included workflows

- Document upload / drag-and-drop with structured extraction results, confidence, missing-field findings, and editable fields.
- Configurable claim validation rules with explanations and recommended corrections.
- Denial queue with confirmed-record facts separated from automated suggestions.
- Grounded appeal letter generation with human approval controls.
- Follow-up task queue, assignees, due dates, and reviewable email drafts.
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

For production, replace the demo handlers in `assets/js/main.js` with calls to a secure backend API. Put LLM credentials and document processing keys on that backend only; never ship them in frontend code. Add authentication, tenant isolation, encryption, PHI controls, retention policies, and validated healthcare integrations before using real data.

