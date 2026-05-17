import Link from 'next/link'
import { Target } from 'lucide-react'
import { getCurrentUser } from '@/actions/auth'
import { LogoutButton } from '@/components/auth/LogoutButton'

export default async function Navbar() {
  const user = await getCurrentUser()

  return (
    <nav className="sticky top-0 z-50 glass border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <Link href="/" className="flex-shrink-0 flex items-center gap-2 group">
              <div className="p-2 bg-primary/10 rounded-xl group-hover:bg-primary/20 transition-colors">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <span className="font-bold text-xl tracking-tight text-white group-hover:text-primary transition-colors">AtomQuest</span>
            </Link>
          </div>
          
          {user && (
            <div className="flex items-center gap-6">
              <div className="text-sm hidden sm:flex items-center gap-2">
                <div className="flex flex-col text-right">
                  <span className="font-semibold text-white">{user.name}</span>
                  <span className="text-xs text-primary">{user.role}</span>
                </div>
                <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
                  <span className="text-primary font-bold text-xs">{user.name.charAt(0)}</span>
                </div>
              </div>
              <LogoutButton />
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
