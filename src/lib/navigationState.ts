/** Pure helpers for home-page scroll-spy and bilingual anchor/query preservation. */

export interface SectionBox {
  id: string;
  top: number;
  bottom: number;
}

/**
 * Picks the active top-level section for the sticky navigation bar.
 * Works reliably for both very tall sections (e.g. 16-project showcase) and short footer sections (#contact).
 */
export function pickActiveSectionId(
  sections: readonly SectionBox[],
  lineY: number,
  scrollY: number,
  maxScroll: number,
  viewportHeight: number,
): string | null {
  if (sections.length === 0) return null;
  if (maxScroll > 0 && maxScroll - scrollY <= 4) {
    return sections[sections.length - 1].id;
  }
  if (scrollY < 8) {
    const first = sections[0];
    return first.top <= lineY ? first.id : null;
  }

  let active: string | null = null;
  for (const sec of sections) {
    if (sec.top <= lineY) {
      active = sec.id;
    } else {
      if (!active && sec.top < viewportHeight * 0.6) active = sec.id;
      break;
    }
  }
  return active;
}

/**
 * Builds the alternate-language URL preserving non-empty query filters (e.g. ?cat=hardware&q=pcb)
 * and the current section/entry anchor (#projects, #publications, etc.).
 */
export function buildAlternateHref(
  alternatePath: string,
  currentSearch: string,
  anchorId: string | null,
): string {
  const path = alternatePath || '/';
  const search = currentSearch && currentSearch !== '?' ? currentSearch : '';
  const hash = anchorId ? '#' + anchorId.replace(/^#/, '') : '';
  return path + search + hash;
}
