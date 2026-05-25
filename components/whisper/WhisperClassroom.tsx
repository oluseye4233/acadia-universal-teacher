'use client'
import { useState, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BLOOM_LABELS } from '@/types'

interface WhisperClassroomProps {
  sowWeekId?: string
  learnerId?: string
  lessonObjectives: string[]
  bloomLevel: number
  pilLevel: number
  isMinor?: boolean
}

export function WhisperClassroom({
  sowWeekId,
  learnerId,
  lessonObjectives,
  bloomLevel,
  pilLevel,
  isMinor = false,
}: WhisperClassroomProps) {
  const [recording, setRecording] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [response, setResponse] = useState('')
  const [audioUrl, setAudioUrl] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [exchanges, setExchanges] = useState<Array<{ transcript: string; response: string }>>([])
  const [error, setError] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    // Create WHISPER session on mount
    const init = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const institutionId = (user.app_metadata as any)?.institution_id

      const { data: session } = await supabase.from('whisper_sessions').insert({
        institution_id: institutionId,
        learner_id: learnerId ?? null,
        sow_week_id: sowWeekId ?? null,
        user_id: user.id,
      }).select().single()

      setSessionId(session?.id ?? null)

      // COPPA: notify parent/guardian if minor
      if (isMinor && institutionId) {
        // Server action handles parental notification
        fetch('/api/whisper/notify-guardian', {
          method: 'POST',
          body: JSON.stringify({ session_id: session?.id, learner_id: learnerId }),
          headers: { 'Content-Type': 'application/json' },
        }).catch(() => {}) // best-effort
      }
    }
    init()
  }, [])

  async function startRecording() {
    setError(null)
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    audioChunksRef.current = []
    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
    mediaRecorderRef.current = mediaRecorder

    mediaRecorder.addEventListener('dataavailable', e => {
      if (e.data.size > 0) audioChunksRef.current.push(e.data)
    })

    mediaRecorder.start(250) // 250ms chunks for push-to-talk responsiveness
    setRecording(true)
  }

  async function stopRecording() {
    if (!mediaRecorderRef.current) return
    mediaRecorderRef.current.stop()
    mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop())
    setRecording(false)
    await new Promise<void>(resolve => {
      mediaRecorderRef.current!.addEventListener('stop', () => resolve(), { once: true })
    })
    await sendAudio()
  }

  async function sendAudio() {
    if (!audioChunksRef.current.length) return
    setProcessing(true)

    try {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
      const formData = new FormData()
      formData.append('audio', audioBlob)
      formData.append('sow_week_id', sowWeekId ?? '')
      formData.append('learner_id', learnerId ?? '')
      formData.append('lesson_objectives', lessonObjectives.join('\n'))
      formData.append('bloom_level', String(bloomLevel))
      formData.append('pil_level', String(pilLevel))
      formData.append('is_minor', String(isMinor))
      formData.append('session_id', sessionId ?? '')

      const supabase = createClient()
      const { data, error: fnErr } = await supabase.functions.invoke('whisper-stt', { body: formData })
      if (fnErr) throw fnErr

      setTranscript(data.transcript)
      setResponse(data.response_text)
      setAudioUrl(data.audio_url)
      setExchanges(prev => [...prev, { transcript: data.transcript, response: data.response_text }])

      // Auto-play response
      if (audioRef.current && data.audio_url) {
        audioRef.current.src = data.audio_url
        audioRef.current.play()
      }
    } catch (e: any) {
      setError(e.message)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="card max-w-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-bold flex items-center gap-2">
            🎤 WHISPER Classroom
            {isMinor && <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full">Child Safe Mode</span>}
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">Bloom's Target: Level {bloomLevel} — {BLOOM_LABELS[bloomLevel as keyof typeof BLOOM_LABELS]}</p>
        </div>
        <div className="text-right text-xs text-gray-400">
          {exchanges.length} exchanges
        </div>
      </div>

      {/* Objectives */}
      <div className="bg-gray-50 rounded-lg p-3 mb-4">
        <div className="text-xs font-medium text-gray-500 mb-2">Today's Objectives</div>
        <ul className="space-y-1">
          {lessonObjectives.slice(0, 3).map((obj, i) => (
            <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
              <span className="text-primary-400 mt-0.5">□</span>
              {obj}
            </li>
          ))}
        </ul>
      </div>

      {/* Exchange log */}
      {exchanges.length > 0 && (
        <div className="mb-4 space-y-3 max-h-48 overflow-y-auto">
          {exchanges.map((ex, i) => (
            <div key={i} className="space-y-1.5">
              <div className="bg-blue-50 rounded-lg px-3 py-2 text-sm text-blue-800">
                <span className="font-medium text-xs text-blue-400 block mb-0.5">You said:</span>
                {ex.transcript}
              </div>
              <div className="bg-primary-50 rounded-lg px-3 py-2 text-sm text-primary-800">
                <span className="font-medium text-xs text-primary-400 block mb-0.5">WHISPER:</span>
                {ex.response}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Push-to-talk button */}
      <div className="flex flex-col items-center gap-4">
        <button
          onPointerDown={startRecording}
          onPointerUp={stopRecording}
          disabled={processing}
          className={`w-20 h-20 rounded-full text-3xl transition-all shadow-lg select-none ${
            recording ? 'bg-red-500 text-white scale-110 shadow-red-200' :
            processing ? 'bg-gray-300 text-gray-400 cursor-wait' :
            'bg-primary-500 text-white hover:bg-primary-600 hover:scale-105'
          }`}
          aria-label="Push to talk"
        >
          {recording ? '🔴' : processing ? '⏳' : '🎤'}
        </button>
        <p className="text-xs text-gray-400">
          {recording ? 'Recording… release to send' :
           processing ? 'Processing…' :
           'Hold to speak · Release to send'}
        </p>
      </div>

      {/* Audio player (hidden) */}
      <audio ref={audioRef} className="hidden" />

      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}
    </div>
  )
}
