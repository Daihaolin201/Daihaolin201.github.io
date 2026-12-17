/**
 * Client-side read-only enforcement.
 * Mirrors the Worker's fail-closed query parser (&/; split, case-insensitive, >128 params or >4096B).
 * In read-only mode: hides and disables all write forms/controls and preserves the read-only query across internal links.
 */
import { evaluateReadOnlyQuery } from './readOnlyPolicy';

const roDecision = evaluateReadOnlyQuery(window.location.search);

export function isReadOnlyMode(): boolean {
  return roDecision.readOnly;
}

export function getReadOnlyReason(): string | null {
  return roDecision.reason;
}

/** Returns a safe query string fragment representing the current read-only state for link propagation. */
export function buildReadOnlyQuery(): string {
  if (!roDecision.readOnly) return '';
  const raw = window.location.search;
  if (raw && raw.length <= 256 && evaluateReadOnlyQuery(raw).readOnly) {
    return raw.startsWith('?') ? raw.slice(1) : raw;
  }
  return 'mode=ro';
}

export function withReadOnlyHref(href: string): string {
  if (!roDecision.readOnly || !href) return href;
  if (href.startsWith('#') || /^(?:mailto:|tel:|javascript:|data:|blob:)/i.test(href)) return href;
  try {
    const target = new URL(href, window.location.href);
    if (target.origin !== window.location.origin) return href;
    if (evaluateReadOnlyQuery(target.search).readOnly) return href;
    const roQuery = buildReadOnlyQuery();
    const existing = target.search.startsWith('?') ? target.search.slice(1) : '';
    const merged = existing ? `${existing}&${roQuery}` : roQuery;
    const isRelative = !/^[a-z][a-z0-9+.-]*:/i.test(href);
    return isRelative
      ? `${target.pathname}?${merged}${target.hash}`
      : `${target.origin}${target.pathname}?${merged}${target.hash}`;
  } catch {
    return href;
  }
}

export function enforceReadOnlyDom(root: ParentNode = document): void {
  if (!roDecision.readOnly) return;
  document.documentElement.dataset.readonly = '1';

  const writeContainers = root.querySelectorAll<HTMLElement>(
    '[data-write-control], form:not([data-readonly-safe]), [data-moderation-trigger], [data-moderation-panel]',
  );
  writeContainers.forEach(el => {
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('inert', '');
    if (el instanceof HTMLButtonElement || el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
      el.disabled = true;
      el.setAttribute('aria-disabled', 'true');
    }
    el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement>(
      'input, textarea, select, button',
    ).forEach(ctrl => {
      ctrl.disabled = true;
      ctrl.setAttribute('aria-disabled', 'true');
      ctrl.hidden = true;
    });
  });

  root.querySelectorAll<HTMLElement>('[data-readonly-banner]').forEach(banner => {
    banner.hidden = false;
  });

  root.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(link => {
    if (link.hasAttribute('download')) return;
    const rawHref = link.getAttribute('href');
    if (!rawHref) return;
    const next = withReadOnlyHref(rawHref);
    if (next !== rawHref) link.setAttribute('href', next);
  });
}

if (roDecision.readOnly) {
  enforceReadOnlyDom(document);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => enforceReadOnlyDom(document), { once: true });
  }
}
