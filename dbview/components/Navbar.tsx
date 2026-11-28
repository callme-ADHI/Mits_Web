'use client'

import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()

  if (pathname === '/login') return null

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/login')
      router.refresh()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8384F] inline-block"></span>
              dbview
            </span>
            <span className="text-xs px-2 py-0.5 font-medium bg-slate-100 text-slate-600 rounded">
              Read-Only
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <Link
              href="/"
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                pathname === '/'
                  ? 'bg-slate-100 text-slate-900 border-b-2 border-[#E8384F]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Models
            </Link>
            <Link
              href="/schema"
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                pathname === '/schema'
                  ? 'bg-slate-100 text-slate-900 border-b-2 border-[#E8384F]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Schema
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleLogout}
            className="text-xs text-slate-500 hover:text-red-600 font-medium transition-colors"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
