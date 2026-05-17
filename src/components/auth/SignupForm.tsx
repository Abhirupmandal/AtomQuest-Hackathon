'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { signup } from '@/actions/auth'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { UserPlus } from 'lucide-react'

export function SignupForm({ managers }: { managers: { id: string, name: string }[] }) {
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState<string>('EMPLOYEE')
  const router = useRouter()

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    formData.set('role', role) // ensure role is injected from state if select doesn't natively map properly without hidden input

    try {
      const result = await signup(formData)
      toast.success('Account created successfully')

      if (result.role === 'EMPLOYEE') router.push('/employee/dashboard')
      if (result.role === 'MANAGER') router.push('/manager/dashboard')
      if (result.role === 'ADMIN') router.push('/admin/dashboard')
    } catch (err: any) {
      toast.error(err.message || 'Signup failed')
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
            <UserPlus className="h-12 w-12 text-primary" />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl text-gradient">
          Join AtomQuest
        </h1>
        <p className="text-lg text-slate-400">
          Create a new account
        </p>
      </div>

      <Card className="w-full glass border-white/10 shadow-2xl fade-in-up delay-150">
        <form onSubmit={onSubmit}>
          <CardHeader>
            <CardTitle className="text-2xl font-bold">Sign Up</CardTitle>
            <CardDescription className="text-slate-400">Enter your details below to create your account.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-slate-300">Full Name</Label>
              <Input id="name" name="name" required placeholder="John Doe" className="bg-slate-900/50 border-white/10 focus-visible:ring-primary text-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-slate-300">Email address</Label>
              <Input id="email" name="email" type="email" required placeholder="john@atomquest.com" className="bg-slate-900/50 border-white/10 focus-visible:ring-primary text-white placeholder:text-slate-500" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-slate-300">Password</Label>
              <Input id="password" name="password" type="password" required className="bg-slate-900/50 border-white/10 focus-visible:ring-primary text-white" />
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300">Role</Label>
              <Select value={role} onValueChange={(val) => setRole(val || 'EMPLOYEE')} name="role">
                <SelectTrigger className="bg-slate-900/50 border-white/10 focus:ring-primary text-white">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-white/10 text-white">
                  <SelectItem value="EMPLOYEE">Employee</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {role === 'EMPLOYEE' && (
              <div className="space-y-2">
                <Label className="text-slate-300">Select Manager</Label>
                <Select name="managerId" required>
                  <SelectTrigger className="bg-slate-900/50 border-white/10 focus:ring-primary text-white">
                    <SelectValue placeholder="Select your manager" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10 text-white">
                    {managers.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

          </CardContent>
          <CardFooter className="flex flex-col space-y-4 pt-4">
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-300 hover:shadow-primary/40" type="submit" disabled={loading}>
              {loading ? 'Creating Account...' : 'Create Account'}
            </Button>
            <div className="text-sm text-center text-slate-400">
              Already have an account? <Link href="/" className="text-primary hover:text-primary/80 font-medium hover:underline transition-colors">Sign in</Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
