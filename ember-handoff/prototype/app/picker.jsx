/* ember — session picker dropdown. window.SessionPicker */
function SessionPicker({ current, sessions, onSelect }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  React.useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const SS = {
    attention: { c: 'var(--hitl)', label: 'Needs you' },
    failed:    { c: 'var(--fail)', label: 'Has failures' },
    done:      { c: 'var(--ok)',   label: 'Completed' },
  };

  const needsAttention = sessions.filter(s => s.state === 'attention' || s.state === 'failed');
  const settled = sessions.filter(s => s.state === 'done');

  const count = (icon, n, color) => n > 0 && React.createElement('span', { style: {
    display: 'inline-flex', alignItems: 'center', gap: 3, fontFamily: 'var(--mono)', fontSize: 11.5, color } },
    React.createElement('span', { style: { width: 5, height: 5, borderRadius: 99, background: color } }), n);

  const row = (s) => {
    const ss = SS[s.state];
    const active = current.id === s.id;
    return React.createElement('button', { key: s.id, onClick: () => { onSelect(s.id); setOpen(false); }, style: {
      display: 'grid', gridTemplateColumns: '14px 1fr auto', alignItems: 'center', gap: 11, width: '100%',
      padding: '10px 14px', textAlign: 'left', cursor: 'pointer', border: 'none',
      background: active ? 'var(--paper-sunk)' : 'transparent', borderLeft: '2px solid ' + (active ? ss.c : 'transparent') } },
      React.createElement('span', { style: { width: 8, height: 8, borderRadius: 99, background: ss.c,
        animation: s.state === 'attention' ? 'emberPulse 1.6s infinite' : 'none' } }),
      React.createElement('div', { style: { minWidth: 0 } },
        React.createElement('div', { style: { fontSize: 13.5, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, s.title),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 } },
          React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-3)' } }, s.agent),
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, s.id))),
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
        s.empty
          ? React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } }, s.reason === 'queued' ? 'queued' : 'no calls')
          : React.createElement(React.Fragment, null,
              count('ok', s.ok, 'var(--ok)'), count('fail', s.fail, 'var(--fail)'), count('hitl', s.hitl, 'var(--hitl)'))));
  };

  const cs = SS[current.state];
  return React.createElement('div', { ref, style: { position: 'relative' } },
    React.createElement('button', { onClick: () => setOpen(o => !o), style: {
      display: 'inline-flex', alignItems: 'center', gap: 9, padding: '7px 12px 7px 13px',
      background: 'var(--paper)', border: '1px solid var(--line-2)', borderRadius: 9, cursor: 'pointer',
      color: 'var(--ink)', boxShadow: open ? 'var(--shadow-sm)' : 'none' } },
      React.createElement('span', { style: { width: 7, height: 7, borderRadius: 99, background: cs.c,
        animation: current.state === 'attention' ? 'emberPulse 1.6s infinite' : 'none' } }),
      React.createElement('span', { style: { fontWeight: 600, fontSize: 14 } }, current.title),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, current.id),
      React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 11, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s' } }, '▾')),
    open && React.createElement('div', { style: {
      position: 'absolute', top: 'calc(100% + 6px)', left: 0, width: 420, zIndex: 50,
      background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 12, boxShadow: 'var(--shadow-pop)', overflow: 'hidden' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 7, padding: '10px 14px', borderBottom: '1px solid var(--line)' } },
        React.createElement('span', { style: { color: 'var(--ink-4)' } }, '⌕'),
        React.createElement('span', { style: { fontSize: 13, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } }, 'find a session…')),
      needsAttention.length > 0 && React.createElement('div', { style: secLabel }, 'Needs attention'),
      needsAttention.map(row),
      settled.length > 0 && React.createElement('div', { style: secLabel }, 'Settled'),
      settled.map(row)));
}
const secLabel = { padding: '9px 14px 5px', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-4)', fontWeight: 600, fontFamily: 'var(--sans)' };
window.SessionPicker = SessionPicker;
