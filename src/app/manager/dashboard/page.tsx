import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { approveGoalSheet, returnGoalSheet } from '@/actions/manager'
import { AddCommentForm } from '@/components/manager/AddCommentForm'
import { CheckCircle2, Users, XCircle } from 'lucide-react'

export default async function ManagerDashboard() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') redirect('/')

  // Fetch all employees reporting to this manager
  const team = await prisma.user.findMany({
    where: { managerId: user.id },
    include: {
      goalSheets: {
        where: { cycle: '2026-H1' },
        include: { 
          goals: {
            include: { checkIns: true }
          }
        }
      }
    }
  })

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Manager Dashboard</h2>
          <p className="text-muted-foreground mt-1">Review team goals and log check-ins for 2026-H1.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Team Size</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{team.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        {team.map(employee => {
          const sheet = employee.goalSheets[0]
          
          return (
            <Card key={employee.id} className="overflow-hidden border-slate-200 shadow-sm">
              <div className="bg-slate-50 border-b px-6 py-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{employee.name}</h3>
                  <p className="text-sm text-slate-500">{employee.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={sheet?.status === 'APPROVED' ? 'default' : 'outline'}>
                    {sheet?.status || 'NO SHEET'}
                  </Badge>
                  
                  {sheet?.status === 'SUBMITTED' && (
                    <div className="flex gap-2">
                      <form action={async () => {
                        'use server'
                        await approveGoalSheet(sheet.id)
                      }}>
                        <Button size="sm" type="submit" className="bg-green-600 hover:bg-green-700">
                          <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
                        </Button>
                      </form>
                      <form action={async () => {
                        'use server'
                        await returnGoalSheet(sheet.id)
                      }}>
                        <Button size="sm" variant="outline" type="submit" className="text-red-600 border-red-200 hover:bg-red-50">
                          <XCircle className="w-4 h-4 mr-1" /> Return
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              </div>
              <CardContent className="p-0">
                {!sheet || sheet.goals.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500">
                    No goals submitted yet for this cycle.
                  </div>
                ) : (
                  <div className="divide-y">
                    {sheet.goals.map(goal => (
                      <div key={goal.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
                        <div className="md:col-span-4">
                          <h4 className="font-medium">{goal.title}</h4>
                          <p className="text-sm text-slate-500 line-clamp-2">{goal.description}</p>
                          <div className="mt-2 flex gap-2">
                            <Badge variant="secondary" className="text-xs">{goal.thrustArea}</Badge>
                            <Badge variant="outline" className="text-xs">W: {goal.weightage}%</Badge>
                          </div>
                        </div>
                        
                        <div className="md:col-span-8 bg-slate-50 rounded-lg p-4 border">
                          <div className="flex justify-between items-center mb-3">
                            <div className="text-sm font-medium">Target: {goal.target} {goal.uomType}</div>
                          </div>
                          
                          {sheet.status === 'APPROVED' ? (
                            <div className="space-y-3">
                              {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                                const checkIn = goal.checkIns.find(c => c.quarter === q)
                                if (!checkIn) return null
                                
                                return (
                                  <div key={q} className="flex flex-wrap items-center justify-between p-2 bg-white rounded border text-sm gap-2">
                                    <div className="flex items-center gap-3">
                                      <span className="font-semibold w-6">{q}</span>
                                      <Badge variant={checkIn.status === 'COMPLETED' ? 'default' : 'secondary'} className="text-xs">
                                        {checkIn.status.replace('_', ' ')}
                                      </Badge>
                                    </div>
                                    <div className="flex-1 min-w-[120px] ml-4 text-slate-600">
                                      Actual: <span className="font-semibold text-slate-900">{checkIn.actualAchievement}</span>
                                    </div>
                                    
                                    <div className="w-full sm:w-auto mt-2 sm:mt-0 flex gap-2 items-center">
                                      {checkIn.managerComment ? (
                                        <div className="flex-1 bg-blue-50 text-blue-800 p-2 rounded text-xs border border-blue-100">
                                          "{checkIn.managerComment}"
                                        </div>
                                      ) : (
                                        <AddCommentForm checkInId={checkIn.id} />
                                      )}
                                    </div>
                                  </div>
                                )
                              })}
                              {goal.checkIns.length === 0 && (
                                <div className="text-sm text-slate-500 italic">No updates logged by employee yet.</div>
                              )}
                            </div>
                          ) : (
                            <div className="text-sm text-slate-500 italic">Quarterly check-ins will be available once the sheet is approved.</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
