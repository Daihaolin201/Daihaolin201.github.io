import test from 'node:test';
import assert from 'node:assert/strict';
import { isExternalHref, splitLinkedText } from '../src/lib/linkedText.ts';

test('linkedText: splits allowlisted teammate name into structured link segment without HTML injection', () => {
  const parts = splitLinkedText('Built with Yizhen Bi as Team New Bee.');
  assert.deepEqual(parts, [
    { text: 'Built with ' },
    { text: 'Yizhen Bi', href: 'https://biyizhen.com' },
    { text: ' as Team New Bee.' },
  ]);
});

test('linkedText: preserves literal HTML/XSS characters as inert plain text segments', () => {
  const raw = '<script>alert(1)</script> with Yizhen Bi & <img src=x onerror=alert(2)>';
  const parts = splitLinkedText(raw);
  assert.deepEqual(parts, [
    { text: '<script>alert(1)</script> with ' },
    { text: 'Yizhen Bi', href: 'https://biyizhen.com' },
    { text: ' & <img src=x onerror=alert(2)>' },
  ]);
  assert.equal(parts.map(p => p.text).join(''), raw);
});

test('linkedText: detects external HTTP(S) URLs cleanly', () => {
  assert.equal(isExternalHref('https://huawei.agorize.com/en/challenges/2026-finland-tech-arena'), true);
  assert.equal(isExternalHref('https://biyizhen.com'), true);
  assert.equal(isExternalHref('/images/huawei-arena-2026-award.webp'), false);
  assert.equal(isExternalHref('#projects'), false);
  assert.equal(isExternalHref(undefined), false);
});
