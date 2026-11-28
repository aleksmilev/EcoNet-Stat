# EcoNet Stat — Development Workflow

**Audience:** project owner + Cursor AI agent  
**Environment:** local development only (Docker Compose / local services)  
**Authority:** [`/plans/00-master-project-plan.md`](../plans/00-master-project-plan.md)  
**UX reference:** [`/demo-v1.html`](../demo-v1.html) (do not modify)

This document defines how we implement EcoNet Stat phase by phase. It complements the master plan; it does not replace it.

---

## 1. Principles

1. One phase at a time — never implement later phases speculatively.
2. Plan before code — every phase gets an approved plan file under `/plans`.
3. Local first — during development, the stack runs on the local machine (Compose + services). No production deployment until Phase 18.
4. Verify before commit — the owner reviews results; commit only when asked.
5. Preserve the prototype — `/demo-v1.html` stays unchanged at the repository root.
6. Scientific integrity — no fabricated statistics, no missing→zero, no public Gemini/scraper calls from the browser.
7. Auditability — each Cursor session ends with an AI audit entry under `/ai-audit` when the owner requests it.

---

## 2. Roles

| Role | Responsibility |
|---|---|
| **Owner** | Chooses the next phase, reviews the generated plan, runs/checks results, approves commits, requests the session AI audit |
| **Cursor agent** | Reads master plan + completed phase plans, drafts the next phase plan, implements only after approval (when asked), proposes commit messages, writes the session AI audit |

---

## 3. Phase loop (repeat for each phase)

```text
Owner: "Start Phase NN"
        │
        ▼
Agent:  Read /plans/00-master-project-plan.md
        Read all completed /plans/*.md
        Inspect current repository state
        Draft /plans/NN-*.md (Section 30 template)
        Present plan for approval — no application code yet
        │
        ▼
Owner:  Review plan → approve or request changes
        │
        ▼
Agent:  Implement only that approved phase (when owner says so)
        Run local tests / acceptance checks
        Report results, limitations, blockers
        │
        ▼
Owner:  Verify locally; if OK → request git commit message
        │
        ▼
Agent:  Stage relevant files + commit with the agreed message
        (push only if owner explicitly asks)
        │
        ▼
        Update phase plan status / checklist when verified
        Ready for next phase
```

### 3.1 Start of a phase

When the owner says to start a specific step/phase, the agent must:

1. Read [`/plans/00-master-project-plan.md`](../plans/00-master-project-plan.md) for that phase’s objective, scope and acceptance criteria.
2. Read every existing plan under [`/plans`](../plans) (especially completed ones) so work builds on verified prior results.
3. Inspect the current repository — do not assume files from the roadmap already exist.
4. For frontend-related phases, also inspect `/demo-v1.html` in full.
5. Generate a detailed implementation plan using the Section 30 template from the master plan.
6. Save it as `/plans/NN-<name>.md` and **stop for approval** before writing application code (unless the owner already approved implementation in the same request).

### 3.2 Plan contents (required)

Each phase plan must include:

- Status (`NOT_STARTED` / `IN_PROGRESS` / `BLOCKED` / `COMPLETED`)
- Objective, references, current repository state
- Dependencies, scope, out of scope
- Architecture/decisions, data/API contracts
- Exact files to create/modify
- Implementation tasks (checkboxes)
- Testing strategy and acceptance criteria
- Security, risks, rollback
- Local run instructions for that phase’s deliverables

### 3.3 Implementation

- Implement **only** the approved phase.
- Prefer pinned dependencies and lockfiles.
- Keep services runnable locally (`docker compose` / documented npm/python commands).
- Do not add scraping, Gemini, modelling, or dashboard features before their phase.
- Record blockers honestly; never invent data to pass a milestone.

### 3.4 Owner verification

The owner runs the local stack and checks acceptance criteria. Typical checks:

- Services start with the documented local command(s)
- Health endpoints / smoke tests pass
- Phase tests, lint and typecheck pass
- No secrets committed; `/demo-v1.html` unchanged when required

If something fails, the owner reports it; the agent fixes within the same phase scope.

### 3.5 Git commit

Only after the owner confirms the phase looks good and asks for a commit:

1. Agent proposes a concise commit message (why-focused).
2. Agent stages relevant files and creates the commit when instructed.
3. Do not push unless the owner explicitly requests it.
4. Do not commit secrets (`.env`, API keys, credentials).

### 3.6 End of session — AI audit

When the owner asks for the session AI audit:

1. Read existing files under [`/ai-audit`](../ai-audit) for format and numbering.
2. Add a new Markdown file (or append, if the owner specifies) that lists:
   - every user prompt from this session
   - a short summary of the agent’s response/action for each prompt
3. Keep summaries factual; do not dump full transcripts or secrets.

Suggested naming: `ai-audit/YYYY-MM-DD-<short-topic>.md` (or continue the existing naming style in that folder).

---

## 4. Local development environment

Until Phase 18, treat the project as **local-only**:

| Expectation | Detail |
|---|---|
| Runtime | Docker Compose for MongoDB and service wiring; frontend/backend/worker as defined per phase |
| Secrets | `.env` locally from `.env.example` placeholders — never commit real keys |
| Public access | Not required; bind to localhost as appropriate |
| Data | Fixtures + verified public datasets only; isolate synthetic data |
| Smoke test | Documented one-command (or short sequence) start in README / phase plan |

Production HTTPS, Nginx hardening, remote deploy and public hardening belong to Phase 18 only.

---

## 5. Authority hierarchy

| Reference | Authority |
|---|---|
| `/plans/00-master-project-plan.md` | Product requirements, architecture, methodology, roadmap |
| `/demo-v1.html` | Visual identity and interaction patterns (not scientific truth) |
| `/plans/NN-*.md` | Approved tasks for the current phase |
| `/docs/decisions/` | Approved ADRs / spec changes |
| `/contracts/` | Versioned schemas and fixtures |
| `/docs/development-workflow.md` | This collaboration and local-dev process |

If the prototype conflicts with the master plan: keep the design where possible, implement the scientifically correct behavior.

---

## 6. What not to do

- Generate all 18 phase plans or the whole app in one session
- Implement future-phase features “while we’re here”
- Modify, move, rename, delete, bundle or deploy `/demo-v1.html` as production UI
- Fabricate economic observations, relationships or scenario results
- Call Gemini or scrapers from the public frontend/API request path
- Commit without owner request
- Claim a phase complete without running the relevant checks

---

## 7. Quick owner prompts (cheat sheet)

| Intent | Example prompt |
|---|---|
| Start planning a phase | `Start Phase 01 — Project Foundation. Plan only.` |
| Approve and implement | `Plan approved. Implement Phase 01.` |
| After local check | `Looks good. Give me a git commit message and commit.` |
| End of session | `Add an AI audit md for this session under /ai-audit.` |

---

## 8. Related files

- Master plan: `/plans/00-master-project-plan.md`
- Phase plans: `/plans/01-*.md` … `/plans/18-*.md`
- Cursor rules: `/.cursor/rules/`
- AI audit log: `/ai-audit/`
- Prototype: `/demo-v1.html`
