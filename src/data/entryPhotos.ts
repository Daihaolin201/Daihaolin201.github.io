// Inline field photos attached to existing HomePage entries only (excluded from CV, UoM page and LaTeX CV).
import type { Language } from './siteTools.ts';

export type EntryPhotoFocus = 'award' | 'team' | 'top' | 'upper';

export type EntryPhoto = {
  entryId: 'ccc-2026' | 'poster-first' | 'student-ambassador';
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  focus?: EntryPhotoFocus;
};

export function entryPhotos(lang: Language): Record<string, EntryPhoto> {
  const zh = lang === 'zh';
  const t = (en: string, cn: string) => (zh ? cn : en);
  const items: EntryPhoto[] = [
    {
      entryId: 'ccc-2026',
      src: '/images/moment-ccc-talk.webp',
      width: 1440,
      height: 1079,
      alt: t(
        'Donglin Li at the lectern presenting the Consensus PF-DCEE multi-robot Bayesian dual-control paper at CCC 2026',
        '李栋林在 CCC 2026 分会场讲台口头报告多机器人贝叶斯对偶控制论文'
      ),
      caption: t(
        'Oral presentation at CCC 2026: multi-robot Bayesian dual control with consensus mean fusion.',
        'CCC 2026 分会场口头报告多机器人贝叶斯对偶控制论文。'
      ),
    },
    {
      entryId: 'poster-first',
      src: '/images/moment-pgr-poster-award.webp',
      width: 1440,
      height: 1305,
      alt: t(
        'Donglin Li receiving the First Prize Best Poster Award certificate on stage at the UoM EEE PGR Conference 2025',
        '李栋林在曼彻斯特大学 EEE 2025 研究生研究会议舞台领取海报一等奖证书'
      ),
      caption: t(
        'Receiving First Prize Best Poster Award at the UoM EEE PGR Conference 2025.',
        '获颁曼彻斯特大学 EEE 2025 研究生研究会议海报一等奖。'
      ),
      focus: 'team',
    },
    {
      entryId: 'student-ambassador',
      src: '/images/moment-student-ambassador.webp',
      width: 1440,
      height: 1080,
      alt: t(
        'University of Manchester Student and PGR Ambassador team on the main steps of the MECD engineering building',
        '曼彻斯特大学学生大使与博士生大使团队在 MECD 工程大楼阶梯大厅合影'
      ),
      caption: t(
        'University of Manchester Student & PGR Ambassador team at MECD.',
        '曼彻斯特大学学生大使与博士生大使团队（MECD 工程大楼）。'
      ),
    },
  ];
  return Object.fromEntries(items.map(item => [item.entryId, item]));
}
