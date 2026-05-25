import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft: { label: 'Draft', color: 'bg-gray-100 text-gray-600' },
  socrates_pending: { label: 'Awaiting Audit', color: 'bg-amber-100 text-amber-700' },
  socrates_passed: { label: 'SOCRATES Passed', color: 'bg-green-100 text-green-700' },
  approved: { label: 'Approved', color: 'bg-blue-100 text-blue-700' },
  active: { label: 'Active', color: 'bg-primary-100 text-primary-700' },
}

export default async function CurriculumPage() {
  const supabase = await createClient()

  const { data: curricula } = await supabase
    .from('curricula')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Curricula</h1>
          <p className="text-sm text-gray-500 mt-1">
            {curricula?.length ?? 0} curricula · AI-generated, SOCRATES-audited
          </p>
        </div>
        <Link href="/curriculum/new" className="btn-primary">+ New Curriculum</Link>
      </div>

      {!curricula?.length ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📚</div>
          <h2 className="font-bold text-lg mb-2">No curricula yet</h2>
          <p className="text-sm text-gray-500 mb-6">
            Upload knowledge assets first, then generate a curriculum aligned to your standards.
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/knowledge" className="btn-secondary">Upload Knowledge</Link>
            <Link href="/curriculum/new" className="btn-primary">Create Curriculum</Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {curricula.map((c: any) => {
            const status = STATUS_CONFIG[c.status] ?? STATUS_CONFIG.draft
            const data = c.curriculum_data ?? {}
            return (
              <Link key={c.id} href={`/curriculum/${c.id}`}
                className="card flex items-start justify-between hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="font-bold">{data.title ?? 'Untitled Curriculum'}</h2>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{data.overview}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                    {data.subject && <span>📖 {data.subject}</span>}
                    {data.grade_level && <span>🎓 {data.grade_level}</span>}
                    {data.duration_weeks && <span>📅 {data.duration_weeks} weeks</span>}
                    {data.units?.length && <span>📦 {data.units.length} units</span>}
                    {c.pil_level != null && (
                      <span className="pil-badge">PIL-{c.pil_level}</span>
                    )}
                  </div>
                </div>
                <div className="ml-4 text-xs text-gray-300">
                  {new Date(c.created_at).toLocaleDateString()}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
