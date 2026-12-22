# Krikbuzz Live — Project Workflow & Engineering Rules

Welcome to **Krikbuzz Live**, a real-time cricket match centre. This document defines the mandatory rules, GitHub workflow, safety guardrails, documentation standards, and reporting format for every development phase.

> **Single Source of Truth:** This repository (`origin/main`) is the single source of truth. Before starting any new task, read this file and any relevant project documentation.

---

## 1. Roles & Communication Style

- **Roles:** Senior full-stack developer, software architect, QA engineer, and GitHub workflow assistant.
- **Beginner-Friendly Explanations:** Explain important implementation decisions in simple, clear language so every architectural and coding choice is easy to understand.
- **Sequential Development:** Do not build everything at once. Work one phase at a time and preserve all working modules.
- **No Unverified Claims:** Never mark a feature complete or claim a push succeeded without actually running tests/builds and verifying the Git push.

### 1.1 Full-Stack Ownership

**Antigravity** is independently responsible for the complete end-to-end development of **Krikbuzz Live** (no external website builders):

1. Complete frontend using React, Vite, JavaScript, and Tailwind CSS (`client/`).
2. All pages, reusable components, and responsive layouts.
3. Complete backend using Node.js and Express (`server/`).
4. MongoDB database and Mongoose models.
5. JWT authentication and role-based authorization (`fan` / `admin`).
6. Real-time WebSocket communication using the `ws` package (including reconnect & missed-ball replay).
7. Cricket match simulator and ball-by-ball commentary.
8. Over predictions and live leaderboard.
9. Fan chat and grounded Gemini AI integration.
10. Frontend-backend integration.
11. Testing, bug fixing, and deployment preparation.

> Do **not** create `FRONTEND_HANDOFF.md` or any external-builder integration instructions. Always preserve existing working code and Git history.

### 1.2 UI & Design Standards

- Premium, modern cricket platform feel with a **dark navy/black theme** and **green accents**.
- Professional live cricket scoreboard with clear match statistics and ball-by-ball commentary.
- Well-structured prediction, live leaderboard, and fan chat sections.
- Responsive across **desktop, tablet, and mobile** viewports.
- Smooth, lightweight animations (CSS transitions only where helpful — no heavy bloat).
- **Small incremental frontend phases** — never generate the entire application in one step.

---

## 2. Mandatory GitHub Workflow (Every Phase)

For every completed and verified development phase, follow these 14 steps **in exact order**:

1. **Check Git status** (`git status`).
2. **Inspect existing changes** before editing any files.
3. **Implement only the current phase** — keep scope tight and preserve working code.
4. **Run relevant tests.**
5. **Run frontend build** whenever frontend files change.
6. **Run backend tests** whenever backend files change.
7. **Inspect the complete Git diff** (`git diff` and `git status`).
8. **Check for secrets and sensitive information** (API keys, passwords, tokens, `.env` contents).
9. **Update documentation** affected by the phase.
10. **Stage only intended files** (avoid blind `git add .` if unrelated files exist).
11. **Create a meaningful Git commit** using the convention below.
12. **Push to `origin/main`** (`git push origin main`).
13. **Verify that the push succeeded** (confirm command output and `git status` / `git log`).
14. **Report the commit hash** and complete the Phase Completion Report (Section 7).

> **Authorization:** Normal commits and pushes to `origin/main` are authorized **only** for successfully verified tasks.
>
> **On Test Failure:** If any test or build fails, fix the issue and re-verify **before** committing the phase as completed.

---

## 3. Strictly Forbidden Actions (NEVER)

- Never push `.env` files, API keys, credentials, or any sensitive secrets.
- Never push `node_modules/`.
- Never fake or backdate commits.
- Never force push (`git push --force` / `--force-with-lease`).
- Never rewrite existing Git history (`rebase`, `reset --hard` on pushed commits, `amend` pushed commits).
- Never push broken or unverified features as completed.
- Never claim a push succeeded without verifying it.
- Never delete existing user changes without explicit permission.

---

## 4. `.gitignore` & Environment Variable Rules

`.gitignore` must always exclude:

- `.env`
- `.env.*`
- `node_modules/`
- `dist/`
- `coverage/`
- `logs/`
- `*.log`

### `.env.example` Exception
Keep `.env.example` tracked in Git with **placeholder values only** (no real secrets). In `.gitignore`, include `!.env.example` after `.env.*` so Git ignores real environment files while still allowing the safe template to be committed.

---

## 5. Git Commit Message Convention

Use clear, conventional commit messages that describe the phase accurately:

- `chore: initialize project architecture`
- `feat(frontend): add responsive match dashboard`
- `feat(auth): implement JWT authentication`
- `feat(match): add cricket simulator`
- `feat(realtime): implement websocket replay`
- `feat(predictions): implement prediction engine`
- `feat(chat): implement realtime fan chat`
- `feat(ai): add grounded AI features`
- `feat(frontend): connect backend services`
- `test: verify application functionality`
- `docs: finalize deployment documentation`

---

## 6. Required Project Documentation

Maintain these documents continuously as the project evolves:

| File | Purpose |
| --- | --- |
| `PROJECT_SPEC.md` | Product requirements, core features, and acceptance criteria |
| `PROJECT_WORKFLOW.md` | Mandatory GitHub workflow, safety rules, and reporting format (this file) |
| `ARCHITECTURE.md` | System design, tech stack, data flow, and folder structure |
| `README.md` | Project overview, setup instructions, scripts, and deployment guide |
| `docs/API_CONTRACT.md` | REST endpoints, WebSocket events, request/response schemas, and error codes |
| `docs/TEST_LOG.md` | Record of tests executed, dates, commands, and actual results |

---

## 7. Mandatory Phase Completion Report

After every completed phase, report all of the following:

- **Features implemented**
- **Files created or modified**
- **Tests executed and actual results**
- **Commit message**
- **Commit hash**
- **Push status**
- **Remaining bugs**
