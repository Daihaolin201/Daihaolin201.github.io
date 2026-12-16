import { buildAlternateHref, pickActiveSectionId, shouldPreserveHashAnchor } from './navigationState';

const header = document.querySelector<HTMLElement>('.top-nav')!;
const main = document.querySelector<HTMLElement>('main')!;
const languageLink = document.querySelector<HTMLAnchorElement>('#home-language')!;
const menu = header.querySelector<HTMLElement>('#menu')!;
const toggle = header.querySelector<HTMLButtonElement>('.menu-toggle')!;
const backToTop = document.querySelector<HTMLButtonElement>('#back-to-top');
const alternatePath = languageLink.pathname;
const mobile = matchMedia('(max-width: 1100px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const anchors = [...main.querySelectorAll<HTMLElement>('section[id], article[id]')];
const menuLinks = [...menu.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
const navSections = menuLinks
  .map(a => document.getElementById(a.getAttribute('href')!.slice(1)))
  .filter((el): el is HTMLElement => el !== null);

let navLockId: string | null = null;
let navLockUntil = 0;

function setMenu(open: boolean) {
  header.toggleAttribute('data-expanded', open);
  toggle.setAttribute('aria-expanded', String(open));
}

function resizeNavigation() {
  const clearance = Math.ceil(header.getBoundingClientRect().bottom) + 12;
  document.documentElement.style.setProperty('--home-nav-clearance', clearance + 'px');
}

function setActiveNav(activeId: string | null) {
  for (const link of menuLinks) {
    const isCurrent = activeId !== null && link.getAttribute('href') === '#' + activeId;
    link.setAttribute('aria-current', isCurrent ? 'true' : 'false');
  }
}

function currentNavLine() {
  const top = header.getBoundingClientRect().bottom + 14;
  return { top, line: top + Math.min(110, innerHeight * 0.14) };
}

function updateScrollSpy() {
  if (navLockId && performance.now() < navLockUntil) {
    setActiveNav(navLockId);
    return;
  }
  navLockId = null;
  const { line } = currentNavLine();
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const boxes = navSections.map(el => {
    const r = el.getBoundingClientRect();
    return { id: el.id, top: r.top, bottom: r.bottom };
  });
  const active = pickActiveSectionId(boxes, line, window.scrollY, maxScroll, innerHeight);
  setActiveNav(active);
}

function updateBackToTop() {
  if (!backToTop) return;
  const show = window.scrollY > Math.max(420, innerHeight * 0.85);
  backToTop.hidden = !show;
}

// Choose the content just beneath the fixed menu, including a publication or
// project within a longer section. A fragment from an earlier jump can be stale.
function resolveReadingAnchor(): string | null {
  const { top, line } = currentNavLine();
  const hashId = location.hash ? location.hash.slice(1) : '';
  const current = hashId ? document.getElementById(hashId) : null;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);

  // If URL carries an explicit known anchor and it is either an active project panel
  // intersecting the viewport (including the lower half) or near its landing position,
  // preserve that anchor verbatim.
  if (current && anchors.includes(current)) {
    const rect = current.getBoundingClientRect();
    const isActiveProject = current.matches('.pb-panel[data-active]');
    if (shouldPreserveHashAnchor({
      isActiveProject,
      rectTop: rect.top,
      rectBottom: rect.bottom,
      navBottom: top,
      scrollY: window.scrollY,
      maxScroll,
      viewportHeight: innerHeight,
    })) {
      return current.id;
    }
  }

  if (window.scrollY < 8 || main.getBoundingClientRect().top > innerHeight) {
    return current && anchors.includes(current) ? current.id : null;
  }

  if (maxScroll > 0 && maxScroll - window.scrollY <= 4 && document.getElementById('contact')) {
    return 'contact';
  }

  let chosen: HTMLElement | undefined;
  for (const anchor of anchors) {
    const rect = anchor.getBoundingClientRect();
    if (rect.height === 0 && rect.width === 0) continue; // skip inactive hidden project panels
    if (rect.top > line) {
      if (!chosen && rect.top < innerHeight) chosen = anchor;
      break;
    }
    if (rect.bottom >= top) chosen = anchor;
  }
  return chosen ? chosen.id : null;
}

function updateReadingLink() {
  const anchorId = resolveReadingAnchor();
  languageLink.href = buildAlternateHref(alternatePath, location.search, anchorId);
}

header.setAttribute('data-disclosure', '');
toggle.hidden = false;
toggle.addEventListener('click', () => setMenu(!header.hasAttribute('data-expanded')));
menu.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
  if (link) {
    navLockId = link.getAttribute('href')!.slice(1);
    navLockUntil = performance.now() + 900;
    setActiveNav(navLockId);
  }
  setMenu(false);
});
document.addEventListener('click', event => {
  if (event.target instanceof Node && !header.contains(event.target)) setMenu(false);
});
header.addEventListener('focusout', event => {
  if (event.relatedTarget instanceof Node && !header.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.hasAttribute('data-expanded')) {
    setMenu(false);
    toggle.focus();
  }
});
mobile.addEventListener('change', () => setMenu(false));
new ResizeObserver(resizeNavigation).observe(header);
resizeNavigation();

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    const brand = header.querySelector<HTMLElement>('.brand');
    if (brand && document.activeElement === backToTop) brand.focus({ preventScroll: true });
  });
}

let scrollTick = 0;
function onScrollFrame() {
  scrollTick = 0;
  updateScrollSpy();
  updateBackToTop();
  updateReadingLink();
}
window.addEventListener('scroll', () => {
  if (!scrollTick) scrollTick = requestAnimationFrame(onScrollFrame);
}, { passive: true });
window.addEventListener('resize', () => {
  resizeNavigation();
  updateScrollSpy();
  updateBackToTop();
}, { passive: true });

const withFragment = location.hash ? document.getElementById(location.hash.slice(1)) : null;
if (withFragment && anchors.includes(withFragment)) {
  languageLink.href = buildAlternateHref(alternatePath, location.search, withFragment.id);
  const topSection = withFragment.closest<HTMLElement>('section[id]');
  if (topSection) setActiveNav(topSection.id);
}
for (const event of ['focus', 'pointerenter', 'pointerdown', 'click', 'contextmenu']) {
  languageLink.addEventListener(event, updateReadingLink);
}
window.addEventListener('hashchange', () => {
  updateScrollSpy();
  updateReadingLink();
});
window.addEventListener('dl:filters-changed', updateReadingLink);

updateScrollSpy();
updateBackToTop();
updateReadingLink();
