/**
 * ElevenLabs TTS client
 * Voice IDs selected by PIL level (MVP-VSPE-003)
 */

const ELEVENLABS_API = 'https://api.elevenlabs.io/v1'

// PIL-level → voice character mapping
const PIL_VOICE_MAP: Record<string, string> = {
  '0': '21m00Tcm4TlvDq8ikWAM', // Rachel — warm, child-friendly
  '1': '21m00Tcm4TlvDq8ikWAM', // Rachel
  '2': 'AZnzlk1XvdvUeBnXmlld', // Domi — clear, mid-range
  '3': 'AZnzlk1XvdvUeBnXmlld',
  '4': 'EXAVITQu4vr4xnSDxMaL', // Bella — warm professional
  '5': 'EXAVITQu4vr4xnSDxMaL',
  '6': 'EXAVITQu4vr4xnSDxMaL',
  '7': 'VR6AewLTigWG4xSOukaG', // Arnold — academic
  '8': 'VR6AewLTigWG4xSOukaG',
  '9': 'VR6AewLTigWG4xSOukaG',
  '10': 'VR6AewLTigWG4xSOukaG',
}

export async function synthesizeSpeech(
  text: string,
  pilLevel: number
): Promise<Buffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) throw new Error('ELEVENLABS_API_KEY not set')

  const voiceId = PIL_VOICE_MAP[String(pilLevel)] ?? PIL_VOICE_MAP['5']

  const response = await fetch(`${ELEVENLABS_API}/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_monolingual_v1',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`ElevenLabs error: ${err}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
}
