/* ---------------- Huawei Tech Arena 2026: Stress or Sweat? ---------------- */
export type StateLabel = 'rest' | 'stress' | 'activity';

export interface Segment {
  id: number;
  label: StateLabel;
  /** Heart rate in bpm; intentionally overlaps between stress, rest-after-exercise and exercise. */
  bpm: number;
  /** Pulse half-width (narrower under stress vasoconstriction). */
  pulseWidth: number;
  /** Phasic EDA swing in microsiemens. */
  edaSwing: number;
  /** Optical cadence peak amplitude (present during rhythmic exercise). */
  cadence: number;
  /** True when elevated resting HR after exercise mimics stress/exercise if only HR is inspected. */
  postExerciseRest: boolean;
  /** Elapsed time waiting for a label (seconds). */
  age: number;
  /** Progress along the 30 s look-ahead bar [0, 1]. */
  p: number;
  done: boolean;
}

export type Outcome = {
  type: 'right' | 'wrong' | 'miss';
  segment: Segment;
  choice?: StateLabel;
  points: number;
  levelUp: boolean;
};

export const LIVES = 3;
export const PER_LEVEL = 8;
export const LABELS: StateLabel[] = ['rest', 'stress', 'activity'];

export const judge = (expected: StateLabel, choice: StateLabel) => expected === choice;
export const levelFor = (correct: number) => 1 + Math.floor(correct / PER_LEVEL);
export const windowTime = (level: number) => Math.max(2.6, 5.2 - 0.35 * (level - 1));
export const multiplier = (combo: number) => Math.min(5, 1 + Math.floor(combo / 3));

/** Generate physiological clues for a segment. Higher levels include high-HR rest after exercise. */
export function makeSegment(id: number, level: number, rand: () => number): Segment {
  const label = LABELS[Math.floor(rand() * LABELS.length) % LABELS.length];
  const jitter = (lo: number, hi: number) => lo + rand() * (hi - lo);
  const postExerciseRest = label === 'rest' && level >= 2 && rand() < 0.55;

  if (label === 'rest') {
    return {
      id,
      label,
      bpm: Math.round(postExerciseRest ? jitter(91, 102) : jitter(68, 80)),
      pulseWidth: Number(jitter(0.58, 0.65).toFixed(2)),
      edaSwing: Number(jitter(0.08, 0.28).toFixed(2)),
      cadence: Number(jitter(0.05, 0.16).toFixed(2)),
      postExerciseRest,
      age: 0,
      p: 0,
      done: false,
    };
  }
  if (label === 'stress') {
    return {
      id,
      label,
      bpm: Math.round(jitter(77, 91)),
      pulseWidth: Number(jitter(0.45, 0.53).toFixed(2)),
      edaSwing: Number(jitter(0.85, 1.45).toFixed(2)),
      cadence: Number(jitter(0.06, 0.18).toFixed(2)),
      postExerciseRest: false,
      age: 0,
      p: 0,
      done: false,
    };
  }
  return {
    id,
    label,
    bpm: Math.round(jitter(93, 114)),
    pulseWidth: Number(jitter(0.54, 0.63).toFixed(2)),
    edaSwing: Number(jitter(0.25, 0.65).toFixed(2)),
    cadence: Number(jitter(0.68, 0.96).toFixed(2)),
    postExerciseRest: false,
    age: 0,
    p: 0,
    done: false,
  };
}

export class Round {
  current: Segment | null = null;
  lives = LIVES;
  score = 0;
  combo = 0;
  bestCombo = 0;
  correct = 0;
  answered = 0;
  missed = 0;
  reactionSum = 0;
  over = false;
  nextId = 1;
  rand: () => number;

  constructor(rand: () => number) {
    this.rand = rand;
    this.current = makeSegment(this.nextId++, 1, this.rand);
  }

  get level() { return levelFor(this.correct); }
  get mult() { return multiplier(this.combo); }
  get accuracy() { const n = this.answered + this.missed; return n ? this.correct / n : 0; }
  get avgReaction() { return this.answered ? this.reactionSum / this.answered : 0; }

  private next() {
    this.current = this.over ? null : makeSegment(this.nextId++, this.level, this.rand);
  }

  private penalise(type: 'wrong' | 'miss', segment: Segment, choice?: StateLabel): Outcome {
    this.combo = 0;
    this.lives--;
    if (this.lives <= 0) this.over = true;
    this.next();
    return { type, segment, choice, points: 0, levelUp: false };
  }

  tick(dt: number): Outcome | null {
    if (this.over || !this.current) return null;
    const seg = this.current;
    seg.age += dt;
    seg.p += dt / windowTime(this.level);
    if (seg.p >= 1) {
      seg.done = true;
      this.missed++;
      return this.penalise('miss', seg);
    }
    return null;
  }

  answer(choice: StateLabel): Outcome | null {
    if (this.over || !this.current) return null;
    const seg = this.current;
    seg.done = true;
    this.answered++;
    this.reactionSum += seg.age;
    if (judge(seg.label, choice)) {
      const before = this.level;
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const points = 10 * this.mult;
      this.score += points;
      this.correct++;
      this.next();
      return { type: 'right', segment: seg, choice, points, levelUp: this.level > before };
    }
    return this.penalise('wrong', seg, choice);
  }
}
