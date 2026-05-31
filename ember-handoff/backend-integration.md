# Backend integration — FastAPI + Agno/AgentOS

> The prototype runs on mock data (`prototype/data/app-data.js` → `EMBERX`,
> `prototype/workspace/data.js` → `WS`). This doc defines the **real contract** those mocks
> stand in for: one canonical data model, the REST + streaming endpoints, and how each maps to
> Agno/AgentOS. Build the Pydantic models first — they're the single source the TS types and
> every UI component derive from.

---

## 1. The one data model (build this first)

The whole UI is built on **one run shape**. Mirror it exactly in Pydantic; generate TS types
from it; reuse it for canned, live, and replayed runs.

### 1.1 Pydantic (FastAPI side)
```python
from enum import Enum
from datetime import datetime
from pydantic import BaseModel

class CallStatus(str, Enum):
    ok = "ok"; fail = "fail"; hitl = "hitl"; running = "running"

class RunState(str, Enum):
    ok = "ok"; fail = "fail"; hitl = "hitl"; running = "running"

class SessionState(str, Enum):
    attention = "attention"   # has a pending HITL or is mid-run
    failed = "failed"         # contains failures
    done = "done"

class Agent(BaseModel):
    key: str          # "orch" | "research" | "data" | "code" | ...
    name: str         # "Orchestrator", "ResearchAgent", ...

class ToolError(BaseModel):
    type: str         # "QueryTimeout"
    code: str | None = None
    message: str
    hint: str | None = None

class HitlInfo(BaseModel):
    reason: str
    requested_at: datetime
    waiting: str | None = None   # human "4m 12s" (or compute on the client)
    risk: str | None = None

class ToolCall(BaseModel):
    id: str
    run_id: str
    agent: Agent
    tool: str                       # "query_db", "web_search", ...
    status: CallStatus
    ms: int | None = None           # duration; null while running/hitl
    ts: datetime
    args: dict                      # tool input (JSON)
    result: dict | None = None      # on ok
    error: ToolError | None = None  # on fail
    hitl: HitlInfo | None = None    # on hitl
    retry: bool = False             # this call is a retry of a prior failure
    # replay/diff metadata (only on replayed runs):
    edited: bool = False
    original_args: dict | None = None

class Run(BaseModel):
    id: str
    session_id: str
    n: int                          # ordinal within the session
    label: str                      # the prompt / short title
    started_at: datetime
    duration_ms: int | None = None  # null while running
    state: RunState
    model: str | None = None
    calls: list[ToolCall] = []
    # set on replays:
    replay_of: str | None = None

class RunAnswer(BaseModel):
    run_id: str
    markdown: str                   # rendered by the client's RichText
    artifacts: list[str] = []       # file paths written during the run

class Session(BaseModel):
    id: str
    title: str
    team_key: str
    started_at: datetime
    state: SessionState
    # rollups for the picker/sidebar:
    total: int; ok: int; fail: int; hitl: int; running: int; avg_ms: int

class Team(BaseModel):
    key: str
    name: str
    glyph: str
    color: str                      # hex, e.g. "#6D28D9" (NOT a CSS "var(--x)" string)
    desc: str
    roster: list[str]               # agent keys, orchestrator first
```

> **Field‑name note:** the prototype mock uses `ms`, `ts`, `started`, `duration` (camel/short).
> Prefer the clean names above for the API; map them in the client adapter. Keep the *shape*
> (a run owns calls; a call carries exactly one of result/error/hitl) — that invariant is what
> lets the inspector and Compare stay source‑agnostic.
>
> **Build the adapter, don't skip it.** The camel/short → snake mapping (`ms`→`duration_ms`,
> `ts`→`ts` ISO, `started`→`started_at`, `duration`→`duration_ms`) is a real task on the build
> list — a thin `adaptRun()` at the fetch boundary, so component code only ever sees the clean
> API shape. `Team.color` ships as a **hex string** (above); the client uses it raw as a CSS
> value — never send `var(--x)` over the wire.

### 1.2 TypeScript (generated)
Use `datamodel-code-generator`/`pydantic2ts` or hand‑mirror. The UI imports one `Run`,
`ToolCall`, `Session`, `Team` type set everywhere — canned, live, replayed.

---

## 2. REST endpoints

| Method & path | Returns | Feeds |
|---|---|---|
| `GET /teams` | `Team[]` | Sidebar, top‑bar roster |
| `GET /sessions?team={key}` | `Session[]` (with rollups) | Sidebar, session picker triage |
| `GET /sessions/{id}` | `Session` | Workspace top bar, Tool Calls header/stats |
| `GET /sessions/{id}/runs` | `Run[]` (calls included) | Tool Calls list, trace views |
| `GET /sessions/{id}/thread` | `{turns: [{id, ts, run_id, user, answer: RunAnswer}]}` | Transcript thread |
| `GET /runs/{id}` | `Run` | Inspector, Compare A/B resolve |
| `GET /runs/{id}/answer` | `RunAnswer` | Inspector Output tab |
| `POST /sessions/{id}/runs` | `{run_id}` then **stream** (see §3) | Composer "Run" |
| `POST /runs/{id}/replay` | `{run_id}` then **stream** | Replay editor submit |
| `POST /calls/{id}/approve` \| `/reject` | `ToolCall` (resumes the run) | HITL actions |
| `PATCH /calls/{id}` (edited args, then approve) | `ToolCall` | HITL "Edit arguments" |
| `GET /sessions/{id}/export?format=html\|md\|json` | file / blob | Export audit menu |

Stats/rollups (`total/ok/fail/hitl/avg_ms`) should be computed **server‑side** (mirror the
prototype's `computeStats`) so the picker and stat strip are one cheap call.

---

## 3. Streaming live runs (the heart of it)

The prototype's `StreamingRun` (`prototype/workspace/live.jsx`) fakes arrival with timers.
In production, drive it from **Agno run events** over **SSE** (simplest) or WebSocket.

> ### ⚠ The one hard rule: streaming must converge to the canonical shape
> Do **not** invent a separate "streaming run" wire format. Stream *partial* `ToolCall`s — a
> `call.start` with `status:"running"` and no `result` yet, then a `call.end` that fills in
> `result`/`error` and the final `status` — such that when the stream completes, the `Run`
> object the client has accumulated is **byte‑for‑byte identical to what `GET /runs/{id}` would
> return**. In other words: the `useRunStream` reducer's output ≡ the static fetch's output.
>
> This is the whole reason the inspector, activity rail, and Compare work on live, canned, and
> replayed runs without a single `if (isLive)` branch — they each consume one `Run` type and
> never ask where it came from. A live run is just a `Run` whose `calls[]` is still growing; a
> replay is just a `Run` with `replay_of` set. Break this convergence and every consumer sprouts
> source‑specific branches (N components × M sources of conditional code and bugs). Keep it, and
> a freshly‑streamed run is indistinguishable from a stored one to every component that renders
> it. **If you change a field name or nesting for the stream, you've violated the invariant.**

### 3.1 FastAPI SSE
```python
from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse

@router.post("/sessions/{sid}/runs")
async def start_run(sid: str, body: RunRequest):
    run_id = await orchestrator.enqueue(sid, body.prompt, body.model)
    return {"run_id": run_id}

@router.get("/runs/{run_id}/events")
async def run_events(run_id: str):
    async def gen():
        async for ev in orchestrator.stream(run_id):   # Agno event bus
            yield {"event": ev.type, "data": ev.json()}
    return EventSourceResponse(gen())
```

### 3.2 Event types → UI phases
Map Agno's run/agent/tool events onto the phases the streamer already models:

| SSE `event` | Payload | UI effect |
|---|---|---|
| `run.planning` | `{run_id}` | show "Orchestrator is planning…" |
| `call.start` | partial `ToolCall` (no result) | append an in‑flight row (spinner, "AgentX is calling toolY…") |
| `call.end` | full `ToolCall` (ok/fail) | resolve the row to its true status |
| `call.hitl` | `ToolCall` w/ `hitl` | render the inline approval card; pause |
| `answer.delta` | `{text}` | typewriter‑append to the answer |
| `run.end` | `Run` (final) | finalize; show run `StatusBadge` |

Client: `const es = new EventSource(`/runs/${id}/events`)`; reduce events into the same
`Run`/`ToolCall` state the static endpoints return. The `StreamingRun` component stays almost
unchanged — swap its scripted loop for the event reducer.

---

## 4. HITL (human‑in‑the‑loop)

Agno marks certain tools `requires_confirmation`. When the run hits one it **pauses** and emits
`call.hitl`. The UI shows the approval card (thread + inspector).

- **Approve:** `POST /calls/{id}/approve` → backend resumes the Agno run; new events continue
  on the same SSE stream (or reconnect to `/runs/{id}/events`).
- **Reject:** `POST /calls/{id}/reject` → run terminates that branch; emit `run.end`.
- **Edit arguments:** `PATCH /calls/{id}` with the edited `args`, then approve → resume with the
  override. (Same override mechanism as replay, §5.)
- The **Sidebar/picker triage** (`state="attention"`, the pulsing amber dot) is driven by any
  session having a `hitl` call — compute it in the session rollup so it shows without opening
  the run.

---

## 5. Replay (edit → re‑run → diff)

This is what makes replay a debugging tool rather than a flakiness test
(`implementation-plan.md` §12–13).

`POST /runs/{id}/replay` body:
```json
{ "prompt": "…(maybe edited)…", "model": "claude-sonnet-4.5",
  "edits": { "tc_05": { "warehouse": "snowflake (size=L)" } } }
```
Backend behavior:
- If only `edits` (tool‑arg overrides): re‑execute the run, **pinning** those args on the named
  calls (skip re‑planning). A previously‑failed, now‑edited call should genuinely re‑run.
- If `prompt`/`model` changed: re‑plan from scratch (agents may choose different tools).
- Return a new `Run` with `replay_of` set, and on each overridden call set `edited=true` +
  `original_args` (the pre‑edit values) — **this is exactly what the Compare overlay
  highlights** (old struck through, new in the run‑accent color).
- Stream it over SSE like any run.

**Compare** is pure client logic (LCS over tool names + metric deltas) — no endpoint needed;
it just needs both `Run` objects (fetch by id). Cost/token metrics in the metrics rail should
come from real usage on the `Run`/`ToolCall` if your backend records them (add `tokens`,
`cost` fields), else compute client‑side as the prototype does.

---

## 6. Mapping cheat‑sheet (mock → Agno/AgentOS)

| Prototype mock | Agno/AgentOS concept | API field |
|---|---|---|
| `EMBERX.sessions` | a Session/conversation | `Session` |
| a run (`run_1`…) | one orchestrator invocation (a turn) | `Run` |
| `run.calls[]` | the tool calls the agents made | `ToolCall[]` |
| `call.agent` | which member agent ran the tool | `ToolCall.agent` |
| `call.args` / `result` / `error` | tool input / output / exception | same |
| `call.status="hitl"` | a `requires_confirmation` tool, paused | `CallStatus.hitl` + `HitlInfo` |
| `retry: true` | a re‑attempt after a failure | `ToolCall.retry` |
| `WS.teams` | your configured agent teams | `Team` |
| `WS.threads[].answer` | the team's final message (markdown) | `RunAnswer.markdown` |
| streamed `forwardRun` | a live Agno run | SSE events (§3) |
| `buildReplay` + `edits` | re‑run with arg overrides | `POST /runs/{id}/replay` (§5) |

---

## 7. Recommended sequence
1. Implement the **Pydantic models** + the read endpoints (`/teams`, `/sessions`,
   `/sessions/{id}/runs`, `/runs/{id}`) returning your existing stored runs.
2. Generate **TS types**; build the API client + TanStack Query hooks; swap the Tool Calls
   screen off mock data.
3. Add **SSE** (`/runs/{id}/events`) and the `useRunStream` reducer; wire the Composer + the
   `StreamingRun` engine.
4. Add **HITL** approve/reject/edit endpoints + Agno pause/resume.
5. Add **replay** (arg pinning + re‑plan) and let Compare consume the two runs.
6. Add **export** generation last (it can read the same `Run`/`RunAnswer` data).

---

## 8. AgentOS reality check — native vs. custom (verified against the v2.x API reference)

> **ember does NOT run on stock AgentOS endpoints alone.** AgentOS natively covers running
> teams, sessions, streaming, traces, and HITL continuation; ember's *presentation* model
> (session‑scoped runs flattened to a four‑state `ToolCall[]`, the replay→compare loop,
> per‑call HITL, export, and triage rollups) has no stock equivalent. Layer the custom routes
> below onto AgentOS in **your** FastAPI app — it merges custom routers with its built‑ins via
> the `base_app` parameter (`on_route_conflict` controls collisions). **Always confirm exact
> paths against your instance's `/openapi.json` — Agno's surface shifts between minor versions.**

### 8.1 Native AgentOS endpoints to build on (base `:7777`)
| Native | Use it for |
|---|---|
| `GET /config` | Boot: `available_models` (composer model select), agents, teams, dbs |
| `GET /teams` | Sidebar + roster. Returns `members[]` → map to `roster`; **no `color`/`glyph`** (assign client‑side) |
| `POST /teams/{id}/runs` (`stream=true`, `session_id`, `user_id`) | The Composer "Run" → **SSE** live stream |
| `GET /sessions` / `GET /sessions/{id}` / `DELETE /sessions/{id}` | Session list + message history (filter by `user_id`/`agent_id`) |
| `GET /traces?run_id=` | **Real tool‑call timing** for the activity rail + Trace views |
| `GET /metrics` | The inspector Metrics tab |
| `WS /ws/agents/{id}` | Alt streaming transport |
| `POST /{agents\|teams}/{id}/runs/{run_id}/continue` | Agno HITL resume for `requires_confirmation` — ⚠ verify path in `/openapi.json` |

### 8.2 The 13 endpoints this UI needs → verdict
- **Native + reshape (4):** `GET /teams`, `GET /sessions/{id}`, `POST /sessions/{id}/runs`
  (→ `POST /teams/{id}/runs`), and the streaming channel.
- **Custom (9), build these:**
  1. `GET /sessions/{id}/runs` — session‑scoped runs, each a flattened `ToolCall[]` (the spine).
  2. `GET /runs/{id}` + a **run‑id resolver** (Agno fetches by agent/team id and returns `RunOutput`).
  3. `GET /sessions/{id}/thread` — the `{user, answer, run_id}[]` transcript.
  4. **Session rollups** on `GET /sessions` — `total/ok/fail/hitl/avg_ms` + `state` + a `?team=` filter (mirror `computeStats`).
  5. `POST /runs/{id}/replay` (stream) — edit + arg‑pin + re‑run; set `replay_of`/`edited`/`original_args`. **No Agno primitive — the biggest piece.**
  6. `POST /calls/{id}/approve` · `/reject` · `PATCH /calls/{id}` — per‑call HITL wrapping Agno's run‑level `/continue`.
  7. `GET /sessions/{id}/export?format=html|md|json` — audit generator.
  8. `GET /runs/{id}/answer` — trivial (expose `content`+artifacts) or derive client‑side.
  9. `GET /runs/{id}/events` — only if you need SSE **reconnect** to an in‑flight run after reload.

### 8.3 The one piece of real work — the run‑shape adapter
Agno emits tool activity as **run events** (`ToolCallStarted` → `ToolCallCompleted`, plus
`requires_confirmation` pauses) and stores them inside `RunOutput`. ember's four‑state
`ToolCall` is **derived**: `running` = started‑not‑done · `ok`/`fail` = completed ±error ·
`hitl` = paused. Build **one** `adaptRun()` at the fetch/stream boundary that flattens
Agno → ember's `Run`/`ToolCall`. Do this once and the §3 SSE‑convergence invariant holds for
free: every custom route *and* the live stream emit the identical shape, so the inspector,
trace, and Compare never branch on where a run came from.

### 8.4 Reference scaffold
A **reference** implementation of the adapter + the 9 custom route stubs ships alongside this
doc in **`backend-reference/`** (`adapter.py`, `routes.py`, `README.md`). It is a starting
point, **not production code** — every Agno field name / event type / path in it is plausible
but unverified. Verify against the real Agno version + `/openapi.json` and fill the `# TODO`
bodies. Build `models.py` from §1.1 first; the scaffold imports from it.
