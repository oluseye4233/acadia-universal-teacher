/**
 * KLARITY readability scorer (MVP-VSPE-002)
 * Flesch-Kincaid Grade Level + Flesch Reading Ease
 */
import { FleschKincaid } from 'text-readability'
import type { PILLevel } from '@/types'
import { PIL_READABILITY_TARGETS } from './pil'

export interface KlarityResult {
  score: number           // 0–100 composite score (higher = better for target PIL)
  gradeLevel: number      // FK Grade Level
  readingEase: number     // Flesch Reading Ease
  status: 'green' | 'amber' | 'red'
  meetsTarget: boolean
  pilLevel: PILLevel
}

export function scoreText(text: string, pilLevel: PILLevel): KlarityResult {
  const fk = new FleschKincaid()
  const gradeLevel: number = fk.gradeLevel(text) ?? 8
  const readingEase: number = fk.readingEase(text) ?? 60

  const target = PIL_READABILITY_TARGETS[pilLevel] ?? { minEase: 40, maxGrade: 14 }

  const easeOk = readingEase >= target.minEase
  const gradeOk = gradeLevel <= target.maxGrade
  const meetsTarget = easeOk && gradeOk

  // Composite KLARITY score (0-100)
  const easeScore = Math.min(readingEase, 100)
  const gradeScore = Math.max(0, 100 - gradeLevel * 5)
  const composite = Math.round((easeScore * 0.6 + gradeScore * 0.4))

  const status: KlarityResult['status'] =
    meetsTarget ? 'green' :
    (readingEase >= target.minEase - 25 || gradeLevel <= target.maxGrade + 3) ? 'amber' :
    'red'

  return { score: composite, gradeLevel, readingEase, status, meetsTarget, pilLevel }
}

/** Score badge colour for UI display */
export function klarityBadgeClass(status: 'green' | 'amber' | 'red'): string {
  return {
    green: 'bg-green-100 text-green-700',
    amber: 'bg-yellow-100 text-yellow-700',
    red:   'bg-red-100 text-red-700',
  }[status]
}
