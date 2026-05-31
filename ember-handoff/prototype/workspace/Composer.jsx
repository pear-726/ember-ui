/* ember — composer. window.Composer */
function Composer({ team, onRun }) {
  const [text, setText] = React.useState('');
  const submit = () => { const v = text.trim(); if (!v) return; onRun && onRun(v); setText(''); };
  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } };
  return React.createElement('div', { style: { borderTop: '1px solid var(--line)', background: 'var(--paper)', padding: '14px 28px 16px' } },
    React.createElement('div', { style: { maxWidth: 760, margin: '0 auto' } },
      React.createElement('div', { style: { border: '1px solid var(--line-2)', borderRadius: 13, background: 'var(--surface)', boxShadow: 'var(--shadow-sm)', overflow: 'hidden' } },
        React.createElement('textarea', { value: text, onChange: e => setText(e.target.value), onKeyDown: onKey, rows: 2,
          placeholder: 'Message ' + (team ? team.name : 'the team') + '…   use @ to direct a specific agent',
          style: { width: '100%', border: 'none', outline: 'none', resize: 'none', background: 'transparent', padding: '13px 15px 4px', fontFamily: 'var(--sans)', fontSize: 14.5, color: 'var(--ink)', lineHeight: 1.5 } }),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px 10px' } },
          React.createElement('button', { style: iconBtn, title: 'Attach' }, '＋'),
          React.createElement('button', { style: iconBtn, title: 'Mention agent' }, '@'),
          React.createElement('div', { style: { flex: 1 } }),
          React.createElement('button', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 10px', borderRadius: 7, border: '1px solid var(--line-2)', background: 'var(--paper)', cursor: 'pointer', fontSize: 12, color: 'var(--ink-2)', fontFamily: 'var(--mono)' } },
            'claude-sonnet-4.5', React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 9 } }, '▾')),
          React.createElement('button', { onClick: submit, style: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '7px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'var(--sans)',
            background: text.trim() ? 'var(--ink)' : 'var(--line-2)', color: text.trim() ? 'var(--paper)' : 'var(--ink-4)' } },
            'Run', React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, opacity: .7 } }, '⏎')))),
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginTop: 8, paddingLeft: 4 } },
        React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-4)' } }, 'Runs as the orchestrator; sub-agents are dispatched automatically.'),
        React.createElement('div', { style: { flex: 1 } }),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, '⇧⏎ for newline'))));
}
const iconBtn = { width: 28, height: 28, borderRadius: 7, border: '1px solid var(--line-2)', background: 'var(--paper)', cursor: 'pointer', color: 'var(--ink-3)', fontSize: 14, display: 'grid', placeItems: 'center', fontFamily: 'var(--sans)' };
window.Composer = Composer;
