# EcoNet Stat — Development Workflow

**Audience:** project owner + Cursor AI agent  
**Environment:** local Docker Compose only (hackathon demo; production intentionally blank)  
**Deadline:** Sunday, 29 November 2026, 13:00 Europe/Sofia  
**Product requirements:** [`/plans/00-master-project-plan.md`](../plans/00-master-project-plan.md)  
**Implementation plan:** [`/plans/01-master-project-plan.md`](../plans/01-master-project-plan.md)  
**UX reference:** [`/demo-v1.html`](../demo-v1.html) (do not modify)  
**AI disclosure:** [`/AI-USAGE.md`](../AI-USAGE.md) and [`/ai-audit/`](../ai-audit/)

This document defines the collaboration loop for sequential implementation. Where the implementation master plan narrows or overrides the product master plan for the hackathon, follow the implementation plan.

---

## 1. Principles

1. One phase at a time — never implement later phases speculatively.
2. Plan before code — every numbered phase gets an approved plan file under `/plans` (e.g. `01-project-foundation.md`). Do not confuse these with `01-master-project-plan.md`.
3. Local only — Linux Docker Compose on one host; npm for JS apps; uv for Python; commit lockfiles. No production hosting setup.
4. Owner owns Git — Cursor never commits, pushes, merges, or rewrites history. It may suggest a commit message when asked.
5. Prefer a complete small vertical slice over unfinished breadth. Use `COMPLETED`, `PARTIAL`, `BLOCKED`, or `DEFERRED` honestly.
6. Preserve `/demo-v1.html` unchanged. Keep its visual design; replace hardcoded data, optimizer and unsupported formulas.
7. Single LIVE dataset scope (DEMO retired). Sector links come only from `scripts/derive_sector_links.py`; never hand-author link counts or coefficients.
8. Scientific integrity — no fabricated LIVE statistics; missing ≠ zero; browser/API never call Gemini or scrapers on user requests.
9. Auditability — record substantive Cursor interactions in `/AI-USAGE.md` and/or `/ai-audit/` when the owner requests it.

---

## 2. Roles

| Role | Responsibility |
|---|---|
| **Owner** | Chooses the next phase, reviews plans and code, runs local tests, commits and pushes personally, requests commit messages and AI audit entries |
| **Cursor agent** | Reads both master plans + completed phase plans, drafts the next phase plan, implements only after approval, runs checks, suggests commit messages, writes AI audit entries — **no Git write operations** |

---

## 3. Phase loop (repeat for each phase)

```text
Owner: "Start Phase NN"
        │
        ▼
Agent:  Read /plans/00-master-project-plan.md
        Read /plans/01-master-project-plan.md (overrides for hackathon)
        Read existing /plans/*.md (completed phase plans especially)
        Inspect current repository (+ /demo-v1.html for frontend phases)
        Draft /plans/NN-<functionality>.md (Section 30 template from 00)
        Present plan for approval — no application code yet
        │
        ▼
Owner:  Review plan → approve or request changes
        │
        ▼
Agent:  Implement only that approved phase (when owner says so)
        Run local tests / acceptance checks
        Report results, limitations, blockers; update phase status
        │
        ▼
Owner:  Verify locally; if OK → request a git commit message
        │
        ▼
Agent:  Suggest a why-focused commit message only
        (Owner stages, commits and pushes)
        │
        ▼
        Ready for next phase
```

### 3.1 Start of a phase

When the owner starts a phase, the agent must:

1. Read both master plans; apply Section 13 of `01-master-project-plan.md` for hackathon gates and deferrals.
2. Read every existing plan under `/plans`, especially completed ones.
3. Inspect the real repository — do not assume roadmap files exist.
4. For frontend phases, inspect `/demo-v1.html` in full.
5. Create `/plans/NN-<functionality>.md` using the Section 30 template from `00-master-project-plan.md`.
6. Stop for approval before application code (unless already approved in the same request).

Filename note: `01-master-project-plan.md` is the implementation companion. Phase 01’s plan file is `01-project-foundation.md`.

### 3.2 Plan contents (required)

- Status (`NOT_STARTED` / `IN_PROGRESS` / `BLOCKED` / `PARTIAL` / `DEFERRED` / `COMPLETED`)
- Objective, references (both master plans), current repository state
- Dependencies, scope, out of scope
- Architecture/decisions, data/API contracts (including `dataset_scope`)
- Exact files to create/modify; pinned versions where known
- Implementation tasks, tests, acceptance criteria
- Security, risks, rollback
- Local Compose / CLI commands for that phase
- Verification results after implementation (actual commands and outcomes)

### 3.3 Implementation

- Implement only the approved phase; timebox optional Firecrawl/Gemini work.
- Pin dependencies; use `npm ci` and `uv sync --locked` once locks exist.
- Core demo must start without Gemini/Firecrawl keys (`DISABLED`, not mocked success).
- Record blockers; never invent LIVE observations or claim mock success as live integration.
- Prefer `PARTIAL`/`DEFERRED` with reason over fake completion.

### 3.4 Owner verification

Typical checks:

- Documented local Compose startup works; no public MongoDB; no secrets in Git
- Health/readiness and phase tests pass
- Single LIVE scope; missing stays null
- `/demo-v1.html` unchanged; no optimizer in production UI

### 3.5 Git (owner only)

1. Owner asks for a commit message after review.
2. Agent suggests a concise why-focused message.
3. Owner stages, commits and pushes.
4. Never commit `.env`, API keys or credentials.

### 3.6 End of session — AI audit

When asked:

1. Read `/AI-USAGE.md` and existing `/ai-audit/` files for format.
2. Add or update an entry listing each user prompt with a short response/action summary, affected files, and human review/test status.
3. No secrets in logged prompts.

Suggested naming under `/ai-audit/`: continue the numbered style (`04-<topic>.md`, …). Keep `/AI-USAGE.md` as the index.

---

## 4. Local development environment

| Expectation | Detail |
|---|---|
| Runtime | `compose.yaml`: frontend `:5173`, backend private `3000`, MongoDB private, worker no inbound; optional Firecrawl profile |
| Tooling | Independent npm apps; Python uv; pinned runtimes — no floating `latest` |
| Secrets | `.env` from `.env.example`; zero AI/Firecrawl caps = disabled |
| Data | Single LIVE scope; sector links derived from Eurostat statistics with recorded evidence |
| Retention | Metadata/excerpts/locators only — no full scraped bodies in MongoDB |
| Production | Intentionally blank (Phase 18 = local hardening / documentation only) |

---

## 5. Authority hierarchy

| Reference | Authority |
|---|---|
| `/plans/01-master-project-plan.md` | Hackathon implementation decisions and explicit overrides |
| `/plans/00-master-project-plan.md` | Product requirements, architecture, methodology, 18-phase roadmap |
| `/demo-v1.html` | Visual identity and interaction patterns (not scientific truth) |
| `/plans/NN-<functionality>.md` | Approved tasks for the current phase |
| `/docs/decisions/` | Approved ADRs |
| `/contracts/` | Versioned schemas and fixtures |
| `/docs/development-workflow.md` | This collaboration process |

If the prototype conflicts with the specs: keep the design where possible; implement scientifically correct behavior. If `01` explicitly narrows `00` for the hackathon, follow `01`.

---

## 6. What not to do

- Implement all 18 phases or the whole app in one session
- Confuse `01-master-project-plan.md` with `01-project-foundation.md`
- Modify or deploy `/demo-v1.html` as production UI
- Fabricate data or hand-author sector links without statistical evidence
- Persist full source response bodies; backfill real historical LIVE series
- Call Gemini/scrapers from ordinary frontend/API requests
- Commit, push, merge or rewrite Git history from Cursor
- Claim a phase complete without verified checks, or mock success as live

---

## 7. Quick owner prompts

| Intent | Example prompt |
|---|---|
| Start planning | `Start Phase 01 — Project Foundation. Plan only.` |
| Approve and implement | `Plan approved. Implement Phase 01.` |
| After local check | `Looks good. Suggest a git commit message.` |
| End of session | `Update AI-USAGE / ai-audit for this session.` |

First Plan-mode prompt for Phase 01 is also in Section 15 of [`01-master-project-plan.md`](../plans/01-master-project-plan.md).

---

## 8. Related files

- Product master: `/plans/00-master-project-plan.md`
- Implementation master: `/plans/01-master-project-plan.md`
- Phase plans: `/plans/01-project-foundation.md` … `/plans/18-production-deployment.md`
- Cursor rules: `/.cursor/rules/`
- AI disclosure: `/AI-USAGE.md`, `/ai-audit/`
- Prototype: `/demo-v1.html`
