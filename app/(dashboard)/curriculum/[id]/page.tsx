import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { BLOOM_LABELS } from '@/types'
import Link from 'next/link'

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  socrates_pending: 'bg-amber-100 text-amber-700',
  socrates_passed: 'bg-green-100 text-green-700',
  approved: 'bg-blue-100 text-blue-700',
  active: 'bg-primary-100 text-primary-700',
}

export default async function CurriculumDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: curriculum } = await supabase
    .from('curricula')
    .select('*, socrates_audits(*)')
    .eq('id', params.id)
    .single()

  if (!curriculum) notFound()

  const data = curriculum.curriculum_data ?? {}
  const units = data.units ?? []
  const audit = curriculum.socrates_audits?.[0]
  const statusColor = STATUS_COLORS[curriculum.status] ?? STATUS_COLORS.draft

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold">{data.title ?? data.subject ?? 'Curriculum'}</h1>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor}`}>
              {curriculum.status}
            </span>
          </div>
          <div className="flex gap-3 text-xs text-gray-400 mt-1">
            {data.subject && <span>📖 {data.subject}</span>}
            {data.grade_level && <span>🎓 {data.grade_level}</span>}
            {data.duration_weeks && <span>📅 {data.duration_weeks} weeks</span>}
            {curriculum.pil_level != null && <span className="pil-badge">PIL-{curriculum.pil_level}</span>}
            {curriculum.bloom_level && (
              <span>🧠 {BLOOM_LABELS[curriculum.bloom_level as keyof typeof BLOOM_LABELS]}</span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/sow/new?curriculum_id=${curriculum.id}`} className="btn-primary text-sm">
            Generate SOW
          </Link>
        </div>
      </div>

      {/* SOCRATES status */}
      {curriculum.socrates_status && (
        <div className={`mb-6 p-4 rounded-xl border ${
          curriculum.socrates_status === 'APPROVED' ? 'bg-green-50 border-green-200' :
          curriculum.socrates_status === 'CONDITIONAL' ? 'bg-amber-50 border-amber-200' :
          curriculum.socrates_status === 'REJECTED' ? 'bg-red-50 border-red-200' :
          'bg-gray-50 border-gray-200'
        }`}>
          <div className="flex items-center gap-2 font-medium mb-1">
            {curriculum.socrates_status === 'APPROVED' && '✅'}
            {curriculum.socrates_status === 'CONDITIONAL' && '⚠️'}
            {curriculum.socrates_status === 'REJECTED' && '❌'}
            {curriculum.socrates_status === 'PENDING' && '⏳'}
            SOCRATES Audit: {curriculum.socrates_status}
          </div>
          {audit?.certificate?.id && (
            <p className="text-xs text-gray-500 font-mono">{audit.certificate.id}</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overview */}
        <div className="lg:col-span-2 space-y-6">
          {/* Overview card */}
          {data.overview && (
            <div className="card">
              <h2 className="font-bold mb-3">Overview</h2>
              <p className="text-sm text-gray-600">{data.overview}</p>
            </div>
          )}

          {/* Units */}
          {units.length > 0 && (
            <div className="card">
              <h2 className="font-bold mb-4">Units ({units.length})</h2>
              <div className="space-y-4">
                {units.map((unit: any, i: number) => (
                  <div key={i} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-bold">
                        {i + 1}
                      </span>
                      <h3 className="font-medium">{unit.title}</h3>
                      {unit.duration_weeks && (
                        <span className="text-xs text-gray-400 ml-auto">{unit.duration_weeks}w</span>
                      )}
                    </div>
                    {unit.description && (
                      <p className="text-sm text-gray-500 mb-3">{unit.description}</p>
                    )}
                    {unit.lessons?.length > 0 && (
                      <div className="space-y-1">
                        {unit.lessons.map((lesson: any, j: number) => (
                          <div key={j} className="flex items-center gap-2 text-xs text-gray-500 pl-2">
                            <span className="text-gray-300">—</span>
                            {lesson.title}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Learning objectives */}
          {data.learning_objectives?.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Learning Objectives</h3>
              <ul className="space-y-2">
                {data.learning_objectives.map((obj: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
                    <span className="text-primary-400 mt-0.5">□</span>
                    {obj}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Standards */}
          {data.standards_selected?.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Standards</h3>
              <div className="flex flex-wrap gap-1">
                {data.standards_selected.map((s: string) => (
                  <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {curriculum.status === 'draft' && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Actions</h3>
              <div className="space-y-2">
                <button className="btn-secondary w-full text-sm">Run SOCRATES Audit</button>
                <button className="btn-secondary w-full text-sm">Export PDF</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
