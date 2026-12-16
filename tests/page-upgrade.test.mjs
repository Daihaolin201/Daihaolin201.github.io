import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isDefaultFilterState,
  matchesProjectFilter,
  normalizeQuery,
  parseFilterParams,
  serializeFilterParams,
} from '../src/lib/projectFilter.ts';
import { buildAlternateHref, pickActiveSectionId, shouldPreserveHashAnchor } from '../src/lib/navigationState.ts';
import { detectNotFoundLang, sanitizeDisplayPath } from '../src/lib/notFound.ts';
import { CATEGORIES, PROJECTS, TAGS } from '../src/data/projects.ts';
import { projectContent } from '../src/data/projectContent.ts';
import { publicationCitations } from '../src/data/publicationCitations.ts';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

function walkFiles(dir, exts, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, exts, out);
    else if (exts.some(ext => name.endsWith(ext))) out.push(full);
  }
  return out;
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: l * 100 };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

function hexToHsl(hex) {
  let raw = hex.slice(1);
  if (raw.length === 3 || raw.length === 4) raw = raw.slice(0, 3).split('').map(c => c + c).join('');
  else if (raw.length === 8) raw = raw.slice(0, 6);
  return rgbToHsl(parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16));
}

test('projectFilter: category, tag and multi-token keyword search work accurately across all 16 projects', () => {
  assert.equal(normalizeQuery('  STM32   4-bit  '), 'stm32 4-bit');
  assert.equal(isDefaultFilterState({ cat: 'all', tag: 'all', q: '   ' }), true);
  assert.equal(isDefaultFilterState({ cat: 'hardware', tag: 'all', q: '' }), false);
  assert.equal(isDefaultFilterState({ cat: 'all', tag: 'all', q: 'pcb' }), false);

  const enItems = projectContent('en');
  const indexed = PROJECTS.map(m => {
    const item = enItems.find(c => c.id === m.id);
    return {
      id: m.id,
      cat: m.cat,
      tags: m.tags,
      searchText: [m.id, item.title, item.context, item.blurb, ...item.stack, CATEGORIES[m.cat].en, CATEGORIES[m.cat].zh].join(' '),
    };
  });

  const huaweiMatches = indexed.filter(p => matchesProjectFilter(p, { cat: 'competition', tag: 'edge-ai', q: 'stm32 4-bit' }));
  assert.deepEqual(huaweiMatches.map(p => p.id), ['huawei-arena-2026']);

  const pcbMatches = indexed.filter(p => matchesProjectFilter(p, { cat: 'hardware', tag: 'all', q: '13.56 nfc' }));
  assert.deepEqual(pcbMatches.map(p => p.id), ['campus-map-nfc-pcb']);

  const cleanroomMatches = indexed.filter(p => matchesProjectFilter(p, { cat: 'course', tag: 'all', q: 'eeen20232' }));
  assert.deepEqual(cleanroomMatches.map(p => p.id), ['eeen20232-cleanroom-ic']);

  const noneMatches = indexed.filter(p => matchesProjectFilter(p, { cat: 'tool', tag: 'edge-ai', q: 'nonexistent-xyz' }));
  assert.equal(noneMatches.length, 0);
});

test('projectFilter: URL query parsing and serialization sanitize invalid inputs and round-trip cleanly', () => {
  const validCats = new Set(Object.keys(CATEGORIES));
  const validTags = new Set(Object.keys(TAGS));

  assert.deepEqual(
    parseFilterParams('?cat=hardware&tag=embedded&q=nfc', validCats, validTags),
    { cat: 'hardware', tag: 'embedded', q: 'nfc' },
  );
  assert.deepEqual(
    parseFilterParams('?cat=evil&tag=unknown&q=' + 'a'.repeat(120), validCats, validTags),
    { cat: 'all', tag: 'all', q: 'a'.repeat(80) },
  );
  assert.equal(
    serializeFilterParams('?foo=1&cat=tool', { cat: 'hardware', tag: 'embedded', q: 'pcb' }),
    '?foo=1&cat=hardware&tag=embedded&q=pcb',
  );
  assert.equal(
    serializeFilterParams('?cat=hardware&tag=embedded&q=pcb', { cat: 'all', tag: 'all', q: '' }),
    '',
  );
});

test('navigationState: scroll-spy handles tall sections, out-of-order inputs, all 10 sections and bottom-of-page, and preserves active project hash', () => {
  const sections = [
    { id: 'updates', top: -1800, bottom: -1400 },
    { id: 'research', top: -1350, bottom: -900 },
    { id: 'publications', top: -850, bottom: -300 },
    { id: 'projects', top: -250, bottom: 1600 },
    { id: 'contact', top: 2400, bottom: 2650 },
  ];
  assert.equal(pickActiveSectionId(sections, 180, 1900, 3200, 900), 'projects');
  assert.equal(pickActiveSectionId(sections, 180, 3199, 3200, 900), 'contact');
  assert.equal(pickActiveSectionId([{ id: 'updates', top: 420, bottom: 800 }], 180, 0, 2000, 900), null);

  // Out-of-order inputs (e.g. #awards listed before #service while #service sits higher in DOM)
  const unsorted = [
    { id: 'education', top: -700, bottom: -300 },
    { id: 'awards', top: 520, bottom: 980 },
    { id: 'service', top: -120, bottom: 480 },
    { id: 'skills', top: 1020, bottom: 1400 },
  ];
  assert.equal(pickActiveSectionId(unsorted, 180, 2200, 4000, 900), 'service');
  // Scrolled further down so #awards crosses lineY
  const unsortedAtAwards = [
    { id: 'education', top: -1300, bottom: -900 },
    { id: 'awards', top: -80, bottom: 380 },
    { id: 'service', top: -720, bottom: -120 },
    { id: 'skills', top: 420, bottom: 800 },
  ];
  assert.equal(pickActiveSectionId(unsortedAtAwards, 180, 2800, 4000, 900), 'awards');
  // Original input array must not be mutated
  assert.equal(unsorted[1].id, 'awards');

  // All 10 sections traversed sequentially in DOM order
  const tenIds = ['updates', 'research', 'publications', 'projects', 'employment', 'education', 'service', 'awards', 'skills', 'contact'];
  const en = JSON.parse(readFileSync(join(ROOT, 'src/data/en.json'), 'utf8'));
  const zh = JSON.parse(readFileSync(join(ROOT, 'src/data/zh.json'), 'utf8'));
  assert.deepEqual(en.menu.map(m => m.href.slice(1)), tenIds, 'EN menu order matches HomePage DOM order');
  assert.deepEqual(zh.menu.map(m => m.href.slice(1)), tenIds, 'ZH menu order matches HomePage DOM order');
  for (let i = 0; i < tenIds.length; i += 1) {
    const boxes = tenIds.map((id, idx) => ({ id, top: (idx - i) * 600 + 80, bottom: (idx - i) * 600 + 580 }));
    const scrollY = i === tenIds.length - 1 ? 5400 : Math.max(100, i * 600);
    assert.equal(pickActiveSectionId(boxes, 180, scrollY, 5400, 900), tenIds[i], `active section #${tenIds[i]}`);
  }

  // Active project panel in lower half of viewport still preserves #<project-id>
  assert.equal(
    shouldPreserveHashAnchor({
      isActiveProject: true,
      rectTop: 620,
      rectBottom: 1420,
      navBottom: 84,
      scrollY: 1600,
      maxScroll: 5400,
      viewportHeight: 900,
    }),
    true,
    'active project panel intersecting lower viewport preserves hash',
  );
  // Active project panel scrolled completely below viewport does not preserve stale hash
  assert.equal(
    shouldPreserveHashAnchor({
      isActiveProject: true,
      rectTop: 1200,
      rectBottom: 2000,
      navBottom: 84,
      scrollY: 100,
      maxScroll: 5400,
      viewportHeight: 900,
    }),
    false,
    'offscreen project panel does not hold stale hash',
  );

  assert.equal(buildAlternateHref('/zh/', '?cat=hardware&q=pcb', 'projects'), '/zh/?cat=hardware&q=pcb#projects');
  assert.equal(buildAlternateHref('/zh/', '?cat=hardware&tag=embedded&q=STM32', 'huawei-arena-2026'), '/zh/?cat=hardware&tag=embedded&q=STM32#huawei-arena-2026');
  assert.equal(buildAlternateHref('/', '', '#publications'), '/#publications');
  assert.equal(buildAlternateHref('/zh/', '?', null), '/zh/');
});

test('notFound: detects Chinese vs English from path prefix and navigator language and truncates long paths', () => {
  assert.equal(detectNotFoundLang('/zh/missing', 'en-GB'), 'zh');
  assert.equal(detectNotFoundLang('/zh', 'en-US'), 'zh');
  assert.equal(detectNotFoundLang('/cv/missing', 'zh-CN'), 'en');
  assert.equal(detectNotFoundLang('/unknown-route', 'zh-CN'), 'zh');
  assert.equal(detectNotFoundLang('/unknown-route', 'en-GB'), 'en');
  assert.equal(sanitizeDisplayPath(''), '/');
  assert.equal(sanitizeDisplayPath('/' + 'x'.repeat(120)).length, 94);
});

test('security & style gate: zero purple (230-330 deg), zero innerHTML, zero inline executable scripts, zero unpublished/banned leaks', () => {
  const files = [
    ...walkFiles(join(ROOT, 'src'), ['.astro', '.ts', '.js', '.css', '.json']),
    ...walkFiles(join(ROOT, 'public'), ['.js', '.css', '.html', '.svg']),
  ];
  const banned = /RAICo|Shanghai\s+MF|梦孚|Elsevier|Invited\s+Chapter|世界模型|World\s+Model|启德|\bEIC\b|文蓝|奇思/i;

  for (const file of files) {
    const rel = file.slice(ROOT.length);
    const text = readFileSync(file, 'utf8');

    assert.doesNotMatch(text, /\.(?:innerHTML|outerHTML)\b|insertAdjacentHTML\s*\(/, `${rel}: must not use unsafe HTML sink`);

    if (!rel.startsWith('src/worker/')) {
      assert.doesNotMatch(text, banned, `${rel}: contains banned or unpublished term`);
    }

    for (const [hex] of text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
      if (![4, 5, 7, 9].includes(hex.length)) continue;
      const { h, s } = hexToHsl(hex);
      assert.ok(!(s > 10 && h >= 230 && h <= 330), `${rel}: disallowed purple/indigo hex ${hex} (H=${h.toFixed(1)}°, S=${s.toFixed(1)}%)`);
    }
    for (const m of text.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
      const { h, s } = rgbToHsl(Number(m[1]), Number(m[2]), Number(m[3]));
      assert.ok(!(s > 10 && h >= 230 && h <= 330), `${rel}: disallowed purple/indigo rgb ${m[0]}) (H=${h.toFixed(1)}°, S=${s.toFixed(1)}%)`);
    }

    if (file.endsWith('.astro')) {
      for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
        const attrs = m[1];
        const body = m[2].trim();
        if (attrs.includes('is:inline')) {
          assert.ok(/\bsrc=/.test(attrs) && body === '', `${rel}: inline <script is:inline> must reference external src, found inline body`);
        }
      }
    }
  }
});

test('publications, print styles, and external rel invariants stay intact', () => {
  const en = JSON.parse(readFileSync(join(ROOT, 'src/data/en.json'), 'utf8'));
  const zh = JSON.parse(readFileSync(join(ROOT, 'src/data/zh.json'), 'utf8'));
  const enPubs = en.sections.find(s => s.id === 'publications').entries;
  const zhPubs = zh.sections.find(s => s.id === 'publications').entries;
  assert.equal(enPubs.length, 4, 'strictly 4 published papers in EN');
  assert.equal(zhPubs.length, 4, 'strictly 4 published papers in ZH');
  assert.deepEqual(enPubs.map(p => p.id), ['ccc-2026', 'iai-2026', 'neurocomputing-2026', 'ifac-2026']);
  assert.deepEqual(zhPubs.map(p => p.id), ['ccc-2026', 'iai-2026', 'neurocomputing-2026', 'ifac-2026']);
  assert.equal(Object.keys(publicationCitations).length, 4);

  const home = readFileSync(join(ROOT, 'src/components/HomePage.astro'), 'utf8');
  assert.match(home, /id="back-to-top"/, 'HomePage includes back-to-top button');
  assert.match(home, /\.pb\[data-ready\] \.pb-panel \{ display: grid !important;/, 'HomePage print mode renders all projects cleanly');
  assert.doesNotMatch(home, /footer \.verify-link,\s*#projects\s*\{\s*display:\s*none/, 'HomePage print mode no longer hides #projects');

  const cite = readFileSync(join(ROOT, 'src/components/CitePublication.astro'), 'utf8');
  assert.match(cite, /data-toggle-cite/, 'CitePublication provides interactive BibTeX drawer toggle');
  assert.match(cite, /rel="noopener noreferrer"/, 'CitePublication DOI link has noopener noreferrer');
});
