import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { SharedGoalForm } from '@/components/admin/SharedGoalForm'
import { Users, FileText, CheckCircle2 } from 'lucide-react'

export default async function AdminDashboard() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') redirect('/')

  const allEmployees = await prisma.user.findMany({
    where: { role: 'EMPLOYEE' },
    include: {
      manager: true,
      goalSheets: {
        where: { cycle: '2026-H1' }
      }
    }
  })

  const totalEmployees = allEmployees.length
  const submittedSheets = allEmployees.filter(e => e.goalSheets[0]?.status === 'SUBMITTED').length
  const approvedSheets = allEmployees.filter(e => e.goalSheets[0]?.status === 'APPROVED').length
  const draftSheets = allEmployees.filter(e => !e.goalSheets[0] || e.goalSheets[0].status === 'DRAFT' || e.goalSheets[0].status === 'RETURNED').length

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Admin Dashboard</h2>
          <p className="text-muted-foreground mt-1">Overview of organizational completion rates and cycle management.</p>
        </div>
        <SharedGoalForm />
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalEmployees}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Draft</CardTitle>
            <FileText className="h-4 w-4 text-slate-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-700">{draftSheets}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Manager Review</CardTitle>
            <Users className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{submittedSheets}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved / Locked</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{approvedSheets}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Completion Dashboard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee Name</TableHead>
                  <TableHead>Manager</TableHead>
                  <TableHead>Cycle</TableHead>
                  <TableHead>Goal Sheet Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allEmployees.map(employee => {
                  const sheet = employee.goalSheets[0]
                  return (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium">{employee.name}</TableCell>
                      <TableCell>{employee.manager?.name || 'N/A'}</TableCell>
                      <TableCell>2026-H1</TableCell>
                      <TableCell>
                        <Badge variant={
                          sheet?.status === 'APPROVED' ? 'default' : 
                          sheet?.status === 'SUBMITTED' ? 'secondary' : 'outline'
                        }>
                          {sheet?.status || 'NOT STARTED'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
