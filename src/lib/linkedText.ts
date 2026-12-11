import { inlineLinks } from '../data/publicLinks.ts';

export type TextSegment = { text: string; href?: string };

export function isExternalHref(href?: string): boolean {
  return typeof href === 'string' && /^https?:\/\//i.test(href);
}

/**
 * Splits plain text into safe literal segments using an explicit allowlist of
 * HTTPS entity links. Returns structured data only (no HTML strings).
 */
export function splitLinkedText(text: string): TextSegment[] {
  const input = String(text ?? '');
  if (!input) return [];
  const entries = inlineLinks.filter(
    item => item.label && typeof item.href === 'string' && item.href.startsWith('https://')
  );
  if (!entries.length) return [{ text: input }];

  const segments: TextSegment[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    let bestIdx = -1;
    let bestEntry: { label: string; href: string } | undefined;

    for (const entry of entries) {
      const idx = input.indexOf(entry.label, cursor);
      if (idx === -1) continue;
      if (
        bestIdx === -1 ||
        idx < bestIdx ||
        (idx === bestIdx && entry.label.length > (bestEntry?.label.length ?? 0))
      ) {
        bestIdx = idx;
        bestEntry = entry;
      }
    }

    if (bestIdx === -1 || !bestEntry) {
      segments.push({ text: input.slice(cursor) });
      break;
    }
    if (bestIdx > cursor) {
      segments.push({ text: input.slice(cursor, bestIdx) });
    }
    segments.push({ text: bestEntry.label, href: bestEntry.href });
    cursor = bestIdx + bestEntry.label.length;
  }

  return segments;
}
