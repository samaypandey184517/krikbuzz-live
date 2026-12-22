# Krikbuzz Live — Test Log (`docs/TEST_LOG.md`)

Records all executed verification checks, commands, and actual results per development phase.

---

## Phase 1 — Initial Project Architecture (`chore: initialize project architecture`)

**Date:** 2026-12-22  
**Environment:** Windows, Node.js `v22.14.0`, npm `10.9.2`

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Backend dependency install | `Set-Location server; npm install --no-audit --no-fund` | **PASS** | Added 164 packages in 20s (deprecation warnings from `bcrypt@5.1.1` transitive deps; upgrade to `bcrypt@6` tracked for hardening phase). |
| Frontend dependency install | `Set-Location client; npm install --no-audit --no-fund` | **PASS** | Added 154 packages in 18s. |
| Native `bcrypt` smoke check | `node -e "import('bcrypt')..."` | **PASS** | Printed `bcrypt ok` (hash + compare succeeded on Node 22). |
| Backend tests (`node --test`) | `Set-Location server; npm test` | **PASS** | `2/2` passed in `384.85ms`: `GET /api/health` returned exact `{ status: "ok" }` (`200`); unknown route returned `404` error envelope. (Note: first attempt inside restricted sandbox failed with `fetch failed` due to blocked loopback; passed outside sandbox.) |
| Frontend production build | `Set-Location client; npm run build` | **PASS** | Built cleanly in `2.17s` (`dist/index.html`, `dist/assets/index-BJUrUpnH.css` `10.15 kB`, `dist/assets/index-Bp7nn18r.js` `228.76 kB`). |
| Live backend startup probe | `node src/server.js` + `GET http://127.0.0.1:5000/api/health` | **PASS** | Returned exact JSON `{"status":"ok"}`. Server stopped after probe. |
| Live frontend preview probe | `npx vite preview --host 127.0.0.1 --port 4173` + `GET /` | **PASS** | Returned HTTP `200`, title `Krikbuzz Live` present. Server stopped after probe. |
| Secret & ignore verification | `git status` + pattern scan | **PASS** | No `.env`, `node_modules/`, or `dist/` staged; only `.env.example` placeholder templates tracked. |

### Open Items for Later Phases
- Provide real `MONGODB_URI`, `JWT_SECRET`, and `GEMINI_API_KEY` in local `server/.env` (never committed).
- Review upgrading `bcrypt` from `^5.1.1` to latest v6 in security hardening phase to remove transitive deprecation warnings (`inflight`, `rimraf@3`, `glob@7`, `tar@6`).

---

## Phase 2A/2B — Main Dashboard UI (`feat(frontend): add responsive home match list`)

**Date:** 2026-12-22  
**Environment:** Windows, Node.js `v22.14.0`, npm `10.9.2`

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Frontend production build | `Set-Location client; npm run build` | **PASS** | `104 modules transformed` in `21.61s`. Output: `dist/index.html` (`0.54 kB`), `dist/assets/index-CrWME2M0.css` (`21.73 kB`), `dist/assets/index-DwTlL9xP.js` (`256.85 kB`). Zero errors or warnings. |
| Mock data integrity & filter counts | `node -e "import('./client/src/data/mockMatches.js')..."` | **PASS** | Verified unique match IDs, 1 featured match, all highlight `matchId` refs valid, and counts match (`all: 6`, `live: 3`, `upcoming: 2`, `completed: 1`, `highlights: 4`, `tabs: 4`). |
| Secret scan & `git status` | `Select-String` + `git status` | **PASS** | Verified no secrets, no `.env`, no `dist/` or `node_modules/` staged. |

### Notes / Manual Verification Pending
- Automated headless browser click/responsive viewport tests were not available in this session. Please verify filter tabs, mobile hamburger menu, route navigation, and desktop/tablet/mobile layouts interactively at `http://localhost:5173` (`cd client && npm run dev`).
- Note: Phase 2A theme tokens and UI primitives (`StatusPill`, `TeamBadge`, `Footer`, upgraded `Navbar`) were created alongside the main dashboard because Phase 2A had not yet been implemented prior to this prompt.

---

## Phase 2C — Match Centre UI (`feat(frontend): add live scoreboard and commentary`)

**Date:** 2026-12-22  
**Environment:** Windows, Node.js `v22.14.0`, npm `10.9.2`

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Match details & ball-type check | `node -e "import('./client/src/data/mockMatches.js')..."` | **PASS** | All `MOCK_MATCH_DETAILS` keys match valid `MOCK_MATCHES` IDs (`4` detailed matches, `2` upcoming matches cleanly omitted for empty state); all `9` required ball badges present (`0`, `1`, `2`, `3`, `4`, `6`, `W`, `Wd`, `Nb`); `1` striker, `1` non-striker, `1` current bowler, `9` commentary items on featured match. |
| Frontend production build | `Set-Location client; npm run build` | **PASS** | `114 modules transformed` in `3.64s`. Output: `dist/index.html` (`0.54 kB`), `dist/assets/index-DposG-r0.css` (`25.56 kB`), `dist/assets/index-C5Dk20UG.js` (`283.59 kB`). Zero errors or warnings. |
| Secret scan & `git status` | `Select-String` + `git status` | **PASS** | Zero secrets; `server/`, `dist/`, and `node_modules/` untouched/ignored. |

### Notes / Manual Verification Pending
- Interactive browser checks for Match Centre route navigation (`/matches/:matchId`), `Summary` / `Scorecard` / `Commentary` tab switching, responsive table horizontal scrolling on narrow mobile screens, and upcoming match / invalid ID empty states should be verified manually at `http://localhost:5173`.

---

## Phase 2C Fix — `/matches` Route Directory (`fix(frontend): render matches list on /matches route`)

**Date:** 2026-12-22  
**Environment:** Windows, Node.js `v22.14.0`, npm `10.9.2`

| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Frontend production build | `Set-Location client; npm run build` | **PASS** | `116 modules transformed` in `2.57s`. Output: `dist/index.html` (`0.54 kB`), `dist/assets/index-DposG-r0.css` (`25.56 kB`), `dist/assets/index-YhHkqHiG.js` (`283.66 kB`). |
| Secret scan & `git status` | `git status` + `git diff` | **PASS** | Extracted shared `MatchesExplorer` component used by both `/` and `/matches` with zero duplicated logic and zero secrets. |
