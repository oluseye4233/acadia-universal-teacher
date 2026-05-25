import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function ScriptsPage() {
  const supabase = await createClient()

  const { data: scripts } = await supabase
    .from('video_scripts')
    .select('*, schemes_of_work(week_number, sow_data)')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Video Scripts</h1>
          <p className="text-sm text-gray-500 mt-1">
            {scripts?.length ?? 0} scripts · KLARITY-scored, ElevenLabs-ready
          </p>
        </div>
        <Link href="/scripts/new" className="btn-primary">+ Generate Script</Link>
      </div>

      {!scripts?.length ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">🎬</div>
          <h2 className="font-bold text-lg mb-2">No video scripts yet</h2>
          <p className="text-sm text-gray-500 mb-6">
            Generate video scripts from your schemes of work. KLARITY ensures age-appropriate language.
          </p>
          <Link href="/sow" className="btn-primary">View Schemes of Work</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {scripts.map((s: any) => {
            const sow = s.schemes_of_work
            return (
              <Link key={s.id} href={`/scripts/${s.id}`}
                className="card flex items-center justify-between hover:border-primary-300 transition-all cursor-pointer">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="font-medium">{s.title ?? `Script — Week ${sow?.week_number ?? '?'}`}</h2>
                    {s.klarity_score != null && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        s.klarity_score >= 70 ? 'bg-green-100 text-green-700' :
                        s.klarity_score >= 50 ? 'bg-amber-100 text-amber-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        KLARITY {s.klarity_score}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400">
                    {sow?.sow_data?.unit_title ?? 'Unknown unit'} ·{' '}
                    {s.script_content?.segments?.length ?? 0} segments ·{' '}
                    {new Date(s.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  {s.rendered_video_urls && Object.keys(s.rendered_video_urls).length > 0 && (
                    <span className="text-xs bg-primary-100 text-primary-600 px-2 py-0.5 rounded-full">
                      ▶ {Object.keys(s.rendered_video_urls).length} renders
                    </span>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
