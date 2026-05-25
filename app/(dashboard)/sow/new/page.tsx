'use client'
import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Suspense } from 'react'

function SOWNewForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const curriculumId = searchParams.get('curriculum_id')

  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [curricula, setCurricula] = useState<any[]>([])

  const [form, setForm] = useState({
    curriculumId: curriculumId ?? '',
    weekNumber: '1',
    unitIndex: '0',
    pilLevel: 5,
    bloomLevel: 3,
    teachingMethodology: 'socratic',
    generateTranslations: false,
    languages: [] as string[],
  })

  useEffect(() => {
    const supabase = createClient()
    supabase.from('curricula').select('id, curriculum_data').order('created_at', { ascending: false })
      .then(({ data }) => setCurricula(data ?? []))
  }, [])

  async function handleGenerate() {
    if (!form.curriculumId) {
      setError('Please select a curriculum')
      return
    }
    setGenerating(true)
    setError(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const institutionId = (user?.app_metadata as any)?.institution_id

      const { data: sow, error: sowErr } = await supabase
        .from('schemes_of_work')
        .insert({
          institution_id: institutionId,
          curriculum_id: form.curriculumId,
          week_number: parseInt(form.weekNumber, 10),
          created_by: user?.id,
          sow_data: {
            pil_level: form.pilLevel,
            bloom_level: form.bloomLevel,
            teaching_methodology: form.teachingMethodology,
          },
        })
        .select()
        .single()
      if (sowErr) throw sowErr

      // Invoke Edge Function to generate SOW content
      await supabase.functions.invoke('generate-sow', {
        body: {
          sow_id: sow.id,
          curriculum_id: form.curriculumId,
          week_number: parseInt(form.weekNumber, 10),
          unit_index: parseInt(form.unitIndex, 10),
          pil_level: form.pilLevel,
          bloom_level: form.bloomLevel,
          teaching_methodology: form.teachingMethodology,
          generate_translations: form.generateTranslations,
          languages: form.languages,
        },
      })

      router.push(`/sow/${sow.id}`)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Generate Scheme of Work</h1>
        <p className="text-sm text-gray-500 mt-1">
          ACADIA generates a detailed weekly lesson plan from your curriculum.
        </p>
      </div>

      <div className="card space-y-5">
        {/* Curriculum select */}
        <div>
          <label className="text-sm font-medium">Curriculum *</label>
          <select value={form.curriculumId}
            onChange={e => setForm(f => ({ ...f, curriculumId: e.target.value }))}
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500">
            <option value="">Select a curriculum…</option>
            {curricula.map(c => (
              <option key={c.id} value={c.id}>
                {c.curriculum_data?.subject ?? c.curriculum_data?.title ?? c.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </div>

        {/* Week number */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Week Number</label>
            <input type="number" min="1" max="52" value={form.weekNumber}
              onChange={e => setForm(f => ({ ...f, weekNumber: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Unit Index</label>
            <input type="number" min="0" value={form.unitIndex}
              onChange={e => setForm(f => ({ ...f, unitIndex: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
          </div>
        </div>

        {/* PIL + Bloom */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">PIL Level</label>
            <select value={form.pilLevel}
              onChange={e => setForm(f => ({ ...f, pilLevel: parseInt(e.target.value, 10) }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500">
              {[0,1,2,3,4,5,6,7,8].map(l => (
                <option key={l} value={l}>PIL-{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium">Bloom's Level</label>
            <select value={form.bloomLevel}
              onChange={e => setForm(f => ({ ...f, bloomLevel: parseInt(e.target.value, 10) }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500">
              {[1,2,3,4,5,6].map(l => (
                <option key={l} value={l}>Level {l}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Translations */}
        <div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={form.generateTranslations}
              onChange={e => setForm(f => ({ ...f, generateTranslations: e.target.checked }))} />
            Generate translations (DeepL Pro — 25 languages)
          </label>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
        )}

        <div className="flex gap-3">
          <button onClick={() => router.back()} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleGenerate} disabled={generating} className="btn-primary flex-1">
            {generating ? '⏳ Generating…' : '📅 Generate SOW'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function SOWNewPage() {
  return (
    <Suspense>
      <SOWNewForm />
    </Suspense>
  )
}
