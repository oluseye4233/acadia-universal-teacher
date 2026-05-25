import { createClient } from '@/lib/supabase/server'
import { WhisperClassroom } from '@/components/whisper/WhisperClassroom'

export default async function WhisperPage() {
  const supabase = await createClient()

  // Get most recent SOW week for context
  const { data: latestSow } = await supabase
    .from('schemes_of_work')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  const sowData = latestSow?.sow_data ?? {}

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">WHISPER Classroom</h1>
        <p className="text-sm text-gray-500 mt-1">
          Real-time Socratic teaching assistant. Push to talk, WHISPER guides.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <WhisperClassroom
            sowWeekId={latestSow?.id}
            lessonObjectives={sowData.learning_objectives ?? ['No lesson loaded — upload knowledge and generate a SOW first.']}
            bloomLevel={sowData.bloom_level ?? 3}
            pilLevel={5}
          />
        </div>

        <div className="space-y-4">
          <div className="card">
            <h3 className="font-bold mb-3">Current Lesson</h3>
            {latestSow ? (
              <>
                <div className="font-medium text-sm mb-1">{sowData.unit_title}</div>
                <div className="text-xs text-gray-400">Week {latestSow.week_number}</div>
                <div className="mt-3 text-xs text-gray-500">
                  <strong>Methodology:</strong> {sowData.teaching_methodology?.replace('_', ' ')}
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-400">
                No lesson loaded. Generate a Scheme of Work first.
              </p>
            )}
          </div>

          <div className="card">
            <h3 className="font-bold mb-3 text-sm">WHISPER Features</h3>
            <ul className="space-y-2 text-xs text-gray-500">
              <li className="flex items-start gap-1.5">🧠 <span>Socratic responses at your Bloom's target</span></li>
              <li className="flex items-start gap-1.5">🔀 <span>Intent classification (in-scope / ahead / off-topic)</span></li>
              <li className="flex items-start gap-1.5">🔊 <span>ElevenLabs voice — PIL-matched character</span></li>
              <li className="flex items-start gap-1.5">📋 <span>Full session log for teacher review</span></li>
              <li className="flex items-start gap-1.5">👶 <span>COPPA child-safe mode for minors</span></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
