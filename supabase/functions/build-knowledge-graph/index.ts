/**
 * MVP-KIS-002: build-knowledge-graph Edge Function
 * Accepts: { knowledge_asset_id, text, pil_level? }
 * Returns: { concepts[], embedding_stored: bool }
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

  const { knowledge_asset_id, text, pil_level = 5 } = await req.json()

  await supabase.from('knowledge_assets')
    .update({ processing_status: 'building_graph' })
    .eq('id', knowledge_asset_id)

  try {
    // 1. Extract knowledge graph via Claude
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 4000,
        system: 'You are an expert knowledge graph builder. Extract educational concepts as structured JSON.',
        messages: [{
          role: 'user',
          content: `Extract all distinct concepts from this educational text as JSON:
[{"concept_name": string, "definition": string, "bloom_level": 1-6, "complexity": 1-10, "prerequisites": [concept_names]}]

Return ONLY valid JSON array, no preamble.

TEXT: ${text.slice(0, 8000)}`,
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const raw = claudeData.content[0].text
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const concepts = JSON.parse(cleaned)

    // 2. Generate embedding via OpenAI text-embedding-3-small
    const embeddingRes = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('OPENAI_API_KEY')}`,
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text.slice(0, 8000),
      }),
    })

    const embeddingData = await embeddingRes.json()
    const embedding = embeddingData.data[0].embedding

    // 3. Compute aggregates
    const bloomCoverage: Record<string, number> = {}
    for (const c of concepts) {
      const level = String(c.bloom_level)
      bloomCoverage[level] = (bloomCoverage[level] ?? 0) + 1
    }
    const avgComplexity = concepts.reduce((s: number, c: any) => s + c.complexity, 0) / (concepts.length || 1)
    const estimatedHours = concepts.reduce((s: number, c: any) => s + c.complexity * 0.5, 0)

    // 4. Save to knowledge_assets
    await supabase.from('knowledge_assets').update({
      knowledge_graph: concepts,
      embedding: `[${embedding.join(',')}]`,
      concept_count: concepts.length,
      bloom_coverage: bloomCoverage,
      complexity_score: avgComplexity,
      estimated_learning_hours: estimatedHours,
      processing_status: 'extracting',
    }).eq('id', knowledge_asset_id)

    // 5. Trigger extract-concepts
    supabase.functions.invoke('extract-concepts', {
      body: { knowledge_asset_id, text, concepts },
    })

    return new Response(JSON.stringify({ ok: true, concept_count: concepts.length }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    await supabase.from('knowledge_assets')
      .update({ processing_status: 'error', error_message: err.message })
      .eq('id', knowledge_asset_id)

    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
