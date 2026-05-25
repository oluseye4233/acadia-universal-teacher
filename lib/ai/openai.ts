import OpenAI from 'openai'
import fs from 'fs'

let _client: OpenAI | null = null

export function getOpenAIClient(): OpenAI {
  if (!_client) {
    if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY not set')
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  }
  return _client
}

/** Generate text embedding using text-embedding-3-small (1536 dims) */
export async function getEmbedding(text: string): Promise<number[]> {
  const client = getOpenAIClient()
  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text.slice(0, 8000), // token limit safety
  })
  return response.data[0].embedding
}

/** Transcribe audio using OpenAI Whisper */
export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType = 'audio/webm'
): Promise<string> {
  const client = getOpenAIClient()
  // Whisper API requires a File object — create temp file
  const tmp = `/tmp/whisper-${Date.now()}.webm`
  fs.writeFileSync(tmp, audioBuffer)
  try {
    const response = await client.audio.transcriptions.create({
      model: 'whisper-1',
      file: fs.createReadStream(tmp) as any,
      response_format: 'text',
    })
    return response as unknown as string
  } finally {
    fs.unlinkSync(tmp)
  }
}
