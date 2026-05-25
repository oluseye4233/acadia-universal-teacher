'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { classifyPIL } from '@/lib/pil'

export default function NewStudentPage() {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    age: '',
    dateOfBirth: '',
    discProfile: '' as 'D' | 'I' | 'S' | 'C' | '',
    email: '',
    notes: '',
  })

  async function handleSave() {
    if (!form.name || !form.age) {
      setError('Name and age are required')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      const institutionId = (user?.app_metadata as any)?.institution_id
      const age = parseInt(form.age, 10)
      const pilLevel = classifyPIL(age)

      const { error: err } = await supabase.from('learner_profiles').insert({
        institution_id: institutionId,
        name: form.name,
        age,
        date_of_birth: form.dateOfBirth || null,
        pil_level: pilLevel,
        disc_profile: form.discProfile || null,
      })
      if (err) throw err

      router.push('/students')
    } catch (e: any) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const age = form.age ? parseInt(form.age, 10) : null
  const previewPIL = age != null && !isNaN(age) ? classifyPIL(age) : null

  return (
    <div className="max-w-lg">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Add Student</h1>
        <p className="text-sm text-gray-500 mt-1">ACADIA auto-assigns PIL level based on age.</p>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="text-sm font-medium">Full Name *</label>
          <input type="text" value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            placeholder="Student Name"
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Age *</label>
            <input type="number" min="3" max="100" value={form.age}
              onChange={e => setForm(f => ({ ...f, age: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
            {previewPIL != null && (
              <p className="text-xs text-primary-600 mt-1">→ PIL-{previewPIL} assigned</p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium">Date of Birth</label>
            <input type="date" value={form.dateOfBirth}
              onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value }))}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
          </div>
        </div>

        {age != null && age < 13 && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
            👶 COPPA protection will be automatically enabled for this student (under 13).
          </div>
        )}

        <div>
          <label className="text-sm font-medium">DISC Profile (optional)</label>
          <div className="mt-1 grid grid-cols-4 gap-2">
            {['D', 'I', 'S', 'C'].map(d => (
              <button key={d} onClick={() => setForm(f => ({ ...f, discProfile: d === f.discProfile ? '' : d as any }))}
                className={`py-2 rounded-lg border text-sm font-bold ${
                  form.discProfile === d
                    ? d === 'D' ? 'border-red-500 bg-red-50 text-red-600' :
                      d === 'I' ? 'border-yellow-500 bg-yellow-50 text-yellow-600' :
                      d === 'S' ? 'border-green-500 bg-green-50 text-green-600' :
                                  'border-blue-500 bg-blue-50 text-blue-600'
                    : 'border-gray-200 text-gray-400'
                }`}>
                {d}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mt-1">D=Dominant · I=Influential · S=Steady · C=Conscientious</p>
        </div>

        <div>
          <label className="text-sm font-medium">Email (optional)</label>
          <input type="email" value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-primary-500" />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
        )}

        <div className="flex gap-3">
          <button onClick={() => router.back()} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
            {saving ? 'Adding…' : 'Add Student'}
          </button>
        </div>
      </div>
    </div>
  )
}
