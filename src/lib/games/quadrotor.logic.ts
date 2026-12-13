/* ---------------- M8N-GPS Quadrotor UAV: Cascaded PID Hover Hold ---------------- */

export interface GustStage {
  id: number;
  nameEn: string;
  nameZh: string;
  windX: number;       // lateral gust force (m/s^2)
  windZ: number;       // vertical shear force (m/s^2)
  gustFreq: number;    // oscillation frequency (rad/s)
  holdGoalS: number;   // seconds inside hover box
}

export const STAGES: GustStage[] = [
  { id: 1, nameEn: 'Calm GPS lock', nameZh: '微风 GPS 定点', windX: 1.6, windZ: 0.9, gustFreq: 1.4, holdGoalS: 2.2 },
  { id: 2, nameEn: 'Crosswind gust', nameZh: '侧向阵风扰动', windX: 3.1, windZ: 1.4, gustFreq: 2.1, holdGoalS: 2.4 },
  { id: 3, nameEn: 'Thermal shear', nameZh: '切变上升气流', windX: 3.6, windZ: 2.4, gustFreq: 2.6, holdGoalS: 2.6 },
];

export const TARGET_RADIUS = 0.65; // metres
export const FENCE_RADIUS = 2.4;   // metres before RC failsafe reset

export interface QuadState {
  idx: number;
  kp: number;        // 1.0..12.0 outer position P gain
  kd: number;        // 0.4..6.0 inner attitude D damping
  x: number;         // lateral error (m)
  vx: number;
  z: number;         // altitude error (m)
  vz: number;
  pitchDeg: number;
  t: number;
  holdTime: number;
  failsafes: number;
  completed: number;
  score: number;
  over: boolean;
  lastEvent: '' | 'failsafe' | 'locked';
}

export function createQuadState(): QuadState {
  return {
    idx: 0,
    kp: 3.0,
    kd: 1.2,
    x: 0.45,
    vx: 0,
    z: -0.35,
    vz: 0,
    pitchDeg: 0,
    t: 0,
    holdTime: 0,
    failsafes: 0,
    completed: 0,
    score: 0,
    over: false,
    lastEvent: '',
  };
}

export function currentStage(s: QuadState): GustStage {
  return STAGES[Math.min(s.idx, STAGES.length - 1)];
}

export function setGains(s: QuadState, kp: number, kd: number) {
  s.kp = Math.max(1.0, Math.min(12.0, Math.round(kp * 10) / 10));
  s.kd = Math.max(0.4, Math.min(6.0, Math.round(kd * 10) / 10));
}

export function hoverError(s: QuadState): number {
  return Math.hypot(s.x, s.z);
}

export function stepQuad(s: QuadState, dt: number): QuadState {
  s.lastEvent = '';
  if (s.over) return s;

  const st = currentStage(s);
  s.t += dt;
  const gx = st.windX * (0.65 + 0.35 * Math.sin(s.t * st.gustFreq));
  const gz = st.windZ * Math.cos(s.t * st.gustFreq * 0.85);

  // Under-damped high Kp excites oscillation (inner-loop resonance penalty)
  const dampingRatio = s.kd / (2 * Math.sqrt(s.kp));
  const ringGain = dampingRatio < 0.45 ? (0.45 - dampingRatio) * 3.2 : 0;

  const ax = -s.kp * s.x - (s.kd - ringGain) * s.vx + gx;
  const az = -s.kp * s.z - (s.kd - ringGain) * s.vz + gz;

  s.vx += ax * dt;
  s.vz += az * dt;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.pitchDeg = Math.max(-28, Math.min(28, -ax * 4.5));

  const err = hoverError(s);
  if (err > FENCE_RADIUS) {
    s.failsafes++;
    s.x = 0.5; s.z = -0.3; s.vx = 0; s.vz = 0; s.holdTime = 0;
    s.lastEvent = 'failsafe';
    return s;
  }

  if (err <= TARGET_RADIUS) {
    s.holdTime += dt;
    if (s.holdTime >= st.holdGoalS) {
      s.completed++;
      s.score += Math.max(150, Math.round(300 - err * 90 - s.failsafes * 25));
      s.lastEvent = 'locked';
      if (s.idx + 1 >= STAGES.length) {
        s.over = true;
      } else {
        s.idx++;
        s.x = 0.7; s.z = -0.45; s.vx = 0; s.vz = 0; s.holdTime = 0;
      }
    }
  } else {
    s.holdTime = Math.max(0, s.holdTime - dt * 0.6);
  }
  return s;
}
