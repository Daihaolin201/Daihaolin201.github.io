/* ---------------- Cable-driven upper-limb exoskeleton: Assist Balance ---------------- */

export interface LiftTask {
  id: number;
  loadKg: number;
  targetDeg: number;
  maxTensionN: number;
}

export const TASKS: LiftTask[] = [
  { id: 1, loadKg: 6, targetDeg: 45, maxTensionN: 140 },
  { id: 2, loadKg: 10, targetDeg: 60, maxTensionN: 175 },
  { id: 3, loadKg: 14, targetDeg: 50, maxTensionN: 205 },
  { id: 4, loadKg: 8, targetDeg: 72, maxTensionN: 160 },
  { id: 5, loadKg: 16, targetDeg: 55, maxTensionN: 225 },
];

export const HOLD_SECONDS = 1.6;
export const BAND_DEG = 6;
export const GRAVITY = 9.81;
export const ARM_LEVER_M = 0.28;
export const PULLEY_RADIUS_M = 0.045;

/** Required cable tension (N) to statically balance loadKg at angleDeg (0 = down, 90 = horizontal). */
export function equilibriumTension(loadKg: number, angleDeg: number): number {
  const rad = (Math.max(5, Math.min(95, angleDeg)) * Math.PI) / 180;
  const loadTorque = loadKg * GRAVITY * ARM_LEVER_M * Math.sin(rad);
  return loadTorque / (PULLEY_RADIUS_M * 4.2);
}

export interface ExoState {
  taskIdx: number;
  angleDeg: number;
  velDeg: number;
  assistN: number;
  holdTime: number;
  completed: number;
  cutoffs: number;
  score: number;
  over: boolean;
  lastEvent: 'none' | 'locked' | 'cutoff';
}

export function createExoState(): ExoState {
  const first = TASKS[0];
  return {
    taskIdx: 0,
    angleDeg: 22,
    velDeg: 0,
    assistN: Math.round(equilibriumTension(first.loadKg, 25)),
    holdTime: 0,
    completed: 0,
    cutoffs: 0,
    score: 0,
    over: false,
    lastEvent: 'none',
  };
}

export function currentTask(s: ExoState): LiftTask {
  return TASKS[Math.min(s.taskIdx, TASKS.length - 1)];
}

export function setAssist(s: ExoState, assistN: number): void {
  s.assistN = Math.max(0, Math.min(260, Math.round(assistN)));
}

export function stepExo(s: ExoState, dt: number): void {
  s.lastEvent = 'none';
  if (s.over) return;
  const task = currentTask(s);

  // Over-tension limit protection cuts motor drive cleanly.
  if (s.assistN > task.maxTensionN) {
    s.cutoffs++;
    s.assistN = Math.round(task.maxTensionN * 0.55);
    s.velDeg = -18;
    s.holdTime = 0;
    s.lastEvent = 'cutoff';
    return;
  }

  const eqN = equilibriumTension(task.loadKg, s.angleDeg);
  const net = s.assistN - eqN;
  const accel = net * 1.15 - s.velDeg * 3.1;
  s.velDeg += accel * dt;
  s.angleDeg = Math.max(5, Math.min(92, s.angleDeg + s.velDeg * dt));
  if (s.angleDeg <= 5 || s.angleDeg >= 92) s.velDeg *= -0.2;

  const inBand = Math.abs(s.angleDeg - task.targetDeg) <= BAND_DEG && Math.abs(s.velDeg) <= 14;
  if (inBand) {
    s.holdTime += dt;
    if (s.holdTime >= HOLD_SECONDS) {
      s.completed++;
      s.score += Math.max(50, 120 - s.cutoffs * 15);
      s.lastEvent = 'locked';
      s.holdTime = 0;
      if (s.taskIdx + 1 >= TASKS.length) {
        s.over = true;
      } else {
        s.taskIdx++;
        s.angleDeg = 20;
        s.velDeg = 0;
      }
    }
  } else {
    s.holdTime = Math.max(0, s.holdTime - dt * 0.5);
  }
}
