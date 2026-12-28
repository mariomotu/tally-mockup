// These tests never contact a real AI. A stand-in server replies the way the API would.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from './server.js';
import { createInterpreter } from './ai.js';
import { makeQuery, runQuery } from './stats.js';

const open = [];
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => { open.push(s); r(`http://127.0.0.1:${s.address().port}`); }));
after(() => open.forEach(s => s.close()));

let app, api, reply, seen;
before(async () => {
  api = await listen(http.createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    seen = { url: req.url, headers: req.headers, body: JSON.parse(body) };
    res.writeHead(reply.status ?? 200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(reply.body));
  }));
  app = await listen(createServer({ interpret: createInterpreter({ apiKey: 'test-key', baseURL: api, maxRetries: 0 }) }));
});

const says = (query, stop_reason = 'end_turn') => ({ body: {
  id: 'msg_test', type: 'message', role: 'assistant', model: 'stand-in', stop_reason, stop_sequence: null,
  content: [{ type: 'text', text: typeof query === 'string' ? query : JSON.stringify(query) }], usage: { input_tokens: 1, output_tokens: 1 }
} });
const fails = (status, type) => ({ status, body: { type: 'error', error: { type, message: 'secret detail' } } });
const post = async (body, { base = app, type = 'application/json' } = {}) => {
  const res = await fetch(base + '/api/chat', { method: 'POST', headers: { 'content-type': type }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
};

test('answers a question with numbers calculated from the data', async () => {
  const query = makeQuery({ metric: 'sets', group_by: 'muscle', show: 'highest', period: 'this_month' });
  reply = says(query);
  const r = await post({ question: '  Which muscle did I hit most?  ' });
  assert.equal(r.status, 200);
  assert.equal(r.question, 'Which muscle did I hit most?');
  assert.deepEqual(r.answer, runQuery(query));
  assert.equal(seen.body.messages[0].content, 'Which muscle did I hit most?');
  assert.equal(seen.body.output_config.format.type, 'json_schema');
});

test('explains when the data cannot answer', async () => {
  reply = says(makeQuery({ kind: 'not_in_data' }));
  const r = await post({ question: 'How did I sleep?' });
  assert.equal(r.status, 200);
  assert.match(r.answer.title, /can’t answer/);
});

test('rejects bad requests before calling the AI', async () => {
  seen = null;
  assert.equal((await post('{nope')).status, 400);
  assert.equal((await post({})).status, 400);
  assert.equal((await post({ question: '   ' })).status, 400);
  assert.equal((await post({ question: 42 })).status, 400);
  assert.equal((await post('null')).status, 400);
  assert.equal((await post({ question: 'a'.repeat(301) })).status, 400);
  assert.equal((await post({ question: 'a'.repeat(9000) })).status, 413);
  assert.equal((await post({ question: 'hi' }, { type: 'text/plain' })).status, 415);
  assert.equal((await fetch(app + '/api/chat')).status, 405);
  assert.equal(seen, null);
});

test('handles AI problems without leaking details', async () => {
  const log = console.error;
  console.error = () => {};
  try {
    for (const [r, status, code] of [
      [fails(401, 'authentication_error'), 503, 'ai_key_rejected'],
      [fails(429, 'rate_limit_error'), 503, 'ai_busy'],
      [fails(500, 'api_error'), 502, 'ai_failed'],
      [says('not json'), 502, 'ai_failed'],
      [says({ ...makeQuery({}), metric: 'calories' }), 502, 'ai_failed'],
      [says(makeQuery({}), 'max_tokens'), 502, 'ai_failed'],
      [says('', 'refusal'), 422, 'declined']
    ]) {
      reply = r;
      const out = await post({ question: 'How many workouts?' });
      assert.deepEqual([out.status, out.error.code], [status, code]);
      assert.doesNotMatch(JSON.stringify(out), /secret detail|test-key/);
    }
  } finally { console.error = log; }
});

test('says clearly when no AI key is set', async () => {
  const names = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_PROFILE', 'ANTHROPIC_CONFIG_DIR'];
  const saved = names.map(n => process.env[n]);
  names.forEach(n => delete process.env[n]);
  // An empty folder, so a sign-in saved on this computer isn't picked up.
  process.env.ANTHROPIC_CONFIG_DIR = new URL('./no-such-folder', import.meta.url).pathname;
  try {
    const base = await listen(createServer({ interpret: createInterpreter({ baseURL: api }) }));
    const r = await post({ question: 'How many workouts?' }, { base });
    assert.deepEqual([r.status, r.error.code], [503, 'ai_not_configured']);
  } finally {
    names.forEach((n, i) => saved[i] === undefined ? delete process.env[n] : process.env[n] = saved[i]);
  }
});

test('serves the pages but not private files', async () => {
  for (const p of ['/', '/mockup.html', '/curls.html', '/rep-counter.js', '/stats.js', '/sample-data.js']) {
    assert.equal((await fetch(app + p)).status, 200, p);
  }
  for (const p of ['/.env', '/server.js', '/ai.js', '/package.json', '/%2e%2e/.env', '/constructor', '/node_modules/']) {
    assert.equal((await fetch(app + p)).status, 404, p);
  }
});
