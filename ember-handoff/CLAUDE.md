# CLAUDE.md — ember frontend

> Repo‑root context for Claude Code. This project implements the **ember** multi‑agent harness
> UI against a **FastAPI + Agno/AgentOS** backend. Three design docs in `docs/design/` are
> **binding** — read them before writing UI, and do not invent values they already define.

## Authoritative references (read these, in order)
1. `docs/design/design.md` — the visual law: colors, type, spacing, motion, component recipes.
   **Every color/font/radius/shadow comes from here.** Never introduce a token it doesn't list.
2. `docs/design/implementation-plan.md` — section‑by‑section build plan, recommended build
   order (§15), and the extension roadmap (§16). Follow its phasing.
3. `docs/design/backend-integration.md` — the FastAPI/Agno API contract: the canonical
   run/call data model (Pydantic + TS), REST + SSE endpoints, streaming/HITL/replay mapping.
4. `docs/design/prototype/` — a **hi‑fi reference implementation** (in‑browser Babel + mock
   data). Use it to understand exact layout/behavior, then **port** into our stack. Do **not**
   copy its `window`‑global pattern or Babel‑in‑browser setup into production.

## Target stack
- **Frontend:** Vite + React + TypeScript. (The prototype is React; porting is mechanical.)
- Styling: port `prototype/styles/tokens.css` ~verbatim as CSS variables; build components with
  CSS Modules or your preferred lib, but keep the token names identical.
- Data fetching: TanStack Query for REST; native `EventSource` (SSE) for live runs.
- **Backend (separate service):** FastAPI serving Agno/AgentOS. See `backend-integration.md`.

## Working agreement
- **One surface per task.** Don't "build the app." Build the Full Tool Calls screen; verify;
  then the Workspace shell; etc. — follow `implementation-plan.md` §15.
- **Port, don't redesign.** For each component, read the matching `prototype/*` file for
  behavior and `design.md` for styling, then implement idiomatically in TS/React.
- **One run shape.** Generate TS types from the Pydantic models in `backend-integration.md`;
  the same `Run`/`ToolCall` type feeds canned, live, and replayed runs — keep it that way so
  the inspector/compare components don't special‑case sources (this is core to the design).
- **Status is a closed enum:** `ok | fail | hitl | running`. Render every status through the
  shared `STATUS` map (port from `prototype/lib.jsx`). Never add a 5th status or ad‑hoc color.
- **Verify before moving on:** typecheck + lint clean, no console errors, and exercise the
  interaction (selection, filter, session switch, stream, replay, compare) before the next
  surface.

## Porting notes (decisions already made — don't re-litigate)
- **Trace views:** the prototype renders the three layouts inside a `design-canvas.jsx`
  pan/zoom exploration shell. **Drop `design-canvas.jsx` entirely** when porting — it is a
  design-study scaffold, not product chrome. Port only `trace/model.jsx` +
  `TraceLanes/TraceWaterfall/TraceFlow`, and host the chosen layout inside the Full Tool Calls
  screen behind a **List / Trace** toggle (same session/filter/stat chrome). **Default to
  Waterfall** (most legible, scales best); keep the others behind the toggle.
- **One `<CallRow>`, not four.** The prototype has four near-identical call-row implementations
  (`Thread→ActivityRow`, `live→LiveRow`, `Inspector→CompactCall`, `app/list→CallItem`). In the
  real codebase build **one** `<CallRow variant="thread|live|compact|full">` in the shared
  layer and use it everywhere — porting it four times is how the surfaces drift apart.
- **Shared helpers live in `lib.jsx`:** `fmtMs`, `fmtDur`, `argPreview`, `STATUS`, `ToolIcon`,
  `Dot`, `StatusBadge`, `AgentChip`. Don't re-inline `argPreview` per file (it used to be
  copy-pasted in three places — now centralized).
- **Data spine:** `data/app-data.js` (`window.EMBERX`) is the **only** mock dataset. (The old
  `data/mock.js` / `window.EMBER` directions-study data has been deleted — don't resurrect it.)
- **v1 non-functional affordances:** Config, `+` New session, `⌘K` search, `@` mention, and
  the Export menu are intentionally stubbed (see `implementation-plan.md` §0.5). Don't invent
  endpoints for them.

## Suggested prompts
- *"Scaffold Vite+React+TS. Port `docs/design/prototype/styles/tokens.css` to `src/styles/
  tokens.css` and `prototype/lib.jsx` to typed modules (`format.ts`, `status.ts`, `ToolIcon`,
  `Dot`, `StatusBadge`, `AgentChip`). Match `design.md` exactly. No backend yet — keep the mock
  data."*
- *"Implement the Full Tool Calls screen per `implementation-plan.md` §11, reading
  `prototype/app/*` for behavior. Use the mock `getSession` for now behind a `useSession` hook
  so we can swap in the API later."*
- *"Define the API client from `backend-integration.md`: TS types, the REST functions, and a
  `useRunStream` SSE hook. Replace the mock reads in the Tool Calls screen with it."*
- *"Implement the Workspace shell + Sidebar + Thread + Composer + Inspector
  (`implementation-plan.md` §3–10), then wire the streaming engine (§7) to `useRunStream`."*
- *"Add the Replay editor (§12) and Compare overlay (§13), backed by `POST /runs/{id}/replay`."*

## Guardrails
- Don't pull in a component kit that fights the aesthetic (no Material/Chakra default looks).
  Headless primitives (Radix/Headless UI) styled to `design.md` are fine.
- Keep machine output in **mono** and chrome in **sans** — the single most important rule.
- Failures and HITL must be the loudest things on screen (tinted row + colored left‑edge).
