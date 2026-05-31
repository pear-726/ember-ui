# ember — Implementation Plan

> A step‑by‑step build guide for the ember multi‑agent harness UI. For each section: the
> **concept/goal**, the **implementation steps**, the **data it consumes**, and **how it ties
> into the rest of the app**. Read alongside `design.md` (the visual law) — this doc is the
> *what to build and in what order*; that doc is the *how it must look*.

---

## 0. Architecture overview

### 0.1 What the product is
A web console where a developer drives **teams of AI agents** (backend: Agno / AgentOS) and
observes what they do. The unit of work is a **run**: one user message → an orchestrator
plans → sub‑agents fire **tool calls** → an answer. The app makes runs legible: stream them
live, inspect every tool call, triage failures and human‑approval (HITL) gates, and debug by
**editing + replaying** a run and **diffing** the result.

### 0.2 Three surfaces, one system
| File | Surface | Role |
|---|---|---|
| `Workspace.html` | **Main page** | Three‑pane harness: teams → transcript → run inspector. Everything lives here. |
| `Tool Calls.html` | Full observability tab | The deep "every tool call in a session" view the inspector links out to. |
| `Trace views.html` | Trace exploration | Three time‑laid trace layouts (to be folded into the tab as a List/Trace toggle). |

### 0.3 File map
```
styles/tokens.css        — all design tokens (colors, fonts, radii, shadows)
lib.jsx                  — shared primitives: fmtMs/fmtDur, STATUS, ToolIcon, Dot,
                           StatusBadge, AgentChip + the keyframe injector
data/app-data.js         — window.EMBERX: sessions, AG (agents), getSession(id)
                           — THE single canonical mock spine. (The old data/mock.js
                             directions-study dataset has been removed.)

app/  (Full Tool Calls screen)
  App.jsx                — shell: session picker, stat strip, filter→list→detail, states
  picker.jsx             — cross-session triage dropdown
  list.jsx               — FilterBar + run-grouped CallList
  detail.jsx             — right detail pane (args/result/error/HITL/running + copy/retry)
  states.jsx             — LoadingState / EmptyState / NoResults

trace/  (Trace views)
  model.jsx              — time-layout math, gap compression, shared detail strip
  TraceLanes.jsx         — agent swim-lanes (Gantt)
  TraceWaterfall.jsx     — one-row-per-call cascade
  TraceFlow.jsx          — agents-as-columns sequence flow w/ handoff arrows

workspace/  (Main page)
  data.js                — window.WS: teams, rosters, transcript threads per session
  ui.jsx                 — AgentAvatar, TeamAvatar, RichText renderer
  Sidebar.jsx            — left rail: teams → sessions nav
  Thread.jsx             — transcript: UserPrompt, RunBlock, ActivityRow, HITL card, answer
  Composer.jsx           — message input bar (Run → streaming turn)
  Inspector.jsx          — right run-inspector: Output/Reasoning/Tool Calls/Metrics tabs
  live.jsx               — streaming engine + buildReplay (edit-aware)
  Compare.jsx            — two-run diff overlay (LCS alignment + metric deltas)
  ReplayEditor.jsx       — edit prompt/model/args before replaying
  Workspace.jsx          — top-level shell wiring all of the above
```

### 0.4 Conventions (non‑negotiable for this codebase)
- **React 18 UMD + Babel standalone**, pinned versions with integrity hashes. Inline JSX in
  `<script type="text/babel">`, helper files loaded via `<script type="text/babel" src>`.
- **Cross‑file sharing is via `window`.** Each Babel script has its own scope. A file that
  defines shared components ends with `window.Foo = Foo` (or `Object.assign(window, {...})`);
  consumers read `window.Foo`. There is **no bundler and no imports.**
- **No `const styles = {…}`** at module scope — name every style object uniquely
  (`bWell`, `cLabel`, `argInput`) or use inline styles, to avoid global collisions.
- **Load order matters:** `tokens.css` → data → `lib.jsx` → leaf components → shell → render.
- Data flows **one way**: a single shell component owns state and passes props + callbacks
  down. No context, no store.

### 0.5 v1 scope — affordances that are intentionally non‑functional
These chrome elements are rendered for completeness but have **no backend contract** and are
out of scope for v1. Wire them as no‑ops (or hide behind a flag); do not invent endpoints:
- **Config** button (top bar) — team/agent settings, future.
- **`+` New session** (sidebar) — needs `POST /sessions`; defer until session creation is specced.
- **`⌘K` search** (sidebar) — client‑side filter only for v1; no `/search` endpoint.
- **`@` mention** + the **model selector** (composer) — the model select MAY post its value
  with the run (`POST /sessions/{id}/runs` already carries `model`); `@`‑mention routing is future.
- **Export audit** menu — stubbed with a toast; backed by `GET /sessions/{id}/export` when built (§11).

---

## 1. Foundations — tokens & shared primitives

**Concept/Goal.** Establish the visual law and the atoms every screen reuses, so three
surfaces stay identical without copy‑paste.

**Steps.**
1. `styles/tokens.css`: declare all custom properties (see `design.md` §9), `@import` Geist +
   Geist Mono, set `* { box-sizing: border-box }`.
2. `lib.jsx`:
   - `fmtMs(ms)` → `842ms` / `2.98s` / `30.0s`; `fmtDur(ms)` → `4.1s` / `1m 9s` / `—`.
   - `STATUS` map: `{ ok, fail, hitl, running }` → `{ label, c, bg, line }` pointing at the
     CSS vars. **Single source of truth for the color language.**
   - `ToolIcon`, `Dot`, `StatusBadge`, `AgentChip` (see `design.md` §5).
   - Inject `emberPulse` / `emberSpin` / `emberShimmer` keyframes once, guarded by an id.
   - `Object.assign(window, {...})` everything.

**Ties together.** Every other file assumes `window.STATUS`, `window.ToolIcon`, etc. exist.
Get this right first; it's the dependency root.

---

## 2. Data layer

**Concept/Goal.** Realistic, shaped‑like‑Agno mock data that exercises *every* state, so the
UI is built against truth, not lorem.

**Steps.**
1. `data/app-data.js` → `window.EMBERX`:
   - `AG`: agent registry keyed by role (`orch/research/data/code/qa`) → `{ name, key }`.
   - Per‑session **run arrays**. A run = `{ id, n, label, started, duration, state, calls[] }`.
     A call = `{ id, agent, tool, status, ms, ts, args, result?|error?|hitl? }`.
   - Build several sessions on purpose: one **rich** (churn — has a failure + a retry + a
     pending HITL + a running call), one **all‑passed** (billing), one **multi‑failure**
     (pricing), and two **empty** (one done‑no‑calls, one queued).
   - `getSession(id)` returns `{ session, runs, stats }`; `computeStats` tallies
     total/ok/fail/hitl/running/avg. Decorate the session list with these counts for the
     picker.
2. `workspace/data.js` → `window.WS`: `teams` (key, name, glyph, color, roster[], sessions[]),
   `threads` (per session: ordered turns `{ id, ts, runId, user, answer }`), and helpers
   `teamForSession`, `runsById`, `turnsFor`. The thread maps human‑readable prompts/answers
   onto the runs in `EMBERX`.

**Ties together.** `EMBERX` is the spine. The Full Tool Calls screen reads it directly; the
Workspace reads `WS` (prose) + `EMBERX` (runs) and joins them by `runId`. Live/replay runs are
generated at runtime but **shaped identically** to `EMBERX` runs so the inspector and Compare
consume them with zero special‑casing.

---

## 3. Workspace shell (`workspace/Workspace.jsx`) — the main page IA

**Concept/Goal.** The operator's console. Three columns: **navigate** (left) → **converse &
watch** (center) → **inspect** (right). It owns nearly all app state and orchestrates the
overlays.

**Steps.**
1. Layout: `display:flex; height:100vh; overflow:hidden`. Left `Sidebar` (fixed 264px),
   center column (`flex:1`, min‑width:0) = top bar + thread/empty + composer, right
   `RunInspector` (fixed 400px, toggleable).
2. State owned here:
   - `sessionId` (current session), `selRun` + `selCallId` (what the inspector shows),
     `inspOpen` (right pane visible).
   - `liveTurns[]` (streamed run + replay turns, tagged with `sessionId`), `doneIds` (which
     have finished streaming), `liveSeq` ref (id counter).
   - `compare` (`{aId,bId}` | null) and `replayEditor` (`{run,prompt}` | null).
3. Handlers: `onSelectCall`, `onInspectRun`, `onRun` (append a forward streamed turn),
   `onReplay` (open the editor), `runReplay` (editor submit → append a replay turn),
   `onLiveDone`, `openCompare`. A `getRunById` resolver looks up canned **and** live runs.
4. On `sessionId` change: reset selection to the session's last run, close overlays.
5. Render the empty state when a session has no turns and no live turns.

**Ties together.** This is the hub: Sidebar sets `sessionId`; Thread/Inspector read
`selRun/selCallId`; Composer calls `onRun`; RunBlock calls `onReplay`/`onInspectRun`;
overlays read `compare`/`replayEditor`. Everything else is a leaf.

---

## 4. Sidebar (`workspace/Sidebar.jsx`)

**Concept/Goal.** Cross‑session, cross‑team triage. Answer "which of my runs need me?" before
the user even opens one.

**Steps.**
1. Brand row (logo + `+` new session), a `⌘K` search affordance (visual), an "Agent teams"
   eyebrow.
2. For each team: an expandable row with `TeamAvatar`, name, "N agents · desc", and a
   **pulsing amber dot** if any of its sessions needs attention. Expanded → its sessions.
3. Each session row: a state dot (amber `attention` / red `failed` / green `done`, amber
   pulses), title, and mono fail/HITL counts (`3`, `⏸1`). Active session = `--surface` +
   `--shadow-sm` + state left‑edge.
4. Footer: workspace/org identity chip.

**Data.** `WS.teams`, `EMBERX.sessions` (for per‑session state + counts).

**Ties together.** Clicking a session calls `onSelectSession(id)` → shell's `setSessionId`.
The expansion auto‑opens the active session's team.

---

## 5. Top bar + roster (in `Workspace.jsx`)

**Concept/Goal.** Orient the user in the current session and expose team‑level actions.

**Steps.** `TeamAvatar` + session title + state dot + mono `teamName · sessionId`; right side
= overlapping **roster** avatars (the orchestrator + sub‑agents, negative‑margin stack), a
ghost **Config** button, and the **inspector toggle** (`▥`, highlighted when open).

**Ties together.** Reflects `sessionId`/`team`; the toggle flips `inspOpen`.

---

## 6. Transcript thread (`workspace/Thread.jsx`)

**Concept/Goal.** The core hybrid model: a developer chat where **each turn is a run** with
its agent activity inline, ending in the team's answer. Reads like a transcript, debugs like
a trace.

**Steps.**
1. `Thread` = a scroll container (`id="thread-scroll"`, used by the streamer to auto‑pin to
   bottom) with a 760px centered column. Map `turns` → `Turn`, then render `children` (the
   live/replay turns the shell injects).
2. `UserPrompt` (exported for reuse by live turns): "DK" avatar, "You", timestamp, prompt.
3. `RunBlock` per turn:
   - Header: `TeamAvatar` + team name + `StatusBadge` + right‑aligned **↻ Replay** and
     **Inspect run ›** ghost buttons.
   - **Activity rail**: a bordered container. Collapsed (default for clean runs) shows
     "Worked through N steps" + a `MiniSummary` (ok/fail/hitl/run count chips) + duration.
     Expanded (default when the run isn't `ok`) lists `ActivityRow`s.
   - Inline **HITL card** if any call awaits approval (see §8 state design).
   - The **answer** via `RichText`.
4. `ActivityRow`: status dot + `AgentAvatar` + `ToolIcon` + mono tool name + (`↻ retry` tag) +
   truncated arg preview + (error type if failed) + duration. Failed/HITL rows tint. Clicking
   a row → `onSelectCall(call, run)` (opens the inspector to that call).

**Data.** `WS.turnsFor(sessionId)` joined to `EMBERX` runs via `runsById`.

**Ties together.** Replay/Inspect/row‑click all bubble to the shell. The answer renderer is
shared with the inspector's Output tab.

---

## 7. Streaming engine (`workspace/live.jsx`)

**Concept/Goal.** Make runs feel alive: steps **arrive** one at a time with a live status, the
answer **types** out. Also produces replays.

**Steps.**
1. `StreamingRun({turn, team, …})`: an async step machine in a `useEffect` keyed on `turn.id`
   with a `cancelled` flag + `sleep`:
   - phase `planning` (≈620ms, "Orchestrator is planning…") → `working`.
   - For each call: mark it the in‑flight row (spinner + "AgentX is calling toolY…"), wait a
     **scaled** duration (`ms/13`, clamped 240–1300ms so a 30s timeout still reads as a long
     pause), then resolve it (true status) and reveal the next.
   - phase `answering`: typewriter the answer (2 chars / 11ms) with a blinking caret.
   - phase `done`: show the final `StatusBadge`; call `onComplete(turn.id)`.
   - `pinBottom()` (`#thread-scroll`) on phase/step changes to keep the newest visible.
2. Render only resolved rows + the active row, so steps visibly accumulate (`emberFade`).
3. `forwardRun(id)`: a canned successful follow‑up run for the Composer.
4. `buildReplay(run, opts)`: see §12 — produces a replay run object honoring edits.

**Ties together.** The shell appends a `liveTurn` and renders `<StreamingRun>` as a Thread
child. Resolved rows are clickable → same `onSelectCall` path as canned rows, so the inspector
"just works" on live runs. A finished replay turn shows **⇄ Compare with original**.

---

## 8. HITL & error blocks (state design)

**Concept/Goal.** The two reasons a user opens this tool — *a failure* and *a pending
approval* — must be the loudest, most actionable things on screen.

**Steps.**
- **HITL card** (thread + inspector): amber triad card, pulsing dot, "Awaiting your
  approval", the tool, a "waiting Xm" timer, the arguments as a key/value grid, a
  `⚠ risk` callout on a white inset, and **Approve & send / Reject / Edit arguments** buttons.
- **Error block** (inspector + detail): red triad card with `type` + `code`, the message in
  mono, an italic hint line, and **Retry call / View reasoning / Copy traceback**. Retry
  flips the call to passed (in the Full Tool Calls screen) — a quick "transient failure"
  affordance distinct from the editor‑driven replay.

**Ties together.** These blocks appear in three places (thread, inspector compact view, full
detail pane) and must stay visually identical — all read `STATUS`/the triad.

---

## 9. Composer (`workspace/Composer.jsx`)

**Concept/Goal.** Submit a task to the team; feel like a precise dev tool, not a chat app.

**Steps.** A `--surface` rounded box: textarea (placeholder names the team, hints `@` to
direct an agent), a toolbar with `+`/`@` icon buttons, a **model selector**, and the primary
**Run ⏎** button (disabled until non‑empty). Enter submits, Shift+Enter newlines. A sublabel
explains the orchestrator dispatches sub‑agents. Below: "⇧⏎ for newline".

**Ties together.** `onRun(text)` → shell appends a forward streamed turn.

---

## 10. Run inspector (`workspace/Inspector.jsx`)

**Concept/Goal.** The right pane that *docks* the observability tabs next to the
conversation, so you inspect without leaving the thread. Output / Reasoning / **Tool Calls** /
Metrics for the selected run.

**Steps.**
1. Header: "Run inspector" + run id + overlapping agent avatars + `StatusBadge` + call
   count/duration + **⇄ Compare** ghost + close ✕. Underline tabs beneath.
2. **Tool Calls** tab: a `CompactCall` list — click expands inline mini‑wells (args + result/
   error/HITL/running). Footer: **Open full Tool Calls view ↗** (routes to `Tool Calls.html`).
3. **Output** tab: the answer via `RichText` + an **Artifacts** list (files written by
   `write_file` calls) as downloadable rows.
4. **Reasoning** tab: the orchestrator plan reconstructed from calls ("Dispatch ResearchAgent
   → query_db — failed, will retry").
5. **Metrics** tab: calls, passed, failed, avg latency, slowest, wall‑clock, tokens, est. cost.

**Ties together.** Driven by `selRun`/`selCallId` from the shell. Selecting a call in the
thread auto‑switches to the Tool Calls tab and expands it. The **Open full** link is the
bridge to surface §11. **⇄ Compare** opens §13.

---

## 11. Full Tool Calls screen (`Tool Calls.html` + `app/*`)

**Concept/Goal.** The deep dive — every tool call across a whole session, with session
switching, full filtering/search, and all states. The "Inspector" direction (B), scaled up.

**Steps.**
1. `App.jsx` shell: product chrome (logo + **session picker** + **Export audit** menu), the
   inspector tabs, a **stat strip** (clickable tiles that double as the status filter), then
   the two‑pane body, then the states.
2. `picker.jsx`: a dropdown grouping sessions into **Needs attention** vs **Settled**, each
   with ✓/✕/⏸ counts — the cross‑session triage in dropdown form.
3. `list.jsx`: `FilterBar` (status segmented control + agent dropdown + live search over
   tool·args·output + a "N of M calls / clear filters" line) and the run‑grouped `CallList`
   with `CallItem`s (failures/HITL emphasized).
4. `detail.jsx`: the full right pane — breadcrumb, big header (icon tile, tool, agent, status,
   duration), **Arguments** + **Result** cards (key/value renderer + copy), the **Error**
   block, **HITL** approval, and **Running** block. Retry flips state to passed.
5. `states.jsx`: `LoadingState` (skeletons mirroring the two‑pane layout), `EmptyState`
   (neutral "no calls" vs amber "queued"), `NoResults` (Clear filters).
6. `App.jsx` wires it: filtering produces run‑groups with non‑empty calls; switching sessions
   shows a brief loading skeleton; selecting auto‑prefers the HITL → fail → first call.

**Ties together.** Reads `EMBERX` directly. Reachable from the inspector's "Open full" link.
Export audit (HTML report / Markdown / raw JSON) is the audit‑trail surface — currently
stubbed with a toast; wire to a generator later.

---

## 12. Replay editor (`workspace/ReplayEditor.jsx`)

**Concept/Goal.** Make replay *counterfactual*: change a prompt, model, or a tool call's
arguments, then re‑run — so replay is a debugging instrument, not just a flakiness test.

**Steps.**
1. Overlay (per §6.7). Header shows the run id and a live **"prompt + N args changed"** badge.
2. **Prompt** textarea (prefilled from the turn) + **Model** select. Editing either implies a
   re‑plan; the edited control flips to the `--run` tint. A hint says agents may pick
   different tools.
3. **Tool call arguments**: one `CallEditor` per call. The failed call auto‑expands and shows
   its error hint. Each arg renders as an editable field (textarea for `sql`/`code`/`body` or
   multiline values, input otherwise). A changed field highlights (`--run` tint), shows a
   **reset** link, and tags the call **edited**.
4. State: `edits = { [callId]: { argKey: value } }`, compared against original to compute
   "changed". Footer adapts: "No edits — replays as‑is (useful for transient failures)" vs
   "Replays with your edits, then opens a diff against the original." **Run replay** submits
   `{prompt, model, edits, promptChanged}`.
5. `buildReplay(run, opts)` in `live.jsx`: drop now‑redundant `retry` calls; every remaining
   call **succeeds**; apply arg overrides; a previously‑failed call that was edited becomes
   `ok` and is tagged `edited` with `originalArgs` retained (for the diff). Returns a run
   shaped like any other, with `replayOf`, `model`, `prompt`, `edited` metadata.

**Ties together.** `onReplay(run, prompt)` opens it; submit → shell appends a replay
`liveTurn` that streams via §7; the finished turn offers **Compare with original** → §13. The
`edited`/`originalArgs` fields are what §13 highlights.

---

## 13. Compare overlay (`workspace/Compare.jsx`)

**Concept/Goal.** Close the loop: see exactly what changed between two runs — which call
flipped fail→ok, which argument you edited, and the cost/latency delta.

**Steps.**
1. Overlay with A/B **run selectors** (any run in the session, incl. replays).
2. **Metrics rail**: calls, failed, wall‑clock, avg latency, tokens, cost — B column shows a
   colored **delta** (green if better for that metric's polarity). A plain‑English summary
   ("B resolved 1 failure and ran 5.3s faster").
3. **Aligned call list**: `alignCalls` does an **LCS on tool names** to pair rows. Each row =
   A cell | B cell. A center badge marks `fail→ok` (status change), `removed`/`added`
   (only one side), or `edited`. Changed rows tint.
4. Click a row → expand `DiffDetail` per side: args rendered **key‑by‑key** with edited keys
   highlighted (old value struck through, new value in `--run`), plus the result/error well.

**Ties together.** Opened from the inspector's **⇄ Compare** (defaults B to the run's replay
if one exists) or a replay turn's **Compare with original**. Resolves runs via the shell's
`getRunById`, so it diffs canned vs live transparently.

---

## 14. Trace views (`Trace views.html` + `trace/*`)

**Concept/Goal.** Lay calls out across **time** to expose duration, concurrency, and
orchestration — the thing a flat list can't show (a 30s timeout literally blows out wide).

**Steps.**
1. `model.jsx`: `parseSec`, `computeRun` (per‑call x/width from timestamps + duration),
   `buildTimeline` (concatenate runs with **compressed idle gaps**), and a shared
   `TraceDetailBar` (the slim bottom strip showing the selected call).
2. `TraceLanes.jsx` (**Gantt**): agents = rows, calls = bars by time, sized by duration; run
   bands + hatched gaps; the timeout dominates its lane.
3. `TraceWaterfall.jsx` (**cascade**): one row per call ordered by start, bar in a shared time
   track with sticky tool/agent labels — most legible, best at scale. *Recommended default.*
4. `TraceFlow.jsx` (**sequence**): time top‑down, agents = columns, curved SVG connectors show
   **handoffs**; failures glow red, HITL pulses amber. Most novel, weakest past ~20 calls.

**Ties together.** All three share `STATUS`, the tool icons, and `TraceDetailBar`. The chosen
layout folds into §11 as a **List / Trace** toggle (same session/filter/stat chrome, swap the
body; a bar click fills the existing detail pane).

---

## 15. Build order (recommended phasing)

1. **Foundations:** `tokens.css` + `lib.jsx` (§1). Nothing renders without these.
2. **Data:** `app-data.js` (§2). Build to real states.
3. **Full Tool Calls screen** (§11): proves the status language, filtering, detail anatomy,
   and all states in one self‑contained surface.
4. **Trace views** (§14): exploratory; informs the eventual toggle.
5. **Workspace data + shared UI** (`workspace/data.js`, `ui.jsx`).
6. **Workspace shell + Sidebar + Thread + Composer + Inspector** (§3–6, 9, 10): the main page.
7. **Streaming** (§7) → **Replay editor** (§12) → **Compare** (§13): the debug loop, in that
   order (each depends on the previous).
8. **Verify** each surface: load clean (no console errors), then exercise interactions
   (selection, filters, session switch, streaming, replay, compare).

---

## 16. Extension roadmap (next, in priority order)

1. **Nested / recursive tool calls** *(highest leverage).* A call that spawns sub‑calls.
   Touches: the data shape (`calls[].children[]`), the activity rail + compact list
   (indented, collapsible spans), the detail breadcrumb, and all three trace layouts (a
   parent bar that expands to child bars). This is the main gap vs. best‑in‑class trace tools.
2. **List / Trace toggle** in the Full Tool Calls screen (fold §14 in).
3. **Cross‑session failure‑triage inbox:** failed + pending‑HITL runs across all teams in one
   queue, built on the same `STATUS` language and the picker's triage grouping.
4. **Live‑streaming polish:** real token streaming, per‑agent "typing" presence, run‑level
   progress.
5. **Export/audit generator:** turn the stubbed Export menu into a real HTML/Markdown audit
   trail (narrated run, linked artifacts, every call's args/output) for completed sessions.

---

### How it all ties together (one paragraph)
`tokens.css` + `lib.jsx` define the *language*; `EMBERX`/`WS` provide the *content*. The
**Workspace** shell owns state and renders the **Sidebar** (navigate), **Thread** + **Composer**
+ **streaming** (converse & watch), and the **Inspector** (inspect) — which docks the same
tab set that the standalone **Tool Calls** screen presents in full, and which the **Trace**
views will join via a toggle. The debug loop — **Replay editor** → streamed replay →
**Compare** — is layered on top, reusing the exact run shape and status language so a live,
edited replay is indistinguishable from a canned run to every component that renders it. One
color language, one type rule, one run shape, three surfaces.
