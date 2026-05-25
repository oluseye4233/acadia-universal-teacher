import Anthropic from '@anthropic-ai/sdk'

// Lazy singleton — never crashes startup if key is missing
let _client: Anthropic | null = null

export function getAnthropicClient(): Anthropic {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not set')
    _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  }
  return _client
}

export async function callClaude(
  system: string,
  user: string,
  maxTokens = 4000
): Promise<string> {
  const client = getAnthropicClient()
  const response = await client.messages.create({
    model: 'claude-sonnet-4-5',
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  })
  const block = response.content[0]
  if (block.type !== 'text') throw new Error('Unexpected response type from Claude')
  return block.text
}

export async function callClaudeJSON<T>(
  system: string,
  user: string,
  maxTokens = 4000
): Promise<T> {
  const text = await callClaude(system, user + '\n\nRespond with valid JSON only, no preamble or explanation.', maxTokens)
  // Strip markdown code fences
  const cleaned = text.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
  return JSON.parse(cleaned) as T
}
