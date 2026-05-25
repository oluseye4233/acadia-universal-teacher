import { createClient } from '@/lib/supabase/server'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const institutionId = (user?.app_metadata as any)?.institution_id

  // Fetch dashboard stats
  const [
    { count: assetCount },
    { count: curriculumCount },
    { count: sowCount },
    { count: learnerCount },
  ] = await Promise.all([
    supabase.from('knowledge_assets').select('*', { count: 'exact', head: true }).eq('institution_id', institutionId ?? ''),
    supabase.from('curricula').select('*', { count: 'exact', head: true }).eq('institution_id', institutionId ?? ''),
    supabase.from('schemes_of_work').select('*', { count: 'exact', head: true }).eq('institution_id', institutionId ?? ''),
    supabase.from('learner_profiles').select('*', { count: 'exact', head: true }).eq('institution_id', institutionId ?? ''),
  ])

  const stats = [
    { label: 'Knowledge Assets', value: assetCount ?? 0, icon: '📚', href: '/knowledge' },
    { label: 'Curricula', value: curriculumCount ?? 0, icon: '🎓', href: '/curriculum' },
    { label: 'SOW Weeks', value: sowCount ?? 0, icon: '📋', href: '/sow' },
    { label: 'Learners', value: learnerCount ?? 0, icon: '👩‍🎓', href: '/students' },
  ]

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Welcome back. Your ACADIA intelligence overview.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon, href }) => (
          <a key={label} href={href} className="card hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl">{icon}</span>
              <span className="text-3xl font-bold text-primary-600">{value}</span>
            </div>
            <div className="text-sm text-gray-500 font-medium">{label}</div>
          </a>
        ))}
      </div>

      {/* Quick actions */}
      <div className="card mb-6">
        <h2 className="font-bold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { href: '/knowledge', label: 'Upload Knowledge', icon: '📥' },
            { href: '/curriculum/new', label: 'New Curriculum', icon: '✨' },
            { href: '/whisper', label: 'WHISPER Classroom', icon: '🎤' },
            { href: '/governance', label: 'LLM Governance', icon: '⚖️' },
          ].map(({ href, label, icon }) => (
            <a
              key={href}
              href={href}
              className="flex flex-col items-center gap-2 p-4 rounded-lg border border-gray-200 hover:border-primary-300 hover:bg-primary-50 transition-colors text-center"
            >
              <span className="text-2xl">{icon}</span>
              <span className="text-xs font-medium text-gray-600">{label}</span>
            </a>
          ))}
        </div>
      </div>

      {/* LGL notice */}
      <div className="card bg-primary-50 border-primary-200">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚖️</span>
          <div>
            <h3 className="font-semibold text-primary-800">LLM Governance Active</h3>
            <p className="text-sm text-primary-600 mt-1">
              All AI-generated content passes through the 3-gate policy engine:
              Content Safety → Pedagogical Alignment → SOCRATES Epistemic Audit.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
