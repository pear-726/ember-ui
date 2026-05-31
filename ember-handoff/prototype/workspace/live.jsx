/* ember — live streaming engine + replay. window.LIVE, window.StreamingRun */
(function () {
  const AG = window.EMBERX.AG;
  const SCALE = 13;
  const disp = (c) => Math.min(Math.max(Math.round((c.ms || 700) / SCALE), 240), 1300);

  // a forward run produced when the user sends a new message
  function forwardRun(id) {
    return {
      id, n: '·', label: 'Refresh the Growth cancellation numbers', started: 'now', duration: 4300, state: 'ok',
      calls: [
        { id: id + '_1', agent: AG.data, tool: 'query_db', status: 'ok', ms: 2600, ts: 'now',
          args: { warehouse: 'snowflake', warehouse_size: 'M', sql: 'select reason_code, count(*)\nfrom fct_cancellations c\njoin dim_accounts a using (account_id)\nwhere a.plan = \'Growth\' and c.cancelled_at >= dateadd(day,-30,current_date)\ngroup by 1 order by 2 desc' },
          result: { rows: 7, top: [['price_increase', 191], ['missing_feature', 144], ['switched_vendor', 99]] } },
        { id: id + '_2', agent: AG.research, tool: 'run_python', status: 'ok', ms: 880, ts: 'now',
          args: { code: 'pct = reasons.assign(share=lambda d: d["count"]/d["count"].sum())\npct.head(3)' },
          result: { stdout: 'price_increase   37.1%\nmissing_feature  28.0%\nswitched_vendor  19.2%' } },
        { id: id + '_3', agent: AG.code, tool: 'write_file', status: 'ok', ms: 120, ts: 'now',
          args: { path: 'artifacts/growth_cancellations_0531.parquet', size: '2.1 MB' },
          result: { written: true, sha: 'e7b…41a' } },
      ],
      answer: 'Refreshed the Growth cancellation cohort — **191 cancellations** in the trailing 30 days (up from 188). `price_increase` is still the top driver at **37.1%**, ahead of missing_feature (28.0%) and switched_vendor (19.2%). Snapshot saved to `artifacts/growth_cancellations_0531.parquet`.',
    };
  }

  // build a replay of an existing run, honoring user edits.
  // opts: { answerOverride, edits:{[callId]:{argKey:value}}, prompt, model, promptChanged }
  function buildReplay(run, opts = {}) {
    const { answerOverride, edits = {}, prompt, model } = opts;
    const hasEdits = Object.keys(edits).length > 0;
    // a clean replay no longer needs the retry attempts; the original (failed) call is re-tried directly
    const calls = run.calls.filter(c => !c.retry).map((c) => {
      const ov = edits[c.id];
      const wasFail = c.status === 'fail';
      const args = ov ? { ...c.args, ...coerce(c.args, ov) } : c.args;
      const out = wasFail
        ? { rows: 7, note: ov ? 'succeeded after argument edit' : 'succeeded (transient failure cleared)', top: [['price_increase', 188], ['missing_feature', 141], ['switched_vendor', 97]] }
        : c.result;
      return {
        ...c, id: c.id + '_rp', status: 'ok', retry: false, error: undefined, hitl: undefined,
        args, result: out, edited: !!ov, originalArgs: ov ? c.args : undefined,
        ms: c.ms ? Math.max(Math.round((wasFail ? 2800 : c.ms) * 0.86), 60) : 780,
      };
    });
    const duration = calls.reduce((s, c) => s + (c.ms || 0), 0) + 300;
    return { id: run.id + '_replay', n: '↻', label: 'Replay of ' + run.id, started: 'now', duration, state: 'ok', replayOf: run.id, model, prompt, edited: hasEdits, calls,
      answer: answerOverride || (hasEdits ? 'Replayed with your edits — the previously failing step passed on the first attempt this time. No failures, and the redundant retry was no longer needed.' : 'Replay completed cleanly. Same conclusions as the original run, with no failures this time.') };
  }

  // keep numeric-looking edits as strings is fine for display; coerce only trims
  function coerce(orig, ov) {
    const out = {};
    Object.keys(ov).forEach(k => { out[k] = ov[k]; });
    return out;
  }

  const REPLAY_ANSWERS = {
    run_2: 'Replay succeeded on the **first attempt** — the warehouse was already warm, so there was no timeout. Same result: `price_increase` 36.8%, missing_feature 27.6%, switched_vendor 19.0%. Finished in ~5s versus ~35s originally.',
    run_1: 'Replay reproduced the cohort exactly — **1,284 accounts**, Growth leading at $84,210 lost MRR — and ran a touch faster on warm caches.',
  };

  function pinBottom() {
    const el = document.getElementById('thread-scroll');
    if (el) el.scrollTop = el.scrollHeight;
  }

  function StreamingRun({ turn, team, selectedCallId, onSelectCall, onComplete, onCompare }) {
    const run = turn.runDef;
    const calls = run.calls;
    const [idx, setIdx] = React.useState(0);      // resolved count
    const [active, setActive] = React.useState(-1); // in-flight index
    const [phase, setPhase] = React.useState('planning');
    const [ansLen, setAnsLen] = React.useState(0);

    React.useEffect(() => {
      let cancelled = false;
      const sleep = (ms) => new Promise(r => setTimeout(r, ms));
      (async () => {
        setPhase('planning'); pinBottom(); await sleep(620); if (cancelled) return;
        setPhase('working');
        for (let i = 0; i < calls.length; i++) {
          setActive(i); pinBottom(); await sleep(disp(calls[i])); if (cancelled) return;
          setActive(-1); setIdx(i + 1); pinBottom(); await sleep(130); if (cancelled) return;
        }
        setPhase('answering'); pinBottom();
        const text = run.answer;
        for (let n = 1; n <= text.length; n += 2) { setAnsLen(n); if (n % 24 === 0) pinBottom(); await sleep(11); if (cancelled) return; }
        setAnsLen(text.length); setPhase('done'); pinBottom();
        onComplete && onComplete(turn.id);
      })();
      return () => { cancelled = true; };
    }, [turn.id]);

    const done = phase === 'done';
    const working = phase === 'working' || phase === 'planning';
    const activeCall = active >= 0 ? calls[active] : null;

    // rows: resolved + active(as running)
    const rows = [];
    for (let i = 0; i < idx; i++) rows.push({ c: calls[i], state: calls[i].status });
    if (active >= 0) rows.push({ c: calls[active], state: 'running', live: true });

    return React.createElement('div', { style: { display: 'flex', gap: 11 } },
      React.createElement(window.WUI.TeamAvatar, { team, size: 24 }),
      React.createElement('div', { style: { flex: 1, minWidth: 0 } },
        // header
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 } },
          React.createElement('span', { style: { fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' } }, team.name),
          turn.kind === 'replay' && React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 10.5, color: 'var(--run)', background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 5, padding: '1px 7px' } }, '↻ replay'),
          done ? React.createElement(window.StatusBadge, { status: run.state === 'ok' ? 'ok' : run.state })
               : React.createElement('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--run)', background: 'var(--run-bg)', border: '1px solid var(--run-line)', borderRadius: 99, padding: '2px 9px' } },
                   React.createElement('span', { style: { width: 11, height: 11, border: '2px solid var(--run-line)', borderTopColor: 'var(--run)', borderRadius: 99, display: 'inline-block', animation: 'emberSpin .7s linear infinite' } }), 'Running'),
          React.createElement('div', { style: { flex: 1 } }),
          done && turn.kind === 'replay' && turn.compareWith && React.createElement('button', { onClick: () => onCompare(turn.compareWith, run.id), style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--run)', background: 'transparent', border: '1px solid var(--run-line)', borderRadius: 7, padding: '3px 9px', cursor: 'pointer', fontFamily: 'var(--sans)', fontWeight: 500 } }, '⇄ Compare with original')),

        // activity
        React.createElement('div', { style: { border: '1px solid var(--line)', borderRadius: 11, overflow: 'hidden', marginBottom: 14, background: 'var(--surface)' } },
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 9, padding: '9px 13px', background: working ? 'var(--run-bg)' : 'var(--paper)', borderBottom: rows.length ? '1px solid var(--line)' : 'none' } },
            working
              ? React.createElement(React.Fragment, null,
                  React.createElement('span', { style: { width: 12, height: 12, border: '2px solid var(--run-line)', borderTopColor: 'var(--run)', borderRadius: 99, display: 'inline-block', animation: 'emberSpin .7s linear infinite' } }),
                  React.createElement('span', { style: { fontSize: 12.5, color: 'var(--ink-2)' } },
                    phase === 'planning' ? 'Orchestrator is planning the run…'
                      : activeCall ? React.createElement('span', null, activeCall.agent.name, React.createElement('span', { style: { color: 'var(--ink-4)' } }, ' is calling '), React.createElement('span', { style: { fontFamily: 'var(--mono)', color: 'var(--ink)' } }, activeCall.tool), '…')
                      : 'Working…'))
              : React.createElement(React.Fragment, null,
                  React.createElement('span', { style: { color: 'var(--ink-4)', fontSize: 9, width: 8 } }, '▾'),
                  React.createElement('span', { style: { fontSize: 12.5, fontWeight: 500, color: 'var(--ink-2)' } }, 'Activity')),
            React.createElement('div', { style: { flex: 1 } }),
            React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-4)' } }, idx + '/' + calls.length + ' steps')),
          React.createElement('div', { style: { padding: '4px 0' } },
            rows.map((r, i) => React.createElement(LiveRow, { key: r.c.id + (r.live ? '_live' : ''), c: r.c, state: r.state,
              active: selectedCallId === r.c.id, clickable: !r.live, onClick: () => !r.live && onSelectCall(r.c, run) })))),

        // answer with caret
        phase === 'planning' || phase === 'working'
          ? null
          : React.createElement('div', { style: { position: 'relative' } },
              React.createElement(window.WUI.RichText, { text: run.answer.slice(0, ansLen) }),
              phase === 'answering' && React.createElement('span', { style: { display: 'inline-block', width: 7, height: 15, background: 'var(--ink)', marginLeft: 1, transform: 'translateY(2px)', animation: 'emberPulse 1s steps(1) infinite' } }))));
  }

  function LiveRow({ c, state, active, clickable, onClick }) {
    const meta = window.STATUS[state];
    const pending = state === 'running' || state === 'hitl';
    const emphasize = state === 'fail' || state === 'hitl';
    const argP = window.argPreview(c);
    return React.createElement('div', { onClick: clickable ? onClick : undefined, style: {
      display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '7px 13px', cursor: clickable ? 'pointer' : 'default',
      background: active ? 'var(--paper-sunk)' : (emphasize ? meta.bg : 'transparent'), boxShadow: active ? 'inset 2px 0 0 ' + meta.c : 'none',
      animation: state === 'running' ? 'emberFade .3s ease' : 'none' } },
      React.createElement(window.Dot, { status: state, size: 8, pulse: true }),
      React.createElement(window.WUI.AgentAvatar, { agent: c.agent, size: 20 }),
      React.createElement('span', { style: { color: state === 'fail' ? 'var(--fail)' : 'var(--ink-3)', display: 'flex', flex: '0 0 auto' } }, React.createElement(window.ToolIcon, { tool: c.tool, size: 14 })),
      React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 500, color: 'var(--ink)', flex: '0 0 auto' } }, c.tool),
      React.createElement('span', { style: { flex: 1, minWidth: 0, fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-4)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, argP),
      state === 'running'
        ? React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--run)', flex: '0 0 auto' } }, '···')
        : React.createElement('span', { style: { fontFamily: 'var(--mono)', fontSize: 11, color: state === 'fail' ? 'var(--fail)' : 'var(--ink-4)', flex: '0 0 auto', minWidth: 38, textAlign: 'right' } }, window.fmtMs(c.ms)));
  }

  // keyframe for row fade-in
  if (!document.getElementById('ember-live-kf')) {
    const st = document.createElement('style'); st.id = 'ember-live-kf';
    st.textContent = '@keyframes emberFade{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}';
    document.head.appendChild(st);
  }

  window.LIVE = { forwardRun, buildReplay, REPLAY_ANSWERS };
  window.StreamingRun = StreamingRun;
})();
