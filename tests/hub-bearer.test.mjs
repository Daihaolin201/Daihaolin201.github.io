import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { sha256Hex } from '../src/worker/crypto.ts';
import { router } from '../src/worker/router.ts';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { url: 'cloudflare-workers-mock://index.mjs', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'cloudflare-workers-mock://index.mjs') {
      return {
        format: 'module',
        shortCircuit: true,
        source: `
          export class DurableObject {
            constructor(ctx, env) {
              this.ctx = ctx;
              this.env = env;
            }
          }
        `,
      };
    }
    return nextLoad(url, context);
  },
});

const { Hub } = await import('../src/worker/hub.ts');

const DESK_KEY = 'AAAAA-BBBBB-CCCCC-DDDDD-EEEEE';
const DESK_KEY_NORM = 'AAAAABBBBBCCCCCDDDDDEEEEE';
const HUB_ADMIN_TOKEN = 'hub_admin_token_0123456789abcdef0123456789abcdef';
const SESSION_SECRET = 'test-session-secret-with-at-least-32-bytes-here';

async function makeHarness(envOverrides = {}) {
  const db = new DatabaseSync(':memory:');
  const sql = {
    exec(query, ...args) {
      if (args.length === 0 && query.includes(';')) {
        db.exec(query);
        return { toArray: () => [] };
      }
      const stmt = db.prepare(query);
      if (/^\s*(SELECT|PRAGMA|WITH)\b/i.test(query)) {
        return { toArray: () => stmt.all(...args) };
      }
      stmt.run(...args);
      return { toArray: () => [] };
    },
    get databaseSize() {
      return 4096;
    },
  };

  const pending = [];
  const initPromises = [];
  const ctx = {
    storage: { sql },
    blockConcurrencyWhile(fn) {
      initPromises.push(Promise.resolve().then(fn));
    },
    waitUntil(p) {
      pending.push(Promise.resolve(p));
    },
  };

  const env = {
    ORIGIN: 'https://donglinli.com',
    PGR_ORIGIN: 'https://pgr.donglinli.com',
    RP_ID: 'donglinli.com',
    SESSION_SECRET,
    DESK_KEY_SHA256: await sha256Hex(DESK_KEY_NORM),
    HUB_ADMIN_TOKEN_SHA256: await sha256Hex(HUB_ADMIN_TOKEN),
    ASSETS: { async fetch() { return new Response('asset', { status: 200 }); } },
    ...envOverrides,
  };

  const hub = new Hub(ctx, env);
  await Promise.all(initPromises);
  hub.ensureSchema();
  env.HUB = {
    idFromName: () => 'owner',
    get: () => ({ fetch: req => hub.fetch(req) }),
  };

  // Seed one public-willing message and one feedback item for moderation tests.
  const now = Date.now();
  sql.exec(
    'INSERT INTO messages(created_at, name, contact, body, lang, want_public, status, body_hash) VALUES(?, ?, ?, ?, ?, ?, ?, ?)',
    now, 'Alice', 'alice@example.org', 'Hello guestbook!', 'en', 1, 'new', 'hash-1',
  );
  sql.exec(
    'INSERT INTO feedback(created_at, category, body, name, email, may_quote, status) VALUES(?, ?, ?, ?, ?, ?, ?)',
    now, 'facilities', 'More desk sockets please.', 'Bob', 'bob@example.org', 1, 'new',
  );

  return {
    env,
    hub,
    db,
    call: (path, init = {}) => router.fetch(new Request('https://donglinli.com' + path, init), env),
  };
}

test('router + Hub allow valid Bearer (DESK_KEY_SHA256 & HUB_ADMIN_TOKEN_SHA256) on moderation routes without Origin or Access headers', async () => {
  const { call, db } = await makeHarness();
  try {
    for (const [label, token] of [
      ['DESK_KEY (mixed case/dashes)', `bearer ${DESK_KEY.toLowerCase()}`],
      ['HUB_ADMIN_TOKEN', `Bearer ${HUB_ADMIN_TOKEN}`],
    ]) {
      const auth = { authorization: token };

      const overview = await call('/api/desk/overview', { headers: auth });
      assert.equal(overview.status, 200, `${label}: GET /api/desk/overview`);
      const ovData = await overview.json();
      assert.equal(typeof ovData.today, 'number');

      const msgs = await call('/api/desk/messages?filter=all', { headers: auth });
      assert.equal(msgs.status, 200, `${label}: GET /api/desk/messages`);
      const msgList = await msgs.json();
      assert.equal(msgList.messages.length, 1);

      const patchMsg = await call('/api/desk/messages/1', {
        method: 'PATCH',
        headers: { ...auth, 'content-type': 'application/json' },
        body: JSON.stringify({ approved: true, reply: `Replied via ${label}` }),
      });
      assert.equal(patchMsg.status, 200, `${label}: PATCH /api/desk/messages/1`);
      const patchedMsg = await patchMsg.json();
      assert.equal(patchedMsg.message.approved, true);
      assert.equal(patchedMsg.message.reply, `Replied via ${label}`);

      const expMsg = await call('/api/desk/export?format=csv', { headers: auth });
      assert.equal(expMsg.status, 200, `${label}: GET /api/desk/export`);

      const fb = await call('/api/desk/feedback?status=all', { headers: auth });
      assert.equal(fb.status, 200, `${label}: GET /api/desk/feedback`);
      const fbList = await fb.json();
      assert.equal(fbList.feedback.length, 1);

      const patchFb = await call('/api/desk/feedback/1', {
        method: 'PATCH',
        headers: { ...auth, 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'handled', note: `Noted via ${label}` }),
      });
      assert.equal(patchFb.status, 200, `${label}: PATCH /api/desk/feedback/1`);
      const patchedFb = await patchFb.json();
      assert.equal(patchedFb.item.status, 'handled');
      assert.equal(patchedFb.item.note, `Noted via ${label}`);

      const expFb = await call('/api/desk/feedback/export?format=md', { headers: auth });
      assert.equal(expFb.status, 200, `${label}: GET /api/desk/feedback/export`);
    }

    // DELETE moderation endpoints also work via Bearer
    const delMsg = await call('/api/desk/messages/1', {
      method: 'DELETE',
      headers: { authorization: `Bearer ${HUB_ADMIN_TOKEN}` },
    });
    assert.equal(delMsg.status, 200);
    assert.equal((await delMsg.json()).ok, true);

    const delFb = await call('/api/desk/feedback/1', {
      method: 'DELETE',
      headers: { authorization: `Bearer ${DESK_KEY}` },
    });
    assert.equal(delFb.status, 200);
    assert.equal((await delFb.json()).ok, true);
  } finally {
    db.close();
  }
});

test('invalid Bearer token returns 401 and 6th bad attempt from same IP returns 429', async () => {
  const { call, db } = await makeHarness();
  try {
    const ipA = { 'cf-connecting-ip': '203.0.113.42' };
    for (let i = 1; i <= 5; i++) {
      const res = await call('/api/desk/messages', {
        headers: { ...ipA, authorization: 'Bearer wrong-token-012345678901234567890123' },
      });
      assert.equal(res.status, 401, `attempt ${i} should return 401`);
      assert.deepEqual(await res.json(), { error: 'auth' });
    }

    const sixth = await call('/api/desk/feedback', {
      headers: { ...ipA, authorization: 'Bearer wrong-token-012345678901234567890123' },
    });
    assert.equal(sixth.status, 429);
    assert.deepEqual(await sixth.json(), { error: 'rate' });

    // A different IP is not rate-limited by IP A's failures
    const otherIp = await call('/api/desk/overview', {
      headers: { 'cf-connecting-ip': '198.51.100.99', authorization: 'Bearer wrong-token-012345678901234567890123' },
    });
    assert.equal(otherIp.status, 401);

    // The valid high-entropy key still succeeds
    const valid = await call('/api/desk/overview', {
      headers: { ...ipA, authorization: `Bearer ${HUB_ADMIN_TOKEN}` },
    });
    assert.equal(valid.status, 200);
  } finally {
    db.close();
  }
});

test('Bearer auth fails closed when env digests are missing/malformed or token is invalid/oversized', async () => {
  const shortNorm = 'ABCDE';
  const shortToken = 'short-token-under-32';
  const { call, db } = await makeHarness({
    DESK_KEY_SHA256: 'not-64-hex',
    HUB_ADMIN_TOKEN_SHA256: await sha256Hex(shortToken),
  });
  try {
    // Even if HUB_ADMIN_TOKEN_SHA256 matches a <32 char string, it must be rejected
    const rShort = await call('/api/desk/messages', {
      headers: { authorization: `Bearer ${shortToken}` },
    });
    assert.equal(rShort.status, 401);

    // Empty or >512 char Bearer header is rejected at router without reaching Hub
    const rEmpty = await call('/api/desk/messages', {
      headers: { authorization: 'Bearer    ' },
    });
    assert.equal(rEmpty.status, 403);

    const rLong = await call('/api/desk/messages', {
      headers: { authorization: `Bearer ${'a'.repeat(513)}` },
    });
    assert.equal(rLong.status, 403);

    // Neither hash valid -> fails closed
    const { call: callNoHashes, db: db2 } = await makeHarness({
      DESK_KEY_SHA256: '',
      HUB_ADMIN_TOKEN_SHA256: '1234',
    });
    try {
      const rNoHash = await callNoHashes('/api/desk/overview', {
        headers: { authorization: `Bearer ${HUB_ADMIN_TOKEN}` },
      });
      assert.equal(rNoHash.status, 401);
      const rShortNorm = await callNoHashes('/api/desk/overview', {
        headers: { authorization: `Bearer ${shortNorm}` },
      });
      assert.equal(rShortNorm.status, 401);
    } finally {
      db2.close();
    }
  } finally {
    db.close();
  }
});

test('valid Bearer key is rejected (403) on credential, session, and non-moderation routes', async () => {
  const { call, hub, db } = await makeHarness();
  try {
    const authHeaders = {
      authorization: `Bearer ${HUB_ADMIN_TOKEN}`,
      'content-type': 'application/json',
    };
    const forbidden = [
      ['PUT', '/api/desk/password', JSON.stringify({ password: 'new-strong-password-123' })],
      ['DELETE', '/api/desk/password', undefined],
      ['POST', '/api/desk/logout-all', JSON.stringify({ passkeys: false })],
      ['POST', '/api/desk/logout', '{}'],
      ['GET', '/api/desk/passkeys', undefined],
      ['GET', '/api/desk/passkeys/options', undefined],
      ['POST', '/api/desk/passkeys', '{}'],
      ['DELETE', '/api/desk/passkeys/cred1', undefined],
      ['POST', '/api/desk/login/key', JSON.stringify({ key: DESK_KEY })],
      ['POST', '/api/desk/login/password', JSON.stringify({ password: 'x' })],
      ['GET', '/api/desk/state', undefined],
      ['GET', '/api/desk/tasks', undefined],
      ['POST', '/api/desk/tasks', JSON.stringify({ text: 't' })],
      ['GET', '/api/desk/note', undefined],
      ['PUT', '/api/desk/note', JSON.stringify({ text: 'n' })],
    ];
    for (const [method, path, body] of forbidden) {
      const res = await call(path, { method, headers: authHeaders, body });
      assert.equal(res.status, 403, `router must reject Bearer on ${method} ${path} with 403`);

      // Even if someone bypassed router and called Hub directly without Access/Origin, Hub also rejects with 403
      const hubRes = await hub.fetch(new Request('https://donglinli.com' + path, { method, headers: authHeaders, body }));
      assert.equal(hubRes.status, 403, `Hub must reject Bearer without Access/Origin on ${method} ${path} with 403`);
    }

    // Even with Access + Origin headers, Bearer alone (without session cookie) cannot invoke PUT /api/desk/password or POST /api/desk/logout-all
    const withAccessOrigin = {
      ...authHeaders,
      origin: 'https://donglinli.com',
      'cf-access-authenticated-user-email': 'owner@example.org',
      'cf-access-jwt-assertion': 'jwt-token',
    };
    assert.equal((await call('/api/desk/password', { method: 'PUT', headers: withAccessOrigin, body: JSON.stringify({ password: 'new-strong-password-123' }) })).status, 401);
    assert.equal((await call('/api/desk/logout-all', { method: 'POST', headers: withAccessOrigin, body: '{}' })).status, 401);
  } finally {
    db.close();
  }
});

test('browser session flow (cf-access-* + __Host-dl_desk + Origin) continues working identically', async () => {
  const { call, db } = await makeHarness();
  try {
    const cfAccess = {
      'cf-access-authenticated-user-email': 'owner@example.org',
      'cf-access-jwt-assertion': 'jwt-assertion-value',
    };

    // Without cf-access-* headers, browser routes still fail with 403
    assert.equal((await call('/api/desk/state')).status, 403);
    assert.equal((await call('/api/desk/messages')).status, 403);

    // Login with key requires Origin + cf-access-*
    const loginNoOrigin = await call('/api/desk/login/key', {
      method: 'POST',
      headers: { ...cfAccess, 'content-type': 'application/json' },
      body: JSON.stringify({ key: DESK_KEY }),
    });
    assert.equal(loginNoOrigin.status, 403);

    const loginOk = await call('/api/desk/login/key', {
      method: 'POST',
      headers: { ...cfAccess, origin: 'https://donglinli.com', 'content-type': 'application/json' },
      body: JSON.stringify({ key: DESK_KEY }),
    });
    assert.equal(loginOk.status, 200);
    const setCookie = loginOk.headers.get('set-cookie');
    assert.match(setCookie, /^__Host-dl_desk=[\w-]{40,};/);
    const cookie = setCookie.split(';')[0];

    // Moderation & overview via session cookie + Access
    assert.equal((await call('/api/desk/overview', { headers: { ...cfAccess, cookie } })).status, 200);
    assert.equal((await call('/api/desk/messages', { headers: { ...cfAccess, cookie } })).status, 200);
    assert.equal((await call('/api/desk/feedback', { headers: { ...cfAccess, cookie } })).status, 200);

    // Mutation requires matching Origin
    assert.equal((await call('/api/desk/messages/1', {
      method: 'PATCH',
      headers: { ...cfAccess, cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ starred: true }),
    })).status, 403);

    const patched = await call('/api/desk/messages/1', {
      method: 'PATCH',
      headers: { ...cfAccess, cookie, origin: 'https://donglinli.com', 'content-type': 'application/json' },
      body: JSON.stringify({ starred: true }),
    });
    assert.equal(patched.status, 200);
    assert.equal((await patched.json()).message.starred, true);

    // Credential routes work with fresh session cookie + Access + Origin
    const setPw = await call('/api/desk/password', {
      method: 'PUT',
      headers: { ...cfAccess, cookie, origin: 'https://donglinli.com', 'content-type': 'application/json' },
      body: JSON.stringify({ password: 'browser-session-password-2026' }),
    });
    assert.equal(setPw.status, 200);

    const logoutAll = await call('/api/desk/logout-all', {
      method: 'POST',
      headers: { ...cfAccess, cookie, origin: 'https://donglinli.com', 'content-type': 'application/json' },
      body: JSON.stringify({ passkeys: false }),
    });
    assert.equal(logoutAll.status, 200);
    assert.equal((await call('/api/desk/messages', { headers: { ...cfAccess, cookie } })).status, 401);
  } finally {
    db.close();
  }
});

test('edge-reachable /api/hub-inbox/* moderation routes require Bearer token and rewrite cleanly without Access headers', async () => {
  const { db, call } = await makeHarness();
  try {
    // Missing Bearer returns 401 at router before touching Hub DO (even if cf-access-* is passed)
    assert.equal((await call('/api/hub-inbox/overview')).status, 401);
    assert.equal((await call('/api/hub-inbox/overview', {
      headers: {
        'cf-access-authenticated-user-email': 'owner@example.org',
        'cf-access-jwt-assertion': 'jwt-assertion-value',
      },
    })).status, 401);

    // Non-moderation subpaths return 404 even with valid Bearer
    const auth = { authorization: `Bearer ${DESK_KEY}` };
    assert.equal((await call('/api/hub-inbox/password', { method: 'PUT', headers: auth })).status, 404);
    assert.equal((await call('/api/hub-inbox/state', { headers: auth })).status, 404);

    // Valid Bearer succeeds across overview, list, patch, and export
    const overview = await call('/api/hub-inbox/overview', { headers: auth });
    assert.equal(overview.status, 200);
    const msgs = await call('/api/hub-inbox/messages?filter=all', { headers: auth });
    assert.equal(msgs.status, 200);
    const patched = await call('/api/hub-inbox/messages/1', {
      method: 'PATCH',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({ approved: true, reply: 'Replied via hub-inbox' }),
    });
    assert.equal(patched.status, 200);
    const exp = await call('/api/hub-inbox/feedback/export?format=csv', { headers: auth });
    assert.equal(exp.status, 200);
  } finally {
    db.close();
  }
});
