import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { CATEGORIES, TAGS, PROJECTS } from '../src/data/projects.ts';
import { projectContent } from '../src/data/projectContent.ts';
import { entryPhotos } from '../src/data/entryPhotos.ts';

const showcase = readFileSync(new URL('../src/components/ProjectShowcase.astro', import.meta.url), 'utf8');
const homePage = readFileSync(new URL('../src/components/HomePage.astro', import.meta.url), 'utf8');
const cvPage = readFileSync(new URL('../src/components/CvPage.astro', import.meta.url), 'utf8');
const enRaw = readFileSync(new URL('../src/data/en.json', import.meta.url), 'utf8');
const zhRaw = readFileSync(new URL('../src/data/zh.json', import.meta.url), 'utf8');
const enData = JSON.parse(enRaw);
const zhData = JSON.parse(zhRaw);
const writeups = readFileSync(new URL('../src/data/projectContent.ts', import.meta.url), 'utf8');
const entryPhotosRaw = readFileSync(new URL('../src/data/entryPhotos.ts', import.meta.url), 'utf8');
const client = readFileSync(new URL('../src/lib/gamesClient.ts', import.meta.url), 'utf8');
const exists = p => existsSync(new URL(p, import.meta.url));

function parseWebpDimensions(buf, label) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF', `${label}: valid RIFF header`);
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP', `${label}: valid WEBP header`);
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') {
    return {
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  if (chunk === 'VP8X') {
    return {
      width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
      height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
    };
  }
  assert.fail(`${label}: unsupported WebP chunk ${chunk}`);
}

function listWebpChunks(buf) {
  const chunks = [];
  let off = 12;
  while (off + 8 <= buf.length) {
    const tag = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    chunks.push(tag);
    off += 8 + size + (size % 2);
  }
  return chunks;
}

function hexToHsl(hex) {
  let raw = hex.slice(1);
  if (raw.length === 3) raw = raw.split('').map(c => c + c).join('');
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s: s * 100, l: l * 100 };
}

test('projects: unique ids, one known category, one to three known tags', () => {
  assert.equal(new Set(PROJECTS.map(p => p.id)).size, PROJECTS.length);
  for (const p of PROJECTS) {
    assert.ok(p.cat in CATEGORIES, `${p.id}: unknown or missing category ${p.cat}`);
    assert.ok(Array.isArray(p.tags) && p.tags.length >= 1 && p.tags.length <= 3, `${p.id}: needs 1 to 3 tags`);
    assert.equal(new Set(p.tags).size, p.tags.length, `${p.id}: repeated tag`);
    for (const t of p.tags) assert.ok(t in TAGS, `${p.id}: unknown tag ${t}`);
  }
});

test('projects: every category, tag and the featured reason has both languages', () => {
  for (const v of [...Object.values(CATEGORIES), ...Object.values(TAGS), ...PROJECTS.flatMap(p => (p.featured ? [p.featured] : []))]) {
    assert.ok(v.en?.trim() && v.zh?.trim(), `missing en or zh text: ${JSON.stringify(v)}`);
  }
  for (const t of Object.keys(TAGS)) assert.ok(PROJECTS.some(p => p.tags.includes(t)), `tag ${t} is unused`);
});

test('projects: each project has a write-up and a game', () => {
  for (const { id } of PROJECTS) {
    assert.ok(writeups.includes(`id: '${id}'`), `${id}: no write-up entry in projectContent.ts`);
    assert.ok(showcase.includes(`p.id === '${id}'`), `${id}: no diagram in ProjectShowcase.astro`);
    assert.ok(writeups.includes('game: {'), 'game entries');
    const m = client.match(new RegExp(`'${id}': \\(\\) => import\\('\\./games/([a-z]+)'\\)`));
    assert.ok(m, `${id}: no game loader in gamesClient.ts`);
    assert.ok(exists(`../src/lib/games/${m[1]}.ts`) && exists(`../src/lib/games/${m[1]}.logic.ts`), `${id}: game files missing`);
    assert.ok(exists(`./game-${m[1]}.test.mjs`), `${id}: game rules have no unit test`);
  }
  const entries = [...writeups.matchAll(/^    id: '([a-z0-9-]+)'/gm)].map(m => m[1]);
  assert.deepEqual([...entries].sort(), PROJECTS.map(p => p.id).sort(), 'write-up entries and classification list the same projects');
  assert.equal([...writeups.matchAll(/^    game: \{/gm)].length, PROJECTS.length, 'one game per project');
});

test('projects: featured is a short explicit list', () => {
  const featured = PROJECTS.filter(p => p.featured);
  assert.ok(featured.length >= 1 && featured.length <= 3);
});

test('projects: CvPage sources all 16 projects in both EN and ZH with bilingual isolation', () => {
  assert.equal(PROJECTS.length, 16);
  assert.match(cvPage, /PROJECTS\.map\(m => content\.find\(c => c\.id === m\.id\)!\)/);
  const cjk = /[\u4e00-\u9fff]/;
  for (const lang of ['en', 'zh']) {
    const items = projectContent(lang);
    assert.equal(items.length, PROJECTS.length, `${lang} project count`);
    for (const meta of PROJECTS) {
      const item = items.find(c => c.id === meta.id);
      assert.ok(item?.title?.trim() && item?.context?.trim() && item?.date?.trim() && item?.blurb?.trim(), `${lang} ${meta.id} core fields non-empty`);
      assert.ok(item?.stack?.length >= 1 && item?.steps?.length === 3, `${lang} ${meta.id} stack and 3 steps complete`);
      assert.ok(item?.game?.title?.trim() && item?.game?.goal?.trim() && item?.caption?.trim(), `${lang} ${meta.id} game and caption non-empty`);
      if (lang === 'en') {
        const enStrings = [
          item.title, item.context, item.date, item.blurb, item.part ?? '', item.award ?? '', item.role ?? '',
          item.caption, item.game.title, item.game.goal,
          ...item.steps.flat(), ...item.facts, ...item.stack, ...item.labels,
        ];
        for (const str of enStrings) {
          assert.ok(!cjk.test(str), `en ${meta.id} contains CJK characters: ${str}`);
        }
      }
      if (meta.id === 'eeen20232-cleanroom-ic') {
        const cleanroomText = [item.title, item.context, item.blurb, item.part ?? '', ...item.steps.flat(), ...item.facts, ...item.stack].join(' ');
        assert.doesNotMatch(cleanroomText, /\bPCB\b/i, `${lang}: cleanroom IC project must not mix in PCB content`);
      }
    }
  }
});

test('projects: all 16 showcase SVGs share the dark blueprint theme, preserve animation hooks and avoid purple hues', () => {
  assert.ok(!showcase.includes('#d9e1e8'), 'no legacy flat gray backdrop');
  assert.ok(showcase.includes('data-art="trolley"'), 'trolley animation hook preserved');
  const svgIds = [...showcase.matchAll(/<svg[\s\S]*?<\/svg>/g)];
  assert.equal(svgIds.length, PROJECTS.length, 'one SVG per project');
  const allDomIds = [];
  for (const [idx, [svg]] of svgIds.entries()) {
    assert.ok(svg.includes('class="s1"') || svg.includes('s1"'), `svg ${idx} has stage 1`);
    assert.ok(svg.includes('class="s2"') || svg.includes('s2"'), `svg ${idx} has stage 2`);
    assert.ok(svg.includes('class="s3"') || svg.includes('s3"'), `svg ${idx} has stage 3`);
    assert.ok(svg.includes('data-anim='), `svg ${idx} has animation hooks`);
    for (const m of svg.matchAll(/\bid="([^"]+)"/g)) allDomIds.push(m[1]);
    for (const [hex] of svg.matchAll(/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/g)) {
      const { h, s } = hexToHsl(hex);
      assert.ok(!(s > 10 && h >= 250 && h <= 320), `svg ${idx} uses disallowed purple hue ${hex} (H=${h.toFixed(1)}°, S=${s.toFixed(1)}%)`);
    }
  }
  assert.equal(new Set(allDomIds).size, allDomIds.length, 'SVG element IDs are globally unique across all 16 diagrams');
});

test('projects: Huawei Tech Arena 2026 includes official link, 205-team rank and all three local WebP photos', () => {
  for (const lang of ['en', 'zh']) {
    const huawei = projectContent(lang).find(p => p.id === 'huawei-arena-2026');
    assert.ok(huawei, `${lang}: huawei-arena-2026 exists`);
    assert.ok(huawei.award?.includes('205'), `${lang}: award includes 205 teams`);
    assert.ok(huawei.blurb.includes('205') && huawei.blurb.includes('Yizhen Bi'), `${lang}: blurb includes 205 teams and Yizhen Bi`);
    assert.ok(
      huawei.links.some(l => l.href === 'https://huawei.agorize.com/en/challenges/2026-finland-tech-arena'),
      `${lang}: official challenge link present`
    );
    assert.equal(huawei.photos?.length, 3, `${lang}: three on-site and hardware photos configured`);
    for (const photo of huawei.photos ?? []) {
      assert.ok(photo.src.startsWith('/images/') && photo.src.endsWith('.webp'), `${lang}: ${photo.src} is local webp`);
      assert.ok(exists(`../public${photo.src}`), `${lang}: ${photo.src} exists in public/`);
      assert.ok(photo.width > 0 && photo.height > 0 && photo.alt.trim() && photo.caption.trim(), `${lang}: photo metadata complete`);
    }
  }
});

test('gallery: all 13 photo-bearing projects and 3 inline entry photos match WebP headers, copy constraints and bilingual isolation', () => {
  const expectedProjectCounts = {
    'huawei-arena-2026': 3,
    'hackabot-2026': 2,
    'hackabot-2025': 3,
    'puzzlethon-2024': 3,
    'traffic-cones': 3,
    'esp-buggy': 3,
    'mengfu-exoskeleton': 2,
    'mengfu-wallclimber': 1,
    'mengfu-quadrotor': 2,
    'mengfu-gravity-car': 2,
    'mengfu-solar-thermal': 1,
    'eeen20232-cleanroom-ic': 1,
    'campus-map-nfc-pcb': 2,
  };
  const bannedCopy = /(赋能|彰显|极致|惊艳|重磅|颠覆性|\b(?:empower|unleash|cutting-edge|revolutionary)\b)/i;
  const cjk = /[\u4e00-\u9fff]/;

  for (const lang of ['en', 'zh']) {
    const items = projectContent(lang);
    const seen = new Set();
    for (const [id, count] of Object.entries(expectedProjectCounts)) {
      const proj = items.find(p => p.id === id);
      assert.ok(proj, `${lang}: project ${id} exists`);
      assert.equal(proj.photos?.length, count, `${lang}: ${id} has ${count} photos`);
      for (const photo of proj.photos ?? []) {
        assert.ok(!seen.has(photo.src), `${lang}: duplicate photo ${photo.src}`);
        seen.add(photo.src);
        assert.ok(photo.src.startsWith('/images/') && photo.src.endsWith('.webp'), `${lang}: ${photo.src} is local webp`);
        const fileUrl = new URL(`../public${photo.src}`, import.meta.url);
        assert.ok(existsSync(fileUrl), `${lang}: ${photo.src} exists`);
        const dims = parseWebpDimensions(readFileSync(fileUrl), photo.src);
        assert.equal(photo.width, dims.width, `${lang}: ${photo.src} width matches header`);
        assert.equal(photo.height, dims.height, `${lang}: ${photo.src} height matches header`);
        assert.ok(photo.alt.trim().length > 0 && photo.caption.trim().length > 0, `${lang}: ${photo.src} alt/caption non-empty`);
        assert.ok(!bannedCopy.test(photo.alt) && !bannedCopy.test(photo.caption), `${lang}: ${photo.src} free of hype wording`);
        if (lang === 'en') {
          assert.ok(!cjk.test(photo.alt) && !cjk.test(photo.caption), `en: ${photo.src} has no CJK chars`);
        }
      }
    }

    const inline = Object.values(entryPhotos(lang));
    assert.equal(inline.length, 3, `${lang}: 3 inline field photos configured`);
    for (const photo of inline) {
      assert.ok(!seen.has(photo.src), `${lang}: duplicate inline photo ${photo.src}`);
      seen.add(photo.src);
      assert.ok(photo.src.startsWith('/images/') && photo.src.endsWith('.webp'), `${lang}: ${photo.src} is local webp`);
      const fileUrl = new URL(`../public${photo.src}`, import.meta.url);
      assert.ok(existsSync(fileUrl), `${lang}: ${photo.src} exists`);
      const dims = parseWebpDimensions(readFileSync(fileUrl), photo.src);
      assert.equal(photo.width, dims.width, `${lang}: ${photo.src} width matches header`);
      assert.equal(photo.height, dims.height, `${lang}: ${photo.src} height matches header`);
      assert.ok(photo.alt.trim().length > 0 && photo.caption.trim().length > 0, `${lang}: ${photo.src} alt/caption non-empty`);
      assert.ok(!bannedCopy.test(photo.alt) && !bannedCopy.test(photo.caption), `${lang}: ${photo.src} free of hype wording`);
      if (lang === 'en') {
        assert.ok(!cjk.test(photo.alt) && !cjk.test(photo.caption), `en: ${photo.src} has no CJK chars`);
      }
    }
    assert.equal(seen.size, 31, `${lang}: all 31 referenced WebP images are verified across 13 projects + 3 inline entries`);
  }
});

test('images: every public/images/*.webp file is stripped of EXIF, XMP, ICCP, VP8X and GPS metadata', () => {
  const dirUrl = new URL('../public/images/', import.meta.url);
  const webps = readdirSync(dirUrl).filter(f => f.endsWith('.webp')).sort();
  assert.equal(webps.length, 31, 'all 31 WebP files present in public/images/');
  for (const name of webps) {
    const buf = readFileSync(new URL(name, dirUrl));
    parseWebpDimensions(buf, name);
    const chunks = listWebpChunks(buf);
    assert.ok(!chunks.includes('EXIF'), `${name}: no RIFF EXIF chunk`);
    assert.ok(!chunks.includes('XMP '), `${name}: no RIFF XMP chunk`);
    assert.ok(!chunks.includes('ICCP'), `${name}: no RIFF ICCP chunk`);
    assert.ok(!chunks.includes('VP8X'), `${name}: no RIFF VP8X extended chunk`);
    assert.ok(!buf.includes(Buffer.from('Exif\0\0')), `${name}: no Exif signature`);
    assert.ok(!buf.includes(Buffer.from('http://ns.adobe.com/xap/')), `${name}: no XMP URI`);
    assert.ok(!buf.includes(Buffer.from('<x:xmpmeta')), `${name}: no xmpmeta block`);
    assert.ok(!buf.includes(Buffer.from('GPSLatitude')), `${name}: no GPSLatitude tag`);
    assert.ok(!buf.includes(Buffer.from('GPSLongitude')), `${name}: no GPSLongitude tag`);
  }
});

test('layout, employment and privacy invariants: no standalone #snapshots, clean CvPage, Mengfu synced and 10 top nav links', () => {
  assert.ok(!homePage.includes('id="snapshots"') && !homePage.includes('snap-grid'), 'no standalone #snapshots section');
  assert.ok(!cvPage.includes('entryPhotos') && !cvPage.includes('entry-photo') && !cvPage.includes('snapshots'), 'CvPage stays clean of home photos');
  assert.equal(enData.menu.length, 10, 'EN top nav stays at 10 links');
  assert.equal(zhData.menu.length, 10, 'ZH top nav stays at 10 links');

  const enMengfu = enData.sections.find(s => s.id === 'employment')?.entries.find(e => e.id === 'mengfu');
  const zhMengfu = zhData.sections.find(s => s.id === 'employment')?.entries.find(e => e.id === 'mengfu');
  assert.ok(enMengfu && enMengfu.organisation.includes('Mengfu'), 'EN Mengfu employment entry present');
  assert.ok(zhMengfu && zhMengfu.organisation.includes('梦浮'), 'ZH Mengfu employment entry present');

  const forbiddenPrivacy = /启德|\bEIC\b|文蓝|奇思/;
  const latexEn = readFileSync(new URL('../cv-latex/cv-en.tex', import.meta.url), 'utf8');
  const latexZh = readFileSync(new URL('../cv-latex/cv-zh.tex', import.meta.url), 'utf8');
  for (const [label, text] of [
    ['en.json', enRaw],
    ['zh.json', zhRaw],
    ['projectContent.ts', writeups],
    ['entryPhotos.ts', entryPhotosRaw],
    ['ProjectShowcase.astro', showcase],
    ['cv-en.tex', latexEn],
    ['cv-zh.tex', latexZh],
  ]) {
    assert.doesNotMatch(text, forbiddenPrivacy, `${label}: must not contain forbidden privacy term`);
  }
});
