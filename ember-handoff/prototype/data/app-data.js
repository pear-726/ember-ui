/* ember — full app dataset. Several sessions so session-switching,
   cross-session triage, and the empty state are all real.
   window.EMBERX = { sessions, AG, getSession(id) -> {session, runs, stats} } */
window.EMBERX = (function () {
  const AG = {
    orch:     { name: 'Orchestrator',  key: 'orch' },
    research: { name: 'ResearchAgent', key: 'research' },
    data:     { name: 'DataAgent',     key: 'data' },
    code:     { name: 'CodeAgent',     key: 'code' },
    qa:       { name: 'QAAgent',       key: 'code' },
  };

  // ---------- primary: churn investigation (rich, has HITL + fail) ----------
  const churn = [
    { id: 'run_1', n: 1, label: 'Pull the Q2 churn cohort and size it', started: '09:14:02', duration: 4120, state: 'ok', calls: [
      { id: 'tc_01', agent: AG.data, tool: 'query_db', status: 'ok', ms: 842, ts: '09:14:03',
        args: { warehouse: 'snowflake', sql: 'select account_id, plan, mrr, churned_at\nfrom dim_accounts\nwhere churned_at between \'2026-04-01\' and \'2026-06-30\'' },
        result: { rows: 1284, columns: ['account_id','plan','mrr','churned_at'], elapsed_ms: 812, bytes_scanned: '24.1 MB' } },
      { id: 'tc_02', agent: AG.data, tool: 'run_python', status: 'ok', ms: 1190, ts: '09:14:04',
        args: { code: 'df = cohort.groupby("plan").agg(\n  accounts=("account_id","nunique"),\n  mrr_lost=("mrr","sum"),\n)\ndf.sort_values("mrr_lost", ascending=False)' },
        result: { stdout: 'plan        accounts   mrr_lost\nGrowth          512    $84,210\nPro             331    $51,940\nStarter         441    $12,305', returned: 'DataFrame[3x2]' } },
      { id: 'tc_03', agent: AG.orch, tool: 'write_file', status: 'ok', ms: 96, ts: '09:14:06',
        args: { path: 'artifacts/churn_cohort_q2.parquet', mode: 'wb', size: '1.9 MB' },
        result: { path: 'artifacts/churn_cohort_q2.parquet', written: true, sha: 'a1f9…3c2' } },
    ] },
    { id: 'run_2', n: 2, label: 'Why are Growth-plan accounts cancelling?', started: '09:15:30', duration: 9870, state: 'fail', calls: [
      { id: 'tc_04', agent: AG.research, tool: 'web_search', status: 'ok', ms: 1420, ts: '09:15:31',
        args: { query: 'B2B SaaS Growth plan churn drivers 2026 benchmark', top_k: 5 },
        result: { hits: 5, top: ['Bessemer State of Cloud 2026','OpenView SaaS Benchmarks','SaaS Capital churn report','…'] } },
      { id: 'tc_05', agent: AG.data, tool: 'query_db', status: 'fail', ms: 30040, ts: '09:15:33',
        args: { warehouse: 'snowflake', sql: 'select reason_code, count(*)\nfrom fct_cancellations c\njoin dim_accounts a using (account_id)\nwhere a.plan = \'Growth\'\ngroup by 1 order by 2 desc' },
        error: { type: 'QueryTimeout', message: 'Statement reached server timeout of 30000ms and was cancelled.', code: '000630', hint: 'Warehouse CHURN_WH was suspended; cold start exceeded budget. Retry or scale the warehouse up.' } },
      { id: 'tc_06', agent: AG.data, tool: 'query_db', status: 'ok', ms: 2980, ts: '09:16:05', retry: true,
        args: { warehouse: 'snowflake', warehouse_size: 'M', sql: 'select reason_code, count(*)\nfrom fct_cancellations c\njoin dim_accounts a using (account_id)\nwhere a.plan = \'Growth\'\ngroup by 1 order by 2 desc' },
        result: { rows: 7, top: [['price_increase',188],['missing_feature',141],['switched_vendor',97]] } },
      { id: 'tc_07', agent: AG.research, tool: 'run_python', status: 'ok', ms: 760, ts: '09:16:09',
        args: { code: 'pct = reasons.assign(share=lambda d: d["count"]/d["count"].sum())\npct.head(3)' },
        result: { stdout: 'price_increase   36.8%\nmissing_feature  27.6%\nswitched_vendor  19.0%' } },
    ] },
    { id: 'run_3', n: 3, label: 'Draft a win-back email to at-risk Growth accounts', started: '09:17:12', duration: 0, state: 'hitl', calls: [
      { id: 'tc_08', agent: AG.code, tool: 'read_file', status: 'ok', ms: 54, ts: '09:17:12',
        args: { path: 'templates/winback.md.j2' }, result: { bytes: 1840, lines: 47 } },
      { id: 'tc_09', agent: AG.code, tool: 'run_python', status: 'ok', ms: 410, ts: '09:17:13',
        args: { code: 'render(template, segment="growth_at_risk", offer="20% for 3 mo")' },
        result: { rendered: 'subject: We\'d hate to see you go, {{first_name}}\n…', recipients: 188 } },
      { id: 'tc_10', agent: AG.code, tool: 'send_email', status: 'hitl', ms: null, ts: '09:17:15',
        args: { to: '188 Growth-plan accounts', subject: "We'd hate to see you go", offer: '20% off for 3 months', from: 'retention@acme.io' },
        hitl: { reason: 'Tool send_email is marked requires_confirmation', requested: '09:17:15', waiting: '4m 12s', risk: 'Sends live email to 188 external recipients' } },
      { id: 'tc_11', agent: AG.orch, tool: 'http_request', status: 'running', ms: null, ts: '09:17:16',
        args: { method: 'POST', url: 'https://hooks.slack.com/services/T0…/B0…', body: '{"text":"Win-back draft ready for review"}' } },
    ] },
  ];

  // ---------- billing refactor (all passed) ----------
  const billing = [
    { id: 'run_1', n: 1, label: 'Locate the billing module and map call-sites', started: '16:02:10', duration: 3300, state: 'ok', calls: [
      { id: 'b_01', agent: AG.code, tool: 'read_file', status: 'ok', ms: 38, ts: '16:02:10', args: { path: 'src/billing/charges.py' }, result: { bytes: 9120, lines: 241 } },
      { id: 'b_02', agent: AG.code, tool: 'execute_shell', status: 'ok', ms: 612, ts: '16:02:11', args: { cmd: 'rg -n "compute_charge\\(" src/' }, result: { matches: 14, files: 6 } },
      { id: 'b_03', agent: AG.code, tool: 'run_python', status: 'ok', ms: 240, ts: '16:02:12', args: { code: 'build_callgraph("compute_charge")' }, result: { nodes: 14, depth: 3 } },
    ] },
    { id: 'run_2', n: 2, label: 'Add proration logic and update tests', started: '16:05:44', duration: 7400, state: 'ok', calls: [
      { id: 'b_04', agent: AG.code, tool: 'write_file', status: 'ok', ms: 71, ts: '16:05:44', args: { path: 'src/billing/proration.py', size: '2.4 KB' }, result: { written: true, sha: '7c2…9af' } },
      { id: 'b_05', agent: AG.code, tool: 'write_file', status: 'ok', ms: 64, ts: '16:05:45', args: { path: 'tests/test_proration.py', size: '3.1 KB' }, result: { written: true, sha: 'd14…0b2' } },
      { id: 'b_06', agent: AG.qa, tool: 'execute_shell', status: 'ok', ms: 4120, ts: '16:05:48', args: { cmd: 'pytest tests/test_proration.py -q' }, result: { passed: 18, failed: 0, duration: '3.9s' } },
      { id: 'b_07', agent: AG.qa, tool: 'execute_shell', status: 'ok', ms: 5210, ts: '16:06:01', args: { cmd: 'pytest -q' }, result: { passed: 412, failed: 0, duration: '5.0s' } },
    ] },
  ];

  // ---------- competitor pricing sweep (multiple failures) ----------
  const pricing = [
    { id: 'run_1', n: 1, label: 'Sweep competitor pricing pages', started: '11:48:03', duration: 12800, state: 'fail', calls: [
      { id: 'p_01', agent: AG.research, tool: 'web_search', status: 'ok', ms: 980, ts: '11:48:03', args: { query: 'competitor pricing tiers 2026', top_k: 8 }, result: { hits: 8 } },
      { id: 'p_02', agent: AG.research, tool: 'http_request', status: 'fail', ms: 410, ts: '11:48:05', args: { method: 'GET', url: 'https://rival.example/pricing' },
        error: { type: 'HTTPError', code: '403', message: 'Request blocked by Cloudflare bot protection (challenge returned).', hint: 'Site requires a browser session; route through the headless fetch tool instead.' } },
      { id: 'p_03', agent: AG.research, tool: 'http_request', status: 'fail', ms: 30010, ts: '11:48:07', args: { method: 'GET', url: 'https://other-rival.example/plans' },
        error: { type: 'Timeout', code: 'ETIMEDOUT', message: 'No response within 30000ms.', hint: 'Host is geo-blocking the egress region. Retry via the EU proxy pool.' } },
      { id: 'p_04', agent: AG.data, tool: 'query_db', status: 'fail', ms: 1240, ts: '11:48:39', args: { warehouse: 'snowflake', sql: 'select * from stg_competitor_prices' },
        error: { type: 'ObjectDoesNotExist', code: '002003', message: "Object 'STG_COMPETITOR_PRICES' does not exist or not authorized.", hint: 'The staging table is only built after a successful scrape. Fix the fetch step first.' } },
      { id: 'p_05', agent: AG.research, tool: 'web_search', status: 'ok', ms: 1120, ts: '11:48:41', args: { query: 'rival.example pricing cached', top_k: 5 }, result: { hits: 3 } },
      { id: 'p_06', agent: AG.orch, tool: 'run_python', status: 'ok', ms: 320, ts: '11:48:43', args: { code: 'summarize(partial_results)' }, result: { stdout: '2 of 4 competitors captured' } },
    ] },
  ];

  const sessions = [
    { id: 'sess_8fa2', title: 'Q2 churn investigation',   agent: 'Churn Crew',     started: '2026-05-30 09:14', state: 'attention' },
    { id: 'sess_8e10', title: 'Refactor billing module',  agent: 'Code Crew',      started: '2026-05-29 16:02', state: 'done' },
    { id: 'sess_8d77', title: 'Competitor pricing sweep', agent: 'Research Crew',  started: '2026-05-29 11:48', state: 'failed' },
    { id: 'sess_8c41', title: 'Weekly KPI digest',        agent: 'Analytics Crew', started: '2026-05-28 07:30', state: 'done', empty: true },
    { id: 'sess_8b09', title: 'New retention experiment', agent: 'Growth Crew',    started: '2026-05-30 10:02', state: 'attention', empty: true, reason: 'queued' },
  ];

  const DATASETS = { sess_8fa2: churn, sess_8e10: billing, sess_8d77: pricing };

  function computeStats(runs) {
    let total = 0, ok = 0, fail = 0, hitl = 0, running = 0, sum = 0, cnt = 0;
    runs.forEach(r => r.calls.forEach(c => {
      total++;
      if (c.status === 'ok') ok++; else if (c.status === 'fail') fail++;
      else if (c.status === 'hitl') hitl++; else if (c.status === 'running') running++;
      if (typeof c.ms === 'number') { sum += c.ms; cnt++; }
    }));
    return { total, ok, fail, hitl, running, avg: cnt ? Math.round(sum / cnt) : 0 };
  }

  // precompute counts onto session list for the picker
  sessions.forEach(s => {
    const runs = DATASETS[s.id] || [];
    Object.assign(s, computeStats(runs));
  });

  function getSession(id) {
    const session = sessions.find(s => s.id === id);
    const runs = DATASETS[id] || [];
    return { session, runs, stats: computeStats(runs) };
  }

  return { sessions, AG, getSession };
})();
