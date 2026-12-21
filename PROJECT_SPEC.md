# Krikbuzz Live — Project Specification (`PROJECT_SPEC.md`)

> **Status:** Draft v1.0 — Awaiting user approval (and confirmation against original challenge spec, if any) before starting application code.
> **Note:** No original challenge brief file was found in this repository. All endpoints, events, and fields defined here and in `docs/API_CONTRACT.md` are designed cleanly for the 10 core features below and can be adjusted verbatim to match any original challenge spec before Phase 1 coding begins.

---

## 1. Product Vision

**Krikbuzz Live** is a full-stack, real-time cricket match centre where fans can watch live ball-by-ball updates, recover any balls missed during a dropped internet connection, predict the outcome of upcoming overs to climb a live leaderboard, chat with fellow fans, read AI-generated commentary, and ask natural-language questions answered strictly from real match data.

Admins can create/manage matches, control a realistic live cricket simulator (start, pause, resume, step ball, reset), push manual ball events, moderate chat, and trigger/review AI commentary.

---

## 2. User Roles

| Role | Capabilities |
| --- | --- |
| **Guest (Unauthenticated)** | View match list, live scoreboard, ball-by-ball commentary, prediction rules, and live leaderboard. Read-only access to fan chat history (configurable) and AI commentary already attached to balls. |
| **Fan (`role: "fan"`)** | Everything a Guest can do, plus submit/update over predictions (before an over locks), view personal prediction history & rank, send real-time fan chat messages, and ask questions to the **Ask the Match** AI assistant. |
| **Admin (`role: "admin"`)** | Everything a Fan can do, plus create/update/end matches, start/pause/resume/stop/speed-adjust the match simulator, submit manual ball-by-ball events, delete/hide inappropriate chat messages, and regenerate AI commentary on demand. |

---

## 3. Core Requirements & Acceptance Criteria

### 3.1 Live Cricket Scoreboard
- Shows match metadata (title, teams, format, venue, status: `scheduled` | `live` | `innings_break` | `paused` | `completed`, toss).
- Displays current innings score (`runs/wickets`), `overs` (cricket notation e.g. `4.3`), Current Run Rate (`CRR`), Target & Required Run Rate (`RRR`, in 2nd innings), batting team, bowling team.
- Displays current striker, non-striker (runs, balls, 4s, 6s, strike rate), current bowler (overs, maidens, runs, wickets, economy), and recent over ball-badges (e.g., `1`, `4`, `W`, `Wd`, `0`, `6`).
- Shows previous innings summary and full match scorecard (batting & bowling tables).
- Responsive layout across mobile, tablet, and desktop.

### 3.2 Ball-by-Ball Commentary
- Every delivered ball creates an immutable `BallEvent` with a strictly increasing sequence number (`seq`) per match.
- Supports legal deliveries (`0`, `1`, `2`, `3`, `4`, `6`, `W`), extras (`wide`, `noball`, `bye`, `legbye`), wicket details (`kind`, `batterOut`, `fielder`), and over summaries.
- Commentary feed shows newest balls first, with visual tags for boundaries (`4`, `6`), wickets (`W`), and extras.
- Paginated REST endpoint supports loading older commentary history.

### 3.3 Real-Time WebSocket Updates
- Powered by native Node.js `ws` library attached to the Express HTTP server at `/ws`.
- Broadcasts ball updates, scoreboard snapshots, match status transitions, over summaries, prediction lock/settlement events, leaderboard updates, chat messages, and AI commentary updates to subscribed clients only (room per `matchId`).
- Maintains connection health via heartbeat (`ping`/`pong`) and cleans up dead sockets automatically.
- Shows live connection badge on UI (`Live`, `Reconnecting`, `Offline`, `Syncing`).

### 3.4 Reconnect & Missed-Ball Replay
- Client remembers `lastSeq` received for the active `matchId` (in memory + optional `sessionStorage`).
- On WebSocket disconnect, client retries with **exponential backoff + jitter** (`1s → 2s → 4s → 8s → max 15s`).
- On reconnect, client sends `{ type: "sync", matchId, lastSeq }` (or subscribes with `lastSeq`).
- Server queries MongoDB for all `BallEvent` records with `seq > lastSeq`, sorted ascending by `seq`, and sends them in order (`replay_batch` or sequential `replay_ball` messages), followed by `replay_complete` with current authoritative `scoreboard` and `latestSeq`.
- If a client falls too far behind (gap > configurable max replay window, default `200` balls), server sends `resync_required` with a fresh full snapshot so the client never gets stuck or overwhelmed.
- Client deduplicates events by `(matchId, seq)` so duplicate deliveries never create double rows or double-counted stats.

### 3.5 Over Predictions
- Authenticated fans can predict the **upcoming** over (default: `currentOver + 1`, never the already-started or completed over).
- Prediction fields:
  - `predictedRuns` (integer `0..36`)
  - `predictedWickets` (integer `0..10`)
  - `predictedBoundary` (boolean — whether at least one 4 or 6 occurs)
- Server rejects predictions after the target over begins (`409 OVER_LOCKED`).
- One prediction per `(userId, matchId, innings, targetOver)` (upsert allowed before lock).
- Scoring (deterministic, server-side when over finishes):
  - Exact runs: `+10` points (else within ±2 runs: `+4` points)
  - Exact wickets: `+5` points
  - Correct boundary call: `+3` points
  - Maximum per over: `18` points
- Settled automatically and idempotently when the over ends; broadcasts `prediction_settled` and updated `leaderboard_update`.

### 3.6 Live Leaderboard
- Ranks fans globally and per-match by:
  1. `totalPoints` (descending)
  2. `exactPredictions` (descending, tiebreaker)
  3. `predictionsCount` (ascending — higher efficiency wins ties)
- Shows rank, username, points, accuracy %, streak, and highlights the logged-in user's row.
- Updates in real time when an over settles.

### 3.7 Fan Chat
- Real-time match-scoped chat room (`matchId`).
- Publicly readable recent history (last 50 messages); posting requires valid Fan/Admin JWT.
- Validation: trimmed non-empty text, max `300` characters, rate-limited (e.g., max 5 messages per 10 seconds per user).
- Safe rendering: React escapes HTML by default; backend sanitizes/validates text to block script injection and abusive control characters.
- Admin moderation: soft-delete/hide a message (`isDeleted: true`), which broadcasts `chat_deleted` to remove it live from connected screens.

### 3.8 AI Commentary
- For notable deliveries (`4`, `6`, `W`, over milestone, innings end) — and optionally every ball when enabled — backend requests crisp, energetic, cricket-accurate commentary from the **Gemini API**.
- **Strict Grounding:** Prompt includes only verified facts from MongoDB (`batter`, `bowler`, `runs`, `isWicket`, `score`, `overs`, `requiredRuns`, `recentBalls`).
- Runs asynchronously so ball broadcasts are **never blocked** by Gemini latency:
  1. Ball is saved and immediately broadcast with fast deterministic fallback commentary.
  2. Gemini generates enriched commentary in the background.
  3. If successful, `BallEvent.aiCommentary` is saved and `ai_commentary_update` is broadcast to the room.
- If Gemini fails or hits quota, the deterministic template commentary remains cleanly visible (graceful degradation).

### 3.9 Ask the Match AI Assistant
- Authenticated fans can ask natural-language questions about the active match (e.g., *"What is the required run rate?"*, *"Who took the most wickets?"*, *"How many runs came in the last 3 overs?"*).
- Backend constructs a compact, grounded match context JSON from MongoDB (never trusts raw stats from the client).
- System instruction forces Gemini to answer **only** from provided match data and clearly say when information is unavailable (prevents hallucinations).
- Rate-limited per user (e.g., 10 questions/minute) with max prompt length (`300` chars).
- Stores interaction history in MongoDB (`AiInteraction`) with latency and grounding metadata (no API keys or sensitive user tokens stored).

### 3.10 Fan & Admin Authentication
- Register (`fan` role **only** — users can never self-assign `admin` via signup).
- Login with email + password; passwords hashed with `bcrypt` (cost factor `10`–`12`).
- Stateless JWT verification via `Authorization: Bearer <token>` header.
- Admin account seeded via explicit environment-configured script (`server/src/scripts/seedAdmin.js`), never hardcoded credentials in source code.
- Role-based middleware guards every protected route and WebSocket privileged action.
- Clear error responses (`401 Unauthorized` vs `403 Forbidden`) with no password hashes or stack traces leaked.

---

## 4. Non-Functional Requirements

- **Security:** Environment validation on startup, Helmet security headers, strict CORS allowlist, rate limiting, input schema validation, no secrets in repo or frontend bundle, `bcrypt` hashing, JWT expiry & verification.
- **Reliability:** Graceful handling of MongoDB disconnects, WebSocket drops, and Gemini API timeouts/errors. Idempotent prediction settlement and deduplicated replay.
- **Performance:** Indexed MongoDB queries, bounded replay batches, room-based WebSocket broadcasts (never broadcast match A events to match B viewers), lightweight React state updates, memoized commentary/chat lists.
- **Testability:** Express `app` separated from `server.listen()` for clean integration tests; simulator supports deterministic seeded RNG for repeatable test assertions.
- **Accessibility & Responsiveness:** Mobile-first Tailwind CSS layout, clear contrast for badges/buttons, keyboard-accessible forms, semantic HTML.

---

## 5. Out of Scope (for v1)

- Real third-party live cricket feed scraping / paid sports APIs (match data is driven by the built-in simulator and admin controls).
- Payments, real-money betting, or wagering.
- Native mobile apps (responsive web app first).
- OAuth / social login (email + password JWT first).
- Multi-instance Redis Pub/Sub scaling (single-node architecture for v1; designed so an adapter can be added later if needed).
