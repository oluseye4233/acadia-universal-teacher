// ─── Role & Auth ─────────────────────────────────────────────────────────────
export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'HOMESCHOOL_PARENT'
export type InstitutionType = 'k12' | 'higher_education' | 'corporate' | 'homeschool'
export type SubscriptionTier = 'trial' | 'starter' | 'professional' | 'enterprise'

// ─── PIL Levels ───────────────────────────────────────────────────────────────
export type PILLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

export const PIL_LABELS: Record<PILLevel, string> = {
  0: 'Early Childhood (0–5)',
  1: 'Foundation (5–8)',
  2: 'Primary (8–11)',
  3: 'Lower Secondary (11–14)',
  4: 'Upper Secondary (14–16)',
  5: 'Pre-University (16–19)',
  6: 'Undergraduate (18–22)',
  7: 'Graduate (22–25)',
  8: 'Doctoral (25+)',
  9: 'Adult Professional',
  10: 'Compliance/Policy',
}

// ─── Bloom's Taxonomy ─────────────────────────────────────────────────────────
export type BloomLevel = 1 | 2 | 3 | 4 | 5 | 6

export const BLOOM_LABELS: Record<BloomLevel, string> = {
  1: 'Remember',
  2: 'Understand',
  3: 'Apply',
  4: 'Analyse',
  5: 'Evaluate',
  6: 'Create',
}

export const BLOOM_VERBS: Record<BloomLevel, string[]> = {
  1: ['list', 'recall', 'identify', 'define', 'name', 'state'],
  2: ['explain', 'describe', 'summarise', 'classify', 'compare'],
  3: ['apply', 'demonstrate', 'use', 'implement', 'execute'],
  4: ['analyse', 'compare', 'differentiate', 'examine', 'question'],
  5: ['evaluate', 'justify', 'critique', 'assess', 'argue'],
  6: ['design', 'create', 'construct', 'produce', 'formulate'],
}

// ─── DISC Profiles ────────────────────────────────────────────────────────────
export type DISCProfile = 'D' | 'I' | 'S' | 'C'

export const DISC_LABELS: Record<DISCProfile, string> = {
  D: 'Dominance — challenge tasks, time pressure',
  I: 'Influence — discussion, creative briefs',
  S: 'Steadiness — collaborative, step-by-step',
  C: 'Conscientiousness — research, criteria-based',
}

// ─── Teaching Methodologies ───────────────────────────────────────────────────
export type TeachingMethodology =
  | 'inquiry_based'
  | 'direct_instruction'
  | 'project_based'
  | 'mastery_learning'
  | 'socratic'
  | 'flipped_classroom'
  | 'collaborative'
  | 'gamification'

// ─── Knowledge Asset ─────────────────────────────────────────────────────────
export type ProcessingStatus = 'pending' | 'parsing' | 'building_graph' | 'extracting' | 'complete' | 'error'

export interface KnowledgeAsset {
  id: string
  institution_id: string
  title: string
  source_type: 'pdf' | 'docx' | 'txt' | 'md' | 'url'
  raw_content_url: string | null
  knowledge_graph: Concept[]
  concept_count: number
  bloom_coverage: Record<string, number>
  complexity_score: number
  processing_status: ProcessingStatus
  estimated_learning_hours: number
  isced_domain: string | null
  created_at: string
  updated_at: string
}

export interface Concept {
  concept_name: string
  definition: string
  bloom_level: BloomLevel
  complexity: number
  prerequisites: string[]
  bloom_verb?: string
}

// ─── Curriculum ───────────────────────────────────────────────────────────────
export type CurriculumStatus = 'draft' | 'reviewing' | 'approved' | 'archived'
export type SocratesStatus = 'pending' | 'cleared' | 'conditional' | 'rejected'

export interface Curriculum {
  id: string
  institution_id: string
  knowledge_asset_ids: string[]
  title: string
  pil_level: PILLevel
  standards_aligned: StandardAlignment[]
  curriculum_data: CurriculumData
  socrates_status: SocratesStatus
  status: CurriculumStatus
  created_at: string
  updated_at: string
}

export interface CurriculumData {
  programme_of_study: {
    vision: string
    aims: string[]
    assessment_philosophy: string
  }
  subject_frameworks: SubjectFramework[]
  units: Unit[]
}

export interface SubjectFramework {
  subject: string
  key_concepts: string[]
}

export interface Unit {
  unit_title: string
  essential_question: string
  lessons: Lesson[]
}

export interface Lesson {
  lesson_title: string
  bloom_level: BloomLevel
  learning_objectives: LearningObjective[]
  activities: string[]
  teaching_methodology?: TeachingMethodology
  disc_modes?: Record<DISCProfile, string>
  resources?: Resource[]
  formative_assessment?: Assessment
}

export interface LearningObjective {
  objective: string
  bloom_verb: string
  performance_standard: string
  condition: string
}

// ─── SOW ──────────────────────────────────────────────────────────────────────
export interface SOWWeek {
  id: string
  curriculum_id: string
  institution_id: string
  week_number: number
  sow_data: SOWWeekData
  translations: Record<string, SOWWeekData>
  created_at: string
}

export interface SOWWeekData {
  unit_title: string
  learning_objectives: string[]
  bloom_level: BloomLevel
  teaching_methodology: TeachingMethodology
  disc_modes: Record<DISCProfile, string>
  formative_assessment: Assessment
  resources: Resource[]
  standards_mapping: StandardAlignment[]
  // Homeschool extras
  homeschool?: {
    daily_breakdown: Record<string, string[]>
    parent_notes: string
    if_struggle: string[]
    if_early: string
  }
}

// ─── Assessment ───────────────────────────────────────────────────────────────
export interface Assessment {
  mcq: MCQItem
  short_answer: ShortAnswerItem
  exit_ticket: string
  rubric: RubricLevel[]
}

export interface MCQItem {
  question: string
  options: string[]
  correct: number
  distractor_rationale: string
}

export interface ShortAnswerItem {
  question: string
  expected_response: string
  word_count: [number, number]
}

export interface RubricLevel {
  level: 'Emerging' | 'Developing' | 'Achieving' | 'Exceeding'
  descriptor: string
}

// ─── Standards ────────────────────────────────────────────────────────────────
export type StandardsFramework = 'common_core' | 'ib_myp' | 'uk_nc' | 'bologna' | 'unesco_isced'

export interface StandardAlignment {
  framework: StandardsFramework
  code: string
  description: string
  alignment: 'aligned' | 'partial' | 'unaligned'
  similarity_score?: number
}

// ─── KOPA ─────────────────────────────────────────────────────────────────────
export interface KOPAAssessment {
  archetype: string
  domain_scores: {
    spatial: number
    logical: number
    numerical: number
    linguistic: number
    creative: number
    interpersonal: number
  }
  overall_score: number
  learning_style_notes: string
}

// ─── Resource ─────────────────────────────────────────────────────────────────
export interface Resource {
  title: string
  url: string
  description: string
  type: 'external' | 'whisper_script' | 'video_script'
  resource_id?: string
}

// ─── Governance ───────────────────────────────────────────────────────────────
export type PolicyDecision = 'APPROVED' | 'REVIEW_REQUIRED' | 'REJECT'

export interface GateResult {
  gate: 'content_safety' | 'pedagogical_alignment' | 'socrates_epistemic'
  passed: boolean
  score?: number
  notes?: string
}

// ─── SOCRATES Audit ───────────────────────────────────────────────────────────
export type SocratesOverallStatus = 'CLEARED' | 'CONDITIONAL' | 'REJECTED'

export interface SocratesAuditResult {
  certificate_id: string
  content_id: string
  audit_date: string
  layers_applied: number[]
  cleared_claims: AuditClaim[]
  flagged_claims: FlaggedClaim[]
  overall_status: SocratesOverallStatus
  auditor: string
}

export interface AuditClaim {
  claim: string
}

export interface FlaggedClaim {
  claim: string
  layer: number
  issue: string
  recommendation: string
  severity: 'HIGH' | 'MEDIUM' | 'LOW'
}
