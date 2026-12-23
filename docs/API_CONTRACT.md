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
- **Response `200`:**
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

## 5. Predictions (`/api/matches/:matchId/predictions`)

### `POST /api/matches/:matchId/predictions`
- **Auth:** `fan` or `admin`
- **Behavior:** Creates or updates user's prediction for an unlocked upcoming over. Returns `409 OVER_LOCKED` if `targetOver` has already started or completed.
- **Request Body:**
```json
{
  "innings": 1,
  "targetOver": 6,
  "predictedRuns": 9,
  "predictedWickets": 0,
  "predictedBoundary": true
}
```
- **Response `201` (or `200` on update before lock):**
```json
{
  "success": true,
  "data": {
    "prediction": {
      "id": "6770...",
      "matchId": "6768...",
      "innings": 1,
      "targetOver": 6,
      "predictedRuns": 9,
      "predictedWickets": 0,
      "predictedBoundary": true,
      "status": "pending",
      "pointsAwarded": 0
    }
  }
}
```

### `GET /api/matches/:matchId/predictions/me`
- **Auth:** `fan` or `admin`
- **Response `200`:** Returns logged-in user's predictions for that match (including `actual`, `pointsAwarded`, and `breakdown` once settled).

### `GET /api/predictions/me`
- **Auth:** `fan` or `admin`
- **Response `200`:** Returns logged-in user's prediction history across all matches (for `ProfilePage`).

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

### `GET /api/matches/:matchId/leaderboard`
- **Auth:** Public (uses `optionalAuth` to return `myRank`)
- **Response `200`:** Same shape with `scope: "match"` and `matchId`.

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

### `POST /api/matches/:matchId/chat`
- **Auth:** `fan` or `admin` (rate-limited: 5 msgs / 10 sec / user)
- **Request Body:** `{ "message": "What a shot!!" }`
- **Response `201`:** Created message object (also broadcast over WebSocket as `chat_message`).

---

## 8. AI Features (`/api/matches/:matchId/ai`)

### `POST /api/matches/:matchId/ai/ask`
- **Auth:** `fan` or `admin` (rate-limited: 10 req / min / user)
- **Request Body:**
```json
{
  "question": "How many runs does India need and what is the required run rate?"
}
```
- **Response `200`:**
```json
{
  "success": true,
  "data": {
    "question": "How many runs does India need and what is the required run rate?",
    "answer": "It is still the 1st innings, so there is no target or required run rate yet. India are 42/1 after 4.3 overs at a current run rate of 9.33.",
    "grounded": true,
    "status": "ok",
    "model": "gemini-2.0-flash",
    "asOfSeq": 27
  }
}
```

### `POST /api/admin/matches/:matchId/balls/:seq/ai-commentary`
- **Auth:** `admin` only
- **Purpose:** Manually generate or regenerate Gemini commentary for a specific ball.
- **Response `200`:** Updated `aiCommentary` and `aiStatus` (also broadcast via `ai_commentary_update`).

---

## 9. Admin Controls (`/api/admin`)

All endpoints require `Authorization: Bearer <token>` AND `role === "admin"`.

| Method & Path | Purpose | Request Body (key fields) |
| --- | --- | --- |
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

### 10.1 Client → Server Messages

| Type | Payload | Purpose |
| --- | --- | --- |
| `auth` | `{ "type": "auth", "token": "<jwt>" }` | Authenticate socket without putting JWT in URL logs |
| `subscribe` | `{ "type": "subscribe", "matchId": "<id>", "lastSeq": 0 }` | Join a match room; optionally trigger catch-up if `lastSeq > 0` |
| `sync` | `{ "type": "sync", "matchId": "<id>", "lastSeq": 12 }` | Request missed balls strictly after `lastSeq` |
| `unsubscribe` | `{ "type": "unsubscribe", "matchId": "<id>" }` | Leave current match room |
| `chat_send` | `{ "type": "chat_send", "matchId": "<id>", "message": "..." }` | Optional WS chat send (requires prior `auth`, same validation & rate limit as REST) |
| `ping` | `{ "type": "ping" }` | Optional app-level keepalive (in addition to native WS ping/pong) |

### 10.2 Server → Client Messages

| Type | Payload | When Sent |
| --- | --- | --- |
| `auth_ok` | `{ "type": "auth_ok", "user": { "id", "name", "role" } }` | After valid `auth` |
| `subscribed` | `{ "type": "subscribed", "matchId", "latestSeq", "scoreboard" }` | After `subscribe` |
| `ball_event` | `{ "type": "ball_event", "matchId", "data": <BallEvent>, "scoreboard": <Scoreboard> }` | Live ball delivered |
| `replay_batch` | `{ "type": "replay_batch", "matchId", "balls": [<BallEvent>...], "fromSeq", "toSeq" }` | Missed balls chunk (up to 50) |
| `replay_complete` | `{ "type": "replay_complete", "matchId", "latestSeq", "scoreboard" }` | End of replay sync |
| `resync_required` | `{ "type": "resync_required", "matchId", "latestSeq", "scoreboard", "recentBalls": [...] }` | Missed gap > 200 balls |
| `match_status` | `{ "type": "match_status", "matchId", "status", "result", "currentInnings" }` | Pause / innings break / end |
| `over_complete` | `{ "type": "over_complete", "matchId", "innings", "overNumber", "summary" }` | End of every over |
| `prediction_settled` | `{ "type": "prediction_settled", "matchId", "innings", "targetOver", "actual", "settledCount" }` | Predictions scored for over |
| `leaderboard_update` | `{ "type": "leaderboard_update", "matchId", "topEntries": [...] }` | After settlement |
| `chat_message` | `{ "type": "chat_message", "matchId", "data": <ChatMessage> }` | New fan chat message |
| `chat_deleted` | `{ "type": "chat_deleted", "matchId", "messageId" }` | Admin removed message |
| `ai_commentary_update` | `{ "type": "ai_commentary_update", "matchId", "seq", "aiCommentary", "aiStatus" }` | Async Gemini commentary ready |
| `pong` | `{ "type": "pong" }` | Reply to `ping` |
| `error` | `{ "type": "error", "code": "...", "message": "..." }` | Invalid payload / unauthorized / rate limit |
