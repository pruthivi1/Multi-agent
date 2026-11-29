# FounderOS — Implementation Plan

**Project:** FounderOS  
**Author & Owner:** Gangi  
**Destination:** `E:\FounderOS`  
**Execution Target:** Phase-Wise Incremental Delivery  

---

## Roadmap Overview

```
+---------------------------------------------------------------------------------------+
|  Phase 1: Local Core MVP (Foundational Chat, Tasks, Persistence, Auth)                |
|  Duration: Weeks 1 - 4 | Focus: Reliable loop from Instruction -> Tasks -> Database   |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            v
+---------------------------------------------------------------------------------------+
|  Phase 2: Founder Workspace & Operations (Decision Register, Staff Register, Memory)  |
|  Duration: Weeks 5 - 8 | Focus: Operational memory and contractor delegation          |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            v
+---------------------------------------------------------------------------------------+
|  Phase 3: Lead Engine & CRM Pipeline (Marketing Automation, Prospecting, Outreach)   |
|  Duration: Weeks 9 - 13 | Focus: Solving founder's marketing weakness, generating leads|
+-------------------------------------------+-------------------------------------------+
                                            |
                                            v
+---------------------------------------------------------------------------------------+
|  Phase 4: Autonomous Operations Engine (Background Monitoring, Escalation, Telegram)  |
|  Duration: Weeks 14 - 17 | Focus: Business operates when founder is away              |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            v
+---------------------------------------------------------------------------------------+
|  Phase 5: Desktop Packaging (Tauri 2 Windows Native Client)                           |
|  Duration: Weeks 18 - 20 | Focus: High performance native desktop experience         |
+-------------------------------------------+-------------------------------------------+
                                            |
                                            v
+---------------------------------------------------------------------------------------+
|  Phase 6: Multi-Tenant SaaS Transformation (Cloud Hosting, Subscription Billing)      |
|  Duration: Post-Validation | Focus: Scaling into commercial product for other founders|
+---------------------------------------------------------------------------------------+
```

---

## Detailed Phase Breakdown

### Phase 1: Local Core MVP
*Goal: Prove that natural language business instructions are converted into structured, validated tasks that persist across application restarts.*

- **Sprint 1.1: Project Scaffolding & Database Setup**
  - Initialize repository structure in `E:\FounderOS`.
  - Configure `docker-compose.yml` for MySQL 8.x with persistent local volume.
  - Setup Python 3.11+ virtual environment with FastAPI, SQLAlchemy, Alembic, Pydantic v2.
  - Setup initial Alembic migration creating `users`, `workspaces`, `conversations`, `messages`, `tasks`, and `audit_log`.
  - Create seed script for default founder account and workspace.

- **Sprint 1.2: Authentication & Model Provider Layer**
  - Implement JWT authentication (bcrypt password hashing, access & refresh token endpoints).
  - Build Auth middleware protecting all API routes.
  - Implement `ModelProvider` abstract base class.
  - Build `OllamaProvider` connecting to `http://localhost:11434` with structured JSON output enforcement.
  - Create health check endpoint `/api/v1/health` checking database and Ollama availability.

- **Sprint 1.3: LangGraph Task Decomposition Workflow**
  - Design LangGraph state machine (`PlannerGraph`):
    - Node 1: `ExtractContext` (reads business rules and workspace preferences).
    - Node 2: `DecomposeInstruction` (prompts Ollama to break input into atomic tasks with priorities).
    - Node 3: `ValidateStructure` (validates against Pydantic `TaskProposalBatch` schema).
  - Implement SSE endpoint `POST /api/v1/chat/message` streaming tokens and emitting final JSON payload.

- **Sprint 1.4: Frontend Foundation & Task Interface**
  - Initialize React + Vite project with Tailwind CSS, Lucide icons, and Axios.
  - Build clean authentication view (Login screen).
  - Build two-column layout:
    - Left column: Streaming Chat interface with token-by-token rendering.
    - Right column: Task Proposal drawer displaying proposed deliverables with confirm/edit buttons.
  - Build `/tasks` page: List view and status toggle (`pending` -> `in_progress` -> `completed`).

- **Sprint 1.5: Verification & Acceptance Testing**
  - Execute Phase 1 acceptance checklist:
    - System starts via `docker-compose up` + `uvicorn`.
    - Natural language prompt ("Prepare a 2-week MVP plan for Client X") yields structured tasks.
    - Confirming saves tasks to MySQL.
    - Full system restart preserves conversation and tasks.

---

### Phase 2: Founder Workspace & Operational Memory
*Goal: Establish durable operational context, staff registration, and immutable decision logging.*

- **Sprint 2.1: Decision Register**
  - Create `decisions` table migration and model.
  - Build API endpoints `/api/v1/decisions` (Create, List, Search).
  - Implement AI decision extraction node: when founder confirms a strategic choice, store question, options considered, chosen path, and rationale.

- **Sprint 2.2: Structured Memory Engine**
  - Create `memory_records` table migration.
  - Implement `MemoryService`: relational retrieval injecting high-priority business facts into model context.
  - Build Memory Management UI allowing founder to inspect, edit, or purge remembered facts.

- **Sprint 2.3: Staff & Contractor Register**
  - Create `staff` and `staff_tasks` table migrations.
  - Build Staff management API `/api/v1/staff`.
  - Extend task assignment logic: tasks can be assigned to `founder` or designated `staff_id`.
  - Build Staff dashboard in UI displaying contractor load and active tasks.

- **Sprint 2.4: Approval Center & Audit Ledger**
  - Create `approvals` table migration.
  - Implement approval gating middleware for Tier 2 actions.
  - Build Approval Center view in frontend with single-click Approve / Reject controls.

---

### Phase 3: Lead Engine & CRM Pipeline (Marketing Engine)
*Goal: Overcome the founder's marketing weakness by automating prospecting, enrichment, and outreach drafting.*

- **Sprint 3.1: Lead Pipeline & CRM Models**
  - Create `leads` and `clients` table migrations.
  - Build CRM REST API endpoints `/api/v1/leads`.
  - Build Kanban Pipeline UI in React (`Researched` -> `Contacted` -> `Warm` -> `Meeting` -> `Closed`).

- **Sprint 3.2: Automated Prospecting & Lead Enrichment**
  - Integrate Apollo.io / Hunter.io API clients inside backend service layer.
  - Implement lead scoring algorithm based on company size, open developer job postings, and tech stack signals.
  - Build `/api/v1/leads/research` triggering background lead discovery runs.

- **Sprint 3.3: Outreach Drafting & Approval Gating**
  - Implement AI outreach drafting node: generates highly customized email/LinkedIn copy referencing specific prospect pain points.
  - Integrate Gmail API (OAuth2) for email transmission.
  - Enforce Tier 2 Approval Gate: **zero messages sent without explicit founder approval in the Approval Center**.

- **Sprint 3.4: Warm Lead Handoff Briefs**
  - When lead status transitions to `warm`, AI automatically compiles a one-page "Handoff Brief":
    - Prospect background, company size, verified budget signals, pain points, recommended talking points.
  - Trigger instant founder notification so founder steps in to close the deal.

---

### Phase 4: Autonomous Operations Engine
*Goal: Maintain business momentum when the founder is offline.*

- **Sprint 4.1: Background Scheduler & Watchdog**
  - Setup Celery / ARQ background task runner.
  - Implement daily watchdog checking for:
    - Overdue staff deliverables.
    - Stale leads without follow-up (> 5 days).
    - Blocker flags reported in staff updates.

- **Sprint 4.2: Founder Notification Engine**
  - Integrate Telegram Bot API for real-time mobile push alerts.
  - Create urgent escalation triggers: warm inbound response or critical delivery blocker.

- **Sprint 4.3: Weekly "State of the Business" Digest**
  - Implement automated Monday morning digest generator:
    - Leads added, warm conversations active, tasks completed, staff efficiency, pending decisions.
  - Deliver digest via Email (SMTP) and display on UI dashboard.

---

### Phase 5: Desktop Packaging (Tauri 2)
*Goal: Deliver a native Windows desktop client with zero browser dependencies.*

- **Sprint 5.1: Tauri 2 Shell Integration**
  - Initialize Tauri 2 project wrapping the React build.
  - Package local FastAPI backend lifecycle with desktop app startup/shutdown.
  - Integrate Windows native notifications and system tray minimization.

---

### Phase 6: Multi-Tenant SaaS Transformation
*Goal: Package FounderOS as a commercial product for other solo founders.*

- **Sprint 6.1: Tenant Isolation & Cloud Infrastructure**
  - Implement tenant isolation middleware ensuring all queries enforce `workspace_id == current_user.workspace_id`.
  - Setup containerized cloud deployment (AWS / DigitalOcean / Railway).
  - Integrate Stripe subscription billing (controlled by founder).
  - Build public-facing landing page and onboarding registration flow.
