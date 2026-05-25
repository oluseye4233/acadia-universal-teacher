'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const BLOOM_LEVELS = [
  { level: 1, label: 'Remember', desc: 'Recall facts and basic concepts' },
  { level: 2, label: 'Understand', desc: 'Explain ideas or concepts' },
  { level: 3, label: 'Apply', desc: 'Use information in new situations' },
  { level: 4, label: 'Analyse', desc: 'Draw connections among ideas' },
  { level: 5, label: 'Evaluate', desc: 'Justify a decision or course of action' },
  { level: 6, label: 'Create', desc: 'Produce new or original work' },
]

export default function NewCurriculumPage() {
  const router = useRouter()
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    subject: '',
    gradeLevel: '',
    durationWeeks: '12',
    bloomTarget: 3,
    pilLevel: 5,
    knowledgeAssetIds: [] as string[],
    standards: [] as string[],
    teachingMethodology: 'socratic' as const,
    additionalContext: '',
  })

  async function handleGenerate() {
    if (!form.subject) {
      setError('Subject is required')
      return
    }
    setGenerating(true)
    setError(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const institutionId = (user?.app_metadata as any)?.institution_id

      // Insert placeholder curriculum → triggers backend generation
      const { data: curriculum, error: err } = await supabase
        .from('curricula')
        .insert({
          institution_id: institutionId,
          created_by: user?.id,
          status: 'draft',
          pil_level: form.pilLevel,
          bloom_level: form.bloomTarget,
          knowledge_asset_ids: form.knowledgeAssetIds,
          curriculum_data: {
            subject: form.subject,
            grade_level: form.gradeLevel,
            duration_weeks: parseInt(form.durationWeeks, 10),
            teaching_methodology: form.teachingMethodology,
            additional_context: form.additionalContext,
            standards_selected: form.standards,
          },
        })
        .select()
        .single()
      if (err) throw err

      // Invoke generate-curriculum Edge Function
      await supabase.functions.invoke('generate-curriculum', {
        body: {
          curriculum_id: curriculum.id,
          bloom_level: form.bloomTarget,
          pil_level: form.pilLevel,
        },
      })

      router.push(`/curriculum/${curriculum.id}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">New Curriculum</h1>
        <p className="text-sm text-gray-500 mt-1">
          ACADIA will generate a complete curriculum aligned to your standards and learner profiles.
        </p>
      </div>

      <div className="card space-y-6">
        {/* Subject */}
        <div>
          <label className="text-sm font-medium">Subject *</label>
          <input type="text" value={form.subject}
            onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
            placeholder="e.g. Year 9 Mathematics, AP Biology, Business Communication"
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        {/* Grade level */}
        <div>
          <label className="text-sm font-medium">Grade / Level</label>
          <input type="text" value={form.gradeLevel}
            onChange={e => setForm(f => ({ ...f, gradeLevel: e.target.value }))}
            placeholder="e.g. Year 9, Grade 10, Undergraduate Year 1"
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        {/* Duration */}
        <div>
          <label className="text-sm font-medium">Duration (weeks)</label>
          <input type="number" min="1" max="52" value={form.durationWeeks}
            onChange={e => setForm(f => ({ ...f, durationWeeks: e.target.value }))}
            className="mt-1 w-32 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        {/* PIL Level */}
        <div>
          <label className="text-sm font-medium">PIL Level (Learner Age Group)</label>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(l => (
              <button key={l} onClick={() => setForm(f => ({ ...f, pilLevel: l }))}
                className={`py-2 rounded-lg border text-xs font-medium ${
                  form.pilLevel === l ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500'
                }`}>
                PIL-{l}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-1">
            PIL-0 (age 0–5) · PIL-3 (11–14) · PIL-5 (16–19) · PIL-7 (22–25) · PIL-8+ (graduate)
          </p>
        </div>

        {/* Bloom's Target */}
        <div>
          <label className="text-sm font-medium">Bloom's Taxonomy Target</label>
          <div className="mt-2 space-y-1">
            {BLOOM_LEVELS.map(({ level, label, desc }) => (
              <label key={level}
                className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer ${
                  form.bloomTarget === level ? 'border-primary-500 bg-primary-50' : 'border-gray-100 hover:border-gray-200'
                }`}>
                <input type="radio" name="bloom" checked={form.bloomTarget === level}
                  onChange={() => setForm(f => ({ ...f, bloomTarget: level }))} className="sr-only" />
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
                  form.bloomTarget === level ? 'border-primary-500 bg-primary-500 text-white' : 'border-gray-200 text-gray-400'
                }`}>{level}</div>
                <div>
                  <div className="text-sm font-medium">{label}</div>
                  <div className="text-xs text-gray-400">{desc}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Teaching methodology */}
        <div>
          <label className="text-sm font-medium">Teaching Methodology</label>
          <select value={form.teachingMethodology}
            onChange={e => setForm(f => ({ ...f, teachingMethodology: e.target.value as any }))}
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500">
            <option value="socratic">Socratic Method</option>
            <option value="inquiry_based">Inquiry-Based Learning</option>
            <option value="direct_instruction">Direct Instruction</option>
            <option value="project_based">Project-Based Learning</option>
            <option value="flipped_classroom">Flipped Classroom</option>
          </select>
        </div>

        {/* Additional context */}
        <div>
          <label className="text-sm font-medium">Additional Context</label>
          <textarea value={form.additionalContext}
            onChange={e => setForm(f => ({ ...f, additionalContext: e.target.value }))}
            rows={3}
            placeholder="Any specific requirements, constraints, or focus areas…"
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
        )}

        <div className="flex gap-3">
          <button onClick={() => router.back()} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleGenerate} disabled={generating} className="btn-primary flex-1">
            {generating ? '⏳ Generating…' : '✦ Generate Curriculum'}
          </button>
        </div>
      </div>
    </div>
  )
}
