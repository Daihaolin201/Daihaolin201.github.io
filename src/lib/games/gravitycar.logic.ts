/* ---------------- IMU Tilt-Controlled Wireless Vehicle & HC-SR04 Auto-Brake ---------------- */

export interface Obstacle {
  x: number; // track longitudinal position (cm, 0..300)
  y: number; // lateral lane position (-1..1)
  radius: number;
}

export const COURSE_LEN = 300;
export const STOP_ZONE_CM = 282;
export const SAFE_BRAKE_CM = 26;
export const DEADZONE_DEG = 4;

export const OBSTACLES: Obstacle[] = [
  { x: 95, y: -0.32, radius: 0.32 },
  { x: 175, y: 0.35, radius: 0.32 },
  { x: 245, y: -0.22, radius: 0.30 },
];

export interface CarState {
  pitchDeg: number;     // -30..30 forward/reverse tilt
  rollDeg: number;      // -30..30 left/right steering tilt
  x: number;            // 0..300 cm
  y: number;            // -1..1 normalised lane
  leftPwm: number;      // -100..100
  rightPwm: number;     // -100..100
  sonarCm: number;      // HC-SR04 forward range
  autoBraked: boolean;
  brakeCount: number;
  elapsed: number;
  score: number;
  over: boolean;
  lastEvent: '' | 'brake' | 'finish';
}

export function createCarState(): CarState {
  return {
    pitchDeg: 0,
    rollDeg: 0,
    x: 12,
    y: 0,
    leftPwm: 0,
    rightPwm: 0,
    sonarCm: 150,
    autoBraked: false,
    brakeCount: 0,
    elapsed: 0,
    score: 0,
    over: false,
    lastEvent: '',
  };
}

export function setTilt(s: CarState, pitchDeg: number, rollDeg: number) {
  s.pitchDeg = Math.max(-30, Math.min(30, Math.round(pitchDeg)));
  s.rollDeg = Math.max(-30, Math.min(30, Math.round(rollDeg)));
}

/** Mix handheld IMU pitch and roll (with deadzone) into left/right DC motor PWM [-100, 100]. */
export function mixDifferentialPwm(pitchDeg: number, rollDeg: number): { left: number; right: number } {
  const p = Math.abs(pitchDeg) <= DEADZONE_DEG ? 0 : (pitchDeg - Math.sign(pitchDeg) * DEADZONE_DEG) / (30 - DEADZONE_DEG);
  const r = Math.abs(rollDeg) <= DEADZONE_DEG ? 0 : (rollDeg - Math.sign(rollDeg) * DEADZONE_DEG) / (30 - DEADZONE_DEG);
  const left = Math.max(-100, Math.min(100, Math.round((p + r * 0.7) * 100)));
  const right = Math.max(-100, Math.min(100, Math.round((p - r * 0.7) * 100)));
  return { left, right };
}

/** Forward HC-SR04 ultrasonic range (cm) to the closest obstacle ahead in the vehicle's lane corridor. */
export function measureSonarCm(x: number, y: number): number {
  let minDist = 200;
  for (const ob of OBSTACLES) {
    if (ob.x > x && Math.abs(ob.y - y) < ob.radius + 0.16) {
      minDist = Math.min(minDist, Math.max(4, ob.x - x - 10));
    }
  }
  return Math.round(minDist);
}

export function stepCar(s: CarState, dt: number): CarState {
  s.lastEvent = '';
  if (s.over) return s;

  s.elapsed += dt;
  const raw = mixDifferentialPwm(s.pitchDeg, s.rollDeg);
  s.sonarCm = measureSonarCm(s.x, s.y);

  const forwardCmd = (raw.left + raw.right) * 0.5;
  if (s.sonarCm <= SAFE_BRAKE_CM && forwardCmd > 0) {
    if (!s.autoBraked) {
      s.brakeCount++;
      s.lastEvent = 'brake';
    }
    s.autoBraked = true;
    // Allow steering in place or reversing out while blocking forward impact
    const steer = (raw.left - raw.right) * 0.5;
    s.leftPwm = Math.round(steer);
    s.rightPwm = Math.round(-steer);
    s.y = Math.max(-0.88, Math.min(0.88, s.y + (steer / 100) * 1.15 * dt));
    return s;
  }

  s.autoBraked = false;
  s.leftPwm = raw.left;
  s.rightPwm = raw.right;

  const vForward = ((s.leftPwm + s.rightPwm) * 0.5 / 100) * 48; // cm/s
  const vLat = ((s.leftPwm - s.rightPwm) * 0.5 / 100) * 1.95;   // lane/s
  s.x = Math.max(8, Math.min(COURSE_LEN, s.x + vForward * dt));
  s.y = Math.max(-0.88, Math.min(0.88, s.y + vLat * dt));
  s.sonarCm = measureSonarCm(s.x, s.y);

  if (s.x >= STOP_ZONE_CM) {
    s.over = true;
    s.leftPwm = 0;
    s.rightPwm = 0;
    s.score = Math.max(100, Math.round(600 - s.elapsed * 18 - s.brakeCount * 35));
    s.lastEvent = 'finish';
  }
  return s;
}
