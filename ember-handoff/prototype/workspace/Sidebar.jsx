/* ember — workspace left rail: teams → sessions. window.Sidebar */
function Sidebar({ activeSessionId, onSelectSession }) {
  const { teams, teamForSession } = window.WS;
  const sessById = Object.fromEntries(window.EMBERX.sessions.map(s => [s.id, s]));
  const activeTeam = teamForSession(activeSessionId);
  const [expanded, setExpanded] = React.useState(() => new Set([activeTeam ? activeTeam.key : teams[0].key]));
  const toggle = (k) => setExpanded(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const SDOT = { attention: 'var(--hitl)', failed: 'var(--fail)', done: 'var(--ok)' };

  return React.createElement('div', { style: { width: 264, flex: '0 0 auto', borderRight: '1px solid var(--line)', background: 'var(--paper)', display: 'flex', flexDirection: 'column', minHeight: 0 } },
    // brand + new
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, padding: '13px 14px' } },
      React.createElement('div', { style: { width: 24, height: 24, borderRadius: 7, background: 'var(--ink)', display: 'grid', placeItems: 'center' } },
        React.createElement('span', { style: { width: 9, height: 9, borderRadius: 99, background: 'var(--hitl)', boxShadow: '0 0 8px var(--hitl)' } })),
      React.createElement('span', { style: { fontSize: 15, fontWeight: 600, letterSpacing: '-.01em' } }, 'ember'),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('button', { title: 'New session', style: { width: 28, height: 28, borderRadius: 8, border: '1px solid var(--line-2)', background: 'var(--surface)', cursor: 'pointer', fontSize: 16, color: 'var(--ink-2)', lineHeight: 1 } }, '+')),
    // search
    React.createElement('div', { style: { padding: '0 12px 10px' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 7, padding: '7px 10px', background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 8 } },
        React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 13 } }, '⌕'),
        React.createElement('span', { style: { fontSize: 12.5, color: 'var(--ink-4)' } }, 'Search teams & sessions'),
        React.createElement('div', { style: { flex: 1 } }),
        React.createElement('kbd', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-4)', border: '1px solid var(--line-2)', borderRadius: 4, padding: '0 5px', background: 'var(--paper-sunk)' } }, '⌘K'))),
    React.createElement('div', { style: { padding: '2px 14px 6px', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-4)', fontWeight: 600 } }, 'Agent teams'),
    // teams
    React.createElement('div', { style: { flex: 1, overflow: 'auto', padding: '0 8px' } },
      teams.map(team => {
        const open = expanded.has(team.key);
        const tSessions = team.sessions.map(id => sessById[id]).filter(Boolean);
        const attn = tSessions.filter(s => s.state === 'attention' || s.state === 'failed').length;
        return React.createElement('div', { key: team.key, style: { marginBottom: 2 } },
          React.createElement('button', { onClick: () => toggle(team.key), style: {
            display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '8px 8px', borderRadius: 8, cursor: 'pointer', border: 'none', background: 'transparent', textAlign: 'left' } },
            React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 9, width: 9, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s' } }, '▾'),
            React.createElement(window.WUI.TeamAvatar, { team, size: 24 }),
            React.createElement('div', { style: { flex: 1, minWidth: 0 } },
              React.createElement('div', { style: { fontSize: 13, fontWeight: 500, color: 'var(--ink)' } }, team.name),
              React.createElement('div', { style: { fontSize: 11, color: 'var(--ink-4)' } }, team.roster.length + ' agents · ' + team.desc)),
            attn > 0 && React.createElement('span', { style: { width: 7, height: 7, borderRadius: 99, background: 'var(--hitl)', animation: 'emberPulse 1.6s infinite' } })),
          open && React.createElement('div', { style: { paddingLeft: 17, marginLeft: 17, borderLeft: '1px solid var(--line)', marginBottom: 4 } },
            tSessions.map(s => {
              const active = s.id === activeSessionId;
              return React.createElement('button', { key: s.id, onClick: () => onSelectSession(s.id), style: {
                display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '7px 9px', borderRadius: 7, cursor: 'pointer', border: 'none', textAlign: 'left',
                background: active ? 'var(--surface)' : 'transparent', boxShadow: active ? 'var(--shadow-sm)' : 'none' } },
                React.createElement('span', { style: { width: 7, height: 7, borderRadius: 99, flex: '0 0 auto', background: SDOT[s.state], animation: s.state === 'attention' ? 'emberPulse 1.6s infinite' : 'none' } }),
                React.createElement('span', { style: { flex: 1, minWidth: 0, fontSize: 12.5, color: active ? 'var(--ink)' : 'var(--ink-2)', fontWeight: active ? 500 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, s.title),
                s.fail > 0 && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--fail)' } }, s.fail),
                s.hitl > 0 && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--hitl)' } }, '⏸' + s.hitl));
            })));
      })),
    // footer
    React.createElement('div', { style: { borderTop: '1px solid var(--line)', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 9 } },
      React.createElement('span', { style: { width: 26, height: 26, borderRadius: 99, background: 'var(--ag-orch-bg)', color: 'var(--ag-orch)', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 600, fontFamily: 'var(--mono)' } }, 'DK'),
      React.createElement('div', { style: { flex: 1, minWidth: 0 } },
        React.createElement('div', { style: { fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' } }, 'devkit / acme'),
        React.createElement('div', { style: { fontSize: 11, color: 'var(--ink-4)', fontFamily: 'var(--mono)' } }, 'AgentOS · prod')),
      React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 12 } }, '⚙')));
}
window.Sidebar = Sidebar;
