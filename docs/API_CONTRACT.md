# Krikbuzz Live — API & WebSocket Contract (`docs/API_CONTRACT.md`)

> **Status:** Draft v1.0 — Awaiting user approval before implementation.
> **Compatibility Notice:** No original challenge specification file was found inside this repository. If you have an original challenge document specifying exact route paths, HTTP methods, or JSON field names, please share it before Phase 1 so this contract can be matched verbatim.

---

## 1. Conventions

- **Base URL (REST):** `/api`
- **WebSocket Endpoint:** `/ws`
- **Content-Type:** `application/json`
- **Authentication:** `Authorization: Bearer <jwt_token>`
- **Timestamps:** ISO-8601 UTC strings (e.g., `"2026-12-21T18:30:00.000Z"`).
- **IDs:** MongoDB ObjectId strings.

### Standard Success Envelope
```json
{
  "success": true,
  "data": {}
}
```

### Standard Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error description",
    "details": []
  }
}
```

### Common HTTP Status & Error Codes
| Status | Code | Meaning |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Missing or invalid input fields / invalid `matchId` |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid JWT |
| `403` | `FORBIDDEN` | Valid user, but lacks required role (`admin`) |
| `404` | `NOT_FOUND` | Match, ball, message, or user not found |
| `409` | `CONFLICT` / `OVER_LOCKED` / `EMAIL_EXISTS` | Duplicate email or prediction submitted after over started |
| `429` | `RATE_LIMITED` | Too many requests (auth, chat, or Ask AI) |
| `502` | `AI_UNAVAILABLE` | Upstream Gemini request failed (with fallback metadata if applicable) |
| `500` | `INTERNAL_ERROR` | Unexpected server error (no stack trace in production) |

---

## 2. Health Check

### `GET /api/health`
- **Auth:** Public
- **Response `200`:**
```json
{
  "status": "ok"
}
```

---

## 3. Authentication (`/api/auth`)

### `POST /api/auth/signup` (Alias: `POST /api/auth/register`)
- **Auth:** Public (rate-limited)
- **Note:** Always assigns `role: "fan"`. Any `role` sent in body is ignored.
- **Request Body:**
```json
{
  "name": "Rahul Sharma",
  "email": "rahul@example.com",
  "password": "StrongPassword123!"
}
```
- **Response `201`:**
```json
{
  "success": true,
  "token": "<jwt>",
  "user": {
    "id": "6767...",
    "name": "Rahul Sharma",
    "email": "rahul@example.com",
    "role": "fan",
    "totalPoints": 0
  },
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "6767...",
      "name": "Rahul Sharma",
      "email": "rahul@example.com",
      "role": "fan",
      "totalPoints": 0
    }
  }
}
```

### `POST /api/auth/login`
- **Auth:** Public (rate-limited)
- **Request Body:**
```json
{
  "email": "rahul@example.com",
  "password": "StrongPassword123!"
}
```
- **Response `200`:** Same shape as `/signup` (`token`, `user`, and `data`).

### `GET /api/auth/me`
- **Auth:** `fan` or `admin`
- **Response `200`:** Returns the safe authenticated user object (`id`, `name`, `email`, `role`, `lastLoginAt`, `loginCount`, `createdAt`; never `passwordHash`).

### `GET /api/auth/users`
- **Auth:** `admin` only (`401` unauthenticated, `403 FORBIDDEN` if `role !== "admin"`)
- **Query Params:** `?limit=100` (max `250`)
- **Response `200`:** `{ "success": true, "data": { "users": [...], "totalUsers": 12 } }` (safe user summaries with `lastLoginAt`, `loginCount`, `createdAt`; never exposes `passwordHash`).
```json
{
  "success": true,
  "user": {
    "id": "6767...",
    "name": "Rahul Sharma",
    "email": "rahul@example.com",
    "role": "fan",
    "totalPoints": 24,
    "exactPredictions": 2,
    "predictionsCount": 4,
    "currentStreak": 1
  },
  "data": {
    "user": {
      "id": "6767...",
      "name": "Rahul Sharma",
      "email": "rahul@example.com",
      "role": "fan",
      "totalPoints": 24,
      "exactPredictions": 2,
      "predictionsCount": 4,
      "currentStreak": 1
    }
  }
}
```

### `GET /api/auth/admin-check`
- **Auth:** `admin` only (`403 FORBIDDEN` for `fan`)
- **Response `200`:** `{ "success": true, "data": { "authorized": true, "role": "admin" } }`

---

## 4. Matches & Scoreboard (`/api/matches`)

### `GET /api/matches`
- **Auth:** Public
- **Query Params:** `?status=live` (optional: `scheduled`, `live`, `innings_break`, `paused`, `completed`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "matches": [
      {
        "id": "6768...",
        "title": "India vs Australia — 1st T20I",
        "format": "T20",
        "totalOvers": 20,
        "venue": "Wankhede Stadium, Mumbai",
        "status": "live",
        "latestSeq": 27,
        "currentInnings": 1,
        "teams": {
          "home": { "name": "India", "shortName": "IND" },
          "away": { "name": "Australia", "shortName": "AUS" }
        },
        "scoreboardSummary": {
          "battingTeam": "IND",
          "runs": 42,
          "wickets": 1,
          "overs": "4.3",
          "crr": 9.33,
          "rrr": null,
          "target": null
        }
      }
    ]
  }
}
```

### `GET /api/matches/:matchId` (supports `:id = "demo"` or ObjectId)
- **Auth:** Public
- **Response `200`:** Returns full match document (`id`, `slug`, `isDemo`, `demoNotice`, `status`, `currentInnings`, `latestSeq`, `target`, `result`, `innings`, `summary`).

### `GET /api/matches/:id/balls?since=<seq>` (Phase 4 Replay-Ready Endpoint)
- **Auth:** Public
- **Query Params:**
  - `since` (optional non-negative integer, default `0`) — fetch all balls with `seq > since` sorted ascending
  - `limit` (optional int, default `200`, max `500`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "matchId": "demo",
    "since": 0,
    "latestSeq": 27,
    "balls": [
      {
        "id": "6769...",
        "matchId": "demo",
        "seq": 1,
        "innings": 1,
        "over": 0,
        "ballNumber": 1,
        "displayOver": "0.1",
        "batter": "R. Sharma (Demo)",
        "bowler": "M. Starc (Demo)",
        "runs": 4,
        "runsBat": 4,
        "extras": 0,
        "extrasType": "none",
        "isLegal": true,
        "wicket": false,
        "isDemo": true,
        "commentary": "FOUR! Crisp boundary by R. Sharma (Demo) off M. Starc (Demo). (Simulated)",
        "createdAt": "2026-12-23T19:15:00.000Z"
      }
    ],
    "hasMore": false
  }
}
```

### `GET /api/matches/:matchId/commentary` (Upcoming / Extended Alias)
- **Auth:** Public
- **Query Params:**
  - `afterSeq` (optional int) — fetch missed balls strictly after `afterSeq` ascending (REST fallback for replay)
  - `beforeSeq` (optional int) — paginate older commentary descending
  - `limit` (optional int, default `30`, max `100`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "matchId": "6768...",
    "latestSeq": 27,
    "balls": [
      {
        "id": "6769...",
        "seq": 27,
        "innings": 1,
        "overNumber": 4,
        "ballInOver": 3,
        "displayOver": "4.3",
        "batter": "V. Kohli",
        "nonStriker": "S. Yadav",
        "bowler": "M. Starc",
        "runsBat": 4,
        "extras": { "type": "none", "runs": 0 },
        "totalRuns": 4,
        "isLegalDelivery": true,
        "isWicket": false,
        "wicket": null,
        "isBoundary": true,
        "eventType": "ball",
        "commentary": "FOUR! Driven cleanly through the covers.",
        "aiCommentary": "Classy cover drive off Starc — India racing past 40!",
        "aiStatus": "ready",
        "scoreSnapshot": {
          "runs": 42,
          "wickets": 1,
          "legalBalls": 27,
          "overs": "4.3",
          "crr": 9.33,
          "rrr": null
        },
        "createdAt": "2026-12-21T18:30:00.000Z"
      }
    ],
    "hasMore": true
  }
}
```

### `GET /api/matches/:matchId/scorecard`
- **Auth:** Public
- **Response `200`:** Full batting, bowling, extras, and fall-of-wickets tables for innings 1 and 2.

---

## 5. Predictions (`/api/matches/:id/predictions`)

### `POST /api/matches/:id/predictions`
- **Auth:** `fan` or `admin` (authenticated users only; `401` if unauthenticated)
- **Behavior:** Submits a single over prediction before the target over begins. Returns `409 OVER_LOCKED` immediately once the over starts (any legal or extra ball) or completes, and `409 DUPLICATE_PREDICTION` if the fan already predicted that `(matchId, matchCycle, innings, over)`.
- **Request Body:**
```json
{
  "innings": 1,
  "over": 5,
  "bucket": "6-10"
}
```
- **Allowed Buckets:** `"0-5"`, `"6-10"`, `"11+"`
- **Scoring Rules (Settled once when over completes):**
  - **Correct bucket:** `+10` points
  - **Adjacent bucket** (`0-5` ↔ `6-10` or `6-10` ↔ `11+`): `+3` points
  - **Incorrect bucket** (`0-5` ↔ `11+`): `0` points
- **Response `201`:**
```json
{
  "success": true,
  "prediction": {
    "id": "6770...",
    "userId": "6767...",
    "matchId": "demo",
    "matchCycle": 1,
    "innings": 1,
    "over": 5,
    "bucket": "6-10",
    "status": "pending",
    "pointsAwarded": 0
  },
  "data": { "prediction": { "...": "same" } }
}
```

### `GET /api/matches/:id/predictions/me`
- **Auth:** `fan` or `admin`
- **Response `200`:** Returns logged-in user's predictions for that match (including `actualRuns`, `actualBucket`, `isCorrect`, and `pointsAwarded` once settled).

---

## 6. Leaderboard (`/api/leaderboard`)

### `GET /api/leaderboard`
- **Auth:** Public (uses `optionalAuth` to return `myRank`)
- **Query Params:** `?limit=20` (max `100`)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "scope": "global",
    "entries": [
      {
        "rank": 1,
        "userId": "6767...",
        "name": "Rahul Sharma",
        "totalPoints": 42,
        "exactPredictions": 3,
        "predictionsCount": 4,
        "accuracyPercent": 75,
        "currentStreak": 2
      }
    ],
    "myRank": null
  }
}
```

### `GET /api/matches/:id/leaderboard`
- **Auth:** Public
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "scope": "match",
    "matchId": "demo",
    "entries": [
      {
        "rank": 1,
        "userId": "6767...",
        "name": "Rahul Sharma",
        "totalPoints": 20,
        "correctPredictions": 2,
        "predictionsCount": 2,
        "accuracyPercent": 100
      }
    ]
  }
}
```

---

## 7. Fan Chat (`/api/matches/:matchId/chat`)

### `GET /api/matches/:matchId/chat`
- **Auth:** Public
- **Query Params:** `?limit=50` (max `100`), `?before=<isoTimestamp>` (optional pagination)
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "6771...",
        "matchId": "6768...",
        "userId": "6767...",
        "username": "Rahul Sharma",
        "role": "fan",
        "message": "What a shot!!",
        "isDeleted": false,
        "createdAt": "2026-12-21T18:31:00.000Z"
      }
    ]
  }
}
```

### `POST /api/matches/:id/chat`
- **Auth:** `fan` or `admin` (`401` if unauthenticated)
- **Rate Limit:** Maximum **5 messages per user per 10 seconds** (`429 RATE_LIMITED`)
- **Request Body:** `{ "text": "What a great shot!" }` (`1..300` chars)
- **Moderation:** Checked BEFORE saving or broadcasting. Abusive/unsafe messages are rejected with **HTTP `422 MODERATION_REJECTED`** and are never stored in MongoDB or broadcast over WebSocket.
- **Response `201`:**
```json
{
  "success": true,
  "message": {
    "id": "6771...",
    "matchId": "demo",
    "userId": "6767...",
    "username": "Rahul Sharma",
    "role": "fan",
    "text": "What a great shot!",
    "moderationStatus": "approved",
    "createdAt": "2026-12-23T19:30:00.000Z"
  },
  "data": { "message": { "...": "same" } }
}
```
Approved messages are immediately broadcast on `/ws` as `{ "type": "chat_message", "data": <message> }`.

---

## 8. AI Features (`/api/matches/:id/ask`, Async Commentary)

Prompt templates and safety guardrails are documented in [`docs/AI_PROMPTS.md`](./AI_PROMPTS.md).

### `POST /api/matches/:id/ask` (also `/api/matches/:id/ai/ask`)
- **Auth:** `fan` or `admin` (rate-limited: 20 req / min / user)
- **Request Body:**
```json
{
  "question": "Who is the top scorer?"
}
```
- **Grounding & Guardrails:**
  - Retrieves factual match & player stats from MongoDB (`Match` + `Ball`) and computes `topScorer` server-side before calling Gemini (`gemini-3.5-flash-lite` via `@google/genai`).
  - Only factual match data is sent to Gemini (zero user PII or secrets).
  - Unsupported/off-topic/PII questions return `status: "refused"`.
  - Scheduled matches or zero-run states return explicit unavailable-data messages.
  - Falls back deterministically on Gemini failure/timeout.
- **Response `200`:**
```json
{
  "success": true,
  "answer": "R. Sharma is currently the top scorer for IND with 48 runs off 21 balls.",
  "data": {
    "question": "Who is the top scorer?",
    "answer": "R. Sharma is currently the top scorer for IND with 48 runs off 21 balls.",
    "grounded": true,
    "status": "ok",
    "model": "gemini-3.5-flash-lite"
  }
}
```

### Async Ball AI Commentary
- Triggered asynchronously right after `simulator.tick()` saves a `Ball` and emits `{ "type": "ball", ... }` — never blocks live ball delivery.
- Generates 1 concise sentence strictly from the single ball's persisted data, updates `Ball.aiCommentary` + `Ball.aiStatus`, and broadcasts `{ "type": "ai_commentary_update", "matchId", "seq", "aiCommentary", "aiStatus" }`.
- Uses deterministic fallback commentary whenever Gemini is unconfigured, errors, or exceeds `AI_TIMEOUT_MS` (default `8000`ms).

---

## 9. Admin Controls (`POST /api/matches/:id/simulate` & `/api/admin`)

All endpoints require `Authorization: Bearer <token>` AND `role === "admin"`.

| Method & Path | Purpose | Request Body (key fields) |
| --- | --- | --- |
| `POST /api/matches/:id/simulate` | Advance match by 1 ball (random weighted outcome if `{}` or custom delivery), persist `Ball`, broadcast WS, queue AI commentary, and settle completed over | `{}` or `{ runsBat?, extrasType?, extras?, wicket?, wicketKind? }` |
| `POST /api/admin/matches` | Create a new match | `{ title, format, totalOvers, venue, teams, toss }` |
| `PATCH /api/admin/matches/:matchId` | Update match metadata / status | `{ status, venue, ... }` |
| `POST /api/admin/matches/:matchId/simulator/start` | Start/resume auto ball simulator | `{ intervalMs?: 3000, seed?: "demo-1" }` |
| `POST /api/admin/matches/:matchId/simulator/pause` | Pause simulator | `{}` |
| `POST /api/admin/matches/:matchId/simulator/step` | Deliver exactly 1 simulated ball | `{}` |
| `POST /api/admin/matches/:matchId/balls` | Manually record a custom ball event | `{ runsBat, extraType?, extraRuns?, isWicket?, wicketKind?, fielder? }` |
| `DELETE /api/admin/matches/:matchId/chat/:messageId` | Soft-delete/hide a chat message | — |

---

## 10. WebSocket Protocol (`/ws`)

All messages are UTF-8 JSON with shape `{ "type": "...", ... }`.

### 10.1 Connection URL & Query Parameters
- **URL:** `/ws?matchId=<matchId>&since=<seq>`
  - `matchId` (required): `"demo"` or a valid MongoDB Match ObjectId.
  - `since` (optional, default `0`): Non-negative integer representing the client's last received sequence number.
  - Invalid parameters or unknown `matchId` return `{ "type": "error", "code": "...", "message": "..." }` and close with code `1008`.

### 10.2 Ball Event JSON Format (Server → Client)
Every replayed and live ball is delivered after successful MongoDB persistence in this exact format:
```json
{
  "type": "ball",
  "seq": 105,
  "matchId": "demo",
  "isReplay": false,
  "ball": { "...": "persisted Ball document" },
  "scoreboard": { "runs": 42, "wickets": 1, "overs": "4.3", "crr": 9.33, "rrr": null, "target": null },
  "matchStatus": "live",
  "matchCycle": 1,
  "target": null,
  "result": null
}
```

### 10.3 Replay & Zero-Race Transition Procedure
1. Server accepts the WebSocket connection and **immediately** attaches the client to the `matchId` room in `replaying` mode (live broadcasts push into a per-client buffer).
2. Server queries MongoDB for all persisted `Ball` documents with `matchId` and `seq > since`, sorted ascending by `seq`.
3. Server delivers missed balls in ascending order (`isReplay: true`), tracking `client.lastDeliveredSeq` per client.
4. Server synchronously sorts and drains the client's buffered live events, ignoring any `seq <= client.lastDeliveredSeq`, and atomically flips the client to `live` mode.
5. Server emits `{ "type": "replay_complete", "matchId", "latestSeq", "scoreboard", "matchStatus", "matchCycle", "target", "result" }`.

### 10.4 Reconnection & Heartbeat Behavior
- **Client Reconnect:** On unexpected close, the client reconnects with exponential backoff + jitter (`1s → 2s → 4s → 8s → max 15s`) passing its latest `since=<lastSeq>`. Duplicate/outdated `seq <= lastSeq` messages are ignored client-side.
- **Server Heartbeat:** Server sends native WebSocket `ping` every `30000ms` (configurable in tests). Clients responding with `pong` stay alive; stale unresponsive sockets are terminated and removed from rooms.

### 10.5 Optional Keepalive Frame
- Client → Server: `{ "type": "ping" }`
- Server → Client: `{ "type": "pong" }`

*(Additional WebSocket event types for prediction settlement, fan chat, and AI commentary updates will be added in Phases 6–8.)*
