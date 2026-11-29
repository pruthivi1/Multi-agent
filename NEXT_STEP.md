# CRO Agent: where we are and what to build next

Written 29 Nov 2026 from *FounderOS — CRO / Sales Agent Build Plan* (28 Nov, 11 pages) and the code in this folder.

**Next step: week 2, the Sales screens in React, with the week 3 research brief on the lead page.** The backend for both already exists; the frontend does not call it yet.

## 1. Status against the plan

| Week | Plan | Status |
| --- | --- | --- |
| 1 Foundation | Tables, settings, 10 seed leads, lead + pipeline routes, auth | Mostly done. No login. SQLite, not Supabase. 5 of 8 tables (no `proposals`, `approvals`, `knowledge`) |
| 2 Pipeline UI | Board, lead detail, add / edit / move | **Not started** |
| 3 Research + scoring | AI wrapper, Tavily, site reader, task log, brief on lead page | Backend built. No UI. No real run has finished |
| 4 Proposals + approvals | Call prep, drafts, editor, PDF, Approvals | Not started |
| 5 Follow-ups + chat | Daily check, drafts, CRO chat | Not started |
| 6 Company brain | Knowledge search, win/loss reviews | Not started |

Checked on 29 Nov:

- Backend: 16 tests pass.
- Frontend: builds (909 kB bundle). `eslint .` reports 120 errors; the ones inspected are unused imports and variables.
- Every page shows mock data. The AI Assistant returns canned replies and Approvals only changes local state.
- Database: 10 sample leads, default settings ("My Company"), 0 research briefs, 1 agent task stuck in `running` (Sample: GreenCart Grocers, which has no website).
- Gemini, Groq and Tavily keys are empty. LM Studio is the one configured model (`prism-ml/bonsai-27b`) and its server was not running.
- The folder is not a git repository.

## 2. Decisions to confirm first

### A. Stack (recommended: keep Python)

The PDF describes a different stack from the code. Rewriting would redo weeks 1 and 3 before any new screen exists.

| PDF says | Code has | Recommendation |
| --- | --- | --- |
| Node + Express, TypeScript | FastAPI | Keep FastAPI |
| Vercel AI SDK | `services/model_provider.py` (`ModelChain`) | Keep. Add tool calling and streaming in week 5 |
| Zod | Pydantic | Keep |
| Supabase Postgres + pgvector | SQLite via SQLAlchemy | Move before week 6 or real client data. Needs a Postgres driver and migrations |
| Supabase auth (JWT) | None | Add before hosting. Until then run locally only |
| `company_id` | `workspace_id` | Same thing, keep `workspace_id` |

`architecture.md` and `implementation-plan.md` describe a third design (MySQL, Ollama, LangGraph). For sales work, this file and the PDF come first.

### B. Pipeline stages (recommended: follow the PDF)

- PDF: New → Qualified → Discovery → Proposal Sent → Negotiation → Won / Lost
- Code: new → researched → contacted → discovery → proposal_sent → negotiation → won / lost

To follow the PDF: in `backend/app/models/sales.py` replace `researched` and `contacted` with `qualified`; in `agent/research.py` stop changing the stage after research (a weak lead should not become "qualified" by itself); update `seed.py` and `tests/test_agent.py`. The database holds only sample data, so delete `backend/founderos.db` and reseed. Check that is still true before deleting.

## 3. Week 2 build order

### Step 0: safety net

`git init` at the project root and commit. Confirm `backend/.env` and `*.db` are not staged.

### Step 1: backend fixes (each confirmed on a temporary database)

| Problem | Fix |
| --- | --- |
| `PATCH` with `stage: null` or `company_name: null` returns 500 | Reject explicit nulls in `LeadUpdate` (422) |
| A task stays `running` forever after a server restart (`--reload` restarts on every Python file save) | On startup, mark `queued` / `running` tasks `failed` |
| `occurred_at` with `+05:30` loses its offset, so it is 5.5 h wrong | Convert to UTC before saving |
| API times come back with no `Z`, so the browser reads them as local time | Serialize as UTC |
| A non-JSON model reply fails the task after 1 call when one provider is set up (plan: retry once) | Make the retry in `run_research` cover `AllProvidersFailed` from bad JSON |
| Contacts can only be added when a lead is created | Add `POST` and `DELETE` for `/sales/leads/{id}/contacts` |

Add a test for each.

### Step 2: frontend files

| File | Change |
| --- | --- |
| `src/services/salesService.js` | New (below) |
| `src/pages/Sales.jsx` | New: board, search, "Add lead" |
| `src/pages/LeadDetail.jsx` | New: info left; brief and timeline right |
| `src/components/sales/` | New: `stages.js`, `LeadCard.jsx`, `LeadFormModal.jsx`, `ResearchBrief.jsx` |
| `src/App.jsx` | Routes `/sales` and `/sales/leads/:id` |
| `src/components/layout/Sidebar.jsx` | "Sales (CRO)" after Strategy & Growth; badge = `stale_leads` |
| `src/components/dashboard/MetricCard.jsx`, `pages/Home.jsx`, `index.css` | Pipeline Value card. Add its icon and click route, and widen `.metrics-grid` (fixed at 4 columns) |

Edit `components/layout/Sidebar.jsx`, not the unused `components/Sidebar.jsx`.

```js
// src/services/salesService.js
// api.js already prefixes /api/v1 and returns response.data
import api from './api';

export const salesService = {
  listLeads: (params) => api.get('/sales/leads', { params }),
  getLead: (id) => api.get(`/sales/leads/${id}`),
  createLead: (body) => api.post('/sales/leads', body),
  updateLead: (id, patch) => api.patch(`/sales/leads/${id}`, patch),
  deleteLead: (id) => api.delete(`/sales/leads/${id}`),
  logInteraction: (id, body) => api.post(`/sales/leads/${id}/interactions`, body),
  pipelineSummary: () => api.get('/sales/pipeline/summary'),
  startResearch: (id) => api.post(`/sales/leads/${id}/research`),
  getTask: (taskId) => api.get(`/sales/agent-tasks/${taskId}`),
};
```

Response fields:

- Lead: `id, company_name, contact_name, email, website, industry, source, stage, deal_value_inr, fit_score, notes, lost_reason, last_contact_at, days_since_contact, is_stale, created_at, updated_at`
- Lead detail adds: `contacts[]`, `interactions[]`, `latest_research`
- Research: `summary, pain_points[{point, source_url}], tech_stack[], news[{headline, url}], talking_points[], fit_score, fit_reasons[], sources[{title, url}], model_used, created_at`
- Summary: `stages[{stage, count, value_inr}], open_pipeline_value_inr, open_leads, stale_leads, won_count, lost_count, win_rate`
- Task: `status` is `queued | running | succeeded | failed`, with `error`

### Step 3: screen rules

- Card: company, value (`Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0})`), fit score, days since contact. Red when `is_stale` (3+ days; a never-contacted lead counts from creation). The API leaves `days_since_contact` empty and `is_stale` false for won / lost.
- Moving: native drag and drop plus a "Move to" menu. No new library. Moving to Lost asks for `lost_reason`.
- Research button: start, poll the task every 3 s, then reload the lead. Show `task.error` on failure and stop polling when leaving the page.
- Brief: a pain point or news item with no URL shows "unverified". Summary, tech stack, talking points and fit reasons have no per-claim source yet, so label them as AI-generated.
- Prep call, Draft proposal, Draft follow-up: shown disabled until weeks 4 and 5.
- API errors: `message` is a string for most errors but a list for 422.
- Reuse `page-container`, `dashboard-card`, `card-header-row`, `ai-action-btn`, `addToast` and the modal style in `QuickActionModals.jsx`.

### Done when

- [ ] A lead can be added, edited, moved and deleted in the browser and survives a restart
- [ ] The board matches the chosen stages and stale leads are red
- [ ] A call can be logged and the day count resets
- [ ] One real research run finishes and its source links open and support the claims
- [ ] A lead with no website and a stopped model server both show a clear result or error
- [ ] Backend tests pass, `npm run build` passes, `npx eslint` on the new files is clean

## 4. Only you can do these

- [ ] Enter your real company name, services, price range, ideal client and tone (`PUT /api/v1/workspace/settings` at http://localhost:8000/docs)
- [ ] Start LM Studio's server, or put Gemini / Groq keys and model IDs in `backend/.env` yourself. Tavily is optional
- [ ] Write down the 3 lost Zustnext deals from memory, including why you think you lost
- [ ] Collect past proposals to use as templates (needed in week 4)

Use sample data with free cloud models. Research currently sends the contact's name and your notes to whichever model answers, and Gemini is tried first once configured.

## 5. Gaps in the plan to settle before weeks 4–6

| Gap | Suggested answer |
| --- | --- |
| Email drafts have nowhere to be stored | `email_drafts` (lead_id, purpose, subject, body, status) |
| `createReminder` and "next step" have no columns | `reminders` table, or `next_step` + `next_follow_up_at` on leads |
| Proposals are the template, but `knowledge.kind` has no proposal type | Add `proposal` |
| No way to record "sent", so the 24-hour metric cannot be measured | `sent_at` and a mark-sent route |
| "Approved without major edits" needs the original draft | Keep `draft_md` beside `content_md` |
| "Existing" `/approvals` routes and AI panel | Neither has a backend; build both |
| `ModelChain` only returns single JSON replies | Add tool calling (about 8 steps max) and streaming for chat |
| Guardrails not yet built | Log tools and tokens, strip personal data, cache research 7 days, check quoted prices in code |
| Close route and deal review | `POST /leads/{id}/close` (today: set stage and `lost_reason`) |

## 6. Commands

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

To start the build, say: **"Read NEXT_STEP.md and build week 2."**
