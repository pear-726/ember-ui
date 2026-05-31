/* ember — center transcript thread. window.Thread */
function Thread({ sessionId, selectedCallId, onSelectCall, onInspectRun, onReplay, children }) {
  const team = window.WS.teamForSession(sessionId);
  const turns = window.WS.turnsFor(sessionId);
  const runs = window.WS.runsById(sessionId);
  return React.createElement('div', { id: 'thread-scroll', style: { flex: 1, overflow: 'auto', minHeight: 0, background: 'var(--paper)' } },
    React.createElement('div', { style: { maxWidth: 760, margin: '0 auto', padding: '26px 28px 40px' } },
      turns.map(turn => React.createElement(Turn, { key: turn.id, turn, team, run: runs[turn.runId], selectedCallId, onSelectCall, onInspectRun, onReplay })),
      children));
}

function UserPrompt({ turn }) {
  return React.createElement('div', { style: { display: 'flex', gap: 11, marginBottom: 16 } },
    React.createElement('span', { style: { width: 24, height: 24, borderRadius: 99, flex: '0 0 auto', background: 'var(--ag-orch-bg)', color: 'var(--ag-orch)', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 600, fontFamily: 'var(--mono)' } }, 'DK'),
    React.createElement('div', { style: { flex: 1 } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 } },
        React.createElement('span', { style: { fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' } }, 'You'),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, turn.ts)),
      React.createElement('div', { style: { fontSize: 15, color: 'var(--ink)', lineHeight: 1.5, fontWeight: 450 } }, turn.user)));
}
window.UserPrompt = UserPrompt;

function Turn({ turn, team, run, selectedCallId, onSelectCall, onInspectRun, onReplay }) {
  return React.createElement('div', { style: { marginBottom: 30 } },
    React.createElement(UserPrompt, { turn }),
    // team run
    run && React.createElement(RunBlock, { team, run, turn, selectedCallId, onSelectCall, onInspectRun, onReplay }));
}

function RunBlock({ team, run, turn, selectedCallId, onSelectCall, onInspectRun, onReplay }) {
  const [open, setOpen] = React.useState(run.state !== 'ok');
  const meta = window.STATUS[run.state];
  const hitlCall = run.calls.find(c => c.status === 'hitl');
  const ranFail = run.calls.some(c => c.status === 'fail');
  return React.createElement('div', { style: { display: 'flex', gap: 11 } },
    React.createElement(window.WUI.TeamAvatar, { team, size: 24 }),
    React.createElement('div', { style: { flex: 1, minWidth: 0 } },
      // header line
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 } },
        React.createElement('span', { style: { fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' } }, team.name),
        React.createElement(window.StatusBadge, { status: run.state === 'ok' ? 'ok' : run.state }),
        React.createElement('div', { style: { flex: 1 } }),
        onReplay && React.createElement('button', { onClick: () => onReplay(run, turn && turn.user), title: 'Edit & re-run this turn', style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--ink-3)', background: 'transparent', border: '1px solid var(--line-2)', borderRadius: 7, padding: '3px 9px', cursor: 'pointer', fontFamily: 'var(--sans)' } }, '↻ Replay'),
        React.createElement('button', { onClick: () => onInspectRun(run), style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--ink-3)', background: 'transparent', border: '1px solid var(--line-2)', borderRadius: 7, padding: '3px 9px', cursor: 'pointer', fontFamily: 'var(--sans)' } }, 'Inspect run ›')),
      // activity rail
      React.createElement('div', { style: { border: '1px solid var(--line)', borderRadius: 11, overflow: 'hidden', marginBottom: 14, background: 'var(--surface)' } },
        React.createElement('button', { onClick: () => setOpen(o => !o), style: { display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '9px 13px', border: 'none', background: ranFail ? 'var(--fail-bg)' : 'var(--paper)', cursor: 'pointer', textAlign: 'left' } },
          React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 9, width: 8, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s' } }, '▾'),
          React.createElement('span', { style: { fontSize: 12.5, fontWeight: 500, color: 'var(--ink-2)' } }, open ? 'Activity' : 'Worked through ' + run.calls.length + ' steps'),
          React.createElement('div', { style: { flex: 1 } }),
          React.createElement(MiniSummary, { run }),
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, window.fmtDur(run.duration) || '·')),
        open && React.createElement('div', { style: { padding: '4px 0' } },
          run.calls.map((c, i) => React.createElement(ActivityRow, { key: c.id, c, last: i === run.calls.length - 1, active: selectedCallId === c.id, onClick: () => onSelectCall(c, run) })))),
      // inline HITL
      hitlCall && React.createElement(HitlCard, { c: hitlCall }),
      // answer
      React.createElement(window.WUI.RichText, { text: turn.answer, style: { marginTop: 2 } })));
}

function MiniSummary({ run }) {
  const ok = run.calls.filter(c => c.status === 'ok').length;
  const fail = run.calls.filter(c => c.status === 'fail').length;
  const hitl = run.calls.filter(c => c.status === 'hitl').length;
  const run_ = run.calls.filter(c => c.status === 'running').length;
  const chip = (n, color) => n > 0 && React.createElement('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: 'var(--mono)', fontSize: 11, color } },
    React.createElement('span', { style: { width: 5, height: 5, borderRadius: 99, background: color } }), n);
  return React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9 } },
    chip(ok, 'var(--ok)'), chip(fail, 'var(--fail)'), chip(hitl, 'var(--hitl)'), chip(run_, 'var(--run)'));
}

function ActivityRow({ c, last, active, onClick }) {
  const meta = window.STATUS[c.status];
  const pending = c.status === 'hitl' || c.status === 'running';
  return React.createElement('button', { onClick, style: {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', cursor: 'pointer', border: 'none',
    padding: '7px 13px 7px 13px', background: active ? 'var(--paper-sunk)' : 'transparent',
    boxShadow: active ? 'inset 2px 0 0 ' + meta.c : 'none' } },
    // status node + connector
    React.createElement('span', { style: { position: 'relative', display: 'flex', flex: '0 0 auto', width: 14, justifyContent: 'center' } },
      React.createElement(window.Dot, { status: c.status, size: 8, pulse: true })),
    React.createElement(window.WUI.AgentAvatar, { agent: c.agent, size: 20 }),
    React.createElement('span', { style: { color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-3)', display: 'flex', flex: '0 0 auto' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 14 })),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', flex: '0 0 auto' } }, c.tool),
    c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 9.5, color: 'var(--run)', background: 'var(--run-bg)', borderRadius: 4, padding: '0 4px', flex: '0 0 auto' } }, '↻ retry'),
    React.createElement('span', { style: { flex: 1, minWidth: 0, fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-4)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, window.argPreview(c)),
    c.status === 'fail' && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--fail)', flex: '0 0 auto' } }, c.error.type),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', flex: '0 0 auto', minWidth: 38, textAlign: 'right' } }, window.fmtMs(c.ms)));
}

function HitlCard({ c }) {
  return React.createElement('div', { style: { background: 'var(--hitl-bg)', border: '1px solid var(--hitl-line)', borderRadius: 11, padding: '14px 16px', marginBottom: 14 } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 9 } },
      React.createElement('span', { style: { width: 9, height: 9, borderRadius: 99, background: 'var(--hitl)', animation: 'emberPulse 1.6s infinite' } }),
      React.createElement('span', { style: { fontSize: 13.5, fontWeight: 600, color: 'var(--hitl)' } }, 'Approval required'),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-3)' } }, '· ' + c.tool),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-3)' } }, 'waiting ' + c.hitl.waiting)),
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 12px', fontFamily: 'var(--mono)', fontSize: 12, marginBottom: 12, background: 'var(--surface)', border: '1px solid var(--hitl-line)', borderRadius: 8, padding: '10px 12px' } },
      Object.entries(c.args).flatMap(([k, v]) => [
        React.createElement('span', { key: k + 'k', style: { color: 'var(--ink-4)' } }, k),
        React.createElement('span', { key: k + 'v', style: { color: 'var(--ink)' } }, String(v))])),
    React.createElement('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--fail)', marginBottom: 13 } }, '⚠ ', c.hitl.risk),
    React.createElement('div', { style: { display: 'flex', gap: 9 } },
      React.createElement('button', { style: { padding: '8px 15px', background: 'var(--ok)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--sans)' } }, '✓  Approve & send'),
      React.createElement('button', { style: { padding: '8px 15px', background: 'var(--surface)', color: 'var(--fail)', border: '1px solid var(--fail-line)', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' } }, '✕  Reject'),
      React.createElement('button', { style: { padding: '8px 15px', background: 'var(--surface)', color: 'var(--ink-2)', border: '1px solid var(--line-2)', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' } }, 'Edit arguments')));
}
window.Thread = Thread;
