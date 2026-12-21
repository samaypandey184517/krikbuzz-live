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
