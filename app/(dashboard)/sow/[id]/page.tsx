import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { BLOOM_LABELS } from '@/types'

export default async function SOWDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: sow } = await supabase
    .from('schemes_of_work')
    .select('*, curricula(curriculum_data)')
    .eq('id', params.id)
    .single()

  if (!sow) notFound()

  const data = sow.sow_data ?? {}
  const lessons = data.lessons ?? []
  const translations = sow.translations ?? {}
  const translationLangs = Object.keys(translations)

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="text-xs text-gray-400 mb-1">Week {sow.week_number}</div>
          <h1 className="text-2xl font-bold">{data.unit_title ?? `Week ${sow.week_number}`}</h1>
          <div className="flex gap-3 mt-1 text-xs text-gray-400">
            {data.teaching_methodology && <span>📚 {data.teaching_methodology.replace('_', ' ')}</span>}
            {data.bloom_level && (
              <span>🧠 {BLOOM_LABELS[data.bloom_level as keyof typeof BLOOM_LABELS]}</span>
            )}
            {data.pil_level != null && <span className="pil-badge">PIL-{data.pil_level}</span>}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-sm">Export PDF</button>
          <button className="btn-secondary text-sm">Translate</button>
        </div>
      </div>

      {/* Translations badge strip */}
      {translationLangs.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {translationLangs.map(lang => (
            <span key={lang} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
              🌐 {lang.toUpperCase()}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Learning objectives */}
          {data.learning_objectives?.length > 0 && (
            <div className="card">
              <h2 className="font-bold mb-3">Learning Objectives</h2>
              <ul className="space-y-2">
                {data.learning_objectives.map((obj: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-primary-400 mt-0.5 flex-shrink-0">□</span>
                    {obj}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Lessons */}
          {lessons.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-bold">Lessons ({lessons.length})</h2>
              {lessons.map((lesson: any, i: number) => (
                <div key={i} className="card">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-bold">
                      {i + 1}
                    </span>
                    <h3 className="font-medium">{lesson.title}</h3>
                    {lesson.duration_minutes && (
                      <span className="text-xs text-gray-400 ml-auto">{lesson.duration_minutes} min</span>
                    )}
                  </div>

                  {lesson.activities?.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-medium text-gray-500 mb-2">Activities</div>
                      <div className="space-y-1">
                        {lesson.activities.map((act: any, j: number) => (
                          <div key={j} className="flex items-start gap-2 text-sm text-gray-600">
                            <span className="text-gray-300 flex-shrink-0">—</span>
                            <div>
                              <span className="font-medium">{act.type}:</span>{' '}
                              {act.description}
                              {act.duration_minutes && (
                                <span className="text-gray-400 text-xs ml-1">({act.duration_minutes}m)</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {lesson.resources?.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">Resources</div>
                      <div className="flex flex-wrap gap-1">
                        {lesson.resources.map((r: string, j: number) => (
                          <span key={j} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{r}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Assessment */}
          {data.assessment && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Assessment</h3>
              <div className="space-y-2 text-sm text-gray-600">
                {data.assessment.formative && (
                  <div>
                    <div className="text-xs font-medium text-gray-400 mb-1">Formative</div>
                    <p>{data.assessment.formative}</p>
                  </div>
                )}
                {data.assessment.summative && (
                  <div>
                    <div className="text-xs font-medium text-gray-400 mb-1">Summative</div>
                    <p>{data.assessment.summative}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Differentiation */}
          {data.differentiation && (
            <div className="card">
              <h3 className="font-bold text-sm mb-3">Differentiation</h3>
              <div className="space-y-2 text-xs text-gray-500">
                {data.differentiation.extension && (
                  <div>
                    <span className="font-medium text-green-600">Extension: </span>
                    {data.differentiation.extension}
                  </div>
                )}
                {data.differentiation.support && (
                  <div>
                    <span className="font-medium text-amber-600">Support: </span>
                    {data.differentiation.support}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* WHISPER link */}
          <div className="card bg-primary-50 border-primary-200">
            <h3 className="font-bold text-sm mb-2">🎤 Load in WHISPER</h3>
            <p className="text-xs text-gray-500 mb-3">
              Run this lesson as a live Socratic classroom session.
            </p>
            <a href="/whisper" className="btn-primary text-sm w-full block text-center">
              Open WHISPER
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
