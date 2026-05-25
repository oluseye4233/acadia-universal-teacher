import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function SOWPage() {
  const supabase = await createClient()

  const { data: sows } = await supabase
    .from('schemes_of_work')
    .select('*, curricula(curriculum_data)')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Schemes of Work</h1>
          <p className="text-sm text-gray-500 mt-1">
            {sows?.length ?? 0} SOW weeks · Weekly lesson plans with assessments
          </p>
        </div>
        <Link href="/sow/new" className="btn-primary">+ Generate SOW</Link>
      </div>

      {!sows?.length ? (
        <div className="card text-center py-16">
          <div className="text-5xl mb-4">📅</div>
          <h2 className="font-bold text-lg mb-2">No schemes of work yet</h2>
          <p className="text-sm text-gray-500 mb-6">
            Generate your first curriculum, then create weekly lesson plans from it.
          </p>
          <Link href="/curriculum" className="btn-primary">View Curricula</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {sows.map((sow: any) => {
            const data = sow.sow_data ?? {}
            const currData = sow.curricula?.curriculum_data ?? {}
            return (
              <Link key={sow.id} href={`/sow/${sow.id}`}
                className="card flex items-center justify-between hover:border-primary-300 transition-all cursor-pointer">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="w-8 h-8 rounded-lg bg-primary-100 text-primary-600 text-sm flex items-center justify-center font-bold">
                      W{sow.week_number}
                    </span>
                    <div>
                      <div className="font-medium text-sm">{data.unit_title ?? currData.subject ?? 'Week ' + sow.week_number}</div>
                      <div className="text-xs text-gray-400">
                        {data.teaching_methodology?.replace('_', ' ')} ·{' '}
                        {data.lessons?.length ?? 0} lessons ·{' '}
                        {new Date(sow.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  {data.bloom_level && (
                    <span className="bg-gray-100 px-2 py-0.5 rounded">L{data.bloom_level}</span>
                  )}
                  {Object.keys(sow.translations ?? {}).length > 0 && (
                    <span className="bg-blue-100 text-blue-600 px-2 py-0.5 rounded">
                      {Object.keys(sow.translations).length} langs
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
