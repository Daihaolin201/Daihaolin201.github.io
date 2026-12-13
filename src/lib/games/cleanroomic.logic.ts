/* ---------------- Cleanroom Silicon-Wafer PMOS Fabrication: Probe-Station I-V & C-V ---------------- */

export interface WaferSpec {
  id: number;
  nameEn: string;
  nameZh: string;
  targetIdMa: number;      // target saturation drain current |I_D| (mA) at |V_DS|=5V
  tolIdMa: number;
  targetCoxPf: number;     // target oxide capacitance C_ox (pF) measured on Agilent E4980A
  tolCoxPf: number;
}

export const SPECS: WaferSpec[] = [
  { id: 1, nameEn: 'Thick-oxide turn-on', nameZh: '厚氧化层阈值开启', targetIdMa: 1.8, tolIdMa: 0.35, targetCoxPf: 46, tolCoxPf: 6 },
  { id: 2, nameEn: 'Standard PMOS sat.', nameZh: '标准 PMOS 饱和点', targetIdMa: 3.4, tolIdMa: 0.45, targetCoxPf: 69, tolCoxPf: 7 },
  { id: 3, nameEn: 'Thin-oxide high drive', nameZh: '薄栅氧高驱动电流', targetIdMa: 5.2, tolIdMa: 0.60, targetCoxPf: 99, tolCoxPf: 9 },
  { id: 4, nameEn: 'Sub-threshold off', nameZh: '截止区低漏电检验', targetIdMa: 0.0, tolIdMa: 0.10, targetCoxPf: 69, tolCoxPf: 7 },
];

export const VTH_ABS = 1.2; // |V_th| = 1.2 V for fabricated PMOS

/** MOS oxide capacitance C_ox (pF) inversely proportional to thermal SiO2 thickness t_ox (nm). */
export function oxideCapPf(toxNm: number): number {
  const clamped = Math.max(25, Math.min(120, toxNm));
  return Number((3450 / clamped).toFixed(1));
}

/** PMOS drain current |I_D| (mA) using square-law Shichman-Hodges model at given |V_GS|, |V_DS| and t_ox (nm). */
export function pmosDrainCurrentMa(vgsAbs: number, vdsAbs: number, toxNm: number): number {
  const vov = vgsAbs - VTH_ABS;
  if (vov <= 0) return 0;
  const kPrime = 0.0082 * oxideCapPf(toxNm); // scales with C_ox
  if (vdsAbs < vov) {
    return Number((kPrime * (vov * vdsAbs - 0.5 * vdsAbs * vdsAbs)).toFixed(2));
  }
  return Number((0.5 * kPrime * vov * vov).toFixed(2));
}

/** High-frequency MOS C-V curve normalised C(V_G)/C_ox on n-type substrate (accumulation V_G>0, inversion V_G< -V_th). */
export function mosCvRatio(vg: number): number {
  // Smooth transition from inversion floor (0.34) to accumulation plateau (1.0) around flat-band V_fb = -0.6 V
  const s = 1 / (1 + Math.exp(-(vg + 0.6) * 2.4));
  return 0.34 + 0.66 * s;
}

export interface CleanroomState {
  idx: number;
  vgsAbs: number;     // 0..5.0 V (gate overdrive magnitude |V_GS|)
  toxNm: number;      // 30..100 nm thermal SiO2 thickness
  passed: number;
  checks: number;
  over: boolean;
}

export function createCleanroomState(): CleanroomState {
  return { idx: 0, vgsAbs: 2.4, toxNm: 60, passed: 0, checks: 0, over: false };
}

export function currentSpec(s: CleanroomState): WaferSpec {
  return SPECS[Math.min(s.idx, SPECS.length - 1)];
}

export function probeMetrics(s: CleanroomState) {
  const spec = currentSpec(s);
  const idSatMa = pmosDrainCurrentMa(s.vgsAbs, 5.0, s.toxNm);
  const coxPf = oxideCapPf(s.toxNm);
  const idOk = Math.abs(idSatMa - spec.targetIdMa) <= spec.tolIdMa;
  const coxOk = Math.abs(coxPf - spec.targetCoxPf) <= spec.tolCoxPf;
  const inverted = s.vgsAbs > VTH_ABS;
  return { idSatMa, coxPf, idOk, coxOk, locked: idOk && coxOk, inverted };
}

export function recordProbe(s: CleanroomState): { locked: boolean; idSatMa: number; coxPf: number } {
  const m = probeMetrics(s);
  if (s.over) return { locked: m.locked, idSatMa: m.idSatMa, coxPf: m.coxPf };
  s.checks++;
  if (m.locked) {
    s.passed++;
    if (s.idx + 1 >= SPECS.length) {
      s.over = true;
    } else {
      s.idx++;
    }
  }
  return { locked: m.locked, idSatMa: m.idSatMa, coxPf: m.coxPf };
}
