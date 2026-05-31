# Handoff: ember — multi‑agent harness UI

## Overview
ember is a developer console for running and observing teams of AI agents (backend:
**Agno / AgentOS**, served by **FastAPI**). This bundle is the **design source of truth** plus
everything a developer needs to implement it in a real codebase wired to your API.

The centerpiece is the **Workspace** (main page): a three‑pane harness — teams rail →
conversation transcript → run inspector — where each user message spawns a *run* whose agent
tool‑calls stream in live, with inline failure and human‑approval (HITL) handling, plus an
edit‑→‑replay‑→‑diff debugging loop.

## About the design files — read this first
The HTML/JS files in `prototype/` are a **high‑fidelity design reference**, not production code
to ship. They are built with in‑browser Babel + React UMD + `window`‑globals + **mock data** —
perfect for pinning down look and behavior, wrong for production. **The task is to recreate
these designs in a real frontend stack and wire them to the FastAPI backend**, using:

- `design.md` — the **authoritative visual law** (colors, type, spacing, motion, components).
  Pixel/token decisions come from here. Treat it as binding.
- `implementation-plan.md` — the **section‑by‑section build plan** (concept → steps → data →
  how it ties together), a recommended build order, and the extension roadmap.
- `backend-integration.md` — the **FastAPI/Agno contract**: the canonical run/call data model
  as Pydantic + TypeScript, the REST + SSE endpoints, and how streaming/HITL/replay map to
  Agno. This is the bridge the prototype's mock data stands in for.
- `CLAUDE.md` — drop this at your repo root; it tells Claude Code how to use all of the above.

## Fidelity
**High‑fidelity.** Final colors, typography, spacing, interactions, and states are all
specified. Recreate the UI faithfully using your stack's libraries — every value is in
`design.md`; don't re‑derive them.

## How to use this in Claude Code (the efficient path)
1. **Put the bundle in your repo.** Copy `design.md`, `implementation-plan.md`,
   `backend-integration.md`, and `prototype/` into e.g. `docs/design/`, and `CLAUDE.md` at the
   repo root (merge if you already have one).
2. **Let CLAUDE.md prime every session.** Claude Code auto‑reads root `CLAUDE.md`; it points at
   the three docs as binding context so you don't re‑paste them each turn.
3. **Build in the plan's order** (`implementation-plan.md` §15), one surface per focused
   session: foundations → data/types → Full Tool Calls screen → Workspace shell → streaming →
   replay → compare. Small, verifiable steps beat "build the whole app."
4. **Port, don't reinvent.** Tell Claude Code to read the matching `prototype/*` file as the
   behavior reference and `design.md` for exact styling — then implement in your stack.
5. **Wire the backend per `backend-integration.md`** — generate Pydantic models + TS types
   from the one run/call shape first, then replace mock reads with API calls surface by surface.

See `CLAUDE.md` for ready‑to‑paste prompts.

## Screens / Views
Full layout/behavior specs live in `implementation-plan.md` (§3–14). Summary:

- **Workspace (main page)** — 3 panes. Left **Sidebar** (264px): teams → sessions with triage
  dots. Center: top bar + roster, the **transcript thread** (each turn = user prompt + a run
  block with an inline **activity rail**, optional **HITL card**, and the rendered **answer**),
  and the **composer**. Right: the **run inspector** (400px, toggleable) with Output /
  Reasoning / **Tool Calls** / Metrics tabs.
- **Full Tool Calls screen** — session picker + clickable stat strip + filter bar (status /
  agent / search) + run‑grouped call list + full detail pane; plus loading / empty / no‑results
  states and an Export‑audit menu.
- **Trace views** — three time‑laid layouts (swim‑lanes / waterfall / sequence‑flow) to fold
  into the Tool Calls screen as a List/Trace toggle.
- **Overlays** — the **Replay editor** (edit prompt/model/args before re‑running) and the
  **Compare** overlay (LCS‑aligned two‑run diff with metric deltas + argument‑level highlight).

## Design tokens
Complete set in `design.md` §2–7 and the §9 cheat‑sheet, and verbatim in
`prototype/styles/tokens.css` (copy this file nearly as‑is). Headlines: warm‑paper neutrals
(`#FBFAF8`/`#F4F2ED`/`#fff`), four‑step warm ink, hairline lines, the four‑state triad
(passed `#1A7F4B` / failed `#C0392B` / needs‑you `#B45309` / running `#2563EB`, each with
bg+line), agent categorical hues, **Geist** (sans) + **Geist Mono** (mono), radii 4/6/8/12 +
pill, three shadows, and functional‑only keyframes.

## Interactions, behavior, state
Specified per section in `implementation-plan.md`. The app's state model (§3): a single shell
component owns `sessionId`, selection (`selRun`/`selCallId`), `inspOpen`, live/replay turns,
and the `compare`/`replayEditor` overlays; one‑way data flow, no store. Streaming phases,
HITL actions, retry, filtering, and the replay/compare loop are all detailed there and
demonstrated in the prototype.

## Assets
No external image/icon assets — all tool icons are inline monochrome SVGs in
`prototype/lib.jsx` (`ToolIcon`); avatars/badges are CSS. Fonts load from Google Fonts
(Geist, Geist Mono). No brand assets to license.

## Files in this bundle
- `design.md` — visual law
- `implementation-plan.md` — build plan + roadmap
- `backend-integration.md` — FastAPI / Agno API contract
- `CLAUDE.md` — repo‑root context for Claude Code
- `prototype/` — the hi‑fi reference implementation (HTML entry points + `styles/`, `lib.jsx`,
  `data/`, `app/`, `trace/`, `workspace/`)
