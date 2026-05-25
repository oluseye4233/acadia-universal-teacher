'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

// 30-question KOPA diagnostic (Knowledge, Orientation, Process, Achievement)
const KOPA_QUESTIONS = [
  // Knowledge domain (7)
  { id: 'k1', domain: 'K', text: 'When learning something new, I prefer to understand the underlying theory first.', scale: 5 },
  { id: 'k2', domain: 'K', text: 'I regularly seek out additional resources beyond what is assigned.', scale: 5 },
  { id: 'k3', domain: 'K', text: 'I can explain concepts in my own words to others.', scale: 5 },
  { id: 'k4', domain: 'K', text: 'I make connections between new information and things I already know.', scale: 5 },
  { id: 'k5', domain: 'K', text: 'I question assumptions in the material I study.', scale: 5 },
  { id: 'k6', domain: 'K', text: 'I can identify when I don\'t understand something.', scale: 5 },
  { id: 'k7', domain: 'K', text: 'I use multiple sources to verify information.', scale: 5 },
  // Orientation domain (8)
  { id: 'o1', domain: 'O', text: 'I set specific learning goals before starting a new topic.', scale: 5 },
  { id: 'o2', domain: 'O', text: 'I persist through difficult material without giving up.', scale: 5 },
  { id: 'o3', domain: 'O', text: 'I am motivated by the learning itself, not just grades or rewards.', scale: 5 },
  { id: 'o4', domain: 'O', text: 'I reflect on my learning progress regularly.', scale: 5 },
  { id: 'o5', domain: 'O', text: 'I believe my abilities can improve with effort.', scale: 5 },
  { id: 'o6', domain: 'O', text: 'I learn from mistakes rather than feeling defeated by them.', scale: 5 },
  { id: 'o7', domain: 'O', text: 'I take initiative to start learning tasks without being told.', scale: 5 },
  { id: 'o8', domain: 'O', text: 'I enjoy the challenge of hard problems.', scale: 5 },
  // Process domain (8)
  { id: 'p1', domain: 'P', text: 'I use structured notes or summaries to organise my learning.', scale: 5 },
  { id: 'p2', domain: 'P', text: 'I test my own understanding by creating practice questions.', scale: 5 },
  { id: 'p3', domain: 'P', text: 'I space my learning over time rather than cramming.', scale: 5 },
  { id: 'p4', domain: 'P', text: 'I can work effectively both alone and in groups.', scale: 5 },
  { id: 'p5', domain: 'P', text: 'I plan my time to complete learning tasks ahead of deadlines.', scale: 5 },
  { id: 'p6', domain: 'P', text: 'I adjust my learning strategy when something is not working.', scale: 5 },
  { id: 'p7', domain: 'P', text: 'I can focus for extended periods when needed.', scale: 5 },
  { id: 'p8', domain: 'P', text: 'I actively seek feedback on my work.', scale: 5 },
  // Achievement domain (7)
  { id: 'a1', domain: 'A', text: 'I can apply what I have learned to new situations.', scale: 5 },
  { id: 'a2', domain: 'A', text: 'I produce work that demonstrates my understanding clearly.', scale: 5 },
  { id: 'a3', domain: 'A', text: 'I can evaluate the quality of my own work objectively.', scale: 5 },
  { id: 'a4', domain: 'A', text: 'I complete learning tasks to a high standard.', scale: 5 },
  { id: 'a5', domain: 'A', text: 'I track my progress towards learning goals.', scale: 5 },
  { id: 'a6', domain: 'A', text: 'I can explain how what I know has grown through a course.', scale: 5 },
  { id: 'a7', domain: 'A', text: 'I transfer skills from one subject to help me in another.', scale: 5 },
]

const SCALE_LABELS = ['Never', 'Rarely', 'Sometimes', 'Often', 'Always']

const ARCHETYPES: Record<string, string> = {
  'high_high_high_high': 'The Scholar',
  'high_high_low_high': 'The Theorist',
  'high_low_high_high': 'The Practitioner',
  'low_high_high_high': 'The Builder',
  'high_high_high_low': 'The Explorer',
  'low_low_high_high': 'The Craftsperson',
  'high_low_low_low': 'The Thinker',
  'low_high_low_low': 'The Driver',
  'default': 'The Balanced Learner',
}

function getArchetype(scores: Record<string, number>): string {
  const level = (s: number) => s >= 70 ? 'high' : 'low'
  const key = `${level(scores.K)}_${level(scores.O)}_${level(scores.P)}_${level(scores.A)}`
  return ARCHETYPES[key] ?? ARCHETYPES.default
}

function getZPDTier(overall: number): string {
  if (overall < 40) return 'intensive_support'
  if (overall <= 70) return 'standard_scaffolding'
  return 'extension'
}

export default function KOPAAssessmentPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [currentQ, setCurrentQ] = useState(0)

  const totalQuestions = KOPA_QUESTIONS.length
  const answered = Object.keys(answers).length
  const allAnswered = answered === totalQuestions
  const progress = Math.round((answered / totalQuestions) * 100)

  function setAnswer(id: string, value: number) {
    setAnswers(prev => ({ ...prev, [id]: value }))
    if (currentQ < totalQuestions - 1) {
      setTimeout(() => setCurrentQ(q => q + 1), 300)
    }
  }

  async function handleSubmit() {
    if (!allAnswered) return
    setSubmitting(true)
    try {
      const supabase = createClient()

      // Calculate domain scores
      const domains = { K: [] as number[], O: [] as number[], P: [] as number[], A: [] as number[] }
      for (const q of KOPA_QUESTIONS) {
        const score = answers[q.id] ?? 3
        const normalised = ((score - 1) / 4) * 100
        domains[q.domain as keyof typeof domains].push(normalised)
      }

      const domainScores = {
        knowledge: Math.round(domains.K.reduce((a, b) => a + b, 0) / domains.K.length),
        orientation: Math.round(domains.O.reduce((a, b) => a + b, 0) / domains.O.length),
        process: Math.round(domains.P.reduce((a, b) => a + b, 0) / domains.P.length),
        achievement: Math.round(domains.A.reduce((a, b) => a + b, 0) / domains.A.length),
      }

      const overall = Math.round(Object.values(domainScores).reduce((a, b) => a + b, 0) / 4)
      const archetype = getArchetype({
        K: domainScores.knowledge,
        O: domainScores.orientation,
        P: domainScores.process,
        A: domainScores.achievement,
      })

      const { data: { user } } = await supabase.auth.getUser()
      const institutionId = (user?.app_metadata as any)?.institution_id

      // Invoke score-kopa Edge Function for recommendations
      const { data: result } = await supabase.functions.invoke('score-kopa', {
        body: {
          learner_id: params.id,
          answers,
          domain_scores: domainScores,
          overall_score: overall,
          archetype,
          zpd_tier: getZPDTier(overall),
        },
      })

      const assessment = {
        overall_score: overall,
        domain_scores: domainScores,
        archetype,
        zpd_tier: getZPDTier(overall),
        disc_profile: result?.disc_profile ?? null,
        recommendations: result?.recommendations ?? [],
        assessed_at: new Date().toISOString(),
      }

      // Update learner profile
      await supabase
        .from('learner_profiles')
        .update({ kopa_assessment: assessment })
        .eq('id', params.id)

      // Log to kopa_history
      await supabase.from('kopa_history').insert({
        institution_id: institutionId,
        learner_id: params.id,
        assessment_result: assessment,
        questions_answered: totalQuestions,
      })

      router.push(`/students/${params.id}`)
    } catch (e: any) {
      console.error(e)
    } finally {
      setSubmitting(false)
    }
  }

  const q = KOPA_QUESTIONS[currentQ]

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">KOPA Diagnostic</h1>
        <p className="text-sm text-gray-500 mt-1">
          30 questions · Knowledge · Orientation · Process · Achievement
        </p>
        <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-500 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">{answered} of {totalQuestions} answered</p>
      </div>

      {/* Navigator dots */}
      <div className="flex flex-wrap gap-1 mb-6">
        {KOPA_QUESTIONS.map((q, i) => (
          <button
            key={q.id}
            onClick={() => setCurrentQ(i)}
            className={`w-5 h-5 rounded text-xs font-medium ${
              answers[q.id] != null ? 'bg-primary-500 text-white' :
              i === currentQ ? 'bg-primary-100 text-primary-600 ring-2 ring-primary-500' :
              'bg-gray-100 text-gray-400'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {/* Current question */}
      <div className="card">
        <div className="flex items-center gap-2 mb-2">
          <span className={`text-xs font-bold px-2 py-0.5 rounded ${
            q.domain === 'K' ? 'bg-blue-100 text-blue-700' :
            q.domain === 'O' ? 'bg-green-100 text-green-700' :
            q.domain === 'P' ? 'bg-amber-100 text-amber-700' :
            'bg-purple-100 text-purple-700'
          }`}>
            {q.domain === 'K' ? 'Knowledge' :
             q.domain === 'O' ? 'Orientation' :
             q.domain === 'P' ? 'Process' : 'Achievement'}
          </span>
          <span className="text-xs text-gray-400">Q{currentQ + 1} of {totalQuestions}</span>
        </div>

        <p className="text-base font-medium text-gray-800 mb-6">{q.text}</p>

        <div className="grid grid-cols-5 gap-2">
          {SCALE_LABELS.map((label, i) => {
            const value = i + 1
            return (
              <button
                key={value}
                onClick={() => setAnswer(q.id, value)}
                className={`py-3 rounded-lg border text-center transition-all ${
                  answers[q.id] === value
                    ? 'border-primary-500 bg-primary-500 text-white'
                    : 'border-gray-200 hover:border-primary-300 text-gray-600'
                }`}
              >
                <div className="text-lg font-bold">{value}</div>
                <div className="text-xs mt-0.5">{label}</div>
              </button>
            )
          })}
        </div>

        {/* Navigation */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setCurrentQ(q => Math.max(0, q - 1))}
            disabled={currentQ === 0}
            className="btn-secondary flex-1 disabled:opacity-40"
          >
            ← Back
          </button>
          {currentQ < totalQuestions - 1 ? (
            <button onClick={() => setCurrentQ(q => q + 1)} className="btn-primary flex-1">
              Next →
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!allAnswered || submitting}
              className="btn-primary flex-1"
            >
              {submitting ? 'Calculating…' : allAnswered ? 'Submit KOPA →' : `${totalQuestions - answered} remaining`}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
