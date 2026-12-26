import assert from 'node:assert/strict';
import test from 'node:test';

import worker, { upstreamBase } from '../src/index.js';

const ORIGIN = 'https://abstinensa.no';

function env(extra = {}) {
  return { AI_API_KEY: 'test-key', ALLOWED_ORIGIN: ORIGIN, ...extra };
}

function interview(headers = {}, body = '{}') {
  return new Request('https://worker.test/interview', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    body
  });
}

test('upstream base stays on the allowlisted https host', () => {
  assert.equal(upstreamBase({}), 'https://api.openai.com/v1');
  assert.equal(upstreamBase({ AI_BASE_URL: 'http://api.openai.com/v1' }), null);
  assert.equal(upstreamBase({ AI_BASE_URL: 'https://evil.example/v1' }), null);
  assert.equal(upstreamBase({ AI_BASE_URL: 'https://user:pass@api.openai.com/v1' }), null);
});

test('interview without a matching Origin is refused and does not call upstream', async () => {
  let called = false;
  const previous = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    throw new Error('upstream should not be called');
  };
  try {
    const missing = await worker.fetch(interview({ origin: '' }), env());
    assert.equal(missing.status, 403);
    const wrong = await worker.fetch(interview({ origin: 'https://evil.example' }), env());
    assert.equal(wrong.status, 403);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = previous;
  }
});

test('a disallowed API host is refused before the key is sent', async () => {
  let called = false;
  const previous = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    return new Response('no');
  };
  try {
    const res = await worker.fetch(interview(), env({ AI_BASE_URL: 'https://evil.example/v1' }));
    assert.equal(res.status, 503);
    assert.equal((await res.json()).error, 'upstream_not_allowed');
    assert.equal(called, false);
  } finally {
    globalThis.fetch = previous;
  }
});

test('a matching Origin reaches only the allowlisted host', async () => {
  const previous = globalThis.fetch;
  let seen;
  globalThis.fetch = async (url, init) => {
    seen = { url, auth: init.headers.authorization, redirect: init.redirect };
    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({ utterance: 'Hei', done: false }) } }]
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const res = await worker.fetch(interview(), env());
    assert.equal(res.status, 200);
    assert.equal((await res.json()).utterance, 'Hei');
    assert.equal(seen.url, 'https://api.openai.com/v1/chat/completions');
    assert.equal(seen.auth, 'Bearer test-key');
    assert.equal(seen.redirect, 'error');
    assert.equal(res.headers.get('access-control-allow-origin'), ORIGIN);
  } finally {
    globalThis.fetch = previous;
  }
});
