# CRO Agent: where we are and what to build next

Updated 29 Nov 2026, after week 3. Source: *FounderOS — CRO / Sales Agent Build Plan* (28 Nov) and the code.

**Next: check one real brief for a lead of your own, then build week 4 (call prep, proposals, approvals).**

## 1. Status against the plan

| Week | Plan | Status |
| --- | --- | --- |
| 1 Foundation | Tables, settings, seed leads, routes, auth | Done except login and Supabase. 5 of 8 tables (no `proposals`, `approvals`, `knowledge`) |
| 2 Pipeline UI | Board, lead detail, add / edit / move | Done |
| 3 Research + scoring | AI wrapper, Tavily, site reader, task log, brief and fit score on lead page | Done. Run end to end with the local model; **Tavily never run for real** |
| 4 Proposals + approvals | Call prep, drafts, editor, PDF, Approvals | Not started |
| 5 Follow-ups + chat | Daily check, drafts, CRO chat | Not started |
| 6 Company brain | Knowledge search, win/loss reviews | Not started |

Decided: keep FastAPI and SQLite for now (Supabase before real client data); use the PDF's stages.

## 2. What the real model run showed

One public company (basecamp.com), `bonsai-27b` in LM Studio, 8 GB GPU:

- Research took 2–2.5 minutes, a re-score about 1.5.
- It named the founder from the about page and scored the company as a weak fit for the right reasons.
- Source links are only checked for "was this page read", not "does it support the claim". One run cited a product demo page as proof of the company's tech stack (the page picker is fixed, the limit of the check remains).
- About 4,000 output tokens per run. Load the model with **16384** context, especially with Tavily on.

## 3. Before week 4 (only you can do these)

- [x] Company settings (now editable in **Settings → Company & Sales**).
- [ ] In LM Studio start the server and load the model with context length 16384 (commands in `backend/README.md`).
- [ ] Research one real lead of your own. Open every source link and check it supports the claim.
- [ ] Optional: add a free Tavily key to `backend/.env` yourself, for news and hiring searches.
- [ ] Write down the 3 lost Zustnext deals from memory, including why you think you lost.
- [ ] Collect past proposals to use as templates.

Use sample data with free cloud models. Emails, phone numbers and contact names are stripped before text reaches a model, but company names and your notes are still sent, and Gemini is tried first for research once configured.

## 4. Week 4 build order

1. **Tables:** `proposals` (lead_id, version, `draft_md` as generated, `content_md` as edited, amount_inr, status, pdf_url, created_at, sent_at), `approvals` (source_task_id, item_type, item_id, status, decided_at), `knowledge` without embeddings yet (add a `proposal` kind for templates).
2. **Call prep:** `app/agent/call_prep.py` with a handler like `agent/scoring.py`, then `POST /sales/leads/{id}/call-prep` using `_start_run`. Queueing, the daily limit, retry, logging and failure recovery come from `agent/runs.py`. Show questions, risks and likely competitors on the lead page (`useAgentRun` handles the UI side; add `latest_call_prep_task` to the lead detail).
3. **Proposal draft:** same pattern, from call notes, settings and past proposals. Reject in code any price outside the settings range.
4. **Editor:** draft beside editable text, with Approve / Regenerate / Export PDF.
5. **Approvals:** new `/approvals` routes; replace the mock data in `pages/Approvals.jsx`. Approving marks a draft ready; a separate "Mark as sent" sets `sent_at` (needed for the 24-hour target).

New tables are created on startup. New optional columns go in `ADDED_COLUMNS` in `core/database.py`. Add Alembic before renaming or changing a column.

## 5. Still open in the plan

| Gap | Suggested answer | Week |
| --- | --- | --- |
| Fixed set of 10 test leads, rerun after prompt changes | A script that researches them and saves the briefs to compare. Samples have no websites yet | 4 |
| Sales items in Home's Recent Activity | Feed from the audit log | 4 |
| Email drafts have nowhere to be stored | `email_drafts` (lead_id, purpose, subject, body, status) | 5 |
| `createReminder` and "next step" have no columns | `reminders` table, or `next_step` + `next_follow_up_at` | 5 |
| `ModelChain` only returns single JSON replies | Add tool calling (about 8 steps max) and streaming | 5 |
| Close route and deal review | `POST /leads/{id}/close` (today: move to Won or Lost) | 6 |
| Daily limit counts all runs together, not per user | Fine until there is a login | Before hosting |
| No login | Add before hosting; until then run locally only | Before hosting |

## 6. Working on it

Backend (terminal 1):

```powershell
cd E:\FounderOS\backend; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Frontend (terminal 2):

```powershell
cd E:\FounderOS\frontend; npm run dev
```

Tests:

```powershell
cd E:\FounderOS\backend; .\.venv\Scripts\python.exe -m pytest -q
```

- Agent code: `backend/app/agent/` (`runs.py` shared, `research.py`, `scoring.py`, `prompts.py`).
- Sales screens: `frontend/src/pages/Sales.jsx`, `pages/LeadDetail.jsx`, `components/sales/`, `services/salesService.js`.
- Stage names live in two places: `backend/app/models/sales.py` and `components/sales/salesUtils.js`.
- Restarting the backend (any Python file save with `--reload`) fails an agent run that is in progress.
- `backend/founderos.before-week2.db` and `founderos.before-week3.db` are database copies from before each change. Delete them once you are happy.

To continue, say: **"Read NEXT_STEP.md and build week 4."**
