import { createClient } from '@/lib/supabase/server'

export default async function GovernancePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const institutionId = (user?.app_metadata as any)?.institution_id

  const { data: institution } = await supabase
    .from('institutions')
    .select('llm_governance_config')
    .eq('id', institutionId ?? '')
    .single()

  const { data: recentLogs } = await supabase
    .from('llm_governance_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20)

  const config = institution?.llm_governance_config ?? {}

  const stats = {
    approved: recentLogs?.filter(l => l.policy_decision === 'APPROVED').length ?? 0,
    review: recentLogs?.filter(l => l.policy_decision === 'REVIEW_REQUIRED').length ?? 0,
    rejected: recentLogs?.filter(l => l.policy_decision === 'REJECT').length ?? 0,
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">LLM Governance Layer</h1>
        <p className="text-sm text-gray-500 mt-1">
          3-gate policy engine · Content Safety → Pedagogical Alignment → SOCRATES Epistemic
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="card border-green-200 bg-green-50">
          <div className="text-3xl font-bold text-green-600">{stats.approved}</div>
          <div className="text-sm text-green-700 mt-1">✅ Approved</div>
        </div>
        <div className="card border-yellow-200 bg-yellow-50">
          <div className="text-3xl font-bold text-yellow-600">{stats.review}</div>
          <div className="text-sm text-yellow-700 mt-1">⚠️ Review Required</div>
        </div>
        <div className="card border-red-200 bg-red-50">
          <div className="text-3xl font-bold text-red-600">{stats.rejected}</div>
          <div className="text-sm text-red-700 mt-1">❌ Rejected</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Panel 1: LLM Selector */}
        <div className="card">
          <h2 className="font-bold mb-4">LLM Configuration</h2>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-gray-700">Primary LLM Provider</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {['claude', 'openai', 'gemini'].map(p => (
                  <div key={p} className={`px-3 py-2 rounded-lg border text-sm font-medium ${config.provider === p ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-500'}`}>
                    {p === 'claude' ? '✦ Claude Sonnet 4.5' : p === 'openai' ? '○ GPT-4o' : '◆ Gemini 1.5 Pro'}
                    {p === 'claude' && <span className="ml-1 text-xs text-primary-400">[RECOMMENDED]</span>}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700">Content Filter Level</label>
              <div className="mt-1 text-sm text-gray-600 bg-gray-50 rounded px-3 py-2">
                {config.content_filter ?? 'standard'} — Standard educational content filtering
              </div>
            </div>

            <div className="space-y-2">
              {[
                { key: 'log_interactions', label: 'Log all AI interactions (append-only)' },
                { key: 'require_socrates', label: 'Require SOCRATES audit on all curricula' },
                { key: 'gdpr_mode', label: 'GDPR mode (EU data residency)' },
                { key: 'coppa_mode', label: 'COPPA mode (child safety enforcement)' },
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{label}</span>
                  <span className={`font-medium ${config[key] ? 'text-green-600' : 'text-gray-400'}`}>
                    {config[key] ? '✓ On' : 'Off'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Panel 2: Recent log */}
        <div className="card">
          <h2 className="font-bold mb-4">Recent Governance Log</h2>
          <div className="text-xs text-gray-400 mb-3">Append-only. Read-only via UI per MVP-DB-003.</div>
          {!recentLogs?.length ? (
            <p className="text-sm text-gray-400">No governance events yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {recentLogs.map((log: any) => (
                <div key={log.id} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                  <div>
                    <span className="text-xs font-mono text-gray-400">{log.content_type}</span>
                    <span className="ml-2 text-xs text-gray-400">{log.llm_provider}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium ${
                      log.policy_decision === 'APPROVED' ? 'text-green-600' :
                      log.policy_decision === 'REVIEW_REQUIRED' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {log.policy_decision}
                    </span>
                    <span className="text-xs text-gray-300">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
