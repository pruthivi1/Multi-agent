# FounderOS — Architecture Specification

**Project:** FounderOS (AI Co-Founder Platform)  
**Author & Owner:** Gangi (100% Equity)  
**Target Root:** `E:\FounderOS`  
**Architecture Paradigm:** Local-First Modular Monolith (Transitioning to Multi-Tenant SaaS)

---

## 1. System Overview

FounderOS is structured as a **Local-First Modular Monolith**. It runs locally on the founder's Windows workstation (utilizing local NVIDIA GPU acceleration via Ollama), orchestrates stateful AI execution bounded by strict guardrails, and stores all business memory in a structured relational database (MySQL 8.x).

```
+---------------------------------------------------------------------------------+
|                                 CLIENT LAYER                                    |
|                                                                                 |
|   +------------------------------------+   +--------------------------------+   |
|   |         React 18 + Vite UI         |   |    Tauri 2 Native Wrapper      |   |
|   | (Tailwind CSS, Lucide Icons, SSE)  |   |        (Future Phase 5)        |   |
|   +------------------------------------+   +--------------------------------+   |
+----------------------------------------+----------------------------------------+
                                         |
                       HTTP / REST & SSE | (Port 8000)
                                         v
+---------------------------------------------------------------------------------+
|                        FASTAPI CORE APPLICATION MONOLITH                        |
|                                                                                 |
|  +---------------------+   +---------------------+   +-----------------------+  |
|  |   Auth & Security   |   |   Workspace Manager |   |   Audit & Logging     |  |
|  |  (JWT, bcrypt, CORS)|   |   (Context & Rules) |   | (Append-only Ledger)  |  |
|  +---------------------+   +---------------------+   +-----------------------+  |
|                                                                                 |
|  +---------------------+   +---------------------+   +-----------------------+  |
|  |   Task Management   |   |   Staff Coordinator |   |   Lead & CRM Engine   |  |
|  | (Lifecycle & States)|   |  (Assignment/Alerts)|   | (Outreach & Scoring)  |  |
|  +---------------------+   +---------------------+   +-----------------------+  |
|                                                                                 |
|  +---------------------------------------------------------------------------+  |
|  |                    LangGraph Stateful Workflow Engine                     |  |
|  |    - Bounded Graph Nodes             - Max Step Limits                    |  |
|  |    - Dynamic Context Extraction      - Pydantic Schema Validation         |  |
|  +---------------------------------------------------------------------------+  |
|                                                                                 |
|  +---------------------------------------------------------------------------+  |
|  |                          Autonomy & Security Guard                        |  |
|  |    - Tier 1: Auto-permitted internal actions (Logged)                     |  |
|  |    - Tier 2: Approval Gate (Preview -> Founder Approval -> Execute)       |  |
|  |    - Tier 3: Blocked (Payments, Legal Contracts, Direct Meetings)         |  |
|  +---------------------------------------------------------------------------+  |
+---------------------+-----------------------------------+-----------------------+
                      |                                   |
         Model API    |                      SQLAlchemy   | (Port 3306)
                      v                                   v
+----------------------------------+     +----------------------------------------+
|          MODEL RUNTIME           |     |              PERSISTENCE               |
|                                  |     |                                        |
|  +----------------------------+  |     |   MySQL 8.x in Docker Container        |
|  |   Ollama Local Server      |  |     |   - Workspaces, Users, Conversations   |
|  |   (Qwen3 4B / RTX 5050 GPU)|  |     |   - Tasks, Decisions, Audit Log        |
|  +----------------------------+  |     |   - Leads, Clients, Staff Register     |
|  +----------------------------+  |     |   - Memory Records (Relational/Key)    |
|  | Model Provider Abstraction|  |     |                                        |
|  | (Fallback: OpenAI / Groq)  |  |     |   Managed via Alembic Migrations       |
|  +----------------------------+  |     +----------------------------------------+
+----------------------------------+
```

---

## 2. Component Design

### 2.1 Frontend Architecture (`/frontend`)
- **Core Stack:** React 18, Vite, Tailwind CSS, Axios.
- **State Management:** React Context API + custom hooks for modular separation (`useAuth`, `useChat`, `useTasks`, `useLeads`).
- **Streaming Pipeline:** Native browser `EventSource` listening to `/api/v1/chat/message`. Renders incoming tokens in real-time without blocking the user interface.
- **Component Hierarchy:**
  - `Layout`: Top navigation bar, persistent status indicators (Ollama connection status, pending approvals badge, system health).
  - `ChatView`: Multi-session conversation view, streaming markdown renderer, structured proposals drawer.
  - `TaskView`: Kanban board & list view of active, blocked, and completed deliverables.
  - `LeadView`: Pipeline columns (`Researched` -> `Contacted` -> `Warm` -> `Meeting Scheduled` -> `Closed`).
  - `StaffView`: Contractor dashboard with assigned tasks, rates, and blocker alerts.
  - `ApprovalModal`: Mandatory confirmation modal displaying raw parameters and risk ratings for Tier 2 actions.

### 2.2 Backend Architecture (`/backend`)
- **Framework:** Python 3.11+ / FastAPI organized as a modular monolith:
  ```
  backend/
  ├── app/
  │   ├── api/             # HTTP Route controllers by domain (v1)
  │   │   ├── auth.py
  │   │   ├── chat.py
  │   │   ├── tasks.py
  │   │   ├── leads.py
  │   │   ├── staff.py
  │   │   └── approvals.py
  │   ├── core/            # Config, security (JWT/bcrypt), database session
  │   ├── models/          # SQLAlchemy Declarative Models
  │   ├── schemas/         # Pydantic Schemas (Input/Output/Agent Output)
  │   ├── services/        # Business logic & domain services
  │   │   ├── memory_service.py
  │   │   ├── task_service.py
  │   │   ├── lead_service.py
  │   │   └── notification_service.py
  │   └── agent/           # LangGraph orchestration
  │       ├── graph.py     # Main bounded state machine
  │       ├── state.py     # Agent state definitions
  │       ├── nodes/       # Node functions (analyze, plan, draft, evaluate)
  │       └── tools/       # Strict allowlisted internal tools
  └── alembic/             # Database versioning scripts
  ```

---

## 3. Data & Storage Architecture

### 3.1 Relational Schema Design
Every table carries a `workspace_id` foreign key. In Stage 1, all records belong to the founder's default workspace (`workspace_id = 1`). In Stage 2, row-level tenant filtering will enforce strict multi-tenant boundaries.

```
                    +--------------------+
                    |       users        |
                    +--------------------+
                              | 1
                              |
                              | *
                    +--------------------+
                    |     workspaces     |
                    +--------------------+
                     /   |     |      \
                    /    |     |       \
                   /     |     |        \
                  *      *     *         *
    +---------------+ +-----+ +-------+ +---------+
    | conversations | |tasks| | leads | |  staff  |
    +---------------+ +-----+ +-------+ +---------+
           |             |        |          |
           *             |        *          *
      +----------+       |   +---------+ +-------------+
      | messages |       |   | clients | | staff_tasks |
      +----------+       |   +---------+ +-------------+
                         |
                 +---------------+
                 |  audit_log    |
                 +---------------+
```

### 3.2 Schema Table Definitions
- `users`: Identity, authentication credentials (bcrypt hash), role.
- `workspaces`: High-level business vision, constraints, currency preferences (`INR`).
- `conversations` & `messages`: Ephemeral dialog history and context tags.
- `tasks`: Work packages, status enum (`pending`, `in_progress`, `blocked`, `completed`, `cancelled`), assignees (founder or staff), priority (`low`, `medium`, `high`).
- `decisions`: Formal decision records containing context, rejected options, rationale, and review dates.
- `memory_records`: Curated, user-approved facts across `business`, `client`, and `staff` domains.
- `leads`: CRM entries, qualification scores, target industry, contact coordinates, budget signals.
- `clients`: Converted leads, deal value, milestones, onboarding progress.
- `staff`: Register of contractors, developer skill vectors, hourly/monthly rates.
- `approvals`: State machine ledger for Tier 2 actions (`pending`, `approved`, `rejected`, `expired`).
- `audit_log`: Append-only tamper-evident event stream capturing every state transition and tool invocation.

---

## 4. AI Orchestration & Safety Model

### 4.1 LangGraph State Machine
```
[User Input] 
      │
      ▼
[Context Retrieval Node] ──> Queries active memory + workspace constraints
      │
      ▼
[Reasoning & Plan Node]  ──> Analyzes instruction vs constraints via Ollama
      │
      ▼
[Structured Validation] ──> Validates schema with Pydantic (Retries if malformed)
      │
      ├──> [Is Tier 1 Action?] ──> [Execute Tool] ──> [Commit DB] ──> [Format Output]
      │
      └──> [Is Tier 2 Action?] ──> [Create Approval Record] ──> [Notify Founder in UI]
```

### 4.2 Tri-Tier Autonomy Enforcement
1. **Tier 1 (Internal Autonomous):** Summarizing logs, breaking ideas into draft task proposals, formatting research drafts, reading memory. Runs synchronously without approval.
2. **Tier 2 (Approval Required):** Sending cold outreach emails, LinkedIn messages, dispatching external webhook events, modifying production data. **Backend wrapper unconditionally pauses execution** until the database record in `approvals` is updated to `approved`.
3. **Tier 3 (Strictly Blocked):** Bank account transactions, contract signatures, accepting legal terms, scheduling live meetings on the founder's behalf. **No code paths or tools exist in the system for Tier 3 actions.**

---

## 5. Security & Privacy Architecture

- **Local Airgap By Default:** In Phase 1, business intelligence never leaves the local machine. Inference happens via `http://localhost:11434` (Ollama).
- **Secrets Management:** JWT secrets, database credentials, and external API keys are loaded strictly from `.env` (excluded via `.gitignore`).
- **Prompt Injection Defense:** External lead data or scraped HTML is sanitized and marked explicitly as `UNTRUSTED_EXTERNAL_DATA` in prompts, forbidding tool-triggering syntax.
- **Fail-Safe Operation:** If the local model or database becomes unreachable, the backend aborts cleanly and emits an explicit HTTP 503 error; it never hallucinates success states.
