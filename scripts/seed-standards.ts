/**
 * Seed the standards table with embeddings.
 * Run: npx tsx scripts/seed-standards.ts
 *
 * Requires env vars: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY
 */
import { createClient } from '@supabase/supabase-js'
import { STANDARDS_LIST } from '../lib/standards/seed-data'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
)

async function embed(text: string): Promise<number[]> {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text,
    }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message ?? 'Embedding failed')
  return data.data[0].embedding
}

async function main() {
  console.log(`Seeding ${STANDARDS_LIST.length} standards…`)

  let seeded = 0
  let skipped = 0

  for (const std of STANDARDS_LIST) {
    // Check if already exists
    const { data: existing } = await supabase
      .from('standards')
      .select('id')
      .eq('code', std.code)
      .single()

    if (existing) {
      skipped++
      console.log(`[skip] ${std.code}`)
      continue
    }

    try {
      const embedText = `${std.title} — ${std.description} — ${std.framework} ${std.level} ${std.subject ?? ''} ${std.country}`
      const embedding = await embed(embedText)

      const { error } = await supabase.from('standards').insert({
        code: std.code,
        title: std.title,
        description: std.description,
        framework: std.framework,
        country: std.country,
        level: std.level,
        subject: std.subject ?? null,
        grade_range: std.grade_range ?? null,
        embedding,
      })

      if (error) {
        console.error(`[error] ${std.code}:`, error.message)
      } else {
        seeded++
        console.log(`[ok] ${std.code}`)
      }

      // Rate limiting — OpenAI embeddings API
      await new Promise(r => setTimeout(r, 150))
    } catch (e: any) {
      console.error(`[error] ${std.code}:`, e.message)
    }
  }

  console.log(`\nDone. Seeded: ${seeded} | Skipped: ${skipped}`)
}

main().catch(console.error)
