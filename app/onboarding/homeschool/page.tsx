'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { classifyPIL } from '@/lib/pil'

const STEPS = ['Parent Account', 'Child Profile', 'Learning Style']

const DISC_OPTIONS = [
  { id: 'D', label: 'Direct & Decisive', desc: 'Goal-oriented, loves challenges', emoji: '🎯' },
  { id: 'I', label: 'Inspiring & Interactive', desc: 'Social, creative, enthusiastic', emoji: '🌟' },
  { id: 'S', label: 'Supportive & Steady', desc: 'Patient, collaborative, consistent', emoji: '🤝' },
  { id: 'C', label: 'Careful & Analytical', desc: 'Detail-focused, loves data & facts', emoji: '🔍' },
]

export default function HomeschoolOnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    // Parent
    parentEmail: '',
    parentPassword: '',
    parentName: '',
    // Child
    childName: '',
    childAge: '',
    childDob: '',
    // DISC-lite
    discProfile: '' as 'D' | 'I' | 'S' | 'C' | '',
    learningGoal: '',
    standards: [] as string[],
  })

  function isMinor(age: number) {
    return age < 13
  }

  async function handleFinish() {
    setSaving(true)
    setError(null)
    try {
      const supabase = createClient()
      const age = parseInt(form.childAge, 10)

      // 1. Create parent auth account
      const { data: authData, error: authErr } = await supabase.auth.signUp({
        email: form.parentEmail,
        password: form.parentPassword,
      })
      if (authErr) throw authErr

      // 2. Create homeschool institution
      const { data: inst, error: instErr } = await supabase
        .from('institutions')
        .insert({
          name: `${form.parentName}'s Homeschool`,
          type: 'homeschool',
          country_code: 'US',
          standards_selected: form.standards,
          llm_governance_config: {
            provider: 'claude',
            content_filter: 'strict',
            log_interactions: true,
            require_socrates: true,
            coppa_mode: isMinor(age),
            gdpr_mode: false,
          },
        })
        .select()
        .single()
      if (instErr) throw instErr

      // 3. Add parent as ADMIN member
      await supabase.from('institution_members' as any).insert({
        institution_id: inst.id,
        user_id: authData.user?.id,
        role: 'ADMIN',
      })

      // 4. Create child learner profile
      const dob = new Date(form.childDob)
      await supabase.from('learner_profiles').insert({
        institution_id: inst.id,
        name: form.childName,
        age,
        date_of_birth: dob.toISOString(),
        pil_level: pilFromAge(age),
        disc_profile: form.discProfile || null,
        // is_minor is a generated column — auto-set
      })

      // 5. COPPA: if minor, parental consent already captured (parent IS the account)
      // Send welcome email
      await fetch('/api/email/welcome', {
        method: 'POST',
        body: JSON.stringify({
          email: form.parentEmail,
          institution: `${form.parentName}'s Homeschool`,
          isHomeschool: true,
        }),
        headers: { 'Content-Type': 'application/json' },
      })

      router.push('/dashboard')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Use canonical PIL classification from lib/pil.ts (BUGMXT LOGIC-008 fix — was using different breakpoints)
  function pilFromAge(age: number): number {
    return classifyPIL(age) as number
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-8">
          <span className="text-4xl">🏠</span>
          <h1 className="text-2xl font-bold mt-2 text-primary-600">Homeschool Setup</h1>
          <p className="text-gray-500 text-sm">ACADIA adapts to your child's unique learning profile.</p>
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
          {/* Step 0: Parent Account */}
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Parent Account</h2>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-700">
                🔒 Your account is both the teacher and legal guardian account. COPPA consent is granted by account creation.
              </div>
              <div>
                <label className="text-sm font-medium">Your Name</label>
                <input type="text" value={form.parentName}
                  onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))}
                  placeholder="Jane Smith"
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <input type="email" value={form.parentEmail}
                  onChange={e => setForm(f => ({ ...f, parentEmail: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Password</label>
                <input type="password" value={form.parentPassword}
                  onChange={e => setForm(f => ({ ...f, parentPassword: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
            </div>
          )}

          {/* Step 1: Child Profile */}
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Child Profile</h2>
              <div>
                <label className="text-sm font-medium">Child's Name</label>
                <input type="text" value={form.childName}
                  onChange={e => setForm(f => ({ ...f, childName: e.target.value }))}
                  placeholder="Alex"
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Age</label>
                <input type="number" min="3" max="25" value={form.childAge}
                  onChange={e => setForm(f => ({ ...f, childAge: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              <div>
                <label className="text-sm font-medium">Date of Birth</label>
                <input type="date" value={form.childDob}
                  onChange={e => setForm(f => ({ ...f, childDob: e.target.value }))}
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
              {form.childAge && parseInt(form.childAge, 10) < 13 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
                  👶 COPPA protection enabled — ACADIA will enforce child-safe content filtering and require parental consent for AI sessions.
                </div>
              )}
              {form.childAge && (
                <div className="p-3 bg-primary-50 border border-primary-200 rounded-lg text-xs text-primary-700">
                  🎓 ACADIA will assign PIL Level {pilFromAge(parseInt(form.childAge, 10))} — automatically matching content complexity to your child's developmental stage.
                </div>
              )}
            </div>
          )}

          {/* Step 2: Learning Style (DISC-lite) */}
          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-bold text-lg">Learning Style</h2>
              <p className="text-sm text-gray-500">
                Select the profile that best describes how {form.childName || 'your child'} learns best.
                ACADIA uses this to personalise teaching methodology.
              </p>
              <div className="space-y-2">
                {DISC_OPTIONS.map(({ id, label, desc, emoji }) => (
                  <button
                    key={id}
                    onClick={() => setForm(f => ({ ...f, discProfile: id as any }))}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left ${
                      form.discProfile === id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="text-2xl">{emoji}</span>
                    <div>
                      <div className="font-medium text-sm">{label}</div>
                      <div className="text-xs text-gray-400">{desc}</div>
                    </div>
                    <div className={`ml-auto w-4 h-4 rounded-full border-2 flex-shrink-0 ${
                      form.discProfile === id ? 'border-primary-500 bg-primary-500' : 'border-gray-300'
                    }`} />
                  </button>
                ))}
              </div>
              <div>
                <label className="text-sm font-medium">Primary Learning Goal (optional)</label>
                <input type="text" value={form.learningGoal}
                  onChange={e => setForm(f => ({ ...f, learningGoal: e.target.value }))}
                  placeholder="e.g. Prepare for GED, master multiplication, learn Spanish"
                  className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Nav */}
          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button onClick={() => setStep(s => s - 1)} className="btn-secondary flex-1">← Back</button>
            )}
            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="btn-primary flex-1">Continue →</button>
            ) : (
              <button onClick={handleFinish} disabled={saving} className="btn-primary flex-1">
                {saving ? 'Creating your homeschool…' : 'Start Learning 🎓'}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Already have an account?{' '}
          <a href="/login" className="text-primary-600 hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  )
}
