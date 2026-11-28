# EcoNet Stat — AI Usage Disclosure

**Project:** EcoNet Stat  
**Purpose:** Disclose generative-AI assistance used for design, planning and implementation.  
**Rule:** Keep secrets out of logged prompts. Prefer verbatim user prompts and short response summaries.

Detailed chronological logs live under [`ai-audit/`](ai-audit/). Append new session entries there (or update this index) when the owner requests an audit update.

## Index of audit logs

| File | Scope |
|---|---|
| [`ai-audit/01-general-design.md`](ai-audit/01-general-design.md) | Early prototype / hackathon theme design (Gemini-era audit) |
| [`ai-audit/02-project-plan.md`](ai-audit/02-project-plan.md) | Architecture and `/plans/00-master-project-plan.md` drafting |
| [`ai-audit/03-implementation-plan.md`](ai-audit/03-implementation-plan.md) | Questionnaire answers and `/plans/01-master-project-plan.md` finalization |
| [`ai-audit/04-cursor-workflow-alignment.md`](ai-audit/04-cursor-workflow-alignment.md) | Cursor session: workflow rules, doc alignment with implementation master plan |

## Entry template (for new sessions)

```markdown
### YYYY-MM-DD — Cursor / ChatGPT — Phase NN / topic
- Prompt: <verbatim request>
- Response summary: <what AI proposed or produced>
- Files affected: <paths>
- Human review / tests: <actual outcomes, or pending>
- Limitations / changes by owner: <details>
```

## Status

Phase 10 adds optional **Google Gemini** extraction in the worker (`econet_worker extract`). Live calls are owner-gated via `.env` caps; CI uses mock clients only.

Planning documents, workflow rules and dual-plan alignment are AI-assisted; the owner reviews, tests, commits and pushes.

## Phase 18 (localhost hardening)

When recording a Phase 18 session, note: smoke script (`scripts/smoke-local.sh`), runbook (`docs/local-ops-runbook.md`), and that public Nginx/HTTPS deployment was **deferred**. Example audit line:

```markdown
### YYYY-MM-DD — Cursor — Phase 18 localhost hardening
- Delivered: smoke-local.sh, local-ops-runbook, README Phase 18 section
- Verification: ./scripts/smoke-local.sh exit 0
- Deferred: public production / TLS / Nginx
```
