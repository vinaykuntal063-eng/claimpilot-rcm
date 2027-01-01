# ClaimPilot verification record

- **Date:** 2027-01-01
- **Build:** ClaimPilot static workspace (this repository)
- **Method:** Automated headless Chromium (Playwright) against a local static server of this folder, starting from cleared localStorage so the first-visit sample run is exercised.
- **Environment:** Windows, Chrome installed locally, viewport 1440x1000 plus 390x844 mobile checks.
- **Result:** 156 / 156 checks passed · 0 page errors · 0 console errors.

Each check below is an assertion recorded by the test run; every line returned PASS.

| # | Check | Result |
| --- | --- | --- |
| 1 | First visit auto-runs the 15-claim sample | PASS |
| 2 | Stats: 15 processed / 5 clean / 10 flagged / 3 denied / 10 issues | PASS |
| 3 | 3 appeal drafts generated | PASS |
| 4 | Appeal IDs tie to denied claims | PASS |
| 5 | 13 follow-up tasks generated (10 issues + 3 appeals) | PASS |
| 6 | Audit trail recorded the auto run | PASS |
| 7 | Sidebar attribution: Vinay Kuntal | PASS |
| 8 | Sidebar attribution: vinaykuntal063@gmail.com | PASS |
| 9 | Privacy note: no PHI / integrations off | PASS |
| 10 | Batch nav item shows 15 | PASS |
| 11 | Overview page active on load | PASS |
| 12 | Overview h1 updated | PASS |
| 13 | Overview metrics reflect the 15-claim batch | PASS |
| 14 | Overview approval banner counts pending work | PASS |
| 15 | Overview outcome mix shows batch data | PASS |
| 16 | Overview pipeline matches batch (15 / 10 / 3 / 5) | PASS |
| 17 | Overview recent activity shows audit events | PASS |
| 18 | Batch page opens from nav | PASS |
| 19 | Batch metric cards show 6 expected values | PASS |
| 20 | Batch status bar: complete + filename | PASS |
| 21 | Batch run meta shows 10 / 10 rules active | PASS |
| 22 | Batch table shows 15 rows | PASS |
| 23 | Rule coverage shows 10 rule cards | PASS |
| 24 | Before/after shows 120.0 min manual baseline for 15 claims | PASS |
| 25 | Before/after mentions 3 appeal drafts and 13 tasks | PASS |
| 26 | Batch next-step cards mention denied claims and open tasks | PASS |
| 27 | Filter Needs review => 10 rows | PASS |
| 28 | Filter Clean => 5 rows | PASS |
| 29 | Filter Denied => 3 rows | PASS |
| 30 | Filter All => 15 rows | PASS |
| 31 | Results table exposes specific findings | PASS |
| 32 | Results table shows clean claims | PASS |
| 33 | Results table shows denied tags | PASS |
| 34 | Search CLM-20404 => 1 row | PASS |
| 35 | Claim modal shows missing member ID | PASS |
| 36 | Claim modal lists all 10 rule checks | PASS |
| 37 | Claim modal shows 1 failing check for CLM-20404 | PASS |
| 38 | Claim modal shows missing-value highlight | PASS |
| 39 | Clearing search restores 15 rows | PASS |
| 40 | Denied claim modal shows denial & appeal action | PASS |
| 41 | Validation page: 5 of 15 pass, 10 findings | PASS |
| 42 | Validation page lists 10 rules | PASS |
| 43 | Validation page lists 10 exception cards | PASS |
| 44 | Validation page has 1 pass summary line | PASS |
| 45 | Validation checkboxes all checked | PASS |
| 46 | Rule change marks note dirty | PASS |
| 47 | Disabling duplicate rule => 9 issues, 6 clean, 12 tasks | PASS |
| 48 | Re-run logged to audit trail | PASS |
| 49 | Rule count label reflects 9 enabled | PASS |
| 50 | Validation page now shows 6 of 15 pass and duplicate exception removed | PASS |
| 51 | Re-enabling duplicate rule restores 10 issues / 5 clean / 13 tasks | PASS |
| 52 | Reset rules re-enables all 10 checkboxes | PASS |
| 53 | Denial page lists 3 denied claims | PASS |
| 54 | Denial list includes the 3 denied claim IDs | PASS |
| 55 | Denial page starts with timely-filing analysis | PASS |
| 56 | CLM-20414 analysis shows CO-97 + record facts | PASS |
| 57 | Analysis disclaims automated suggestion | PASS |
| 58 | Denied amounts derive from CSV ($210, $180, $130) | PASS |
| 59 | Open appeal draft from denial lands on matching appeal | PASS |
| 60 | Appeal queue has 3 items | PASS |
| 61 | CLM-20414 draft grounded in CO-97 record | PASS |
| 62 | CLM-20403 draft grounded in CO-29 timely-filing record | PASS |
| 63 | Editing draft updates live word count | PASS |
| 64 | Save logs appeal draft saved and keeps edits | PASS |
| 65 | Saved appeal still draft (not approved) | PASS |
| 66 | Download: appeal-CLM-20403.txt | PASS |
| 67 | Downloaded appeal text contains claim facts + edit | PASS |
| 68 | Copy button writes draft to clipboard | PASS |
| 69 | Approval blocked until checklist is complete | PASS |
| 70 | Checklist flagged as needing attention | PASS |
| 71 | Draft remains unapproved after blocked approval | PASS |
| 72 | Approval modal explains nothing is transmitted | PASS |
| 73 | Appeal approved for internal review only | PASS |
| 74 | Approval closes the matching appeal review task | PASS |
| 75 | Audit logs appeal approval + task completion | PASS |
| 76 | Approved draft is locked in the UI | PASS |
| 77 | Checklist disabled after approval | PASS |
| 78 | Regenerate asks before replacing approved drafts | PASS |
| 79 | Regenerate resets all 3 drafts (edit cleared) | PASS |
| 80 | Regenerate reopens the appeal review task | PASS |
| 81 | Regenerate logged with reopened tasks | PASS |
| 82 | Download: claimpilot-appeal-drafts.csv | PASS |
| 83 | Appeals CSV has header + 3 rows | PASS |
| 84 | Follow-up queue shows 13 tasks | PASS |
| 85 | Queue stats: open / high / today / completed | PASS |
| 86 | Queue surfaces high-value task content | PASS |
| 87 | Follow-up High priority filter count | PASS |
| 88 | Follow-up Due today filter count | PASS |
| 89 | Follow-up Completed filter empty state | PASS |
| 90 | Follow-up search CLM-20409 => 1 task | PASS |
| 91 | Draft message modal is grounded in task and claim | PASS |
| 92 | Draft message modal says no email is sent | PASS |
| 93 | Draft approval recorded on the prior-auth task | PASS |
| 94 | Manual task created with claim/owner/priority | PASS |
| 95 | Manual task appears first with owner and priority | PASS |
| 96 | Task creation logged to audit | PASS |
| 97 | Empty task title is blocked | PASS |
| 98 | Mark done updates task + stats | PASS |
| 99 | Queue stats update after completion | PASS |
| 100 | Task completion logged to audit | PASS |
| 101 | Completed filter shows completed task | PASS |
| 102 | Reopen returns task to open queue | PASS |
| 103 | Download: claimpilot-follow-up-tasks.csv | PASS |
| 104 | Tasks CSV has header + 14 rows and manual task | PASS |
| 105 | Audit page lists every persisted event | PASS |
| 106 | Audit page shows key workflow events | PASS |
| 107 | Audit search filters events | PASS |
| 108 | Audit search empty state | PASS |
| 109 | Clearing audit search restores events | PASS |
| 110 | Download: claimpilot-audit-trail.csv | PASS |
| 111 | Audit CSV exported with all events | PASS |
| 112 | Download: claimpilot-batch-results.csv | PASS |
| 113 | Batch results CSV has header + 15 rows | PASS |
| 114 | Download: claims-15-sample.csv | PASS |
| 115 | Sample CSV download returns the 15-row dataset | PASS |
| 116 | Download: claimpilot-denied-claims.csv | PASS |
| 117 | Denied claims CSV has header + 3 rows | PASS |
| 118 | Uploaded CSV is parsed for real (2 rows) | PASS |
| 119 | Uploaded CSV generates its own appeal draft | PASS |
| 120 | Uploaded CSV generates batch tasks + keeps manual task | PASS |
| 121 | Batch status bar reports uploaded file | PASS |
| 122 | Uploaded claim rule findings are specific | PASS |
| 123 | Invalid CSV shows error and keeps previous batch | PASS |
| 124 | Error status bar shows failure state | PASS |
| 125 | Re-run sample restores 15 / 5 / 10 / 10 / 3 appeals | PASS |
| 126 | Manual task survives sample re-run | PASS |
| 127 | Error banner cleared after successful run | PASS |
| 128 | Overview returns to 15-claim baseline after upload cycle | PASS |
| 129 | Editing baseline updates before/after (150.0 min, $75.00) | PASS |
| 130 | Overview reflects changed baseline (2.5 hrs, $75) | PASS |
| 131 | ROI sliders sync from baseline settings | PASS |
| 132 | ROI slider changes flow back into settings | PASS |
| 133 | Baseline restored (2.0 hrs, $48) | PASS |
| 134 | Pilot banner shows captured sample baseline | PASS |
| 135 | Pilot scorecard: 15 items, 33% quality rate, savings pending | PASS |
| 136 | Document processing demo is labelled as demo preview | PASS |
| 137 | Operational module (Eligibility) still opens | PASS |
| 138 | All pages injected (core + batch + operations) | PASS |
| 139 | ROI page still renders savings | PASS |
| 140 | Reload restores batch, appeals, tasks and audit | PASS |
| 141 | Reload does not auto re-run or duplicate audit events | PASS |
| 142 | Approved appeal + completed task persist across reload | PASS |
| 143 | Manual task persists across reload | PASS |
| 144 | Only one batch nav item after reload | PASS |
| 145 | No duplicate pages after reload | PASS |
| 146 | Persisted workspace state is stored | PASS |
| 147 | Mobile 390px no horizontal overflow: overview | PASS |
| 148 | Mobile 390px no horizontal overflow: batch | PASS |
| 149 | Mobile 390px no horizontal overflow: validation | PASS |
| 150 | Mobile 390px no horizontal overflow: denials | PASS |
| 151 | Mobile 390px no horizontal overflow: appeals | PASS |
| 152 | Mobile 390px no horizontal overflow: followup | PASS |
| 153 | Mobile 390px no horizontal overflow: audit | PASS |
| 154 | Mobile 390px no horizontal overflow: pilot | PASS |
| 155 | Mobile 390px no horizontal overflow: roi | PASS |
| 156 | Mobile menu opens and navigates to batch | PASS |

## Notes

- Sample dataset: ssets/sample-data/claims-15-sample.csv (15 synthetic claims; 5 clean, 10 flagged, 3 denied).
- All data is synthetic; no PHI, no external integrations, no payer/email transmission.
- The unverified working tree was tested as-is before commit; no test-only code ships in the app.
