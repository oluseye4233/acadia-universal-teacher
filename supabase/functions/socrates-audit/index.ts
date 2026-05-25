/**
 * MVP-SOC-001/002/003: SOCRATES epistemic audit (Layers 1-3)
 * Accepts: { institution_id, content_id, content_type, content }
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function generateCertId(): string {
  return `ACADIA-SOC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const { institution_id, content_id, content_type, content } = await req.json()

  try {
    // Layer 1-3: SOCRATES epistemic audit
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
        system: `You are SOCRATES ULTRA SI — an epistemic audit intelligence.
Apply exactly 3 layers to curriculum content. Be precise and educational.`,
        messages: [{
          role: 'user',
          content: `Apply these 3 epistemic layers to this curriculum content:

LAYER 1 (Assumption Archaeology): Identify unstated premises or definitional assumptions.
LAYER 2 (Logic Integrity): Flag logical errors, false dichotomies, causal-correlation confusions.
LAYER 3 (Evidence Architecture): Identify factual claims without evidence or citation.

Also check for 3 bias types:
- Cultural bias (Western-centric assumptions)
- Gender bias (stereotypes in occupational/ability descriptions)
- Age/Level bias (inappropriate background assumptions for learner level)

Return ONLY this JSON:
{
  "cleared_claims": [{"claim": string}],
  "flagged_claims": [{"claim": string, "layer": 1|2|3, "issue": string, "recommendation": string, "severity": "HIGH"|"MEDIUM"|"LOW"}],
  "bias_issues": [{"type": string, "specific_instance": string, "recommendation": string, "severity": "HIGH"|"MEDIUM"|"LOW"}],
  "overall_status": "CLEARED"|"CONDITIONAL"|"REJECTED"
}

Threshold: >3 HIGH flags → CONDITIONAL. >1 CRITICAL flag → REJECTED.

CONTENT: ${content}`,
        }],
      }),
    })

    const claudeData = await claudeRes.json()
    const raw = claudeData.content[0].text
    const cleaned = raw.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()
    const auditResult = JSON.parse(cleaned)

    const certId = generateCertId()

    const certificate = {
      certificate_id: certId,
      content_id,
      audit_date: new Date().toISOString(),
      layers_applied: [1, 2, 3],
      cleared_claim_count: auditResult.cleared_claims?.length ?? 0,
      flagged_claim_count: auditResult.flagged_claims?.length ?? 0,
      overall_status: auditResult.overall_status,
      auditor: 'SOCRATES_ULTRA_SI_v2.0_MVP',
    }

    // Save audit to DB
    await supabase.from('socrates_audits').insert({
      institution_id,
      content_id,
      content_type,
      cleared_claims: auditResult.cleared_claims?.length ?? 0,
      flagged_claims: auditResult.flagged_claims?.length ?? 0,
      clearance_status: auditResult.overall_status,
      certificate,
      audit_data: auditResult,
      layers_applied: [1, 2, 3],
    })

    // Update curriculum socrates_status
    if (content_type === 'curriculum') {
      const statusMap: Record<string, string> = {
        CLEARED: 'cleared',
        CONDITIONAL: 'conditional',
        REJECTED: 'rejected',
      }
      await supabase.from('curricula')
        .update({ socrates_status: statusMap[auditResult.overall_status] ?? 'conditional' })
        .eq('id', content_id)
    }

    return new Response(JSON.stringify({ ok: true, certificate, audit: auditResult }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
