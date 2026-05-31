# ember — Design Guide

> **Authoritative reference for every UI choice in the ember multi‑agent harness.**
> Colors, type, spacing, motion, components, and the rules for using them. If a decision
> isn't covered here, derive it from the nearest principle below — don't invent a new
> color, font, or shadow. All token names are the literal CSS custom properties defined
> in `styles/tokens.css`; never write a `var(--…)` that isn't listed here.

---

## 1. Design philosophy

ember is a **developer observability tool**, not a consumer SaaS dashboard or an "AI
product." Every choice should make a developer debugging an agent run feel like they're
in a precise, trustworthy instrument.

**Five principles**

1. **Paper, not chrome.** A warm off‑white background (`--paper`) reads like a printed
   ledger or a terminal in light mode. No dark glassmorphism, no neon, no gradients.
2. **Sans for chrome, mono for data.** Anything the *machine* produced — tool names,
   arguments, durations, JSON, SQL, IDs, timestamps — is monospace. Anything *we* wrote —
   labels, buttons, prose answers, section titles — is sans. This split is the single most
   important rule in the system; it tells the user at a glance what is data and what is UI.
3. **Status is a color language.** Four semantic states (passed / failed / needs‑you /
   running) have fixed hues used identically everywhere — dots, badges, row tints, trace
   bars, left‑edges. A user learns the language once.
4. **Dense but breathable.** Information‑dense like a log viewer, but with enough padding,
   line‑height, and whitespace that it never feels cramped. Hairline 1px rules, not heavy
   boxes.
5. **Earn every pixel.** No filler stats, no decorative icons, no rounded‑corner cards with
   a colored left border for their own sake. If a number isn't actionable, it doesn't ship.

**Anti‑patterns (never do these):** gradient backgrounds; emoji as UI (emoji are allowed
only as inert glyphs in mock content); the fonts Inter/Roboto/Arial; chat bubbles; drop
shadows heavier than `--shadow-pop`; inventing a 5th status color; pure‑black (`#000`) text
or pure‑white page backgrounds.

---

## 2. Color

### 2.1 Paper & surfaces
The neutral stack is warm (slightly yellow‑gray), never cool blue‑gray.

| Token | Hex | Use |
|---|---|---|
| `--paper` | `#FBFAF8` | App background, the rail, thread, anything "behind." |
| `--paper-sunk` | `#F4F2ED` | Recessed wells: code/JSON blocks, the inactive segmented‑control track, expanded‑row backgrounds. |
| `--surface` | `#FFFFFF` | Raised surfaces: cards, rows, the detail pane, dropdowns, the inspector. |
| `--surface-hov` | `#FBFAF7` | Hover wash on a white surface (subtle). |

Rule: **paper → surface → paper-sunk** is the depth order. A white card sits *on* paper; a
code well sits *inside* the card, recessed.

### 2.2 Ink (text)
Four steps, warm near‑black to warm light‑gray. Never `#000`.

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#1A1A17` | Primary text, values, headings. |
| `--ink-2` | `#59574F` | Body prose, secondary labels, ghost‑button text. |
| `--ink-3` | `#8B8980` | Tertiary: captions, metadata, inactive tabs, agent sublabels. |
| `--ink-4` | `#B4B2A8` | Quaternary: placeholders, timestamps, disabled, faint hints, axis ticks. |

### 2.3 Lines
Hairlines only. Borders carry the structure so we can avoid heavy fills.

| Token | Hex | Use |
|---|---|---|
| `--line` | `#EAE7E0` | Default 1px divider between rows, sections, panes. |
| `--line-2` | `#DEDAD1` | Stronger border on interactive elements (inputs, buttons, dropdowns, wells). |
| `--line-strong` | `#CFCABE` | Emphasis separators, the "/" in the breadcrumb, hover borders. |

### 2.4 Semantic state colors — **the core language**
Each state is a triad: a saturated **text/icon** color, a pale **background** tint, and a
mid **line** color for borders on tinted surfaces. Use the triad together; never mix a
state's text color with another state's background.

| State | Meaning | `text` | `bg` | `line` |
|---|---|---|---|---|
| **Passed** (`ok`) | Tool call succeeded | `--ok` `#1A7F4B` | `--ok-bg` `#E9F4ED` | `--ok-line` `#BFE2CC` |
| **Failed** (`fail`) | Tool call errored | `--fail` `#C0392B` | `--fail-bg` `#FBEBE8` | `--fail-line` `#F0C9C2` |
| **Needs you** (`hitl`) | Awaiting human approval | `--hitl` `#B45309` | `--hitl-bg` `#FBF1DD` | `--hitl-line` `#ECD3A0` |
| **Running** (`run`) | In flight / info accent | `--run` `#2563EB` | `--run-bg` `#E9EEFD` | `--run-line` `#C5D4FA` |

`--run` (blue) doubles as the **neutral interactive accent** — links, the "retry," edited‑arg
highlights, the primary‑action‑in‑a‑tinted‑context. `--ink` (near‑black) is the **primary
button** fill; blue is reserved for in‑context affordances so the two never compete.

**Failed and Needs‑you are the loudest things on screen by design** — they get a tinted row
background *and* a 2–3px colored left‑edge (`box-shadow: inset 3px 0 0 <color>`). Passed rows
stay neutral. This is the failure‑triage priority made visual.

### 2.5 Agent categorical colors
Agents are identified by a categorical hue (text + tint pair). These are **identity**, not
status — keep them distinct from the four state colors in context (an agent chip never
implies success/failure).

| Agent role | text | bg |
|---|---|---|
| Orchestrator | `--ag-orch` `#6D28D9` (violet) | `--ag-orch-bg` `#F0EBFC` |
| ResearchAgent | `--ag-research` `#0E7490` (teal) | `--ag-research-bg` `#E2F2F5` |
| CodeAgent / QAAgent | `--ag-code` `#B45309` (amber) | `--ag-code-bg` `#FBF0DC` |
| DataAgent | `--ag-data` `#1A7F4B` (green) | `--ag-data-bg` `#E9F4ED` |

> Note: CodeAgent shares amber with `hitl` and DataAgent shares green with `ok`. That is
> acceptable because agent color only ever appears inside an **agent chip/avatar** (a pill or
> rounded square with the agent's initial), never as a bare dot in a status context. If the
> roster grows, allocate new hues from an oklch ramp that stays clear of the four state hues
> at equal lightness.

---

## 3. Typography

### 3.1 Families
Loaded from Google Fonts in `tokens.css`.

```
--sans: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
--mono: 'Geist Mono', ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, monospace;
```

Geist weights loaded: 400, 450, 500, 600, 700. Geist Mono: 400, 450, 500, 600.

**The rule again, because it governs everything:**
- **`--mono`** → tool names, arguments, results, JSON, SQL, code, durations (`842ms`,
  `30.0s`), timestamps, IDs (`run_2`, `tc_05`), session IDs, counts in chips, model names,
  axis ticks, kbd hints.
- **`--sans`** → buttons, tab labels, section labels, prose answers, status‑badge label
  text, empty‑state copy, tooltips, the composer input.

### 3.2 Type scale
Sizes are explicit px (this is a fixed‑density tool, not fluid). Common sizes:

| Role | Size / weight / family | Notes |
|---|---|---|
| Stat tile number | 21–22px / 500 / mono | The big numbers in the summary strip. |
| Detail tool name | 20px / 600 / mono | Header of the expanded call / inspector. |
| Screen / section heading | 14–17px / 600 / sans | "Run inspector", session title, empty‑state title. |
| Body / answer prose | 14px / 450 / sans, line‑height 1.62 | Team answers, empty‑state body. |
| Default UI label | 12.5–13px / 450–500 / sans | Buttons, tabs, list item titles. |
| Data row (tool, args) | 12–12.5px / 500 / mono | Activity rows, table cells, code wells. |
| Status badge | 11.5px / 500 / mono | Label inside the pill. |
| Caption / metadata | 11–11.5px / 400 / mono or sans | Timestamps, agent sublabels, counts. |
| **Section eyebrow** | 10.5–11px / 600 / sans, `text-transform: uppercase`, `letter-spacing: .06–.07em` | "ARGUMENTS", "AGENT TEAMS", "METRIC". |
| Axis tick / kbd | 9–11px / 400 / mono | Trace time ticks, `⌘K`, `/`. |

**Minimums:** never below 9px (reserved for dense trace axis ticks). General UI text floors
at 11px. Hit targets (buttons, rows) stay ≥28px tall.

`text-wrap: pretty` on prose; `white-space: pre-wrap` in all code wells.

---

## 4. Spacing, radius, elevation

### 4.1 Radius
| Token | px | Use |
|---|---|---|
| `--r-xs` | 4 | kbd, tiny inline tags (`retry`, `code`). |
| `--r-sm` | 6 | Small chips, segmented buttons, mini wells. |
| `--r-md` | 8 | Buttons, inputs, dropdowns, list items, agent avatars. |
| `--r-lg` | 12 | Cards, code wells, panels, overlays (overlays use 16). |
| pill | 99 | Status badges, agent chips, status dots, filter pills. |

### 4.2 Spacing rhythm
Base unit is loosely 4px. Common gaps: **6–12px** between related elements, **14–22px** for
padding inside cards/panes, **26–30px** between transcript turns. Use fl/grid `gap`, never
margins between siblings or whitespace‑in‑source for layout.

- Pane padding: 16–22px. Card padding: 14–18px. Code‑well padding: 11–16px.
- Row vertical padding: 7–9px (activity rows), table rows ~38px tall, waterfall rows 34px.
- The transcript content column is **max‑width 760px, centered** for readability.

### 4.3 Elevation (shadow)
Three steps only. Shadows are warm and soft (tinted `rgba(28,25,20,…)`).

| Token | Use |
|---|---|
| `--shadow-sm` | Resting raised elements: the active list item, the composer box, picker buttons. |
| `--shadow-md` | Floating node in the flow trace, hovered focus cards. |
| `--shadow-pop` | Popovers, dropdowns, and modal overlays (session picker, export menu, Compare, Replay editor). |

Borders do most of the structural work; reach for shadow only to lift something off the
plane (menus, modals, the selected node).

---

## 5. Iconography & status primitives

All defined in `lib.jsx` so every screen renders them identically.

### 5.1 Tool icons (`<ToolIcon tool>`)
14px monochrome `currentColor` SVGs, one per tool: `web_search`, `query_db`, `run_python`,
`read_file`, `write_file`, `http_request`, `send_email`, `execute_shell`. Stroke or fill per
glyph; they inherit the surrounding text color (state color in a tinted context, `--ink-3`
otherwise). **Never** draw imagery beyond this set with SVG — add a new glyph to the set if a
tool is missing.

### 5.2 Status dot (`<Dot status>`)
A 7–8px filled circle in the state color. When `pulse` is set and the status is `running` or
`hitl`, it animates with `emberPulse` (a radiating amber ring). Used as the leftmost marker
on every call row.

### 5.3 Status badge (`<StatusBadge status>`)
Pill: state `bg` fill, state `line` border, state `text` color, a leading `Dot`, mono label
("Passed" / "Failed" / "Needs you" / "Running"). The canonical "what happened" marker in
headers and rows.

### 5.4 Agent chip & avatar (`<AgentChip agent>`, `<AgentAvatar agent>`)
- **Chip:** pill with the agent's categorical text+bg, a 5px leading dot, the agent name in
  sans. Sizes `sm` / `md`.
- **Avatar:** rounded square (`--r-sm`/`--r-md`) showing the agent's initial in mono on the
  categorical tint with a 1px categorical border. Used in dense rows and overlapping roster
  stacks (negative margin overlap, `-5/-6px`).

---

## 6. Components

> Buttons, inputs, and containers all share the paper→surface→sunk logic and the radius/▾
> conventions below. Build new components from these recipes.

### 6.1 Buttons
| Variant | Fill / border / text | When |
|---|---|---|
| **Primary** | `--ink` fill, `--paper` text | The one decisive action: Run, Export audit, Run replay, Clear filters. |
| **Ghost** | `--surface` fill, `--line-2` border, `--ink-2` text | Secondary: Inspect run, Config, Compare, View reasoning, Edit args. |
| **In‑context accent** | `--run` fill, white text | Retry call, Run replay inside a tinted/error context. |
| **Approve / Reject** | `--ok` fill white / `--surface` with `--fail` text + `--fail-line` border | HITL actions only. |
| **Icon button** | 28px square, `--line-2` border, `--ink-3` glyph | Composer +/@, close ✕, toggles. |

Padding ~`7–9px × 14–17px`; font 12.5–13px / 500–600 sans. A trailing `▾` (10px, `--ink-4`)
marks anything that opens a menu.

### 6.2 Inputs & dropdowns
Inputs: `--surface` fill, `--line-2` border, `--r-md`, mono text for data fields (search,
arg editors), sans for prose (composer). Placeholder `--ink-4`. Focus: no glow — rely on the
border. An **edited/changed** field flips its border and background to the `--run` tint
(`--run-line` border, `--run-bg` fill) — this is how the Replay editor shows pending edits.

Dropdown menus: `--surface` panel, `--line-2` border, `--shadow-pop`, `--r-lg`, 4–5px inner
padding, items `--r-sm`/`--r-md` with `--paper-sunk` active/hover state and a categorical or
state dot where relevant. Section eyebrows separate groups ("Needs attention" / "Settled").

### 6.3 Segmented control (status filter)
A `--paper-sunk` track with `--line` border; the active segment becomes a raised `--surface`
chip with `--shadow-sm`. Each segment: optional state dot + sans label + mono count. This is
the All / Passed / Failed / Needs‑you control.

### 6.4 Code well
The container for any machine text (args, results, SQL, stdout). `--paper-sunk` fill,
`--line-2` border, `--r-md`/`--r-lg`, 11–16px padding, mono 12–12.5px, line‑height 1.55–1.6,
`white-space: pre-wrap`, `max-height` with scroll. Error wells swap to the `fail` triad;
running wells to the `run` triad with a spinner.

### 6.5 Cards & panels
White `--surface`, `--line`/`--line-2` border, `--r-lg`. A labeled panel = an uppercase sans
eyebrow + optional state/✓ marker + a copy button (mono, ghost) on the right, then the well
or body beneath. HITL and Error blocks are cards in their state triad.

### 6.6 Tabs
Underline tabs: active = `--ink` text + 2px `--ink` bottom border + 600 weight; inactive =
`--ink-3` + transparent border. Used for the inspector (Output / Reasoning / Tool Calls /
Metrics) and the product chrome. A tab may carry a mono count badge in a state triad
("1 failed", "1 to review").

### 6.7 Overlays (modals)
Full‑viewport scrim `rgba(26,26,23,.32)` + `backdrop-filter: blur(2px)`; centered panel,
`--surface`/`--paper`, `--line-2` border, **16px** radius, `--shadow-pop`, `max-height: 92vh`
with internal scroll. Click‑scrim‑to‑close. Header row (title + context id + close ✕),
scrollable body, optional sticky footer of actions. Compare and Replay editor are the two
overlays.

---

## 7. Motion

Defined as keyframes injected by `lib.jsx` / `live.jsx`. Motion is **functional only** —
it signals live state or arrival, never decoration.

| Keyframe | Spec | Use |
|---|---|---|
| `emberPulse` | 1.6s infinite radiating ring (amber rgba) | `hitl`/`running` dots and the "needs attention" markers — draws the eye to things awaiting action. |
| `emberSpin` | 0.7s linear `rotate(360deg)` | Running spinners (inspector running block, streaming "Running" badge, in‑flight step). |
| `emberShimmer` | 1.3s linear sliding gradient (`-400px → 400px`) | Loading skeletons only. |
| `emberFade` | 0.3s ease translateY(-3px)→0 + opacity | A new streamed activity row arriving. |
| Typewriter caret | `emberPulse` as a 1s step blink on a 7×15px block | The streamed answer while it types. |

Transitions: chevrons rotate `.15s`; nothing animates longer than ~0.3s except the
intentional infinite loops above. No easing flourishes, no slide‑in panels.

---

## 8. State design (the visual contract)

How each runtime state must look, everywhere it appears:

- **Passed:** green dot, neutral row (no tint), green badge in headers, solid green trace bar.
- **Failed:** red dot, **red row tint + red left‑edge**, red badge, red striped trace bar
  (the stripe + over‑wide duration makes a timeout unmistakable). Detail shows a red Error
  card: `type` + `code`, the message, an italic hint, and Retry / View reasoning actions.
- **Needs you (HITL):** amber **pulsing** dot, amber row tint + left‑edge, amber badge, amber
  hatched trace bar. Detail shows an amber approval card: reason, a risk callout
  (`⚠ …` on a white inset), the arguments well, and Approve / Reject / Edit actions.
- **Running:** blue **pulsing** dot, blue hatched/animated bar, a spinner, "Running" pill;
  detail shows a blue running block ("Call in flight — streaming response…").

Non‑data states:
- **Loading:** shimmer skeletons that mirror the real two‑pane layout (don't collapse to a
  spinner) so the structure is legible before data lands.
- **Empty:** centered glyph tile + sans title + `--ink-3` body. Two flavors — "no tool calls"
  (neutral) and "queued" (amber tile, because it's a pending state).
- **No results:** centered `⌕` + "No calls match these filters" + a primary **Clear filters**.

---

## 9. Quick token cheat‑sheet

```
BG:    paper #FBFAF8 · paper-sunk #F4F2ED · surface #fff
INK:   ink #1A1A17 · ink-2 #59574F · ink-3 #8B8980 · ink-4 #B4B2A8
LINE:  line #EAE7E0 · line-2 #DEDAD1 · line-strong #CFCABE
OK:    #1A7F4B / bg #E9F4ED / line #BFE2CC
FAIL:  #C0392B / bg #FBEBE8 / line #F0C9C2
HITL:  #B45309 / bg #FBF1DD / line #ECD3A0
RUN:   #2563EB / bg #E9EEFD / line #C5D4FA
AGENT: orch #6D28D9 · research #0E7490 · code #B45309 · data #1A7F4B
FONT:  sans Geist · mono Geist Mono
RAD:   4 / 6 / 8 / 12 / pill-99 · OVERLAY 16
SHADOW: sm (rest) · md (float) · pop (menus/modals)
```

**One‑line litmus test for any new UI:** *Is machine output in mono and our chrome in sans?
Is every status drawn from the four‑color triad? Does failure shout and success stay quiet?
Is it built from paper → surface → sunk with hairline borders and at most `--shadow-pop`?*
If yes, it belongs in ember.
