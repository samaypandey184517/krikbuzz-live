# Krikbuzz Live

A real-time cricket match centre built as two independent applications (**React + Vite** frontend and **Node.js + Express + MongoDB + WebSocket** backend).

> **Current Phase:** Phase 7 Complete — Real-Time Fan Chat (`POST /api/matches/:id/chat`, 5 msgs / 10s rate limit, AI moderation rejecting abusive messages with HTTP `422`, WebSocket broadcast), Async AI Ball Commentary (`@google/genai` + fallback on failure/timeout), and Grounded Ask the Match (`POST /api/matches/:id/ask`). See [AI Prompts & Guardrails](docs/AI_PROMPTS.md).

---

## Tech Stack

- **Frontend (`client/`):** React 18, Vite, JavaScript, Tailwind CSS, React Router, Axios
- **Backend (`server/`):** Node.js (ES modules), Express, MongoDB, Mongoose, `ws` WebSocket, JWT (`jsonwebtoken`), `bcrypt`, Helmet, CORS, dotenv, `@google/genai` (`gemini-flash-latest`)
- **AI (Phase 7):** Official Google Gemini JavaScript SDK (`@google/genai`), server-side only, timeout-guarded, strictly grounded on MongoDB match state with deterministic fallbacks

---

## Project Structure

```text
krikbuzz-live/
├── client/                  # Independent React + Vite frontend
│   ├── src/
│   │   ├── components/      # layout, match, predictions, chat, ai, admin, ui
│   │   ├── context/         # Auth, Socket & Match contexts (upcoming)
│   │   ├── hooks/           # Custom React hooks (upcoming)
│   │   ├── pages/           # HomePage, NotFoundPage (+ upcoming pages)
│   │   ├── services/        # api.js (Axios instance)
│   │   └── utils/           # Helpers (upcoming)
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                  # Independent Node.js + Express backend
│   ├── src/
│   │   ├── config/          # env.js, db.js
│   │   ├── controllers/     # HTTP handlers (upcoming)
│   │   ├── middleware/      # errorHandler.js (+ auth/validation upcoming)
│   │   ├── models/          # Mongoose schemas (upcoming)
│   │   ├── routes/          # index.js, healthRoutes.js
│   │   ├── scripts/         # seedAdmin.js (upcoming)
│   │   ├── services/        # Business logic (upcoming)
│   │   ├── utils/           # Helpers (upcoming)
│   │   ├── ws/              # WebSocket rooms & replay (upcoming)
│   │   ├── app.js           # Express app factory (for testing)
│   │   └── server.js        # HTTP server entrypoint
│   ├── tests/               # Automated backend tests (node --test)
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── API_CONTRACT.md      # REST & WebSocket contract
│   └── TEST_LOG.md          # Verification history & actual results
├── .env.example             # Combined placeholder env reference
├── .gitignore
├── ARCHITECTURE.md          # System architecture & schemas
├── PROJECT_SPEC.md          # Product requirements & acceptance criteria
└── PROJECT_WORKFLOW.md      # Mandatory GitHub workflow rules
```

---

## Quick Start (Local Development)

### 1. Configure Environment Variables
Copy the placeholder templates (never commit real `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Fill in `MONGODB_URI`, `JWT_SECRET`, and (later) `GEMINI_API_KEY` inside `server/.env`.

### 2. Run the Backend (`server/`)
```bash
cd server
npm install
npm run dev
```
Backend runs at `http://localhost:5000`. Verify health:
```bash
curl http://localhost:5000/api/health
# Expected: {"status":"ok"}
```

### 3. Run the Frontend (`client/`)
Open a second terminal:
```bash
cd client
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`. Vite proxies `/api` and `/ws` requests to `http://localhost:5000`.

---

## Available Scripts

### Backend (`server/`)
- `npm run dev` — Start server with Node file watcher (`node --watch src/server.js`)
- `npm start` — Start production server
- `npm run seed:admin` — Seed an admin account safely from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`
- `npm test` — Run backend tests (`node --test`)

### Frontend (`client/`)
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

---

## Documentation

- [PROJECT_SPEC.md](./PROJECT_SPEC.md) — Product requirements & roles
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, DB schemas, WS replay & AI plan
- [PROJECT_WORKFLOW.md](./PROJECT_WORKFLOW.md) — Mandatory GitHub workflow rules
- [docs/API_CONTRACT.md](./docs/API_CONTRACT.md) — REST & WebSocket contracts
- [docs/TEST_LOG.md](./docs/TEST_LOG.md) — Executed tests and actual results
