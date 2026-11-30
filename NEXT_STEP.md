# CRO Agent: where we are and what to build next

Updated 29 Nov 2026, after week 4. Source: *FounderOS — CRO / Sales Agent Build Plan* (28 Nov) and the code.

**Next: use week 4 on one real lead, then build week 5 (daily follow-up check, follow-up drafts, CRO chat).**

## 1. Status against the plan

| Week | Plan | Status |
| --- | --- | --- |
| 1 Foundation | Tables, settings, seed leads, routes, auth | Done except login and Supabase |
| 2 Pipeline UI | Board, lead detail, add / edit / move | Done |
| 3 Research + scoring | AI wrapper, Tavily, site reader, task log, brief and fit score | Done. **Tavily never run for real** |
| 4 Proposals + approvals | Call prep, drafts, editor, PDF, Approvals | Done. Run once with the local model |
| 5 Follow-ups + chat | Daily check, drafts, CRO chat | Not started |
| 6 Company brain | Knowledge search, win/loss reviews | Not started (the `knowledge` table holds past proposals) |

Decided: keep FastAPI and SQLite for now (Supabase before real client data); use the PDF's stages; PDFs are made with `fpdf2` from the current text each time (so there is no `pdf_url` column).

## 2. What the real model runs showed

`bonsai-27b` in LM Studio, 8 GB GPU.

| Run | Plugged in | On battery |
| --- | --- | --- |
| Research | 2–2.5 min | – |
| Re-score | 1.5 min | – |
| Call prep | – | 10 min |
| Proposal | – | 5 min |

- **Plug the laptop in.** On battery the GPU ran at about a third of its speed.
- The proposal (sample logistics lead) had a sensible scope, a price inside the range and no dates or money in the text.
- It also told the client they were comparing us with larger agencies. A prompt rule and a review warning were added afterwards; the prompt rule has **not been rerun**.
- Call prep gave useful questions, but one assumed the client was already switching away, and a risk mixed up the stated budget with the deal value. Treat it as suggestions.
- Source links in research still only prove a page was read, not that it supports the claim.

## 3. Before week 5 (only you can do these)

- [x] Company settings.
- [ ] Paste one or two past proposals in **Settings → Company & Sales** (remove client names first).
- [ ] Draft a proposal for a real lead. Edit it, approve it, export the PDF and read it as the client would.
- [ ] Run `python -m app.evaluate --hard-cases` (plugged in) and read the result in `backend/eval_runs/`. The full set has only been tried with a stand-in model.
- [ ] Decide where confidential drafts may go: with a Gemini or Groq key, research and proposals try the cloud first.
- [ ] Write down the 3 lost Zustnext deals from memory, including why you think you lost.
- [ ] Optional: add a free Tavily key to `backend/.env` yourself.

## 4. Week 5 build order

1. **Table:** `email_drafts` (lead_id, purpose, subject, body, status). Approvals already holds an `item_type`; extend `proposal_service.approval_out`, `ApprovalOut` and the Approvals card to handle `email`.
2. **Follow-up draft:** `app/agent/follow_up.py` with a handler like `call_prep.py`, `POST /sales/leads/{id}/follow-up` using `_start_run`. Run the same code checks as proposals (money, dates, placeholders). "Mark as sent" logs the email, which resets the 3-day clock.
3. **Daily check:** there is no scheduler. Run it when the backend starts and every few hours inside the app, or as a Windows scheduled task. It should draft at most one follow-up per stale lead until that draft is decided. Add `next_follow_up_at` on leads (list it in `ADDED_COLUMNS`) for `createReminder`.
4. **Chat:** add tool calling (about 8 steps at most) and streaming to `ModelChain`, then switch the AI Assistant panel to the CRO agent. A local model that needs minutes per reply will feel slow in chat; try turning its reasoning off first.

## 5. Still open in the plan

| Gap | Suggested answer | Week |
| --- | --- | --- |
| Metrics: proposal within 24 h of the discovery call; approved without major edits | Both can be computed from `interactions`, `proposals.sent_at`, `draft_md` and `content_md` | 5 |
| Objection handling and competitor comparison | Needs the objection library | 6 |
| Close route and deal review; mark proposals accepted or declined | `POST /leads/{id}/close` (today: move to Won or Lost) | 6 |
| Home's Recent Activity mixes real sales events with demo rows | Replace the demo rows as modules get real data | Any |
| Settings page runs off the side on a phone-width screen (older layout) | Make its two-column grid collapse | Any |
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

- Agent code: `backend/app/agent/` (`runs.py` and `context.py` shared; one file per job; `prompts.py`).
- Proposal rules: `backend/app/services/proposal_checks.py`, `proposal_service.py`, `pdf.py`.
- Sales screens: `frontend/src/pages/` (`Sales`, `LeadDetail`, `ProposalEditor`, `Approvals`), `components/sales/`, `services/salesService.js`.
- Stage names live in two places: `backend/app/models/sales.py` and `components/sales/salesUtils.js`.
- Restarting the backend (any Python file save with `--reload`) fails an agent run that is in progress.
- `backend/founderos.before-week*.db` are database copies from before each change. Delete them once you are happy.

To continue, say: **"Read NEXT_STEP.md and build week 5."**
