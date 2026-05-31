/* ember — compare two runs overlay. window.CompareRuns */
(function () {
  function alignCalls(A, B) {
    const n = A.length, m = B.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      dp[i][j] = A[i].tool === B[j].tool ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const rows = []; let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i].tool === B[j].tool) { rows.push({ a: A[i], b: B[j] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push({ a: A[i], b: null }); i++; }
      else { rows.push({ a: null, b: B[j] }); j++; }
    }
    while (i < n) rows.push({ a: A[i++], b: null });
    while (j < m) rows.push({ a: null, b: B[j++] });
    return rows;
  }

  function metricsOf(run) {
    const durs = run.calls.filter(c => typeof c.ms === 'number');
    const fail = run.calls.filter(c => c.status === 'fail').length;
    const avg = durs.length ? Math.round(durs.reduce((s, c) => s + c.ms, 0) / durs.length) : 0;
    const tokens = run.calls.length * 1180 + 2400;
    return { calls: run.calls.length, fail, wall: run.duration || durs.reduce((s, c) => s + c.ms, 0), avg, tokens, cost: tokens / 1000 * 0.009 };
  }

  function CompareRuns({ aRun, bRun, allRuns, onPick, onClose }) {
    const [expanded, setExpanded] = React.useState(null);
    if (!aRun || !bRun) return null;
    const rows = alignCalls(aRun.calls, bRun.calls);
    const ma = metricsOf(aRun), mb = metricsOf(bRun);

    const delta = (a, b, lowerBetter, fmt) => {
      const d = b - a; if (d === 0) return React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, '±0');
      const good = lowerBetter ? d < 0 : d > 0;
      return React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: good ? 'var(--ok)' : 'var(--fail)' } }, (d > 0 ? '+' : '') + (fmt ? fmt(d) : d));
    };

    const metricRow = (label, av, bv, da) => React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'baseline', gap: 12, padding: '9px 0', borderBottom: '1px solid var(--line)' } },
      React.createElement('span', { style: { fontSize: 12.5, color: 'var(--ink-3)' } }, label),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink-2)', minWidth: 70, textAlign: 'right' } }, av),
      React.createElement('span', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 86 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--ink)', fontWeight: 500 } }, bv), da));

    const RunChip = ({ run, side }) => {
      const m = window.STATUS[run.state === 'ok' ? 'ok' : run.state];
      return React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-4)', fontWeight: 600 } }, side),
        React.createElement('select', { value: run.id, onChange: e => onPick(side, e.target.value), style: { fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink)', background: 'var(--surface)', border: '1px solid var(--line-2)', borderRadius: 7, padding: '5px 8px', cursor: 'pointer' } },
          allRuns.map(r => React.createElement('option', { key: r.id, value: r.id }, r.id + (r.replayOf ? ' (replay)' : '') + ' · ' + r.calls.length + ' calls'))),
        React.createElement('span', { style: { width: 7, height: 7, borderRadius: 99, background: m.c } }));
    };

    return React.createElement('div', { style: { position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(26,26,23,.32)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', padding: 28 },
      onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); } },
      React.createElement('div', { style: { width: 'min(1080px, 96vw)', maxHeight: '92vh', background: 'var(--paper)', border: '1px solid var(--line-2)', borderRadius: 16, boxShadow: 'var(--shadow-pop)', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'var(--sans)' } },
        // header
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '15px 20px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' } },
          React.createElement('span', { style: { fontSize: 15, fontWeight: 600 } }, '⇄ Compare runs'),
          React.createElement('div', { style: { flex: 1 } }),
          React.createElement(RunChip, { run: aRun, side: 'A' }),
          React.createElement('span', { style: { color: 'var(--ink-4)' } }, 'vs'),
          React.createElement(RunChip, { run: bRun, side: 'B' }),
          React.createElement('button', { onClick: onClose, style: { marginLeft: 8, border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-4)', fontSize: 16 } }, '✕')),

        React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0, display: 'grid', gridTemplateColumns: '300px 1fr' } },
          // metrics rail
          React.createElement('div', { style: { borderRight: '1px solid var(--line)', padding: '16px 18px', background: 'var(--surface)' } },
            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 12, fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--ink-4)', fontWeight: 600, paddingBottom: 7, borderBottom: '1px solid var(--line-2)' } },
              React.createElement('span', null, 'Metric'), React.createElement('span', { style: { textAlign: 'right' } }, 'A'), React.createElement('span', { style: { textAlign: 'right' } }, 'B Δ')),
            metricRow('Tool calls', ma.calls, mb.calls, delta(ma.calls, mb.calls, false)),
            metricRow('Failed', ma.fail, mb.fail, delta(ma.fail, mb.fail, true)),
            metricRow('Wall-clock', window.fmtDur(ma.wall), window.fmtDur(mb.wall), delta(ma.wall, mb.wall, true, d => window.fmtDur(Math.abs(d)))),
            metricRow('Avg latency', window.fmtMs(ma.avg), window.fmtMs(mb.avg), delta(ma.avg, mb.avg, true, d => window.fmtMs(Math.abs(d)))),
            metricRow('Tokens', ma.tokens.toLocaleString(), mb.tokens.toLocaleString(), delta(ma.tokens, mb.tokens, true, d => Math.abs(d).toLocaleString())),
            metricRow('Est. cost', '$' + ma.cost.toFixed(3), '$' + mb.cost.toFixed(3), delta(+ma.cost.toFixed(3), +mb.cost.toFixed(3), true, d => '$' + Math.abs(d).toFixed(3))),
            React.createElement('div', { style: { marginTop: 16, padding: '11px 13px', background: mb.fail < ma.fail || mb.wall < ma.wall ? 'var(--ok-bg)' : 'var(--paper-sunk)', border: '1px solid ' + (mb.fail < ma.fail || mb.wall < ma.wall ? 'var(--ok-line)' : 'var(--line-2)'), borderRadius: 9, fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 } },
              mb.fail < ma.fail
                ? React.createElement('span', null, React.createElement('strong', { style: { color: 'var(--ok)' } }, 'B resolved ' + (ma.fail - mb.fail) + ' failure' + (ma.fail - mb.fail > 1 ? 's' : '')), ' and ran ', React.createElement('strong', null, window.fmtDur(ma.wall - mb.wall) + ' faster'), '.')
                : 'Runs are functionally equivalent; B is ' + (mb.wall < ma.wall ? window.fmtDur(ma.wall - mb.wall) + ' faster' : 'comparable') + '.')),

          // aligned calls
          React.createElement('div', { style: { padding: '12px 0' } },
            React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, padding: '0 18px 8px', fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--ink-4)', fontWeight: 600 } },
              React.createElement('span', null, 'Run A'), React.createElement('span', null, 'Run B')),
            rows.map((r, i) => React.createElement(DiffRow, { key: i, r, open: expanded === i, onToggle: () => setExpanded(expanded === i ? null : i) })))) ));
  }

  function CallCell({ c, missing }) {
    if (!c) return React.createElement('div', { style: { padding: '8px 12px', border: '1px dashed var(--line-2)', borderRadius: 8, color: 'var(--ink-4)', fontSize: 11.5, fontFamily: 'var(--mono)', textAlign: 'center' } }, missing || 'not run');
    const meta = window.STATUS[c.status];
    return React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', border: '1px solid ' + meta.line, borderRadius: 8, background: meta.bg } },
      React.createElement(window.Dot, { status: c.status, size: 7 }),
      React.createElement('span', { style: { color: meta.c, display: 'flex' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 13 })),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 500, color: 'var(--ink)' } }, c.tool),
      c.edited && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 9.5, color: 'var(--run)', background: 'var(--surface)', border: '1px solid var(--run-line)', borderRadius: 5, padding: '0 5px' } }, 'edited'),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-3)' } }, window.fmtMs(c.ms)));
  }

  function DiffRow({ r, open, onToggle }) {
    const changed = r.a && r.b && r.a.status !== r.b.status;
    const onlyOne = !r.a || !r.b;
    const edited = r.b && r.b.edited;
    const centerBadge = changed ? (r.a.status + '→' + r.b.status) : onlyOne ? (r.a ? 'removed' : 'added') : edited ? 'edited' : null;
    const badgeC = changed ? 'var(--ok)' : onlyOne ? 'var(--fail)' : 'var(--run)';
    const badgeL = changed ? 'var(--ok-line)' : onlyOne ? 'var(--fail-line)' : 'var(--run-line)';
    return React.createElement('div', { style: { padding: '3px 18px', background: changed ? 'var(--ok-bg)' : edited ? 'var(--run-bg)' : 'transparent' } },
      React.createElement('div', { onClick: onToggle, style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, cursor: 'pointer', alignItems: 'center', padding: '3px 0', position: 'relative' } },
        React.createElement(CallCell, { c: r.a, missing: 'only in B' }),
        React.createElement(CallCell, { c: r.b, missing: 'removed in B' }),
        centerBadge && React.createElement('span', { style: { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 2, fontFamily: 'var(--mono)', fontSize: 9.5, fontWeight: 600, color: badgeC, background: 'var(--paper)', border: '1px solid ' + badgeL, borderRadius: 99, padding: '1px 7px' } }, centerBadge)),
      open && React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '6px 0 10px' } },
        React.createElement(DiffDetail, { c: r.a, other: r.b }), React.createElement(DiffDetail, { c: r.b, other: r.a })));
  }

  function DiffDetail({ c, other }) {
    if (!c) return React.createElement('div', null);
    const kvLine = (k, v) => typeof v === 'object' ? k + ': ' + JSON.stringify(v) : (typeof v === 'string' && v.includes('\n') ? k + ':\n' + v : k + ': ' + v);
    // per-key args with highlight when this side was edited vs its originalArgs
    const argRows = Object.keys(c.args).map(k => {
      const isEdited = c.edited && c.originalArgs && String(c.originalArgs[k]) !== String(c.args[k]);
      return React.createElement('div', { key: k, style: { whiteSpace: 'pre-wrap', background: isEdited ? 'var(--run-bg)' : 'transparent', borderLeft: isEdited ? '2px solid var(--run)' : '2px solid transparent', paddingLeft: 6, margin: '1px 0' } },
        isEdited && c.originalArgs[k] != null && React.createElement('div', { style: { color: 'var(--ink-4)', textDecoration: 'line-through', opacity: .7 } }, kvLine(k, c.originalArgs[k])),
        React.createElement('div', { style: { color: isEdited ? 'var(--run)' : 'var(--ink)' } }, kvLine(k, c.args[k])));
    });
    const out = c.status === 'fail' ? c.error.type + ': ' + c.error.message : c.status === 'hitl' ? c.hitl.reason : c.result ? Object.entries(c.result).map(([k, v]) => kvLine(k, v)).join('\n') : '';
    return React.createElement('div', null,
      React.createElement('div', { style: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--ink-4)', fontWeight: 600, margin: '6px 0 4px' } }, 'args', c.edited && React.createElement('span', { style: { color: 'var(--run)', marginLeft: 6 } }, '● edited')),
      React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 11, lineHeight: 1.5, background: 'var(--paper-sunk)', border: '1px solid var(--line-2)', borderRadius: 7, padding: '8px 8px', overflow: 'auto', maxHeight: 170 } }, argRows),
      out && React.createElement('div', null,
        React.createElement('div', { style: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--ink-4)', fontWeight: 600, margin: '6px 0 4px' } }, c.status === 'fail' ? 'error' : 'result'),
        React.createElement('pre', { style: { fontFamily: 'var(--mono)', fontSize: 11, lineHeight: 1.5, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink)', background: 'var(--paper-sunk)', border: '1px solid var(--line-2)', borderRadius: 7, padding: '8px 10px', margin: 0, whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 150 } }, out)));
  }

  window.CompareRuns = CompareRuns;
})();
