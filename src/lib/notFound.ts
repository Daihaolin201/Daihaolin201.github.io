/** Pure language-detection helper for the bilingual 404 page (shared by client and unit tests). */

export function detectNotFoundLang(pathname: string, navigatorLang = ''): 'en' | 'zh' {
  if (/^\/zh(?:\/|$)/i.test(pathname)) return 'zh';
  if (/^\/(cv|lab|pid|hi|message|verify|pgr)(?:\/|$)/i.test(pathname)) return 'en';
  if (/^zh\b/i.test(navigatorLang)) return 'zh';
  return 'en';
}

export function sanitizeDisplayPath(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed) return '/';
  return trimmed.length > 96 ? trimmed.slice(0, 93) + '…' : trimmed;
}
