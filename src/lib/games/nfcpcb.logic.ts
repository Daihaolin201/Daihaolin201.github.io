/* ---------------- Custom Campus-Map 13.56 MHz Passive NFC PCB: LC Resonance Tuning ---------------- */

export const TARGET_MHZ = 13.56;
export const TOLERANCE_MHZ = 0.18;

export interface CardSpec {
  id: number;
  areaFactor: number;
  icCapPf: number;
  qFactor: number;
}

export const CARDS: CardSpec[] = [
  { id: 1, areaFactor: 1.0, icCapPf: 50, qFactor: 18 },
  { id: 2, areaFactor: 0.84, icCapPf: 35, qFactor: 20 },
  { id: 3, areaFactor: 1.18, icCapPf: 65, qFactor: 22 },
  { id: 4, areaFactor: 0.72, icCapPf: 28, qFactor: 24 },
];

/** Planar rectangular spiral inductance in microhenries (µH) as a monotonic function of turns^1.82. */
export function coilInductanceUh(turns: number, areaFactor: number): number {
  return Number((0.145 * areaFactor * Math.pow(Math.max(2, turns), 1.82)).toFixed(3));
}

/** Resonant frequency in MHz for inductance L (µH) and total capacitance C (pF). */
export function resonantFreqMhz(lUh: number, cPf: number): number {
  const l = Math.max(0.05, lUh) * 1e-6;
  const c = Math.max(5, cPf) * 1e-12;
  return 1 / (2 * Math.PI * Math.sqrt(l * c)) / 1e6;
}

/** Normalised reader coupling response [0, 1] at probe frequency fMhz given resonance f0Mhz and Q. */
export function couplingResponse(fMhz: number, f0Mhz: number, qFactor: number): number {
  const x = qFactor * (fMhz / f0Mhz - f0Mhz / fMhz);
  return 1 / Math.sqrt(1 + x * x);
}

export function isLocked(f0Mhz: number): boolean {
  return Math.abs(f0Mhz - TARGET_MHZ) <= TOLERANCE_MHZ;
}

export interface NfcPcbState {
  idx: number;
  turns: number;
  trimPf: number;
  lockedCount: number;
  attempts: number;
  over: boolean;
}

export function createNfcState(): NfcPcbState {
  return { idx: 0, turns: 4, trimPf: 10, lockedCount: 0, attempts: 0, over: false };
}

export function currentCard(s: NfcPcbState): CardSpec {
  return CARDS[Math.min(s.idx, CARDS.length - 1)];
}

export function cardMetrics(s: NfcPcbState) {
  const card = currentCard(s);
  const lUh = coilInductanceUh(s.turns, card.areaFactor);
  const totalPf = card.icCapPf + s.trimPf;
  const freqMhz = resonantFreqMhz(lUh, totalPf);
  const coupling = couplingResponse(TARGET_MHZ, freqMhz, card.qFactor);
  return { lUh, totalPf, freqMhz, coupling, locked: isLocked(freqMhz) };
}

export function verifyCard(s: NfcPcbState): { locked: boolean; freqMhz: number } {
  const m = cardMetrics(s);
  if (s.over) return { locked: m.locked, freqMhz: m.freqMhz };
  s.attempts++;
  if (m.locked) {
    s.lockedCount++;
    if (s.idx + 1 >= CARDS.length) {
      s.over = true;
    } else {
      s.idx++;
      s.turns = 4;
      s.trimPf = 10;
    }
  }
  return { locked: m.locked, freqMhz: m.freqMhz };
}
