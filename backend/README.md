# FounderOS Backend

FastAPI backend for FounderOS. This version covers all six weeks of the CRO agent plan, plus recording proposals you sent earlier and saved chat history:

- Leads, contacts, interactions and the sales pipeline
- Workspace settings (your services, price range, ideal client, tone) that the agent reads
- The CRO agent's **lead research + fit score** and a separate **re-score**, running on free AI (LM Studio or Ollama locally, Gemini and Groq free tiers in the cloud)
- **Call prep**, **proposal drafts** and **follow-up emails**, with an approval queue and PDF export
- A **daily follow-up check**, reminders, and a **chat** with the agent
- **Deal reviews**, **negotiation help** and a searchable **company brain**
- Audit log of every change and agent run

Everything runs on your own computer for ₹0.

## 1. One-time setup (Windows)

Open a terminal in `E:\FounderOS\backend`:

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m app.seed
```

If you set the project up before week 4, run `pip install -r requirements.txt` once more: PDF export needs `fpdf2`.

`python -m app.seed` adds 10 made-up sample leads (named "Sample: ...") so the pipeline isn't empty. Delete them before adding real leads.

## 2. Set up free AI

The backend uses two orders. **Heavy tasks** (research, proposals) try Gemini and Groq first, because their free models are much stronger than what fits on a laptop GPU, then fall back to your local model. **Light tasks** (re-scoring, call prep, and later follow-ups and chat) use your local model first. Any provider you haven't set up is skipped, and a free-tier limit moves to the next one.

**Local model with LM Studio (private, runs on your GPU):**

1. Install LM Studio from https://lmstudio.ai
2. Download a model. With an 8 GB GPU, a 7B–8B instruct model in Q4 quantization is the sweet spot (smarter than 4B, still fast). Use 4B if it runs slowly.
3. Load it with a context length of **16384**. Research needs the prompt plus a long reply (reasoning models write about 4,000 tokens), which nearly fills 8192 once web search is on.
4. Open the Developer tab and start the server (default `http://localhost:1234`).
5. Copy the model's API identifier into `LOCAL_AI_MODEL` in `.env`.

Or from a terminal, using LM Studio's `lms` tool:

```powershell
lms server start
lms load prism-ml/bonsai-27b -c 16384
```

With `bonsai-27b` on an 8 GB RTX 5050 laptop GPU (about 5.7 GB used), a chat reply took 6–15 seconds, a follow-up draft about 1.5 minutes, research a little over 2 minutes and a proposal about 5. **Keep the laptop plugged in:** on battery the same model ran about three times slower and call prep took 10 minutes. A local run is given up after 20 minutes.

Jan, llama.cpp's `llama-server` and OpenRouter work the same way: set `LOCAL_AI_URL` to their address.

**Ollama instead (optional):** install from https://ollama.com, run `ollama pull <model>`, and set `OLLAMA_MODEL`. `OLLAMA_NUM_CTX` (default 8192) fixes Ollama's short default context; set 16384 for research with web search.

**Free cloud models (recommended for heavy tasks).** Add to `.env`:

- Gemini: key from Google AI Studio, plus an exact Flash model ID from AI Studio → `GEMINI_API_KEY`, `GEMINI_MODEL`
- Groq: key from console.groq.com, plus an exact model ID from the Groq console → `GROQ_API_KEY`, `GROQ_MODEL`

Model names change often, so copy them from the consoles rather than from tutorials. On Gemini's free tier Google may use your prompts to improve its products, so keep confidential client details local.

**Search by meaning:** the company brain uses LM Studio's embedding model `text-embedding-nomic-embed-text-v1.5` (about 84 MB, loaded on first use). If the server is off, search matches words instead. These requests go only to `LOCAL_AI_URL`.

**Chat speed:** chat asks the model to skip its reasoning (`LOCAL_AI_CHAT_EXTRA={"reasoning_effort": "none"}`, on by default). With reasoning on, the same model had not answered a simple request after 38 seconds; without it, 4 seconds. Drafts and research keep their reasoning.

**Optional web search:** a free Tavily key (app.tavily.com, 1,000 credits/month) in `TAVILY_API_KEY`. Without it, research uses only the lead's own website (home page plus up to two about/team pages) and your notes. Search results are reused for 7 days.

## 3. Run it

```powershell
.venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

Or double-click `start.bat`.

- Interactive API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/v1/health (shows whether LM Studio / Ollama are reachable and which providers each task order will use)

Your frontend's `src/services/api.js` already points at `http://localhost:8000/api/v1`.

## 4. Try the CRO agent

In the app: run `npm run dev` in `E:\FounderOS\frontend` and open http://localhost:5173.

1. **Settings → Company & Sales:** your services, price range, ideal client and tone. The agent reads these on every run.
2. **Sales (CRO):** add a lead with its website, open it and press **Research**.
3. Open each source link and check that the page supports the claim.
4. Before a call, press **Prep call** for questions, risks and likely competitors.
5. After the call, log what was said and press **Re-score fit**.
6. Press **Draft proposal**. The draft waits in **Approvals**.
7. Open it, edit your version beside the agent's draft, fix anything listed under **Before you approve**, and approve.
8. **Export PDF**, send it yourself, then press **Mark as sent**. That logs the email and moves the lead to Proposal Sent.

**Past proposals** (Settings → Company & Sales, or **Save as template** on an approved proposal) show the agent your structure and tone. It reads the two newest.

**Proposals you already sent:** on a lead, press **Record a past one** and enter the title, the date and time you sent it, and the price. The text is optional.

- Deal reviews use that date in their timeline. The lead's stage doesn't change.
- Leave the activity box ticked to log it as an email on that date. Untick it if you already logged that email.
- On a closed lead, the proposal sent last is marked accepted or declined. If a review is already written, press **Write again**.
- Records don't count towards the proposal targets on the Sales board, which measure work done in the app.
- A record can't be edited. Open it, press **Remove record** and enter it again.

**Follow-ups:**

- On a lead, press **Draft follow-up** and say what it should do, or on the Sales board press **Draft follow-ups** for the 3 leads that need contact most.
- A lead needs contact after 3 days without a call, email or meeting, or when its **Follow up on** date arrives. A future date silences the 3-day rule.
- Approve the email, then **Open in email app** or **Copy**, send it yourself and press **Mark as sent**. That restarts the clock.
- To have drafts made for you, switch on **Draft follow-ups automatically once a day** in Settings. It runs only while the backend is running. A lead gets no new draft while one is waiting, or for 3 days after the last one.

**Closing deals and learning from them:**

- Move a lead to **Won** or **Lost**. The reason is optional. The last sent proposal is marked accepted or declined, and the agent drafts a **deal review**.
- The review's timeline facts are computed from your records. A reason is shown with a quote only if those words are in your records; otherwise it is labelled the agent's guess.
- Correct it and approve it. Only approved reviews join the company brain (**Knowledge Base** in the sidebar).
- **Negotiation help** on a lead gives answers on price, team size and timeline and compares you with others they may consider. **Save this answer** keeps a good one.
- Every agent run looks up the closest entries in the company brain and reads them as lessons. Proposals and follow-ups get them with prices and other clients' names removed.

**Chat** (AI Assistant in the sidebar): ask which leads to focus on, or ask it to look up a lead, move it to another open stage, log a call, set a reminder, research a company or start a draft, and search or add to the company brain. Conversations are saved in the local database: pick an earlier one from the list above the chat, or delete it. The model reads the last 10 messages of the conversation you're in. A reply you stop is saved as far as it got.

**What the brief contains:** summary, company size, decision makers, pain points, news, tech stack, talking points, open questions, fit score and the pages read. **What the run did** (pages, searches, model, tokens) is listed under the brief.

The same steps through the API (http://localhost:8000/docs): `PUT /api/v1/workspace/settings`, `POST /api/v1/sales/leads`, `POST /api/v1/sales/leads/{id}/research`, then `GET /api/v1/sales/agent-tasks/{task_id}` until `status` is `succeeded`, and `GET /api/v1/sales/leads/{id}`.

## API overview

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/v1/health` | Database, local AI and key status |
| GET / PUT | `/api/v1/workspace/settings` | Company context for the agent |
| GET | `/api/v1/sales/leads?stage=&search=` | Pipeline board data |
| POST | `/api/v1/sales/leads` | Add a lead (with contacts) |
| GET / PATCH / DELETE | `/api/v1/sales/leads/{id}` | Lead detail, update or move stage, delete |
| POST | `/api/v1/sales/leads/{id}/interactions` | Log a call, email, meeting or note |
| POST / DELETE | `/api/v1/sales/leads/{id}/contacts[/{contact_id}]` | Add or remove a contact |
| GET | `/api/v1/sales/pipeline/summary` | Value per stage, stale leads, win rate |
| POST | `/api/v1/sales/leads/{id}/research` | Start research + fit score (background) |
| GET | `/api/v1/sales/leads/{id}/research` | Past research briefs |
| POST | `/api/v1/sales/leads/{id}/score` | Re-score the fit from notes, activity and the last brief |
| GET | `/api/v1/sales/agent-tasks/{id}` | Status, result and log of an agent run |
| POST | `/api/v1/sales/leads/{id}/call-prep` | Questions, risks and likely competitors (background) |
| POST | `/api/v1/sales/leads/{id}/proposal` | Draft a new proposal version (background) |
| GET / PATCH | `/api/v1/sales/proposals/{id}` | Read or edit a proposal. Editing an approved one needs approval again |
| POST | `/api/v1/sales/proposals/{id}/pdf` | PDF of the current text, stamped DRAFT until approved |
| POST | `/api/v1/sales/proposals/{id}/sent` | Record that you sent it |
| POST | `/api/v1/sales/proposals/{id}/template` | Save it as a past proposal |
| POST | `/api/v1/sales/leads/{id}/proposals/past` | Record a proposal sent earlier, with `title`, `sent_at`, and optional `amount_inr`, `content`, `add_to_activity` |
| DELETE | `/api/v1/sales/proposals/{id}` | Remove a record you entered. Refused for any other proposal |
| GET | `/api/v1/approvals?status=` | The approval queue |
| POST | `/api/v1/approvals/{id}/approve` or `/reject` | Decide, with the proposal's `revision` |
| GET / POST / DELETE | `/api/v1/knowledge/proposals[/{id}]` | Past proposals |
| POST | `/api/v1/sales/leads/{id}/follow-up` | Draft a follow-up email, with an optional `instruction` |
| POST | `/api/v1/sales/follow-ups/check` | Draft follow-ups for the leads that need contact most |
| GET / PATCH | `/api/v1/sales/emails/{id}` | Read or edit an email draft |
| POST | `/api/v1/sales/emails/{id}/sent` | Record that you sent it |
| POST | `/api/v1/sales/agent/chat` | Chat with the agent, streamed as server-sent events. Send `message`, and `conversation_id` to continue one |
| GET | `/api/v1/sales/agent/chats` | The 50 most recent conversations |
| GET / DELETE | `/api/v1/sales/agent/chats/{id}` | Read or delete a conversation |
| POST | `/api/v1/sales/leads/{id}/close` | Close as won or lost, with an optional `reason`; starts a review |
| POST | `/api/v1/sales/leads/{id}/review` | Draft a closed deal's review again |
| GET / PATCH | `/api/v1/sales/reviews/{id}` | Read or edit a deal review |
| POST | `/api/v1/sales/leads/{id}/objections` | Negotiation help (background) |
| GET / POST / PATCH / DELETE | `/api/v1/knowledge[/{id}]` | The company brain |
| GET | `/api/v1/knowledge/search?q=` | Search it, by meaning or by words |
| GET | `/api/v1/sales/activity` | Recent sales events for the Home page |

Pipeline stages: `new → qualified → discovery → proposal_sent → negotiation → won / lost`. A lead is **stale** after 3 days without a call, email or meeting. Research and re-scoring never move a lead's stage. Databases that still use the old `researched` / `contacted` stages are converted on startup.

All times are stored and returned as UTC. An agent run that was still active when the server stopped is marked `failed` on the next start.

## Safety built in

- The agent drafts; you decide and you send. Nothing is ever sent to anyone.
- Chat can't close deals, delete anything or send anything. After it reads web content (research, a website, a search), it can't change or start anything in that reply, so text hidden in a page can't act through it.
- Chat reads only the website saved on a lead, never an address it makes up.
- Nothing a model wrote about a deal becomes a lesson until you approve it, and editing an approved review withdraws it until you approve again.
- Chat saves only your own words to the company brain: text the model adds or rewrites is refused.
- A quote in a deal review shows the words are in your records, not that they prove the reason.
- Follow-up emails get the same checks as proposals. The greeting and sign-off are added by code, so no name is sent to the model.
- **Chat messages are sent to the model as you type them.** Local models are tried first; if yours is off and a cloud key is set, the cloud answers.
- Chat history is stored as you typed it, in `founderos.db`. Deleting a chat removes it; the run log keeps a shortened copy of each question with email addresses and phone numbers removed.
- A price outside the range in Settings is removed from a draft, and so are money amounts written into its text. The price lives in one field.
- A proposal can't be approved without a price or with placeholder text left in. An approval applies only to the text you saw: editing withdraws it.
- Review warnings flag timing promises, money in the text, talk of competitors and other leads' names. They can't tell whether a deliverable is something you offer, so read the draft.
- **A proposal draft sends your call notes to the first heavy-task provider.** With a Gemini key that is Google's free tier. For confidential deals, set `AI_PROVIDER_ORDER_HEAVY=local` or use a paid model.
- Email addresses, phone numbers and your contacts' names are removed from text before it goes to a model. People named on pages the agent reads are kept, so it can list decision makers.
- A decision maker is listed only if the name appears on a page that was read.
- A **source** link means that page was read. It does not prove the page supports the claim.
- Scraped web content is marked as untrusted in prompts, so instructions hidden in a website are ignored.
- Source links the model invents are removed: only pages actually fetched count as sources. A claim without one shows as **unverified**.
- Re-scoring and call prep use your local model first, because call notes are confidential.
- Daily caps on agent runs (`DAILY_AGENT_RUN_LIMIT`) and chat replies (`CHAT_DAILY_LIMIT`) protect your free quotas.
- Free-tier limits (HTTP 429) switch to the next provider instead of charging you.

## Tests

```powershell
python -m pytest -q
```

## Compare agent output after a change

```powershell
python -m app.evaluate --limit 2
```

Runs call prep, a proposal and a follow-up over the open sample leads and a deal review over the closed ones, plus two awkward cases (a budget below your range, a vague brief) and saves what the agent wrote to `eval_runs/`. It uses your company settings and past proposals on a throwaway database. Leave out `--limit` for the full set, which takes over an hour on a local model. `--hard-cases` runs only the awkward two; `--research` adds research.

## Database

Default is a local SQLite file (`founderos.db`), so there's nothing to install. New optional columns are added to older databases on startup. To use MySQL in Docker as in `architecture.md`, set `DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/founderos` in `.env`. Tables are created on startup; add Alembic migrations once the schema settles.

## Not built yet

- Login (JWT). Until then, keep the server on your own machine only.
- Supabase (or another hosted database) and a paid model: the plan's gate before real client data.
