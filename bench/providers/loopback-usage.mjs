// A no-credentials, loopback-only contract probe. Not a live provider adapter.
import {request} from 'node:http';
const COMPLETE = 'complete';
const INCOMPLETE = Object.freeze({status: 'incomplete', usage: null});
const BASE_ROUTE = '/v1/chat/completions';
const MAX_RESPONSE_BYTES = 32_768;
const FIXTURE_MODEL = 'swarmpair-usage-fixture-v1';

function tokenCount(n) {
  return Number.isSafeInteger(n) && n >= 0;
}

export function normalizeUsage(raw) {
  const {prompt_tokens: input, completion_tokens: output, total_tokens: total} = raw ?? {};
  const cacheRead = raw?.prompt_tokens_details?.cached_tokens;
  const reasoning = raw?.completion_tokens_details?.reasoning_tokens;
  if (![input, output, total, cacheRead, reasoning].every(tokenCount) ||
      !Number.isSafeInteger(input + output) || total !== input + output ||
      cacheRead > input || reasoning > output) {
    return INCOMPLETE;
  }

  // Cached input and reasoning are already included in input and output respectively.
  // No amount is inferred for undocumented or missing provider detail.
  return {status: COMPLETE, usage: {input, output, total, cacheRead, reasoning}};
}

export function quoteUsage(result, rateCard) {
  const {uncachedInput, cachedInput, output, id} = rateCard ?? {};
  if (typeof id !== 'string' || !id.trim() ||
      ![uncachedInput, cachedInput, output].every(tokenCount)) {
    throw new Error('Invalid versioned rate card (micro-USD per million tokens)');
  }
  if (result?.status !== COMPLETE) return null;
  const u = result.usage;
  const normalized = normalizeUsage({
    prompt_tokens: u?.input,
    completion_tokens: u?.output,
    total_tokens: u?.total,
    prompt_tokens_details: {cached_tokens: u?.cacheRead},
    completion_tokens_details: {reasoning_tokens: u?.reasoning},
  });
  if (normalized.status !== COMPLETE) return null;

  // Keep an exact rational amount so totals can be aggregated before rounding.
  return {
    rateCardId: id,
    unit: 'micro-USD',
    numerator: (
      BigInt(u.input - u.cacheRead) * BigInt(uncachedInput) +
      BigInt(u.cacheRead) * BigInt(cachedInput) +
      BigInt(u.output) * BigInt(output)
    ).toString(),
    denominator: 1_000_000,
  };
}

export async function probeLoopbackUsage(origin, {timeoutMs = 1_000} = {}) {
  // Canonical IPv4 loopback only: no DNS lookup, redirects, keys or caller-supplied prompt.
  if (typeof origin !== 'string' || !/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin) ||
      Number(origin.slice(origin.lastIndexOf(':') + 1)) > 65535) {
    throw new Error('Expected canonical HTTP loopback origin with explicit port');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs < 10 || timeoutMs > 5_000) {
    throw new Error('Expected timeoutMs between 10 and 5000');
  }

  const body = JSON.stringify({
    model: FIXTURE_MODEL,
    messages: [{role: 'user', content: 'Return the number 2.'}],
    max_completion_tokens: 16,
    stream: false,
  });
  const unavailable = reason => ({status: 'unavailable', usage: null, reason});

  return new Promise(resolve => {
    // Disable the global agent to avoid inheriting user-configured HTTP proxies.
    const req = request(new URL(BASE_ROUTE, origin), {
      method: 'POST',
      agent: false,
      headers: {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(timeoutMs),
    }, async response => {
      if (response.statusCode < 200 || response.statusCode >= 300) {
        resolve({...unavailable('http_error'), httpStatus: response.statusCode});
        response.destroy();
        return;
      }

      const chunks = [];
      let bytes = 0;
      try {
        for await (const chunk of response) {
          bytes += chunk.length;
          if (bytes > MAX_RESPONSE_BYTES) {
            resolve(unavailable('invalid_payload'));
            response.destroy();
            return;
          }
          chunks.push(chunk);
        }
      } catch {
        resolve(unavailable('transport_error'));
        return;
      }
      try {
        const payload = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks)));
        resolve(payload?.model === FIXTURE_MODEL ? normalizeUsage(payload.usage) : INCOMPLETE);
      } catch {
        resolve(unavailable('invalid_payload'));
      }
    });
    req.on('error', () => resolve(unavailable('transport_error')));
    req.end(body);
  });
}
