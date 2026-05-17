import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { GoalForm } from '@/components/employee/GoalForm'
import { QuarterlyUpdateForm } from '@/components/employee/QuarterlyUpdateForm'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { submitGoalSheet, deleteGoal } from '@/actions/employee'
import { AlertCircle, Target, Trash2 } from 'lucide-react'

export default async function EmployeeDashboard() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') redirect('/')

  const sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: user.id, cycle: '2026-H1' },
    include: { goals: { include: { checkIns: true } } }
  })

  const goals = sheet?.goals || []
  const totalWeightage = goals.reduce((sum, g) => sum + g.weightage, 0)
  const isDraft = !sheet || sheet.status === 'DRAFT' || sheet.status === 'RETURNED'
  const isApproved = sheet?.status === 'APPROVED' || sheet?.status === 'LOCKED'

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Employee Dashboard</h2>
          <p className="text-muted-foreground mt-1">Manage your goals and track achievements for 2026-H1.</p>
        </div>
        <div className="flex items-center gap-4">
          <Badge variant={isApproved ? 'default' : 'secondary'} className="px-3 py-1 text-sm">
            Status: {sheet?.status || 'NOT STARTED'}
          </Badge>
          {isDraft && (
            <GoalForm />
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Goals</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{goals.length} <span className="text-sm font-normal text-muted-foreground">/ 8 max</span></div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Weightage</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalWeightage !== 100 && isDraft ? 'text-amber-600' : 'text-emerald-600'}`}>
              {totalWeightage}% <span className="text-sm font-normal text-muted-foreground">/ 100% req</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your Goal Sheet</CardTitle>
          <CardDescription>
            {isDraft ? 'Draft your goals below. Ensure total weightage is exactly 100% before submitting.' : 'Your goals have been submitted for review.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
              No goals added yet. Click "Add Goal" to get started.
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thrust Area</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>UoM</TableHead>
                    <TableHead className="text-right">Target</TableHead>
                    <TableHead className="text-right">Weightage</TableHead>
                    {isApproved && <TableHead className="text-right">Achievement</TableHead>}
                    {isDraft && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {goals.map((goal) => {
                    // Calculate progress score if approved
                    let scoreDisplay = '-'
                    if (isApproved && goal.checkIns.length > 0) {
                      const latestCheckIn = goal.checkIns[goal.checkIns.length - 1]
                      if (latestCheckIn.actualAchievement !== null) {
                        if (goal.uomType === 'NUMERIC' || goal.uomType === 'PERCENT') {
                          scoreDisplay = ((latestCheckIn.actualAchievement / goal.target) * 100).toFixed(0) + '%'
                        } else if (goal.uomType === 'ZERO') {
                          scoreDisplay = latestCheckIn.actualAchievement === 0 ? '100%' : '0%'
                        }
                      }
                    }

                    return (
                      <TableRow key={goal.id}>
                        <TableCell className="font-medium">{goal.thrustArea}</TableCell>
                        <TableCell>{goal.title}</TableCell>
                        <TableCell>{goal.uomType}</TableCell>
                        <TableCell className="text-right">{goal.target}</TableCell>
                        <TableCell className="text-right">{goal.weightage}%</TableCell>
                        {isApproved && (
                          <TableCell className="text-right font-medium text-blue-600">
                            {scoreDisplay}
                          </TableCell>
                        )}
                        {isDraft && (
                          <TableCell className="text-right">
                            <form action={async () => {
                              'use server'
                              await deleteGoal(goal.id)
                            }}>
                              <Button variant="ghost" size="icon" type="submit" className="text-red-500 hover:text-red-700">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </form>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {isDraft && goals.length > 0 && (
            <div className="mt-6 flex justify-end">
              <form action={submitGoalSheet}>
                <Button 
                  type="submit" 
                  disabled={totalWeightage !== 100 || goals.length > 8}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Submit for Approval
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quarterly check-ins section (only if approved) */}
      {isApproved && (
        <Card>
          <CardHeader>
            <CardTitle>Quarterly Achievements</CardTitle>
            <CardDescription>Update your actual achievements at the end of each quarter.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {goals.map(goal => (
              <div key={goal.id} className="p-4 border rounded-lg bg-slate-50/50">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h4 className="font-semibold">{goal.title}</h4>
                    <p className="text-sm text-muted-foreground">Target: {goal.target} {goal.uomType}</p>
                  </div>
                  <QuarterlyUpdateForm goalId={goal.id} quarter="Q1" />
                </div>
                
                {goal.checkIns.length > 0 && (
                  <div className="grid grid-cols-4 gap-4 mt-4">
                    {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                      const checkIn = goal.checkIns.find(c => c.quarter === q)
                      if (!checkIn) return null
                      return (
                        <div key={q} className="text-sm bg-white p-3 rounded border">
                          <div className="font-medium">{q} Update</div>
                          <div className="text-muted-foreground mt-1 flex justify-between">
                            <span>Status:</span> <Badge variant="outline">{checkIn.status}</Badge>
                          </div>
                          <div className="text-muted-foreground mt-1 flex justify-between">
                            <span>Actual:</span> <span className="font-medium text-slate-900">{checkIn.actualAchievement}</span>
                          </div>
                          {checkIn.managerComment && (
                            <div className="mt-2 pt-2 border-t text-xs italic text-slate-600">
                              Manager: "{checkIn.managerComment}"
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
