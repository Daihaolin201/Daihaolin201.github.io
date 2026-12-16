/** Pure helpers for home-page scroll-spy and bilingual anchor/query preservation. */

export interface SectionBox {
  id: string;
  top: number;
  bottom: number;
}

export interface HashAnchorContext {
  isActiveProject: boolean;
  rectTop: number;
  rectBottom: number;
  navBottom: number;
  scrollY: number;
  maxScroll: number;
  viewportHeight: number;
}

/**
 * Picks the active top-level section for the sticky navigation bar.
 * Sorts a copy by `top` ascending so menu/DOM order mismatches can never trigger premature break.
 */
export function pickActiveSectionId(
  sections: readonly SectionBox[],
  lineY: number,
  scrollY: number,
  maxScroll: number,
  viewportHeight: number,
): string | null {
  if (sections.length === 0) return null;
  const ordered = [...sections].sort((a, b) => a.top - b.top);
  if (maxScroll > 0 && maxScroll - scrollY <= 4) {
    return ordered[ordered.length - 1].id;
  }
  if (scrollY < 8) {
    const first = ordered[0];
    return first.top <= lineY ? first.id : null;
  }

  let active: string | null = null;
  for (const sec of ordered) {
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
 * Decides whether an explicit URL hash anchor (such as a clicked project `#huawei-arena-2026`
 * or section `#publications`) should be preserved when switching language.
 * Active project panels intersecting the viewport (including the lower half) are preserved verbatim.
 */
export function shouldPreserveHashAnchor(ctx: HashAnchorContext): boolean {
  if (ctx.isActiveProject && ctx.rectTop < ctx.viewportHeight && ctx.rectBottom > ctx.navBottom) {
    return true;
  }
  const landing = Math.min(ctx.maxScroll, Math.max(0, ctx.scrollY + ctx.rectTop - ctx.navBottom));
  if (Math.abs(ctx.scrollY - landing) < 120) return true;
  return ctx.rectTop >= -40 && ctx.rectTop <= ctx.viewportHeight * 0.5;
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
