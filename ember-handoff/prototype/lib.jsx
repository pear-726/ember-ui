/* ember — shared primitives used by every surface.
   Exports to window: fmtMs, fmtDur, argPreview, STATUS, ToolIcon, AgentChip, StatusBadge, Dot */
(function () {
  const fmtMs = (ms) => {
    if (ms == null) return '—';
    if (ms < 1000) return ms + 'ms';
    return (ms / 1000).toFixed(ms < 10000 ? 2 : 1) + 's';
  };
  const fmtDur = (ms) => {
    if (ms == null || ms === 0) return '—';
    if (ms < 1000) return ms + 'ms';
    const s = ms / 1000;
    if (s < 60) return s.toFixed(1) + 's';
    return Math.floor(s / 60) + 'm ' + Math.round(s % 60) + 's';
  };

  // single source of truth for the one-line argument summary shown on call rows.
  // (previously copy-pasted in Thread.jsx / live.jsx / trace/model.jsx)
  const argPreview = (c) =>
    (c.args.sql || c.args.code || c.args.query || c.args.url || c.args.path ||
     c.args.subject || JSON.stringify(c.args)).replace(/\n/g, ' ');

  const STATUS = {
    ok:      { label: 'Passed',  c: 'var(--ok)',   bg: 'var(--ok-bg)',   line: 'var(--ok-line)' },
    fail:    { label: 'Failed',  c: 'var(--fail)', bg: 'var(--fail-bg)', line: 'var(--fail-line)' },
    hitl:    { label: 'Needs you', c: 'var(--hitl)', bg: 'var(--hitl-bg)', line: 'var(--hitl-line)' },
    running: { label: 'Running', c: 'var(--run)',  bg: 'var(--run-bg)',  line: 'var(--run-line)' },
  };

  // ---- tool icon set (14px, currentColor) -----------------------------
  const P = {
    web_search:   'M11 4a7 7 0 1 0 4.2 12.6l3.1 3.1 1.4-1.4-3.1-3.1A7 7 0 0 0 11 4Zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z',
    query_db:     'M12 3c4 0 7 1.3 7 3v12c0 1.7-3 3-7 3s-7-1.3-7-3V6c0-1.7 3-3 7-3Zm5 5.6C15.7 9.5 14 10 12 10s-3.7-.5-5-1.4V12c0 .6 2 1.6 5 1.6s5-1 5-1.6V8.6ZM12 5c-3 0-5 1-5 1.6S9 8.2 12 8.2s5-1 5-1.6S15 5 12 5Zm5 9.6c-1.3.9-3 1.4-5 1.4s-3.7-.5-5-1.4V18c0 .6 2 1.6 5 1.6s5-1 5-1.6v-3.4Z',
    run_python:   'M8 6 3 12l5 6 1.4-1.4L5.8 12l3.6-4.6L8 6Zm8 0-1.4 1.4L18.2 12l-3.6 4.6L16 18l5-6-5-6Z',
    read_file:    'M6 2h8l4 4v16H6V2Zm7 1.5V7h3.5L13 3.5ZM8.5 12h7M8.5 15h7M8.5 18h4',
    write_file:   'M6 2h8l4 4v16H6V2Zm7 1.5V7h3.5L13 3.5ZM9 16.5l1.8.4 5-5-2.2-2.2-5 5L9 16.5Z',
    http_request: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 2c1 0 2.5 2.2 2.8 5.2H9.2C9.5 7.2 11 5 12 5ZM5.1 11h2.1c.1 1.4.3 2.7.6 3.8H6A7 7 0 0 1 5.1 11Zm0-2A7 7 0 0 1 6 7.2h1.8c-.3 1.1-.5 2.4-.6 3.8H5.1ZM12 19c-1 0-2.5-2.2-2.8-5.2h5.6C14.5 16.8 13 19 12 19Zm4.9-4.2h-1.8c.3-1.1.5-2.4.6-3.8h2.1a7 7 0 0 1-.9 3.8Z',
    send_email:   'M3 5h18v14H3V5Zm2 2v.5l7 4.5 7-4.5V7H5Zm0 2.8V17h14V9.8l-7 4.5-7-4.5Z',
    execute_shell:'M4 4h16v16H4V4Zm3 4 3 3-3 3M12 14h4',
  };
  function ToolIcon({ tool, size = 14, stroke = false }) {
    const d = P[tool] || P.run_python;
    const filled = !['read_file','execute_shell'].includes(tool) && !stroke;
    return React.createElement('svg', { width: size, height: size, viewBox: '0 0 24 24',
      fill: filled ? 'currentColor' : 'none',
      stroke: filled ? 'none' : 'currentColor', strokeWidth: 1.7,
      strokeLinecap: 'round', strokeLinejoin: 'round', style: { flex: '0 0 auto' } },
      React.createElement('path', { d }));
  }

  function Dot({ status, size = 7, pulse = false }) {
    const s = STATUS[status];
    return React.createElement('span', { style: {
      width: size, height: size, borderRadius: 99, background: s.c, flex: '0 0 auto',
      boxShadow: pulse ? `0 0 0 0 ${s.c}` : 'none',
      animation: (pulse && (status === 'running' || status === 'hitl')) ? 'emberPulse 1.6s infinite' : 'none',
    } });
  }

  function StatusBadge({ status, mono = true }) {
    const s = STATUS[status];
    return React.createElement('span', { style: {
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '2px 8px 2px 7px', borderRadius: 99, fontSize: 11.5,
      fontFamily: mono ? 'var(--mono)' : 'var(--sans)', fontWeight: 500,
      color: s.c, background: s.bg, border: `1px solid ${s.line}`, whiteSpace: 'nowrap',
    } }, React.createElement(Dot, { status, pulse: true }), s.label);
  }

  function AgentChip({ agent, size = 'md' }) {
    const k = agent.key;
    const pad = size === 'sm' ? '1px 7px 1px 6px' : '2px 9px 2px 7px';
    const fs = size === 'sm' ? 11 : 12;
    return React.createElement('span', { style: {
      display: 'inline-flex', alignItems: 'center', gap: 5, padding: pad,
      borderRadius: 99, fontSize: fs, fontFamily: 'var(--sans)', fontWeight: 500,
      color: `var(--ag-${k})`, background: `var(--ag-${k}-bg)`, whiteSpace: 'nowrap',
    } },
      React.createElement('span', { style: { width: 5, height: 5, borderRadius: 99, background: `var(--ag-${k})` } }),
      agent.name);
  }

  if (!document.getElementById('ember-kf')) {
    const st = document.createElement('style');
    st.id = 'ember-kf';
    st.textContent = '@keyframes emberPulse{0%{box-shadow:0 0 0 0 rgba(180,83,9,.5)}70%{box-shadow:0 0 0 6px rgba(180,83,9,0)}100%{box-shadow:0 0 0 0 rgba(180,83,9,0)}}@keyframes emberSpin{to{transform:rotate(360deg)}}@keyframes emberShimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}';
    document.head.appendChild(st);
  }

  Object.assign(window, { fmtMs, fmtDur, argPreview, STATUS, ToolIcon, AgentChip, StatusBadge, Dot });
})();
