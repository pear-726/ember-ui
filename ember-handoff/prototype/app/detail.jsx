/* ember — right pane: CallDetail. window.CallDetail */

function CopyBtn({ getText, label = 'copy' }) {
  const [done, setDone] = React.useState(false);
  const onClick = () => {
    try { navigator.clipboard.writeText(getText()); } catch (e) {}
    setDone(true); setTimeout(() => setDone(false), 1200);
  };
  return React.createElement('button', { onClick, style: {
    display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: 'var(--mono)', fontSize: 11,
    color: done ? 'var(--ok)' : 'var(--ink-3)', background: 'var(--surface)',
    border: '1px solid ' + (done ? 'var(--ok-line)' : 'var(--line-2)'), borderRadius: 6, padding: '3px 9px', cursor: 'pointer' } },
    done ? '✓ copied' : '⧉ ' + label);
}

function kvText(obj) {
  if (typeof obj === 'string') return obj;
  return Object.entries(obj).map(([k, v]) => {
    const val = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return val.includes('\n') ? k + ':\n' + val : k + ': ' + val;
  }).join('\n');
}

function KVBlock({ obj }) {
  if (typeof obj === 'string') return React.createElement('span', null, obj);
  return Object.entries(obj).map(([k, v]) => {
    const val = typeof v === 'object' ? JSON.stringify(v, null, 0) : String(v);
    const multi = val.includes('\n');
    return React.createElement('div', { key: k, style: { marginBottom: multi ? 8 : 2 } },
      React.createElement('span', { style: { color: 'var(--ink-3)' } }, k),
      React.createElement('span', { style: { color: 'var(--ink-4)' } }, ': '),
      multi
        ? React.createElement('div', { style: { color: 'var(--ink)', paddingLeft: 14, borderLeft: '2px solid var(--line-2)', marginTop: 4, whiteSpace: 'pre-wrap' } }, val)
        : React.createElement('span', { style: { color: 'var(--ink)' } }, val));
  });
}

function Card({ label, badge, badgeColor, copyText, children }) {
  return React.createElement('div', { style: { marginBottom: 18 } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 } },
      React.createElement('span', { style: { fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-3)', fontWeight: 600 } }, label),
      badge && React.createElement('span', { style: { fontSize: 11, color: badgeColor, fontFamily: 'var(--mono)' } }, badge),
      React.createElement('div', { style: { flex: 1 } }),
      copyText && React.createElement(CopyBtn, { getText: copyText })),
    React.createElement('pre', { style: well }, children));
}

function CallDetail({ c, onRetry }) {
  if (!c) return React.createElement('div', { style: { display: 'grid', placeItems: 'center', height: '100%', background: 'var(--surface)', color: 'var(--ink-4)' } },
    React.createElement('div', { style: { textAlign: 'center' } },
      React.createElement('div', { style: { fontSize: 26, marginBottom: 8 } }, '⌖'),
      React.createElement('div', { style: { fontSize: 13 } }, 'Select a tool call to inspect')));

  const meta = window.STATUS[c.status];
  return React.createElement('div', { style: { overflow: 'auto', padding: '22px 26px 40px', background: 'var(--surface)' } },
    // breadcrumb
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--ink-4)', fontFamily: 'var(--mono)', marginBottom: 14 } },
      React.createElement('span', null, (c.run ? c.run.id : 'run').toUpperCase().replace('_', ' ')),
      React.createElement('span', null, '›'),
      React.createElement('span', null, c.id)),
    // header
    React.createElement('div', { style: { display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 20 } },
      React.createElement('div', { style: { width: 42, height: 42, borderRadius: 11, background: meta.bg, border: '1px solid ' + meta.line, display: 'grid', placeItems: 'center', color: meta.c, flex: '0 0 auto' } },
        React.createElement(window.ToolIcon, { tool: c.tool, size: 21 })),
      React.createElement('div', { style: { flex: 1, minWidth: 0 } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' } },
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 600, color: 'var(--ink)' } }, c.tool),
          c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--run)', background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 5, padding: '1px 7px' } }, '↻ retry')),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginTop: 7 } },
          React.createElement(window.AgentChip, { agent: c.agent }),
          React.createElement('span', { style: { fontSize: 12.5, color: 'var(--ink-3)', fontFamily: 'var(--mono)' } }, 'invoked ' + c.ts))),
      React.createElement('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 } },
        React.createElement(window.StatusBadge, { status: c.status }),
        React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 15, fontWeight: 500, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-2)' } }, window.fmtMs(c.ms)))),

    c.status === 'hitl' && React.createElement(HitlBlock, { c }),

    React.createElement(Card, { label: 'Arguments', badge: 'input', copyText: () => kvText(c.args) },
      React.createElement(KVBlock, { obj: c.args })),

    c.status === 'fail' ? React.createElement(ErrorBlock, { error: c.error, onRetry })
      : c.status === 'hitl' ? null
      : c.status === 'running' ? React.createElement(RunningBlock, null)
      : React.createElement(Card, { label: 'Result', badge: '✓ returned', badgeColor: 'var(--ok)', copyText: () => kvText(c.result) },
          React.createElement(KVBlock, { obj: c.result })));
}

function ErrorBlock({ error, onRetry }) {
  return React.createElement('div', { style: { marginBottom: 18 } },
    React.createElement('div', { style: { fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--fail)', fontWeight: 600, marginBottom: 8 } }, 'Error'),
    React.createElement('div', { style: { background: 'var(--fail-bg)', border: '1px solid var(--fail-line)', borderRadius: 10, padding: '16px 18px' } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 9 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 13.5, fontWeight: 600, color: 'var(--fail)' } }, error.type),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--fail)', background: 'var(--surface)', border: '1px solid var(--fail-line)', borderRadius: 5, padding: '1px 7px' } }, error.code)),
      React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink)', lineHeight: 1.55, marginBottom: 12 } }, error.message),
      React.createElement('div', { style: { display: 'flex', gap: 8, fontSize: 12.5, color: 'var(--ink-2)', borderTop: '1px solid var(--fail-line)', paddingTop: 11, lineHeight: 1.5 } },
        React.createElement('span', null, '💡'), React.createElement('span', null, error.hint)),
      React.createElement('div', { style: { display: 'flex', gap: 8, marginTop: 14 } },
        React.createElement('button', { onClick: onRetry, style: { ...btn, background: 'var(--run)', color: '#fff', border: 'none' } }, '↻  Retry call'),
        React.createElement('button', { style: btnGhost }, 'View agent reasoning'),
        React.createElement('button', { style: btnGhost }, 'Copy traceback'))));
}

function RunningBlock() {
  return React.createElement('div', { style: { marginBottom: 18 } },
    React.createElement('div', { style: { fontSize: 11.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--run)', fontWeight: 600, marginBottom: 8 } }, 'Output'),
    React.createElement('div', { style: { background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 10, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 10, color: 'var(--run)' } },
      React.createElement('span', { style: { width: 14, height: 14, border: '2px solid var(--run-line)', borderTopColor: 'var(--run)', borderRadius: 99, display: 'inline-block', animation: 'emberSpin .7s linear infinite' } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5 } }, 'Call in flight — streaming response…')));
}

function HitlBlock({ c }) {
  return React.createElement('div', { style: { marginBottom: 20, background: 'var(--hitl-bg)', border: '1px solid var(--hitl-line)', borderRadius: 12, padding: '18px 20px' } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } },
      React.createElement('span', { style: { width: 9, height: 9, borderRadius: 99, background: 'var(--hitl)', animation: 'emberPulse 1.6s infinite' } }),
      React.createElement('span', { style: { fontSize: 15, fontWeight: 600, color: 'var(--hitl)' } }, 'Awaiting your approval'),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-2)' } }, 'waiting ' + c.hitl.waiting)),
    React.createElement('div', { style: { fontSize: 13, color: 'var(--ink-2)', marginBottom: 5 } }, c.hitl.reason),
    React.createElement('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--fail)', background: 'var(--surface)', border: '1px solid var(--fail-line)', borderRadius: 7, padding: '5px 10px', marginBottom: 14 } }, '⚠ ', c.hitl.risk),
    React.createElement('div', { style: { display: 'flex', gap: 10 } },
      React.createElement('button', { style: { ...btn, background: 'var(--ok)', color: '#fff', border: 'none' } }, '✓  Approve & send'),
      React.createElement('button', { style: { ...btn, background: 'var(--surface)', color: 'var(--fail)', border: '1px solid var(--fail-line)' } }, '✕  Reject'),
      React.createElement('button', { style: btnGhost }, 'Edit arguments')));
}

const well = { fontFamily: 'var(--mono)', fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink)', background: 'var(--paper-sunk)', border: '1px solid var(--line-2)', borderRadius: 10, padding: '14px 16px', margin: 0, whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 320 };
const btn = { padding: '9px 16px', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--sans)' };
const btnGhost = { padding: '9px 16px', background: 'var(--surface)', color: 'var(--ink-2)', border: '1px solid var(--line-2)', borderRadius: 9, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' };

window.CallDetail = CallDetail;
