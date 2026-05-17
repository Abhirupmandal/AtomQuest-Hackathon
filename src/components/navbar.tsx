import Link from 'next/link'
import { Target } from 'lucide-react'
import { getCurrentUser, logout } from '@/actions/auth'

export default async function Navbar() {
  const user = await getCurrentUser()

  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link href="/" className="flex-shrink-0 flex items-center gap-2">
              <Target className="h-8 w-8 text-blue-600" />
              <span className="font-bold text-xl tracking-tight text-slate-900">AtomQuest</span>
            </Link>
          </div>
          
          {user && (
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="text-slate-500">Logged in as </span>
                <span className="font-semibold text-slate-900">{user.name}</span>
                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {user.role}
                </span>
              </div>
              <form action={logout}>
                <button type="submit" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                  Logout
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
