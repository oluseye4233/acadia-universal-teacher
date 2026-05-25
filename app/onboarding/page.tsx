'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { INSTITUTION_TYPES, STANDARDS_LIST } from '@/lib/standards/seed-data'

const STEPS = ['Institution', 'Standards', 'Admin Account', 'LLM Setup']
const LLM_OPTIONS = [
  { id: 'claude', label: 'Claude Sonnet 4.5', desc: 'Recommended — FORGE-certified', badge: 'RECOMMENDED' },
  { id: 'openai', label: 'GPT-4o', desc: 'OpenAI — strong general performance' },
  { id: 'gemini', label: 'Gemini 1.5 Pro', desc: 'Google — multilingual strength' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    type: 'k12' as const,
    country: 'GB',
    standards: [] as string[],
    email: '',
    password: '',
    llm: 'claude',
    contentFilter: 'standard',
    gdpr: false,
    coppa: false,
  })

  function toggleStandard(id: string) {
    setForm(f => ({
      ...f,
      standards: f.standards.includes(id) ? f.standards.filter(s => s !== id) : [...f.standards, id],
    }))
  }

  async function handleFinish() {
    setSaving(true)
    setError(null)
    try {
      const supabase = createClient()

      // 1. Create Supabase Auth account
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      })
      if (authErr) throw authErr
      if (!authData.user) throw new Error('Sign up succeeded but no user returned')

      // 2 & 3. Create institution + member via server action (uses service role to bypass RLS chicken-and-egg)
      const res = await fetch('/api/onboarding/complete', {
        method: 'POST',
        body: JSON.stringify({
          userId: authData.user.id,
          institutionData: {
            name: form.name,
            type: form.type,
            country: form.country,
            standards: form.standards,
            llmConfig: {
              provider: form.llm,
              content_filter: form.contentFilter,
              log_interactions: true,
              require_socrates: true,
              gdpr_mode: form.gdpr,
              coppa_mode: form.coppa,
            },
          },
        }),
        headers: { 'Content-Type': 'application/json' },
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result.error ?? 'Institution setup failed')

      // 4. Send welcome email (best-effort)
      await fetch('/api/email/welcome', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, institution: form.name }),
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => {})

      router.push('/dashboard')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <span className="text-4xl">🏛</span>
          <h1 className="text-2xl font-bold mt-2 text-primary-600">Set up ACADIA</h1>
          <p className="text-gray-500 text-sm">Let's configure your institution's intelligence layer.</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${
                i < step ? 'bg-primary-500 text-white' :
                i === step ? 'bg-primary-100 text-primary-600 ring-2 ring-primary-500' :
                'bg-gray-100 text-gray-400'
              }`}>
                {i < step ? '✓' : i + 1}
              </div>
              {i < STEPS.length - 1 && <div className={`h-0.5 w-6 ${i < step ? 'bg-primary-300' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        <div className="card">
          {/* Step 0: Institution */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">{STEPS[0]}</h2>
              <div>
                <label className="text-sm font-medium">Institution Name</label>
                <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Greenwood Academy" className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Institution Type</label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {[
                    { id: 'k12', label: 'K-12 School', icon: '🏫' },
                    { id: 'higher_education', label: 'Higher Education', icon: '🎓' },
                    { id: 'corporate', label: 'Corporate', icon: '🏢' },
                    { id: 'homeschool', label: 'Homeschool', icon: '🏠' },
                  ].map(({ id, label, icon }) => (
                    <button key={id} onClick={() => setForm(f => ({ ...f, type: id as any }))}
                      className={`flex items-center gap-2 p-3 rounded-lg border text-sm text-left ${form.type === id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                      <span className="text-xl">{icon}</span> {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 1: Standards */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">{STEPS[1]}</h2>
              <p className="text-sm text-gray-500">Select the educational standards you teach to.</p>
              <div className="space-y-2">
                {[
                  { id: 'common_core', label: 'Common Core', desc: 'USA — Math & ELA K-8' },
                  { id: 'ib_myp', label: 'IB MYP', desc: 'International Baccalaureate' },
                  { id: 'uk_nc', label: 'UK National Curriculum', desc: 'KS1–KS3' },
                  { id: 'bologna', label: 'Bologna/EQF', desc: 'European Qualifications Framework' },
                  { id: 'unesco_isced', label: 'UNESCO ISCED', desc: 'International Classification' },
                ].map(({ id, label, desc }) => (
                  <label key={id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${form.standards.includes(id) ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <div>
                      <div className="font-medium text-sm">{label}</div>
                      <div className="text-xs text-gray-400">{desc}</div>
                    </div>
                    <input type="checkbox" checked={form.standards.includes(id)} onChange={() => toggleStandard(id)} className="sr-only" />
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${form.standards.includes(id) ? 'border-primary-500 bg-primary-500' : 'border-gray-300'}`}>
                      {form.standards.includes(id) && <span className="text-white text-xs">✓</span>}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Admin account */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">{STEPS[2]}</h2>
              <div>
                <label className="text-sm font-medium">Admin Email</label>
                <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Password</label>
                <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
            </div>
          )}

          {/* Step 3: LLM Setup */}
          {step === 3 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">{STEPS[3]}</h2>
              <div className="space-y-2">
                {LLM_OPTIONS.map(({ id, label, desc, badge }) => (
                  <label key={id} onClick={() => setForm(f => ({ ...f, llm: id }))}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer ${form.llm === id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <div className="flex-1">
                      <div className="font-medium text-sm flex items-center gap-2">
                        {label}
                        {badge && <span className="text-xs bg-primary-100 text-primary-600 px-1.5 py-0.5 rounded">{badge}</span>}
                      </div>
                      <div className="text-xs text-gray-400">{desc}</div>
                    </div>
                    <div className={`w-4 h-4 rounded-full border-2 ${form.llm === id ? 'border-primary-500 bg-primary-500' : 'border-gray-300'}`} />
                  </label>
                ))}
              </div>
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.gdpr} onChange={e => setForm(f => ({ ...f, gdpr: e.target.checked }))} />
                  Enable GDPR mode (EU data residency compliance)
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={form.coppa} onChange={e => setForm(f => ({ ...f, coppa: e.target.checked }))} />
                  Enable COPPA mode (under-13 learner protection)
                </label>
              </div>
            </div>
          )}

          {error && <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>}

          {/* Nav buttons */}
          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="btn-secondary flex-1">← Back</button>
            )}
            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="btn-primary flex-1">Continue →</button>
            ) : (
              <button onClick={handleFinish} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Setting up ACADIA…' : 'Launch ACADIA 🚀'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
