/**
 * MVP-PIL-004: score-kopa Edge Function
 * Accepts: { learner_id, answers: [{question_id, answer}] }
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

  const { learner_id, answers } = await req.json()

  try {
    const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5',
        max_tokens: 1000,
        system: 'You are a cognitive assessment specialist applying the KOPA Intellimetric framework.',
        messages: [{
          role: 'user',
          content: `Score these ${answers.length} KOPA assessment answers.
Answers: ${JSON.stringify(answers)}

Return ONLY this JSON:
{
  "archetype": "one of: Spatial Thinker, Logical Analyst, Numerical Expert, Linguistic Communicator, Creative Innovator, Interpersonal Leader",
  "domain_scores": {
    "spatial": 0-100,
    "logical": 0-100,
    "numerical": 0-100,
    "linguistic": 0-100,
    "creative": 0-100,
    "interpersonal": 0-100
  },
  "overall_score": 0-100,
  "disc_profile": "D|I|S|C",
  "learning_style_notes": "2-3 sentence description of optimal learning approach"
}`,
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const raw = claudeData.content[0].text
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const assessment = JSON.parse(cleaned)

    // Update learner profile
    await supabase.from('learner_profiles').update({
      kopa_assessment: assessment,
      disc_profile: assessment.disc_profile,
    }).eq('id', learner_id)

    // Log to history
    await supabase.from('kopa_history').insert({
      learner_id,
      assessment_data: assessment,
      overall_score: assessment.overall_score,
      archetype: assessment.archetype,
    })

    return new Response(JSON.stringify({ ok: true, assessment }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
