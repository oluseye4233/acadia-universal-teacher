/**
 * Onboarding completion — uses service role key to bypass RLS for initial member insert.
 * Standard client can't insert institution_members until JWT has institution_id/role claims.
 * This server action bridges the chicken-and-egg gap.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'

export async function POST(req: NextRequest) {
  try {
    const { userId, institutionData, memberRole = 'ADMIN' } = await req.json()

    if (!userId || !institutionData?.name) {
      return NextResponse.json({ error: 'userId and institutionData required' }, { status: 400 })
    }

    // Service role client — bypasses RLS for privileged bootstrapping
    const supabase = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // 1. Create institution
    const { data: inst, error: instErr } = await supabase
      .from('institutions')
      .insert({
        name: institutionData.name,
        type: institutionData.type,
        country_code: institutionData.country,
        standards_selected: institutionData.standards ?? [],
        llm_governance_config: institutionData.llmConfig ?? {
          provider: 'claude',
          content_filter: 'standard',
          log_interactions: true,
          require_socrates: true,
          gdpr_mode: false,
          coppa_mode: false,
        },
      })
      .select()
      .single()

    if (instErr) throw instErr

    // 2. Create institution_members record (service role bypasses RLS)
    const { error: memberErr } = await supabase
      .from('institution_members')
      .insert({
        institution_id: inst.id,
        user_id: userId,
        role: memberRole,
      })

    if (memberErr) throw memberErr

    return NextResponse.json({ ok: true, institution_id: inst.id })
  } catch (e: any) {
    console.error('[onboarding/complete]', e)
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
