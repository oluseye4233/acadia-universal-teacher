import type { PILLevel } from '@/types'

/**
 * PIL classification rules (MVP-PIL-001)
 * Age-based lookup with institutional and homeschool overrides
 */
export function classifyPIL(
  age: number,
  options: { isHomeschool?: boolean; institutionType?: string } = {}
): PILLevel {
  if (options.isHomeschool) return 'H' as any // PIL-H handled separately
  if (age <= 5)  return 0
  if (age <= 8)  return 1
  if (age <= 11) return 2
  if (age <= 14) return 3
  if (age <= 16) return 4
  if (age <= 19) return 5
  if (age <= 22) return 6
  if (age <= 25) return 7
  return 8 // 25+ doctoral default; caller can override to 9 (adult professional) or 10 (compliance)
}

/**
 * ZPD scaffold tier from KOPA score (MVP-PIL-003)
 */
export type ZPDTier = 'intensive_support' | 'standard_scaffolding' | 'extension'

export function getZPDTier(kopaScore: number): ZPDTier {
  if (kopaScore < 40)  return 'intensive_support'
  if (kopaScore <= 70) return 'standard_scaffolding'
  return 'extension'
}

/**
 * Content difficulty target (10% above KOPA score per Csikszentmihalyi/Flow state)
 */
export function getFlowDifficulty(kopaScore: number): number {
  return Math.min(kopaScore * 1.1, 100)
}

/**
 * COPPA check — is this user a minor?
 */
export function isMinor(age: number): boolean {
  return age < 13
}

/**
 * Readability targets by PIL level (MVP-VSPE-002)
 */
export const PIL_READABILITY_TARGETS: Record<number, { minEase: number; maxGrade: number }> = {
  0: { minEase: 80, maxGrade: 2 },
  1: { minEase: 80, maxGrade: 2 },
  2: { minEase: 60, maxGrade: 5 },
  3: { minEase: 60, maxGrade: 5 },
  4: { minEase: 50, maxGrade: 9 },
  5: { minEase: 50, maxGrade: 9 },
  6: { minEase: 40, maxGrade: 14 },
  7: { minEase: 40, maxGrade: 14 },
  8: { minEase: 30, maxGrade: 18 },
  9: { minEase: 30, maxGrade: 18 },
  10: { minEase: 30, maxGrade: 18 },
}

/**
 * Dweck growth mindset language rule (MVP-PIL-003 invariant #1)
 * Transform fixed-mindset phrases to growth-mindset equivalents
 */
export function applyDweckLanguage(text: string): string {
  return text
    .replace(/\bcan't\b/gi, 'cannot yet')
    .replace(/\byou're not able to\b/gi, "you haven't yet learned to")
    .replace(/\bfailed\b/gi, 'not yet succeeded')
    .replace(/\bwrong\b/gi, 'not yet correct')
}
