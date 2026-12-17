/**
 * Pure helpers for publication high-density filtering, BibTeX citekey parsing,
 * safe syntax tokenization (zero innerHTML), and client-side .bib downloads.
 */

export type PubTrack = 'all' | 'edge-ai' | 'multi-robot';
export type PubKind = 'all' | 'first-author' | 'co-author' | 'journal' | 'conference';

export interface PubFilterItem {
  id: string;
  year: string;
  track: 'edge-ai' | 'multi-robot';
  venueType: 'journal' | 'conference';
  firstAuthor: boolean;
  searchText: string;
}

export interface PubFilterState {
  track: PubTrack;
  kind: PubKind;
  year: string;
  q: string;
}

export interface BibToken {
  type: 'entry' | 'key' | 'field' | 'value' | 'punct' | 'text';
  text: string;
}

export function extractCiteKey(bibtex: string | undefined, fallbackId: string): string {
  const match = bibtex?.match(/^@\w+\s*\{\s*([^,\s]+)\s*,/m);
  const raw = match?.[1]?.trim() || fallbackId;
  return raw.replace(/[^A-Za-z0-9_.-]/g, '') || fallbackId;
}

export function singleBibFilename(bibtex: string | undefined, fallbackId: string): string {
  return `${extractCiteKey(bibtex, fallbackId)}.bib`;
}

export function matchesPublicationFilter(item: PubFilterItem, state: PubFilterState): boolean {
  if (state.track !== 'all' && item.track !== state.track) return false;
  if (state.year !== 'all' && item.year !== state.year) return false;
  if (state.kind === 'first-author' && !item.firstAuthor) return false;
  if (state.kind === 'co-author' && item.firstAuthor) return false;
  if (state.kind === 'journal' && item.venueType !== 'journal') return false;
  if (state.kind === 'conference' && item.venueType !== 'conference') return false;

  const q = state.q.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!q) return true;
  const hay = item.searchText.toLowerCase();
  return q.split(' ').every(tok => hay.includes(tok));
}

export function isDefaultPubFilter(state: PubFilterState): boolean {
  return state.track === 'all' && state.kind === 'all' && state.year === 'all' && state.q.trim() === '';
}

/**
 * Pure line-by-line BibTeX syntax tokenizer for safe DOM rendering (no innerHTML).
 */
export function tokenizeBibtex(bibtex: string): BibToken[][] {
  const lines = bibtex.trim().split(/\r?\n/);
  return lines.map(line => {
    const header = line.match(/^(@\w+)(\{)([^,]+)(,.*)$/);
    if (header) {
      return [
        { type: 'entry', text: header[1] },
        { type: 'punct', text: header[2] },
        { type: 'key', text: header[3] },
        { type: 'punct', text: header[4] },
      ];
    }
    const field = line.match(/^(\s*)([a-zA-Z0-9_-]+)(\s*=\s*)(.+?)(,?)$/);
    if (field) {
      const tokens: BibToken[] = [];
      if (field[1]) tokens.push({ type: 'text', text: field[1] });
      tokens.push({ type: 'field', text: field[2] });
      tokens.push({ type: 'punct', text: field[3] });
      tokens.push({ type: 'value', text: field[4] });
      if (field[5]) tokens.push({ type: 'punct', text: field[5] });
      return tokens;
    }
    if (line.trim() === '}') {
      return [{ type: 'punct', text: line }];
    }
    return [{ type: 'text', text: line }];
  });
}

export function triggerBibDownload(filename: string, content: string): void {
  const normalized = content.trimEnd() + '\n';
  const blob = new Blob([normalized], { type: 'application/x-bibtex; charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}
