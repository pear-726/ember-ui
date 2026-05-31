"""
ember backend  —  CUSTOM ROUTE STUBS  (the 9 endpoints AgentOS doesn't give you)
===================================================================
⚠️  REFERENCE SCAFFOLD — NOT PRODUCTION CODE.
    Paths, signatures, and response models reflect what the UI EXPECTS
    (backend-integration.md §1–3, §8). The BODIES are intentionally
    unimplemented (`# TODO`). Claude Code should:
      • verify every Agno call against the real version / `/openapi.json`,
      • decide whether to call AgentOS in-process (preferred — you own the
        same app) or over HTTP,
      • adjust path params, auth (JWT/RBAC), and pagination to the real build.

    Mount these on your AgentOS app via the `base_app` parameter:
        app = FastAPI()
        app.include_router(ember_router)
        agent_os = AgentOS(teams=[...], base_app=app)
        app = agent_os.get_app()        # AgentOS merges its built-ins alongside
===================================================================

WHICH ENDPOINTS ARE NATIVE (don't rebuild — proxy + reshape):
    GET /teams, GET /sessions, GET /sessions/{id}, DELETE /sessions/{id},
    POST /teams/{id}/runs (stream=true), GET /traces, GET /metrics, GET /config,
    POST /{agents|teams}/{id}/runs/{run_id}/continue   (HITL — verify path!)
THE 9 BELOW ARE CUSTOM.
"""

from __future__ import annotations
from fastapi import APIRouter, Query, Body
from sse_starlette.sse import EventSourceResponse

from .models import Run, RunAnswer, Session, Team, ToolCall
from . import adapter

ember_router = APIRouter(prefix="", tags=["ember"])


# ── helpers (TODO: implement against your Agno/AgentOS access) ───────────────
async def _agno_list_runs(session_id: str) -> list:
    """Return raw Agno run objects for a session. May require joining the
    session's stored runs; Agno fetches single runs by agent/team + run_id,
    so you likely read these from your DB / session store. TODO."""
    ...

async def _agno_get_run(run_id: str) -> tuple:
    """Resolve a run by id ALONE -> (agno_run, session_id). ember doesn't track
    whether it's an agent or team run, so keep a run_id -> (kind, owner, session)
    index, or query your store. TODO."""
    ...


# ═════════════════════════════════════════════════════════════════════════
# 1. Session-scoped run list  (THE SPINE of the Tool Calls screen + trace)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/sessions/{session_id}/runs", response_model=list[Run])
async def list_session_runs(session_id: str):
    """All runs in a session, each flattened to ember's ToolCall[]. Built by
    running every raw Agno run through `adapter.adapt_run`. Pull timing from
    GET /traces?run_id= if the run objects don't carry per-call durations."""
    raw = await _agno_list_runs(session_id)
    return [adapter.adapt_run(r, session_id=session_id) for r in raw]


# ═════════════════════════════════════════════════════════════════════════
# 2. Run resolver  (inspector + Compare A/B fetch by id)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/runs/{run_id}", response_model=Run)
async def get_run(run_id: str):
    raw, session_id = await _agno_get_run(run_id)
    return adapter.adapt_run(raw, session_id=session_id)


@ember_router.get("/runs/{run_id}/answer", response_model=RunAnswer)
async def get_run_answer(run_id: str):
    """Trivial: the run's final markdown + artifact paths. You may instead
    derive this client-side from the Run and skip the route entirely."""
    raw, _ = await _agno_get_run(run_id)
    return adapter.adapt_answer(raw)


# ═════════════════════════════════════════════════════════════════════════
# 3. Transcript thread  (the chat-like center column)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/sessions/{session_id}/thread")
async def get_thread(session_id: str):
    """Ordered turns: {id, ts, run_id, user, answer:RunAnswer}. Assemble by
    pairing each user message in the Agno session with the run it triggered.
    TODO: join session messages (GET /sessions/{id}) to runs by timestamp/run_id."""
    ...
    return {"turns": []}


# ═════════════════════════════════════════════════════════════════════════
# 4. Session list WITH rollups + ?team= filter  (sidebar / picker triage)
#    Native GET /sessions has neither rollups nor a team filter — wrap it.
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/sessions", response_model=list[Session])
async def list_sessions(team: str | None = Query(None), user_id: str | None = Query(None)):
    """Reshape native sessions + attach server-computed rollups so the sidebar
    can show fail/HITL counts and the state dot WITHOUT opening each run."""
    raw_sessions = ...   # TODO: call native GET /sessions (filter by user_id)
    out: list[Session] = []
    for s in raw_sessions:
        runs = [adapter.adapt_run(r, session_id=s["session_id"])
                for r in await _agno_list_runs(s["session_id"])]
        stats = adapter.compute_stats(runs)
        # TODO: map raw team association; filter by `team` here if provided
        out.append(Session(
            id=s["session_id"], title=s.get("title", ""), team_key=s.get("team_key", ""),
            started_at=s.get("created_at"), state=adapter.derive_session_state(stats),
            total=stats["total"], ok=stats["ok"], fail=stats["fail"],
            hitl=stats["hitl"], running=stats["running"], avg_ms=stats["avg_ms"],
        ))
    return out


# ═════════════════════════════════════════════════════════════════════════
# 5. REPLAY  (the biggest custom piece — edit → re-run → diff)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.post("/runs/{run_id}/replay")
async def replay_run(run_id: str, body: dict = Body(...)):
    """body = { prompt?, model?, edits?: {callId: {argKey: value}} }

    Behavior (backend-integration.md §5):
      • edits only      -> re-execute pinning those tool args (skip re-planning)
      • prompt/model    -> re-plan from scratch (agents may pick different tools)
      • on each overridden call set edited=true + original_args (Compare highlights these)
      • return a Run with replay_of=run_id; STREAM it like any run (see #9 / native run SSE)
    NO Agno primitive does this — you orchestrate the re-run yourself. TODO.
    """
    ...
    async def gen():
        acc = adapter.RunAccumulator(session_id="...", replay_of=run_id)
        # async for ev in your_replay_orchestrator(run_id, body):
        #     yield {"event": ev.type, "data": acc.ingest(ev).json()}
        yield {"event": "run.end", "data": "{}"}
    return EventSourceResponse(gen())


# ═════════════════════════════════════════════════════════════════════════
# 6. Per-call HITL  (wrap Agno's run-level /continue, keyed by call id)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.post("/calls/{call_id}/approve", response_model=ToolCall)
async def approve_call(call_id: str):
    """Resolve call_id -> (run_id, tool) then call Agno's
    POST /{agents|teams}/{id}/runs/{run_id}/continue to resume. TODO + verify path."""
    ...

@ember_router.post("/calls/{call_id}/reject", response_model=ToolCall)
async def reject_call(call_id: str):
    """Continue the run rejecting the confirmation (terminates that branch). TODO."""
    ...

@ember_router.patch("/calls/{call_id}", response_model=ToolCall)
async def edit_call_args(call_id: str, args: dict = Body(...)):
    """Edit the pending tool's args, THEN approve — same override mechanism as replay.
    Maps to continue-with-modified-confirmation. TODO."""
    ...


# ═════════════════════════════════════════════════════════════════════════
# 7. Audit export
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/sessions/{session_id}/export")
async def export_session(session_id: str, format: str = Query("html", pattern="^(html|md|json)$")):
    """Generate a narrated audit trail (runs + calls + linked artifacts) from the
    same Run/RunAnswer data. Build last. Return FileResponse / StreamingResponse. TODO."""
    ...


# ═════════════════════════════════════════════════════════════════════════
# 8. SSE reconnect to an in-flight run  (optional — only for resume-after-reload)
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/runs/{run_id}/events")
async def run_events(run_id: str):
    """Agno streams on the run POST; this is a CUSTOM resumable per-run channel.
    Reduce events through RunAccumulator so the reconnect emits the same shape. TODO."""
    async def gen():
        acc = adapter.RunAccumulator(session_id="...")
        # async for ev in your_event_bus.subscribe(run_id):
        #     yield {"event": ev.type, "data": acc.ingest(ev).json()}
        yield {"event": "run.end", "data": "{}"}
    return EventSourceResponse(gen())


# ═════════════════════════════════════════════════════════════════════════
# (bonus) Native + reshape: GET /teams  — add color/glyph the UI needs
# ═════════════════════════════════════════════════════════════════════════
@ember_router.get("/teams", response_model=list[Team])
async def list_teams():
    """Proxy native GET /teams; map members[] -> roster and assign color/glyph
    (Agno's team model has neither). Keep a static {team_key: (color, glyph)} map."""
    ...
