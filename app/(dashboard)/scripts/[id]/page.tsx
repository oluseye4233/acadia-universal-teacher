import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'

export default async function ScriptDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: script } = await supabase
    .from('video_scripts')
    .select('*, schemes_of_work(week_number, sow_data)')
    .eq('id', params.id)
    .single()

  if (!script) notFound()

  const data = script.script_content ?? {}
  const segments = data.segments ?? []
  const sow = script.schemes_of_work

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">{script.title ?? `Video Script — Week ${sow?.week_number ?? '?'}`}</h1>
          <div className="flex gap-3 text-xs text-gray-400 mt-1">
            {sow?.sow_data?.unit_title && <span>📚 {sow.sow_data.unit_title}</span>}
            {script.klarity_score != null && (
              <span className={`font-medium ${
                script.klarity_score >= 70 ? 'text-green-600' :
                script.klarity_score >= 50 ? 'text-amber-600' :
                'text-red-600'
              }`}>
                KLARITY {script.klarity_score}
              </span>
            )}
            {segments.length > 0 && <span>{segments.length} segments</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-sm">Export Script</button>
          <button className="btn-primary text-sm">Render with ElevenLabs</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {segments.length > 0 ? (
            segments.map((seg: any, i: number) => (
              <div key={i} className="card">
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-bold flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">{seg.type ?? 'Segment'}</span>
                    {seg.duration_seconds && (
                      <span className="text-xs text-gray-300">{seg.duration_seconds}s</span>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{seg.text}</p>
                {seg.visual_cue && (
                  <div className="mt-3 flex items-start gap-2 text-xs text-gray-400">
                    <span>🎬</span>
                    <span>{seg.visual_cue}</span>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="card text-center py-10">
              <div className="text-gray-400 text-sm">No segments — script may still be generating.</div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {data.voice_config && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Voice Configuration</h3>
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span className="text-gray-400">Provider</span>
                  <span>ElevenLabs</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Voice</span>
                  <span className="font-medium">{data.voice_config.voice_name ?? data.voice_config.voice_id ?? '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">PIL Match</span>
                  <span className="pil-badge">PIL-{data.voice_config.pil_level}</span>
                </div>
              </div>
            </div>
          )}

          {/* Renders */}
          {script.rendered_video_urls && Object.keys(script.rendered_video_urls).length > 0 && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Rendered Audio</h3>
              <div className="space-y-2">
                {Object.entries(script.rendered_video_urls).map(([lang, url]) => (
                  <div key={lang} className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 uppercase">{lang}</span>
                    <a href={url as string} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-primary-600 hover:underline">
                      ▶ Play
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <h3 className="font-bold text-sm mb-2">KLARITY Score</h3>
            {script.klarity_score != null ? (
              <>
                <div className="text-3xl font-bold text-primary-600 mb-1">{script.klarity_score}</div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      script.klarity_score >= 70 ? 'bg-green-500' :
                      script.klarity_score >= 50 ? 'bg-amber-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${script.klarity_score}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Flesch-Kincaid readability for PIL level</p>
              </>
            ) : (
              <p className="text-xs text-gray-400">Not yet calculated</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
