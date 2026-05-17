import { prisma } from '@/lib/prisma'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { login, getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { Target, Users, ShieldAlert, UserSquare2 } from 'lucide-react'

export default async function Home() {
  const currentUser = await getCurrentUser()

  if (currentUser) {
    if (currentUser.role === 'EMPLOYEE') redirect('/employee/dashboard')
    if (currentUser.role === 'MANAGER') redirect('/manager/dashboard')
    if (currentUser.role === 'ADMIN') redirect('/admin/dashboard')
  }

  const users = await prisma.user.findMany()

  const admin = users.find(u => u.role === 'ADMIN')
  const manager = users.find(u => u.role === 'MANAGER')
  const employee = users.find(u => u.role === 'EMPLOYEE')

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] max-w-4xl mx-auto space-y-12">
      <div className="text-center space-y-4">
        <div className="flex justify-center mb-6">
          <div className="h-20 w-20 bg-blue-100 rounded-2xl flex items-center justify-center">
            <Target className="h-12 w-12 text-blue-600" />
          </div>
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
          Welcome to AtomQuest
        </h1>
        <p className="text-xl text-muted-foreground max-w-[600px] mx-auto">
          The ultimate platform for setting, aligning, and tracking goals across your entire organization.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
        {/* Admin Login */}
        {admin && (
          <Card className="hover:border-blue-500 transition-colors shadow-sm cursor-pointer group">
            <form action={async () => {
              'use server'
              await login(admin.id)
            }}>
              <button className="w-full text-left h-full" type="submit">
                <CardHeader>
                  <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-blue-50 transition-colors">
                    <ShieldAlert className="h-5 w-5 text-slate-600 group-hover:text-blue-600" />
                  </div>
                  <CardTitle>Admin</CardTitle>
                  <CardDescription>Manage cycles, view org completion, and set shared goals.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-slate-900">{admin.name}</p>
                  <p className="text-xs text-slate-500">{admin.email}</p>
                </CardContent>
              </button>
            </form>
          </Card>
        )}

        {/* Manager Login */}
        {manager && (
          <Card className="hover:border-blue-500 transition-colors shadow-sm cursor-pointer group">
            <form action={async () => {
              'use server'
              await login(manager.id)
            }}>
              <button className="w-full text-left h-full" type="submit">
                <CardHeader>
                  <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-blue-50 transition-colors">
                    <Users className="h-5 w-5 text-slate-600 group-hover:text-blue-600" />
                  </div>
                  <CardTitle>Manager</CardTitle>
                  <CardDescription>Review and approve team goals, and conduct quarterly check-ins.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-slate-900">{manager.name}</p>
                  <p className="text-xs text-slate-500">{manager.email}</p>
                </CardContent>
              </button>
            </form>
          </Card>
        )}

        {/* Employee Login */}
        {employee && (
          <Card className="hover:border-blue-500 transition-colors shadow-sm cursor-pointer group">
            <form action={async () => {
              'use server'
              await login(employee.id)
            }}>
              <button className="w-full text-left h-full" type="submit">
                <CardHeader>
                  <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center mb-2 group-hover:bg-blue-50 transition-colors">
                    <UserSquare2 className="h-5 w-5 text-slate-600 group-hover:text-blue-600" />
                  </div>
                  <CardTitle>Employee</CardTitle>
                  <CardDescription>Create goals, update quarterly achievements, and track progress.</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm font-medium text-slate-900">{employee.name}</p>
                  <p className="text-xs text-slate-500">{employee.email}</p>
                </CardContent>
              </button>
            </form>
          </Card>
        )}
      </div>
      
      <div className="text-center text-sm text-slate-500 pt-8">
        Hackathon Demo — Select a role above to explore the portal.
      </div>
    </div>
  )
}
