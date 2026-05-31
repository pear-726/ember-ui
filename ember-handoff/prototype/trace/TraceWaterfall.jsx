/* Trace B — waterfall cascade. window.TraceWaterfall */
function TraceWaterfall({ runs, sel, setSel }) {
  const PX = 12, LABEL_W = 296, ROW_H = 34;
  const T = window.TRACE;
  const tl = T.buildTimeline(runs, PX, 60);
  const flat = runs.flatMap(r => r.calls.map(c => ({ ...c, run: r })));
  const current = flat.find(c => c.id === sel);

  // map runId -> seg for x lookups
  const segByRun = {}; tl.segs.forEach(s => { if (!s.gap) segByRun[s.run.id] = s; });

  // build ordered render list
  const rows = [];
  tl.segs.forEach(s => {
    if (s.gap) rows.push({ type: 'gap', idle: s.idle });
    else { rows.push({ type: 'runhead', run: s.run }); s.cr.calls.forEach(c => rows.push({ type: 'call', c, seg: s })); }
  });

  const innerW = LABEL_W + tl.width + 60;

  return React.createElement('div', { style: { fontFamily: 'var(--sans)', background: 'var(--paper)', height: '100%', display: 'flex', flexDirection: 'column' } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderBottom: '1px solid var(--line)' } },
      React.createElement('span', { style: { fontSize: 13, fontWeight: 600 } }, 'Trace'),
      React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-3)' } }, 'waterfall · one row per call, ordered by start')),

    React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0 } },
      React.createElement('div', { style: { position: 'relative', width: innerW } },
        // axis header
        React.createElement('div', { style: { display: 'flex', height: 22, position: 'sticky', top: 0, background: 'var(--paper)', zIndex: 3, borderBottom: '1px solid var(--line)' } },
          React.createElement('div', { style: { width: LABEL_W, flex: '0 0 auto', position: 'sticky', left: 0, background: 'var(--paper)', display: 'flex', alignItems: 'center', padding: '0 14px' } },
            React.createElement('span', { style: { fontSize: 10, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-4)', fontWeight: 600 } }, 'Tool · agent')),
          React.createElement('div', { style: { position: 'relative', flex: 1 } },
            tl.segs.filter(s => !s.gap).flatMap((s, si) => {
              const ticks = []; for (let t = 0; t <= s.cr.span; t += 10) ticks.push(t);
              return ticks.map(t => React.createElement('span', { key: si + '-' + t, style: { position: 'absolute', left: s.x + t * PX, top: 5, fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)' } }, t + 's'));
            }))),
        // gap/gridline overlay behind rows
        React.createElement('div', { style: { position: 'absolute', left: LABEL_W, top: 22, bottom: 0, width: tl.width, pointerEvents: 'none' } },
          tl.segs.map((s, i) => s.gap
            ? React.createElement('div', { key: i, style: { position: 'absolute', left: s.x, width: s.w, top: 0, bottom: 0, background: 'repeating-linear-gradient(45deg, var(--line) 0 1px, transparent 1px 7px)', opacity: .5, borderLeft: '1px dashed var(--line-2)', borderRight: '1px dashed var(--line-2)' } })
            : React.createElement('div', { key: i, style: { position: 'absolute', left: s.x, top: 0, bottom: 0, width: 1, background: 'var(--line)' } }))),
        // rows
        rows.map((r, i) => {
          if (r.type === 'gap') return React.createElement('div', { key: i, style: { display: 'flex', alignItems: 'center', height: 22 } },
            React.createElement('div', { style: { width: LABEL_W, flex: '0 0 auto', position: 'sticky', left: 0, background: 'var(--paper)', padding: '0 14px', textAlign: 'right' } },
              React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' } }, '⋯ ' + T.fmtIdle(r.idle) + ' idle')));
          if (r.type === 'runhead') return React.createElement('div', { key: i, style: { display: 'flex', alignItems: 'center', height: 28, borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', background: 'var(--paper-sunk)' } },
            React.createElement('div', { style: { width: LABEL_W, flex: '0 0 auto', position: 'sticky', left: 0, background: 'var(--paper-sunk)', padding: '0 14px', display: 'flex', alignItems: 'center', gap: 8 } },
              React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, fontWeight: 600, color: 'var(--ink-3)' } }, 'RUN ' + r.run.n),
              React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, r.run.label),
              React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: window.STATUS[r.run.state].c } })));
          return React.createElement(WfRow, { key: i, r, PX, LABEL_W, ROW_H, active: sel === r.c.id, onClick: () => setSel(r.c.id) });
        }))),

    React.createElement(window.TRACE.TraceDetailBar, { c: current }));
}

function WfRow({ r, PX, LABEL_W, ROW_H, active, onClick }) {
  const c = r.c, meta = window.STATUS[c.status];
  const pending = c.status === 'hitl' || c.status === 'running';
  const emphasize = c.status === 'fail' || c.status === 'hitl';
  const barL = r.seg.x + c.x;
  return React.createElement('div', { onClick, style: { display: 'flex', alignItems: 'center', height: ROW_H, cursor: 'pointer',
    background: active ? 'var(--surface)' : 'transparent', boxShadow: active ? 'inset 2px 0 0 ' + meta.c : 'none' } },
    React.createElement('div', { style: { width: LABEL_W, flex: '0 0 auto', position: 'sticky', left: 0, display: 'flex', alignItems: 'center', gap: 9, padding: '0 14px',
      background: active ? 'var(--surface)' : (emphasize ? meta.bg : 'var(--paper)'), height: '100%', borderBottom: '1px solid var(--line)' } },
      React.createElement(window.Dot, { status: c.status, size: 7, pulse: true }),
      React.createElement('span', { style: { color: emphasize ? meta.c : 'var(--ink-3)', display: 'flex' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 14 })),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap' } }, c.tool),
      c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 9.5, color: 'var(--run)' } }, '↻'),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement(window.AgentChip, { agent: c.agent, size: 'sm' })),
    React.createElement('div', { style: { position: 'relative', flex: 1, height: '100%', borderBottom: '1px solid var(--line)' } },
      React.createElement('div', { style: { position: 'absolute', left: barL, top: (ROW_H - 16) / 2 - 1, display: 'flex', alignItems: 'center', gap: 7 } },
        React.createElement('div', { style: { width: c.w, height: 16, borderRadius: 5, flex: '0 0 auto',
          background: pending ? meta.bg : meta.c, border: '1px solid ' + (pending ? meta.line : meta.c),
          backgroundImage: pending ? `repeating-linear-gradient(45deg, ${meta.line} 0 5px, transparent 5px 10px)`
            : c.status === 'fail' ? 'repeating-linear-gradient(90deg, rgba(255,255,255,.22) 0 2px, transparent 2px 8px)' : 'none',
          boxShadow: active ? `0 0 0 2px var(--surface), 0 0 0 3px ${meta.c}` : 'none',
          animation: pending ? 'emberPulse 1.6s infinite' : 'none' } }),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-4)', whiteSpace: 'nowrap' } }, window.fmtMs(c.ms)))));
}
window.TraceWaterfall = TraceWaterfall;
