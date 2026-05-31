/* ember — Tool Calls tab shell. window.App */
const { useState, useEffect, useMemo, useRef } = React;

function StatTile({ label, value, color, note, active, onClick, dim }) {
  return React.createElement('button', { onClick, style: {
    display: 'flex', flexDirection: 'column', gap: 3, padding: '9px 18px 9px 15px', cursor: onClick ? 'pointer' : 'default',
    border: 'none', background: active ? 'var(--paper-sunk)' : 'transparent', textAlign: 'left',
    borderLeft: '2px solid ' + (active ? (color || 'var(--ink)') : 'transparent'), opacity: dim ? 0.5 : 1, borderRadius: 0 } },
    React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 21, fontWeight: 500, color: color || 'var(--ink)', lineHeight: 1 } }, value),
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
      React.createElement('span', { style: { fontSize: 10.5, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 600 } }, label),
      note && React.createElement('span', { style: { fontSize: 10.5, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } }, note)));
}

function ExportMenu() {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  const pick = (msg) => { setOpen(false); setToast(msg); setTimeout(() => setToast(null), 2600); };
  const item = (glyph, title, sub, msg) => React.createElement('button', { onClick: () => pick(msg), style: {
    display: 'flex', gap: 11, width: '100%', padding: '10px 12px', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', borderRadius: 8 },
    onMouseEnter: e => e.currentTarget.style.background = 'var(--paper-sunk)', onMouseLeave: e => e.currentTarget.style.background = 'transparent' },
    React.createElement('span', { style: { fontSize: 16, color: 'var(--ink-2)' } }, glyph),
    React.createElement('div', null,
      React.createElement('div', { style: { fontSize: 13, fontWeight: 500, color: 'var(--ink)' } }, title),
      React.createElement('div', { style: { fontSize: 11.5, color: 'var(--ink-3)', marginTop: 1 } }, sub)));
  return React.createElement('div', { ref, style: { position: 'relative' } },
    React.createElement('button', { onClick: () => setOpen(o => !o), style: {
      display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 14px', background: 'var(--ink)', color: 'var(--paper)',
      border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' } },
      '⤓  Export audit', React.createElement('span', { style: { fontSize: 10, opacity: .7 } }, '▾')),
    open && React.createElement('div', { style: { position: 'absolute', top: 'calc(100% + 6px)', right: 0, width: 268, zIndex: 50,
      background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 12, boxShadow: 'var(--shadow-pop)', padding: 5 } },
      React.createElement('div', { style: { fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-4)', fontWeight: 600, padding: '8px 12px 4px' } }, 'Audit trail'),
      item('▤', 'HTML report', 'Narrated trace + linked artifacts', 'Generating HTML audit report…'),
      item('⌄', 'Markdown summary', 'Portable, paste into a ticket', 'Exporting Markdown summary…'),
      item('{ }', 'Raw audit JSON', 'Every call, args & output', 'Copied audit JSON to clipboard')),
    toast && React.createElement('div', { style: { position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 60, whiteSpace: 'nowrap',
      background: 'var(--ink)', color: 'var(--paper)', fontSize: 12.5, padding: '9px 14px', borderRadius: 9, boxShadow: 'var(--shadow-pop)', display: 'flex', alignItems: 'center', gap: 8 } },
      React.createElement('span', { style: { color: 'var(--ok)' } }, '✓'), toast));
}

function matchCall(c, q) {
  if (!q) return true;
  const hay = [c.tool, c.agent.name, JSON.stringify(c.args), JSON.stringify(c.result || ''), JSON.stringify(c.error || ''), JSON.stringify(c.hitl || '')].join(' ').toLowerCase();
  return hay.includes(q.toLowerCase());
}

function App() {
  const { sessions, getSession } = window.EMBERX;
  const [sessionId, setSessionId] = useState('sess_8fa2');
  const [loading, setLoading] = useState(false);
  const [statusF, setStatusF] = useState('all');
  const [agentF, setAgentF] = useState('all');
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState('tc_05');
  const [extraOk, setExtraOk] = useState({}); // retried calls flip to ok

  const { session, runs, stats } = getSession(sessionId);

  const pickSession = (id) => {
    setSessionId(id); setLoading(true); setStatusF('all'); setAgentF('all'); setQuery('');
    const { runs: r } = getSession(id);
    const flat = r.flatMap(x => x.calls);
    const first = flat.find(c => c.status === 'hitl') || flat.find(c => c.status === 'fail') || flat[0];
    setTimeout(() => { setLoading(false); setSel(first ? first.id : null); }, 620);
  };

  const agents = useMemo(() => {
    const seen = new Map();
    runs.forEach(r => r.calls.forEach(c => { if (!seen.has(c.agent.key)) seen.set(c.agent.key, c.agent); }));
    return [...seen.values()];
  }, [sessionId]);

  // apply filters → runs with filtered calls, empty runs dropped
  const filtered = useMemo(() => runs.map(r => ({ ...r, calls: r.calls.filter(c => {
    const eff = extraOk[c.id] ? 'ok' : c.status;
    if (statusF !== 'all' && eff !== statusF) return false;
    if (agentF !== 'all' && c.agent.key !== agentF) return false;
    return matchCall(c, query);
  }) })).filter(r => r.calls.length > 0), [runs, statusF, agentF, query, extraOk]);

  const shown = filtered.reduce((n, r) => n + r.calls.length, 0);
  const flat = runs.flatMap(r => r.calls.map(c => ({ ...c, run: r })));
  let current = flat.find(c => c.id === sel) || null;
  if (current && extraOk[current.id]) current = { ...current, status: 'ok', error: undefined, result: current.result || { note: 'Succeeded on retry', rows: 7 } };

  const onRetry = () => { if (current) { setExtraOk(m => ({ ...m, [current.id]: true })); } };

  const clearFilters = () => { setStatusF('all'); setAgentF('all'); setQuery(''); };

  const isEmpty = session.empty || runs.length === 0;

  return React.createElement('div', { style: { fontFamily: 'var(--sans)', background: 'var(--paper)', color: 'var(--ink)', height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' } },
    // top bar
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 14, padding: '11px 22px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, paddingRight: 6 } },
        React.createElement('div', { style: { width: 22, height: 22, borderRadius: 7, background: 'var(--ink)', display: 'grid', placeItems: 'center' } },
          React.createElement('span', { style: { width: 8, height: 8, borderRadius: 99, background: 'var(--hitl)', boxShadow: '0 0 8px var(--hitl)' } })),
        React.createElement('span', { style: { fontSize: 15, fontWeight: 600, letterSpacing: '-.01em' } }, 'ember')),
      React.createElement('span', { style: { color: 'var(--line-strong)' } }, '/'),
      React.createElement(window.SessionPicker, { current: session, sessions, onSelect: pickSession }),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement(ExportMenu, null)),

    // tabs
    React.createElement('div', { style: { display: 'flex', gap: 0, padding: '0 22px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' } },
      ['Output', 'Reasoning', 'Tool Calls', 'Metrics'].map(t => {
        const on = t === 'Tool Calls';
        return React.createElement('div', { key: t, style: { display: 'flex', alignItems: 'center', gap: 7, padding: '9px 14px', fontSize: 13, fontWeight: on ? 600 : 450,
          color: on ? 'var(--ink)' : 'var(--ink-3)', cursor: 'pointer', borderBottom: '2px solid ' + (on ? 'var(--ink)' : 'transparent'), marginBottom: -1 } },
          t, on && stats.fail > 0 && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--fail)', background: 'var(--fail-bg)', border: '1px solid var(--fail-line)', borderRadius: 5, padding: '0 5px' } }, stats.fail + ' failed'),
          t === 'Tool Calls' && stats.hitl > 0 && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--hitl)', background: 'var(--hitl-bg)', border: '1px solid var(--hitl-line)', borderRadius: 5, padding: '0 5px' } }, stats.hitl + ' to review'));
      })),

    // stat strip
    !isEmpty && React.createElement('div', { style: { display: 'flex', alignItems: 'stretch', padding: '11px 16px', borderBottom: '1px solid var(--line)', background: 'var(--paper)', gap: 0 } },
      React.createElement(StatTile, { label: 'Calls', value: loading ? '—' : stats.total, color: 'var(--ink)', active: statusF === 'all', onClick: () => setStatusF('all') }),
      React.createElement(StatTile, { label: 'Passed', value: loading ? '—' : stats.ok, color: 'var(--ok)', active: statusF === 'ok', onClick: () => setStatusF('ok') }),
      React.createElement(StatTile, { label: 'Failed', value: loading ? '—' : stats.fail, color: 'var(--fail)', active: statusF === 'fail', onClick: () => setStatusF('fail'), dim: stats.fail === 0 }),
      React.createElement(StatTile, { label: 'Needs you', value: loading ? '—' : stats.hitl, color: 'var(--hitl)', note: stats.hitl ? 'waiting' : null, active: statusF === 'hitl', onClick: () => setStatusF('hitl'), dim: stats.hitl === 0 }),
      stats.running > 0 && React.createElement(StatTile, { label: 'Running', value: stats.running, color: 'var(--run)' }),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement(StatTile, { label: 'Avg latency', value: loading ? '—' : window.fmtMs(stats.avg), color: 'var(--ink-2)' }),
      React.createElement(StatTile, { label: 'Slowest', value: loading ? '—' : '30.0s', color: 'var(--ink-2)' })),

    // body
    isEmpty
      ? React.createElement(window.EmptyState, { session })
      : loading
        ? React.createElement(window.LoadingState, null)
        : React.createElement('div', { style: { flex: 1, display: 'grid', gridTemplateColumns: '384px 1fr', minHeight: 0 } },
            React.createElement('div', { style: { borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--paper)' } },
              React.createElement(window.FilterBar, { statusF, setStatusF, counts: stats, agents, agentF, setAgentF, query, setQuery, shown, total: stats.total }),
              shown === 0
                ? React.createElement(window.NoResults, { onClear: clearFilters })
                : React.createElement(window.CallList, { runs: filtered, sel, onSelect: setSel })),
            React.createElement(window.CallDetail, { c: current, onRetry })));
}

window.App = App;
