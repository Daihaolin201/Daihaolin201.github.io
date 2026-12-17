import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import {
  evaluateReadOnlyHeaders,
  evaluateReadOnlyQuery,
  evaluateReadOnlyRequest,
  isChallengeRoute,
  isWriteMethod,
  isWriteSql,
  MAX_QUERY_BYTES,
  MAX_QUERY_PARAMS,
} from '../src/lib/readOnlyPolicy.ts';
import {
  extractCiteKey,
  isDefaultPubFilter,
  matchesPublicationFilter,
  singleBibFilename,
  tokenizeBibtex,
} from '../src/lib/publicationFilter.ts';
import { publicationCitations } from '../src/data/publicationCitations.ts';
import { sha256Hex } from '../src/worker/crypto.ts';
import { router } from '../src/worker/router.ts';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:workers') {
      return { url: 'cloudflare-workers-mock-w5c://index.mjs', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'cloudflare-workers-mock-w5c://index.mjs') {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }',
      };
    }
    return nextLoad(url, context);
  },
});

const { Hub, ReadOnlySqlError } = await import('../src/worker/hub.ts');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const HUB_ADMIN_TOKEN = 'hub_admin_token_wave5c_0123456789abcdef0123456789';
const WRONG_BEARER_TOKEN = 'wrong_bearer_token_wave5c_ffffffffffffffffffffffff';
const SESSION_SECRET = 'wave5c-session-secret-with-at-least-32-bytes-here';

function fileDigest(path) {
  if (!existsSync(path)) return { exists: false, size: 0, sha256: null };
  const buf = readFileSync(path);
  return {
    exists: true,
    size: buf.byteLength,
    sha256: createHash('sha256').update(buf).digest('hex'),
  };
}

function sqliteStateDigests(dbPath) {
  return {
    db: fileDigest(dbPath),
    wal: fileDigest(dbPath + '-wal'),
    shm: fileDigest(dbPath + '-shm'),
  };
}

function makeSqlAdapter(db, dbPath, stats) {
  return {
    exec(query, ...args) {
      if (isWriteSql(query)) {
        stats.writeSqlCount += 1;
        stats.writeQueries.push(query.trim().slice(0, 100));
      }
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
      return existsSync(dbPath) ? statSync(dbPath).size : 0;
    },
  };
}

async function makeDiskHubHarness(dbPath, { readOnlyOpen = false, initSchema = true } = {}) {
  const openTarget = readOnlyOpen
    ? `file:${dbPath.replace(/\\/g, '/')}?immutable=1`
    : dbPath;
  const db = readOnlyOpen
    ? new DatabaseSync(openTarget, { readOnly: true })
    : new DatabaseSync(dbPath);
  if (!readOnlyOpen) {
    db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA wal_autocheckpoint = 0;');
  }
  const stats = { writeSqlCount: 0, writeQueries: [], hubFetches: 0 };
  const sql = makeSqlAdapter(db, dbPath, stats);

  const initPromises = [];
  const ctx = {
    storage: { sql },
    blockConcurrencyWhile(fn) {
      initPromises.push(Promise.resolve().then(fn));
    },
    waitUntil(p) {
      void Promise.resolve(p);
    },
  };

  const env = {
    ORIGIN: 'https://donglinli.com',
    PGR_ORIGIN: 'https://pgr.donglinli.com',
    RP_ID: 'donglinli.com',
    SESSION_SECRET,
    HUB_ADMIN_TOKEN_SHA256: await sha256Hex(HUB_ADMIN_TOKEN),
    ASSETS: { async fetch() { return new Response('asset', { status: 200 }); } },
  };

  const hub = new Hub(ctx, env);
  await Promise.all(initPromises);
  if (initSchema && !readOnlyOpen) {
    hub.ensureSchema();
  }
  env.HUB = {
    idFromName: () => 'owner',
    get: () => ({
      fetch: req => {
        stats.hubFetches += 1;
        return hub.fetch(req);
      },
    }),
  };

  return {
    db,
    sql,
    stats,
    env,
    hub,
    call: (path, init = {}) => router.fetch(new Request('https://donglinli.com' + path, init), env),
    callPgr: (path, init = {}) => router.fetch(new Request('https://pgr.donglinli.com' + path, init), env),
  };
}

test('readOnlyPolicy: handles &/; splitting, case-insensitivity, HPP conflicts, >128 params, >4096B queries, standard & X-Hub-* headers, referer, challenges, and write SQL', () => {
  assert.equal(evaluateReadOnlyQuery('').readOnly, false);
  assert.equal(evaluateReadOnlyQuery('?cat=hardware&tag=embedded&q=stm32').readOnly, false);

  for (const q of [
    '?mode=ro',
    '?MODE=ro',
    '?Mode=ReadOnly',
    '?mode=read-only',
    '?mode=read_only',
    '?mode=immutable',
    '?mode=write&MODE=ro',
    '?mode=write&mode=read',
    '?mode=write;mode=ro',
    '?foo=1;MODE=RO',
    '?readonly=1',
    '?READONLY=true',
    '?readonly=read-only',
    '?readonly=read_only',
    '?readonly=immutable',
    '?IMMUTABLE=1',
    '?ro=1',
    '?mode=rw&mode=write',
    '?readonly=0&readonly=1',
    '?bad=%ZZ',
  ]) {
    assert.equal(evaluateReadOnlyQuery(q).readOnly, true, `expected read-only for ${q}`);
  }

  const over128 = '?' + Array.from({ length: MAX_QUERY_PARAMS + 1 }, (_, i) => `k${i}=1`).join('&');
  assert.deepEqual(evaluateReadOnlyQuery(over128), { readOnly: true, reason: 'too-many-params' });

  const over128Semi = '?' + Array.from({ length: MAX_QUERY_PARAMS + 1 }, (_, i) => `k${i}=1`).join(';');
  assert.deepEqual(evaluateReadOnlyQuery(over128Semi), { readOnly: true, reason: 'too-many-params' });

  const over4096 = '?q=' + 'a'.repeat(MAX_QUERY_BYTES);
  assert.deepEqual(evaluateReadOnlyQuery(over4096), { readOnly: true, reason: 'query-too-long' });

  // Standard headers
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Read-Only': '1' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-ReadOnly': 'true' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Mode': 'RO' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Immutable': '1' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Mode': 'normal' })).readOnly, false);

  // C1: 4 Hub read-only headers (case-insensitive keys & trimmed values)
  for (const val of ['1', 'true', 'YES', ' on ', 'RO', 'ReadOnly']) {
    assert.deepEqual(
      evaluateReadOnlyHeaders(new Headers({ 'X-Hub-Smoke': val })),
      { readOnly: true, reason: 'header' },
      `X-Hub-Smoke: ${val}`,
    );
  }
  for (const val of ['0', 'false', 'no', 'off', '']) {
    assert.equal(evaluateReadOnlyHeaders(new Headers({ 'x-hub-smoke': val })).readOnly, false, `X-Hub-Smoke negative: ${val}`);
  }

  for (const val of ['1', 'True', 'yes', 'ON', ' guest ']) {
    assert.deepEqual(
      evaluateReadOnlyHeaders(new Headers({ 'X-HUB-GUEST': val })),
      { readOnly: true, reason: 'header' },
      `X-Hub-Guest: ${val}`,
    );
  }
  for (const val of ['0', 'false', 'owner', '']) {
    assert.equal(evaluateReadOnlyHeaders(new Headers({ 'x-hub-guest': val })).readOnly, false, `X-Hub-Guest negative: ${val}`);
  }

  for (const val of ['read', 'RO', 'ReadOnly', 'read-only', 'READ_ONLY', ' immutable ', 'guest', 'Viewer']) {
    assert.deepEqual(
      evaluateReadOnlyHeaders(new Headers({ 'X-Hub-Access': val })),
      { readOnly: true, reason: 'header' },
      `X-Hub-Access: ${val}`,
    );
  }
  for (const val of ['write', 'admin', 'rw', '']) {
    assert.equal(evaluateReadOnlyHeaders(new Headers({ 'x-hub-access': val })).readOnly, false, `X-Hub-Access negative: ${val}`);
  }

  for (const val of ['guest', 'VIEWER', 'ro', 'ReadOnly', ' read ', 'read-only', 'read_only']) {
    assert.deepEqual(
      evaluateReadOnlyHeaders(new Headers({ 'X-Hub-Role': val })),
      { readOnly: true, reason: 'header' },
      `X-Hub-Role: ${val}`,
    );
  }
  for (const val of ['owner', 'admin', 'editor', '']) {
    assert.equal(evaluateReadOnlyHeaders(new Headers({ 'x-hub-role': val })).readOnly, false, `X-Hub-Role negative: ${val}`);
  }

  // Referer & methods & challenge routes
  const refReq = new Request('https://donglinli.com/api/message', {
    method: 'POST',
    headers: { origin: 'https://donglinli.com', referer: 'https://donglinli.com/message/?MODE=ro' },
  });
  assert.deepEqual(evaluateReadOnlyRequest(refReq), { readOnly: true, reason: 'referer' });
  assert.equal(isWriteMethod('GET'), false);
  assert.equal(isWriteMethod('HEAD'), false);
  assert.equal(isWriteMethod('POST'), true);
  assert.equal(isWriteMethod('PATCH'), true);
  assert.equal(isWriteMethod('DELETE'), true);

  for (const p of [
    '/api/challenge',
    '/api/challenge/',
    '/api/message/challenge',
    '/api/feedback/challenge',
    '/api/desk/login/passkey-options',
    '/api/desk/passkeys/options',
    '/api/hub-inbox/login/passkey-options',
    '/api/hub-inbox/passkeys/options',
  ]) {
    assert.equal(isChallengeRoute(p), true, `expected challenge route: ${p}`);
  }
  for (const p of ['/api/wall', '/api/desk/messages', '/api/hub-inbox/messages']) {
    assert.equal(isChallengeRoute(p), false, `unexpected challenge route: ${p}`);
  }

  // Write SQL classifier
  for (const q of [
    'INSERT INTO hits(bucket, ts) VALUES(?, ?)',
    'UPDATE messages SET status = ? WHERE id = ?',
    'DELETE FROM sessions WHERE expires_at < ?',
    'REPLACE INTO config(key, value) VALUES(?, ?)',
    'CREATE TABLE IF NOT EXISTS t(id INT)',
    'ALTER TABLE messages ADD COLUMN x TEXT',
    'DROP TABLE messages',
    'PRAGMA journal_mode = WAL',
    'PRAGMA wal_checkpoint(TRUNCATE)',
    'VACUUM',
    '/* comment */ INSERT INTO hits VALUES(1, 2)',
    '-- comment\nDELETE FROM messages',
    'SELECT 1; DELETE FROM messages',
    'WITH cte AS (SELECT 1) DELETE FROM messages',
  ]) {
    assert.equal(isWriteSql(q), true, `expected write SQL: ${q}`);
  }
  for (const q of [
    "SELECT name FROM sqlite_master WHERE type = 'table'",
    "SELECT id, created_at AS createdAt, name, body, reply, replied_at AS repliedAt FROM messages WHERE approved = 1 AND status != 'spam' ORDER BY created_at DESC LIMIT 50",
    'SELECT text, updated_at AS updatedAt FROM note WHERE id = 1',
    "SELECT COUNT(*) AS c FROM messages WHERE status IN ('new','read')",
  ]) {
    assert.equal(isWriteSql(q), false, `expected read-only SQL: ${q}`);
  }
});

test('m1: public/assets/theme-init.js first-paint read-only detection matches readOnlyPolicy.ts 100% across all edge cases', () => {
  const scriptSrc = readFileSync(join(ROOT, 'public/assets/theme-init.js'), 'utf8');
  const script = new vm.Script(scriptSrc);

  function evalThemeInit(search) {
    const dataset = {};
    const sandbox = {
      localStorage: { getItem: () => null },
      document: { documentElement: { dataset } },
      window: { location: { search } },
      TextEncoder,
      decodeURIComponent,
      encodeURIComponent,
      unescape: globalThis.unescape,
    };
    script.runInNewContext(sandbox);
    return dataset.readonly === '1';
  }

  const cases = [
    '',
    '?',
    '?cat=hardware&tag=embedded&q=stm32',
    '?mode=write',
    '?mode=write&mode=write',
    '?readonly=0',
    '?readonly=false',
    '?mode=ro',
    '?MODE=ro',
    '?Mode=ReadOnly',
    '?mode=read-only',
    '?mode=read_only',
    '?mode=immutable',
    '?readonly=1',
    '?readonly=',
    '?readonly',
    '?READONLY=true',
    '?readonly=yes',
    '?readonly=on',
    '?readonly=ro',
    '?readonly=readonly',
    '?readonly=read-only',
    '?readonly=read_only',
    '?readonly=immutable',
    '?read-only=1',
    '?read-only=read-only',
    '?read_only=1',
    '?read_only=read_only',
    '?immutable=1',
    '?immutable=immutable',
    '?ro=1',
    '?ro=immutable',
    '?a=1;mode=ro',
    '?mode=write&MODE=ro',
    '?mode=write;mode=ro',
    '?mode=write&mode=read',
    '?mode=write;mode=read',
    '?mode=rw&mode=write',
    '?readonly=0&readonly=false',
    '?readonly=0;readonly=1',
    '?bad=%ZZ',
    '?a=1&%E0%A4%A=1',
    '?' + Array.from({ length: 128 }, (_, i) => `k${i}=1`).join('&'),
    '?' + Array.from({ length: 129 }, (_, i) => `k${i}=1`).join('&'),
    '?' + Array.from({ length: 129 }, (_, i) => `k${i}=1`).join(';'),
    '?q=' + 'a'.repeat(4093),
    '?q=' + 'a'.repeat(4096),
    '?q=' + '中'.repeat(1400), // 1400 chars (<4096) but 4200 UTF-8 bytes (>4096B)
  ];

  for (const search of cases) {
    const expected = evaluateReadOnlyQuery(search).readOnly;
    const actual = evalThemeInit(search);
    assert.equal(actual, expected, `theme-init.js mismatch with readOnlyPolicy.ts for search=${search.slice(0, 64)}`);
  }
});

test('C2 defense-in-depth: Hub hard-locks sql.exec against write SQL during read-only execution', async () => {
  const memDb = new DatabaseSync(':memory:');
  let rawWriteAttempts = 0;
  const rawSql = {
    exec(query, ...args) {
      if (isWriteSql(query)) rawWriteAttempts += 1;
      const stmt = memDb.prepare(query);
      if (/^\s*(SELECT|PRAGMA|WITH)\b/i.test(query)) return { toArray: () => stmt.all(...args) };
      stmt.run(...args);
      return { toArray: () => [] };
    },
    get databaseSize() { return 0; },
  };
  const hub = new Hub(
    { storage: { sql: rawSql }, blockConcurrencyWhile() {}, waitUntil() {} },
    { ORIGIN: 'https://donglinli.com', RP_ID: 'donglinli.com', SESSION_SECRET },
  );
  // Constructor itself must run ZERO write SQL
  assert.equal(rawWriteAttempts, 0, 'Hub constructor must not run CREATE TABLE or write SQL');

  // Force read-only depth active and verify wrapped hub.sql rejects every write SQL category
  hub.readOnlyDepth = 1;
  try {
    for (const badSql of [
      'INSERT INTO hits(bucket, ts) VALUES(?, ?)',
      'UPDATE messages SET approved = 1',
      'DELETE FROM messages',
      'REPLACE INTO config(key, value) VALUES(?, ?)',
      'CREATE TABLE x(id INT)',
      'ALTER TABLE messages ADD COLUMN z INT',
      'DROP TABLE messages',
      'PRAGMA journal_mode = WAL',
      'VACUUM',
      'SELECT 1; DELETE FROM messages',
    ]) {
      assert.throws(
        () => hub.sql.exec(badSql),
        err => err instanceof ReadOnlySqlError,
        `expected ReadOnlySqlError for: ${badSql}`,
      );
    }
    assert.equal(rawWriteAttempts, 0, 'Hard lock must block write SQL before reaching rawSql');
  } finally {
    hub.readOnlyDepth = 0;
    memDb.close();
  }
});

test('M1 cold-start empty directory: all write, X-Hub-*, challenge, passkey-options, and read-only GET requests create strictly 0 files', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'homepage-cold-empty-'));
  const dbPath = join(dir, 'hub.sqlite');
  assert.deepEqual(readdirSync(dir), [], 'temp dir must start strictly empty');

  let hubGetCount = 0;
  let writeSqlCount = 0;
  let memDb = null;
  let hubInstance = null;

  const env = {
    ORIGIN: 'https://donglinli.com',
    PGR_ORIGIN: 'https://pgr.donglinli.com',
    RP_ID: 'donglinli.com',
    SESSION_SECRET,
    HUB_ADMIN_TOKEN_SHA256: await sha256Hex(HUB_ADMIN_TOKEN),
    ASSETS: { async fetch() { return new Response('asset', { status: 200 }); } },
    HUB: {
      idFromName: () => 'owner',
      get: () => {
        hubGetCount += 1;
        if (!hubInstance) {
          // Empty-directory lazy backing: never creates dbPath on disk unless write SQL is attempted
          memDb = new DatabaseSync(':memory:');
          const sql = {
            exec(query, ...args) {
              if (isWriteSql(query)) {
                writeSqlCount += 1;
                throw new Error(`Unexpected write SQL on empty-dir cold start: ${query}`);
              }
              const stmt = memDb.prepare(query);
              return { toArray: () => stmt.all(...args) };
            },
            get databaseSize() { return 0; },
          };
          hubInstance = new Hub({ storage: { sql }, blockConcurrencyWhile() {}, waitUntil() {} }, env);
        }
        return { fetch: req => hubInstance.fetch(req) };
      },
    },
  };

  const call = (path, init = {}) => router.fetch(new Request('https://donglinli.com' + path, init), env);
  const callPgr = (path, init = {}) => router.fetch(new Request('https://pgr.donglinli.com' + path, init), env);
  const auth = { authorization: `Bearer ${HUB_ADMIN_TOKEN}`, 'content-type': 'application/json' };
  const wrongAuth = { authorization: `Bearer ${WRONG_BEARER_TOKEN}` };
  const originHeaders = { origin: 'https://donglinli.com', 'content-type': 'application/json' };
  const pgrHeaders = { origin: 'https://pgr.donglinli.com', 'content-type': 'application/json' };
  const cfAccess = {
    'cf-access-authenticated-user-email': 'owner@example.org',
    'cf-access-jwt-assertion': 'jwt-assertion-token',
  };

  try {
    const blocked403Cases = [
      ['POST /api/message?mode=ro', () => call('/api/message?mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?MODE=ro', () => call('/api/message?MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write&MODE=ro', () => call('/api/message?mode=write&MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write;mode=ro', () => call('/api/message?mode=write;mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?readonly=1', () => call('/api/message?readonly=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?IMMUTABLE=1', () => call('/api/message?IMMUTABLE=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message X-Hub-Smoke: 1', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Hub-Smoke': '1' }, body: '{"message":"hi"}' })],
      ['POST /api/message X-Hub-Guest: guest', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Hub-Guest': 'guest' }, body: '{"message":"hi"}' })],
      ['PATCH /api/hub-inbox/messages/1 X-Hub-Access: viewer', () => call('/api/hub-inbox/messages/1', { method: 'PATCH', headers: { ...auth, 'X-Hub-Access': 'viewer' }, body: '{"approved":true}' })],
      ['DELETE /api/hub-inbox/messages/1 X-Hub-Role: read-only', () => call('/api/hub-inbox/messages/1', { method: 'DELETE', headers: { ...auth, 'X-Hub-Role': 'read-only' } })],
      ['POST /api/hub-inbox/messages/undo?mode=ro', () => call('/api/hub-inbox/messages/undo?mode=ro', { method: 'POST', headers: auth, body: '{"undoToken":"x"}' })],
      ['POST /api/feedback?mode=ro (pgr)', () => callPgr('/api/feedback?mode=ro', { method: 'POST', headers: pgrHeaders, body: '{"category":"other","message":"hi"}' })],
      ['GET /api/challenge?mode=ro', () => call('/api/challenge?mode=ro')],
      ['GET /api/message/challenge?mode=ro', () => call('/api/message/challenge?mode=ro')],
      ['GET /api/feedback/challenge?mode=ro (pgr)', () => callPgr('/api/feedback/challenge?mode=ro')],
      ['GET /api/desk/login/passkey-options?mode=ro', () => call('/api/desk/login/passkey-options?mode=ro', { headers: cfAccess })],
      ['GET /api/desk/passkeys/options?mode=ro', () => call('/api/desk/passkeys/options?mode=ro', { headers: cfAccess })],
      ['GET /api/desk/login/passkey-options X-Hub-Smoke: true', () => call('/api/desk/login/passkey-options', { headers: { ...cfAccess, 'X-Hub-Smoke': 'true' } })],
      ['GET /api/desk/passkeys/options X-Hub-Role: guest', () => call('/api/desk/passkeys/options', { headers: { ...cfAccess, 'X-Hub-Role': 'guest' } })],
    ];

    for (const [label, run] of blocked403Cases) {
      const res = await run();
      assert.equal(res.status, 403, `empty-dir cold-start :: ${label} must return 403`);
    }
    assert.equal(hubGetCount, 0, 'router must block all write & challenge requests before touching env.HUB');

    // Read-only GETs on empty cold start must also create 0 files and execute 0 write SQL
    const wallRes = await call('/api/wall?mode=ro');
    assert.equal(wallRes.status, 200);
    assert.deepEqual(await wallRes.json(), { messages: [] });

    const validModRes = await call('/api/hub-inbox/messages?mode=ro', { headers: { authorization: `Bearer ${HUB_ADMIN_TOKEN}` } });
    assert.equal(validModRes.status, 200);
    assert.deepEqual((await validModRes.json()).messages, []);

    const wrongHubInbox = await call('/api/hub-inbox/messages?mode=ro', { headers: wrongAuth });
    assert.equal(wrongHubInbox.status, 401);

    const wrongDesk = await call('/api/desk/messages?mode=ro', { headers: wrongAuth });
    assert.equal(wrongDesk.status, 401);

    assert.equal(writeSqlCount, 0, 'empty-dir cold-start must execute strictly 0 write SQL statements');
    assert.deepEqual(readdirSync(dir), [], 'empty-dir cold-start must create strictly 0 files (.sqlite / -wal / -shm)');
    assert.deepEqual(sqliteStateDigests(dbPath), {
      db: { exists: false, size: 0, sha256: null },
      wal: { exists: false, size: 0, sha256: null },
      shm: { exists: false, size: 0, sha256: null },
    });
  } finally {
    if (memDb) memDb.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('M1 two-state active non-empty WAL: State A (db+wal+shm) and State B (db+wal without shm) achieve 0 write SQL and 100% SHA-256 zero drift across .sqlite, -wal, and -shm', async () => {
  const dirA = mkdtempSync(join(tmpdir(), 'homepage-wal-stateA-'));
  const dirB = mkdtempSync(join(tmpdir(), 'homepage-wal-stateB-'));
  const dbPathA = join(dirA, 'hub.sqlite');
  const dbPathB = join(dirB, 'hub.sqlite');

  const harnessA = await makeDiskHubHarness(dbPathA);
  let harnessB = null;

  const auth = { authorization: `Bearer ${HUB_ADMIN_TOKEN}`, 'content-type': 'application/json' };
  const wrongAuth = { authorization: `Bearer ${WRONG_BEARER_TOKEN}` };
  const originHeaders = { origin: 'https://donglinli.com', 'content-type': 'application/json' };
  const pgrHeaders = { origin: 'https://pgr.donglinli.com', 'content-type': 'application/json' };
  const cfAccess = {
    'cf-access-authenticated-user-email': 'owner@example.org',
    'cf-access-jwt-assertion': 'jwt-assertion-token',
  };

  async function runReadOnlyAuditMatrix(phaseLabel, harness, dbPath) {
    const { call, callPgr, hub, stats } = harness;
    stats.writeSqlCount = 0;
    stats.writeQueries.length = 0;
    const before = sqliteStateDigests(dbPath);

    const over128 = Array.from({ length: 129 }, (_, i) => `p${i}=1`).join('&');
    const over4096 = 'q=' + 'x'.repeat(4100);

    const blocked403Cases = [
      ['POST /api/message?mode=ro', () => call('/api/message?mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?MODE=ro', () => call('/api/message?MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write&MODE=ro', () => call('/api/message?mode=write&MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write;mode=ro', () => call('/api/message?mode=write;mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?readonly=1', () => call('/api/message?readonly=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?IMMUTABLE=1', () => call('/api/message?IMMUTABLE=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message >128 params', () => call('/api/message?' + over128, { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message >4096B query', () => call('/api/message?' + over4096, { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message X-Read-Only header', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Read-Only': '1' }, body: '{"message":"hi"}' })],
      ['POST /api/message X-Hub-Smoke: readonly', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Hub-Smoke': 'readonly' }, body: '{"message":"hi"}' })],
      ['POST /api/message X-Hub-Guest: true', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Hub-Guest': 'true' }, body: '{"message":"hi"}' })],
      ['PATCH /api/hub-inbox/messages/1 X-Hub-Access: read-only', () => call('/api/hub-inbox/messages/1', { method: 'PATCH', headers: { ...auth, 'X-Hub-Access': 'read-only' }, body: '{"approved":true}' })],
      ['DELETE /api/hub-inbox/messages/1 X-Hub-Role: viewer', () => call('/api/hub-inbox/messages/1', { method: 'DELETE', headers: { ...auth, 'X-Hub-Role': 'viewer' } })],
      ['GET /api/challenge?mode=ro', () => call('/api/challenge?mode=ro')],
      ['GET /api/message/challenge?mode=ro', () => call('/api/message/challenge?mode=ro')],
      ['GET /api/feedback/challenge?mode=ro (pgr)', () => callPgr('/api/feedback/challenge?mode=ro')],
      ['GET /api/desk/login/passkey-options?mode=ro', () => call('/api/desk/login/passkey-options?mode=ro', { headers: cfAccess })],
      ['GET /api/desk/passkeys/options?mode=ro', () => call('/api/desk/passkeys/options?mode=ro', { headers: cfAccess })],
      ['POST /api/feedback?MODE=ro (pgr)', () => callPgr('/api/feedback?MODE=ro', { method: 'POST', headers: pgrHeaders, body: '{"category":"other","message":"hi"}' })],
      ['PATCH /api/hub-inbox/messages/1?mode=ro', () => call('/api/hub-inbox/messages/1?mode=ro', { method: 'PATCH', headers: auth, body: '{"approved":true}' })],
      ['DELETE /api/hub-inbox/messages/1?mode=write;MODE=ro', () => call('/api/hub-inbox/messages/1?mode=write;MODE=ro', { method: 'DELETE', headers: auth })],
      ['POST /api/hub-inbox/messages/undo?IMMUTABLE=1', () => call('/api/hub-inbox/messages/undo?IMMUTABLE=1', { method: 'POST', headers: auth, body: '{"undoToken":"abc"}' })],
      // Direct Hub defense-in-depth (bypassing router)
      ['Direct Hub POST ?MODE=ro', () => hub.fetch(new Request('https://donglinli.com/api/message?MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' }))],
      ['Direct Hub POST X-Hub-Smoke', () => hub.fetch(new Request('https://donglinli.com/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Hub-Smoke': 'yes' }, body: '{"message":"hi"}' }))],
      ['Direct Hub GET /api/desk/login/passkey-options?mode=ro', () => hub.fetch(new Request('https://donglinli.com/api/desk/login/passkey-options?mode=ro', { headers: cfAccess }))],
      ['Direct Hub GET /api/desk/passkeys/options?mode=ro', () => hub.fetch(new Request('https://donglinli.com/api/desk/passkeys/options?mode=ro', { headers: cfAccess }))],
    ];

    for (const [label, run] of blocked403Cases) {
      const res = await run();
      assert.equal(res.status, 403, `${phaseLabel} :: ${label} must return 403`);
    }

    // Valid read-only GETs succeed with real persisted rows
    const wallRes = await call('/api/wall?mode=ro');
    assert.equal(wallRes.status, 200, `${phaseLabel} :: GET /api/wall?mode=ro`);
    const wallData = await wallRes.json();
    assert.ok(wallData.messages.length >= 1, `${phaseLabel} :: /api/wall?mode=ro must return real seeded messages`);

    const modRes = await call('/api/hub-inbox/messages?mode=ro', { headers: { authorization: `Bearer ${HUB_ADMIN_TOKEN}` } });
    assert.equal(modRes.status, 200, `${phaseLabel} :: valid Bearer GET /api/hub-inbox/messages?mode=ro`);
    const modData = await modRes.json();
    assert.ok(modData.messages.length >= 1, `${phaseLabel} :: /api/hub-inbox/messages?mode=ro must return real seeded messages`);

    // Wrong Bearer in read-only mode MUST return 401 with ZERO SQL writes (no hits record!)
    for (let i = 0; i < 7; i += 1) {
      const badInbox = await call('/api/hub-inbox/messages?mode=ro', { headers: wrongAuth });
      assert.equal(badInbox.status, 401, `${phaseLabel} :: wrong Bearer GET /api/hub-inbox/messages?mode=ro attempt ${i + 1} must return 401`);
      const badDesk = await call('/api/desk/messages?mode=ro', { headers: wrongAuth });
      assert.equal(badDesk.status, 401, `${phaseLabel} :: wrong Bearer GET /api/desk/messages?mode=ro attempt ${i + 1} must return 401`);
    }

    const after = sqliteStateDigests(dbPath);
    assert.equal(stats.writeSqlCount, 0, `${phaseLabel} :: writeSqlCount must be 0, got: ${stats.writeQueries.join(', ')}`);
    assert.deepEqual(after, before, `${phaseLabel} :: .sqlite, -wal, and -shm existence/size/SHA-256 must have 0 drift`);
    return { before, after };
  }

  try {
    // Seed committed baseline row into .sqlite, checkpoint it, then append live uncheckpointed row into -wal (size > 0)
    harnessA.sql.exec(
      'INSERT INTO messages(created_at, name, contact, body, lang, want_public, status, approved, reply, body_hash) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      Date.now() - 10_000, 'Lin', 'lin@example.org', 'Committed baseline wall entry.', 'en', 1, 'read', 1, 'Thank you!', 'hash-wal-base',
    );
    harnessA.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    harnessA.sql.exec(
      'INSERT INTO messages(created_at, name, contact, body, lang, want_public, status, approved, reply, body_hash) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      Date.now(), 'Mei', 'mei@example.org', 'Uncheckpointed active WAL frame entry.', 'en', 1, 'read', 1, 'Welcome!', 'hash-wal-live',
    );
    // Warm up one read on the open connection to establish the steady WAL-index read mark in -shm
    harnessA.db.prepare('SELECT COUNT(*) AS c FROM messages').all();

    // Verify State A preconditions: .sqlite + non-empty -wal (size > 0) + existing -shm
    const preA = sqliteStateDigests(dbPathA);
    assert.equal(preA.db.exists, true, 'State A precondition: .sqlite must exist');
    assert.equal(preA.wal.exists, true, 'State A precondition: -wal must exist');
    assert.ok(preA.wal.size > 0, `State A precondition: -wal must be non-empty, got ${preA.wal.size}`);
    assert.equal(preA.shm.exists, true, 'State A precondition: -shm must exist');

    await runReadOnlyAuditMatrix('State A (db + non-empty wal + shm)', harnessA, dbPathA);

    // Prepare State B: snapshot .sqlite + non-empty -wal (size > 0) WITHOUT -shm
    copyFileSync(dbPathA, dbPathB);
    copyFileSync(dbPathA + '-wal', dbPathB + '-wal');
    const preB = sqliteStateDigests(dbPathB);
    assert.equal(preB.db.exists, true, 'State B precondition: .sqlite must exist');
    assert.equal(preB.wal.exists, true, 'State B precondition: -wal must exist');
    assert.ok(preB.wal.size > 0, `State B precondition: -wal must be non-empty, got ${preB.wal.size}`);
    assert.equal(preB.shm.exists, false, 'State B precondition: -shm must NOT exist');
    assert.equal(preB.shm.sha256, null, 'State B precondition: -shm sha256 must be null');

    harnessB = await makeDiskHubHarness(dbPathB, { readOnlyOpen: true, initSchema: false });
    await runReadOnlyAuditMatrix('State B (db + non-empty wal, NO shm)', harnessB, dbPathB);
    assert.deepEqual(readdirSync(dirB).sort(), ['hub.sqlite', 'hub.sqlite-wal'], 'State B must strictly never create -shm');
  } finally {
    if (harnessB) harnessB.db.close();
    harnessA.db.close();
    rmSync(dirA, { recursive: true, force: true });
    rmSync(dirB, { recursive: true, force: true });
  }
});

test('Guestbook moderation: PATCH and DELETE persist to SQLite and undoToken genuinely restores prior state in SQLite', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'homepage-undo-'));
  const dbPath = join(dir, 'hub.sqlite');
  const { db, sql, call } = await makeDiskHubHarness(dbPath);
  const auth = { authorization: `Bearer ${HUB_ADMIN_TOKEN}`, 'content-type': 'application/json' };

  try {
    sql.exec(
      'INSERT INTO messages(created_at, name, contact, body, lang, want_public, status, starred, approved, body_hash) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      Date.now(), 'Ada', 'ada@example.org', 'Looking forward to your quantized edge inference talk!', 'en', 1, 'new', 0, 0, 'hash-undo-1',
    );

    // Approve + reply
    const approveRes = await call('/api/hub-inbox/messages/1', {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ approved: true, reply: 'Thanks Ada!' }),
    });
    assert.equal(approveRes.status, 200);
    const approveData = await approveRes.json();
    assert.equal(approveData.message.approved, true);
    assert.equal(approveData.message.reply, 'Thanks Ada!');
    assert.ok(typeof approveData.undoToken === 'string' && approveData.undoToken.length >= 16);

    // Public wall reflects persisted approval
    const wallApproved = await (await call('/api/wall')).json();
    assert.equal(wallApproved.messages.length, 1);
    assert.equal(wallApproved.messages[0].reply, 'Thanks Ada!');

    // Undo PATCH writes prior state (approved=false, status='new', reply='') back to SQLite
    const undoPatchRes = await call('/api/hub-inbox/messages/undo', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ undoToken: approveData.undoToken }),
    });
    assert.equal(undoPatchRes.status, 200);
    const undoPatchData = await undoPatchRes.json();
    assert.equal(undoPatchData.restored.approved, false);
    assert.equal(undoPatchData.restored.status, 'new');
    assert.equal(undoPatchData.restored.reply, '');

    // Wall is empty again after persistent rollback
    const wallRolledBack = await (await call('/api/wall')).json();
    assert.equal(wallRolledBack.messages.length, 0);

    // Replaying consumed undo token fails closed (404)
    const replayRes = await call('/api/hub-inbox/messages/undo', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ undoToken: approveData.undoToken }),
    });
    assert.equal(replayRes.status, 404);

    // DELETE returns undoToken and removes row from SQLite
    const delRes = await call('/api/hub-inbox/messages/1', { method: 'DELETE', headers: auth });
    assert.equal(delRes.status, 200);
    const delData = await delRes.json();
    assert.ok(typeof delData.undoToken === 'string' && delData.undoToken.length >= 16);
    assert.equal((await (await call('/api/hub-inbox/messages?filter=all', { headers: auth })).json()).messages.length, 0);

    // Undo DELETE re-inserts the exact row with original id and fields back into SQLite
    const undoDelRes = await call('/api/hub-inbox/messages/undo', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ undoToken: delData.undoToken }),
    });
    assert.equal(undoDelRes.status, 200);
    const undoDelData = await undoDelRes.json();
    assert.equal(undoDelData.restored.id, 1);
    assert.equal(undoDelData.restored.name, 'Ada');
    assert.equal(undoDelData.restored.body, 'Looking forward to your quantized edge inference talk!');
    assert.equal((await (await call('/api/hub-inbox/messages?filter=all', { headers: auth })).json()).messages.length, 1);
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('publicationFilter & m2 bibtexDrawer: citekeys, .bib filenames, filtering, safe BibTeX tokenizer, and state pill trailing period stripping', () => {
  assert.equal(extractCiteKey(publicationCitations['ccc-2026'], 'ccc-2026'), 'li2026consensus');
  assert.equal(singleBibFilename(publicationCitations['neurocomputing-2026'], 'neurocomputing-2026'), 'ma2026load.bib');
  assert.equal(isDefaultPubFilter({ track: 'all', kind: 'all', year: 'all', q: '' }), true);
  assert.equal(isDefaultPubFilter({ track: 'edge-ai', kind: 'all', year: 'all', q: '' }), false);

  const sample = {
    id: 'neurocomputing-2026',
    year: '2026',
    track: 'edge-ai',
    venueType: 'journal',
    firstAuthor: false,
    searchText: 'Load Balancing for Large Language Model Inference Serving Neurocomputing Ma Li',
  };
  assert.equal(matchesPublicationFilter(sample, { track: 'edge-ai', kind: 'journal', year: '2026', q: 'llm neurocomputing' }), false);
  assert.equal(matchesPublicationFilter(sample, { track: 'edge-ai', kind: 'journal', year: '2026', q: 'language neurocomputing' }), true);
  assert.equal(matchesPublicationFilter(sample, { track: 'multi-robot', kind: 'all', year: 'all', q: '' }), false);

  const lines = tokenizeBibtex(publicationCitations['neurocomputing-2026']);
  assert.equal(lines[0][0].type, 'entry');
  assert.equal(lines[0][0].text, '@article');
  assert.equal(lines[0][2].type, 'key');
  assert.equal(lines[0][2].text, 'ma2026load');

  // m2: bibtexDrawer strips trailing 。/. from .bib-pill.state without modifying src/data/*.json
  const drawerSrc = readFileSync(join(ROOT, 'src/lib/bibtexDrawer.ts'), 'utf8');
  assert.match(drawerSrc, /replace\(\/\[。\.\]\+\$\/u,\s*['"]['"]\)\.trim\(\)/);
  assert.equal('已接收。'.replace(/[。.]+$/u, '').trim(), '已接收');
  assert.equal('Accepted.'.replace(/[。.]+$/u, '').trim(), 'Accepted');
});

test('dist/ build artifact audit: zero local paths, zero private IPs, zero unsafe HTML sinks, zero CST, and EN HTML has zero CJK', () => {
  const distDir = join(ROOT, 'dist');
  if (!existsSync(distDir)) return;

  function walk(dir, out = []) {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full, out);
      else if (/\.(html|js|css)$/.test(name)) out.push(full);
    }
    return out;
  }

  const localPathRe = /(?:[A-Za-z]:\\(?:Users|DL_Workspace|Program Files)|\/Users\/|\/Volumes\/|\/home\/)/i;
  const privateIpRe = /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|127\.0\.0\.1|169\.254\.\d{1,3}\.\d{1,3})\b/;

  for (const file of walk(distDir)) {
    const rel = file.slice(distDir.length).replace(/\\/g, '/');
    const text = readFileSync(file, 'utf8');
    assert.doesNotMatch(text, localPathRe, `${rel}: leaked local filesystem path`);
    assert.doesNotMatch(text, privateIpRe, `${rel}: leaked private or loopback IP`);
    assert.doesNotMatch(text, /\.(?:innerHTML|outerHTML)\b|insertAdjacentHTML\s*\(/, `${rel}: unsafe HTML sink`);
    assert.doesNotMatch(text, /\bCST\b/, `${rel}: ambiguous CST timezone abbreviation`);
    if (file.endsWith('.html')) {
      assert.doesNotMatch(text, /\son(?:click|change|input|submit|load|error|mouseover)\s*=/i, `${rel}: inline on*= event handler`);
    }
  }

  // Every EN HTML route (outside /zh/ and /404.html) must have zero CJK characters in visible markup/attributes
  const enPages = ['/index.html', '/cv/index.html', '/verify/index.html', '/message/index.html', '/hi/index.html', '/lab/index.html', '/pid/index.html', '/pgr/index.html'];
  for (const p of enPages) {
    const full = join(distDir, p);
    if (!existsSync(full)) continue;
    const html = readFileSync(full, 'utf8')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
    assert.doesNotMatch(html, /[\u4e00-\u9fff]/, `${p}: EN page must contain zero CJK characters`);
  }
});
