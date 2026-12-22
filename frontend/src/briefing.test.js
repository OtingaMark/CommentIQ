import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { updateDecision } from './workspace.js';

test('protected briefing renders evidence counts and separates completion from outcome', async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    appType: 'custom',
  });
  try {
    const { default: Briefing } = await server.ssrLoadModule('/src/Briefing.jsx');
    const group = {key: 'auth', label: 'Login requests', suggestion: 'Check the example.',
      evidence_ids: ['a'], priority: 3};
    const result = {
      provider: 'demo_rules', total_comments: 1, filtered_count: 0, unresolved_count: 1,
      findings: [group],
      analyses: [{id:'a', original_text:'Hidden original'}, {id:'b', original_text:'Unresolved wording'}],
    };
    const render = (filter, decisions = {}) => renderToStaticMarkup(React.createElement(Briefing, {
      result, filter, decisions, source: 'Synthetic comments',
    }));
    const html = render('all');
    assert.match(html, /Review evidence · 1 of 2/);
    assert.doesNotMatch(html, /Hidden original|Unresolved wording/);
    assert.match(render('follow'), /No decisions yet/);
    const updated = render('follow', updateDecision({}, group, 'Addressed', 'Uploaded example'));
    assert.match(updated, /Uploaded example/);
    assert.match(updated, /Audience outcome unknown/);
    assert.doesNotMatch(updated, /Hidden original/);
    result.findings = [null, {...group, evidence_ids:['a','a','missing']}, {...group,key:'empty',evidence_ids:[]}];
    const partial = render('all');
    assert.match(partial, /Incomplete evidence/);
    assert.match(partial, /withheld/);
    assert.match(partial, /Review evidence · 1 of 2/);
  } finally {
    await server.close();
  }
});
