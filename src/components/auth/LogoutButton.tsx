'use client'

import { logout } from '@/actions/auth'

export function LogoutButton() {
  const handleLogout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (typeof window !== 'undefined') {
      const confirmLogout = window.confirm('Are you sure you want to logout of AtomQuest?')
      if (confirmLogout) {
        await logout()
        window.location.href = '/'
      }
    }
  }

  return (
    <form onSubmit={handleLogout}>
      <button 
        type="submit" 
        className="text-sm font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg transition-all border border-white/5 hover:border-white/20"
      >
        Logout
      </button>
    </form>
  )
}
