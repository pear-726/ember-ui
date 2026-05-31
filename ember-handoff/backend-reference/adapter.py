"""
ember ⇄ Agno  —  run-shape ADAPTER
===================================================================
⚠️  REFERENCE SCAFFOLD — NOT PRODUCTION CODE.
    This is a starting point to show SHAPE and INTENT. Field names below
    (RunOutput.tools, ToolExecution.tool_name, event types, etc.) are
    PLAUSIBLE, not verified. Claude Code MUST check them against the real
    Agno version in use (inspect `agno.run.RunOutput` / the run-event
    classes, and your AgentOS `/openapi.json`) and adjust accordingly.
===================================================================

WHY THIS FILE EXISTS
--------------------
The entire ember UI consumes ONE shape: a `Run` whose `calls[]` is a flat list
of `ToolCall`s, each with a status in {ok, fail, hitl, running}. Agno gives you
a `RunOutput` (for a finished run) or a stream of run events (for a live one),
where tool activity is nested inside events/messages and there is no single
"status" field — it's derived.

`adapt_run()` (finished) and `RunAccumulator` (streaming) are the ONLY two places
that know about Agno's shape. Build them once; every route and the live stream
reuse them — so the inspector, trace views, and Compare never branch on where a
run came from. This is the linchpin of the integration (see backend-integration.md
§3 "SSE convergence" and §8.3).

The ember Pydantic models (Run, ToolCall, Agent, ToolError, HitlInfo, RunAnswer,
Session, ...) are defined in backend-integration.md §1.1 — assume they live in
`models.py` and are imported here.
"""

from __future__ import annotations
from typing import Any, Iterable

from .models import (            # <- generated from backend-integration.md §1.1
    Run, ToolCall, Agent, ToolError, HitlInfo, RunAnswer,
    CallStatus, RunState,
)


# ---------------------------------------------------------------------------
# 1. STATUS DERIVATION  — the heart of the mapping
# ---------------------------------------------------------------------------
def derive_call_status(te: Any) -> CallStatus:
    """Collapse an Agno tool-execution into ember's 4-state enum.

    TODO(claude-code): replace the getattr() guesses with the real
    ToolExecution attributes for your Agno version.
        running : the call started but hasn't returned yet
        hitl    : a `requires_confirmation` tool, paused awaiting a human
        fail    : the call returned an error
        ok      : the call returned successfully
    """
    if getattr(te, "requires_confirmation", False) and not getattr(te, "confirmed", False):
        return CallStatus.hitl
    if getattr(te, "result", None) is None and not getattr(te, "tool_call_error", None):
        return CallStatus.running
    if getattr(te, "tool_call_error", None) or getattr(te, "error", None):
        return CallStatus.fail
    return CallStatus.ok


def derive_run_state(calls: list[ToolCall]) -> RunState:
    """Run-level state = the loudest call state present.
    Priority: hitl > fail > running > ok  (matches the UI's triage emphasis)."""
    states = {c.status for c in calls}
    if CallStatus.hitl in states:    return RunState.hitl
    if CallStatus.fail in states:    return RunState.fail
    if CallStatus.running in states: return RunState.running
    return RunState.ok


# ---------------------------------------------------------------------------
# 2. SINGLE TOOL CALL  — Agno ToolExecution -> ember ToolCall
# ---------------------------------------------------------------------------
def adapt_tool_call(te: Any, run_id: str) -> ToolCall:
    """TODO(claude-code): map real fields. `te` is one Agno tool execution."""
    status = derive_call_status(te)
    return ToolCall(
        id=getattr(te, "id", None) or getattr(te, "tool_call_id"),
        run_id=run_id,
        agent=Agent(                                   # which member agent ran it
            key=getattr(te, "agent_id", "orch"),
            name=getattr(te, "agent_name", "Orchestrator"),
        ),
        tool=getattr(te, "tool_name"),
        status=status,
        ms=getattr(te, "duration_ms", None),           # or from /traces (see note)
        ts=getattr(te, "created_at", None),
        args=getattr(te, "tool_args", {}) or {},
        result=(getattr(te, "result", None) if status == CallStatus.ok else None),
        error=(_adapt_error(te) if status == CallStatus.fail else None),
        hitl=(_adapt_hitl(te) if status == CallStatus.hitl else None),
        retry=getattr(te, "is_retry", False),
        # replay/diff metadata is set by the replay route, not here:
        edited=False,
        original_args=None,
    )


def _adapt_error(te: Any) -> ToolError:
    err = getattr(te, "tool_call_error", None) or getattr(te, "error", None)
    return ToolError(
        type=getattr(err, "type", "ToolError"),
        code=getattr(err, "code", None),
        message=str(getattr(err, "message", err)),
        hint=getattr(err, "hint", None),               # often you synthesize this
    )


def _adapt_hitl(te: Any) -> HitlInfo:
    return HitlInfo(
        reason=getattr(te, "confirmation_reason", "Tool requires confirmation"),
        requested_at=getattr(te, "created_at", None),
        waiting=None,                                  # compute on the client from requested_at
        risk=getattr(te, "risk_note", None),           # synthesize per-tool if Agno doesn't carry it
    )


# ---------------------------------------------------------------------------
# 3. FINISHED RUN  — Agno RunOutput -> ember Run
# ---------------------------------------------------------------------------
def adapt_run(agno_run: Any, *, session_id: str, replay_of: str | None = None) -> Run:
    """Flatten a finished Agno run into the one shape the UI renders.

    TODO(claude-code): `agno_run.tools` is a guess for "the tool executions on
    this run". It may be `.tool_calls`, or you may need to walk `.messages`.
    Timing (`ms`) may be better sourced from GET /traces?run_id= than from the
    run object — wire whichever your build exposes.
    """
    run_id = getattr(agno_run, "run_id", None) or getattr(agno_run, "id")
    tool_execs: Iterable[Any] = getattr(agno_run, "tools", []) or []
    calls = [adapt_tool_call(te, run_id) for te in tool_execs]
    return Run(
        id=run_id,
        session_id=session_id,
        n=getattr(agno_run, "index", 0),
        label=_first_line(getattr(agno_run, "input", "") or ""),
        started_at=getattr(agno_run, "created_at", None),
        duration_ms=getattr(agno_run, "duration_ms", None),
        state=derive_run_state(calls),
        model=getattr(agno_run, "model", None),
        calls=calls,
        replay_of=replay_of,
    )


def adapt_answer(agno_run: Any) -> RunAnswer:
    """The team's final markdown reply + any files it wrote."""
    return RunAnswer(
        run_id=getattr(agno_run, "run_id", None) or getattr(agno_run, "id"),
        markdown=getattr(agno_run, "content", "") or "",
        artifacts=[                                    # files written during the run
            c.args.get("path")
            for c in (getattr(agno_run, "tools", []) or [])
            if getattr(c, "tool_name", "") == "write_file" and getattr(c, "result", None)
        ],
    )


# ---------------------------------------------------------------------------
# 4. LIVE RUN  — reduce Agno SSE/WS events into the SAME Run shape
# ---------------------------------------------------------------------------
class RunAccumulator:
    """Feed it Agno run events as they stream; `.run` is always a valid ember Run.

    THE INVARIANT (backend-integration.md §3): when the stream ends, `.run` must be
    byte-identical to what `adapt_run(GET /runs/{id})` would return. If they differ,
    the UI will sprout `if (isLive)` branches — don't let them.

    TODO(claude-code): map your Agno event class names. Common ones:
        RunStarted / RunResponseContent / ToolCallStarted /
        ToolCallCompleted / RunPaused (HITL) / RunCompleted
    """
    def __init__(self, session_id: str, replay_of: str | None = None):
        self.session_id = session_id
        self.replay_of = replay_of
        self.run: Run | None = None
        self._calls: dict[str, ToolCall] = {}

    def ingest(self, event: Any) -> Run:
        etype = getattr(event, "event", None) or type(event).__name__
        if etype in ("RunStarted",):
            self.run = Run(
                id=event.run_id, session_id=self.session_id, n=0, label="",
                started_at=getattr(event, "created_at", None), duration_ms=None,
                state=RunState.running, model=getattr(event, "model", None),
                calls=[], replay_of=self.replay_of,
            )
        elif etype in ("ToolCallStarted", "ToolCallCompleted") and self.run:
            tc = adapt_tool_call(event.tool, self.run.id)   # partial on start, full on completed
            self._calls[tc.id] = tc
            self.run.calls = list(self._calls.values())
            self.run.state = derive_run_state(self.run.calls)
        elif etype in ("RunPaused",) and self.run:
            # HITL: a requires_confirmation tool paused the run
            self.run.state = RunState.hitl
        elif etype in ("RunCompleted", "RunResponseCompleted") and self.run:
            self.run.duration_ms = getattr(event, "duration_ms", None)
            self.run.state = derive_run_state(self.run.calls)
        return self.run


# ---------------------------------------------------------------------------
# 5. ROLLUPS  — mirror the prototype's computeStats (drives sidebar triage)
# ---------------------------------------------------------------------------
def compute_stats(runs: list[Run]) -> dict:
    total = ok = fail = hitl = running = ms_sum = ms_cnt = 0
    for r in runs:
        for c in r.calls:
            total += 1
            if   c.status == CallStatus.ok:      ok += 1
            elif c.status == CallStatus.fail:    fail += 1
            elif c.status == CallStatus.hitl:    hitl += 1
            elif c.status == CallStatus.running: running += 1
            if c.ms is not None:
                ms_sum += c.ms; ms_cnt += 1
    return {"total": total, "ok": ok, "fail": fail, "hitl": hitl,
            "running": running, "avg_ms": round(ms_sum / ms_cnt) if ms_cnt else 0}


def derive_session_state(stats: dict) -> str:
    """attention (needs a human / mid-run) > failed > done."""
    if stats["hitl"] or stats["running"]:
        return "attention"
    if stats["fail"]:
        return "failed"
    return "done"


def _first_line(text: str) -> str:
    return (text.splitlines()[0] if text else "")[:120]
