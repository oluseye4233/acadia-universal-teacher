import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { email, institution, isHomeschool } = await req.json()

    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }

    const RESEND_API_KEY = process.env.RESEND_API_KEY
    if (!RESEND_API_KEY) {
      // Dev mode — log only
      console.log(`[ACADIA] Welcome email to ${email} (${institution})`)
      return NextResponse.json({ ok: true, dev: true })
    }

    const subject = isHomeschool
      ? `Welcome to ACADIA — Your Homeschool Intelligence Layer`
      : `Welcome to ACADIA — ${institution} is ready`

    const html = isHomeschool
      ? `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="color: #6b46c1;">🏠 Your ACADIA homeschool is ready</h1>
          <p>Welcome! ACADIA has configured a personalised learning environment for your homeschool.</p>
          <h2>What's next:</h2>
          <ol>
            <li>Upload learning materials to your <strong>Knowledge Base</strong></li>
            <li>Run the <strong>KOPA diagnostic</strong> to profile your child's learning style</li>
            <li>Generate your first <strong>Curriculum</strong> and <strong>Scheme of Work</strong></li>
            <li>Start a <strong>WHISPER session</strong> for live Socratic teaching</li>
          </ol>
          <p style="color: #888; font-size: 12px;">ACADIA Universal Teacher · Powered by Junglenomics / FORGE Institute</p>
        </div>
      `
      : `
        <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="color: #6b46c1;">🏛 ${institution} is now on ACADIA</h1>
          <p>Your institution's intelligence layer is configured and ready to use.</p>
          <h2>Getting started:</h2>
          <ol>
            <li>Upload curriculum materials to the <strong>Knowledge Base</strong></li>
            <li>Add <strong>Learner Profiles</strong> and run KOPA diagnostics</li>
            <li>Generate <strong>AI-powered curricula</strong> aligned to your standards</li>
            <li>Deploy the <strong>WHISPER</strong> Socratic classroom assistant</li>
          </ol>
          <p>The <strong>LLM Governance Layer</strong> is active and logging all AI interactions.</p>
          <p style="color: #888; font-size: 12px;">ACADIA Universal Teacher · Powered by Junglenomics / FORGE Institute</p>
        </div>
      `

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'ACADIA <noreply@acadia.education>',
        to: email,
        subject,
        html,
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      console.error('[ACADIA] Welcome email failed:', err)
      // Don't fail the onboarding flow for email errors
    }

    return NextResponse.json({ ok: true })
  } catch (e: any) {
    console.error('[ACADIA] welcome email error:', e)
    return NextResponse.json({ ok: true }) // Best-effort
  }
}
