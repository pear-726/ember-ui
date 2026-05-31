/* Trace A — agent swim-lanes (Gantt). window.TraceLanes */
function TraceLanes({ runs, sel, setSel }) {
  const PX = 11;
  const T = window.TRACE;
  const tl = T.buildTimeline(runs, PX, 52);
  const lanes = T.LANES.filter(k => runs.some(r => r.calls.some(c => c.agent.key === k)));
  const flat = runs.flatMap(r => r.calls.map(c => ({ ...c, run: r })));
  const current = flat.find(c => c.id === sel);
  const LANE_H = 40, LABEL_W = 150;

  // pre-place every call: {seg, call}
  const placed = [];
  tl.segs.forEach(s => { if (!s.gap) s.cr.calls.forEach(c => placed.push({ x: s.x + c.x, w: c.w, c })); });

  return React.createElement('div', { style: { fontFamily: 'var(--sans)', background: 'var(--paper)', height: '100%', display: 'flex', flexDirection: 'column' } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderBottom: '1px solid var(--line)' } },
      React.createElement('span', { style: { fontSize: 13, fontWeight: 600 } }, 'Trace'),
      React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-3)' } }, 'by agent · sized by duration'),
      React.createElement('div', { style: { flex: 1 } }),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, '⎯ idle gaps compressed')),

    React.createElement('div', { style: { flex: 1, display: 'flex', minHeight: 0 } },
      // lane labels
      React.createElement('div', { style: { width: LABEL_W, flex: '0 0 auto', borderRight: '1px solid var(--line)', paddingTop: 40 } },
        lanes.map(k => React.createElement('div', { key: k, style: { height: LANE_H, display: 'flex', alignItems: 'center', padding: '0 14px', borderBottom: '1px solid var(--line)' } },
          React.createElement(window.AgentChip, { agent: window.EMBERX.AG[k], size: 'sm' })))),
      // scroll track
      React.createElement('div', { style: { flex: 1, overflowX: 'auto', overflowY: 'hidden' } },
        React.createElement('div', { style: { position: 'relative', width: tl.width + 80, minWidth: '100%' } },
          // band headers
          React.createElement('div', { style: { position: 'relative', height: 24 } },
            tl.segs.map((s, i) => s.gap
              ? React.createElement('div', { key: i, style: { position: 'absolute', left: s.x, width: s.w, top: 0, textAlign: 'center' } },
                  React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 9.5, color: 'var(--ink-4)' } }, '⋯ ' + T.fmtIdle(s.idle)))
              : React.createElement('div', { key: i, style: { position: 'absolute', left: s.x, width: s.w, top: 4, display: 'flex', alignItems: 'center', gap: 7, padding: '0 4px' } },
                  React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, fontWeight: 600, color: 'var(--ink-3)' } }, 'RUN ' + s.run.n),
                  React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: window.STATUS[s.run.state].c } })))),
          // axis ticks (per run, local)
          React.createElement('div', { style: { position: 'relative', height: 16 } },
            tl.segs.filter(s => !s.gap).flatMap((s, si) => {
              const ticks = []; for (let t = 0; t <= s.cr.span; t += 10) ticks.push(t);
              return ticks.map(t => React.createElement('div', { key: si + '-' + t, style: { position: 'absolute', left: s.x + t * PX, top: 0 } },
                React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--ink-4)' } }, t + 's')));
            })),
          // run separators + gap hatching across lanes
          React.createElement('div', { style: { position: 'relative' } },
            tl.segs.map((s, i) => s.gap && React.createElement('div', { key: 'g' + i, style: { position: 'absolute', left: s.x, width: s.w, top: 0, height: lanes.length * LANE_H, background: 'repeating-linear-gradient(45deg, var(--line) 0 1px, transparent 1px 7px)', opacity: .6, borderLeft: '1px dashed var(--line-2)', borderRight: '1px dashed var(--line-2)' } })),
            // lanes
            lanes.map(k => React.createElement('div', { key: k, style: { position: 'relative', height: LANE_H, borderBottom: '1px solid var(--line)' } },
              placed.filter(p => p.c.agent.key === k).map(p => React.createElement(LaneBar, { key: p.c.id, p, active: sel === p.c.id, onClick: () => setSel(p.c.id) }))))))) ),

    React.createElement(window.TRACE.TraceDetailBar, { c: current }));
}

function LaneBar({ p, active, onClick }) {
  const c = p.c, meta = window.STATUS[c.status];
  const pending = c.status === 'hitl' || c.status === 'running';
  return React.createElement('div', { onClick, style: { position: 'absolute', left: p.x, top: 9, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', zIndex: active ? 3 : 1 } },
    React.createElement('div', { style: {
      width: p.w, height: 22, borderRadius: 6, flex: '0 0 auto',
      background: pending ? meta.bg : meta.c, border: '1px solid ' + (pending ? meta.line : meta.c),
      backgroundImage: pending ? `repeating-linear-gradient(45deg, ${meta.line} 0 5px, transparent 5px 10px)`
        : c.status === 'fail' ? 'repeating-linear-gradient(90deg, rgba(255,255,255,.22) 0 2px, transparent 2px 8px)' : 'none',
      boxShadow: active ? `0 0 0 2px var(--paper), 0 0 0 4px ${meta.c}` : 'none',
      display: 'grid', placeItems: 'center', color: pending ? meta.c : '#fff',
      animation: pending ? 'emberPulse 1.6s infinite' : 'none' } },
      p.w > 24 && React.createElement(window.ToolIcon, { tool: c.tool, size: 12 })),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 500, color: active ? 'var(--ink)' : 'var(--ink-2)', whiteSpace: 'nowrap' } }, c.tool),
    React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--ink-4)', whiteSpace: 'nowrap' } }, window.fmtMs(c.ms)),
    c.retry && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--run)' } }, '↻'));
}
window.TraceLanes = TraceLanes;
