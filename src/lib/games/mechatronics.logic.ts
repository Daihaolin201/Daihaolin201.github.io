/* ---------------- Mengfu Mechatronics: Multi-Rig Control Desk ---------------- */

export type RigId = 'climber' | 'uav' | 'solar';

export interface RigChannel {
  id: RigId;
  value: number;
  min: number;
  max: number;
  bandLo: number;
  bandHi: number;
  drift: number;
  stepSize: number;
}

export const DURATION_S = 22;

export function makeChannels(): Record<RigId, RigChannel> {
  return {
    climber: { id: 'climber', value: 78, min: 0, max: 100, bandLo: 65, bandHi: 92, drift: -4.8, stepSize: 9 },
    uav: { id: 'uav', value: 1.5, min: 0, max: 3, bandLo: 1.2, bandHi: 1.85, drift: -0.18, stepSize: 0.22 },
    solar: { id: 'solar', value: 55, min: 25, max: 85, bandLo: 50, bandHi: 61, drift: 3.4, stepSize: 4.5 },
  };
}

export interface DeskState {
  channels: Record<RigId, RigChannel>;
  elapsed: number;
  inBandTime: number;
  totalSampleTime: number;
  over: boolean;
}

export function createDesk(): DeskState {
  return {
    channels: makeChannels(),
    elapsed: 0,
    inBandTime: 0,
    totalSampleTime: 0,
    over: false,
  };
}

export function isRigHealthy(c: RigChannel): boolean {
  return c.value >= c.bandLo && c.value <= c.bandHi;
}

export function nudgeRig(s: DeskState, id: RigId, dir: -1 | 1): void {
  if (s.over) return;
  const c = s.channels[id];
  c.value = Math.max(c.min, Math.min(c.max, Number((c.value + dir * c.stepSize).toFixed(3))));
}

export function stepDesk(s: DeskState, dt: number): void {
  if (s.over) return;
  s.elapsed = Math.min(DURATION_S, s.elapsed + dt);
  const t = s.elapsed;

  // Deterministic bounded disturbances mimicking wall slip, wind gust and cloud/sun change.
  const dClimber = s.channels.climber.drift - 2.4 * Math.sin(t * 0.9);
  const dUav = s.channels.uav.drift + 0.24 * Math.cos(t * 1.15);
  const dSolar = s.channels.solar.drift * Math.sin(t * 0.65 + 0.5);

  s.channels.climber.value = Math.max(0, Math.min(100, s.channels.climber.value + dClimber * dt));
  s.channels.uav.value = Math.max(0, Math.min(3, s.channels.uav.value + dUav * dt));
  s.channels.solar.value = Math.max(25, Math.min(85, s.channels.solar.value + dSolar * dt));

  const healthyCount = (['climber', 'uav', 'solar'] as RigId[]).filter(id => isRigHealthy(s.channels[id])).length;
  s.inBandTime += (healthyCount / 3) * dt;
  s.totalSampleTime += dt;

  if (s.elapsed >= DURATION_S) s.over = true;
}

export function stabilityPct(s: DeskState): number {
  return s.totalSampleTime > 0 ? Math.round((s.inBandTime / s.totalSampleTime) * 100) : 100;
}
