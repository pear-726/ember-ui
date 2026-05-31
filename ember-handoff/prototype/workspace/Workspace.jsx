/* ember — workspace shell. window.Workspace */
function Workspace() {
  const { sessions, AG } = window.EMBERX;
  const sessById = Object.fromEntries(sessions.map(s => [s.id, s]));
  const [sessionId, setSessionId] = React.useState('sess_8fa2');
  const [selRun, setSelRun] = React.useState(null);
  const [selCallId, setSelCallId] = React.useState(null);
  const [inspOpen, setInspOpen] = React.useState(true);
  const [liveTurns, setLiveTurns] = React.useState([]);   // appended streamed turns (per session)
  const [doneIds, setDoneIds] = React.useState(() => new Set());
  const [compare, setCompare] = React.useState(null);     // { aId, bId }
  const [replayEditor, setReplayEditor] = React.useState(null); // { run, prompt }
  const liveSeq = React.useRef(0);

  const session = sessById[sessionId];
  const team = window.WS.teamForSession(sessionId);
  const turns = window.WS.turnsFor(sessionId);
  const runs = window.WS.runsById(sessionId);
  const lastRun = turns.length ? runs[turns[turns.length - 1].runId] : null;
  const myLiveTurns = liveTurns.filter(t => t.sessionId === sessionId);

  // init / on session change → select last run
  React.useEffect(() => { setSelRun(lastRun || null); setSelCallId(null); setInspOpen(!!lastRun); setCompare(null); setReplayEditor(null); }, [sessionId]);

  // resolve any run id (canned, or live runDef) to a run object
  const getRunById = (id) => runs[id] || (liveTurns.find(t => t.runDef && t.runDef.id === id) || {}).runDef || null;

  const onSelectCall = (call, run) => { setSelRun(run); setSelCallId(call ? call.id : null); setInspOpen(true); };
  const onInspectRun = (run) => { setSelRun(run); setSelCallId(null); setInspOpen(true); };

  const onRun = (txt) => {
    const id = 'live_' + (++liveSeq.current);
    const def = window.LIVE.forwardRun('run_live_' + liveSeq.current);
    setLiveTurns(ts => [...ts, { id, sessionId, kind: 'run', user: txt, ts: 'now', runDef: def }]);
  };
  const onReplay = (run, promptText) => {
    const userTurn = turns.find(t => t.runId === run.id);
    setReplayEditor({ run, prompt: promptText || (userTurn ? userTurn.user : run.label) });
  };
  const runReplay = ({ prompt, model, edits, promptChanged }) => {
    const run = replayEditor.run;
    setReplayEditor(null);
    const id = 'live_' + (++liveSeq.current);
    const def = window.LIVE.buildReplay(run, { edits, prompt, model, promptChanged, answerOverride: (!Object.keys(edits || {}).length && !promptChanged) ? window.LIVE.REPLAY_ANSWERS[run.id] : null });
    setLiveTurns(ts => [...ts, { id, sessionId, kind: 'replay', user: prompt, ts: 'now', runDef: def, compareWith: run.id }]);
  };
  const onLiveDone = (turnId) => setDoneIds(s => new Set(s).add(turnId));
  const openCompare = (aId, bId) => {
    // default the B side to a replay of A if present, else another run in session
    let b = bId;
    if (!b) {
      const replay = liveTurns.find(t => t.runDef && t.runDef.replayOf === aId);
      b = replay ? replay.runDef.id : (Object.keys(runs).find(r => r !== aId) || aId);
    }
    setCompare({ aId, bId: b });
  };

  const answer = selRun ? ((turns.find(t => t.runId === selRun.id) || liveTurns.find(t => t.runDef && t.runDef.id === selRun.id) || {}).answer || (selRun.answer)) : null;
  const roster = team ? team.roster.map(k => AG[k]) : [];
  const allRuns = [...Object.values(runs), ...liveTurns.filter(t => t.sessionId === sessionId).map(t => t.runDef)];

  return React.createElement('div', { style: { fontFamily: 'var(--sans)', background: 'var(--paper)', color: 'var(--ink)', height: '100vh', display: 'flex', overflow: 'hidden' } },
    React.createElement(window.Sidebar, { activeSessionId: sessionId, onSelectSession: setSessionId }),
    // center
    React.createElement('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 } },
      // top bar
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '11px 20px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' } },
        React.createElement(window.WUI.TeamAvatar, { team: team || window.WS.teams[0], size: 26 }),
        React.createElement('div', { style: { minWidth: 0 } },
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            React.createElement('span', { style: { fontSize: 14, fontWeight: 600, color: 'var(--ink)' } }, session.title),
            React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: { attention: 'var(--hitl)', failed: 'var(--fail)', done: 'var(--ok)' }[session.state] } })),
          React.createElement('div', { style: { fontSize: 11.5, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } }, (team ? team.name : '') + ' · ' + sessionId)),
        React.createElement('div', { style: { flex: 1 } }),
        // roster
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginRight: 4 } },
          React.createElement('span', { style: { fontSize: 11, color: 'var(--ink-4)', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600 } }, 'Team'),
          React.createElement('div', { style: { display: 'flex' } }, roster.map((a, i) => React.createElement('span', { key: i, style: { marginLeft: i ? -6 : 0, position: 'relative', zIndex: roster.length - i } }, React.createElement(window.WUI.AgentAvatar, { agent: a, size: 24 }))))),
        React.createElement('button', { style: topBtn }, '⚙ Config'),
        React.createElement('button', { onClick: () => setInspOpen(o => !o), title: 'Toggle inspector', style: { ...topBtn, background: inspOpen ? 'var(--paper-sunk)' : 'var(--surface)', color: inspOpen ? 'var(--ink)' : 'var(--ink-3)' } }, '▥')),
      // conversation or empty
      turns.length === 0 && myLiveTurns.length === 0
        ? React.createElement(EmptyConversation, { team, session })
        : React.createElement(window.Thread, { sessionId, selectedCallId: selCallId, onSelectCall, onInspectRun, onReplay },
            myLiveTurns.map(lt => React.createElement('div', { key: lt.id, style: { marginBottom: 30 } },
              React.createElement(window.UserPrompt, { turn: lt }),
              React.createElement(window.StreamingRun, { turn: lt, team, selectedCallId: selCallId, onSelectCall, onComplete: onLiveDone, onCompare: openCompare })))),
      React.createElement(window.Composer, { team, onRun })),
    // right inspector
    inspOpen && selRun && React.createElement(window.RunInspector, { run: selRun, answer, selectedCallId: selCallId, onSelectCall, onClose: () => setInspOpen(false), onCompare: openCompare }),
    // compare overlay
    compare && React.createElement(window.CompareRuns, { aRun: getRunById(compare.aId), bRun: getRunById(compare.bId), allRuns,
      onPick: (side, id) => setCompare(c => ({ ...c, [side === 'A' ? 'aId' : 'bId']: id })), onClose: () => setCompare(null) }),
    // replay editor
    replayEditor && React.createElement(window.ReplayEditor, { run: replayEditor.run, prompt: replayEditor.prompt, onSubmit: runReplay, onClose: () => setReplayEditor(null) }));
}

function EmptyConversation({ team, session }) {
  const queued = session.reason === 'queued';
  return React.createElement('div', { style: { flex: 1, display: 'grid', placeItems: 'center', padding: 40, background: 'var(--paper)' } },
    React.createElement('div', { style: { textAlign: 'center', maxWidth: 420 } },
      React.createElement('div', { style: { display: 'inline-grid', placeItems: 'center', marginBottom: 16 } }, React.createElement(window.WUI.TeamAvatar, { team: team || window.WS.teams[0], size: 48 })),
      React.createElement('div', { style: { fontSize: 17, fontWeight: 600, marginBottom: 7 } }, queued ? 'This session is queued' : 'Start a run with ' + (team ? team.name : 'the team')),
      React.createElement('div', { style: { fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.55, marginBottom: 18 } },
        queued ? 'The team hasn’t picked up this session yet. Activity will appear here as agents start working.'
               : 'Describe a task below. The orchestrator will plan it and dispatch ' + (team ? team.roster.length - 1 : 'its') + ' sub-agents, streaming every tool call into this thread.'),
      !queued && React.createElement('div', { style: { display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' } },
        ['Summarize last week’s numbers', 'Investigate an anomaly', 'Draft a report'].map(s => React.createElement('span', { key: s, style: { fontSize: 12.5, color: 'var(--ink-2)', background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 99, padding: '6px 13px' } }, s)))));
}
const topBtn = { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 8, fontSize: 12.5, color: 'var(--ink-2)', cursor: 'pointer', fontFamily: 'var(--sans)' };
window.Workspace = Workspace;
