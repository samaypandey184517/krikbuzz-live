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

## 5. WebSocket Replay Architecture (Implemented Protocol)

1. **Sequence Numbering (`seq`):** Every ball persisted to MongoDB (`Ball` collection) receives `seq = match.latestSeq + 1` inside a per-match promise queue in `simulatorService.js` so auto-ticks and `POST /api/matches/:id/simulate` never collide.
2. **Connect & Immediate Buffer Registration:**
   - Client connects to `/ws?matchId=<matchId>&since=<lastSeq>`.
   - `wsServer.js` immediately attaches the socket to the `matchId` room in `replaying` mode so any live ball arriving while MongoDB replay runs is queued in a per-client buffer instead of dropped.
3. **MongoDB Missed-Ball Replay:**
   - Server queries MongoDB `Ball.find({ matchId, seq: { $gt: since } }).sort({ seq: 1 })` (authoritative) and delivers each missed ball (`{ type: "ball", seq, matchId, isReplay: true, ball, scoreboard, ... }`) while tracking `client.lastDeliveredSeq`.
4. **Zero-Race Drain & Live Transition:**
   - Server synchronously sorts `client.buffer` by `seq`, delivers any event with `seq > client.lastDeliveredSeq`, flips `client.mode = 'live'`, and sends `replay_complete`.
5. **Client Auto-Reconnect & Heartbeat:**
   - `wsClient.js` reconnects on drop using exponential backoff + jitter (`1s → 2s → 4s → 8s → max 15s`) passing `since=<lastSeq>` and deduplicating incoming `seq <= lastSeq`.
   - Server sends native WebSocket `ping` heartbeats every `30s` and terminates unresponsive stale sockets cleanly.

---

## 6. Grounded Gemini AI Integration

- **Key Safety:** `GEMINI_API_KEY` lives **only** in server `.env`. React never calls Gemini directly.
- **Model Configuration:** Controlled by `GEMINI_MODEL` env variable (default `gemini-3.5-flash-lite` with fallback models via official `@google/genai` SDK) so updating models never requires code changes.
- **Grounding Context Builder (`buildMatchFacts(matchDoc, recentBalls)`):**
  Queries MongoDB for authoritative, compact facts:
  - Teams, format, status, venue, current innings, target, result
  - Current score (`runs/wickets`), overs, CRR, RRR
  - Striker, non-striker, current bowler stats, `topScorer`, `topBowler`
  - Last 10 balls (`displayOver`, batter, bowler, runs, extrasType, wicket)
- **System Prompt Guardrails:** Documented in [`docs/AI_PROMPTS.md`](./docs/AI_PROMPTS.md) (`MODERATION_SYSTEM_PROMPT`, `COMMENTARY_SYSTEM_PROMPT`, `ASK_MATCH_SYSTEM_PROMPT`).
- **Reliability & Usage Audit (`AiInteraction`):**
  - 15-second (`AI_TIMEOUT_MS`) `AbortController` timeout on Gemini calls.
  - Non-blocking asynchronous AI commentary (`simulator.tick()` broadcasts live ball immediately; Gemini updates `Ball.aiCommentary` + emits `ai_commentary_update`, falling back to deterministic cricket commentary on failure/timeout).
  - Ask the Match rate-limited (`20 req/min/user`), input-validated (`<= 300` chars), refuses off-topic/PII queries (`status: "refused"`), and logs every AI interaction (`kind`, `model`, `grounded`, `status`, `latencyMs`) in MongoDB `AiInteraction` with zero secrets stored.

---

## 7. Implementation Status & Phases

Aligned with `PROJECT_WORKFLOW.md`:

| Phase | Scope | Status |
| --- | --- | --- |
| **1–2** | Monorepo scaffold, Tailwind theme & complete React UI (`client/`) | Complete |
| **3** | JWT Auth, bcrypt & RBAC (`fan` / `admin` + `seedAdmin.js`) | Complete |
| **4** | Always-running cricket simulator (`Match`, `Ball`, scoring engine) | Complete |
| **5** | WebSocket server (`ws`) & zero-race missed-ball replay (`/ws?matchId=...&since=<seq>`) | Complete |
| **6** | Over prediction engine (`0-5`/`6-10`/`11+`), over locking & live leaderboard | Complete |
| **7** | Real-time Fan Chat (5 msgs/10s limit, `422` AI moderation) & grounded Gemini AI | Complete |
| **8** | Full-stack Frontend–Backend integration (mock data removed) | Complete |
| **9** | QA audit (`40/40` backend + 50-client WS load test + live MongoDB probe) | Complete |
| **10** | Production deployment readiness (Vercel, Render/Railway, MongoDB Atlas docs & hardening) | Complete |

---

## 9. Architecture Trade-offs & Scaling to 100,000 Fans

### Key Architectural Trade-offs
1. **Native `ws` + Per-Client Replay Buffer vs. Pure In-Memory Ring Buffer:** Storing every ball in MongoDB (`{ matchId, seq }` unique index) before broadcasting ensures zero lost deliveries across restarts, while attaching a client's temporary buffer before querying MongoDB prevents missing live balls that arrive mid-replay.
2. **Asynchronous Non-Blocking AI Commentary vs. Inline Generation:** Waiting 3–4 seconds for Gemini before emitting `'ball'` would violate the <1s live update SLO; instead, persisted balls fan out immediately and enriched `ai_commentary_update` frames arrive asynchronously (falling back to deterministic cricket templates if Gemini times out or hits quota).
3. **Rolling 500-Ball Retention for Endless `demo` Match:** Deleting demo balls older than `latestSeq - 500` on cycle resets keeps MongoDB Atlas M0 free-tier storage under ~2 MB indefinitely while preserving strictly increasing `latestSeq` for replay and deduplication.

### What Breaks First at 100,000 Concurrent Fans (and How to Scale)
1. **Single-Node Event Loop & Socket Memory (`ws` Fan-Out):** Serializing JSON and calling `ws.send()` synchronously across 100,000 sockets in one Node.js process will saturate single-core CPU and push p99 delivery latency past 1 second.
   - *Fix (G1):* Horizontally scale stateless WebSocket edge pods behind a load balancer and publish persisted ball events over **Redis Pub/Sub** (or Kafka), keeping ~10k–15k connections per node.
2. **MongoDB Reconnect Replay Stampede:** If a stadium/mobile network blips and 100,000 fans reconnect simultaneously with `?since=<seq>`, querying MongoDB `Ball.find` 100,000 times in 5 seconds will overwhelm primary DB connections.
   - *Fix:* Cache the latest 200 balls per active match in **Redis** (`ZRANGEBYSCORE`), coalesce identical `since` replay slices, and enforce jittered exponential backoff client-side (`wsReplayHelper.js`).
3. **AI & Per-User Rate Limiting:** In-memory rate-limit `Map` instances break across multiple pods, and calling Gemini per ball scales with matches while Ask the Match scales with active users.
   - *Fix:* Move chat/AI rate limiters to **Redis**, cache identical Ask the Match FAQ snapshots for 5–10s per `seq`, and run Gemini commentary once per delivery centrally (never per viewer).

---

## 10. Security & Performance Risk Matrix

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
