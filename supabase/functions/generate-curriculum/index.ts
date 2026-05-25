/**
 * MVP-CGS-001: generate-curriculum Edge Function
 * Accepts: { knowledge_asset_id, pil_level, standards[], methodologies[], total_hours, institution_id }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ulid } from 'https://esm.sh/ulid@2'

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

  const { knowledge_asset_id, pil_level, standards = [], methodologies = [], total_hours = 40, institution_id, title } = await req.json()

  try {
    // Fetch knowledge graph
    const { data: asset } = await supabase
      .from('knowledge_assets')
      .select('knowledge_graph, title, concept_count, estimated_learning_hours')
      .eq('id', knowledge_asset_id)
      .single()

    if (!asset) throw new Error('Knowledge asset not found')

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
        system: 'You are ACADIA — an expert curriculum architect. Generate structured curriculum JSON only.',
        messages: [{
          role: 'user',
          content: `Create a curriculum for PIL Level ${pil_level} learners using this knowledge graph.
Standards: ${standards.join(', ') || 'General'}
Total hours: ${total_hours}
Methodologies: ${methodologies.join(', ') || 'mixed'}

Knowledge graph (${asset.concept_count} concepts):
${JSON.stringify(asset.knowledge_graph?.slice(0, 30))}

Return ONLY this JSON structure:
{
  "programme_of_study": {"vision": string, "aims": [string], "assessment_philosophy": string},
  "subject_frameworks": [{"subject": string, "key_concepts": [string]}],
  "units": [{"unit_title": string, "essential_question": string, "lessons": [
    {"lesson_title": string, "bloom_level": 1-6, "learning_objectives": [], "activities": [string]}
  ]}]
}`,
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const raw = claudeData.content[0].text
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const curriculumData = JSON.parse(cleaned)

    // Insert curriculum record
    const { data: curriculum } = await supabase.from('curricula').insert({
      institution_id,
      knowledge_asset_ids: [knowledge_asset_id],
      title: title || `${asset.title} — Curriculum`,
      pil_level,
      standards_aligned: standards,
      curriculum_data: curriculumData,
      status: 'draft',
    }).select().single()

    // Trigger SOCRATES audit (async, best-effort)
    supabase.functions.invoke('socrates-audit', {
      body: {
        institution_id,
        content_id: curriculum.id,
        content_type: 'curriculum',
        content: JSON.stringify(curriculumData).slice(0, 8000),
      },
    })

    return new Response(JSON.stringify({ ok: true, curriculum }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
