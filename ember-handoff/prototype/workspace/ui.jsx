/* ember — workspace shared UI: AgentAvatar, TeamAvatar, RichText. window.WUI */
(function () {
  function AgentAvatar({ agent, size = 22 }) {
    const k = agent.key;
    return React.createElement('span', { title: agent.name, style: {
      width: size, height: size, borderRadius: 7, flex: '0 0 auto',
      background: `var(--ag-${k}-bg)`, color: `var(--ag-${k})`, border: `1px solid var(--ag-${k})`,
      display: 'grid', placeItems: 'center', fontFamily: 'var(--mono)', fontSize: size * 0.42, fontWeight: 600 } },
      agent.name[0]);
  }

  function TeamAvatar({ team, size = 26 }) {
    return React.createElement('span', { style: {
      width: size, height: size, borderRadius: 8, flex: '0 0 auto', background: 'var(--ink)', color: 'var(--paper)',
      display: 'grid', placeItems: 'center', fontSize: size * 0.5, position: 'relative' } },
      team.glyph,
      React.createElement('span', { style: { position: 'absolute', right: -2, bottom: -2, width: 8, height: 8, borderRadius: 99, background: team.color, border: '1.5px solid var(--paper)' } }));
  }

  // tiny inline renderer: **bold**, `code`, • bullets, blank-line paragraphs
  function inline(text, keybase) {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
    return parts.map((p, i) => {
      if (p.startsWith('**') && p.endsWith('**')) return React.createElement('strong', { key: keybase + i, style: { fontWeight: 600, color: 'var(--ink)' } }, p.slice(2, -2));
      if (p.startsWith('`') && p.endsWith('`')) return React.createElement('code', { key: keybase + i, style: { fontFamily: 'var(--mono)', fontSize: '0.92em', background: 'var(--paper-sunk)', border: '1px solid var(--line)', borderRadius: 4, padding: '1px 5px', color: 'var(--ink)' } }, p.slice(1, -1));
      return p;
    });
  }

  function RichText({ text, style }) {
    const lines = text.split('\n');
    const out = []; let bullets = null;
    const flush = (key) => { if (bullets) { out.push(React.createElement('ul', { key: 'ul' + key, style: { margin: '6px 0', paddingLeft: 2, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 } }, bullets)); bullets = null; } };
    lines.forEach((ln, i) => {
      if (ln.startsWith('• ')) {
        bullets = bullets || [];
        bullets.push(React.createElement('li', { key: i, style: { display: 'flex', gap: 9, alignItems: 'baseline' } },
          React.createElement('span', { style: { color: 'var(--ink-4)', flex: '0 0 auto', transform: 'translateY(-1px)' } }, '–'),
          React.createElement('span', null, inline(ln.slice(2), 'b' + i))));
      } else if (ln.trim() === '') { flush(i); }
      else { flush(i); out.push(React.createElement('p', { key: i, style: { margin: '0 0 2px' } }, inline(ln, 'p' + i))); }
    });
    flush('end');
    return React.createElement('div', { style: { fontSize: 14, lineHeight: 1.62, color: 'var(--ink-2)', ...style } }, out);
  }

  window.WUI = { AgentAvatar, TeamAvatar, RichText };
})();
