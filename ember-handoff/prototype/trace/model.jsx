/* ember — shared trace layout model + detail bar. window.TRACE */
(function () {
  const parseSec = (ts) => { const [h, m, s] = ts.split(':').map(Number); return h * 3600 + m * 60 + s; };

  const fmtIdle = (sec) => {
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return sec + 's';
    return Math.floor(sec / 60) + 'm ' + (sec % 60) + 's';
  };

  // per-run geometry
  function computeRun(run, px) {
    const base = parseSec(run.calls[0].ts);
    let span = 0;
    const calls = run.calls.map(c => {
      const off = parseSec(c.ts) - base;
      const dur = c.ms ? c.ms / 1000 : 1.4;
      span = Math.max(span, off + dur);
      return { ...c, off, dur, x: off * px, w: Math.max(dur * px, c.ms ? 5 : 16) };
    });
    return { run, base, span, width: Math.max(span * px, 60), calls };
  }

  // global timeline across runs with compressed idle gaps
  function buildTimeline(runs, px, gapPx = 46) {
    let cursor = 0; const segs = [];
    runs.forEach((run, i) => {
      if (i > 0) {
        const prev = runs[i - 1];
        const idle = parseSec(run.calls[0].ts) - (parseSec(prev.calls[0].ts) + computeRun(prev, px).span);
        segs.push({ gap: true, x: cursor, w: gapPx, idle });
        cursor += gapPx;
      }
      const cr = computeRun(run, px);
      segs.push({ gap: false, x: cursor, w: cr.width, cr, run });
      cursor += cr.width;
    });
    return { segs, width: cursor };
  }

  // slim bottom detail strip, shared across all three trace layouts
  function TraceDetailBar({ c, onOpen }) {
    if (!c) return React.createElement('div', { style: { height: 66, borderTop: '1px solid var(--line)', background: 'var(--surface)', display: 'grid', placeItems: 'center', color: 'var(--ink-4)', fontSize: 12.5, fontFamily: 'var(--sans)' } }, 'Click any call in the trace to inspect it');
    const meta = window.STATUS[c.status];
    const argPreview = window.argPreview(c);
    const out = c.status === 'fail' ? (c.error.type + ': ' + c.error.message)
      : c.status === 'hitl' ? c.hitl.reason
      : c.status === 'running' ? 'streaming response…'
      : (c.result ? (c.result.stdout || JSON.stringify(c.result)).split('\n')[0] : '');
    return React.createElement('div', { style: { height: 66, borderTop: '1px solid var(--line)', background: 'var(--surface)', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', fontFamily: 'var(--sans)' } },
      React.createElement('div', { style: { width: 36, height: 36, borderRadius: 9, background: meta.bg, border: '1px solid ' + meta.line, display: 'grid', placeItems: 'center', color: meta.c, flex: '0 0 auto' } },
        React.createElement(window.ToolIcon, { tool: c.tool, size: 18 })),
      React.createElement('div', { style: { minWidth: 168, flex: '0 0 auto' } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 600, color: 'var(--ink)' } }, c.tool),
          c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--run)' } }, '↻')),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 7, marginTop: 3 } },
          React.createElement(window.AgentChip, { agent: c.agent, size: 'sm' }),
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, c.ts))),
      React.createElement('div', { style: { flex: 1, minWidth: 0, borderLeft: '1px solid var(--line)', paddingLeft: 14 } },
        React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, '→ ' + argPreview.replace(/\n/g, ' ')),
        React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-4)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 3 } }, out ? '← ' + out : '')),
      React.createElement(window.StatusBadge, { status: c.status }),
      React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 14, fontWeight: 500, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-2)', minWidth: 56, textAlign: 'right' } }, window.fmtMs(c.ms)),
      React.createElement('button', { onClick: onOpen, style: { padding: '7px 13px', background: 'var(--ink)', color: 'var(--paper)', border: 'none', borderRadius: 8, fontSize: 12.5, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)', flex: '0 0 auto' } }, 'Open ›'));
  }

  window.TRACE = { parseSec, fmtIdle, computeRun, buildTimeline, TraceDetailBar, LANES: ['orch', 'research', 'data', 'code'] };
})();
