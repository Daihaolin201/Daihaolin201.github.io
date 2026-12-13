/* ---------------- Solar Thermal Collector Controller: Differential Hysteresis Loop ---------------- */

export const DURATION_S = 18;
export const TARGET_TANK_C = 54;
export const DRY_BURN_C = 88;
export const FREEZE_C = 5;

export interface SolarState {
  t: number;             // 0..DURATION_S simulated day cycle
  deltaOnC: number;      // 2..16 °C pump turn-on ΔT threshold
  interlockOn: boolean;  // dry-burn relief & anti-freeze safety interlock
  collectorC: number;
  tankC: number;
  irradiance: number;    // 0..1 normalised solar irradiance
  ambientC: number;
  pumpOn: boolean;
  reliefActive: boolean;
  freezeActive: boolean;
  faults: number;
  pumpSwitches: number;
  energyScore: number;
  over: boolean;
  lastEvent: '' | 'dryburn' | 'freeze' | 'done';
}

export function createSolarState(): SolarState {
  return {
    t: 0,
    deltaOnC: 6,
    interlockOn: true,
    collectorC: 36,
    tankC: 30,
    irradiance: 0.75,
    ambientC: 18,
    pumpOn: false,
    reliefActive: false,
    freezeActive: false,
    faults: 0,
    pumpSwitches: 0,
    energyScore: 0,
    over: false,
    lastEvent: '',
  };
}

export function setDeltaOn(s: SolarState, deltaC: number) {
  s.deltaOnC = Math.max(2, Math.min(16, Math.round(deltaC)));
}

export function setInterlock(s: SolarState, enabled: boolean) {
  s.interlockOn = enabled;
}

/** Deterministic solar irradiance and ambient profile across the 18 s test cycle (sunny peak -> cloud -> cold drop). */
export function weatherAt(t: number): { irradiance: number; ambientC: number } {
  if (t < 6.5) {
    // High midday sun
    return { irradiance: 0.92 + 0.08 * Math.sin(t * 1.1), ambientC: 24 };
  }
  if (t < 12.0) {
    // Intermittent cloud cover
    const cloud = 0.42 + 0.34 * Math.sin((t - 6.5) * 1.9);
    return { irradiance: Math.max(0.1, cloud), ambientC: 17 };
  }
  // Evening / overnight cold snap
  return { irradiance: 0.02, ambientC: -5.0 };
}

export function stepSolar(s: SolarState, dt: number): SolarState {
  s.lastEvent = '';
  if (s.over) return s;

  s.t = Math.min(DURATION_S, s.t + dt);
  const w = weatherAt(s.t);
  s.irradiance = w.irradiance;
  s.ambientC = w.ambientC;

  const deltaT = s.collectorC - s.tankC;
  const deltaOffC = Math.max(1, s.deltaOnC - 2.5);

  // Hysteresis pump switching + safety interlocks
  let nextPump = s.pumpOn;
  if (!s.pumpOn && deltaT >= s.deltaOnC) nextPump = true;
  else if (s.pumpOn && deltaT <= deltaOffC) nextPump = false;

  s.reliefActive = false;
  s.freezeActive = false;
  if (s.interlockOn) {
    if (s.collectorC >= DRY_BURN_C - 4) {
      s.reliefActive = true;
      nextPump = true;
    }
    if (s.collectorC <= FREEZE_C + 4.0) {
      s.freezeActive = true;
      nextPump = true;
    }
  }

  if (nextPump !== s.pumpOn) s.pumpSwitches++;
  s.pumpOn = nextPump;

  // Thermal dynamics
  const solarGain = s.irradiance * 28.0;
  const colLoss = (s.collectorC - s.ambientC) * 0.34;
  const reliefCooling = s.reliefActive ? 16.0 : 0;
  const flowCoeff = s.freezeActive ? 0.28 : 0.56;
  const flowTransfer = s.pumpOn ? (s.collectorC - s.tankC) * flowCoeff : 0;

  s.collectorC += (solarGain - colLoss - flowTransfer - reliefCooling) * dt;
  const tankLoss = (s.tankC - s.ambientC) * 0.025;
  s.tankC += (flowTransfer * 0.62 - tankLoss) * dt;

  // Check safety faults if interlock is off or threshold is too loose
  if (s.collectorC >= DRY_BURN_C) {
    s.faults++;
    s.collectorC = DRY_BURN_C - 6;
    s.lastEvent = 'dryburn';
  } else if (s.collectorC <= FREEZE_C) {
    s.faults++;
    s.collectorC = FREEZE_C + 4;
    s.lastEvent = 'freeze';
  }

  // Track stored heat quality
  if (s.tankC >= 44) s.energyScore += dt * 18;

  if (s.t >= DURATION_S) {
    s.over = true;
    const tankBonus = Math.max(0, Math.round((s.tankC - 30) * 14));
    const chatterPenalty = Math.max(0, s.pumpSwitches - 6) * 8;
    s.energyScore = Math.max(80, Math.round(s.energyScore + tankBonus - s.faults * 80 - chatterPenalty));
    s.lastEvent = 'done';
  }
  return s;
}
