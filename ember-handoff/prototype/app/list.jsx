/* ember — left pane: FilterBar + CallList. window.FilterBar, window.CallList */

function FilterBar({ statusF, setStatusF, counts, agents, agentF, setAgentF, query, setQuery, shown, total }) {
  const seg = (id, label, n, color) => React.createElement('button', { key: id, onClick: () => setStatusF(id), style: {
    display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 6, cursor: 'pointer',
    border: 'none', fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500,
    background: statusF === id ? 'var(--surface)' : 'transparent',
    color: statusF === id ? 'var(--ink)' : 'var(--ink-3)', boxShadow: statusF === id ? 'var(--shadow-sm)' : 'none' } },
    color && React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: color } }),
    label, n != null && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: statusF === id ? 'var(--ink-3)' : 'var(--ink-4)' } }, n));

  return React.createElement('div', { style: { padding: '12px 16px', borderBottom: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--paper)' } },
    React.createElement('div', { style: { display: 'flex', gap: 2, padding: 3, background: 'var(--paper-sunk)', border: '1px solid var(--line)', borderRadius: 9 } },
      seg('all', 'All', counts.total),
      seg('ok', 'Passed', counts.ok, 'var(--ok)'),
      seg('fail', 'Failed', counts.fail, 'var(--fail)'),
      seg('hitl', 'Needs you', counts.hitl, 'var(--hitl)')),
    React.createElement('div', { style: { display: 'flex', gap: 8 } },
      React.createElement('div', { style: { flex: 1, display: 'flex', alignItems: 'center', gap: 7, padding: '8px 11px', background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 8 } },
        React.createElement('span', { style: { color: 'var(--ink-4)' } }, '⌕'),
        React.createElement('input', { value: query, onChange: e => setQuery(e.target.value), placeholder: 'search tool · args · output',
          style: { flex: 1, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink)' } }),
        query
          ? React.createElement('button', { onClick: () => setQuery(''), style: { border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-4)', fontSize: 13, padding: 0 } }, '✕')
          : React.createElement('kbd', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)', border: '1px solid var(--line-2)', borderRadius: 4, padding: '0 5px', background: 'var(--paper-sunk)' } }, '/')),
      React.createElement(AgentFilter, { agents, agentF, setAgentF })),
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } },
      React.createElement('span', null, shown === total ? total + ' calls' : shown + ' of ' + total + ' calls'),
      (statusF !== 'all' || agentF !== 'all' || query)
        && React.createElement('button', { onClick: () => { setStatusF('all'); setAgentF('all'); setQuery(''); }, style: { border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--run)', fontFamily: 'var(--mono)', fontSize: 11.5 } }, 'clear filters')));
}

function AgentFilter({ agents, agentF, setAgentF }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  const label = agentF === 'all' ? 'All agents' : agents.find(a => a.key === agentF)?.name || 'Agent';
  return React.createElement('div', { ref, style: { position: 'relative' } },
    React.createElement('button', { onClick: () => setOpen(o => !o), style: {
      display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 11px', height: '100%',
      background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 8, cursor: 'pointer',
      fontFamily: 'var(--sans)', fontSize: 12.5, color: 'var(--ink-2)', whiteSpace: 'nowrap' } },
      agentF !== 'all' && React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: `var(--ag-${agentF})` } }),
      label, React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 10 } }, '▾')),
    open && React.createElement('div', { style: { position: 'absolute', top: 'calc(100% + 5px)', right: 0, width: 190, zIndex: 40,
      background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 10, boxShadow: 'var(--shadow-pop)', overflow: 'hidden', padding: 4 } },
      [{ key: 'all', name: 'All agents' }, ...agents].map(a => React.createElement('button', { key: a.key, onClick: () => { setAgentF(a.key); setOpen(false); }, style: {
        display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '7px 9px', borderRadius: 6, cursor: 'pointer', border: 'none', textAlign: 'left',
        background: agentF === a.key ? 'var(--paper-sunk)' : 'transparent', fontFamily: 'var(--sans)', fontSize: 12.5, color: 'var(--ink)' } },
        a.key !== 'all' && React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: `var(--ag-${a.key})` } }),
        a.name))));
}

function CallList({ runs, sel, onSelect }) {
  return React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0 } },
    runs.map(r => React.createElement('div', { key: r.id },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '11px 16px 6px', position: 'sticky', top: 0, background: 'linear-gradient(var(--paper), var(--paper) 70%, transparent)', zIndex: 1 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-4)', fontWeight: 600 } }, 'RUN ' + r.n),
        React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 } }, r.label),
        React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: window.STATUS[r.state].c, flex: '0 0 auto' } })),
      r.calls.map(c => React.createElement(CallItem, { key: c.id, c, active: sel === c.id, onClick: () => onSelect(c.id) })))));
}

function CallItem({ c, active, onClick }) {
  const meta = window.STATUS[c.status];
  const emphasize = c.status === 'fail' || c.status === 'hitl';
  return React.createElement('button', { onClick, style: {
    display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', cursor: 'pointer',
    padding: '9px 16px 9px 14px', border: 'none', borderLeft: '2px solid ' + (active ? meta.c : 'transparent'),
    background: active ? 'var(--surface)' : (emphasize ? meta.bg : 'transparent'),
    boxShadow: active ? 'inset -1px 0 0 var(--line), 0 1px 0 var(--line)' : 'none' } },
    React.createElement(window.Dot, { status: c.status, size: 8, pulse: true }),
    React.createElement('span', { style: { color: emphasize ? meta.c : 'var(--ink-3)', display: 'flex', flex: '0 0 auto' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 15 })),
    React.createElement('div', { style: { flex: 1, minWidth: 0 } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 500, color: 'var(--ink)' } }, c.tool),
        c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--run)', background: 'var(--run-bg)', borderRadius: 4, padding: '0 4px' } }, '↻')),
      React.createElement('div', { style: { fontSize: 11.5, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.agent.name)),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-4)', flex: '0 0 auto' } }, window.fmtMs(c.ms)));
}

Object.assign(window, { FilterBar, CallList });
