# CRO Agent: where we are and what to build next

Updated 30 Nov 2026, after week 5. Source: *FounderOS — CRO / Sales Agent Build Plan* (28 Nov) and the code.

**Next: use weeks 4 and 5 on one real lead, then build week 6 (company brain and deal reviews).**

## 1. Status against the plan

| Week | Plan | Status |
| --- | --- | --- |
| 1 Foundation | Tables, settings, seed leads, routes, auth | Done except login and Supabase |
| 2 Pipeline UI | Board, lead detail, add / edit / move | Done |
| 3 Research + scoring | AI wrapper, Tavily, site reader, task log, brief and fit score | Done. **Tavily never run for real** |
| 4 Proposals + approvals | Call prep, drafts, editor, PDF, Approvals | Done |
| 5 Follow-ups + chat | Daily check, follow-up drafts, CRO chat | Done. Run with the local model |
| 6 Company brain | Knowledge search, win/loss reviews, objections | Not started (the `knowledge` table holds past proposals) |

Decided: keep FastAPI and SQLite for now (Supabase before real client data); use the PDF's stages; PDFs are made with `fpdf2`; automatic follow-up drafting is **off** until switched on in Settings.

## 2. What the real model runs showed

`bonsai-27b` in LM Studio, 8 GB GPU.

| Run | Plugged in | On battery |
| --- | --- | --- |
| Chat reply (reasoning off) | 6–15 s | – |
| Follow-up draft | 1.5–2 min | – |
| Re-score | 1.5 min | – |
| Research | 2–2.5 min | – |
| Proposal | – | 5 min |
| Call prep | – | 10 min |

- **Plug the laptop in.** On battery the GPU ran at about a third of its speed.
- Switching reasoning off made chat usable: a simple request took 4 s, against more than 38 s with no answer. It may be worth trying for drafts too, after comparing quality.
- Chat answered "who should I focus on", looked up a lead, set a reminder and started a draft correctly, and was refused when asked to mark a deal Won.
- **Follow-up drafts say things your notes don't**, such as "thanks for reaching out", "ready to move forward" and claims about your team. The prompt forbids it and code can't catch it. Read every email.
- The prompt rule against mentioning competitors in proposals has not been rerun.
- Source links in research still only prove a page was read.

Never run for real: Groq, Gemini and Ollama (including streamed chat and tools), web search, and the automatic daily timer (the button was).

## 3. Before week 6 (only you can do these)

- [x] Company settings.
- [ ] Add email addresses to your leads, so **Open in email app** can fill them in.
- [ ] Ask the chat about your pipeline for a few days and note wrong answers.
- [ ] Draft, edit and send one real proposal and one real follow-up.
- [ ] Decide whether to switch on daily follow-up drafts (Settings → Company & Sales).
- [ ] Write down the 3 lost Zustnext deals from memory, including why you think you lost. Week 6 is tested on them.
- [ ] Paste one or two past proposals in Settings (remove client names first).
- [ ] Run `python -m app.evaluate --hard-cases` (plugged in) and read the result in `backend/eval_runs/`.
- [ ] Optional: add a free Tavily key to `backend/.env` yourself.

## 4. Week 6 build order

1. **Close route:** `POST /sales/leads/{id}/close` with `{ outcome, reason }`. Move the stage, mark the latest sent proposal accepted or declined, queue a deal review.
2. **Deal review:** `app/agent/deal_review.py` from interactions, proposals, emails and the reason. The founder approves it (`item_type` "review" in `approval_service`), then it is saved to `knowledge` as `win_loss`.
3. **Knowledge search:** LM Studio already has `text-embedding-nomic-embed-text-v1.5`. Store embeddings as a JSON column (list it in `ADDED_COLUMNS`) and compare in Python; fall back to word matching. Put the top 5 matches in the system prompt, as the plan describes.
4. **Chat tools:** `search_knowledge` and `save_knowledge` (a changing tool, so it is blocked after web content).
5. **Objections and competitors:** kind `objection`; answers on the lead page for price, team size and timeline.
6. **Knowledge Base page:** replace its demo data.
7. **Test:** run the 3 lost deals through the review and see if it finds the real reasons.

## 5. Still open in the plan

| Gap | Suggested answer | When |
| --- | --- | --- |
| Gate before real client data | Paid model, Supabase, the 10-lead test set passing | Before real data |
| No login | Add before hosting; until then run locally only | Before hosting |
| Daily limits are per computer, not per user | Fine until there is a login | Before hosting |
| Chat history is kept only in the browser tab | Add a table if you want it across restarts | Any |
| Home's Recent Activity mixes real sales events with demo rows | Replace the demo rows as modules get real data | Any |
| Settings page runs off the side on a phone-width screen (older layout) | Make its two-column grid collapse | Any |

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

- Agent code: `backend/app/agent/` (`runs.py` and `context.py` shared; one file per job; `chat.py` and `tools.py` for chat; `prompts.py`).
- Draft rules: `backend/app/services/approval_service.py` (shared), `proposal_service.py`, `email_service.py`, `proposal_checks.py`, `follow_up_check.py`.
- Sales screens: `frontend/src/pages/` (`Sales`, `LeadDetail`, `ProposalEditor`, `EmailEditor`, `Approvals`, `AIAssistant`), `components/sales/`, `services/`.
- Stage names live in two places: `backend/app/models/sales.py` and `components/sales/salesUtils.js`.
- Restarting the backend (any Python file save with `--reload`) fails an agent run that is in progress.
- `backend/founderos.before-week*.db` are database copies from before each change. Delete them once you are happy.

To continue, say: **"Read NEXT_STEP.md and build week 6."**
