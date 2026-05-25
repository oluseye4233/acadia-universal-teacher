import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const PIL_COLORS: Record<number, string> = {
  0: 'bg-purple-100 text-purple-700',
  1: 'bg-blue-100 text-blue-700',
  2: 'bg-cyan-100 text-cyan-700',
  3: 'bg-teal-100 text-teal-700',
  4: 'bg-green-100 text-green-700',
  5: 'bg-yellow-100 text-yellow-700',
  6: 'bg-orange-100 text-orange-700',
  7: 'bg-red-100 text-red-700',
  8: 'bg-pink-100 text-pink-700',
}

export default async function StudentsPage() {
  const supabase = await createClient()

  const { data: learners } = await supabase
    .from('learner_profiles')
    .select('*')
    .order('name', { ascending: true })

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-sm text-gray-500 mt-1">
            {learners?.length ?? 0} learner profiles
          </p>
        </div>
        <Link href="/students/new" className="btn-primary">+ Add Student</Link>
      </div>

      {!learners?.length ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">👩‍🎓</div>
          <h2 className="font-bold text-lg mb-2">No students yet</h2>
          <p className="text-sm text-gray-500 mb-6">
            Add learner profiles to track progress, KOPA scores, and personalise teaching.
          </p>
          <Link href="/students/new" className="btn-primary">Add First Student</Link>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Name</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Age</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">PIL</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">DISC</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">KOPA</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Archetype</th>
                  <th className="text-left py-3 pr-4 font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((l: any) => {
                  const isAtRisk = l.updated_at < sevenDaysAgo && (l.kopa_assessment?.overall_score ?? 100) < 50
                  const pilColor = PIL_COLORS[l.pil_level] ?? 'bg-gray-100 text-gray-600'
                  return (
                    <tr key={l.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-bold">
                            {l.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium">{l.name}</div>
                            {l.is_minor && (
                              <div className="text-xs text-blue-400">minor · COPPA</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-gray-500">{l.age}</td>
                      <td className="py-3 pr-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${pilColor}`}>
                          PIL-{l.pil_level}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`font-mono font-bold ${
                          l.disc_profile === 'D' ? 'text-red-500' :
                          l.disc_profile === 'I' ? 'text-yellow-500' :
                          l.disc_profile === 'S' ? 'text-green-500' :
                          'text-blue-500'
                        }`}>{l.disc_profile ?? '—'}</span>
                      </td>
                      <td className="py-3 pr-4">
                        {l.kopa_assessment?.overall_score != null ? (
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full bg-primary-500 rounded-full"
                                style={{ width: `${l.kopa_assessment.overall_score}%` }} />
                            </div>
                            <span className="text-xs text-gray-500">{l.kopa_assessment.overall_score}</span>
                          </div>
                        ) : (
                          <Link href={`/students/${l.id}/kopa`}
                            className="text-xs text-primary-600 hover:underline">Run KOPA →</Link>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-gray-500">{l.kopa_assessment?.archetype ?? '—'}</td>
                      <td className="py-3 pr-4">
                        {isAtRisk ? (
                          <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">At Risk</span>
                        ) : (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Active</span>
                        )}
                      </td>
                      <td className="py-3">
                        <Link href={`/students/${l.id}`} className="text-xs text-gray-400 hover:text-primary-600">
                          View →
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
