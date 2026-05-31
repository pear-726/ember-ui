/* ember — edit-before-replay editor. window.ReplayEditor */
(function () {
  const MODELS = ['claude-sonnet-4.5', 'claude-opus-4.5', 'claude-haiku-4.5'];
  const MULTI = new Set(['sql', 'code', 'body']);
  const isMulti = (k, v) => MULTI.has(k) || (typeof v === 'string' && v.includes('\n'));

  function ReplayEditor({ run, prompt: prompt0, onSubmit, onClose }) {
    const [prompt, setPrompt] = React.useState(prompt0 || run.label);
    const [model, setModel] = React.useState('claude-sonnet-4.5');
    const [edits, setEdits] = React.useState({});   // { callId: { argKey: value } }

    const setArg = (cid, k, v) => setEdits(e => ({ ...e, [cid]: { ...(e[cid] || {}), [k]: v } }));
    const resetArg = (cid, k) => setEdits(e => { const c = { ...(e[cid] || {}) }; delete c[k]; return { ...e, [cid]: c }; });
    const valOf = (c, k) => (edits[c.id] && edits[c.id][k] !== undefined) ? edits[c.id][k] : (typeof c.args[k] === 'object' ? JSON.stringify(c.args[k]) : String(c.args[k]));
    const changed = (c, k) => edits[c.id] && edits[c.id][k] !== undefined && edits[c.id][k] !== (typeof c.args[k] === 'object' ? JSON.stringify(c.args[k]) : String(c.args[k]));

    const editCount = Object.values(edits).reduce((n, o) => n + Object.keys(o || {}).filter(k => o[k] !== undefined).length, 0);
    const promptChanged = prompt.trim() !== (prompt0 || run.label).trim();

    const submit = () => {
      // strip no-op edits
      const clean = {};
      run.calls.forEach(c => { if (edits[c.id]) { const o = {}; Object.keys(edits[c.id]).forEach(k => { if (changed(c, k)) o[k] = edits[c.id][k]; }); if (Object.keys(o).length) clean[c.id] = o; } });
      onSubmit({ prompt: prompt.trim(), model, edits: clean, promptChanged });
    };

    return React.createElement('div', { style: { position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(26,26,23,.32)', backdropFilter: 'blur(2px)', display: 'grid', placeItems: 'center', padding: 28 },
      onMouseDown: (e) => { if (e.target === e.currentTarget) onClose(); } },
      React.createElement('div', { style: { width: 'min(760px, 96vw)', maxHeight: '92vh', background: 'var(--paper)', border: '1px solid var(--line-2)', borderRadius: 16, boxShadow: 'var(--shadow-pop)', display: 'flex', flexDirection: 'column', overflow: 'hidden', fontFamily: 'var(--sans)' } },
        // header
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 11, padding: '15px 20px', borderBottom: '1px solid var(--line)', background: 'var(--surface)' } },
          React.createElement('span', { style: { fontSize: 15, fontWeight: 600 } }, '↻ Edit & replay'),
          React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-4)' } }, run.id),
          React.createElement('div', { style: { flex: 1 } }),
          (editCount > 0 || promptChanged) && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--run)', background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 99, padding: '2px 9px' } }, (promptChanged ? 'prompt' : '') + (promptChanged && editCount ? ' + ' : '') + (editCount ? editCount + ' arg' + (editCount > 1 ? 's' : '') : '') + ' changed'),
          React.createElement('button', { onClick: onClose, style: { border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink-4)', fontSize: 16 } }, '✕')),

        React.createElement('div', { style: { flex: 1, overflow: 'auto', minHeight: 0, padding: '18px 20px' } },
          // prompt
          React.createElement('div', { style: sectLabel }, 'Prompt'),
          React.createElement('textarea', { value: prompt, onChange: e => setPrompt(e.target.value), rows: 2,
            style: { width: '100%', border: '1px solid ' + (promptChanged ? 'var(--run-line)' : 'var(--line-2)'), borderRadius: 9, padding: '10px 12px', fontFamily: 'var(--sans)', fontSize: 14, color: 'var(--ink)', lineHeight: 1.5, resize: 'vertical', background: promptChanged ? 'var(--run-bg)' : 'var(--surface)', outline: 'none' } }),
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0 4px' } },
            React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-3)' } }, 'Model'),
            React.createElement('select', { value: model, onChange: e => setModel(e.target.value), style: { fontFamily: 'var(--mono)', fontSize: 12.5, color: 'var(--ink)', background: 'var(--surface)', border: '1px solid ' + (model !== 'claude-sonnet-4.5' ? 'var(--run-line)' : 'var(--line-2)'), borderRadius: 7, padding: '5px 8px', cursor: 'pointer' } },
              MODELS.map(m => React.createElement('option', { key: m, value: m }, m))),
            React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-4)' } }, 'Editing the prompt or model re-plans the run — agents may choose different tools.')),

          React.createElement('div', { style: { height: 1, background: 'var(--line)', margin: '16px 0' } }),

          // tool calls
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 } },
            React.createElement('div', { style: { ...sectLabel, margin: 0 } }, 'Tool call arguments'),
            React.createElement('span', { style: { fontSize: 11.5, color: 'var(--ink-4)' } }, '— pin specific arguments to force them on replay')),
          run.calls.map(c => React.createElement(CallEditor, { key: c.id, c, valOf, changed, setArg, resetArg, isEdited: !!(edits[c.id] && Object.keys(edits[c.id]).some(k => changed(c, k))) }))),

        // footer
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '13px 20px', borderTop: '1px solid var(--line)', background: 'var(--surface)' } },
          React.createElement('span', { style: { fontSize: 12, color: 'var(--ink-4)' } },
            editCount === 0 && !promptChanged ? 'No edits — replays the run as-is (useful for transient failures).' : 'Replays with your edits, then opens a diff against the original.'),
          React.createElement('div', { style: { flex: 1 } }),
          React.createElement('button', { onClick: onClose, style: { padding: '8px 15px', background: 'var(--surface)', color: 'var(--ink-2)', border: '1px solid var(--line-2)', borderRadius: 9, fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--sans)' } }, 'Cancel'),
          React.createElement('button', { onClick: submit, style: { display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 17px', background: 'var(--ink)', color: 'var(--paper)', border: 'none', borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--sans)' } }, '↻ Run replay'))));
  }

  function CallEditor({ c, valOf, changed, setArg, resetArg, isEdited }) {
    const [open, setOpen] = React.useState(c.status === 'fail');
    const meta = window.STATUS[c.status];
    const keys = Object.keys(c.args);
    return React.createElement('div', { style: { border: '1px solid ' + (isEdited ? 'var(--run-line)' : 'var(--line)'), borderRadius: 10, marginBottom: 8, overflow: 'hidden', background: 'var(--surface)' } },
      React.createElement('button', { onClick: () => setOpen(o => !o), style: { display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '9px 12px', border: 'none', background: c.status === 'fail' ? 'var(--fail-bg)' : isEdited ? 'var(--run-bg)' : 'transparent', cursor: 'pointer', textAlign: 'left' } },
        React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 9, width: 8, transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s' } }, '▾'),
        React.createElement(window.Dot, { status: c.status, size: 7 }),
        React.createElement('span', { style: { color: c.status === 'fail' ? 'var(--fail)' : 'var(--ink-3)', display: 'flex' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 14 })),
        React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' } }, c.tool),
        React.createElement(window.WUI.AgentAvatar, { agent: c.agent, size: 18 }),
        c.status === 'fail' && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--fail)' } }, c.error.type),
        React.createElement('div', { style: { flex: 1 } }),
        isEdited && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--run)', background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 5, padding: '0 6px' } }, 'edited')),
      open && React.createElement('div', { style: { padding: '4px 12px 12px' } },
        c.status === 'fail' && React.createElement('div', { style: { fontSize: 11.5, color: 'var(--fail)', background: 'var(--fail-bg)', border: '1px solid var(--fail-line)', borderRadius: 7, padding: '7px 10px', marginBottom: 10, lineHeight: 1.45 } }, '↳ ' + c.error.hint),
        keys.map(k => {
          const ch = changed(c, k);
          const multi = isMulti(k, c.args[k]);
          return React.createElement('div', { key: k, style: { marginTop: 8 } },
            React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 } },
              React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11.5, color: ch ? 'var(--run)' : 'var(--ink-3)', fontWeight: ch ? 600 : 400 } }, k),
              ch && React.createElement('button', { onClick: () => resetArg(c.id, k), style: { fontSize: 10.5, color: 'var(--ink-4)', background: 'transparent', border: 'none', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'var(--sans)' } }, 'reset')),
            multi
              ? React.createElement('textarea', { value: valOf(c, k), onChange: e => setArg(c.id, k, e.target.value), rows: Math.min((valOf(c, k).match(/\n/g) || []).length + 1, 7), style: argInput(ch) })
              : React.createElement('input', { value: valOf(c, k), onChange: e => setArg(c.id, k, e.target.value), style: argInput(ch) }));
        })));
  }

  const sectLabel = { fontSize: 10.5, textTransform: 'uppercase', letterSpacing: '.07em', color: 'var(--ink-4)', fontWeight: 600, margin: '0 0 7px' };
  const argInput = (ch) => ({ width: '100%', border: '1px solid ' + (ch ? 'var(--run-line)' : 'var(--line-2)'), borderRadius: 7, padding: '7px 9px', fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink)', lineHeight: 1.5, resize: 'vertical', background: ch ? 'var(--run-bg)' : 'var(--paper-sunk)', outline: 'none' });

  window.ReplayEditor = ReplayEditor;
})();
