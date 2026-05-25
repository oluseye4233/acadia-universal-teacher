'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { UserRole } from '@/types'

const ROLE_NAV: Record<UserRole, { href: string; label: string; icon: string }[]> = {
  ADMIN: [
    { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
    { href: '/knowledge', label: 'Knowledge', icon: '📚' },
    { href: '/curriculum', label: 'Curriculum', icon: '🎓' },
    { href: '/sow', label: 'Schemes of Work', icon: '📋' },
    { href: '/scripts', label: 'Video Scripts', icon: '🎬' },
    { href: '/whisper', label: 'WHISPER', icon: '🎤' },
    { href: '/governance', label: 'Governance', icon: '⚖️' },
    { href: '/analytics', label: 'Analytics', icon: '📊' },
    { href: '/students', label: 'Learners', icon: '👩‍🎓' },
  ],
  TEACHER: [
    { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
    { href: '/knowledge', label: 'Knowledge', icon: '📚' },
    { href: '/curriculum', label: 'Curriculum', icon: '🎓' },
    { href: '/sow', label: 'My SOW', icon: '📋' },
    { href: '/scripts', label: 'Scripts', icon: '🎬' },
    { href: '/whisper', label: 'WHISPER Classroom', icon: '🎤' },
    { href: '/students', label: 'My Students', icon: '👩‍🎓' },
  ],
  HOMESCHOOL_PARENT: [
    { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
    { href: '/curriculum', label: 'My Child\'s Curriculum', icon: '🎓' },
    { href: '/sow', label: 'Weekly Plan', icon: '📋' },
    { href: '/scripts', label: 'Learning Videos', icon: '🎬' },
    { href: '/whisper', label: 'WHISPER Guide', icon: '🎤' },
    { href: '/analytics', label: 'Progress', icon: '📊' },
  ],
  STUDENT: [
    { href: '/dashboard', label: 'My Learning', icon: '🏠' },
    { href: '/curriculum', label: 'My Curriculum', icon: '🎓' },
    { href: '/whisper', label: 'Ask WHISPER', icon: '🎤' },
  ],
}

export function Sidebar({ role }: { role: UserRole }) {
  const pathname = usePathname()
  const links = ROLE_NAV[role] ?? ROLE_NAV.TEACHER

  return (
    <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 no-print">
      {/* Logo */}
      <div className="flex items-center gap-2 px-6 py-5 border-b border-gray-100">
        <span className="text-2xl">🏛</span>
        <div>
          <div className="font-bold text-primary-600 leading-tight">ACADIA</div>
          <div className="text-xs text-gray-400 leading-tight">Universal Teacher</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {links.map(({ href, label, icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span className="text-lg">{icon}</span>
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Role badge */}
      <div className="px-6 py-4 border-t border-gray-100">
        <span className="pil-badge">{role.replace('_', ' ')}</span>
      </div>
    </aside>
  )
}
