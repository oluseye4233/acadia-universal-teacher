/**
 * MVP-KIS-001: parse-document Edge Function
 * Accepts: { storage_path, source_type, knowledge_asset_id }
 * Returns: { text, headings }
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

  const { storage_path, source_type, knowledge_asset_id, url } = await req.json()

  // Update status: parsing
  await supabase.from('knowledge_assets')
    .update({ processing_status: 'parsing' })
    .eq('id', knowledge_asset_id)

  let text = ''

  try {
    if (source_type === 'url' && url) {
      // URL scraping — fetch HTML, extract main content
      const res = await fetch(url)
      const html = await res.text()
      // Basic content extraction — strip tags
      text = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
                 .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
                 .replace(/<[^>]+>/g, ' ')
                 .replace(/\s+/g, ' ')
                 .trim()
    } else {
      // Download from Supabase Storage
      const { data, error } = await supabase.storage
        .from('institution-assets')
        .download(storage_path)
      if (error) throw error

      const arrayBuffer = await data.arrayBuffer()
      const bytes = new Uint8Array(arrayBuffer)

      if (source_type === 'txt' || source_type === 'md') {
        text = new TextDecoder().decode(bytes)
      } else {
        // For PDF/DOCX — signal to Next.js server action to parse server-side
        // Edge Functions run in Deno, which lacks full Node.js PDF libs
        // Return raw bytes for Next.js to process
        return new Response(JSON.stringify({
          needs_server_parse: true,
          knowledge_asset_id,
          source_type,
          storage_path,
        }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
      }
    }

    // Store normalized text
    await supabase.from('knowledge_assets')
      .update({ raw_text: text, processing_status: 'building_graph' })
      .eq('id', knowledge_asset_id)

    // Trigger next step: build-knowledge-graph
    supabase.functions.invoke('build-knowledge-graph', {
      body: { knowledge_asset_id, text },
    })

    return new Response(JSON.stringify({ ok: true, knowledge_asset_id }), {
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
