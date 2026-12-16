import { detectNotFoundLang, sanitizeDisplayPath } from './notFound';

const root = document.querySelector<HTMLElement>('[data-nf-root]');
if (root) {
  const pathEl = root.querySelector<HTMLElement>('[data-nf-path]');
  if (pathEl) {
    pathEl.textContent = sanitizeDisplayPath(location.pathname);
    pathEl.hidden = false;
  }

  const lang = detectNotFoundLang(location.pathname, navigator.language ?? '');
  const applyLang = (target: 'en' | 'zh') => {
    const zh = target === 'zh';
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    document.title = zh ? '页面未找到 · 李栋林' : 'Page not found · Donglin Li';
    root.dataset.nfLang = target;

    const h1 = document.querySelector<HTMLElement>('.tool-main > .intro h1');
    const desc = document.querySelector<HTMLElement>('.tool-main > .intro p');
    const brand = document.querySelector<HTMLAnchorElement>('.mast .identity');
    const brandSpan = brand?.querySelector<HTMLElement>('span');

    if (h1) h1.textContent = zh ? '找不到这个页面' : 'Page not found';
    if (desc) {
      desc.textContent = zh
        ? '网址可能有误，或页面已移动。可从下方直接返回主页或核心板块。'
        : 'The address may be mistyped, or the page has moved. Jump back to the home page or key sections below.';
    }
    if (brand) brand.href = zh ? '/zh/' : '/';
    if (brandSpan) brandSpan.textContent = zh ? '李栋林' : 'Donglin Li';

    root.querySelectorAll<HTMLElement>('[data-nf-copy]').forEach(el => {
      el.hidden = el.dataset.nfCopy !== target;
    });
    root.querySelectorAll<HTMLButtonElement>('[data-nf-switch]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.nfSwitch === target));
    });
  };

  root.querySelectorAll<HTMLButtonElement>('[data-nf-switch]').forEach(btn => {
    btn.hidden = false;
    btn.addEventListener('click', () => {
      applyLang(btn.dataset.nfSwitch === 'zh' ? 'zh' : 'en');
    });
  });

  applyLang(lang);
}
