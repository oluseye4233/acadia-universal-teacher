import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const STATUS_CONFIG = {
  pending:         { label: 'Pending',       color: 'bg-gray-100 text-gray-600' },
  parsing:         { label: 'Parsing…',      color: 'bg-blue-100 text-blue-600' },
  building_graph:  { label: 'Building Graph', color: 'bg-purple-100 text-purple-600' },
  extracting:      { label: 'Extracting…',   color: 'bg-yellow-100 text-yellow-600' },
  complete:        { label: 'Complete',      color: 'bg-green-100 text-green-600' },
  error:           { label: 'Error',         color: 'bg-red-100 text-red-600' },
}

export default async function KnowledgePage() {
  const supabase = await createClient()
  const { data: assets } = await supabase
    .from('knowledge_assets')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Knowledge Assets</h1>
          <p className="text-sm text-gray-500 mt-1">{assets?.length ?? 0} assets · Upload PDF, DOCX, or URL</p>
        </div>
        <Link href="/knowledge/upload" className="btn-primary">
          + Upload Knowledge
        </Link>
      </div>

      {!assets?.length ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📚</div>
          <h2 className="text-xl font-bold mb-2">No knowledge assets yet</h2>
          <p className="text-gray-500 mb-6 text-sm">
            Upload a PDF, DOCX, TXT, or paste a URL to build your knowledge graph.
          </p>
          <Link href="/knowledge/upload" className="btn-primary">Upload your first asset</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {assets.map((asset: any) => {
            const status = STATUS_CONFIG[asset.processing_status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.pending
            return (
              <Link
                key={asset.id}
                href={`/knowledge/${asset.id}`}
                className="card hover:shadow-md transition-shadow flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <span className="text-2xl">{
                    asset.source_type === 'pdf' ? '📄' :
                    asset.source_type === 'docx' ? '📝' :
                    asset.source_type === 'url' ? '🌐' : '📃'
                  }</span>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{asset.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5 font-mono">
                      {asset.concept_count} concepts · {asset.estimated_learning_hours?.toFixed(1)}h learning
                    </div>
                    {asset.isced_domain && (
                      <div className="text-xs text-gray-400">{asset.isced_domain}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.color}`}>
                    {status.label}
                  </span>
                  <span className="text-gray-300">→</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
