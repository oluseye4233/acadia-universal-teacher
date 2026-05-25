import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { BLOOM_LABELS } from '@/types'
import Link from 'next/link'

export default async function StudentDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: learner } = await supabase
    .from('learner_profiles')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!learner) notFound()

  const kopa = learner.kopa_assessment ?? {}
  const hasKopa = kopa.overall_score != null

  // Recent WHISPER sessions
  const { data: sessions } = await supabase
    .from('whisper_sessions')
    .select('id, started_at, ended_at, exchange_count, bloom_levels_hit')
    .eq('learner_id', params.id)
    .order('started_at', { ascending: false })
    .limit(5)

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary-100 text-primary-600 text-2xl flex items-center justify-center font-bold">
            {learner.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{learner.name}</h1>
              {learner.is_minor && (
                <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">COPPA</span>
              )}
            </div>
            <div className="flex gap-3 text-xs text-gray-400 mt-1">
              <span>Age {learner.age}</span>
              <span className="pil-badge">PIL-{learner.pil_level}</span>
              {learner.disc_profile && (
                <span className={`font-mono font-bold ${
                  learner.disc_profile === 'D' ? 'text-red-500' :
                  learner.disc_profile === 'I' ? 'text-yellow-500' :
                  learner.disc_profile === 'S' ? 'text-green-500' :
                  'text-blue-500'
                }`}>
                  DISC-{learner.disc_profile}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {!hasKopa && (
            <Link href={`/students/${params.id}/kopa`} className="btn-primary text-sm">
              Run KOPA Assessment
            </Link>
          )}
          <a href="/whisper" className="btn-secondary text-sm">Start WHISPER</a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* KOPA results */}
          {hasKopa ? (
            <div className="card">
              <h2 className="font-bold mb-4">KOPA Assessment Results</h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-4 bg-primary-50 rounded-xl">
                  <div className="text-3xl font-bold text-primary-600">{kopa.overall_score}</div>
                  <div className="text-xs text-gray-500 mt-1">Overall Score</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-xl">
                  <div className="text-xl font-bold text-gray-700">{kopa.archetype ?? '—'}</div>
                  <div className="text-xs text-gray-500 mt-1">Learning Archetype</div>
                </div>
              </div>

              {/* Domain scores */}
              {kopa.domain_scores && (
                <div className="space-y-3">
                  {Object.entries(kopa.domain_scores).map(([domain, score]) => (
                    <div key={domain}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-600 capitalize">{domain}</span>
                        <span className="text-xs text-gray-400">{String(score)}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-500 rounded-full transition-all"
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {kopa.recommendations?.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="text-xs font-medium text-gray-500 mb-2">Recommendations</div>
                  <ul className="space-y-1">
                    {kopa.recommendations.map((r: string, i: number) => (
                      <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                        <span className="text-primary-400">→</span> {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="card text-center py-10">
              <div className="text-4xl mb-3">🧠</div>
              <h2 className="font-bold mb-2">No KOPA assessment yet</h2>
              <p className="text-sm text-gray-500 mb-4">
                Run the 30-question diagnostic to uncover {learner.name}'s learning archetype and personalise their experience.
              </p>
              <Link href={`/students/${params.id}/kopa`} className="btn-primary">
                Run KOPA Diagnostic
              </Link>
            </div>
          )}

          {/* WHISPER sessions */}
          {sessions && sessions.length > 0 && (
            <div className="card">
              <h2 className="font-bold mb-4">Recent WHISPER Sessions</h2>
              <div className="space-y-2">
                {sessions.map((s: any) => {
                  const duration = s.ended_at
                    ? Math.round((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60000)
                    : null
                  return (
                    <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                      <div className="text-sm">
                        <span className="font-medium">{s.exchange_count ?? 0} exchanges</span>
                        <span className="text-gray-400 ml-2 text-xs">
                          {new Date(s.started_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        {s.bloom_levels_hit?.length > 0 && (
                          <span>Bloom L{Math.max(...s.bloom_levels_hit)}</span>
                        )}
                        <span>{duration != null ? `${duration} min` : 'Active'}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-bold text-sm mb-3">Profile</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Age</span>
                <span className="font-medium">{learner.age}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">PIL Level</span>
                <span className="pil-badge">PIL-{learner.pil_level}</span>
              </div>
              {learner.disc_profile && (
                <div className="flex justify-between">
                  <span className="text-gray-500">DISC</span>
                  <span className="font-mono font-bold">{learner.disc_profile}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">COPPA</span>
                <span className={learner.is_minor ? 'text-blue-600 font-medium' : 'text-gray-400'}>
                  {learner.is_minor ? 'Active' : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {kopa.archetype && (
            <div className="card bg-primary-50 border-primary-100">
              <h3 className="font-bold text-sm mb-2">Learning Archetype</h3>
              <div className="text-lg font-bold text-primary-700">{kopa.archetype}</div>
              {kopa.zpd_tier && (
                <div className="text-xs text-gray-500 mt-1">
                  ZPD: {kopa.zpd_tier.replace('_', ' ')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
