/** Pure helpers for filtering the 16 projects by category, topic tag, and instant keyword search. */

export interface ProjectFilterState {
  cat: string;
  tag: string;
  q: string;
}

export interface FilterableProject {
  cat: string;
  tags: readonly string[];
  searchText: string;
}

export function normalizeQuery(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function matchesProjectFilter(
  project: FilterableProject,
  state: ProjectFilterState,
): boolean {
  if (state.cat !== 'all' && project.cat !== state.cat) return false;
  if (state.tag !== 'all' && !project.tags.includes(state.tag)) return false;
  const q = normalizeQuery(state.q);
  if (!q) return true;
  const haystack = project.searchText.toLowerCase();
  return q.split(' ').every(token => haystack.includes(token));
}

export function isDefaultFilterState(state: ProjectFilterState): boolean {
  return state.cat === 'all' && state.tag === 'all' && normalizeQuery(state.q) === '';
}

export function parseFilterParams(
  search: string,
  validCats: ReadonlySet<string>,
  validTags: ReadonlySet<string>,
): ProjectFilterState {
  const params = new URLSearchParams(search);
  const rawCat = params.get('cat') ?? 'all';
  const rawTag = params.get('tag') ?? 'all';
  const rawQ = (params.get('q') ?? '').slice(0, 80);
  return {
    cat: validCats.has(rawCat) ? rawCat : 'all',
    tag: validTags.has(rawTag) ? rawTag : 'all',
    q: rawQ,
  };
}

export function serializeFilterParams(
  currentSearch: string,
  state: ProjectFilterState,
): string {
  const params = new URLSearchParams(currentSearch);
  if (state.cat && state.cat !== 'all') params.set('cat', state.cat);
  else params.delete('cat');
  if (state.tag && state.tag !== 'all') params.set('tag', state.tag);
  else params.delete('tag');
  const q = state.q.trim();
  if (q) params.set('q', q);
  else params.delete('q');
  const out = params.toString();
  return out ? '?' + out : '';
}
