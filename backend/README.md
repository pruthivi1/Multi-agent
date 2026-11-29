# FounderOS Backend

FastAPI backend for FounderOS. This first version covers weeks 1–3 of the CRO agent plan:

- Leads, contacts, interactions and the sales pipeline
- Workspace settings (your services, price range, ideal client, tone) that the agent reads
- The CRO agent's **lead research + fit score**, running on free AI (LM Studio or Ollama locally, Gemini and Groq free tiers in the cloud)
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

`python -m app.seed` adds 10 made-up sample leads (named "Sample: ...") so the pipeline isn't empty. Delete them before adding real leads.

## 2. Set up free AI

The backend uses two orders. **Heavy tasks** (research, proposals) try Gemini and Groq first, because their free models are much stronger than what fits on a laptop GPU, then fall back to your local model. **Light tasks** (summaries, follow-ups, chat) use your local model first. Any provider you haven't set up is skipped, and a free-tier limit moves to the next one.

**Local model with LM Studio (private, runs on your GPU):**

1. Install LM Studio from https://lmstudio.ai
2. Download a model. With an 8 GB GPU, a 7B–8B instruct model in Q4 quantization is the sweet spot (smarter than 4B, still fast). Use 4B if it runs slowly.
3. Load it with a context length of at least 8192. A short context silently cuts long prompts, a common reason local models feel limited.
4. Open the Developer tab and start the server (default `http://localhost:1234`).
5. Copy the model's API identifier into `LOCAL_AI_MODEL` in `.env`.

Jan, llama.cpp's `llama-server` and OpenRouter work the same way: set `LOCAL_AI_URL` to their address.

**Ollama instead (optional):** install from https://ollama.com, run `ollama pull <model>`, and set `OLLAMA_MODEL`. `OLLAMA_NUM_CTX` (default 8192) fixes Ollama's short default context.

**Free cloud models (recommended for heavy tasks).** Add to `.env`:

- Gemini: key from Google AI Studio, plus an exact Flash model ID from AI Studio → `GEMINI_API_KEY`, `GEMINI_MODEL`
- Groq: key from console.groq.com, plus an exact model ID from the Groq console → `GROQ_API_KEY`, `GROQ_MODEL`

Model names change often, so copy them from the consoles rather than from tutorials. On Gemini's free tier Google may use your prompts to improve its products, so keep confidential client details local.

**Optional web search:** a free Tavily key (app.tavily.com, 1,000 credits/month) in `TAVILY_API_KEY`. Without it, research uses only the lead's own website and your notes.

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

In http://localhost:8000/docs:

1. `PUT /api/v1/workspace/settings` with your real company name, services, prices and ideal client.
2. `POST /api/v1/sales/leads` with a real company and its website.
3. `POST /api/v1/sales/leads/{id}/research` → returns an agent task id.
4. `GET /api/v1/sales/agent-tasks/{task_id}` until `status` is `succeeded` (a local model can take a minute).
5. `GET /api/v1/sales/leads/{id}` → see `latest_research` with the brief, fit score and sources.

## API overview

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/v1/health` | Database, local AI and key status |
| GET / PUT | `/api/v1/workspace/settings` | Company context for the agent |
| GET | `/api/v1/sales/leads?stage=&search=` | Pipeline board data |
| POST | `/api/v1/sales/leads` | Add a lead (with contacts) |
| GET / PATCH / DELETE | `/api/v1/sales/leads/{id}` | Lead detail, update or move stage, delete |
| POST | `/api/v1/sales/leads/{id}/interactions` | Log a call, email, meeting or note |
| GET | `/api/v1/sales/pipeline/summary` | Value per stage, stale leads, win rate |
| POST | `/api/v1/sales/leads/{id}/research` | Start research + fit score (background) |
| GET | `/api/v1/sales/leads/{id}/research` | Past research briefs |
| GET | `/api/v1/sales/agent-tasks/{id}` | Status and result of an agent run |

Pipeline stages: `new → researched → contacted → discovery → proposal_sent → negotiation → won / lost`. A lead is **stale** after 3 days without a call, email or meeting.

## Safety built in

- The agent only researches and scores. Nothing is ever sent to anyone.
- Scraped web content is marked as untrusted in prompts, so instructions hidden in a website are ignored.
- Source links the model invents are removed: only pages actually fetched count as sources.
- A daily cap on agent runs (`DAILY_AGENT_RUN_LIMIT`) protects your free quotas.
- Free-tier limits (HTTP 429) switch to the next provider instead of charging you.

## Tests

```powershell
python -m pytest -q
```

## Database

Default is a local SQLite file (`founderos.db`), so there's nothing to install. To use MySQL in Docker as in `architecture.md`, set `DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/founderos` in `.env`. Tables are created on startup; add Alembic migrations once the schema settles.

## Not built yet (next weeks)

- Week 2: Pipeline board and lead detail screens in the React frontend
- Week 4: Call prep, proposal drafts, Approvals
- Week 5: Daily stale-lead check, follow-up drafts, CRO chat
- Week 6: Company brain (knowledge + win/loss reviews)
- Login (JWT). Until then, keep the server on your own machine only.
