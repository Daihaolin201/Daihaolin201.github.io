/**
 * High-density publication filter, keyboard workflow (/, j, k, Enter, Esc),
 * and right-side BibTeX direct-inspection drawer (pure DOM, zero innerHTML).
 */
import {
  extractCiteKey,
  isDefaultPubFilter,
  matchesPublicationFilter,
  singleBibFilename,
  tokenizeBibtex,
  triggerBibDownload,
  type PubFilterState,
  type PubKind,
  type PubTrack,
} from './publicationFilter';
import { withReadOnlyHref } from './readOnlyClient';

export interface PubRecord {
  id: string;
  title: string;
  authors: string;
  citation: string;
  organisation: string;
  status: string;
  year: string;
  track: 'edge-ai' | 'multi-robot';
  venueType: 'journal' | 'conference';
  firstAuthor: boolean;
  summary: string;
  plainCitation: string;
  bibtex: string;
  doi?: string;
  href?: string;
}

const dataScript = document.getElementById('pub-index-data');
const pubRoot = document.querySelector<HTMLElement>('[data-pub-browser]');

if (dataScript && pubRoot) {
  initPublicationWorkspace(pubRoot, JSON.parse(dataScript.textContent || '[]') as PubRecord[]);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function initPublicationWorkspace(root: HTMLElement, records: PubRecord[]) {
  const zh = document.documentElement.lang.startsWith('zh');
  const tx = (en: string, cn: string) => (zh ? cn : en);
  const byId = new Map(records.map(r => [r.id, r]));

  const searchInput = root.querySelector<HTMLInputElement>('[data-pub-search]');
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-pub-clear]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-pub-reset]');
  const countEl = root.querySelector<HTMLElement>('[data-pub-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-pub-empty]');
  const emptyResetBtn = root.querySelector<HTMLButtonElement>('[data-pub-empty-reset]');
  const chipBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-pub-chip]')];
  const pubItems = [...root.querySelectorAll<HTMLLIElement>('ol.pubs > li[data-pub-id]')];

  const state: PubFilterState = { track: 'all', kind: 'all', year: 'all', q: '' };
  let activePubIndex = -1;
  let activeDrawerId: string | null = null;
  let lastTrigger: HTMLElement | null = null;

  // ---- Build Right-Side BibTeX Direct-Inspection Drawer (100% pure DOM) ----
  const backdrop = document.createElement('div');
  backdrop.className = 'bib-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('data-no-fx', '');

  const drawer = document.createElement('aside');
  drawer.className = 'bib-drawer';
  drawer.id = 'bibtex-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-labelledby', 'bib-drawer-title');
  drawer.setAttribute('data-no-fx', '');
  drawer.hidden = true;

  const head = document.createElement('div');
  head.className = 'bib-drawer-head';
  const headText = document.createElement('div');
  headText.className = 'bib-drawer-eyebrow';
  headText.textContent = tx('BibTeX Inspector', 'BibTeX 直考检视器');
  const navGroup = document.createElement('div');
  navGroup.className = 'bib-drawer-nav';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'bib-icon-btn';
  prevBtn.setAttribute('aria-label', tx('Previous publication (k)', '上一篇论文 (k)'));
  prevBtn.textContent = tx('Prev', '上一篇');

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'bib-icon-btn';
  nextBtn.setAttribute('aria-label', tx('Next publication (j)', '下一篇论文 (j)'));
  nextBtn.textContent = tx('Next', '下一篇');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'bib-icon-btn bib-close';
  closeBtn.setAttribute('aria-label', tx('Close BibTeX inspector (Esc)', '关闭 BibTeX 检视器 (Esc)'));
  closeBtn.textContent = '×';

  navGroup.append(prevBtn, nextBtn, closeBtn);
  head.append(headText, navGroup);

  const body = document.createElement('div');
  body.className = 'bib-drawer-body';

  const metaRow = document.createElement('div');
  metaRow.className = 'bib-meta-row';

  const titleEl = document.createElement('h3');
  titleEl.id = 'bib-drawer-title';
  titleEl.className = 'bib-title';

  const authorsEl = document.createElement('p');
  authorsEl.className = 'bib-authors';

  const venueEl = document.createElement('p');
  venueEl.className = 'bib-venue';

  const summaryBox = document.createElement('div');
  summaryBox.className = 'bib-summary';
  const summaryLabel = document.createElement('span');
  summaryLabel.className = 'bib-section-label';
  summaryLabel.textContent = tx('Core Contribution', '核心贡献摘要');
  const summaryText = document.createElement('p');
  summaryBox.append(summaryLabel, summaryText);

  const actionsBar = document.createElement('div');
  actionsBar.className = 'bib-actions';

  const copyBibBtn = document.createElement('button');
  copyBibBtn.type = 'button';
  copyBibBtn.className = 'bib-btn primary';
  copyBibBtn.setAttribute('data-drawer-copy-bib', '');
  copyBibBtn.textContent = tx('Copy BibTeX', '复制 BibTeX');

  const downloadBibBtn = document.createElement('button');
  downloadBibBtn.type = 'button';
  downloadBibBtn.className = 'bib-btn';
  downloadBibBtn.setAttribute('data-drawer-download-bib', '');
  downloadBibBtn.textContent = tx('Download .bib', '下载 .bib');

  const copyPlainBtn = document.createElement('button');
  copyPlainBtn.type = 'button';
  copyPlainBtn.className = 'bib-btn';
  copyPlainBtn.setAttribute('data-drawer-copy-plain', '');
  copyPlainBtn.textContent = tx('Copy citation', '复制引用');

  const statusEl = document.createElement('p');
  statusEl.className = 'bib-status';
  statusEl.setAttribute('role', 'status');
  statusEl.setAttribute('aria-live', 'polite');

  actionsBar.append(copyBibBtn, downloadBibBtn, copyPlainBtn);

  const codeWrap = document.createElement('div');
  codeWrap.className = 'bib-code-wrap';
  const codeHead = document.createElement('div');
  codeHead.className = 'bib-code-head';
  const codeLabel = document.createElement('span');
  codeLabel.className = 'bib-section-label';
  codeLabel.textContent = 'BibTeX';
  const citeKeyBadge = document.createElement('code');
  citeKeyBadge.className = 'bib-citekey';
  codeHead.append(codeLabel, citeKeyBadge);

  const pre = document.createElement('pre');
  pre.className = 'bib-pre';
  const code = document.createElement('code');
  code.className = 'bib-code';
  pre.append(code);

  const fallbackArea = document.createElement('textarea');
  fallbackArea.className = 'bib-fallback';
  fallbackArea.readOnly = true;
  fallbackArea.rows = 6;
  fallbackArea.hidden = true;
  fallbackArea.setAttribute('aria-label', tx('Selectable BibTeX source', '可手动复制的 BibTeX 源码'));

  codeWrap.append(codeHead, pre, fallbackArea);

  const plainWrap = document.createElement('div');
  plainWrap.className = 'bib-plain-wrap';
  const plainLabel = document.createElement('span');
  plainLabel.className = 'bib-section-label';
  plainLabel.textContent = tx('Plain Citation', '纯文本引用');
  const plainTextEl = document.createElement('p');
  plainTextEl.className = 'bib-plain-text';
  plainWrap.append(plainLabel, plainTextEl);

  const footLinks = document.createElement('div');
  footLinks.className = 'bib-foot-links';

  const verifyLink = document.createElement('a');
  verifyLink.className = 'bib-foot-link';
  verifyLink.href = withReadOnlyHref(zh ? '/zh/verify/#v-homonyms' : '/verify/#v-homonyms');
  verifyLink.textContent = tx('Verify authorship & identity (/verify)', '前往 /verify 核验身份与署名');

  const allBibLink = document.createElement('a');
  allBibLink.className = 'bib-foot-link';
  allBibLink.href = '/publications.bib';
  allBibLink.download = 'donglin-li-publications.bib';
  allBibLink.textContent = tx('Download all publications (.bib)', '下载全部论文 (.bib)');

  const sourceLink = document.createElement('a');
  sourceLink.className = 'bib-foot-link';
  sourceLink.target = '_blank';
  sourceLink.rel = 'noopener noreferrer';
  sourceLink.hidden = true;

  footLinks.append(verifyLink, allBibLink, sourceLink);
  body.append(metaRow, titleEl, authorsEl, venueEl, summaryBox, actionsBar, statusEl, codeWrap, plainWrap, footLinks);
  drawer.append(head, body);
  document.body.append(backdrop, drawer);

  let statusTimer: number | undefined;
  function setStatus(msg: string) {
    clearTimeout(statusTimer);
    statusEl.textContent = msg;
    if (msg) {
      statusTimer = window.setTimeout(() => { statusEl.textContent = ''; }, 3800);
    }
  }

  function renderAuthors(el: HTMLElement, raw: string) {
    el.replaceChildren();
    const parts = raw.split(', ');
    parts.forEach((name, idx) => {
      if (idx > 0) el.append(document.createTextNode(', '));
      if (name === 'D. Li' || name === 'Donglin Li') {
        const strong = document.createElement('strong');
        strong.textContent = name;
        el.append(strong);
      } else {
        el.append(document.createTextNode(name));
      }
    });
  }

  function renderBibCode(el: HTMLElement, bibtex: string) {
    el.replaceChildren();
    const lines = tokenizeBibtex(bibtex);
    lines.forEach((tokens, lineIdx) => {
      if (lineIdx > 0) el.append(document.createTextNode('\n'));
      for (const tok of tokens) {
        if (tok.type === 'text') {
          el.append(document.createTextNode(tok.text));
        } else {
          const span = document.createElement('span');
          span.className = `bib-tok-${tok.type}`;
          span.textContent = tok.text;
          el.append(span);
        }
      }
    });
  }

  function visiblePubIds(): string[] {
    return pubItems.filter(li => !li.hidden).map(li => li.dataset.pubId!);
  }

  function highlightPubByIndex(index: number, scroll = true) {
    const visible = pubItems.filter(li => !li.hidden);
    pubItems.forEach(li => li.removeAttribute('data-kbd-focus'));
    if (!visible.length) {
      activePubIndex = -1;
      return;
    }
    const clamped = Math.max(0, Math.min(visible.length - 1, index));
    activePubIndex = clamped;
    const target = visible[clamped];
    target.setAttribute('data-kbd-focus', 'true');
    if (scroll) {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function openDrawer(id: string, trigger?: HTMLElement | null) {
    const rec = byId.get(id);
    if (!rec) return;
    if (trigger) lastTrigger = trigger;
    activeDrawerId = id;
    fallbackArea.hidden = true;
    setStatus('');

    metaRow.replaceChildren();
    const pills: Array<[string, string]> = [
      [rec.year, 'bib-pill year'],
      [rec.organisation, rec.firstAuthor ? 'bib-pill first' : 'bib-pill'],
      [rec.venueType === 'journal' ? tx('Journal', '期刊') : tx('Conference', '会议'), 'bib-pill'],
    ];
    const statusPill = rec.status ? rec.status.replace(/[。.]+$/u, '').trim() : '';
    if (statusPill) pills.push([statusPill, 'bib-pill state']);
    for (const [label, cls] of pills) {
      const span = document.createElement('span');
      span.className = cls;
      span.textContent = label;
      metaRow.append(span);
    }

    titleEl.textContent = rec.title;
    renderAuthors(authorsEl, rec.authors);
    venueEl.textContent = rec.citation;
    summaryText.textContent = rec.summary;

    const citeKey = extractCiteKey(rec.bibtex, rec.id);
    citeKeyBadge.textContent = `${citeKey}.bib`;
    renderBibCode(code, rec.bibtex);
    fallbackArea.value = rec.bibtex;
    plainTextEl.textContent = rec.plainCitation;
    downloadBibBtn.textContent = tx(`Download ${citeKey}.bib`, `下载 ${citeKey}.bib`);

    if (rec.doi) {
      sourceLink.href = 'https://doi.org/' + rec.doi;
      sourceLink.textContent = `DOI ${rec.doi}`;
      sourceLink.hidden = false;
    } else if (rec.href) {
      sourceLink.href = rec.href;
      sourceLink.textContent = tx('Official programme record', '官方会议日程记录');
      sourceLink.hidden = false;
    } else {
      sourceLink.hidden = true;
    }

    const vis = visiblePubIds();
    const idx = vis.indexOf(id);
    prevBtn.disabled = vis.length <= 1;
    nextBtn.disabled = vis.length <= 1;
    if (idx >= 0) highlightPubByIndex(idx, false);

    backdrop.hidden = false;
    drawer.hidden = false;
    document.documentElement.classList.add('bib-open');
    closeBtn.focus();
  }

  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    backdrop.hidden = true;
    activeDrawerId = null;
    document.documentElement.classList.remove('bib-open');
    if (lastTrigger && lastTrigger.isConnected) lastTrigger.focus();
  }

  function stepDrawer(delta: number) {
    const vis = visiblePubIds();
    if (!vis.length) return;
    const cur = activeDrawerId ? vis.indexOf(activeDrawerId) : -1;
    const next = cur < 0 ? 0 : (cur + delta + vis.length) % vis.length;
    openDrawer(vis[next]);
  }

  async function copyWithFallback(text: string, okMsg: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(okMsg);
    } catch {
      fallbackArea.value = text;
      fallbackArea.hidden = false;
      fallbackArea.focus();
      fallbackArea.select();
      setStatus(tx('Copy failed; text selected for manual copy.', '无法自动复制，已选中文本供手动复制。'));
    }
  }

  copyBibBtn.addEventListener('click', () => {
    const rec = activeDrawerId ? byId.get(activeDrawerId) : null;
    if (!rec) return;
    void copyWithFallback(rec.bibtex, tx('BibTeX copied.', 'BibTeX 已复制。'));
  });

  copyPlainBtn.addEventListener('click', () => {
    const rec = activeDrawerId ? byId.get(activeDrawerId) : null;
    if (!rec) return;
    void copyWithFallback(rec.plainCitation, tx('Plain citation copied.', '纯文本引用已复制。'));
  });

  downloadBibBtn.addEventListener('click', () => {
    const rec = activeDrawerId ? byId.get(activeDrawerId) : null;
    if (!rec) return;
    const filename = singleBibFilename(rec.bibtex, rec.id);
    triggerBibDownload(filename, rec.bibtex);
    setStatus(tx(`Downloaded ${filename}`, `已下载 ${filename}`));
  });

  prevBtn.addEventListener('click', () => stepDrawer(-1));
  nextBtn.addEventListener('click', () => stepDrawer(1));
  closeBtn.addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);

  // ---- Per-row inspect & single .bib download triggers ----
  root.querySelectorAll<HTMLButtonElement>('[data-open-bibtex]').forEach(btn => {
    btn.hidden = false;
    btn.addEventListener('click', () => openDrawer(btn.dataset.openBibtex!, btn));
  });

  root.querySelectorAll<HTMLButtonElement>('[data-download-bib]').forEach(btn => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      const id = btn.dataset.downloadBib!;
      const rec = byId.get(id);
      if (!rec) return;
      const filename = singleBibFilename(rec.bibtex, rec.id);
      triggerBibDownload(filename, rec.bibtex);
      const rowStatus = btn.closest('li')?.querySelector<HTMLElement>('[role="status"]');
      if (rowStatus) {
        rowStatus.textContent = tx(`Downloaded ${filename}`, `已下载 ${filename}`);
        window.setTimeout(() => { rowStatus.textContent = ''; }, 3500);
      }
    });
  });

  // ---- High-density filtering ----
  function applyFilters() {
    let visible = 0;
    for (const li of pubItems) {
      const rec = byId.get(li.dataset.pubId!);
      if (!rec) continue;
      const matched = matchesPublicationFilter(
        {
          id: rec.id,
          year: rec.year,
          track: rec.track,
          venueType: rec.venueType,
          firstAuthor: rec.firstAuthor,
          searchText: `${rec.id} ${rec.title} ${rec.authors} ${rec.citation} ${rec.organisation} ${rec.status} ${rec.year} ${rec.summary} ${rec.bibtex}`,
        },
        state,
      );
      li.hidden = !matched;
      if (matched) visible += 1;
    }

    if (countEl) {
      const tpl = countEl.dataset.template ?? '{n} / {total}';
      countEl.textContent = tpl.replace('{n}', String(visible)).replace('{total}', String(pubItems.length));
    }
    if (emptyEl) emptyEl.hidden = visible > 0;
    if (clearBtn) clearBtn.hidden = state.q.trim() === '';
    if (resetBtn) resetBtn.hidden = isDefaultPubFilter(state);

    chipBtns.forEach(btn => {
      const group = btn.dataset.pubGroup;
      const val = btn.dataset.pubChip;
      const active =
        (group === 'kind' && state.kind === val) ||
        (group === 'track' && state.track === val) ||
        (group === 'year' && state.year === val);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (activePubIndex >= visible) {
      activePubIndex = visible > 0 ? 0 : -1;
    }
  }

  function resetAllFilters() {
    state.track = 'all';
    state.kind = 'all';
    state.year = 'all';
    state.q = '';
    if (searchInput) searchInput.value = '';
    applyFilters();
  }

  chipBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.pubGroup;
      const val = btn.dataset.pubChip ?? 'all';
      if (group === 'kind') state.kind = (state.kind === val ? 'all' : val) as PubKind;
      if (group === 'track') state.track = (state.track === val ? 'all' : val) as PubTrack;
      if (group === 'year') state.year = state.year === val ? 'all' : val;
      applyFilters();
    });
  });

  searchInput?.addEventListener('input', () => {
    state.q = searchInput.value;
    applyFilters();
  });

  clearBtn?.addEventListener('click', () => {
    state.q = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    applyFilters();
  });

  resetBtn?.addEventListener('click', resetAllFilters);
  emptyResetBtn?.addEventListener('click', resetAllFilters);

  // ---- Keyboard workflow: /, j, k, Enter, Escape ----
  let activeProjectIdx = -1;

  function stepProjects(delta: number) {
    const projItems = [...document.querySelectorAll<HTMLAnchorElement>('.pb-list li:not([hidden]) > a[data-pb-item]')];
    if (!projItems.length) return;
    const currentIdx = projItems.findIndex(a => a.getAttribute('aria-current') === 'true');
    const base = activeProjectIdx >= 0 && activeProjectIdx < projItems.length ? activeProjectIdx : currentIdx;
    const next = base < 0 ? 0 : Math.max(0, Math.min(projItems.length - 1, base + delta));
    activeProjectIdx = next;
    projItems.forEach(a => a.removeAttribute('data-kbd-focus'));
    projItems[next].setAttribute('data-kbd-focus', 'true');
    projItems[next].scrollIntoView({ block: 'nearest' });
  }

  function isProjectsFocusedInViewport(): boolean {
    const projSec = document.getElementById('projects');
    const pubSec = document.getElementById('publications');
    if (!projSec || !pubSec) return false;
    const pr = projSec.getBoundingClientRect();
    const pubr = pubSec.getBoundingClientRect();
    return pr.top < window.innerHeight * 0.45 && pubr.bottom < window.innerHeight * 0.35;
  }

  document.addEventListener('keydown', event => {
    if (document.documentElement.classList.contains('cmdk-open')) return;

    if (event.key === 'Escape') {
      if (!drawer.hidden) {
        event.preventDefault();
        closeDrawer();
      }
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (isTypingTarget(event.target)) return;

    if (event.key === '/') {
      event.preventDefault();
      if (isProjectsFocusedInViewport()) {
        const pbSearch = document.querySelector<HTMLInputElement>('[data-pb-search]');
        if (pbSearch) {
          pbSearch.focus();
          pbSearch.scrollIntoView({ block: 'center' });
          return;
        }
      }
      if (searchInput) {
        searchInput.focus();
        searchInput.scrollIntoView({ block: 'center' });
      }
      return;
    }

    if (event.key === 'j' || event.key === 'k') {
      const delta = event.key === 'j' ? 1 : -1;
      if (!drawer.hidden) {
        event.preventDefault();
        stepDrawer(delta);
        return;
      }
      event.preventDefault();
      if (isProjectsFocusedInViewport()) {
        stepProjects(delta);
      } else {
        const nextIdx = activePubIndex < 0 ? (delta > 0 ? 0 : visiblePubIds().length - 1) : activePubIndex + delta;
        highlightPubByIndex(nextIdx, true);
      }
      return;
    }

    if (event.key === 'Enter' && drawer.hidden) {
      if (isProjectsFocusedInViewport() && activeProjectIdx >= 0) {
        const projItems = [...document.querySelectorAll<HTMLAnchorElement>('.pb-list li:not([hidden]) > a[data-pb-item]')];
        const target = projItems[activeProjectIdx];
        if (target) {
          event.preventDefault();
          target.click();
        }
        return;
      }
      if (activePubIndex >= 0) {
        const vis = visiblePubIds();
        const id = vis[activePubIndex];
        if (id) {
          event.preventDefault();
          openDrawer(id, document.activeElement instanceof HTMLElement ? document.activeElement : null);
        }
      }
    }
  });

  // External open trigger (from Command Palette or ?bib=<id>)
  window.addEventListener('dl:open-bibtex', event => {
    const id = (event as CustomEvent<{ id?: string }>).detail?.id;
    if (id && byId.has(id)) openDrawer(id);
  });

  const urlBib = new URLSearchParams(location.search).get('bib');
  if (urlBib && byId.has(urlBib)) {
    openDrawer(urlBib);
  }

  root.setAttribute('data-pub-ready', '');
  applyFilters();
}
