import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {normalizeUsage, probeLoopbackUsage, quoteUsage} from '../providers/loopback-usage.mjs';

const model = 'swarmpair-usage-fixture-v1';
const complete = {
  prompt_tokens: 120,
  completion_tokens: 40,
  total_tokens: 160,
  prompt_tokens_details: {cached_tokens: 30},
  completion_tokens_details: {reasoning_tokens: 5},
};
const normalized = {status: 'complete', usage: {input: 120, output: 40, total: 160, cacheRead: 30, reasoning: 5}};

async function stub(t, handler) {
  const server = createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return 'http://127.0.0.1:' + server.address().port;
}

test('loopback probe sends one pinned fixture with no credentials and normalizes usage', async t => {
  let requestSeen;
  const origin = await stub(t, async (req, res) => {
    let body = '';
    for await (const part of req) body += part;
    requestSeen = {url: req.url, method: req.method, auth: req.headers.authorization, payload: JSON.parse(body)};
    res.writeHead(200, {'content-type': 'application/json'}).end(JSON.stringify({model, usage: complete}));
  });
  assert.deepEqual(await probeLoopbackUsage(origin), normalized);
  assert.deepEqual(requestSeen, {
    url: '/v1/chat/completions',
    method: 'POST',
    auth: undefined,
    payload: {model, messages: [{role: 'user', content: 'Return the number 2.'}], max_completion_tokens: 16, stream: false},
  });
});

test('missing detail, invalid counters and inconsistent totals fail closed; explicit zeros are valid', () => {
  for (const raw of [
    undefined,
    {...complete, total_tokens: 159},
    {...complete, completion_tokens_details: undefined},
    {...complete, prompt_tokens_details: {cached_tokens: 121}},
    {...complete, completion_tokens_details: {reasoning_tokens: 41}},
    {...complete, prompt_tokens: '120'},
    {...complete, completion_tokens: -1},
    {...complete, total_tokens: Number.MAX_SAFE_INTEGER + 1},
  ]) assert.deepEqual(normalizeUsage(raw), {status: 'incomplete', usage: null});

  assert.deepEqual(normalizeUsage({
    prompt_tokens: 0, completion_tokens: 0, total_tokens: 0,
    prompt_tokens_details: {cached_tokens: 0}, completion_tokens_details: {reasoning_tokens: 0},
  }), {status: 'complete', usage: {input: 0, output: 0, total: 0, cacheRead: 0, reasoning: 0}});
});

test('quote counts cache and reasoning once, retains fractional micro-USD and is not a bill', () => {
  const rates = {id: 'fixture-rate-v1', uncachedInput: 200_001, cachedInput: 100_002, output: 500_003};
  assert.deepEqual(quoteUsage(normalized, rates), {
    rateCardId: 'fixture-rate-v1', unit: 'micro-USD', numerator: '41000270', denominator: 1_000_000,
  });
  assert.equal(quoteUsage({status: 'unavailable', usage: null}, rates), null);
  assert.equal(quoteUsage({status: 'complete', usage: null}, rates), null);
  assert.throws(() => quoteUsage(normalized, {...rates, output: -1}), /rate card/);
});

test('transport refuses non-loopback origins and never follows redirects', async t => {
  let redirected = false;
  const target = await stub(t, (_req, _res) => {redirected = true;});
  const origin = await stub(t, (_req, res) => res.writeHead(302, {location: target}).end());
  for (const invalid of [
    'https://127.0.0.1:9999', 'http://localhost:9999', 'http://192.0.2.1:9999',
    'http://127.1:9999', origin + '/path', origin.replace('127.0.0.1', 'user@127.0.0.1'),
  ]) await assert.rejects(probeLoopbackUsage(invalid), /loopback origin/);
  assert.deepEqual(await probeLoopbackUsage(origin), {
    status: 'unavailable', usage: null, reason: 'http_error', httpStatus: 302,
  });
  assert.equal(redirected, false);
});

test('provider errors, invalid JSON, oversized replies and unknown model never become zero usage', async t => {
  const unavailable = {status: 'unavailable', usage: null};
  const origin = await stub(t, (_req, res) => res.writeHead(429).end(JSON.stringify({usage: complete})));
  assert.deepEqual(await probeLoopbackUsage(origin), {...unavailable, reason: 'http_error', httpStatus: 429});
  const junk = await stub(t, (_req, res) => res.end('not-json'));
  assert.deepEqual(await probeLoopbackUsage(junk), {...unavailable, reason: 'invalid_payload'});
  const large = await stub(t, (_req, res) => res.end(' '.repeat(32_769)));
  assert.deepEqual(await probeLoopbackUsage(large), {...unavailable, reason: 'invalid_payload'});
  const unknown = await stub(t, (_req, res) => res.end(JSON.stringify({model: 'other', usage: complete})));
  assert.deepEqual(await probeLoopbackUsage(unknown), {status: 'incomplete', usage: null});
});

test('a hung loopback fixture returns unavailable without inventing usage', async t => {
  const origin = await stub(t, () => {});
  assert.deepEqual(await probeLoopbackUsage(origin, {timeoutMs: 50}), {
    status: 'unavailable', usage: null, reason: 'transport_error',
  });
});
