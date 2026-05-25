import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: 'Processing', color: 'bg-amber-100 text-amber-700' },
  processing: { label: 'Processing', color: 'bg-blue-100 text-blue-700' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-700' },
  error: { label: 'Error', color: 'bg-red-100 text-red-700' },
}

export default async function KnowledgeAssetPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: asset } = await supabase
    .from('knowledge_assets')
    .select('*')
    .eq('id', params.id)
    .single()

  if (!asset) notFound()

  const statusConf = STATUS_CONFIG[asset.status] ?? STATUS_CONFIG.pending
  const graph = asset.knowledge_graph ?? []
  const concepts = graph.slice(0, 30)

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold">{asset.title}</h1>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusConf.color}`}>
              {statusConf.label}
            </span>
          </div>
          <div className="flex gap-3 text-xs text-gray-400">
            {asset.content_type && <span className="uppercase">{asset.content_type}</span>}
            {asset.concept_count != null && <span>🧠 {asset.concept_count} concepts</span>}
            {asset.estimated_learning_hours != null && (
              <span>⏱ ~{asset.estimated_learning_hours}h to learn</span>
            )}
            <span>{new Date(asset.created_at).toLocaleDateString()}</span>
          </div>
        </div>
        <a
          href={`/curriculum/new`}
          className="btn-primary text-sm"
        >
          Generate Curriculum →
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Summary */}
          {asset.summary && (
            <div className="card">
              <h2 className="font-bold mb-3">Summary</h2>
              <p className="text-sm text-gray-600 leading-relaxed">{asset.summary}</p>
            </div>
          )}

          {/* Knowledge graph */}
          {concepts.length > 0 && (
            <div className="card">
              <h2 className="font-bold mb-4">Knowledge Graph ({graph.length} concepts)</h2>
              <div className="flex flex-wrap gap-2">
                {concepts.map((c: any, i: number) => (
                  <div key={i}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      c.importance === 'core' ? 'border-primary-300 bg-primary-50 text-primary-700' :
                      c.importance === 'supporting' ? 'border-gray-200 bg-gray-50 text-gray-600' :
                      'border-gray-100 text-gray-400'
                    }`}>
                    {c.name ?? c}
                    {c.bloom_level && (
                      <span className="ml-1 text-gray-400">L{c.bloom_level}</span>
                    )}
                  </div>
                ))}
                {graph.length > 30 && (
                  <div className="px-3 py-1.5 rounded-lg border border-dashed border-gray-200 text-xs text-gray-400">
                    +{graph.length - 30} more
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Content preview */}
          {asset.content_text && (
            <div className="card">
              <h2 className="font-bold mb-3">Content Preview</h2>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600 font-mono whitespace-pre-wrap max-h-64 overflow-y-auto">
                {asset.content_text.slice(0, 2000)}
                {asset.content_text.length > 2000 && '…'}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* PIL suitability */}
          {asset.pil_suitability && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">PIL Suitability</h3>
              <div className="flex flex-wrap gap-1">
                {asset.pil_suitability.map((level: number) => (
                  <span key={level} className="pil-badge">PIL-{level}</span>
                ))}
              </div>
            </div>
          )}

          {/* Standards */}
          {asset.standards_aligned?.length > 0 && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Standards Alignment</h3>
              <div className="flex flex-wrap gap-1">
                {asset.standards_aligned.map((s: string) => (
                  <span key={s} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Source URL */}
          {asset.source_url && (
            <div className="card">
              <h3 className="font-bold text-sm mb-2">Source</h3>
              <a href={asset.source_url} target="_blank" rel="noopener noreferrer"
                className="text-xs text-primary-600 hover:underline break-all">
                {asset.source_url}
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
