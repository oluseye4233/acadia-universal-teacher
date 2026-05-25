/**
 * MVP-AUTH-001: Supabase Auth Hook
 * Adds institution_id and role to JWT custom claims
 * Configure in Supabase dashboard: Authentication → Hooks → Custom JWT Claims
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  const payload = await req.json()

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const userId = payload.user_id

  // Look up user's institution and role
  // institution_members table maps user_id → institution_id + role
  const { data: member } = await supabase
    .from('institution_members')
    .select('institution_id, role')
    .eq('user_id', userId)
    .single()

  const claims = {
    institution_id: member?.institution_id ?? null,
    role: member?.role ?? 'STUDENT',
  }

  return new Response(JSON.stringify({ claims }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
