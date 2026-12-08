export type Mouth = { jaw: number; wide: number; round: number; teeth: number };

/**
 * Rhubarb Lip Sync shapes (derived from the recorded narration) mapped to this rig's mouth controls.
 * A = M/B/P · B = EE, IH and most consonants (incl. TH) · C = EH/IH · D = AA · E = OH · F = OU/WQ · G = F/V · H = L
 */
export const VISEMES: Record<string, Mouth> = {
  X: { jaw: 0, wide: 0, round: 0, teeth: 0 },
  A: { jaw: 0, wide: 0, round: 0, teeth: 0 },
  B: { jaw: 0.24, wide: 0.7, round: 0, teeth: 1 },
  C: { jaw: 0.55, wide: 0.4, round: 0, teeth: 0.6 },
  D: { jaw: 0.95, wide: 0.15, round: 0, teeth: 0.35 },
  E: { jaw: 0.55, wide: 0, round: 0.55, teeth: 0.1 },
  F: { jaw: 0.3, wide: 0, round: 1, teeth: 0 },
  G: { jaw: 0.16, wide: 0.2, round: 0, teeth: 1 },
  H: { jaw: 0.6, wide: 0.1, round: 0, teeth: 0.5 },
};
