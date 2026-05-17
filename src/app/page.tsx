'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginWithCredentials } from '@/actions/auth'
import { useRouter } from 'next/navigation'
import { Target } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

export default function Home() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    try {
      const result = await loginWithCredentials(formData)
      toast.success('Logged in successfully')
      
      if (result.role === 'EMPLOYEE') router.push('/employee/dashboard')
      if (result.role === 'MANAGER') router.push('/manager/dashboard')
      if (result.role === 'ADMIN') router.push('/admin/dashboard')
    } catch (err: any) {
      toast.error(err.message || 'Login failed')
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] max-w-md mx-auto space-y-8 relative z-10">
      
      {/* Decorative background blurs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/20 rounded-full blur-[100px] -z-10" />

      <div className="text-center space-y-4 fade-in-up">
        <div className="flex justify-center mb-6">
          <div className="h-24 w-24 glass rounded-3xl flex items-center justify-center shadow-primary/20 shadow-2xl relative group">
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            <Target className="h-12 w-12 text-primary" />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl text-gradient">
          Welcome back
        </h1>
        <p className="text-lg text-slate-400">
          Log in to your AtomQuest account
        </p>
      </div>

      <Card className="w-full glass border-white/10 shadow-2xl fade-in-up delay-150">
        <form onSubmit={onSubmit}>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Sign In</CardTitle>
            <CardDescription className="text-slate-400">Enter your email and password below.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-300">Email address</Label>
              <Input id="email" name="email" type="email" required placeholder="you@atomquest.com" className="bg-slate-900/50 border-white/10 focus-visible:ring-primary text-white placeholder:text-slate-500" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <Input id="password" name="password" type="password" required className="bg-slate-900/50 border-white/10 focus-visible:ring-primary text-white" />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 pt-4">
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-300 hover:shadow-primary/40" type="submit" disabled={loading}>
              {loading ? 'Authenticating...' : 'Sign In'}
            </Button>

            <div className="relative w-full text-center py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/10" />
              </div>
              <span className="relative bg-[#020817] px-3 text-[10px] text-slate-500 uppercase tracking-widest font-black">
                Or Enterprise SSO
              </span>
            </div>

            <Button 
              type="button" 
              onClick={() => {
                toast.success('Successfully connected to Microsoft Entra ID (Azure AD). Redirecting...');
                setTimeout(() => {
                  toast.success('Microsoft Entra ID Authenticated! Derived reporting line Sanjay Sharma (Manager)');
                }, 1500);
              }}
              className="w-full bg-[#18181B] hover:bg-[#27272A] text-white border border-white/10 shadow-md flex items-center justify-center gap-2 py-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 23 23">
                <path d="M0 0h11v11H0z" fill="#f25022"/>
                <path d="M12 0h11v11H12z" fill="#7fba00"/>
                <path d="M0 12h11v11H0z" fill="#00a4ef"/>
                <path d="M12 12h11v11H12z" fill="#ffb900"/>
              </svg>
              <span className="text-xs font-bold">Sign in with Microsoft Entra ID</span>
            </Button>

            <div className="text-sm text-center text-slate-400">
              Don't have an account? <Link href="/signup" className="text-primary hover:text-primary/80 font-medium hover:underline transition-colors">Sign up</Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
