/* ---------------- Eight-Servo Wall-Climbing Robot: Gait & Vacuum Adhesion ---------------- */

export interface WallSurface {
  id: number;
  nameEn: string;
  nameZh: string;
  leakRate: number;      // kPa/s pressure loss when stepping
  minVacuumKpa: number;  // minimum holding vacuum to prevent slip
  targetDistCm: number;  // vertical distance to climb for this segment
}

export const SURFACES: WallSurface[] = [
  { id: 1, nameEn: 'Smooth glass', nameZh: '光滑玻璃幕墙', leakRate: 5.5, minVacuumKpa: 42, targetDistCm: 60 },
  { id: 2, nameEn: 'Painted panel', nameZh: '喷涂铝塑板', leakRate: 7.5, minVacuumKpa: 48, targetDistCm: 65 },
  { id: 3, nameEn: 'Ceramic tile', nameZh: '瓷砖立面', leakRate: 9.0, minVacuumKpa: 52, targetDistCm: 70 },
  { id: 4, nameEn: 'Dusty board', nameZh: '微尘工程板', leakRate: 10.5, minVacuumKpa: 56, targetDistCm: 75 },
];

export const MAX_VACUUM_KPA = 85;
export const MAX_STABILITY = 100;

export interface ClimberState {
  idx: number;
  pumpPwm: number;       // 0..100 %
  cadenceHz: number;     // 0.4..2.4 Hz
  phase: number;         // 0..1 gait cycle
  vacuumKpa: number;     // 0..85 kPa
  stability: number;     // 0..100 %
  distCm: number;
  slips: number;
  completed: number;
  score: number;
  over: boolean;
  lastEvent: '' | 'slip' | 'segment';
}

export function createClimberState(): ClimberState {
  return {
    idx: 0,
    pumpPwm: 68,
    cadenceHz: 1.0,
    phase: 0,
    vacuumKpa: 64,
    stability: 92,
    distCm: 0,
    slips: 0,
    completed: 0,
    score: 0,
    over: false,
    lastEvent: '',
  };
}

export function currentSurface(s: ClimberState): WallSurface {
  return SURFACES[Math.min(s.idx, SURFACES.length - 1)];
}

export function setPumpPwm(s: ClimberState, pwm: number) {
  s.pumpPwm = Math.max(20, Math.min(100, Math.round(pwm)));
}

export function setCadence(s: ClimberState, hz: number) {
  s.cadenceHz = Math.max(0.4, Math.min(2.4, Math.round(hz * 10) / 10));
}

/** Equilibrium vacuum (kPa) for a given pump PWM, gait cadence and surface leak rate. */
export function targetVacuum(pumpPwm: number, cadenceHz: number, leakRate: number): number {
  const supply = pumpPwm * 0.96;
  const dynamicLeak = leakRate * (0.7 + 0.55 * cadenceHz);
  return Math.max(10, Math.min(MAX_VACUUM_KPA, supply - dynamicLeak));
}

export function stepClimber(s: ClimberState, dt: number): ClimberState {
  s.lastEvent = '';
  if (s.over) return s;

  const surf = currentSurface(s);
  const eqVac = targetVacuum(s.pumpPwm, s.cadenceHz, surf.leakRate);
  s.vacuumKpa += (eqVac - s.vacuumKpa) * Math.min(1, dt * 3.4);

  // Gait phase oscillation slightly perturbs stability at high cadence or low vacuum margin
  s.phase = (s.phase + s.cadenceHz * dt) % 1;
  const vacMargin = s.vacuumKpa - surf.minVacuumKpa;
  const cadencePenalty = Math.max(0, s.cadenceHz - 1.55) * 28;
  const overPumpDrain = Math.max(0, s.pumpPwm - 92) * 0.4;
  const targetStab = Math.max(0, Math.min(MAX_STABILITY, 72 + vacMargin * 1.4 - cadencePenalty - overPumpDrain));
  s.stability += (targetStab - s.stability) * Math.min(1, dt * 4.0);

  if (s.vacuumKpa < surf.minVacuumKpa || s.stability < 35) {
    s.slips++;
    s.distCm = Math.max(0, s.distCm - 12);
    s.vacuumKpa = Math.min(MAX_VACUUM_KPA, surf.minVacuumKpa + 10);
    s.stability = 65;
    s.lastEvent = 'slip';
    return s;
  }

  // Climb speed proportional to cadence and stability factor
  const speedCmS = s.cadenceHz * 14.5 * (0.65 + 0.35 * (s.stability / MAX_STABILITY));
  s.distCm += speedCmS * dt;

  if (s.distCm >= surf.targetDistCm) {
    s.completed++;
    const efficiencyBonus = Math.round(Math.max(0, 100 - s.pumpPwm * 0.45));
    s.score += Math.max(120, Math.round(180 + s.stability * 0.6 + efficiencyBonus - s.slips * 15));
    s.lastEvent = 'segment';
    if (s.idx + 1 >= SURFACES.length) {
      s.over = true;
    } else {
      s.idx++;
      s.distCm = 0;
    }
  }
  return s;
}
