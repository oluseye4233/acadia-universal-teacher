/**
 * MVP-VSPE-001/002: generate-script Edge Function
 * Accepts: { sow_week_id, institution_id, duration_minutes, language?, pil_level }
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

  const { sow_week_id, institution_id, duration_minutes = 5, language = 'en', pil_level = 5 } = await req.json()

  try {
    const { data: sow } = await supabase
      .from('schemes_of_work')
      .select('*')
      .eq('id', sow_week_id)
      .single()

    if (!sow) throw new Error('SOW week not found')

    const sowData = sow.sow_data
    const bloomLevel = sowData.bloom_level ?? 3
    const bloomNames = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create']
    const methodology = sowData.teaching_methodology ?? 'direct_instruction'

    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 3000,
        system: `You are SKRIBE — an expert video script writer for educational content.
Return a JSON script with sections: hook, objectives, concept, practice, summary.
Write for spoken delivery. Include presenter notes in [brackets].
Target PIL Level: ${pil_level}. Bloom's Level: ${bloomLevel} (${bloomNames[bloomLevel - 1]}).
Methodology: ${methodology}.`,
        messages: [{
          role: 'user',
          content: `Generate a complete instructional video script.
Lesson: ${sowData.unit_title}
Duration: ${duration_minutes} minutes
Learning objectives: ${sowData.learning_objectives?.join(', ')}
Language: ${language}

Return ONLY this JSON:
{
  "hook": {"text": string, "duration_seconds": 30, "presenter_notes": string},
  "objectives": {"text": string, "duration_seconds": 30, "objectives_list": [string]},
  "concept": {"text": string, "duration_seconds": ${duration_minutes * 60 - 120}, "examples": [string], "presenter_notes": string},
  "practice": {"text": string, "duration_seconds": 60, "activity_instruction": string},
  "summary": {"text": string, "duration_seconds": 30, "key_takeaways": [string]}
}`,
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const raw = claudeData.content[0].text
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const scriptContent = JSON.parse(cleaned)

    // Basic KLARITY score (Flesch approximation via word/sentence count)
    const fullText = Object.values(scriptContent).map((s: any) => s.text).join(' ')
    const words = fullText.split(/\s+/).length
    const sentences = fullText.split(/[.!?]+/).filter(Boolean).length
    const avgWordsPerSentence = words / (sentences || 1)
    // Simplified Flesch Reading Ease estimate
    const klarityScore = Math.max(0, Math.min(100, 206.835 - (1.015 * avgWordsPerSentence) - 84.6 * 1.5))

    const { data: script } = await supabase.from('video_scripts').insert({
      sow_id: sow_week_id,
      institution_id,
      title: `${sowData.unit_title} — ${duration_minutes}min Script`,
      script_content: scriptContent,
      language,
      klarity_score: Math.round(klarityScore),
      status: 'draft',
    }).select().single()

    return new Response(JSON.stringify({ ok: true, script, klarity_score: Math.round(klarityScore) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
