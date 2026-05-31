/* Trace C — sequence flow with agent handoffs. window.TraceFlow */
function TraceFlow({ runs, sel, setSel }) {
  const T = window.TRACE;
  const cols = T.LANES.filter(k => runs.some(r => r.calls.some(c => c.agent.key === k)));
  const colIdx = Object.fromEntries(cols.map((k, i) => [k, i]));
  const GUTTER = 66, COL_W = 174, ROW_H = 58, BAND_H = 34, GAP = 16, HEAD_H = 44;

  // layout pass
  const nodes = []; const bands = [];
  let y = HEAD_H;
  runs.forEach(run => {
    bands.push({ y, run }); y += BAND_H;
    run.calls.forEach((c, ci) => {
      nodes.push({ c, run, y: y + ROW_H / 2, col: colIdx[c.agent.key], firstInRun: ci === 0 });
      y += ROW_H;
    });
    y += GAP;
  });
  const totalH = y + 10;
  const W = GUTTER + cols.length * COL_W;
  const nodeX = (col) => GUTTER + col * COL_W + COL_W / 2;
  const flat = runs.flatMap(r => r.calls.map(c => ({ ...c, run: r })));
  const current = flat.find(c => c.id === sel);

  return React.createElement('div', { style: { fontFamily: 'var(--sans)', background: 'var(--paper)', height: '100%', display: 'flex', flexDirection: 'column' } },
    React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', borderBottom: '1px solid var(--line)' } },
      React.createElement('span', { style: { fontSize: 13, fontWeight: 600 } }, 'Trace'),
      React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-3)' } }, 'sequence · agents as columns, arrows are handoffs')),

    React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0 } },
      React.createElement('div', { style: { position: 'relative', width: Math.max(W, 100), minWidth: '100%', height: totalH } },
        // column guides + headers
        cols.map((k, i) => React.createElement('div', { key: 'guide' + k, style: { position: 'absolute', left: nodeX(i), top: HEAD_H, bottom: 0, width: 1, background: 'var(--line)' } })),
        React.createElement('div', { style: { position: 'sticky', top: 0, zIndex: 4, height: HEAD_H, background: 'var(--paper)', borderBottom: '1px solid var(--line)' } },
          cols.map((k, i) => React.createElement('div', { key: k, style: { position: 'absolute', left: nodeX(i), top: 12, transform: 'translateX(-50%)' } },
            React.createElement(window.AgentChip, { agent: window.EMBERX.AG[k], size: 'sm' })))),
        // connectors
        React.createElement('svg', { width: W, height: totalH, style: { position: 'absolute', left: 0, top: 0, zIndex: 1, pointerEvents: 'none' } },
          nodes.map((n, i) => {
            if (i === 0) return null;
            const p = nodes[i - 1];
            const x0 = nodeX(p.col), y0 = p.y, x1 = nodeX(n.col), y1 = n.y;
            const dashed = n.firstInRun;
            const tm = window.STATUS[n.c.status];
            const col = n.firstInRun ? 'var(--line-2)' : (n.c.status === 'fail' ? 'var(--fail-line)' : n.c.status === 'hitl' ? 'var(--hitl-line)' : 'var(--line-strong)');
            const d = `M ${x0} ${y0 + 16} C ${x0} ${y0 + (y1 - y0) * 0.5}, ${x1} ${y1 - (y1 - y0) * 0.5}, ${x1} ${y1 - 16}`;
            return React.createElement('path', { key: i, d, fill: 'none', stroke: col, strokeWidth: 1.5, strokeDasharray: dashed ? '3 4' : 'none' });
          })),
        // run bands
        bands.map((b, i) => React.createElement('div', { key: 'b' + i, style: { position: 'absolute', left: 0, top: b.y, width: '100%', height: BAND_H, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 14, zIndex: 2 } },
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, fontWeight: 600, color: 'var(--ink-3)' } }, 'RUN ' + b.run.n),
          React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-3)' } }, b.run.label),
          React.createElement('div', { style: { flex: 1, height: 1, background: 'var(--line)' } }),
          React.createElement('span', { style: { width: 6, height: 6, borderRadius: 99, background: window.STATUS[b.run.state].c, marginRight: 14 } }))),
        // time gutter + nodes
        nodes.map((n) => React.createElement(React.Fragment, { key: n.c.id },
          React.createElement('div', { style: { position: 'absolute', left: 0, top: n.y - 7, width: GUTTER - 12, textAlign: 'right', zIndex: 2 } },
            React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-4)' } }, n.c.ts.slice(3))),
          React.createElement(FlowNode, { n, x: nodeX(n.col), W: COL_W - 26, active: sel === n.c.id, onClick: () => setSel(n.c.id) })))) ),

    React.createElement(window.TRACE.TraceDetailBar, { c: current }));
}

function FlowNode({ n, x, W, active, onClick }) {
  const c = n.c, meta = window.STATUS[c.status];
  const pending = c.status === 'hitl' || c.status === 'running';
  return React.createElement('div', { onClick, style: {
    position: 'absolute', left: x, top: n.y, transform: 'translate(-50%, -50%)', width: W, zIndex: 3, cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: 8, padding: '8px 11px', borderRadius: 9,
    background: pending ? meta.bg : 'var(--surface)',
    border: '1px solid ' + (active ? meta.c : (c.status === 'fail' || pending ? meta.line : 'var(--line-2)')),
    boxShadow: active ? `0 0 0 3px ${meta.bg}, var(--shadow-md)` : 'var(--shadow-sm)',
    borderLeft: '3px solid ' + meta.c } },
    React.createElement('span', { style: { color: meta.c, display: 'flex', flex: '0 0 auto' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 15 })),
    React.createElement('div', { style: { flex: 1, minWidth: 0 } },
      React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, c.tool, c.retry && React.createElement('span', { style: { color: 'var(--run)', fontSize: 10, marginLeft: 4 } }, '↻')),
      React.createElement('div', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: pending ? meta.c : 'var(--ink-4)' } }, window.fmtMs(c.ms))),
    pending && React.createElement('span', { style: { width: 7, height: 7, borderRadius: 99, background: meta.c, flex: '0 0 auto', animation: 'emberPulse 1.6s infinite' } }));
}
window.TraceFlow = TraceFlow;
