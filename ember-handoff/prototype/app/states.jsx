/* ember — non-data states: Loading skeleton, EmptyState, NoResults.
   window.LoadingState, window.EmptyState, window.NoResults */

const shimmer = {
  background: 'linear-gradient(90deg, var(--paper-sunk) 0%, #ECE9E2 40%, var(--paper-sunk) 80%)',
  backgroundSize: '400px 100%', animation: 'emberShimmer 1.3s infinite linear', borderRadius: 6,
};
const bar = (w, h = 11, mt = 0) => React.createElement('div', { style: { ...shimmer, width: w, height: h, marginTop: mt } });

function SkelRow() {
  return React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '11px 16px' } },
    React.createElement('div', { style: { ...shimmer, width: 8, height: 8, borderRadius: 99 } }),
    React.createElement('div', { style: { ...shimmer, width: 15, height: 15, borderRadius: 4 } }),
    React.createElement('div', { style: { flex: 1 } }, bar('55%', 12), bar('35%', 9, 6)),
    React.createElement('div', { style: { ...shimmer, width: 34, height: 10 } }));
}

function LoadingState() {
  return React.createElement('div', { style: { flex: 1, display: 'grid', gridTemplateColumns: '384px 1fr', minHeight: 0 } },
    React.createElement('div', { style: { borderRight: '1px solid var(--line)', background: 'var(--paper)' } },
      React.createElement('div', { style: { padding: 16, borderBottom: '1px solid var(--line)' } },
        React.createElement('div', { style: { ...shimmer, height: 36, borderRadius: 9 } }),
        React.createElement('div', { style: { ...shimmer, height: 34, borderRadius: 8, marginTop: 10 } })),
      React.createElement('div', { style: { padding: '8px 0' } },
        bar('40%', 10, 4), [0,1,2,3,4].map(i => React.createElement(SkelRow, { key: i })))),
    React.createElement('div', { style: { background: 'var(--surface)', padding: '22px 26px' } },
      React.createElement('div', { style: { display: 'flex', gap: 14, marginBottom: 22 } },
        React.createElement('div', { style: { ...shimmer, width: 42, height: 42, borderRadius: 11 } }),
        React.createElement('div', { style: { flex: 1 } }, bar('40%', 18), bar('25%', 12, 9))),
      React.createElement('div', { style: { ...shimmer, height: 120, borderRadius: 10, marginBottom: 18 } }),
      React.createElement('div', { style: { ...shimmer, height: 150, borderRadius: 10 } })));
}

function CenterMsg({ glyph, title, body, action, tint }) {
  return React.createElement('div', { style: { flex: 1, display: 'grid', placeItems: 'center', padding: 40, background: 'var(--paper)' } },
    React.createElement('div', { style: { textAlign: 'center', maxWidth: 360 } },
      React.createElement('div', { style: { width: 56, height: 56, margin: '0 auto 16px', borderRadius: 14, display: 'grid', placeItems: 'center', fontSize: 24, background: tint || 'var(--paper-sunk)', border: '1px solid var(--line-2)' } }, glyph),
      React.createElement('div', { style: { fontSize: 16, fontWeight: 600, color: 'var(--ink)', marginBottom: 7 } }, title),
      React.createElement('div', { style: { fontSize: 13.5, color: 'var(--ink-3)', lineHeight: 1.55 } }, body),
      action));
}

function EmptyState({ session }) {
  const queued = session.reason === 'queued';
  return React.createElement(CenterMsg, {
    glyph: queued ? '◷' : '◌',
    title: queued ? 'This session is queued' : 'No tool calls yet',
    body: queued
      ? 'Agents haven’t started working in this session. Tool calls will stream in here as they run.'
      : 'This session completed without invoking any tools — nothing to inspect on this tab.',
    tint: queued ? 'var(--hitl-bg)' : 'var(--paper-sunk)',
  });
}

function NoResults({ onClear }) {
  return React.createElement(CenterMsg, {
    glyph: '⌕',
    title: 'No calls match these filters',
    body: 'Try a different status, agent, or search term.',
    action: React.createElement('button', { onClick: onClear, style: { marginTop: 16, padding: '8px 16px', background: 'var(--ink)', color: 'var(--paper)', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' } }, 'Clear filters'),
  });
}

Object.assign(window, { LoadingState, EmptyState, NoResults });
