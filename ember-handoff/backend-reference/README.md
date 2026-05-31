# backend-reference/ — REFERENCE SCAFFOLD ONLY

> ⚠️ **This is a starting point, not production code.** It exists to show the
> *shape* and *intent* of the backend ember needs. Every Agno field name, event
> type, and endpoint path here is **plausible, not verified** — Claude Code must
> check them against the **actual Agno version** in use (`agno.run.RunOutput`,
> the run-event classes) and your AgentOS **`/openapi.json`**, then adjust. Treat
> the bodies marked `# TODO` as the real work.

## What's here
| File | What it is |
|---|---|
| `adapter.py` | `adapt_run()` / `RunAccumulator` / `compute_stats` — the ONE boundary that flattens Agno's run output (and live events) into ember's `Run` / `ToolCall[]` shape. **The linchpin.** Build it once; everything reuses it. |
| `routes.py` | FastAPI stubs for the **9 custom endpoints** AgentOS doesn't provide (session-runs list, run resolver, thread, session rollups, replay, per-call HITL, export, SSE reconnect) + a reshaped `GET /teams`. |

## How it fits
- The ember Pydantic models (`Run`, `ToolCall`, `Session`, `Team`, …) come from
  **`backend-integration.md` §1.1** — generate them into a `models.py` these files import.
- **Native vs. custom** is mapped in **`backend-integration.md` §8**. Don't rebuild the
  native ones (`/config`, `/teams`, `/sessions`, `POST /teams/{id}/runs`, `/traces`,
  `/metrics`, HITL `/continue`) — proxy + reshape them.
- Mount the custom router on AgentOS via `base_app` (see the header of `routes.py`).

## The non-negotiable invariant
`adapt_run(finished)` and `RunAccumulator(streaming)` must converge to the **identical**
`Run` shape (`backend-integration.md` §3). Keep that and the inspector, trace views, and
Compare work on canned, live, and replayed runs with zero `if (isLive)` branches. Break it
and every consumer sprouts source-specific code.

## Suggested order
1. `models.py` (from §1.1) → 2. `adapter.adapt_run` + `compute_stats` →
3. read routes (#1–4) off stored runs → 4. streaming (`RunAccumulator`) →
5. HITL (#6) → 6. replay (#5) → 7. export (#7).
