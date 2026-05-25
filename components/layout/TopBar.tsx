'use client'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import type { UserRole } from '@/types'

export function TopBar({ user, role }: { user: User; role: UserRole }) {
  const router = useRouter()

  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 no-print">
      {/* Global search */}
      <div className="flex-1 max-w-md">
        <input
          type="text"
          placeholder="Search curricula, SOW, knowledge... (Cmd+K)"
          className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-primary-500 text-gray-600 placeholder-gray-400"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        <button className="text-gray-400 hover:text-gray-600 text-lg">🔔</button>
        <a href="#" className="text-sm text-gray-400 hover:text-gray-600">Help</a>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-sm">
            {user.email?.charAt(0).toUpperCase()}
          </div>
          <button
            onClick={signOut}
            className="text-sm text-gray-400 hover:text-red-500 transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
