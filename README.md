# Krikbuzz Live

A full-stack, real-time cricket match centre built with **React + Vite + Tailwind CSS** (`client/`) and **Node.js + Express + MongoDB + `ws` + Google Gemini AI** (`server/`).

> **Status:** Complete full-stack implementation verified locally (unit, API contract, 50-client WebSocket load/replay, production build, and live MongoDB probe). Deployment manifests are configured for **Vercel** (frontend), **Render / Railway** (persistent backend), and **MongoDB Atlas**; live cloud verification is performed after provisioning production services.

---

## Tech Stack

- **Frontend (`client/`):** React 18, Vite 6, JavaScript, Tailwind CSS, React Router v6, Axios, native WebSocket (`wsClient`)
- **Backend (`server/`):** Node.js (>=20, ES modules), Express, MongoDB Atlas, Mongoose 8, `ws` WebSocket, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, dotenv
- **AI Integration (`server/` only):** Official `@google/genai` SDK (`gemini-3.5-flash-lite` default with multi-model fallback) with `AbortController` timeout and deterministic fallback commentary/stats

---

## Project Structure

```text
krikbuzz-live/
├── client/                         # React + Vite frontend (Vercel)
│   ├── src/
│   │   ├── components/             # ai, auth, chat, layout, match, predictions, ui
│   │   ├── context/                # AuthContext.jsx (JWT persistence + /auth/me)
│   │   ├── hooks/                  # useMatchWebSocket.js
│   │   ├── pages/                  # HomePage, MatchCentrePage, LeaderboardPage, CommunityPage, LoginPage, SignupPage, ProfilePage, AdminDashboardPage
│   │   ├── services/               # api.js (Axios + Bearer JWT), wsClient.js
│   │   └── utils/                  # authValidators.js, matchAdapter.js, wsReplayHelper.js
│   ├── tests/                      # Frontend unit tests (node --test)
│   ├── vercel.json                 # Vercel SPA rewrite + asset cache headers
│   ├── .env.example
│   └── package.json
├── server/                         # Persistent Node.js + Express + ws backend (Render / Railway)
│   ├── src/
│   │   ├── config/                 # env.js, db.js (Mongo pool + index sync), gemini.js
│   │   ├── controllers/            # authController, matchController, predictionController, chatController, aiController
│   │   ├── middleware/             # auth.js, errorHandler.js, rateLimit.js, validate.js
│   │   ├── models/                 # User, Match, Ball, Prediction, Chat, AiInteraction
│   │   ├── routes/                 # index.js, healthRoutes.js, authRoutes.js, matchRoutes.js
│   │   ├── scripts/                # seedAdmin.js
│   │   ├── services/               # authService, cricketScoringService, simulatorService, matchService, predictionService, leaderboardService, chatService, aiService
│   │   ├── utils/                  # AppError.js
│   │   ├── ws/                     # roomManager.js, wsServer.js
│   │   ├── app.js                  # Express app factory (trust proxy + CORS allowlist)
│   │   └── server.js               # Entrypoint (MongoDB + indexes + auto simulator + WS + graceful shutdown)
│   ├── tests/                      # API, WS replay, 50-client load, E2E journey & unit tests
│   ├── railway.json                # Railway persistent service deployment config
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── AI_PROMPTS.md               # Moderation, commentary & Ask the Match prompts + guardrails
│   ├── API_CONTRACT.md             # REST endpoints, request/response JSON & WS protocol
│   └── TEST_LOG.md                 # Executed checks, 50-client WS load metrics & results
├── .env.example                    # Combined placeholder env reference
├── .gitignore
├── ARCHITECTURE.md                 # System design, DB models, WS replay & AI usage
├── PROJECT_SPEC.md                 # Product requirements & role capabilities
├── PROJECT_WORKFLOW.md             # Mandatory GitHub workflow & reporting standards
└── render.yaml                     # Render persistent web service blueprint
```

---

## Local Setup & Installation

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/samaypandey184517/krikbuzz-live.git
cd krikbuzz-live

cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables (Never Commit `.env`)
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Environment Variables Reference
| Variable | Location | Secret? | Purpose |
| --- | --- | --- | --- |
| `MONGODB_URI` | Backend (`server`) | Yes | MongoDB / MongoDB Atlas connection string |
| `JWT_SECRET` | Backend (`server`) | Yes | Strong random secret (`>= 32` chars) for JWT signing |
| `GEMINI_API_KEY` | Backend (`server`) | Yes | Google Gemini API key (`@google/genai` on backend only) |
| `GEMINI_MODEL` | Backend (`server`) | No | Active model (`gemini-3.5-flash-lite`) |
| `AI_TIMEOUT_MS` | Backend (`server`) | No | Gemini request timeout ms (default `15000`) |
| `FRONTEND_URL` | Backend (`server`) | No | Comma-separated allowed CORS origins (e.g., `https://krikbuzz-live.vercel.app`) |
| `PORT` | Backend (`server`) | No | HTTP + WebSocket listen port (default `5000`) |
| `SIMULATOR_INTERVAL_MS` | Backend (`server`) | No | Auto-simulator interval ms (default `3000`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Backend (`server`) | Yes | Used solely by `npm run seed:admin` |
| `VITE_API_BASE_URL` | Frontend (`client`) | No | Public backend REST base URL (`/api` locally, `https://<backend>/api` on Vercel) |
| `VITE_WS_URL` | Frontend (`client`) | No | Public WebSocket endpoint (`ws://localhost:5000/ws` locally, `wss://<backend>/ws` on Vercel) |

> **Security Rule:** Never prefix server secrets (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `ADMIN_PASSWORD`) with `VITE_`. Only `VITE_API_BASE_URL` and `VITE_WS_URL` are embedded into the Vite frontend bundle.

### 3. Seed Admin Account & Run Locally
```bash
cd server
npm run seed:admin
npm run dev
```
In a second terminal:
```bash
cd client
npm run dev
```
- Backend API & WebSocket: `http://localhost:5000` (`GET /api/health` returns `{"status":"ok"}`)
- Frontend App: `http://localhost:5173`

---

## Feature Status Matrix

| Requirement | Status | Implementation Highlights |
| --- | --- | --- |
| **M1** Auth & Roles (`fan` / `admin`) | Complete | `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/users` (`admin`), `POST /api/matches/:id/simulate` (`admin` only), `bcrypt` + JWT + `seedAdmin.js` |
| **M2** Live Feed & Scoring | Complete | Monotonic `seq`, persistent `Ball` & `Match`, legal-ball overs (`4.3`), extras, wickets, CRR/RRR, rolling 500-ball demo retention |
| **M3** Realtime & Missed-Ball Replay | Complete | Native `ws` `/ws?matchId=<id>&since=<seq>`, <1s broadcast (`~19ms` avg across 50 clients), zero-race buffered replay-to-live transition, heartbeat & backoff reconnect |
| **M4** Predictions & Leaderboard | Complete | Buckets `0-5`, `6-10`, `11+`, server-side over lock, unique DB constraint, atomic `10 / 3 / 0` scoring on over completion, live leaderboard |
| **M5** Fan Chat & Moderation | Complete | Real-time WS chat, 5 msgs / 10s rate limit (`429`), AI + policy moderation rejecting abuse (`422`) without saving/broadcasting |
| **M6** Grounded Gemini AI | Complete | Async 1-line ball commentary (non-blocking + fallback) & grounded `POST /api/matches/:id/ask` calculating facts from MongoDB + refusing out-of-scope queries |
| **M7** Product Quality & UX | Complete | Mobile-first Tailwind UI, loading/empty/error/retry states, offline banner, reconnection status badge, semantic tabs & alerts |
| **G1** Multi-Instance Redis Pub/Sub | Not Implemented | Single persistent Node.js instance; Redis Pub/Sub scaling plan documented in `ARCHITECTURE.md` |
| **G2** AI Innings Summary | Not Implemented | Ball commentary & Ask the Match live; 3-highlight innings summary tracked for future iteration |

---

## Test Logins & Reviewer Access

- **Fan Account (Self-Service Signup):** Register any new fan at `/signup` (or `POST /api/auth/signup`), which immediately returns a JWT and unlocks Predictions, Fan Chat, and Ask the Match.
- **Admin Account (`role: "admin"`):** Sign up never grants admin access. Provision an admin account on the backend via:
  ```bash
  cd server && npm run seed:admin
  ```
  using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` configured in backend environment settings. Signing in with that account at `/login` unlocks `/admin` (Registered Users & Login Activity, Simulator Ball step via `POST /api/matches/:id/simulate`).

---

## AI Usage Log

- **SDK & Model:** Official `@google/genai` JavaScript SDK configured on backend only with `GEMINI_MODEL=gemini-3.5-flash-lite` (fallback to `gemini-3.5-flash`, `AI_TIMEOUT_MS=15000`).
- **Runtime Grounding & Audit (`AiInteraction`):** Every ball commentary generation (`kind: "commentary"`), Ask the Match query (`kind: "ask_match"`), and moderation check (`MODERATION_SYSTEM_PROMPT`) is logged in MongoDB `aiinteractions` with `model`, `grounded`, `status` (`ok` / `fallback` / `refused`), and `latencyMs` — zero user PII or API keys are ever logged or sent to Gemini. See [docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md) for exact prompts.
- **Automated Verification:** Tested with deterministic mocked Gemini responses for errors, `AI_TIMEOUT`, `422` moderation rejections, and grounded top-scorer retrieval, plus live smoke tests against `gemini-3.5-flash-lite` (`~3.3–4.1s` response latency).

---

## Testing Commands

```bash
# Backend unit, integration, API contract, E2E journey & 50-client WS load tests
cd server
npm test

# Frontend unit tests & Vite production build
cd client
node --test tests/*.test.js
npm run build
```

See [docs/TEST_LOG.md](./docs/TEST_LOG.md) for all executed checks and measured metrics, [docs/API_CONTRACT.md](./docs/API_CONTRACT.md) for endpoint payloads, [ARCHITECTURE.md](./ARCHITECTURE.md) for Mongoose schemas & WebSocket replay mechanics, and [docs/AI_PROMPTS.md](./docs/AI_PROMPTS.md) for grounded AI prompt rules and `AiInteraction` audit logging.

---

## Production Deployment Guide

### Step 1: Database — MongoDB Atlas
1. Create a MongoDB Atlas cluster and database user with read/write privileges on `krikbuzz_live`.
2. Allow network access from your backend service (Render/Railway outbound IPs or restricted CIDR; `0.0.0.0/0` only if required by dynamic platform IPs).
3. Copy the SRV connection string (`mongodb+srv://...`) into `MONGODB_URI`.
4. Database indexes (`User.email`, `Ball.{matchId,seq}`, `Prediction.{userId,matchId,matchCycle,innings,over}`, `Chat`, `AiInteraction`) are automatically verified on boot via `ensureDatabaseIndexes()` in `server/src/config/db.js`.

### Step 2: Backend — Render or Railway (Persistent Web Service)
Krikbuzz Live requires a **persistent** WebSocket + interval simulator host (do not deploy the Express/WS backend as serverless functions).

- **Option A — Render (`render.yaml`):**
  1. Connect the GitHub repository in Render (**New -> Blueprint** or **Web Service** with Root Directory `server`).
  2. Build Command: `npm install --omit=dev` | Start Command: `npm start` | Health Check Path: `/api/health`.
  3. Set backend environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `FRONTEND_URL`, `SIMULATOR_INTERVAL_MS=3000`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- **Option B — Railway (`server/railway.json`):**
  1. Create a Railway service pointing to `server/` root directory.
  2. Railway automatically uses `server/railway.json` (`startCommand: "npm start"`, `healthcheckPath: "/api/health"`).
  3. Configure the exact same backend environment variables in Railway Variables.
- After the first deploy is healthy, run the one-time admin seed command in the Render/Railway shell:
  ```bash
  npm run seed:admin
  ```

### Step 3: Frontend — Vercel (`client/vercel.json`)
1. Import the GitHub repository in Vercel and set **Root Directory** to `client`.
2. Framework Preset: **Vite** | Build Command: `npm run build` | Output Directory: `dist`.
3. `client/vercel.json` automatically configures SPA routing rewrites (`/(.*) -> /index.html`).
4. Set Vercel Environment Variables:
   - `VITE_API_BASE_URL=https://<your-render-or-railway-domain>/api`
   - `VITE_WS_URL=wss://<your-render-or-railway-domain>/ws`
5. Deploy, then copy the final Vercel URL (`https://<your-app>.vercel.app`) back into the backend's `FRONTEND_URL` env variable and restart/redeploy the backend so strict CORS allows the live frontend origin.

### Step 4: Post-Deployment Live Verification Checklist (10 Checks)
Run these checks against your live URLs (never mark cloud deployment complete before confirming each):
1. Open the live Vercel URL and navigate `/`, `/matches/demo`, `/leaderboard`, `/community` (plus hard browser refresh on deep links to verify `vercel.json` SPA rewrites).
2. Verify `GET https://<backend-domain>/api/health` returns `{"status":"ok"}`.
3. Test **Signup** (`/signup`) and **Login** (`/login`) + page reload (`GET /api/auth/me` session persistence).
4. Confirm the **always-running live simulator** automatically advances balls every ~3s on `/matches/demo`.
5. Confirm **WebSocket connection** (`Connected` badge + live ball updates without manual refresh).
6. Test **Reconnect & replay** (toggle browser DevTools Offline for 10s, then back Online -> confirm missed balls replay in sequence with zero duplicates).
7. Submit an **Over Prediction** before an over begins, verify it locks when the over starts, and confirm points award (`10` / `3` / `0`) on leaderboard once the over completes.
8. Send a **Fan Chat** message (verify real-time delivery + test `422` abusive rejection + >5 msgs/10s `429` rate limit).
9. Test **Ask the Match** with `"Who is the top scorer?"` and an out-of-scope question.
10. Repeat critical checks in an **Incognito browser window** to verify clean-cache JWT auth, CORS, and WebSocket behavior.

---

## Known Limitations

- **Live Cloud Hosting:** Production deployment manifests (`render.yaml`, `server/railway.json`, `client/vercel.json`) are prepared and local MongoDB + automated tests passed, while external cloud provisioning (Vercel, Render/Railway, MongoDB Atlas) and the 10 live post-deployment URL checks are completed once deployed.
- **Single-Instance Simulator & Rate Limiter:** The cricket simulator queue and HTTP rate-limiter counters run in-memory per Node.js process, so the backend must run as a single persistent WebSocket instance (horizontal scaling later would use Redis Pub/Sub and a distributed rate-limit store).
- **Admin UI Scope:** Backend `POST /api/matches/:id/simulate` and `GET /api/auth/admin-check` are live and RBAC-protected, whereas full admin match creation and chat soft-delete write endpoints from Section 9 of `docs/API_CONTRACT.md` remain future enhancements.
- **Synthetic Demo Match:** Unless additional matches are added directly in MongoDB, the continuous simulator runs the synthetic `demo` match (`IND` vs `AUS`, 5 overs per innings cycle).
