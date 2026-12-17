/**
 * Global Cmd/Ctrl+K Command Palette (al-folio + Linear Docs style).
 * Pure DOM construction (zero innerHTML), bilingual (EN = 0 CJK), read-only safe.
 */
import { PROJECTS } from '../data/projects';
import { projectContent } from '../data/projectContent';
import { publicEmail } from '../data/publicLinks';
import { withReadOnlyHref } from './readOnlyClient';

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  keywords: string;
  run: () => void;
}

const zh = document.documentElement.lang.startsWith('zh');
const tx = (en: string, cn: string) => (zh ? cn : en);
const isHome = location.pathname === '/' || location.pathname === '/zh/' || location.pathname === '/zh';
const homePrefix = zh ? '/zh/' : '/';

function navigateTo(href: string) {
  window.location.assign(withReadOnlyHref(href));
}

function jumpOrNavigate(hash: string) {
  if (isHome) {
    const target = document.getElementById(hash.replace(/^#/, ''));
    if (target) {
      history.replaceState(null, '', location.pathname + location.search + '#' + target.id);
      if (target.classList.contains('pb-panel')) {
        const listLink = document.querySelector<HTMLAnchorElement>(`[data-pb-item="${target.id}"]`);
        listLink?.click();
      }
      target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      return;
    }
  }
  navigateTo(`${homePrefix}${hash.startsWith('#') ? hash : '#' + hash}`);
}

function buildItems(): PaletteItem[] {
  const items: PaletteItem[] = [];

  const gNav = tx('Navigation', '站点导航');
  const gPub = tx('Publications & BibTeX', '论文与 BibTeX');
  const gProj = tx('Featured Projects (16)', '精选项目（16）');
  const gAct = tx('Quick Actions', '快捷操作');

  const navTargets: Array<[string, string, string, string]> = [
    ['nav-home', tx('Home', '个人主页'), homePrefix, 'home about overview'],
    ['nav-pubs', tx('Publications & BibTeX', '论文与 BibTeX 直考'), '#publications', 'papers bibtex doi scholar'],
    ['nav-projects', tx('Projects (16)', '16 项精选项目'), '#projects', 'projects hardware stm32 robotics'],
    ['nav-verify', tx('Identity Verification (/verify)', '身份核验与同名区分 (/verify)'), zh ? '/zh/verify/' : '/verify/', 'verify homonym orcid official'],
    ['nav-message', tx('Guestbook & Messages', '访客留言板'), zh ? '/zh/message/' : '/message/', 'message guestbook contact wall'],
    ['nav-cv', tx('Academic CV (Print / PDF)', '学术简历（打印 / PDF）'), zh ? '/zh/cv/' : '/cv/', 'cv resume pdf'],
    ['nav-lab', tx('Robot Source Search Lab', '机器人寻源实验'), zh ? '/zh/lab/' : '/lab/', 'robot search simulation bayesian'],
    ['nav-pid', tx('PID Tuning Challenge', 'PID 调参挑战'), zh ? '/zh/pid/' : '/pid/', 'pid control tuning'],
    ['nav-hi', tx('Digital Contact Card', '电子名片'), zh ? '/zh/hi/' : '/hi/', 'vcard qr card'],
  ];

  for (const [id, title, href, keywords] of navTargets) {
    items.push({
      id,
      group: gNav,
      title,
      subtitle: href,
      keywords: `${title} ${href} ${keywords}`.toLowerCase(),
      run: () => (href.startsWith('#') ? jumpOrNavigate(href) : navigateTo(href)),
    });
  }

  const pubEntries: Array<[string, string, string]> = [
    ['ccc-2026', 'Dual Control for Multi-Robot Source Seeking with Consensus Mean Fusion and Safety Projection', 'CCC 2026 · First author · li2026consensus'],
    ['iai-2026', 'Trace-Weighted Event-Triggered Mean Fusion for Efficient Multi-Robot Source Seeking', 'IAI 2026 · First author · Best Paper Finalist · li2026trace'],
    ['neurocomputing-2026', 'Load Balancing for Large Language Model Inference Serving: A Control and Learning Oriented Survey', 'Neurocomputing 2026 · Co-author · ma2026load'],
    ['ifac-2026', 'Multi-Objective Pipeline Scheduling for LLM Inference in Heterogeneous DePIN', 'IFAC WC 2026 · Co-author · ma2026pipeline'],
  ];

  for (const [pubId, title, subtitle] of pubEntries) {
    items.push({
      id: `pub-${pubId}`,
      group: gPub,
      title,
      subtitle: `${subtitle} · ${tx('Open BibTeX drawer', '打开 BibTeX 检视器')}`,
      keywords: `${pubId} ${title} ${subtitle} bibtex cite`.toLowerCase(),
      run: () => {
        if (isHome) {
          jumpOrNavigate('#publications');
          window.dispatchEvent(new CustomEvent('dl:open-bibtex', { detail: { id: pubId } }));
        } else {
          navigateTo(`${homePrefix}?bib=${encodeURIComponent(pubId)}#publications`);
        }
      },
    });
  }

  const projList = projectContent(zh ? 'zh' : 'en');
  for (const meta of PROJECTS) {
    const p = projList.find(c => c.id === meta.id);
    if (!p) continue;
    items.push({
      id: `proj-${meta.id}`,
      group: gProj,
      title: p.title,
      subtitle: `${p.date} · ${p.stack.slice(0, 3).join(' · ')}`,
      keywords: `${meta.id} ${p.title} ${p.context} ${p.stack.join(' ')} ${meta.cat} ${meta.tags.join(' ')}`.toLowerCase(),
      run: () => jumpOrNavigate('#' + meta.id),
    });
  }

  items.push({
    id: 'act-theme',
    group: gAct,
    title: tx('Toggle Light / Dark Theme', '切换浅色 / 深色主题'),
    subtitle: tx('Switch color theme immediately', '立即切换界面明暗主题'),
    keywords: 'theme dark light mode appearance',
    run: () => {
      const btn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
      btn?.click();
    },
  });

  items.push({
    id: 'act-lang',
    group: gAct,
    title: tx('Switch Language to Chinese (ZH)', '切换语言为英文 (English)'),
    subtitle: tx('Keep current page and filters', '保留当前页面与筛选状态'),
    keywords: 'language english zh chinese locale switch',
    run: () => {
      const langLink = document.querySelector<HTMLAnchorElement>('#home-language, #tool-language');
      if (langLink) navigateTo(langLink.getAttribute('href') || (zh ? '/' : '/zh/'));
      else navigateTo(zh ? '/' : '/zh/');
    },
  });

  items.push({
    id: 'act-download-bib',
    group: gAct,
    title: tx('Download All Publications (.bib)', '导出全部论文 BibTeX (.bib)'),
    subtitle: 'donglin-li-publications.bib',
    keywords: 'download export bibtex all publications file',
    run: () => {
      const a = document.createElement('a');
      a.href = '/publications.bib';
      a.download = 'donglin-li-publications.bib';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 500);
    },
  });

  items.push({
    id: 'act-copy-email',
    group: gAct,
    title: tx(`Copy Public Email (${publicEmail})`, `复制公开邮箱（${publicEmail}）`),
    subtitle: tx('Copy academic contact address to clipboard', '将公开学术邮箱复制到剪贴板'),
    keywords: `email copy mail ${publicEmail}`,
    run: () => {
      void navigator.clipboard?.writeText(publicEmail).catch(() => {});
    },
  });

  return items;
}

function initCommandPalette() {
  const catalog = buildItems();

  const backdrop = document.createElement('div');
  backdrop.className = 'cmdk-backdrop';
  backdrop.hidden = true;
  backdrop.setAttribute('data-no-fx', '');

  const dialog = document.createElement('div');
  dialog.className = 'cmdk-dialog';
  dialog.id = 'command-palette';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', tx('Quick command palette', '全站速达命令面板'));
  dialog.setAttribute('data-no-fx', '');
  dialog.setAttribute('data-readonly-safe', '');
  dialog.hidden = true;

  const head = document.createElement('div');
  head.className = 'cmdk-head';

  const input = document.createElement('input');
  input.type = 'search';
  input.id = 'cmdk-input';
  input.className = 'cmdk-input';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('data-readonly-safe', '');
  input.setAttribute('aria-label', tx('Search pages, papers, projects, or actions', '搜索页面、论文、项目或快捷操作'));
  input.placeholder = tx('Jump to page, paper, project, or action…', '直达页面、论文、16 项精选项目或操作…');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'cmdk-close';
  closeBtn.setAttribute('aria-label', tx('Close command palette (Esc)', '关闭命令面板 (Esc)'));
  closeBtn.textContent = 'Esc';

  head.append(input, closeBtn);

  const list = document.createElement('ul');
  list.className = 'cmdk-list';
  list.setAttribute('role', 'listbox');

  const foot = document.createElement('div');
  foot.className = 'cmdk-foot';
  const hint = document.createElement('span');
  hint.textContent = tx('Up/Down to select · Enter to run · Esc to close', '方向键选择 · Enter 执行 · Esc 关闭');
  foot.append(hint);

  dialog.append(head, list, foot);
  document.body.append(backdrop, dialog);

  let filtered: PaletteItem[] = catalog;
  let activeIndex = 0;
  let prevFocus: HTMLElement | null = null;

  function render() {
    list.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement('li');
      empty.className = 'cmdk-empty';
      empty.textContent = tx('No matching command, paper, or project.', '没有匹配的页面、论文或项目。');
      list.append(empty);
      return;
    }

    let lastGroup = '';
    filtered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const heading = document.createElement('li');
        heading.className = 'cmdk-group';
        heading.setAttribute('role', 'presentation');
        heading.textContent = item.group;
        list.append(heading);
      }
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(idx === activeIndex));

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmdk-item';
      if (idx === activeIndex) btn.setAttribute('data-active', 'true');

      const title = document.createElement('span');
      title.className = 'cmdk-item-title';
      title.textContent = item.title;
      const sub = document.createElement('span');
      sub.className = 'cmdk-item-sub';
      sub.textContent = item.subtitle;

      btn.append(title, sub);
      btn.addEventListener('click', () => {
        close();
        item.run();
      });
      btn.addEventListener('pointerenter', () => {
        activeIndex = idx;
        syncActive();
      });

      li.append(btn);
      list.append(li);
    });
  }

  function syncActive() {
    const btns = list.querySelectorAll<HTMLButtonElement>('.cmdk-item');
    btns.forEach((b, i) => {
      const on = i === activeIndex;
      b.toggleAttribute('data-active', on);
      b.parentElement?.setAttribute('aria-selected', String(on));
      if (on) b.scrollIntoView({ block: 'nearest' });
    });
  }

  function filter(query: string) {
    const q = query.trim().toLowerCase().replace(/\s+/g, ' ');
    filtered = !q
      ? catalog
      : catalog.filter(item => q.split(' ').every(tok => item.keywords.includes(tok)));
    activeIndex = 0;
    render();
  }

  function open() {
    if (!dialog.hidden) return;
    prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    backdrop.hidden = false;
    dialog.hidden = false;
    document.documentElement.classList.add('cmdk-open');
    input.value = '';
    filter('');
    input.focus();
  }

  function close() {
    if (dialog.hidden) return;
    dialog.hidden = true;
    backdrop.hidden = true;
    document.documentElement.classList.remove('cmdk-open');
    if (prevFocus && prevFocus.isConnected) prevFocus.focus();
  }

  input.addEventListener('input', () => filter(input.value));
  input.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || (event.ctrlKey && event.key === 'n')) {
      event.preventDefault();
      if (filtered.length) {
        activeIndex = (activeIndex + 1) % filtered.length;
        syncActive();
      }
    } else if (event.key === 'ArrowUp' || (event.ctrlKey && event.key === 'p')) {
      event.preventDefault();
      if (filtered.length) {
        activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
        syncActive();
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = filtered[activeIndex];
      if (chosen) {
        close();
        chosen.run();
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  });

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);

  document.querySelectorAll<HTMLButtonElement>('[data-cmdk-open]').forEach(btn => {
    btn.hidden = false;
    btn.addEventListener('click', open);
  });

  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.hidden) open();
      else close();
    } else if (event.key === 'Escape' && !dialog.hidden) {
      event.preventDefault();
      close();
    }
  });
}

initCommandPalette();
