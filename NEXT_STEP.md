# CRO Agent: built and ready for your 3-deal test

Updated 30 Nov 2026. Source: *FounderOS — CRO / Sales Agent Build Plan* (28 Nov) and the code. The plan has six weeks; a short round after them ("week 7") added what the test needs.

**Next: stop building and use it. Run your 3 lost Zustnext deals through it, then pass the plan's gate before real client data.**

## 1. Status against the plan

| Week | Plan | Status |
| --- | --- | --- |
| 1 Foundation | Tables, settings, seed leads, routes, auth | Done except **login and Supabase** |
| 2 Pipeline UI | Board, lead detail, add / edit / move | Done |
| 3 Research + scoring | AI wrapper, Tavily, site reader, task log, brief and fit score | Done. **Tavily never run for real** |
| 4 Proposals + approvals | Call prep, drafts, editor, PDF, Approvals | Done |
| 5 Follow-ups + chat | Daily check, follow-up drafts, CRO chat | Done |
| 6 Company brain | Knowledge search, deal reviews, objections | Done. **The test on your 3 lost deals is yours to run** |

Added after the plan: record proposals you sent earlier with their real dates, chat history saved across restarts, real events only in Home's Recent Activity, and phone-width fixes for Settings, Home and chat.

Where it differs from the plan: FastAPI and SQLite instead of Node and Supabase; search by meaning with a local embedding model instead of pgvector; PDFs made with `fpdf2`; a timer inside the app instead of a cron job; automatic follow-up drafting is **off** until switched on.

## 2. The plan's test: your 3 lost deals

For each lost Zustnext deal:

1. Add it as a lead. Put what they wanted in **Notes**.
2. Under **Activity**, log each call, email and meeting **with its real date** (type the date in "When"), including what they said.
3. If you sent a proposal, press **Record a past one** on the lead: the date you sent it and the price. If you already logged that email in step 2, untick the activity box.
4. Move it to **Lost** and **leave the reason empty**.
5. Before reading the review, write down why you think you lost. Then compare.

The plan's bar: "if the agent's review finds the real reasons you lost, it's working." On 30 Nov it found the planted cause in 3 of 3 **made-up** deals (slow proposal, no follow-up, price with no smaller option). Those had clear records; yours from memory will be thinner. The timeline facts ("proposal 13 days after the first call") need real dates, and a proposal counts in them when it was recorded this way or marked as sent in the app. If you add something after the review is written, press **Write again** on the lead.

## 3. What the real model runs showed

`bonsai-27b` in LM Studio, 8 GB GPU.

| Run | Plugged in | On battery |
| --- | --- | --- |
| Chat reply (reasoning off) | 6–16 s | – |
| Follow-up draft | 1.5–2 min | – |
| Re-score | 1.5 min | – |
| Deal review | about 2 min | – |
| Research | 2–2.5 min | – |
| Negotiation help | 2.5 min | – |
| Proposal | – | 5 min |
| Call prep | – | 10 min |

- **Plug the laptop in.** On battery the GPU ran at about a third of its speed.
- **Check what it claims.** Follow-up drafts said things the notes didn't. In one review, a reason quoted real records that did not prove it. A quote only means the words are there.
- Chat padded a note you asked it to save, so code now accepts only your own words.
- Search by meaning first missed a price question. The cut-off (0.57) was set from a handful of notes: revisit it when searches return too much or too little.
- Source links in research only prove a page was read.
- The prompt rule against mentioning competitors in proposals has not been rerun.

Never run for real: Groq, Gemini, Ollama, web search, and the automatic daily timer.

## 4. Before real client data (the plan's gate)

The plan: "Switch to a paid AI model and Supabase Pro; pass the 10-lead test set."

1. **Test set:** give the sample leads realistic websites and notes, run `python -m app.evaluate --research` (plugged in, over an hour), and read every output. Decide what "pass" means before reading.
2. **Model:** a paid model needs one new provider class in `services/model_provider.py` and a line in `.env`. Compare its test-set output with the local one.
3. **Login:** there is none. Add it before the app is reachable from anywhere but your computer.
4. **Database:** move to Supabase (Postgres). Needs Alembic migrations first, `company_id` row rules, and replacing the JSON embedding column with pgvector.
5. **Backups:** the code is in a private GitHub repository. The database is not: `backend/founderos.db` holds your leads and chats and exists only on this computer, so copy it somewhere safe.

## 5. Smaller open items

| Item | Suggested answer |
| --- | --- |
| Daily limits are per computer, not per user | Fine until there is a login |
| Other pages (Finance, Marketing, …) and most Home cards are still demo data | The plan's later agents |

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
- Draft rules: `backend/app/services/approval_service.py` (shared) and one `*_service.py` per draft; `proposal_checks.py`.
- Company brain: `services/knowledge_service.py`, `embeddings.py`. Chat history: `services/chat_history.py`.
- Sales screens: `frontend/src/pages/`, `components/sales/`, `services/`.
- Stage names live in two places: `backend/app/models/sales.py` and `components/sales/salesUtils.js`. So do knowledge kinds (`schemas/proposal.py`).
- Restarting the backend (any Python file save with `--reload`) fails an agent run that is in progress.
- `backend/founderos.before-week*.db` are database copies from before each change. Delete them once you are happy.
