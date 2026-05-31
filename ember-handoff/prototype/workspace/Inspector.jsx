/* ember — right run inspector. window.RunInspector */
function RunInspector({ run, answer, selectedCallId, onSelectCall, onClose, onCompare }) {
  const [tab, setTab] = React.useState('tools');
  React.useEffect(() => { if (selectedCallId) setTab('tools'); }, [selectedCallId]);
  if (!run) return null;
  const agents = []; const seen = new Set();
  run.calls.forEach(c => { if (!seen.has(c.agent.key)) { seen.add(c.agent.key); agents.push(c.agent); } });
  const st = window.STATUS[run.state === 'ok' ? 'ok' : run.state];

  const tabBtn = (id, label) => React.createElement('button', { key: id, onClick: () => setTab(id), style: {
    padding: '8px 11px', fontSize: 12.5, fontWeight: tab === id ? 600 : 450, fontFamily: 'var(--sans)',
    color: tab === id ? 'var(--ink)' : 'var(--ink-3)', background: 'transparent', border: 'none', cursor: 'pointer',
    borderBottom: '2px solid ' + (tab === id ? 'var(--ink)' : 'transparent'), marginBottom: -1 } }, label);

  return React.createElement('div', { style: { width: 400, flex: '0 0 auto', borderLeft: '1px solid var(--line)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', minHeight: 0 } },
    // header
    React.createElement('div', { style: { padding: '13px 16px 0', borderBottom: '1px solid var(--line)' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 11 } },
        React.createElement('span', { style: { fontSize: 13, fontWeight: 600, color: 'var(--ink)' } }, 'Run inspector'),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, run.id),
        React.createElement('div', { style: { flex: 1 } }),
        onCompare && React.createElement('button', { onClick: () => onCompare(run.id), title: 'Compare this run', style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--ink-3)', background: 'transparent', border: '1px solid var(--line-2)', borderRadius: 7, padding: '3px 9px', cursor: 'pointer', fontFamily: 'var(--sans)', marginRight: 4 } }, '⇄ Compare'),
        React.createElement('button', { onClick: onClose, style: { border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-4)', fontSize: 15 } }, '✕')),
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 } },
        React.createElement(window.StatusBadge, { status: run.state === 'ok' ? 'ok' : run.state }),
        React.createElement('div', { style: { display: 'flex', gap: -4 } }, agents.map((a, i) => React.createElement('span', { key: a.key, style: { marginLeft: i ? -5 : 0 } }, React.createElement(window.WUI.AgentAvatar, { agent: a, size: 22 })))),
        React.createElement('div', { style: { flex: 1 } }),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-3)' } }, run.calls.length + ' calls · ' + (window.fmtDur(run.duration) || 'live'))),
      React.createElement('div', { style: { display: 'flex', gap: 2 } },
        tabBtn('output', 'Output'), tabBtn('reasoning', 'Reasoning'), tabBtn('tools', 'Tool Calls'), tabBtn('metrics', 'Metrics'))),
    // body
    React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0 } },
      tab === 'tools' && React.createElement(ToolsTab, { run, answer, selectedCallId, onSelectCall }),
      tab === 'output' && React.createElement(OutputTab, { run, answer }),
      tab === 'reasoning' && React.createElement(ReasoningTab, { run }),
      tab === 'metrics' && React.createElement(MetricsTab, { run })));
}

function ToolsTab({ run, selectedCallId, onSelectCall }) {
  return React.createElement('div', null,
    React.createElement('div', { style: { padding: '4px 0' } },
      run.calls.map(c => React.createElement(CompactCall, { key: c.id, c, open: selectedCallId === c.id, onClick: () => onSelectCall(selectedCallId === c.id ? null : c, run) }))),
    React.createElement('div', { style: { padding: '12px 16px', borderTop: '1px solid var(--line)' } },
      React.createElement('a', { href: 'Tool Calls.html', style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--run)', textDecoration: 'none', fontWeight: 500 } }, 'Open full Tool Calls view ↗')));
}

function CompactCall({ c, open, onClick }) {
  const meta = window.STATUS[c.status];
  const emphasize = c.status === 'fail' || c.status === 'hitl';
  return React.createElement('div', { style: { borderBottom: '1px solid var(--line)' } },
    React.createElement('button', { onClick, style: { display: 'flex', alignItems: 'center', gap: 9, width: '100%', textAlign: 'left', cursor: 'pointer', border: 'none', padding: '9px 16px',
      background: open ? 'var(--paper-sunk)' : (emphasize ? meta.bg : 'transparent'), boxShadow: emphasize && !open ? 'inset 2px 0 0 ' + meta.c : 'none' } },
      React.createElement(window.Dot, { status: c.status, size: 7, pulse: true }),
      React.createElement('span', { style: { color: emphasize ? meta.c : 'var(--ink-3)', display: 'flex' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 14 })),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' } }, c.tool),
      React.createElement(window.WUI.AgentAvatar, { agent: c.agent, size: 18 }),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-4)' } }, window.fmtMs(c.ms))),
    open && React.createElement('div', { style: { padding: '2px 16px 14px' } },
      React.createElement(MiniWell, { label: 'Arguments', obj: c.args }),
      c.status === 'fail' ? React.createElement(MiniWell, { label: 'Error', obj: c.error.type + ': ' + c.error.message + '\n↳ ' + c.error.hint, tone: 'fail' })
        : c.status === 'hitl' ? React.createElement(MiniWell, { label: 'Status', obj: c.hitl.reason + ' (waiting ' + c.hitl.waiting + ')', tone: 'hitl' })
        : c.status === 'running' ? React.createElement(MiniWell, { label: 'Status', obj: 'streaming response…', tone: 'run' })
        : React.createElement(MiniWell, { label: 'Result', obj: c.result })));
}

function MiniWell({ label, obj, tone }) {
  const text = typeof obj === 'string' ? obj : Object.entries(obj).map(([k, v]) => typeof v === 'string' && v.includes('\n') ? k + ':\n' + v : k + ': ' + (typeof v === 'object' ? JSON.stringify(v) : v)).join('\n');
  const tc = { fail: { c: 'var(--fail)', bg: 'var(--fail-bg)', line: 'var(--fail-line)' }, hitl: { c: 'var(--hitl)', bg: 'var(--hitl-bg)', line: 'var(--hitl-line)' }, run: { c: 'var(--run)', bg: 'var(--run-bg)', line: 'var(--run-line)' } }[tone];
  return React.createElement('div', { style: { marginTop: 9 } },
    React.createElement('div', { style: { fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: tc ? tc.c : 'var(--ink-4)', fontWeight: 600, marginBottom: 5 } }, label),
    React.createElement('pre', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, lineHeight: 1.5, color: tc ? tc.c : 'var(--ink)', background: tc ? tc.bg : 'var(--paper-sunk)', border: '1px solid ' + (tc ? tc.line : 'var(--line-2)'), borderRadius: 8, padding: '9px 11px', margin: 0, whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 160 } }, text));
}

function OutputTab({ run, answer }) {
  const files = run.calls.filter(c => c.tool === 'write_file' && c.result).map(c => c.args.path);
  return React.createElement('div', { style: { padding: '16px 18px' } },
    answer && React.createElement(window.WUI.RichText, { text: answer }),
    files.length > 0 && React.createElement('div', { style: { marginTop: 16 } },
      React.createElement('div', { style: { fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--ink-4)', fontWeight: 600, marginBottom: 7 } }, 'Artifacts'),
      files.map(f => React.createElement('a', { key: f, href: '#', style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: '1px solid var(--line-2)', borderRadius: 8, marginBottom: 6, textDecoration: 'none', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--run)' } },
        React.createElement(window.ToolIcon, { tool: 'read_file', size: 13 }), f, React.createElement('span', { style: { flex: 1 } }), '↓'))));
}

function ReasoningTab({ run }) {
  return React.createElement('div', { style: { padding: '16px 18px', fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.6 } },
    React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-4)', marginBottom: 10 } }, 'orchestrator plan'),
    React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 9 } },
      run.calls.map((c, i) => React.createElement('div', { key: c.id, style: { display: 'flex', gap: 10 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', flex: '0 0 auto', marginTop: 2 } }, (i + 1) + '.'),
        React.createElement('div', null,
          React.createElement('span', { style: { color: 'var(--ink)' } }, 'Dispatch '),
          React.createElement('span', { style: { color: `var(--ag-${c.agent.key})`, fontWeight: 500 } }, c.agent.name),
          React.createElement('span', { style: { color: 'var(--ink)' } }, ' → '),
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink)' } }, c.tool),
          React.createElement('span', { style: { color: 'var(--ink-3)' } }, c.status === 'fail' ? ' — failed, will retry' : c.status === 'hitl' ? ' — pause for approval' : c.retry ? ' — retry on larger warehouse' : ' — ok'))))));
}

function MetricsTab({ run }) {
  const ok = run.calls.filter(c => c.status === 'ok').length;
  const fail = run.calls.filter(c => c.status === 'fail').length;
  const durs = run.calls.filter(c => typeof c.ms === 'number');
  const avg = durs.length ? Math.round(durs.reduce((s, c) => s + c.ms, 0) / durs.length) : 0;
  const slow = durs.length ? Math.max(...durs.map(c => c.ms)) : 0;
  const tokens = run.calls.length * 1180 + 2400;
  const row = (k, v, color) => React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '11px 0', borderBottom: '1px solid var(--line)' } },
    React.createElement('span', { style: { fontSize: 12.5, color: 'var(--ink-3)' } }, k),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 13, color: color || 'var(--ink)', fontWeight: 500 } }, v));
  return React.createElement('div', { style: { padding: '6px 18px 16px' } },
    row('Tool calls', run.calls.length),
    row('Passed', ok, 'var(--ok)'),
    fail > 0 && row('Failed', fail, 'var(--fail)'),
    row('Avg latency', window.fmtMs(avg)),
    row('Slowest call', window.fmtMs(slow), slow > 5000 ? 'var(--fail)' : null),
    row('Wall-clock', window.fmtDur(run.duration) || 'in progress'),
    row('Tokens', tokens.toLocaleString()),
    row('Est. cost', '$' + (tokens / 1000 * 0.009).toFixed(3)));
}
window.RunInspector = RunInspector;
