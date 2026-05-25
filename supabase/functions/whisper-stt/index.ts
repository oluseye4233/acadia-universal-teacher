/**
 * MVP-WSP-001: WHISPER classroom pipeline
 * Accepts: multipart/form-data { audio: Blob, sow_week_id, learner_id, lesson_objectives, bloom_level, pil_level }
 * Returns: { transcript, response_text, audio_url }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  try {
    const formData = await req.formData()
    const audioBlob = formData.get('audio') as Blob
    const sowWeekId = formData.get('sow_week_id') as string
    const learnerId = formData.get('learner_id') as string
    const lessonObjectives = formData.get('lesson_objectives') as string
    const bloomLevel = parseInt(formData.get('bloom_level') as string || '3', 10)
    const pilLevel = parseInt(formData.get('pil_level') as string || '5', 10)
    const isMinor = formData.get('is_minor') === 'true'
    const sessionId = formData.get('session_id') as string

    // 1. Transcribe with OpenAI Whisper
    const whisperForm = new FormData()
    whisperForm.append('file', audioBlob, 'audio.webm')
    whisperForm.append('model', 'whisper-1')
    whisperForm.append('response_format', 'text')

    const whisperRes = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}` },
      body: whisperForm,
    })

    // Guard against Whisper API failure — non-2xx returns error JSON not transcript text
    if (!whisperRes.ok) {
      const errBody = await whisperRes.text()
      throw new Error(`Whisper API error ${whisperRes.status}: ${errBody}`)
    }
    const transcript = (await whisperRes.text()).trim()
    if (!transcript) return new Response(JSON.stringify({ error: 'No speech detected' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

    // 2. CHILD_SAFE_MODE for minors
    const childSafeInstruction = isMinor
      ? `\nCHILD_SAFE_MODE: Respond for a learner aged under 13. No violent, sexual, or disturbing content. Keep language simple and encouraging.`
      : ''

    // 3. Claude response with Socratic guidance
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 200,
        system: `You are a classroom teaching assistant using the Socratic method.${childSafeInstruction}
Lesson objectives: ${lessonObjectives}
Bloom's target level: ${bloomLevel} (${['Remember','Understand','Apply','Analyse','Evaluate','Create'][bloomLevel-1]})
PIL level: ${pilLevel}

Respond concisely (under 50 words). If it's a question, provide a Socratic hint at Bloom's Level ${bloomLevel}.
Classify intent as one of: in_scope_question, prerequisite_gap, ahead_of_curriculum, off_topic.`,
        messages: [{ role: 'user', content: transcript }],
      }),
    })

    const claudeData = await claudeRes.json()
    const responseText = claudeData.content[0].text

    // 4. ElevenLabs TTS
    const PIL_VOICE_MAP: Record<string, string> = {
      '0': '21m00Tcm4TlvDq8ikWAM', '1': '21m00Tcm4TlvDq8ikWAM',
      '2': 'AZnzlk1XvdvUeBnXmlld', '3': 'AZnzlk1XvdvUeBnXmlld',
      '4': 'EXAVITQu4vr4xnSDxMaL', '5': 'EXAVITQu4vr4xnSDxMaL', '6': 'EXAVITQu4vr4xnSDxMaL',
      '7': 'VR6AewLTigWG4xSOukaG', '8': 'VR6AewLTigWG4xSOukaG', '9': 'VR6AewLTigWG4xSOukaG',
    }
    const voiceId = PIL_VOICE_MAP[String(pilLevel)] ?? PIL_VOICE_MAP['5']

    const ttsRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'xi-api-key': Deno.env.get('ELEVENLABS_API_KEY')! },
      body: JSON.stringify({ text: responseText, model_id: 'eleven_monolingual_v1' }),
    })

    const audioBuffer = await ttsRes.arrayBuffer()

    // 5. Store audio in Supabase Storage
    const audioPath = `whisper/${sessionId || 'no-session'}/${Date.now()}.mp3`
    await supabase.storage.from('institution-assets').upload(audioPath, audioBuffer, { contentType: 'audio/mpeg' })

    const { data: { publicUrl: audioUrl } } = supabase.storage.from('institution-assets').getPublicUrl(audioPath)

    // 6. Log interaction
    if (sessionId) {
      const { data: session } = await supabase.from('whisper_sessions').select().eq('id', sessionId).single()
      const log = session?.interaction_log ?? []
      log.push({ timestamp: new Date().toISOString(), transcript, response: responseText, bloom_level: bloomLevel })
      await supabase.from('whisper_sessions').update({
        interaction_log: log,
        exchange_count: log.length,
      }).eq('id', sessionId)
    }

    return new Response(JSON.stringify({ transcript, response_text: responseText, audio_url: audioUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
