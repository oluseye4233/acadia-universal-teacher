/**
 * MVP-SOW-001: generate-sow Edge Function
 * Accepts: { curriculum_id, institution_id, duration_weeks, pacing_mode }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const METHODOLOGY_DISC: Record<string, Record<string, string>> = {
  inquiry_based: {
    D: 'Lead a focused investigation with a clear time constraint and measurable outcome.',
    I: 'Facilitate a group discussion: what questions does this topic raise for you?',
    S: 'Follow a guided inquiry protocol step-by-step with a partner.',
    C: 'Research the topic using 3 specified credible sources and document your findings.',
  },
  direct_instruction: {
    D: 'Complete a challenge problem independently, then compare your method with the model.',
    I: 'Listen, then explain the concept to someone else in your own words.',
    S: 'Follow along with the worked example, checking each step before proceeding.',
    C: 'Take structured notes using the Cornell method, then summarise key points.',
  },
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { curriculum_id, institution_id, duration_weeks = 8, pacing_mode = 'standard' } = await req.json()

  try {
    const { data: curriculum } = await supabase
      .from('curricula')
      .select('*')
      .eq('id', curriculum_id)
      .single()

    if (!curriculum) throw new Error('Curriculum not found')

    const units = curriculum.curriculum_data?.units ?? []
    const allLessons = units.flatMap((u: any) => u.lessons ?? [])
    const weekRows = []

    for (let week = 1; week <= duration_weeks; week++) {
      const lessonIndex = week - 1
      const lesson = allLessons[lessonIndex % allLessons.length]
      const unit = units.find((u: any) => u.lessons?.includes(lesson)) ?? units[0]
      const methodology = 'inquiry_based'
      const discModes = METHODOLOGY_DISC[methodology] ?? {}

      const sowData = {
        unit_title: unit?.unit_title ?? `Week ${week}`,
        learning_objectives: lesson?.learning_objectives?.map((o: any) => o.objective ?? o) ?? [],
        bloom_level: lesson?.bloom_level ?? 3,
        teaching_methodology: methodology,
        disc_modes: discModes,
        formative_assessment: {
          mcq: { question: `Review question for ${lesson?.lesson_title}`, options: ['A', 'B', 'C', 'D'], correct: 0, distractor_rationale: 'Generated' },
          short_answer: { question: `Explain the key concept from ${lesson?.lesson_title}`, expected_response: 'Student response', word_count: [50, 80] },
          exit_ticket: `What is one thing you learned today about ${lesson?.lesson_title}?`,
          rubric: [
            { level: 'Emerging', descriptor: 'Demonstrates limited understanding' },
            { level: 'Developing', descriptor: 'Demonstrates partial understanding' },
            { level: 'Achieving', descriptor: 'Demonstrates clear understanding' },
            { level: 'Exceeding', descriptor: 'Demonstrates exemplary understanding' },
          ],
        },
        resources: lesson?.resources ?? [],
        standards_mapping: curriculum.standards_aligned ?? [],
        pacing_mode,
        mastery_gate: pacing_mode === 'self_paced' ? 80 : null,
      }

      weekRows.push({
        curriculum_id,
        institution_id,
        week_number: week,
        sow_data: sowData,
      })
    }

    // Batch insert
    const { data: sow } = await supabase
      .from('schemes_of_work')
      .insert(weekRows)
      .select()

    return new Response(JSON.stringify({ ok: true, weeks: sow?.length ?? 0, sow }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
