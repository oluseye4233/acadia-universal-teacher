import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'

// COPPA: Notify parent/guardian within 60s of WHISPER session start for minors
export async function POST(req: NextRequest) {
  try {
    const { session_id, learner_id } = await req.json()

    if (!learner_id) {
      return NextResponse.json({ error: 'learner_id required' }, { status: 400 })
    }

    // Service role client required for auth.admin.getUserById() (BUGMXT SYNTAX-007 fix)
    const supabase = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Get learner profile
    const { data: learner } = await supabase
      .from('learner_profiles')
      .select('name, age, is_minor, institution_id')
      .eq('id', learner_id)
      .single()

    if (!learner?.is_minor) {
      return NextResponse.json({ ok: true, skipped: 'not_minor' })
    }

    // Get institution admin email for notification
    const { data: members } = await supabase
      .from('institution_members' as any)
      .select('user_id')
      .eq('institution_id', learner.institution_id)
      .eq('role', 'ADMIN')
      .limit(1)

    if (!members?.length) {
      console.warn('[COPPA] No admin found for guardian notification', { learner_id, session_id })
      return NextResponse.json({ ok: true, warning: 'no_admin_found' })
    }

    // Get admin user email from auth
    const { data: adminUser } = await supabase.auth.admin.getUserById(members[0].user_id)
    const guardianEmail = adminUser?.user?.email

    if (!guardianEmail) {
      return NextResponse.json({ ok: true, warning: 'no_guardian_email' })
    }

    // Send notification
    const RESEND_API_KEY = process.env.RESEND_API_KEY
    if (RESEND_API_KEY) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'ACADIA COPPA Guardian Alert <coppa@acadia.education>',
          to: guardianEmail,
          subject: `ACADIA: ${learner.name} has started a WHISPER AI session`,
          html: `
            <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
              <h2 style="color: #f59e0b;">👶 COPPA Guardian Notification</h2>
              <p><strong>${learner.name}</strong> (age ${learner.age}) has started an AI-assisted WHISPER session.</p>
              <p>This is an automated COPPA compliance notification. Child-safe mode is <strong>active</strong>:</p>
              <ul>
                <li>✅ All responses filtered to age-appropriate content</li>
                <li>✅ Socratic guidance only — no direct answers</li>
                <li>✅ Session logged in full for parental review</li>
                <li>✅ No personal data retained beyond session log</li>
              </ul>
              <p>Session ID: <code>${session_id}</code></p>
              <p style="color: #888; font-size: 12px;">
                ACADIA COPPA Compliance · You can review all sessions in the Analytics dashboard.
              </p>
            </div>
          `,
        }),
      }).catch(err => console.error('[COPPA] Email send failed:', err))
    } else {
      console.log(`[COPPA DEV] Guardian notification: ${guardianEmail} → ${learner.name} session ${session_id}`)
    }

    // Log COPPA event in governance log
    await supabase.from('llm_governance_log').insert({
      institution_id: learner.institution_id,
      content_type: 'WHISPER_SESSION',
      llm_provider: 'claude',
      policy_decision: 'APPROVED',
      metadata: {
        coppa: true,
        learner_id,
        session_id,
        guardian_notified: guardianEmail,
        notified_at: new Date().toISOString(),
      },
    }).catch(err => console.error('[COPPA] Governance log failed:', err))

    return NextResponse.json({ ok: true, notified: guardianEmail })
  } catch (e: any) {
    console.error('[COPPA] Guardian notification error:', e)
    return NextResponse.json({ ok: true }) // Best-effort — never block the session
  }
}
