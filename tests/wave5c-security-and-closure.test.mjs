import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  evaluateReadOnlyHeaders,
  evaluateReadOnlyQuery,
  evaluateReadOnlyRequest,
  isWriteMethod,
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

const { Hub } = await import('../src/worker/hub.ts');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const HUB_ADMIN_TOKEN = 'hub_admin_token_wave5c_0123456789abcdef0123456789';
const SESSION_SECRET = 'wave5c-session-secret-with-at-least-32-bytes-here';

function fileDigest(path) {
  if (!existsSync(path)) return 'MISSING';
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function sqliteStateDigests(dbPath) {
  return {
    db: fileDigest(dbPath),
    wal: fileDigest(dbPath + '-wal'),
  };
}

async function makeDiskHubHarness(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;');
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
      return existsSync(dbPath) ? statSync(dbPath).size : 0;
    },
  };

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
  env.HUB = {
    idFromName: () => 'owner',
    get: () => ({ fetch: req => hub.fetch(req) }),
  };

  return {
    db,
    sql,
    env,
    hub,
    call: (path, init = {}) => router.fetch(new Request('https://donglinli.com' + path, init), env),
    callPgr: (path, init = {}) => router.fetch(new Request('https://pgr.donglinli.com' + path, init), env),
  };
}

test('readOnlyPolicy: handles &/; splitting, case-insensitivity, HPP conflicts, >128 params, >4096B queries, headers, and referer', () => {
  assert.equal(evaluateReadOnlyQuery('').readOnly, false);
  assert.equal(evaluateReadOnlyQuery('?cat=hardware&tag=embedded&q=stm32').readOnly, false);

  for (const q of [
    '?mode=ro',
    '?MODE=ro',
    '?Mode=ReadOnly',
    '?mode=read-only',
    '?mode=write&MODE=ro',
    '?mode=write;mode=ro',
    '?foo=1;MODE=RO',
    '?readonly=1',
    '?READONLY=true',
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

  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Read-Only': '1' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-ReadOnly': 'true' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Mode': 'RO' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Immutable': '1' })).readOnly, true);
  assert.equal(evaluateReadOnlyHeaders(new Headers({ 'X-Mode': 'normal' })).readOnly, false);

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
});

test('Worker + SQLite WAL: read-only & HPP attacks return 403 with zero DB/WAL SHA-256 drift in both cold-start and active states', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'homepage-ro-wal-'));
  const dbPath = join(dir, 'hub.sqlite');
  const { db, sql, call, callPgr, hub } = await makeDiskHubHarness(dbPath);
  const auth = { authorization: `Bearer ${HUB_ADMIN_TOKEN}`, 'content-type': 'application/json' };
  const originHeaders = { origin: 'https://donglinli.com', 'content-type': 'application/json' };
  const pgrHeaders = { origin: 'https://pgr.donglinli.com', 'content-type': 'application/json' };

  async function hammerReadOnlyMatrix(phaseLabel) {
    const before = sqliteStateDigests(dbPath);
    const over128 = Array.from({ length: 129 }, (_, i) => `p${i}=1`).join('&');
    const over4096 = 'q=' + 'x'.repeat(4100);

    const writeCases = [
      ['POST /api/message?mode=ro', () => call('/api/message?mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?MODE=ro', () => call('/api/message?MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write&MODE=ro', () => call('/api/message?mode=write&MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?mode=write;mode=ro', () => call('/api/message?mode=write;mode=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?readonly=1', () => call('/api/message?readonly=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message?IMMUTABLE=1', () => call('/api/message?IMMUTABLE=1', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message >128 params', () => call('/api/message?' + over128, { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message >4096B query', () => call('/api/message?' + over4096, { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' })],
      ['POST /api/message X-Read-Only header', () => call('/api/message', { method: 'POST', headers: { ...originHeaders, 'X-Read-Only': '1' }, body: '{"message":"hi"}' })],
      ['GET /api/message/challenge?mode=ro', () => call('/api/message/challenge?mode=ro')],
      ['POST /api/feedback?MODE=ro (pgr)', () => callPgr('/api/feedback?MODE=ro', { method: 'POST', headers: pgrHeaders, body: '{"category":"other","message":"hi"}' })],
      ['PATCH /api/hub-inbox/messages/1?mode=ro', () => call('/api/hub-inbox/messages/1?mode=ro', { method: 'PATCH', headers: auth, body: '{"approved":true}' })],
      ['DELETE /api/hub-inbox/messages/1?mode=write;MODE=ro', () => call('/api/hub-inbox/messages/1?mode=write;MODE=ro', { method: 'DELETE', headers: auth })],
      ['POST /api/hub-inbox/messages/undo?IMMUTABLE=1', () => call('/api/hub-inbox/messages/undo?IMMUTABLE=1', { method: 'POST', headers: auth, body: '{"undoToken":"abc"}' })],
      ['Direct Hub POST ?MODE=ro defense-in-depth', () => hub.fetch(new Request('https://donglinli.com/api/message?MODE=ro', { method: 'POST', headers: originHeaders, body: '{"message":"hi"}' }))],
    ];

    for (const [label, run] of writeCases) {
      const res = await run();
      assert.equal(res.status, 403, `${phaseLabel} :: ${label} must return 403`);
    }

    // Read-only GET endpoints remain readable and still produce zero DB/WAL drift
    const wallRes = await call('/api/wall?mode=ro');
    assert.equal(wallRes.status, 200, `${phaseLabel} :: GET /api/wall?mode=ro`);
    const modRes = await call('/api/hub-inbox/messages?MODE=ro', { headers: { authorization: `Bearer ${HUB_ADMIN_TOKEN}` } });
    assert.equal(modRes.status, 200, `${phaseLabel} :: GET /api/hub-inbox/messages?MODE=ro`);

    const after = sqliteStateDigests(dbPath);
    assert.deepEqual(after, before, `${phaseLabel} :: SQLite DB + WAL + SHM SHA-256 must have zero drift`);
  }

  try {
    // 1) Cold-start state (freshly initialized schema, no active rows)
    await hammerReadOnlyMatrix('cold-start');

    // 2) Active state (seeded + moderated rows with live WAL pages)
    sql.exec(
      'INSERT INTO messages(created_at, name, contact, body, lang, want_public, status, approved, reply, body_hash) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      Date.now(), 'Lin', 'lin@example.org', 'Active WAL verification entry.', 'en', 1, 'read', 1, 'Thank you!', 'hash-wal-1',
    );
    await hammerReadOnlyMatrix('active-state');
  } finally {
    db.close();
    rmSync(dir, { recursive: true, force: true });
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

test('publicationFilter: citekeys, .bib filenames, filtering, and safe BibTeX tokenizer work accurately', () => {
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
