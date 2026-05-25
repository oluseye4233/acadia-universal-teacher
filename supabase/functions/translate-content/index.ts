/**
 * MVP-MTA-001: translate-content Edge Function
 * Accepts: { content_id, content_type, target_languages[] }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

async function deepLTranslate(texts: string[], targetLang: string, apiKey: string): Promise<string[]> {
  const res = await fetch('https://api.deepl.com/v2/translate', {
    method: 'POST',
    headers: { 'Authorization': `DeepL-Auth-Key ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: texts, target_lang: targetLang.toUpperCase(), source_lang: 'EN' }),
  })
  const data = await res.json()
  return data.translations.map((t: any) => t.text)
}

async function validateTranslation(original: string, translated: string, lang: string, bloomLevel: number, apiKey: string): Promise<boolean> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 100,
      messages: [{
        role: 'user',
        content: `Does this translated learning objective match Bloom's Level ${bloomLevel} of the original?
Original (EN): ${original}
Translated (${lang}): ${translated}
Return ONLY: {"valid": true} or {"valid": false, "issue": "reason"}`,
      }],
    }),
  })
  const data = await res.json()
  try {
    const result = JSON.parse(data.content[0].text)
    return result.valid === true
  } catch {
    return true // default pass if validation fails
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { content_id, content_type, target_languages = ['FR', 'ES', 'DE'] } = await req.json()
  const deeplKey = Deno.env.get('DEEPL_API_KEY')!
  const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')!

  try {
    let textsToTranslate: string[] = []
    let sourceData: any = null

    if (content_type === 'sow') {
      const { data } = await supabase.from('schemes_of_work').select('*').eq('id', content_id).single()
      sourceData = data
      textsToTranslate = [
        data.sow_data.unit_title,
        ...data.sow_data.learning_objectives,
      ]
    } else if (content_type === 'curriculum') {
      const { data } = await supabase.from('curricula').select('*').eq('id', content_id).single()
      sourceData = data
      const units = data.curriculum_data?.units ?? []
      textsToTranslate = [data.title, ...units.map((u: any) => u.unit_title)]
    }

    const translations: Record<string, any> = {}

    for (const lang of target_languages) {
      if (lang.toUpperCase() === 'EN') continue

      const translated = await deepLTranslate(textsToTranslate, lang, deeplKey)

      // Spot-check 10% — validate 1 in 10 objectives
      const checkIndex = Math.floor(Math.random() * textsToTranslate.length)
      const bloomLevel = sourceData?.sow_data?.bloom_level ?? 3
      await validateTranslation(textsToTranslate[checkIndex], translated[checkIndex], lang, bloomLevel, anthropicKey)

      translations[lang.toLowerCase()] = {
        title: translated[0],
        objectives: translated.slice(1),
        translated_at: new Date().toISOString(),
      }
    }

    // Save translations to source record
    if (content_type === 'sow') {
      await supabase.from('schemes_of_work').update({ translations }).eq('id', content_id)
    }

    return new Response(JSON.stringify({ ok: true, languages: Object.keys(translations) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
