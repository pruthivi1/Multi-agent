# FounderOS — Problem Statement
## AI Co-Founder Platform for Solo Founders

---

**Document Version:** 3.0
**Date:** 18 November 2026
**Status:** Final — Ready for Development
**Author:** Gangi (Sole Founder)
**Working Codename:** FounderOS *(final product name TBD)*
**Equity:** 100% — Gangi. No dilution under any circumstance.

---

## Table of Contents

1. [Founder Context & Background](#1-founder-context--background)
2. [Executive Summary](#2-executive-summary)
3. [Business Model — Two Stages](#3-business-model--two-stages)
4. [Problem Statement](#4-problem-statement)
5. [Problem Areas & Pain Points](#5-problem-areas--pain-points)
6. [Product Vision](#6-product-vision)
7. [Goals & Objectives](#7-goals--objectives)
8. [Non-Goals & Explicit Boundaries](#8-non-goals--explicit-boundaries)
9. [Target Users & Use Cases](#9-target-users--use-cases)
10. [What FounderOS Must Do (Capabilities)](#10-what-founderos-must-do-capabilities)
11. [First Milestone — Minimum Viable Product](#11-first-milestone--minimum-viable-product)
12. [Functional Requirements](#12-functional-requirements)
13. [Non-Functional Requirements](#13-non-functional-requirements)
14. [Authentication & Identity Model](#14-authentication--identity-model)
15. [Memory Architecture](#15-memory-architecture)
16. [Autonomy, Permissions & Safety Model](#16-autonomy-permissions--safety-model)
17. [Proposed Technical Approach](#17-proposed-technical-approach)
18. [Data Schema](#18-data-schema)
19. [API Contract](#19-api-contract)
20. [Streaming & Real-Time Communication](#20-streaming--real-time-communication)
21. [Testing Strategy](#21-testing-strategy)
22. [Backup & Data Recovery](#22-backup--data-recovery)
23. [Constraints & Assumptions](#23-constraints--assumptions)
24. [Risks & Mitigations](#24-risks--mitigations)
25. [Success Metrics & Acceptance Criteria](#25-success-metrics--acceptance-criteria)
26. [Delivery Phases](#26-delivery-phases)
27. [Scaling to SaaS — Stage 2 Considerations](#27-scaling-to-saas--stage-2-considerations)
28. [Open Questions](#28-open-questions)
29. [Final Problem Definition](#29-final-problem-definition)
- [Appendix A — Technology Stack](#appendix-a--technology-stack)
- [Appendix B — Lead Generation Strategy (Software Niche)](#appendix-b--lead-generation-strategy-software-niche)
- [Appendix C — Terminology](#appendix-c--terminology)

---

## 1. Founder Context & Background

The founder is an experienced builder who has co-founded two ventures:

- **ZustNext** — a company the founder is now exiting
- **Roogis AI** — an LMS (Learning Management System) project, also being exited

Both exits are intentional. The founder is not shutting down due to failure — he is redirecting his energy toward building something he fully owns and controls.

**What the founder brings:**
- Strong technical foundation (JavaScript, React, SQL/MySQL, Docker, Git, VS Code)
- Building Python, FastAPI, and AI orchestration skills
- Demonstrated ability to close deals when given a warm opportunity
- Experience shipping real products with real users

**What the founder lacks (and what FounderOS must solve):**
- Marketing — consistently generating leads without manual outreach effort
- Bandwidth — cannot dedicate 100% time; has parallel work
- An operating partner — no human co-founder, no team to delegate operations to

**The founder's constraint above all else:**
> He will not give up a single percent of equity. FounderOS is built to remove the need for a co-founder — not to introduce one.

---

## 2. Executive Summary

FounderOS is a local-first AI operating platform built for solo founders who want to run a real business without a co-founder, without an operations team, and without giving up equity.

It is not a chatbot. It is not a task manager. It is not a CRM. It is all of these things working together — plus a marketing engine — driven by an AI that understands the founder's business, maintains that understanding across sessions, and operates the business in the founder's absence within clearly defined permission boundaries.

**What FounderOS does:**
- Finds and qualifies leads in the software services niche automatically
- Drafts outreach messages and waits for founder approval before sending
- Hands warm leads to the founder with a full brief so he can close
- Manages developers, designers, and other staff — assigning tasks, tracking progress, escalating real blockers
- Maintains persistent business memory — context, decisions, client history, staff performance
- Runs operations when the founder is unavailable — except meetings and payments, which are always human-controlled
- Challenges weak assumptions, surfaces risks, and tells the founder what is actually happening

**Business model:**
- **Stage 1:** Founder uses FounderOS on his own laptop to run his software company. Proves it works in the real world.
- **Stage 2:** FounderOS is packaged and sold as a SaaS product to other solo founders.

**Technology:** React frontend, Python/FastAPI backend, LangGraph AI workflows, Ollama local model (Qwen3 4B starting candidate), MySQL database, Docker Compose infrastructure.

The first release is local-first and single-founder. Multi-tenancy and cloud hosting are Stage 2 concerns, but the architecture must be clean enough to support them without a full rewrite.

---

## 3. Business Model — Two Stages

### Stage 1 — Personal Use (Current)

| Item | Detail |
|---|---|
| **User** | Gangi (founder only) |
| **Deployment** | Local laptop (Windows, RTX 5050, 32GB RAM) |
| **Purpose** | Run his own software services company |
| **Revenue model** | Software services sold to clients FounderOS helps acquire |
| **Goal** | Prove the product works in the real world on real clients |
| **Timeline** | Now → first few clients signed |

**How revenue flows in Stage 1:**
1. FounderOS researches and finds potential software clients
2. FounderOS drafts outreach → founder approves → sent
3. Lead responds → FounderOS prepares a brief
4. Founder talks to the lead and closes the deal
5. FounderOS creates onboarding tasks and assigns to developers
6. Developers build the software
7. FounderOS tracks delivery, flags risks, produces status updates
8. Client pays → founder handles payment manually
9. Repeat

### Stage 2 — SaaS Product

| Item | Detail |
|---|---|
| **Users** | Other solo founders (same profile as Gangi) |
| **Deployment** | Cloud-hosted, multi-tenant SaaS |
| **Purpose** | Sell FounderOS as a subscription product |
| **Target buyer** | Solo founder, weak at marketing, needs an operating partner |
| **Revenue model** | Monthly subscription (tiered by usage or features) |
| **Goal** | Grow FounderOS into a standalone product business |
| **Timeline** | After Stage 1 is validated and first clients onboarded |

**Why Stage 2 is possible:**
- The founder already has the domain expertise because he lived the problem
- The product is validated on real business before selling to others
- Marketing FounderOS to other founders is exactly the kind of outreach FounderOS itself can do
- No outside investors needed — revenue from Stage 1 funds Stage 2

**What Stage 2 requires (not built yet, but architecture must support it):**
- Multi-tenant data isolation (each founder has their own workspace, fully separated)
- Cloud deployment (not just local Docker)
- Subscription billing (Stripe or similar — handled by founder, not by AI)
- User onboarding flow
- SaaS-grade reliability and uptime

> **Important:** Stage 2 considerations must NOT delay or over-engineer Stage 1. Build Stage 1 clean and modular. Migrate to multi-tenant when Stage 2 begins.

---

## 4. Problem Statement

### The Core Problem

Solo founders lack an affordable, persistent operating partner that can:
- Generate leads without the founder doing manual outreach
- Maintain business context reliably across sessions
- Convert ambiguous goals into prioritised, assigned, tracked work
- Manage staff and contractors without constant founder supervision
- Record decisions with their rationale for future reference
- Operate the business when the founder is unavailable

Existing tools solve pieces of this problem in isolation. Chat tools generate answers but forget context. Project management tools track tasks but need a human to create them. CRMs track clients but need a human to research leads. Automation tools execute predefined workflows but cannot reason about new situations.

The founder must manually connect all these systems, repeatedly re-explain context, and personally coordinate every moving part. This is not sustainable for a single person trying to run and grow a company.

### The Specific Problem for This Founder

The founder is strong at closing deals but weak at generating them. He cannot spend hours on LinkedIn, cold email campaigns, and lead research — that time comes at the expense of delivering work, building the product, and managing staff. Without a consistent lead pipeline, the business cannot grow. Without growth, there is no Stage 2.

Additionally, when the founder steps away (for other commitments, rest, or personal reasons), the business effectively pauses. Staff go without direction. Clients go without updates. Leads go cold. There is no one to hold things together.

### The Question This Product Answers

> *How do we build a secure, affordable AI operating partner for a solo founder that generates leads in the software niche, manages staff and operations in the founder's absence, maintains full business memory across sessions, and performs only those actions that fall within clearly defined approval boundaries — without taking equity, without requiring management, and without putting the founder's business at risk?*

---

## 5. Problem Areas & Pain Points

**5.1 — No consistent lead pipeline**
The founder is weak at marketing. Without an automated system finding and qualifying leads, the business depends entirely on the founder's time and initiative. Cold outreach is time-consuming, demoralising without results, and easy to deprioritise when delivery work is urgent.

**5.2 — Fragmented business context**
Goals, client information, staff assignments, decisions, and business strategy are spread across chat apps, notes, emails, and memory. Every new session requires the founder to reconstruct the same context from scratch. This wastes time and increases the chance of inconsistency.

**5.3 — Gap between ideas and execution**
A founder may decide to target a new market, pivot a service offering, or launch a campaign — but without a system to break that into tasks and assign them, the idea lives only in conversation. Advice and plans are not the same as completed work.

**5.4 — Staff without direction**
When the founder is unavailable, developers and contractors either stop work, make decisions without authority, or waste time waiting for instructions. There is no system to maintain work momentum without the founder's presence.

**5.5 — No decision history**
Significant choices — which client to prioritise, which technology stack to recommend, which feature to build first — are made in conversations and forgotten. There is no record of the options considered, the reasoning used, or the conditions that might justify revisiting a decision.

**5.6 — Limited follow-through**
Without reminders, review cycles, and visibility into what is blocked or overdue, work drifts. The founder relies on personal memory to follow up on client proposals, staff deliverables, and open decisions. This leads to missed opportunities and delivery failures.

**5.7 — Uncontrolled autonomy risk**
Giving an AI broad access to email, files, client accounts, or external services without approval gates creates serious risk — unauthorised communication, accidental data exposure, irreversible actions, and loss of client trust. Autonomy must be graduated and enforced at the code level, not just in the prompt.

**5.8 — Cost and infrastructure constraints**
A solo founder starting from scratch cannot pay for premium AI API costs, cloud GPU instances, or enterprise SaaS subscriptions at scale. The system must be useful at low cost during Stage 1, using local inference where possible.

**5.9 — Trust and accuracy**
AI tools can generate confident but incorrect recommendations, fabricated sources, or unrealistic plans. The system must clearly distinguish facts from assumptions, show uncertainty where appropriate, and make it easy for the founder to correct anything stored as business memory.

---

## 6. Product Vision

FounderOS is a disciplined, honest AI operating partner that runs the parts of the business the founder cannot — without taking equity, without needing management, and without making autonomous moves that could cause harm.

It feels like a chief-of-staff and execution partner — not a chatbot. It tells the founder what is actually happening, not what the founder wants to hear. It challenges weak assumptions. It flags problems early. It prepares the founder to close every opportunity rather than letting leads go cold.

When the founder is away, the business continues. When the founder returns, everything is organised, summarised, and ready for decisions.

**The product is a tool for one goal: the founder builds a real company, keeps 100% of it, and spends his time on the work that only he can do.**

---

## 7. Goals & Objectives

**Primary:**
- Generate a consistent, qualified lead pipeline in the software services niche without founder doing manual outreach
- Maintain full operational continuity when the founder is unavailable
- Persist all business context, decisions, client history, and staff data across sessions
- Convert natural-language instructions into prioritised, assigned, tracked tasks
- Manage staff and contractor work — assign, track, escalate only real blockers
- Prepare the founder for every client conversation with a complete brief

**Secondary:**
- Provide a weekly business health summary (leads, tasks, staff, revenue pipeline, open decisions)
- Track product roadmap and client feedback
- Challenge weak assumptions before they become expensive mistakes
- Record every significant decision with rationale for future reference
- Maintain an audit trail of every AI-initiated or founder-approved action

**Success is NOT measured by:**
- Number of conversations
- Number of AI messages or tokens
- Number of agents or workflows triggered
- Amount of automation applied

**Success IS measured by:**
- Qualified leads handed to founder per week
- Lead-to-meeting conversion rate
- Deals closed (revenue)
- Staff task completion rate
- Founder time spent on operational coordination (target: low)

---

## 8. Non-Goals & Explicit Boundaries

The following are explicitly out of scope and will never be automated, even in later phases unless a specific new document overrides this:

- **Payments and financial transactions** — always human-controlled
- **Attending or representing the founder in meetings** — always human-controlled
- **Signing contracts or making legal commitments** — always human-controlled
- **Sending any external communication without founder approval** — approval gate is mandatory
- **Sharing equity, revenue, or ownership records with any third party**
- **Giving unrestricted access to the founder's computer, terminal, or personal accounts**
- **Making hiring or termination decisions autonomously**
- **Publishing public content without approval**
- **Training a foundation model from scratch**
- **Guaranteeing that model output is correct** — important factual claims always require verification

---

## 9. Target Users & Use Cases

### Stage 1 Target User
**Gangi** — solo founder, exiting two ventures, building a software services company from scratch. Strong closer, weak marketer, limited bandwidth, wants to retain 100% equity.

### Stage 2 Target User (Future)
**Other solo founders** who:
- Are building or running a business alone (or nearly alone)
- Have no dependable human co-founder
- Struggle with marketing, operations, or both
- Want AI assistance without giving up control or equity
- Are comfortable with technology but not necessarily developers

### Primary Use Cases

**Use Case A — Lead to close:**
FounderOS researches companies that need software built, enriches the contact data, drafts a personalised outreach message, waits for founder approval, sends, tracks responses, follows up on no-replies, and when a lead responds positively, hands the founder a brief: who they are, what they need, their budget signals, and suggested talking points. The founder calls, the founder closes.

**Use Case B — Instruction to execution:**
The founder says *"Set up the new client onboarding for BuildCo — they need a 3-month delivery plan."* FounderOS breaks this into tasks, assigns them to the appropriate developers, sets priorities and due dates, and tracks progress. The founder is notified only when something is genuinely blocked.

**Use Case C — Staff management in founder's absence:**
The founder is unavailable for two days. FounderOS monitors task progress, sends reminders to staff who are overdue, flags one task that is at risk of missing its deadline, and queues a decision for the founder on return. No work stops. No one is left without direction.

**Use Case D — Decision support:**
The founder asks *"Should we take on this new client or focus on finishing the current delivery?"* FounderOS compares the options, identifies risks and opportunity costs, estimates resource requirements from current staff load, and recommends the lower-risk path with reasoning. The founder decides.

**Use Case E — Weekly operating review:**
Every Monday, FounderOS produces a digest: leads in pipeline, follow-ups due, deals at risk, staff performance this week, overdue tasks, decisions awaiting founder input, and upcoming milestones. The founder reviews and acts on what matters.

**Use Case F — Business memory:**
The founder records *"Our pricing for MVP projects is ₹3L–₹8L depending on complexity."* FounderOS stores this. In a later session, when preparing a proposal for a new lead, it retrieves this constraint automatically and uses it to scope the recommendation.

**Use Case G — Product roadmap:**
As the business grows and FounderOS becomes a product, the founder manages the FounderOS roadmap inside FounderOS itself — tracking features, client feedback, bugs, and release priorities. The product eats its own dog food.

---

## 10. What FounderOS Must Do (Capabilities)

### 10.1 — Marketing & Lead Generation *(Highest Priority)*

FounderOS must solve the founder's weakest area. This is not optional.

**Research:**
- Identify companies in the target market (businesses needing software built or automated)
- Find decision-makers (Founder, CEO, CTO, Operations Head)
- Enrich contact data: LinkedIn URL, email, company size, tech signals, budget signals
- Score leads by qualification (need, budget signal, accessibility, timing)

**Where to find leads:**
- LinkedIn (search by title, company size, location, industry)
- Job boards (companies posting developer jobs = active software need)
- Clutch, GoodFirms, Upwork (businesses actively seeking software services)
- Reddit, IndieHackers (founders asking "how do I build X?")

**Outreach:**
- Draft personalised cold email and LinkedIn message for each lead
- Present draft to founder for approval before sending
- Send on approval, track delivery and open/response status
- Follow up automatically on no-reply (approval-gated)
- Track and log every touchpoint

**Handoff:**
- When a lead responds positively, generate a handoff brief for the founder:
  - Company overview
  - Contact name, role, background
  - What they likely need and why
  - Budget signals
  - Suggested talking points and questions
  - Full interaction history
- Notify founder immediately with the brief

### 10.2 — Client Pipeline Management

- Maintain a CRM-style pipeline: `Lead → Contacted → Responded → Warm → Meeting Scheduled → Proposal Sent → Negotiating → Closed Won / Closed Lost`
- Track all interactions, commitments, and next actions per client
- Alert founder when a deal has gone cold (no activity for X days)
- Alert when a follow-up is overdue
- After a deal closes, automatically generate a client onboarding task list
- Maintain client record after close: project status, delivery milestones, communication history

### 10.3 — Staff & Contractor Management

- Maintain a register of all staff and contractors: name, role, skills, rate, active assignments, performance notes, contact
- When the founder closes a deal or creates a project, FounderOS breaks it into tasks and assigns to the right person based on skills and current load
- Track task status (not started / in progress / blocked / completed)
- Send task reminders to overdue staff (approval-gated or configurable by founder)
- Produce weekly staff performance summaries
- Escalate to founder only when genuinely blocked — do not interrupt for routine progress
- Log staff performance notes over time

### 10.4 — Business Analysis & Intelligence

- Track key business metrics: revenue pipeline value, active clients, tasks completed vs overdue, lead conversion rate, staff utilisation
- Produce a weekly "State of the Business" summary
- Run competitor research on request
- Identify risks: delivery at risk, cash flow signals, overdue tasks, stalled leads
- Challenge the founder's assumptions — if an idea has weak evidence or high risk, state it clearly
- When the founder proposes a new initiative, estimate the time and resource cost based on current staff load

### 10.5 — Decision Register

- When the founder makes a significant decision, record it: question, options considered, rationale, risks acknowledged, chosen option, date, expected outcome
- Surface relevant past decisions when a similar question comes up in a future session
- Prevent the founder from making the same mistake twice
- Decisions are stored separately from unaccepted AI recommendations

### 10.6 — Founder Memory

- Maintain persistent business context: company description, target market, pricing, constraints, strategic priorities, tech preferences
- Maintain client memory: profile, interaction history, commitments, preferences
- Maintain staff memory: skills, performance, availability, working style
- All memory is founder-approved before being stored
- Founder can inspect, correct, or delete any memory record at any time
- Memory is injected into relevant AI context automatically — the founder never re-explains the same thing twice

### 10.7 — Autonomous Operations (When Founder is Away)

- Monitor task boards, client pipeline, staff activity
- Send scheduled digests to founder (WhatsApp/email — approval-gated configuration)
- Handle Tier 1 decisions within defined policy (see Section 16)
- Queue everything requiring founder input — clearly labelled with priority and context
- When founder returns, present a prioritised action list: what needs an immediate decision, what can wait, what was handled automatically
- Never execute Tier 2 or Tier 3 actions without approval, even when the founder is unavailable

### 10.8 — Founder Chat Interface

- Natural language input from the founder
- AI understands the full business context from memory
- Returns structured outputs where relevant (task lists, lead briefs, decision options)
- Streams responses in real time (no waiting for a full response before display)
- Previous conversations are saved and searchable

### 10.9 — Approval Centre

- Lists all actions awaiting founder approval
- For each: proposed action, target, expected effect, risk level, options (approve/reject/modify)
- Approval is specific to the exact proposed action — if any detail changes, re-approval is required
- Approvals are recorded with timestamp, action, and execution result

### 10.10 — Audit & Activity History

- Every AI-initiated action, founder approval, task change, and system event is logged
- Log includes: who/what initiated it, when, what was affected, what the result was, whether approval was obtained
- Founder can query the audit log at any time
- Audit log is append-only — no entry is ever deleted

### 10.11 — Settings & Configuration

- Configure model (Ollama model name)
- Set maximum AI workflow steps per request
- Configure tool permissions (which tools the AI can use)
- Set outreach policies (auto-follow-up after X days, max emails per day)
- Set notification preferences (digest frequency, delivery channel)
- Data retention and backup schedule
- Monthly cost ceiling for any cloud services

---

## 11. First Milestone — Minimum Viable Product

The MVP is deliberately narrow. It proves that one complete workflow works end to end before any marketing, staff management, or autonomous operation features are added.

**The MVP proves:**
> A founder can type a business instruction, receive a structured task list from the AI, confirm it, and retrieve those tasks in a future session after a full application restart.

**Required end-to-end workflow:**
1. Founder opens the web application and logs in with email and password
2. Founder types a business instruction in the chat interface
3. AI response streams in real time (Server-Sent Events)
4. AI returns a structured analysis and a proposed task list with priorities and reasoning
5. Founder reviews the proposed tasks in the UI
6. Founder confirms task creation
7. Backend validates the structured response and saves tasks to MySQL
8. Founder opens the Tasks page — tasks are listed
9. Founder updates a task status — change persists immediately
10. Application is fully restarted — tasks and conversation are still present and correct

**MVP scope:**
- Authentication (login, JWT session)
- Founder workspace (single workspace)
- Chat with streaming response
- Structured task proposal and confirmation
- Task list view, update, and completion
- Conversation and message persistence
- Basic audit log (task changes)

**Out of scope for MVP:**
- Lead generation, outreach, CRM
- Staff management
- Decision register
- Memory editing UI
- Approval centre UI
- Weekly digest
- Business analytics dashboard
- Autonomous operations
- Desktop packaging
- Multi-tenancy

---

## 12. Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | The system shall allow the founder to create and access a single-founder workspace |
| FR-02 | The system shall authenticate the founder with email and password using JWT and bcrypt |
| FR-03 | All routes and data shall be protected — no anonymous access to any business data |
| FR-04 | The system shall accept natural-language instructions through a web chat interface |
| FR-05 | The backend shall call a configured local Ollama model through a provider abstraction layer |
| FR-06 | AI responses shall stream to the frontend in real time using Server-Sent Events (SSE) |
| FR-07 | The AI workflow shall return validated structured output for task proposals and decision suggestions |
| FR-08 | The founder shall be able to review and confirm proposed task creation before tasks are saved |
| FR-09 | Confirmed tasks shall be stored in MySQL and remain available after full application restart |
| FR-10 | The founder shall be able to list, retrieve, update, and complete tasks |
| FR-11 | Conversations and messages shall be persisted and associated with the workspace |
| FR-12 | The system shall store accepted decisions separately from unaccepted AI recommendations |
| FR-13 | The founder shall be able to inspect, correct, and delete stored memory records |
| FR-14 | The system shall maintain an audit record for task changes, approvals, and tool actions |
| FR-15 | The system shall show a clear error when the model or database is unavailable — it shall never silently claim success |
| FR-16 | The system shall enforce configured limits on agent steps, request volume, and tool access |
| FR-17 | Any Tier 2 action shall be blocked until a founder approval is recorded with timestamp and action detail |
| FR-18 | The system shall maintain a lead pipeline with status tracking from research through to closed or lost |
| FR-19 | The system shall draft outreach messages and require founder approval before sending any external communication |
| FR-20 | The system shall generate a handoff brief for the founder when a lead qualifies as warm |
| FR-21 | The system shall maintain a staff register with roles, skills, assignments, and performance notes |
| FR-22 | The system shall assign tasks to staff and track completion status |
| FR-23 | The system shall escalate staff blockers to the founder without interrupting for routine progress updates |
| FR-24 | The system shall generate a weekly business summary covering leads, tasks, staff, pipeline, and open decisions |
| FR-25 | The web application shall be fully usable on a standard Windows desktop browser |

---

## 13. Non-Functional Requirements

**Security**
- Apply least privilege to all services and database users
- Validate all inputs with Pydantic — no raw user input ever reaches the model or database without validation
- Protect all secrets in environment configuration files — never commit secrets to version control
- Never provide the AI model with unrestricted terminal or filesystem access
- Treat web pages, uploaded files, emails, and tool outputs as untrusted data — they must not override system policy or grant permissions
- Keep secrets out of model context wherever possible

**Privacy & Data Control**
- All business data lives on the founder's local machine in Stage 1 — no telemetry, no cloud sync unless explicitly enabled by the founder
- Clearly disclose any external model call or cloud data transfer if introduced in later phases
- Provide export, correction, and deletion controls for all stored memory and workspace data
- In Stage 2, each tenant's data must be completely isolated — no cross-tenant data access is ever acceptable

**Reliability**
- Database writes must be transactional where appropriate — a failed model call must never create a false success state
- The application must recover cleanly after a backend restart, model restart, or database restart
- Invalid AI output must be rejected or safely handled — it must never be stored as trusted data

**Performance**
- The chat interface must stream tokens as they arrive — no blocking wait for a full response
- Long-running AI workflows must show a progress or pending state
- Local inference speed depends on model size, quantisation, and hardware — the UI must handle varying latency gracefully

**Maintainability**
- Modular monolith structure — clear separation between API layer, orchestration layer, model provider, memory service, database service, and permission service
- No premature microservices — the system must be fully understandable by one developer
- All database changes must be managed through Alembic migrations — no manual schema changes

**Portability**
- Model and database configuration externalised to environment files
- Fully runnable on Windows with Docker Compose and a local Ollama installation
- Architecture must support future migration to multi-tenant cloud deployment without a full rewrite

**Cost Control**
- Stage 1 infrastructure cost target: below ₹5,000/month
- Prefer local inference — Ollama only in Stage 1
- Any cloud or paid inference usage introduced later must have configurable quotas and visible cost estimates
- Never use always-on cloud GPU instances in Stage 1

**Usability**
- The founder must always be able to see what the AI has proposed, what it has actually done, what is waiting for approval, and what is uncertain
- Error messages must be actionable — tell the founder what failed and what to do about it, not just that something went wrong

---

## 14. Authentication & Identity Model

### Stage 1 (Local — Single Founder)

| Component | Implementation |
|---|---|
| **Login** | Email + password form |
| **Password storage** | bcrypt hash in MySQL `users` table |
| **Session tokens** | JWT — short-lived access token (15 min) + long-lived refresh token (7 days) |
| **Token storage** | Access token in memory (not localStorage); refresh token in httpOnly cookie |
| **Route protection** | All FastAPI routes require valid JWT — no anonymous access |
| **Secret storage** | JWT secret in `.env` file — never committed to version control |
| **Logout** | Refresh token invalidated server-side |

### Stage 2 Additions (Future)

- TOTP-based 2FA (Google Authenticator compatible)
- Tenant isolation at database and application layer
- Role-based access within a workspace (founder, staff, viewer)
- Magic link login for desktop convenience
- No third-party OAuth in Stage 1

---

## 15. Memory Architecture

### Memory Types & Rules

| Memory Type | What Is Stored | Storage Trigger | Retrieval Method | Founder Control |
|---|---|---|---|---|
| **Business context** | Company goals, vision, target market, pricing, constraints, strategic priorities | Founder explicitly approves | Injected into every AI request automatically | Edit / delete anytime |
| **Client memory** | Client profile, interaction history, commitments, preferences, project status | Auto-extracted from conversation; founder confirms | On client name or company mention in context | View / correct / delete |
| **Staff memory** | Staff roles, skills, performance notes, active assignments, working preferences | Auto-updated from task system; founder can add manually | On staff member mention or task assignment | View / correct / delete |
| **Decision log** | Decision made, options considered, rationale, risks, chosen option, date, expected outcome | Founder confirms decision explicitly | On similar question arising in future session | Read-only — append-only for audit integrity |
| **Lead data** | Company, contact, outreach status, qualification score, interaction history | Auto from lead research; founder can enrich | CRM pipeline view; on lead mention in conversation | Edit / archive / delete |
| **Conversation context** | Messages in current session | Automatic per session | Current session only | Not persisted unless founder promotes to memory |

### Retrieval Strategy

- **Phase 1:** Keyword and relational SQL search — structured queries based on entity type and known identifiers
- **Phase 2+:** Evaluate semantic/vector search if relational retrieval demonstrably fails to surface relevant context
- Vector infrastructure is NOT introduced speculatively — only when real usage shows the need

### Memory Injection Policy

- Business context: always injected (small, controlled)
- Client/staff/lead context: injected only when relevant to the current conversation (resolved by keyword matching)
- Full conversation history: not injected wholesale — summarised if context window is at risk
- Secrets and credentials: never in model context

---

## 16. Autonomy, Permissions & Safety Model

FounderOS uses graduated autonomy. No single "unrestricted agent mode" exists. All permissions are enforced by backend code and tool wrappers — not by prompt instructions.

> **Core rule:** A prompt telling the model to behave safely is NOT a security control.

### Tier 1 — Low-Risk Internal (Auto-permitted, logged)

The AI may perform these actions without founder approval:
- Analyse provided information and draft internal documents
- Propose task lists, plans, research summaries
- Update internal task statuses (within defined policy)
- Generate lead research and enrichment data
- Produce business reports, digests, and dashboards
- Retrieve and display stored memory and conversation history
- Create draft outreach messages (drafting only — not sending)

All Tier 1 actions are logged in the audit trail.

### Tier 2 — Approval-Required (Founder reviews before execution)

The AI must present the exact proposed action and wait for founder approval:
- Sending any external email or message
- LinkedIn outreach (draft shown, founder approves each send)
- Contacting any client, prospect, or third party
- Assigning tasks to staff (can be set to auto-approve for specific staff by founder policy)
- Running any code outside a sandboxed environment
- Publishing any public content
- Accessing any external API or service

Approval must be specific to the exact action, parameters, and recipients. If any material detail changes, re-approval is required. Every approval is recorded with timestamp, action detail, approver, and execution result.

### Tier 3 — Founder-Only (Never automated under any circumstance)

These actions cannot be initiated or executed by FounderOS:
- Payments, money transfers, invoicing, financial commitments
- Attending, scheduling, or representing the founder in meetings
- Signing contracts or making legal commitments
- Equity, ownership, or governance decisions
- Hiring or termination decisions
- Fundraising commitments
- Changes to production systems affecting clients

### Prompt Injection Defence

External content — web pages, uploaded files, emails, tool outputs — must be treated as untrusted data. It must not be allowed to:
- Override system policy
- Grant additional permissions
- Instruct the AI to skip approval gates
- Access or expose credentials or secrets

### Execution Safeguards

- Allowlisted tools only — the AI can only call tools explicitly registered in the backend
- Maximum workflow step limit enforced per request
- Network restrictions on tool execution environment
- File path restrictions — no access outside defined directories
- Timeouts on all external calls
- Kill switch — founder can disable all tool access immediately from settings

---

## 17. Proposed Technical Approach

### Frontend

- **Framework:** React with Vite (JavaScript — not TypeScript in Phase 1 for speed of development)
- **Styling:** Tailwind CSS
- **HTTP client:** Axios
- **Icons:** Lucide React
- **Real-time:** EventSource API for SSE chat streaming
- **Views (Phase 1):** Login, Founder Chat, Tasks
- **Views (Phase 2+):** Dashboard, Leads & CRM, Staff, Memory, Decisions, Approvals, Audit Log, Settings

### Backend

- **Language:** Python
- **Framework:** FastAPI (modular monolith)
- **Validation:** Pydantic v2 (strict structured output validation)
- **ORM:** SQLAlchemy (async where beneficial)
- **Migrations:** Alembic — every schema change managed through migrations, no manual DB edits
- **Auth:** PyJWT + bcrypt
- **Streaming:** FastAPI `StreamingResponse` for SSE

### AI Orchestration

- **Framework:** LangGraph
- **Workflow structure:** Bounded graphs with explicit maximum step counts
- **Tools:** Only explicitly registered, permissioned tools — no open-ended tool access
- **Output:** Pydantic-validated structured output for all task proposals and decisions
- **Provider abstraction:** Model calls go through a provider interface — allows switching from Ollama to any compatible endpoint without application changes
- **Phase 1 workflow:** Analyse instruction → extract relevant context → generate structured task proposal → validate → return to founder

### Model Runtime

- **Local:** Ollama
- **Starting candidate:** Qwen3 4B — to be benchmarked on real founder tasks before committing
- **Benchmark criteria:** Response quality on planning tasks, structured output reliability, speed on RTX 5050 8GB GPU, licence compatibility
- **Provider abstraction:** Must support switching to alternative open-weight inference without code changes

### Database

- **Engine:** MySQL 8.x
- **Management:** Docker Compose for local development
- **Migrations:** Alembic — no manual schema changes permitted
- **Transactions:** Used for multi-step writes where data integrity matters

### Infrastructure

- **Local:** Docker Compose runs MySQL; Ollama runs natively on Windows (GPU passthrough)
- **Secrets:** `.env` files, excluded from version control via `.gitignore`
- **Cloud:** Not used in Stage 1; introduced in Stage 2 only after local workflows are validated

### Desktop (Phase 5)

- **Framework:** Tauri 2
- **Approach:** Thin shell wrapping the local web application — not a reimplementation
- **Restriction:** The desktop shell must NOT introduce unrestricted system access beyond the web application

---

## 18. Data Schema

All database changes must be managed through Alembic migrations. The following is the initial schema design:

```sql
-- Core auth and workspace
users
  id              INT AUTO_INCREMENT PRIMARY KEY
  email           VARCHAR(255) UNIQUE NOT NULL
  password_hash   VARCHAR(255) NOT NULL
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

workspaces
  id              INT AUTO_INCREMENT PRIMARY KEY
  user_id         INT NOT NULL (FK → users.id)
  company_name    VARCHAR(255)
  vision          TEXT
  target_market   TEXT
  constraints     TEXT
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

-- Conversations
conversations
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  title           VARCHAR(500)
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

messages
  id              INT AUTO_INCREMENT PRIMARY KEY
  conversation_id INT NOT NULL (FK → conversations.id)
  role            ENUM('user', 'assistant', 'system')
  content         TEXT NOT NULL
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

-- Tasks
tasks
  id                   INT AUTO_INCREMENT PRIMARY KEY
  workspace_id         INT NOT NULL (FK → workspaces.id)
  title                VARCHAR(500) NOT NULL
  description          TEXT
  priority             ENUM('high', 'medium', 'low') DEFAULT 'medium'
  status               ENUM('pending', 'in_progress', 'blocked', 'completed', 'cancelled')
  assignee_type        ENUM('founder', 'staff')
  assignee_id          INT (nullable — FK → staff.id if assignee_type = 'staff')
  due_date             DATE
  source_conversation  INT (FK → conversations.id)
  created_at           DATETIME DEFAULT CURRENT_TIMESTAMP
  updated_at           DATETIME ON UPDATE CURRENT_TIMESTAMP

-- Decisions
decisions
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  question        TEXT NOT NULL
  options         JSON
  rationale       TEXT
  chosen_option   TEXT
  risks           TEXT
  outcome         TEXT
  status          ENUM('accepted', 'pending', 'rejected')
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

-- Memory
memory_records
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  memory_type     ENUM('business', 'client', 'staff', 'general')
  key_label       VARCHAR(255)
  value           TEXT NOT NULL
  source          VARCHAR(255)
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
  updated_at      DATETIME ON UPDATE CURRENT_TIMESTAMP

-- Leads & CRM
leads
  id                 INT AUTO_INCREMENT PRIMARY KEY
  workspace_id       INT NOT NULL (FK → workspaces.id)
  company_name       VARCHAR(255)
  contact_name       VARCHAR(255)
  contact_email      VARCHAR(255)
  linkedin_url       VARCHAR(500)
  source             VARCHAR(255)
  status             ENUM('researched','contacted','responded','warm','meeting_scheduled',
                          'proposal_sent','negotiating','closed_won','closed_lost')
  qualification_score INT DEFAULT 0
  budget_signal      VARCHAR(255)
  notes              TEXT
  last_contact_at    DATETIME
  next_action        TEXT
  next_action_due    DATE
  created_at         DATETIME DEFAULT CURRENT_TIMESTAMP

clients
  id                 INT AUTO_INCREMENT PRIMARY KEY
  workspace_id       INT NOT NULL (FK → workspaces.id)
  lead_id            INT (FK → leads.id)
  deal_value         DECIMAL(12,2)
  currency           VARCHAR(10) DEFAULT 'INR'
  stage              ENUM('onboarding','active','delivered','paused','churned')
  onboarding_status  VARCHAR(255)
  created_at         DATETIME DEFAULT CURRENT_TIMESTAMP

-- Staff
staff
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  name            VARCHAR(255) NOT NULL
  role            VARCHAR(255)
  skills          JSON
  rate            DECIMAL(10,2)
  rate_type       ENUM('hourly','monthly','per_project')
  currency        VARCHAR(10) DEFAULT 'INR'
  contact_email   VARCHAR(255)
  contact_phone   VARCHAR(50)
  status          ENUM('active','inactive','on_leave')
  notes           TEXT
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP

-- Approvals
approvals
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  action_type     VARCHAR(255) NOT NULL
  action_detail   JSON NOT NULL
  risk_level      ENUM('low','medium','high')
  status          ENUM('pending','approved','rejected','expired')
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
  resolved_at     DATETIME
  resolved_by     INT (FK → users.id)
  execution_result TEXT

-- Audit
audit_log
  id              INT AUTO_INCREMENT PRIMARY KEY
  workspace_id    INT NOT NULL (FK → workspaces.id)
  actor           VARCHAR(255) NOT NULL  -- 'founder', 'ai', or staff name
  action          VARCHAR(500) NOT NULL
  resource_type   VARCHAR(100)
  resource_id     INT
  result          ENUM('success','failure','pending')
  detail          TEXT
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
```

---

## 19. API Contract

**Base URL:** `http://localhost:8000/api/v1`
**Authentication:** `Authorization: Bearer <access_token>` on all routes except `/auth/login`
**Standard error response:** `{ "error": "Human-readable message", "code": "ERROR_CODE" }`
**Standard success response:** `{ "data": { ... }, "message": "Optional message" }`

| Method | Endpoint | Purpose | Auth Required |
|---|---|---|---|
| POST | `/auth/login` | Login with email + password, receive JWT pair | No |
| POST | `/auth/refresh` | Exchange refresh token for new access token | No (uses httpOnly cookie) |
| POST | `/auth/logout` | Invalidate refresh token | Yes |
| GET | `/workspace` | Get current workspace details | Yes |
| PATCH | `/workspace` | Update workspace context | Yes |
| GET | `/conversations` | List all conversations | Yes |
| POST | `/conversations` | Create new conversation | Yes |
| GET | `/conversations/{id}/messages` | Get messages in a conversation | Yes |
| POST | `/chat/message` | Send instruction — returns SSE stream | Yes |
| GET | `/tasks` | List tasks (filter: status, assignee, priority) | Yes |
| POST | `/tasks` | Create task manually | Yes |
| PATCH | `/tasks/{id}` | Update task (status, priority, assignee, due date) | Yes |
| DELETE | `/tasks/{id}` | Cancel/archive task | Yes |
| GET | `/leads` | Get lead pipeline | Yes |
| POST | `/leads` | Add lead manually | Yes |
| PATCH | `/leads/{id}` | Update lead status or data | Yes |
| POST | `/leads/research` | Trigger AI lead research (Tier 1 — returns draft leads) | Yes |
| POST | `/leads/{id}/outreach` | Generate outreach draft for approval | Yes |
| GET | `/clients` | List all clients | Yes |
| GET | `/clients/{id}` | Get client detail | Yes |
| GET | `/staff` | List all staff | Yes |
| POST | `/staff` | Add staff member | Yes |
| PATCH | `/staff/{id}` | Update staff record | Yes |
| GET | `/memory` | List memory records (filter by type) | Yes |
| POST | `/memory` | Add memory record | Yes |
| PATCH | `/memory/{id}` | Correct a memory record | Yes |
| DELETE | `/memory/{id}` | Delete a memory record | Yes |
| GET | `/decisions` | List decision log | Yes |
| POST | `/decisions` | Record a new decision | Yes |
| GET | `/approvals` | List pending approvals | Yes |
| POST | `/approvals/{id}/approve` | Approve a pending action | Yes |
| POST | `/approvals/{id}/reject` | Reject a pending action | Yes |
| GET | `/audit-log` | Full audit history (paginated) | Yes |
| GET | `/dashboard` | Business health summary | Yes |
| GET | `/digest/weekly` | Generate or retrieve weekly business digest | Yes |
| GET | `/settings` | Get system settings | Yes |
| PATCH | `/settings` | Update system settings | Yes |

---

## 20. Streaming & Real-Time Communication

**Technology:** Server-Sent Events (SSE)

**How it works:**
1. Frontend sends a `POST /chat/message` request with the founder's instruction
2. Backend opens an SSE connection (`Content-Type: text/event-stream`)
3. As the AI generates tokens, the backend sends each chunk as an SSE event
4. Frontend renders tokens in real time as they arrive — no waiting for the full response
5. When the AI completes, the backend sends a final event with the full structured output (task proposals, decisions, etc.)
6. Connection closes cleanly

**FastAPI implementation:** `StreamingResponse` with an async generator that yields SSE-formatted chunks from the LangGraph workflow.

**Frontend implementation:** Native `EventSource` API — opens the stream, handles `message` events, updates the chat UI token by token.

**Fallback:** If SSE fails to connect, the frontend shows a clear error — it does NOT fall back to polling.

---

## 21. Testing Strategy

### Unit Tests (Pytest)

Test business logic in isolation, with all external dependencies mocked:
- Auth: token generation, expiry, refresh, bcrypt verification
- Task creation: validation, priority assignment, status transitions
- Lead scoring: qualification score calculation
- Approval gating: Tier 2 actions blocked without approval record
- Memory retrieval: correct records returned for given context
- Structured output validation: Pydantic schema enforcement on AI output

### Integration Tests (Pytest + test MySQL database)

Test API endpoints against a real (test) database:
- Full auth flow: login → access token → protected route → refresh → logout
- Chat flow: instruction → LangGraph workflow (mocked model) → structured output → tasks saved
- Task lifecycle: create → update → complete → audit log entry created
- Lead pipeline: research draft → approval → send (mocked) → status update
- Approval gate: Tier 2 action attempted → blocked → approval recorded → executed

### Manual Acceptance Tests (Phase 1 Checklist)

The following must pass before Phase 1 is considered complete:

| # | Test | Expected Result |
|---|---|---|
| 1 | Run `docker compose up` and start FastAPI | Application starts without errors |
| 2 | Open browser → login with founder credentials | JWT issued, redirected to chat |
| 3 | Type a business instruction in chat | SSE streams response — tokens appear as they arrive |
| 4 | AI proposes task list | Tasks displayed in UI with priorities |
| 5 | Founder confirms tasks | Tasks saved to MySQL |
| 6 | Open Tasks page | Confirmed tasks visible and correct |
| 7 | Update a task status | Change persists on page refresh |
| 8 | Fully restart application | Tasks and conversation still present |
| 9 | Submit instruction when Ollama is offline | Clear error shown — no false success |
| 10 | Submit malformed AI output | Rejected safely — nothing stored as trusted data |
| 11 | Attempt a Tier 2 action | Blocked — approval record required |
| 12 | Record an approval | Action executes, audit log entry created |
| 13 | Check audit log | All task changes and approvals recorded correctly |

---

## 22. Backup & Data Recovery

**Schedule:** Daily automated MySQL dump via Docker Compose scheduled service
**Location:** `/backups/YYYY-MM-DD/founderos_backup.sql.gz`
**Retention:** 30 days — older backups deleted automatically
**Compression:** gzip
**Encryption:** AES-256 encryption on backup files (key stored in `.env`, not in backup directory)
**Restore procedure:** Documented in `RUNBOOK.md` — step-by-step restore from backup file
**Restore testing:** Monthly manual restore test to a clean database — documented and dated in runbook
**Monitoring:** Backup job logs success/failure to audit log — founder notified if backup fails

---

## 23. Constraints & Assumptions

**Hardware:**
The founder's machine is a Windows laptop with approximately 32GB RAM, 512GB SSD, and an RTX 5050-class 8GB GPU. This is suitable for experimenting with small quantised models (Qwen3 4B, similar). It is not suitable for large-model serving or high-concurrency production workloads. Stage 2 cloud infrastructure addresses this.

**Budget:**
Infrastructure cost target is below ₹5,000/month during Stage 1. This covers local running costs (electricity, storage). No cloud services, no paid inference APIs in Stage 1. Stage 2 budget to be defined when real usage data is available.

**Skills:**
The founder is comfortable with JavaScript, React, SQL/MySQL, Docker, Git, and VS Code. He is building Python, FastAPI, and LangGraph skills. The design favours understandable, incrementally delivered components over complex abstractions.

**Model:**
Open-weight does not automatically mean unrestricted commercial use. The licence for each model, quantisation, and distribution method must be checked before any commercial deployment or use in a customer-facing product.

**Single user:**
Stage 1 is optimised for exactly one founder. Multi-user collaboration, role-based access, mobile applications, and enterprise deployment are Stage 2+ concerns.

**Availability:**
Local model inference latency will vary. The UI must handle responses that take 10–60+ seconds gracefully with streaming and progress indicators.

---

## 24. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| AI sends outreach without founder seeing it | Low (by design) | High | Hard approval gate — no Tier 2 action executes without DB-recorded founder approval |
| AI generates incorrect or fabricated recommendations | Medium | Medium | Label assumptions clearly; validate structured outputs; require founder review for consequential decisions |
| Local model quality insufficient for complex tasks | Medium | High | Benchmark Qwen3 4B on real tasks before committing; provider abstraction allows easy model swap |
| Local model too slow for usable experience | Medium | Medium | Streaming hides latency for simple responses; heavy tasks run async with progress state |
| Scope creep delays Phase 1 | High | High | Phase 1 ships with zero marketing or staff features — just chat + tasks + persistence |
| Staff data or client data leaks into model context | Low | High | Only relevant, scoped context is injected — not full database dumps |
| Data loss (machine failure) | Low | High | Daily encrypted backup, documented restore procedure, monthly restore test |
| Founder loses trust in memory due to incorrect stored data | Medium | High | Founder can inspect, correct, delete any memory record at any time; memory UX is a priority in Phase 2 |
| Monthly costs exceed budget | Low | Medium | Local-first inference; cost ceiling in settings; no always-on cloud GPU in Stage 1 |
| Competitive tools close the gap | Medium | Low | The unique differentiator is local-first + full business OS + lead gen + 100% equity — not just chat |
| Stage 2 architecture requires full rewrite | Medium | High | Build Stage 1 modular and clean; use proper database migrations; keep provider abstractions from day one |
| Model licence incompatible with commercial use in Stage 2 | Medium | High | Check licence of every model before Stage 2 — do not assume open-weight = commercial-use-free |

---

## 25. Success Metrics & Acceptance Criteria

### Phase 1 — MVP Accepted When:
- Application starts on Windows after `docker compose up` using documented steps
- Login works and all routes are protected by JWT
- Chat streams via SSE — tokens visible as they arrive
- A founder instruction produces a valid structured task proposal
- Founder can confirm task creation and tasks are stored in MySQL
- Tasks survive a full application restart
- Conversations and messages survive a full application restart
- Invalid model output is rejected — nothing stored as trusted data
- Maximum workflow step limit is enforced
- Tier 2 actions are blocked without a recorded approval
- All task changes and approvals appear in the audit log

### Ongoing Metrics (from Phase 2):
- Qualified leads handed to founder per week *(target: 5+)*
- Lead-to-meeting conversion rate *(target: >20%)*
- Lead-to-close conversion rate *(target: >10%)*
- Staff task on-time completion rate *(target: >80%)*
- Founder time spent on operational coordination *(target: <2 hours/week)*
- Failed AI workflow rate *(target: <5%)*
- Average local inference time per request *(monitored, not a hard target)*
- Monthly infrastructure cost *(target: <₹5,000 in Stage 1)*

### Not Used as Metrics:
- Number of conversations
- Number of AI messages or tokens generated
- Number of agents or workflows triggered
- Percentage of time the AI is "running"

---

## 26. Delivery Phases

### Phase 1 — Local MVP *(Build Now)*
**Deliverables:** Auth (JWT), founder workspace, chat with SSE streaming, structured task proposal, task persistence in MySQL, task list UI, conversation persistence, basic audit log, Docker Compose setup, Ollama connection, Pytest unit and integration tests.

**Outcome:** Founder can type an instruction, get a task list, confirm it, and retrieve it in a future session.

---

### Phase 2 — Reliable Founder Workspace
**Deliverables:** Decision register, editable memory UI, full audit history view, approval centre, staff register, task assignment to staff, weekly business digest, backup system, stronger validation and error recovery.

**Outcome:** Full operational memory and staff assignment working. Founder can leave and business data is maintained.

---

### Phase 3 — Lead & Client Pipeline *(Marketing Engine)*
**Deliverables:** Lead research (AI-driven), lead qualification scoring, outreach draft and approval flow, LinkedIn/email integration (approval-gated), CRM pipeline view, warm lead handoff brief, client onboarding task auto-generation.

**Outcome:** FounderOS generates qualified leads and hands them to the founder ready to close.

---

### Phase 4 — Autonomous Operations
**Deliverables:** Background monitoring of tasks and pipeline, scheduled digest delivery (WhatsApp/email), staff blocker escalation, autonomous Tier 1 decision handling, priority action queue for founder return, business analytics dashboard.

**Outcome:** FounderOS runs the business when the founder is away. Everything except meetings and payments continues without interruption.

---

### Phase 5 — Desktop Application
**Deliverables:** Tauri 2 wrapper for the web application, Windows desktop entry point, secure local backend lifecycle management, system tray integration.

**Outcome:** FounderOS available as a native Windows application with no browser required.

---

### Phase 6 — Stage 2 SaaS Preparation
**Deliverables:** Multi-tenant data isolation, cloud deployment (Docker → cloud hosting), user onboarding flow, subscription billing integration (manual management by founder), SaaS-grade uptime and monitoring, public-facing marketing site (ironically, built using FounderOS itself).

**Outcome:** FounderOS available as a SaaS product for other solo founders.

---

## 27. Scaling to SaaS — Stage 2 Considerations

The following architectural decisions in Stage 1 deliberately make Stage 2 migration easier:

| Decision | Why It Matters for Stage 2 |
|---|---|
| `workspace_id` on every table | Multi-tenancy requires workspace isolation — the column is already there |
| Provider abstraction for model calls | Stage 2 may use cloud inference — no code change needed |
| Alembic migrations | Schema changes in a live multi-tenant system require managed migrations |
| Modular monolith | Microservices can be extracted from clear module boundaries when load justifies it |
| `.env`-based configuration | Each deployment environment just swaps environment files |
| JWT auth | Stateless — works identically in cloud environments |

**What must be added for Stage 2 (not built in Stage 1):**
- Tenant isolation middleware (ensure no cross-tenant data access)
- Cloud database (managed MySQL or compatible)
- Proper cloud hosting (not local Docker)
- Subscription management (Stripe or similar — founder controls billing manually)
- SaaS onboarding flow
- Usage monitoring and quotas per tenant
- Uptime monitoring and alerting

---

## 28. Open Questions

The following must be answered through real usage, not speculation:

1. **Which model performs best?** Benchmark Qwen3 4B, Mistral 7B, and one other candidate on real planning and structured-output tasks on the RTX 5050 GPU before committing.

2. **Email or LinkedIn for outreach?** Run a small test with both channels in Phase 3 before investing in full integration of either.

3. **How should staff receive task reminders?** Email, WhatsApp, or in-platform? Ask the first staff member hired what works for them.

4. **What is the first product feature for Stage 2?** Determined by what real Stage 1 clients say they value most about FounderOS when they see it in action.

5. **What evidence justifies moving to cloud hosting?** Define the threshold: X concurrent users, Y GB data, or Z requests/day — before making the move.

6. **What backup schedule is right?** Daily is the starting assumption. If database writes are frequent and high-value, consider more frequent snapshots.

7. **What pricing model for Stage 2?** Monthly subscription vs. usage-based vs. flat fee — answer only after talking to 10 potential Stage 2 customers.

---

## 29. Final Problem Definition

A solo founder is exiting two companies to build a product-based software business entirely alone — without a co-founder, without giving up equity, and without a marketing team. He closes deals well but cannot generate them consistently, cannot supervise staff and operations while doing other work, and cannot maintain business context reliably across sessions using disconnected tools.

FounderOS closes this gap.

It is a local-first AI operating partner that generates qualified leads in the software niche and hands them to the founder ready to close. It manages developers and contractors, tracking work and escalating only real blockers. It maintains complete business memory across every session — context, decisions, client history, staff performance. It runs operations autonomously within safe, approval-gated limits when the founder is away. And it is built to be used by the founder first, validated on real clients, and then sold to other solo founders as a SaaS product.

It never takes equity. It never makes payments. It never contacts clients without approval. It never attends meetings. It is the co-founder that works for the founder — not with him as an equal — and it costs nothing beyond the infrastructure it runs on.

The first milestone proves one complete workflow: a natural-language instruction becomes reviewed tasks stored in a database and retrievable in a future session. Everything else is built on top of that foundation, one validated phase at a time.

---

## Appendix A — Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend framework | React + Vite | JavaScript, not TypeScript in Phase 1 |
| Frontend styling | Tailwind CSS | Utility-first, fast to build |
| Frontend HTTP | Axios | REST calls |
| Frontend streaming | Native EventSource API | SSE chat streaming |
| Frontend icons | Lucide React | Lightweight icon set |
| Backend language | Python | |
| Backend framework | FastAPI | Modular monolith |
| Backend validation | Pydantic v2 | Strict structured output |
| ORM | SQLAlchemy | Async where beneficial |
| Migrations | Alembic | Mandatory for every schema change |
| Auth | PyJWT + bcrypt | Local JWT, bcrypt passwords |
| AI orchestration | LangGraph | Bounded, permissioned workflows |
| Model runtime | Ollama | Local inference |
| Starting model | Qwen3 4B | Benchmark before committing |
| Database | MySQL 8.x | Via Docker Compose |
| Infrastructure | Docker Compose | Local development |
| Testing | Pytest + Ruff | Unit + integration |
| Desktop (Phase 5) | Tauri 2 | Thin wrapper, not a reimplementation |

---

## Appendix B — Lead Generation Strategy (Software Niche)

**Target:** Businesses and founders who need software built, automated, or improved.

**Ideal client profile:**
- Small business or startup (5–100 people)
- Has a manual process that could be automated or digitised
- Has posted developer jobs (signal: need exists, no tech team)
- Budget signal: ₹2L–₹15L per project

**Lead sources:**

| Source | Signal | Approach |
|---|---|---|
| LinkedIn Jobs | Company posting "web developer" or "software developer" | They need dev talent — pitch a development partner instead |
| Indeed / Naukri | Same as above | Same approach |
| Clutch / GoodFirms | Businesses browsing for software agencies | They are actively in-market |
| Upwork project posts | Live posted projects with stated budgets | Highest intent — already buying |
| Reddit / IndieHackers | "How do I build X?" posts | High intent, early stage |
| LinkedIn company search | Filter: 10–100 employees, no CTO in profile | Likely need tech help but haven't hired yet |

**Outreach approach:**
- Personalised — reference something specific about the company or the problem
- Short — no walls of text
- One clear ask — a 15-minute call, not a sales pitch
- Followed up once after 5 days if no response
- All drafts reviewed by founder before sending

**Handoff brief format:**
> Company: [Name] | Contact: [Name, Role] | Pain: [What they need] | Budget signal: [Evidence] | Why now: [Trigger] | Suggested opener: [2-3 talking points] | Full history: [Link to lead record]

---

## Appendix C — Terminology

| Term | Definition |
|---|---|
| **FounderOS** | The AI operating partner platform described in this document |
| **Founder** | Gangi — the sole owner, sole user in Stage 1, and product creator |
| **Stage 1** | Personal use: founder runs his own software company using FounderOS |
| **Stage 2** | Product launch: FounderOS sold as a SaaS to other solo founders |
| **Founder memory** | Approved, structured business context retrieved and injected into AI context across sessions |
| **Warm lead** | A prospect who has responded positively to outreach and is ready to be handed to the founder |
| **Lead handoff brief** | A prepared summary of a warm lead — who they are, what they need, suggested talking points — given to the founder before he speaks to them |
| **Approval-gated action** | An action that cannot execute until the founder reviews and approves the exact proposed action |
| **Tier 1 / 2 / 3** | Autonomy tiers — Tier 1 auto-permitted, Tier 2 requires approval, Tier 3 never automated |
| **Task proposal** | An AI-suggested task that has not yet been confirmed or saved as committed work |
| **Decision log** | A record of accepted business decisions with options, rationale, and outcome |
| **Business digest** | A weekly AI-generated summary of leads, tasks, staff performance, revenue pipeline, and open decisions |
| **Local-first** | The application and all data run on the founder's own machine; cloud services introduced only when justified |
| **Provider abstraction** | A code interface that separates the application from any specific AI model or inference provider |
| **Modular monolith** | A single deployable application with clear internal module boundaries — not microservices |
| **Multi-tenancy** | The ability to serve multiple separate founders (tenants) from one application instance with full data isolation |
| **Open-weight model** | A model whose weights are publicly available — does not automatically mean free for commercial use |
