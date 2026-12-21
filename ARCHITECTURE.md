# Krikbuzz Live — System Architecture (`ARCHITECTURE.md`)

> **Status:** Draft v1.0 — Awaiting user approval before implementation begins.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind)"]
        UI["Pages & Components"]
        Store["Contexts (Auth / Match / Socket)"]
        WSClient["wsClient (Reconnect + Replay)"]
        HTTP["api.js (REST Client)"]
    end

    subgraph Server["Backend (Node.js + Express + ws)"]
        API["REST Routes & Controllers"]
        MW["Middleware (JWT / RBAC / Validation / RateLimit)"]
        WS["wsServer (Rooms + Heartbeat + Replay)"]
        Sim["Match Simulator Engine"]
        Pred["Prediction & Leaderboard Service"]
        AI["Grounded AI Service"]
    end

    subgraph Data["External & Persistence"]
        DB[("MongoDB + Mongoose")]
        Gemini["Google Gemini API"]
    end

    UI --> Store
    Store --> HTTP
    Store --> WSClient
    HTTP -->|"HTTPS / JSON + Bearer JWT"| MW --> API
    WSClient <-->|"WSS /ws (Events + Replay)"| WS
    API --> DB
    WS --> DB
    Sim --> DB
    Sim --> WS
    Sim --> Pred
    Sim --> AI
    Pred --> DB
    Pred --> WS
    AI --> DB
    AI --> Gemini
    AI --> WS
```

**Why one combined HTTP + WebSocket server?**
- Express handles REST API requests; Node's `ws` library attaches to the exact same `http.Server` on path `/ws`.
- Simpler for beginners, simpler local dev, single port to deploy, and unified graceful shutdown.

---

## 2. Repository Folder Structure

```text
krikbuzz-live/
├── client/                          # Frontend — React + Vite + JavaScript + Tailwind CSS
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                  # Routes & layout wrapper
│       ├── index.css                # Tailwind directives + theme tokens
│       ├── services/
│       │   ├── api.js               # Centralized fetch helper (auth header, error parsing)
│       │   └── wsClient.js          # Native WebSocket wrapper (backoff, auth, replay)
│       ├── context/
│       │   ├── AuthContext.jsx      # User session, login/logout, role helpers
│       │   ├── SocketContext.jsx    # WS lifecycle, connection status, event bus
│       │   └── MatchContext.jsx     # Active match snapshot, balls dedupe, lastSeq
│       ├── hooks/
│       │   ├── useAuth.js
│       │   ├── useMatch.js
│       │   └── useWebSocket.js
│       ├── utils/
│       │   ├── cricketFormat.js     # Overs, CRR, RRR, strike rate formatting
│       │   └── validators.js        # Client-side form helpers
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Navbar.jsx
│       │   │   ├── Footer.jsx
│       │   │   └── ProtectedRoute.jsx
│       │   ├── match/
│       │   │   ├── MatchCard.jsx
│       │   │   ├── ScoreboardHeader.jsx
│       │   │   ├── BatsmenBowlerTable.jsx
│       │   │   ├── RecentOversStrip.jsx
│       │   │   ├── CommentaryFeed.jsx
│       │   │   ├── CommentaryItem.jsx
│       │   │   └── ScorecardTabs.jsx
│       │   ├── predictions/
│       │   │   ├── PredictionPanel.jsx
│       │   │   ├── PredictionHistory.jsx
│       │   │   └── LeaderboardTable.jsx
│       │   ├── chat/
│       │   │   ├── FanChatPanel.jsx
│       │   │   └── ChatMessageItem.jsx
│       │   ├── ai/
│       │   │   ├── AskMatchPanel.jsx
│       │   │   └── AiBadge.jsx
│       │   ├── admin/
│       │   │   ├── CreateMatchForm.jsx
│       │   │   ├── SimulatorControls.jsx
│       │   │   ├── ManualBallForm.jsx
│       │   │   └── ModerationTable.jsx
│       │   └── ui/
│       │       ├── ConnectionBadge.jsx
│       │       ├── StatusPill.jsx
│       │       ├── LoadingSpinner.jsx
│       │       ├── EmptyState.jsx
│       │       └── ErrorBanner.jsx
│       └── pages/
│           ├── HomePage.jsx             # Live, upcoming & completed matches
│           ├── MatchCentrePage.jsx      # Scoreboard + Commentary + Predictions + Chat + Ask AI
│           ├── LeaderboardPage.jsx      # Global & match-wise rankings
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── ProfilePage.jsx          # User prediction history & points
│           ├── AdminDashboardPage.jsx   # Match creation, simulator, manual ball, moderation
│           └── NotFoundPage.jsx
│
├── server/                          # Backend — Node.js + Express + Mongoose + ws
│   ├── package.json
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js               # Startup env validation (fail fast on missing secrets)
│   │   │   ├── db.js                # Mongoose connection & retry/shutdown handlers
│   │   │   └── gemini.js            # Gemini SDK/API client wrapper with timeout
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Match.js
│   │   │   ├── BallEvent.js
│   │   │   ├── Prediction.js
│   │   │   ├── ChatMessage.js
│   │   │   └── AiInteraction.js
│   │   ├── middleware/
│   │   │   ├── auth.js              # verifyToken, optionalAuth, requireRole
│   │   │   ├── validate.js          # Request body/params/query validation
│   │   │   ├── rateLimit.js         # API, chat, auth & AI rate limiters
│   │   │   └── errorHandler.js      # Centralized error formatter + 404 handler
│   │   ├── utils/
│   │   │   ├── AppError.js          # Operational HTTP error class
│   │   │   ├── cricketMath.js       # Overs arithmetic, CRR, RRR, SR, economy
│   │   │   ├── logger.js            # Structured console logger (no secrets)
│   │   │   └── seededRng.js         # Optional deterministic RNG for tests
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   ├── matchService.js      # Match CRUD, ball ingestion, state machine
│   │   │   ├── simulatorService.js  # Realistic ball-by-ball engine & timers
│   │   │   ├── replayService.js     # Missed-ball query & resync detection
│   │   │   ├── predictionService.js # Create/lock/settle predictions
│   │   │   ├── leaderboardService.js# Aggregated match & global rankings
│   │   │   ├── chatService.js       # Persist, paginate, moderate messages
│   │   │   ├── commentaryFallback.js# Deterministic cricket commentary templates
│   │   │   └── aiService.js         # Grounded Gemini commentary + Ask the Match
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── matchController.js
│   │   │   ├── predictionController.js
│   │   │   ├── leaderboardController.js
│   │   │   ├── chatController.js
│   │   │   ├── aiController.js
│   │   │   └── adminController.js
│   │   ├── routes/
│   │   │   ├── index.js             # Mounts /api/* routes + /api/health
│   │   │   ├── authRoutes.js
│   │   │   ├── matchRoutes.js
│   │   │   ├── predictionRoutes.js
│   │   │   ├── leaderboardRoutes.js
│   │   │   ├── chatRoutes.js
│   │   │   ├── aiRoutes.js
│   │   │   └── adminRoutes.js
│   │   ├── ws/
│   │   │   ├── eventTypes.js        # Shared string constants for WS events
│   │   │   ├── roomManager.js       # Map<matchId, Set<ws>> + cleanup
│   │   │   ├── wsServer.js          # Connection lifecycle, heartbeat, auth, routing
│   │   │   └── broadcaster.js       # Helper functions called by services
│   │   ├── scripts/
│   │   │   └── seedAdmin.js         # Safe CLI script using env vars to seed admin + demo match
│   │   ├── app.js                   # Express app factory (exported for tests)
│   │   └── server.js                # Entrypoint: connect DB, start HTTP+WS server
│   └── tests/                       # Automated unit & integration tests
│
├── docs/
│   ├── API_CONTRACT.md
│   └── TEST_LOG.md
├── .env.example                     # Placeholder env vars only
├── .gitignore
├── PROJECT_SPEC.md
├── PROJECT_WORKFLOW.md
├── ARCHITECTURE.md
└── README.md
```

---

## 3. Frontend Pages & Component Flow

- **HomePage (`/`):** Displays live matches prominently, plus scheduled and completed cards fetched via `GET /api/matches`.
- **MatchCentrePage (`/matches/:matchId`):** Responsive 2-column desktop layout (tabbed on mobile):
  - Top: `ScoreboardHeader` + `ConnectionBadge` + `RecentOversStrip`.
  - Left/Main: Tabs for **Commentary** (`CommentaryFeed`), **Scorecard** (`ScorecardTabs`), and **Ask AI** (`AskMatchPanel`).
  - Right/Sidebar: Tabs for **Predictions** (`PredictionPanel` + mini `LeaderboardTable`) and **Fan Chat** (`FanChatPanel`).
- **LeaderboardPage (`/leaderboard`):** Full global leaderboard + filter by match.
- **ProfilePage (`/profile`):** Protected; shows user stats and settled/pending predictions.
- **AdminDashboardPage (`/admin`):** Protected (`role === 'admin'`); create matches, launch/pause/step/reset simulator, post manual ball, moderate chat.

---

## 4. Database Schemas (MongoDB / Mongoose)

### 4.1 `User`
```js
{
  name: String,                  // required, trimmed, 2..60 chars
  email: String,                 // required, unique, lowercase, indexed
  passwordHash: String,          // required, select: false (never returned in queries)
  role: String,                  // enum: ['fan', 'admin'], default: 'fan'
  totalPoints: Number,           // default: 0, indexed for global leaderboard
  exactPredictions: Number,      // default: 0
  predictionsCount: Number,      // default: 0
  currentStreak: Number,         // default: 0
  createdAt: Date,
  updatedAt: Date
}
```

### 4.2 `Match`
```js
{
  title: String,                 // e.g. "India vs Australia — 1st T20I"
  format: String,                // enum: ['T20', 'T10', 'ODI', 'CUSTOM'], default: 'T20'
  totalOvers: Number,            // e.g. 20 (or 5 for quick demo)
  venue: String,
  status: String,                // enum: ['scheduled', 'live', 'innings_break', 'paused', 'completed']
  teams: {
    home: { name: String, shortName: String, players: [String] },
    away: { name: String, shortName: String, players: [String] }
  },
  toss: { winner: String, decision: String }, // 'bat' | 'bowl'
  currentInnings: Number,        // 1 or 2
  latestSeq: Number,             // monotonic counter (starts at 0), incremented per BallEvent
  target: Number,                // null in innings 1, innings1.runs + 1 in innings 2
  result: String,                // e.g. "IND won by 14 runs" or null
  innings: [
    {
      inningsNumber: Number,     // 1 | 2
      battingTeam: String,       // shortName
      bowlingTeam: String,       // shortName
      runs: Number,
      wickets: Number,
      legalBalls: Number,        // store exact legal balls (e.g. 27 -> "4.3" overs!)
      extras: { wides: Number, noBalls: Number, byes: Number, legByes: Number },
      striker: { name: String, runs: Number, balls: Number, fours: Number, sixes: Number },
      nonStriker: { name: String, runs: Number, balls: Number, fours: Number, sixes: Number },
      currentBowler: { name: String, legalBalls: Number, maidens: Number, runs: Number, wickets: Number },
      battingCard: [{ name: String, runs: Number, balls: Number, fours: Number, sixes: Number, isOut: Boolean, dismissal: String }],
      bowlingCard: [{ name: String, legalBalls: Number, maidens: Number, runs: Number, wickets: Number }],
      fallOfWickets: [{ wicketNumber: Number, runs: Number, legalBalls: Number, batter: String }],
      completedOvers: [{ overNumber: Number, runs: Number, wickets: Number, hasBoundary: Boolean, summary: [String] }]
    }
  ],
  simulator: {
    active: Boolean,
    intervalMs: Number,          // default 3000ms (min 500ms)
    seed: String                 // optional deterministic seed
  },
  createdBy: ObjectId,           // ref: User
  createdAt: Date,
  updatedAt: Date
}
```
> **Design Choice (Beginner Tip):** We store `legalBalls` as a plain integer (e.g., `27` instead of `4.3` float). Why? Because float math breaks in cricket (`4.5 + 0.1 = 4.6`, NOT `5.0`!). Converting `27` → `Math.floor(27/6) + '.' + (27%6)` gives `"4.3"` accurately every time.

### 4.3 `BallEvent` (Append-Only Replay Log)
```js
{
  matchId: ObjectId,             // ref: Match, required
  seq: Number,                   // required, monotonic per match (1, 2, 3...)
  innings: Number,               // 1 | 2
  overNumber: Number,            // 0-indexed display over (0 = 1st over: 0.1..0.6)
  ballInOver: Number,            // legal ball number inside over (1..6), or current count for extras
  displayOver: String,           // e.g. "4.3"
  batter: String,
  nonStriker: String,
  bowler: String,
  runsBat: Number,               // 0..6
  extras: {
    type: String,                // enum: ['none', 'wide', 'noball', 'bye', 'legbye']
    runs: Number
  },
  totalRuns: Number,             // runsBat + extras.runs
  isLegalDelivery: Boolean,      // false for wide/noball
  isWicket: Boolean,
  wicket: {
    kind: String,                // 'bowled' | 'caught' | 'lbw' | 'runout' | 'stumped' | null
    batterOut: String,
    fielder: String
  },
  isBoundary: Boolean,           // runsBat === 4 || runsBat === 6
  eventType: String,             // 'ball' | 'over_end' | 'innings_end' | 'match_end'
  commentary: String,            // fast deterministic commentary (always present)
  aiCommentary: String,          // enriched Gemini commentary (optional, async)
  aiStatus: String,              // 'none' | 'pending' | 'ready' | 'failed'
  scoreSnapshot: {               // lightweight snapshot at this exact ball
    runs: Number,
    wickets: Number,
    legalBalls: Number,
    overs: String,
    crr: Number,
    rrr: Number
  },
  createdAt: Date
}
```
**Indexes:**
- Unique compound: `{ matchId: 1, seq: 1 }` (guarantees strict replay order and zero duplicates)
- Query helper: `{ matchId: 1, innings: 1, overNumber: 1 }`

### 4.4 `Prediction`
```js
{
  userId: ObjectId,              // ref: User, required
  matchId: ObjectId,             // ref: Match, required
  innings: Number,               // 1 | 2
  targetOver: Number,            // 1-based human over number (e.g. Over 5 = balls 4.1..4.6)
  predictedRuns: Number,         // 0..36
  predictedWickets: Number,      // 0..10
  predictedBoundary: Boolean,
  actual: {
    runs: Number,
    wickets: Number,
    hasBoundary: Boolean
  },
  pointsAwarded: Number,         // default: 0
  breakdown: {
    runsPoints: Number,
    wicketPoints: Number,
    boundaryPoints: Number
  },
  status: String,                // 'pending' | 'settled' | 'void'
  settledAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```
**Indexes:**
- Unique compound: `{ userId: 1, matchId: 1, innings: 1, targetOver: 1 }`
- Settlement lookup: `{ matchId: 1, innings: 1, targetOver: 1, status: 1 }`
- Leaderboard aggregation: `{ matchId: 1, status: 1 }`

### 4.5 `ChatMessage`
```js
{
  matchId: ObjectId,             // ref: Match, required
  userId: ObjectId,              // ref: User, required
  username: String,              // denormalized display name for fast reads
  role: String,                  // 'fan' | 'admin' (for badge)
  message: String,               // trimmed, max 300 chars
  isDeleted: Boolean,            // soft delete by admin
  deletedBy: ObjectId,
  createdAt: Date
}
```
**Indexes:**
- `{ matchId: 1, createdAt: -1 }` (fast recent history fetch)

### 4.6 `AiInteraction`
```js
{
  matchId: ObjectId,             // ref: Match, required
  userId: ObjectId,              // ref: User, nullable for commentary
  kind: String,                  // 'commentary' | 'ask_match'
  ballSeq: Number,               // optional, for commentary
  question: String,              // max 300 chars (for ask_match)
  answer: String,                // grounded model response
  model: String,                 // e.g. 'gemini-2.0-flash'
  grounded: Boolean,             // true when context snapshot attached
  status: String,                // 'ok' | 'fallback' | 'error'
  latencyMs: Number,
  createdAt: Date
}
```
**Indexes:**
- `{ matchId: 1, userId: 1, createdAt: -1 }`

---

## 5. WebSocket Replay Architecture (Step-by-Step)

This is the signature engineering feature of Krikbuzz Live:

1. **Sequence Numbering:** Every ball saved to MongoDB gets `seq = match.latestSeq + 1` inside a **single per-match mutex/queue** so concurrent simulator ticks and manual admin events never collide.
2. **Normal Live Broadcast:**
   - Client joins match room: `{ "type": "subscribe", "matchId": "<id>", "lastSeq": 12 }`.
   - Server stores `client.matchId = matchId`, responds with `subscribed` (including `latestSeq` and current `scoreboard`).
   - Whenever ball `13` arrives, server broadcasts `{ "type": "ball_event", "data": { seq: 13, ... } }` to all clients subscribed to that `matchId`.
3. **Network Drop & Reconnect:**
   - Client detects `onclose` or missed heartbeat.
   - UI switches badge to `Reconnecting...` and retries using exponential backoff with jitter (`1s`, `2s`, `4s`, `8s`, capped at `15s`).
4. **Missed-Ball Replay (`lastSeq` Catch-up):**
   - Suppose client froze at `lastSeq = 12` while balls `13, 14, 15` happened.
   - On reconnect, client sends `{ "type": "sync", "matchId": "<id>", "lastSeq": 12 }`.
   - Server checks `gap = latestSeq - lastSeq`:
     - If `gap === 0`: sends `{ "type": "replay_complete", "latestSeq": 12, "scoreboard": ... }`.
     - If `0 < gap <= 200`: queries `BallEvent.find({ matchId, seq: { $gt: lastSeq } }).sort({ seq: 1 })`, sends `replay_batch` (chunks of up to 50 balls) followed by `replay_complete`.
     - If `gap > 200` (client offline too long): sends `resync_required` with full fresh snapshot + latest 20 balls.
5. **Client Buffering & Deduplication:**
   - During `Syncing`, any brand-new live `ball_event` that arrives while replay is in flight is held in a temporary buffer.
   - Once `replay_complete` arrives, client merges replay balls + buffered balls, deduplicates by `seq`, sorts ascending, updates `lastSeq`, and resumes normal live rendering.
   - **Result:** Zero missed balls, zero duplicate balls, zero out-of-order flicker!

---

## 6. Grounded Gemini AI Integration

- **Key Safety:** `GEMINI_API_KEY` lives **only** in server `.env`. React never calls Gemini directly.
- **Model Configuration:** Controlled by `GEMINI_MODEL` env variable (default e.g. `gemini-2.0-flash`) so upgrading models never requires code changes.
- **Grounding Context Builder (`buildMatchContext(matchId)`):**
  Queries MongoDB for authoritative, compact facts:
  - Teams, format, status, venue, toss, current innings, target
  - Current score (`runs/wickets`), overs, CRR, RRR
  - Striker, non-striker, current bowler stats
  - Last 12 balls (`displayOver`, batter, bowler, runs, extras, wicket)
  - Top 3 batters & bowlers from both innings
- **System Prompt Guardrails:**
  - *"You are Krikbuzz Live's factual cricket assistant. Answer strictly using the JSON match context provided below. Do not invent player stats, records, injuries, or future outcomes. If the context does not contain the answer, say so clearly."*
- **Reliability:**
  - 8-second AbortController timeout on Gemini calls.
  - Non-blocking background execution for AI commentary (ball broadcasts immediately with fast deterministic commentary from `commentaryFallback.js`).
  - Rate limit on Ask the Match endpoint (10 req/min/user) to control API cost and prevent abuse.
  - Clear `isAiFallback` / `aiStatus` field so UI stays honest when fallback text is used.

---

## 7. Implementation Phases (Sequential & Verifiable)

Aligned with `PROJECT_WORKFLOW.md`:

| Phase | Scope | Commit Message Convention |
| --- | --- | --- |
| **0 (Done)** | `PROJECT_WORKFLOW.md` & `.gitignore` | `docs: add project workflow rules and .gitignore` |
| **0.5 (Current)** | `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `docs/API_CONTRACT.md` | `docs: add project spec, architecture, and API contract` |
| **1** | Monorepo scaffold (`client/`, `server/`, `.env.example`, Tailwind, Express health route, Mongo config) | `chore: initialize project architecture` |
| **2** | Frontend responsive match dashboard UI (with clean placeholder/mock data) | `feat(frontend): add responsive match dashboard` |
| **3** | Auth & RBAC (`User` model, bcrypt, JWT, `/api/auth/*`, seed admin script, tests) | `feat(auth): implement JWT authentication` |
| **4** | Match Engine & Cricket Simulator (`Match`, `BallEvent`, cricket math, admin controls, tests) | `feat(match): add cricket simulator` |
| **5** | WebSocket Server & Missed-Ball Replay (`/ws`, rooms, heartbeat, `lastSeq` sync, replay tests) | `feat(realtime): implement websocket replay` |
| **6** | Prediction Engine & Live Leaderboard (`Prediction` model, locking, scoring, aggregation, tests) | `feat(predictions): implement prediction engine` |
| **7** | Real-Time Fan Chat (`ChatMessage`, rate limit, WS broadcast, admin moderation, tests) | `feat(chat): implement realtime fan chat` |
| **8** | Grounded Gemini AI (`aiService`, fallback commentary, Ask the Match, tests with mocked Gemini) | `feat(ai): add grounded AI features` |
| **9** | Connect Frontend to Real REST + WebSocket Backend (replace mocks, replay UI, auth flows) | `feat(frontend): connect backend services` |
| **10** | Full QA Pass (unit, integration, replay/reconnect, security checks, `docs/TEST_LOG.md`) | `test: verify application functionality` |
| **11** | Final Documentation & Deployment Guides (`README.md`, env guide, production build checks) | `docs: finalize deployment documentation` |

---

## 8. Security & Performance Risk Matrix

| Risk | Severity | Mitigation |
| --- | --- | --- |
| **API key / JWT secret leak** | High | Keep keys strictly in `.env` (gitignored); validate on startup; never prefix server secrets with `VITE_`; scan git diff every commit. |
| **Privilege escalation (`role: "admin"` via signup)** | High | Hardcode `role: 'fan'` in registration service; ignore any `role` field in request body; seed admin only via CLI script. |
| **JWT leakage in WebSocket URL logs** | Medium | Support authenticating WebSocket via first JSON `{ type: "auth", token }` message rather than URL query params. |
| **Late prediction cheating** | High | Enforce lock **server-side** using authoritative `currentInnings` & `legalBalls` (never trust client timestamp). |
| **Race condition / duplicate `seq` numbers** | High | Per-match async queue/mutex + MongoDB unique index `{ matchId: 1, seq: 1 }`. |
| **Double prediction scoring** | Medium | Atomic status flip (`pending` → `settled`) inside settlement check so retries never double-award points. |
| **XSS / abusive chat spam** | Medium | React escaping + backend control-char trimming + length limit (300 chars) + per-user rate limit + admin soft-delete. |
| **Gemini hallucination / cost spike / outage** | Medium | Grounded JSON context + strict system prompt + 8s timeout + per-user rate limit + deterministic fallback commentary. |
| **WebSocket memory leak / zombie clients** | Medium | 30s `ping`/`pong` heartbeat terminates unresponsive sockets; `close` listener removes socket from room `Set`. |
| **Huge replay burst on reconnect** | Medium | Cap replay window at 200 balls; batch in chunks of 50; trigger `resync_required` snapshot if gap exceeds limit. |
| **NoSQL injection / invalid ObjectIds** | Medium | Strict request validation (`mongoose.isValidObjectId`, explicit field picking — never pass raw `req.body` into Mongoose queries). |
