// Project browser: pick a project from the list, filter by category/topic/keyword, and step through how it works.
// Without JavaScript every project is shown one after another and the list works as plain links.
import {
  isDefaultFilterState,
  matchesProjectFilter,
  parseFilterParams,
  serializeFilterParams,
} from './projectFilter';

const root = document.querySelector<HTMLElement>('[data-pb]');
if (root) setup(root);

function setup(root: HTMLElement) {
  root.setAttribute('data-ready', '');
  const items = [...root.querySelectorAll<HTMLAnchorElement>('[data-pb-item]')];
  const panels = new Map([...root.querySelectorAll<HTMLElement>('.pb-panel')].map(p => [p.id, p]));
  const catFilters = [...root.querySelectorAll<HTMLButtonElement>('.pb-filter[data-filter]')];
  const tagFilters = [...root.querySelectorAll<HTMLButtonElement>('.pb-filter[data-tag-filter]')];
  const searchInput = root.querySelector<HTMLInputElement>('[data-pb-search]');
  const clearBtn = root.querySelector<HTMLButtonElement>('[data-pb-clear]');
  const resetBtn = root.querySelector<HTMLButtonElement>('[data-pb-reset]');
  const emptyResetBtn = root.querySelector<HTMLButtonElement>('[data-pb-empty-reset]');
  const countEl = root.querySelector<HTMLElement>('[data-pb-count]');
  const emptyEl = root.querySelector<HTMLElement>('.pb-empty')!;
  const narrow = matchMedia('(max-width: 900px)');

  const validCats = new Set(catFilters.map(f => f.dataset.filter!).filter(v => v !== 'all'));
  const validTags = new Set(tagFilters.map(f => f.dataset.tagFilter!).filter(v => v !== 'all'));

  const initial = parseFilterParams(location.search, validCats, validTags);
  let cat = initial.cat;
  let tag = initial.tag;
  let q = initial.q;

  function setStage(panel: HTMLElement, n: number) {
    panel.dataset.stage = String(n);
    panel.querySelectorAll<HTMLButtonElement>('.pb-step').forEach(b =>
      b.setAttribute('aria-pressed', String(Number(b.dataset.step) === n)),
    );
  }

  function show(id: string, scroll = false) {
    const panel = panels.get(id);
    if (!panel) return;
    panels.forEach((p, key) => {
      const on = key === id;
      p.toggleAttribute('data-active', on);
      if (!on) p.querySelectorAll<HTMLDetailsElement>('details.play[open]').forEach(d => { d.open = false; });
    });
    items.forEach(a => a.setAttribute('aria-current', String(a.dataset.pbItem === id)));
    if (!panel.dataset.stage) setStage(panel, 1);
    if (scroll && narrow.matches) {
      panel.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  function syncUrl(preserveHash = true) {
    const nextSearch = serializeFilterParams(location.search, { cat, tag, q });
    const nextHash = preserveHash ? location.hash : '';
    const nextUrl = location.pathname + nextSearch + nextHash;
    if (nextUrl !== location.pathname + location.search + location.hash) {
      history.replaceState(null, '', nextUrl);
    }
    window.dispatchEvent(new CustomEvent('dl:filters-changed'));
  }

  function syncButtons() {
    catFilters.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === cat)));
    tagFilters.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tagFilter === tag)));
    if (searchInput && searchInput.value !== q) searchInput.value = q;
    if (clearBtn) clearBtn.hidden = q.trim() === '';
    if (resetBtn) resetBtn.hidden = isDefaultFilterState({ cat, tag, q });
  }

  function updateCount(visibleCount: number) {
    if (!countEl) return;
    const tpl = countEl.dataset.template ?? '{n} / {total}';
    countEl.textContent = tpl.replace('{n}', String(visibleCount)).replace('{total}', String(items.length));
  }

  function applyFilters(syncHistory = true) {
    let first = '';
    let visibleCount = 0;
    const state = { cat, tag, q };
    items.forEach(a => {
      const li = a.parentElement!;
      const visible = matchesProjectFilter(
        {
          cat: li.dataset.cat ?? '',
          tags: (li.dataset.tags ?? '').split(' ').filter(Boolean),
          searchText: li.dataset.search ?? a.textContent ?? '',
        },
        state,
      );
      li.hidden = !visible;
      if (visible) {
        visibleCount += 1;
        if (!first) first = a.dataset.pbItem!;
      }
    });

    const isEmpty = visibleCount === 0;
    emptyEl.hidden = !isEmpty;
    root.toggleAttribute('data-empty', isEmpty);
    updateCount(visibleCount);
    syncButtons();

    if (isEmpty) {
      panels.forEach(p => {
        p.removeAttribute('data-active');
        p.querySelectorAll<HTMLDetailsElement>('details.play[open]').forEach(d => { d.open = false; });
      });
      items.forEach(a => a.setAttribute('aria-current', 'false'));
    } else {
      const current = items.find(a => a.getAttribute('aria-current') === 'true');
      if (!current || current.parentElement!.hidden) show(first);
    }

    if (syncHistory) syncUrl(true);
  }

  function resetFilters(focusSearch = false) {
    cat = 'all';
    tag = 'all';
    q = '';
    applyFilters(true);
    if (focusSearch) searchInput?.focus();
  }

  items.forEach(a => a.addEventListener('click', event => {
    event.preventDefault();
    const id = a.dataset.pbItem!;
    show(id, true);
    history.replaceState(null, '', location.pathname + location.search + '#' + id);
    window.dispatchEvent(new CustomEvent('dl:filters-changed'));
  }));

  panels.forEach(panel =>
    panel.querySelectorAll<HTMLButtonElement>('.pb-step').forEach(b =>
      b.addEventListener('click', () => setStage(panel, Number(b.dataset.step))),
    ),
  );

  catFilters.forEach(f => f.addEventListener('click', () => {
    cat = f.dataset.filter!;
    applyFilters(true);
  }));

  tagFilters.forEach(f => f.addEventListener('click', () => {
    tag = f.dataset.tagFilter!;
    applyFilters(true);
  }));

  searchInput?.addEventListener('input', () => {
    q = searchInput.value;
    applyFilters(true);
  });

  searchInput?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && q) {
      event.preventDefault();
      q = '';
      applyFilters(true);
    }
  });

  clearBtn?.addEventListener('click', () => {
    q = '';
    applyFilters(true);
    searchInput?.focus();
  });

  resetBtn?.addEventListener('click', () => resetFilters(false));
  emptyResetBtn?.addEventListener('click', () => resetFilters(false));

  // "#<project>-game" opens that project with its game running, so a game can be linked to directly.
  function openGameFromHash(hash: string) {
    const id = hash.endsWith('-game') ? hash.slice(0, -'-game'.length) : '';
    const panel = panels.get(id);
    const game = panel?.querySelector<HTMLDetailsElement>('details.play');
    if (!panel || !game) return false;
    if (items.find(a => a.dataset.pbItem === id)?.parentElement?.hidden) resetFilters(false);
    show(id);
    game.open = true;
    requestAnimationFrame(() =>
      game.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
    );
    return true;
  }

  root.querySelectorAll<HTMLAnchorElement>('[data-open-game]').forEach(a => a.addEventListener('click', event => {
    event.preventDefault();
    history.replaceState(null, '', location.pathname + location.search + a.hash);
    openGameFromHash(a.hash.slice(1));
  }));

  const fromHash = location.hash.slice(1);
  if (!openGameFromHash(fromHash)) {
    applyFilters(false);
    if (panels.has(fromHash)) {
      if (items.find(a => a.dataset.pbItem === fromHash)?.parentElement?.hidden) resetFilters(false);
      show(fromHash);
    }
  } else {
    updateCount(items.filter(a => !a.parentElement!.hidden).length);
    syncButtons();
  }

  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (!openGameFromHash(h) && panels.has(h)) {
      if (items.find(a => a.dataset.pbItem === h)?.parentElement?.hidden) resetFilters(false);
      show(h);
    }
  });
}
