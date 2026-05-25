import { createClient } from '@/lib/supabase/server'

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const institutionId = (user?.app_metadata as any)?.institution_id

  const { data: learners } = await supabase
    .from('learner_profiles')
    .select('*')
    .order('updated_at', { ascending: false })

  const { data: whisperSessions } = await supabase
    .from('whisper_sessions')
    .select('*')
    .order('started_at', { ascending: false })
    .limit(10)

  // At-risk: no learning activity in 7 days + less than 50% progress (placeholder — real calc via learning_history)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  // Treat missing KOPA score as 0 — unassessed + inactive learners ARE at-risk (BUGMXT LOGIC-006)
  const atRisk = learners?.filter(l =>
    l.updated_at < sevenDaysAgo && (l.kopa_assessment?.overall_score ?? 0) < 50
  ) ?? []

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Learner Progress Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">
          {learners?.length ?? 0} learners · {atRisk.length} at-risk
        </p>
      </div>

      {/* At-risk alert */}
      {atRisk.length > 0 && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-center gap-2 text-amber-700 font-medium mb-2">
            ⚠️ At-risk learners ({atRisk.length})
          </div>
          <p className="text-sm text-amber-600">
            These learners have &lt;50% KOPA score and no activity in 7+ days. Send an encouragement email.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {atRisk.map(l => (
              <span key={l.id} className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{l.name}</span>
            ))}
          </div>
        </div>
      )}

      {/* Learner table */}
      <div className="card overflow-hidden">
        <h2 className="font-bold mb-4">All Learners</h2>
        {!learners?.length ? (
          <p className="text-sm text-gray-400">No learners yet. Add learner profiles to track progress.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Learner</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">PIL</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">DISC</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">KOPA</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Archetype</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-500">Last Active</th>
                </tr>
              </thead>
              <tbody>
                {learners.map((l: any) => (
                  <tr key={l.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                    <td className="py-3 pr-4 font-medium">
                      {l.name}
                      {l.is_minor && <span className="ml-1 text-xs text-blue-400">minor</span>}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="pil-badge">PIL-{l.pil_level}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`font-mono font-bold text-sm ${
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
                            <div
                              className="h-full bg-primary-500 rounded-full"
                              style={{ width: `${l.kopa_assessment.overall_score}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500">{l.kopa_assessment.overall_score}</span>
                        </div>
                      ) : <span className="text-gray-300 text-xs">Not assessed</span>}
                    </td>
                    <td className="py-3 pr-4 text-xs text-gray-500">{l.kopa_assessment?.archetype ?? '—'}</td>
                    <td className="py-3 pr-4 text-xs text-gray-400">
                      {new Date(l.updated_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* WHISPER session log */}
      <div className="card mt-6">
        <h2 className="font-bold mb-4">Recent WHISPER Sessions</h2>
        {!whisperSessions?.length ? (
          <p className="text-sm text-gray-400">No WHISPER sessions yet.</p>
        ) : (
          <div className="space-y-2">
            {whisperSessions.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div className="text-sm">
                  <span className="font-medium">{s.exchange_count} exchanges</span>
                  <span className="text-gray-400 ml-2 text-xs">{new Date(s.started_at).toLocaleString()}</span>
                </div>
                <span className="text-xs text-gray-400">
                  {s.ended_at
                    ? `${Math.round((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60000)} min`
                    : 'Active'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
