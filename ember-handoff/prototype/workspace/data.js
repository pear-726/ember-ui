/* ember — workspace data: teams, rosters, transcript threads.
   window.WS = { teams, threads, runsById(sessionId), turnsFor(id) } */
window.WS = (function () {
  const teams = [
    { key: 'churn',     name: 'Churn Crew',     glyph: '◑', color: '#B45309',     roster: ['orch', 'research', 'data', 'code'], sessions: ['sess_8fa2'], desc: 'Retention analytics' },
    { key: 'code',      name: 'Code Crew',      glyph: '◆', color: '#2563EB',      roster: ['orch', 'code', 'qa'],                sessions: ['sess_8e10'], desc: 'Refactors & tests' },
    { key: 'research',  name: 'Research Crew',  glyph: '◎', color: '#0E7490', roster: ['orch', 'research', 'data'],        sessions: ['sess_8d77'], desc: 'Market intelligence' },
    { key: 'analytics', name: 'Analytics Crew', glyph: '▦', color: '#1A7F4B',  roster: ['orch', 'data'],                      sessions: ['sess_8c41'], desc: 'Scheduled reporting' },
    { key: 'growth',    name: 'Growth Crew',    glyph: '✦', color: '#6D28D9',  roster: ['orch', 'research', 'code'],          sessions: ['sess_8b09'], desc: 'Lifecycle experiments' },
  ];

  const threads = {
    sess_8fa2: [
      { id: 't1', ts: '09:14:01', runId: 'run_1',
        user: 'Investigate Q2 churn — pull the cohort and size which plans are bleeding the most MRR.',
        answer: '**1,284 accounts** churned in Q2. Ranked by lost MRR:\n• **Growth** — $84,210 across 512 accounts\n• Pro — $51,940 (331)\n• Starter — $12,305 (441)\n\nGrowth is the clear priority — it’s ~53% of all lost MRR. Saved the cohort to `artifacts/churn_cohort_q2.parquet`.' },
      { id: 't2', ts: '09:15:29', runId: 'run_2',
        user: 'Why are Growth-plan accounts cancelling?',
        answer: 'Top cancellation reasons for Growth:\n• **price_increase — 36.8%**\n• missing_feature — 27.6%\n• switched_vendor — 19.0%\n\nHeads-up: the first warehouse query timed out on a cold start, so DataAgent re-ran it on a Medium warehouse. External benchmarks (Bessemer, OpenView) corroborate price sensitivity at this tier.' },
      { id: 't3', ts: '09:17:11', runId: 'run_3',
        user: 'Draft a win-back email to the at-risk Growth accounts and send it.',
        answer: 'Drafted a win-back email to **188 at-risk Growth accounts** offering 20% off for 3 months, rendered from `templates/winback.md.j2`. Sending is a `requires_confirmation` tool — approve it below to send.' },
    ],
    sess_8e10: [
      { id: 'c1', ts: '16:02:09', runId: 'run_1',
        user: 'Refactor the billing module to support proration. Map the call-sites first.',
        answer: 'Mapped **14 call-sites** of `compute_charge()` across 6 files and built the call graph. Ready to implement proration without breaking existing charges.' },
      { id: 'c2', ts: '16:05:43', runId: 'run_2',
        user: 'Looks right — implement it, with tests.',
        answer: 'Added `src/billing/proration.py` and `tests/test_proration.py`. **All 412 tests pass** (18 new, 0 regressions) in 5.0s.' },
    ],
  };

  function teamForSession(sid) { return teams.find(t => t.sessions.includes(sid)); }
  function runsById(sid) { const m = {}; window.EMBERX.getSession(sid).runs.forEach(r => m[r.id] = r); return m; }
  function turnsFor(sid) { return threads[sid] || []; }

  return { teams, threads, teamForSession, runsById, turnsFor };
})();
