import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { approveGoalSheet, returnGoalSheet } from '@/actions/manager'
import { AddCommentForm } from '@/components/manager/AddCommentForm'
import { CheckCircle2, Users, XCircle, AlertCircle, TrendingUp, Timeline, BadgeDollarSign } from 'lucide-react'
import { PrintButton } from '@/components/employee/PrintButton'
import { SettingsPanel } from '@/components/profile/SettingsPanel'
import { CorporateChatPanel } from '@/components/chat/CorporateChatPanel'
import { DelegationCenter } from '@/components/manager/DelegationCenter'
import { InlineGoalEditor } from '@/components/manager/InlineGoalEditor'

export default async function ManagerDashboard(props: { searchParams: Promise<any> }) {
  const params = await props.searchParams
  const activeTab = params.tab || 'dashboard'
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') redirect('/')

  // Fetch all employees reporting to this manager
  const { redisCache } = require('@/lib/cache')
  const team = await redisCache.getOrFetch(`dashboard_manager_${user.id}`, async () => {
    return await prisma.user.findMany({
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
  }, 30000)

  // Fetch all registered employees for global company roster
  const allEmployees = await prisma.user.findMany({
    where: { role: 'EMPLOYEE' },
    include: {
      manager: true
    }
  })

  // Calculate Manager Team Analytics
  const totalTeamSize = team.length
  const pendingReviews = team.filter((emp: any) => emp.goalSheets[0]?.status === 'SUBMITTED').length
  const approvedCount = team.filter((emp: any) => emp.goalSheets[0]?.status === 'APPROVED').length

  // Fetch unique admin corporate mandates
  const mandates = await prisma.goal.findMany({
    where: {
      sharedGoalId: {
        startsWith: 'SHARED_'
      }
    },
    distinct: ['title']
  })

  const dbManager = await prisma.user.findUnique({
    where: { id: user.id }
  })
  const warningsCount = dbManager?.warnings || 0
  const salaryVal = dbManager?.salary || 95000

  const adminActions = await prisma.adminAction.findMany({
    where: { managerId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 10
  })

  // Warning labels mapping
  const warningNotices = [
    '',
    'Level 1: Verbal performance correction warning recorded by Admin.',
    'Level 2: Correction review with Executive Council in progress.',
    'Level 3: Leadership appraisal allocation privileges frozen.',
    'Level 4: Critical 30-day pre-layoff organization review active.',
    'Level 5: Layoff protocol active. Offboarding processes initiated.'
  ]

  let totalTeamOpi = 0
  let approvedTeamCount = 0

  team.forEach((employee: any) => {
    const sheet = employee.goalSheets[0]
    if (sheet && sheet.status === 'APPROVED') {
      approvedTeamCount++
      let employeeWeightedProgress = 0
      sheet.goals.forEach((goal: any) => {
        if (goal.checkIns && goal.checkIns.length > 0) {
          const latestCheckIn = goal.checkIns[goal.checkIns.length - 1]
          if (latestCheckIn.actualAchievement !== null) {
            let progress = 0
            const uom = goal.uomType.toUpperCase()
            if (uom === 'MIN' || uom === 'NUMERIC' || uom === 'PERCENT') {
              // Min (Numeric / %): Higher is better
              progress = (latestCheckIn.actualAchievement / goal.target) * 100
            } else if (uom === 'MAX') {
              // Max (Numeric / %): Lower is better
              progress = (goal.target / latestCheckIn.actualAchievement) * 100
            } else if (uom === 'TIMELINE') {
              // Timeline: Completion date vs. Deadline
              progress = (goal.target / latestCheckIn.actualAchievement) * 100
            } else if (uom === 'ZERO') {
              // Zero = Success: If 0 -> 100%, else 0%
              progress = latestCheckIn.actualAchievement === 0 ? 100 : 0
            }
            const cappedProgress = Math.max(0, Math.min(150, progress))
            employeeWeightedProgress += cappedProgress * (goal.weightage / 100)
          }
        }
      })
      totalTeamOpi += employeeWeightedProgress
    }
  })
  const teamOpiAverage = approvedTeamCount > 0 ? Math.round(totalTeamOpi / approvedTeamCount) : 0

  return (
    <div className="space-y-8 print:space-y-4">
      {/* Print PDF Style injector */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body { background: white !important; color: black !important; }
          .glass-panel { background: transparent !important; border: 1px solid #ccc !important; box-shadow: none !important; color: black !important; }
          .text-gradient { background: none !important; -webkit-text-fill-color: black !important; color: black !important; font-weight: bold !important; }
          .print\\:hidden { display: none !important; }
          header, nav, button, footer { display: none !important; }
        }
      `}} />

      <div className="flex items-center justify-between print:mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-gradient">Team Management Desk</h2>
          <p className="text-muted-foreground mt-1">Review employee performance contracts, append comments, and track actual target trends.</p>
        </div>
        <div className="flex gap-3 print:hidden">
          <PrintButton />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-6 border-b border-white/10 pb-2 print:hidden">
        <a 
          href="/manager/dashboard" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'dashboard' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          👥 Team Direct Reports & Delegation
        </a>
        <a 
          href="/manager/dashboard?tab=chat" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'chat' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          💬 Chat & Doubts
        </a>
        <a 
          href="/manager/dashboard?tab=settings" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'settings' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          ⚙️ Profile & Activity Heatmap
        </a>
      </div>

      {activeTab === 'settings' ? (
        <SettingsPanel user={{ name: user.name, email: user.email, role: 'MANAGER' }} />
      ) : activeTab === 'chat' ? (
        <CorporateChatPanel currentUser={{ id: user.id, name: user.name, role: 'MANAGER' }} />
      ) : (
        <>

      {/* Executive Warnings Banner */}
      {warningsCount > 0 && (
        <div className={`p-4 border rounded-xl flex items-center justify-between gap-4 animate-pulse print:hidden mb-6 ${
          warningsCount >= 4 
            ? 'bg-red-500/10 border-red-500/30 text-red-300' 
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}>
          <div>
            <div className="text-sm font-black flex items-center gap-2">
              ⚠️ EXECUTIVE WARNING LEVEL {warningsCount} ACTIVE
              {warningsCount === 5 && <Badge className="bg-red-600 text-white animate-bounce">LAYOFF IMMINENT</Badge>}
            </div>
            <div className="text-xs mt-1 text-slate-300 font-medium">
              {warningNotices[warningsCount]}
            </div>
          </div>
          <Badge className={warningsCount >= 4 ? 'bg-red-600 text-white' : 'bg-amber-500 text-slate-950 font-bold'}>
            Action Required
          </Badge>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-4 print:grid-cols-4 mb-6">
        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Team Size</CardTitle>
            <Users className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-white">{totalTeamSize} <span className="text-sm font-normal text-slate-400">Reports</span></div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Compensation (Salary)</CardTitle>
            <BadgeDollarSign className="h-4 w-4 text-emerald-400 animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-emerald-400 font-mono">${salaryVal.toLocaleString('en-US')}</div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Pending Actions</CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-amber-400">{pendingReviews} <span className="text-sm font-normal text-slate-400">Sheets waiting review</span></div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Team Performance Index (TPI)</CardTitle>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-emerald-400">
                {approvedTeamCount > 0 ? `${teamOpiAverage}%` : 'Locked'}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {approvedTeamCount > 0 ? 'Team average OPI' : 'Awaiting team approvals'}
              </span>
            </div>
            {approvedTeamCount > 0 && (
              <div className="w-full bg-white/5 h-2 rounded-full mt-3 overflow-hidden border border-white/5">
                <div 
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(16,185,129,0.5)]" 
                  style={{ width: `${Math.min(100, teamOpiAverage)}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Admin Corporate Mandates delegation panel */}
      <div className="print:hidden">
        <DelegationCenter mandates={mandates} employees={team.map((e: any) => ({ id: e.id, name: e.name }))} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left column: Direct Reports (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Reporting Team Directory Panel */}
          <Card className="glass-panel border-white/10 shadow-xl overflow-hidden mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="text-white font-bold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  Reporting Team Roster
                </span>
                <Badge variant="secondary" className="bg-primary/20 text-primary border border-primary/30 font-medium">
                  {totalTeamSize} Employees Managed
                </Badge>
              </CardTitle>
              <CardDescription className="text-slate-400">
                Detailed listing of your reporting employees, including system IDs and official communications.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email Address</TableHead>
                      <TableHead className="text-right">Active Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {team.map((emp: any) => (
                      <TableRow key={emp.id} className="hover:bg-white/5 transition-colors">
                        <TableCell className="font-mono text-xs text-primary font-bold">{emp.id}</TableCell>
                        <TableCell className="font-semibold text-white">{emp.name}</TableCell>
                        <TableCell className="text-slate-300">{emp.email}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className={
                            emp.goalSheets[0]?.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                            emp.goalSheets[0]?.status === 'SUBMITTED' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'text-slate-400 border-white/10'
                          }>
                            {emp.goalSheets[0]?.status || 'NOT SUBMITTED'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {team.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-6 text-slate-500">
                          No reporting employees mapped to your leader desk.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

        {team.map((employee: any) => {
          const sheet = employee.goalSheets[0]
          
          return (
            <Card key={employee.id} className="overflow-hidden glass-panel border-white/10 shadow-xl mb-6">
              <div className="bg-white/5 border-b border-white/10 px-6 py-5 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-lg text-white">{employee.name}</h3>
                  <p className="text-sm text-slate-400">{employee.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={sheet?.status === 'APPROVED' ? 'default' : 'outline'} className={sheet?.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'text-slate-400 border-white/10'}>
                    {sheet?.status || 'NO SHEET'}
                  </Badge>
                  
                  {sheet?.status === 'SUBMITTED' && (
                    <div className="flex gap-2">
                      <form action={async () => {
                        'use server'
                        await approveGoalSheet(sheet.id)
                      }}>
                        <Button size="sm" type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-md shadow-emerald-950/40">
                          <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
                        </Button>
                      </form>
                      <form action={async () => {
                        'use server'
                        await returnGoalSheet(sheet.id)
                      }}>
                        <Button size="sm" variant="outline" type="submit" className="text-red-400 border-red-500/20 bg-red-950/20 hover:bg-red-900/30 font-medium">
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
                    {sheet.goals.map((goal: any) => (
                      <div key={goal.id} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 border-b border-white/5">
                        <div className="md:col-span-4">
                          <h4 className="font-semibold text-white">{goal.title}</h4>
                          <p className="text-sm text-slate-400 line-clamp-2 mt-1">{goal.description}</p>
                          <div className="mt-3 flex gap-2">
                            <Badge variant="secondary" className="text-xs bg-white/10 text-slate-300 hover:bg-white/15">{goal.thrustArea}</Badge>
                            <Badge variant="outline" className="text-xs border-white/10 text-slate-400">W: {goal.weightage}%</Badge>
                          </div>
                        </div>
                        
                        <div className="md:col-span-8 bg-white/5 rounded-xl p-5 border border-white/10">
                          <div className="flex justify-between items-center mb-3">
                            <div className="text-sm font-semibold text-slate-300">Target: {goal.target} {goal.uomType}</div>
                          </div>
                          
                          {sheet.status === 'APPROVED' ? (
                            <div className="space-y-3">
                              {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                                const checkIn = goal.checkIns.find((c: any) => c.quarter === q)
                                if (!checkIn) return null
                                
                                return (
                                  <div key={q} className="flex flex-wrap items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10 text-sm gap-2">
                                    <div className="flex items-center gap-3">
                                      <span className="font-bold w-6 text-slate-300">{q}</span>
                                      <Badge variant={checkIn.status === 'COMPLETED' ? 'default' : 'secondary'} className={checkIn.status === 'COMPLETED' ? 'bg-primary/20 text-primary border-primary/30 text-xs' : 'bg-white/5 text-slate-300 border-white/10 text-xs'}>
                                        {checkIn.status.replace('_', ' ')}
                                      </Badge>
                                    </div>
                                    <div className="flex-1 min-w-[120px] ml-4 text-slate-300">
                                      Actual: <span className="font-bold text-white">{checkIn.actualAchievement}</span>
                                    </div>
                                    
                                    <div className="w-full sm:w-auto mt-2 sm:mt-0 flex gap-2 items-center">
                                      {checkIn.managerComment ? (
                                        <div className="flex-1 bg-blue-950/30 text-blue-300 p-2.5 rounded-lg text-xs border border-blue-500/20">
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
                                <div className="text-sm text-slate-400 italic">No updates logged by employee yet.</div>
                              )}
                            </div>
                          ) : sheet.status === 'SUBMITTED' ? (
                            <InlineGoalEditor 
                              goalId={goal.id} 
                              initialTarget={goal.target} 
                              initialWeightage={goal.weightage}
                              uomType={goal.uomType}
                            />
                          ) : (
                            <div className="text-sm text-slate-400 italic">Quarterly check-ins will be available once the sheet is approved.</div>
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

        {/* Global Company Directory */}
        <Card className="glass-panel border-white/10 shadow-xl mt-8">
          <CardHeader>
            <CardTitle className="text-white font-bold">Company Appraisal Roster (Global Directory)</CardTitle>
            <CardDescription className="text-slate-400">View all registered organizational employees and reporting status.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5 max-h-[300px] overflow-y-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-950/80 backdrop-blur-md z-10 border-b border-white/10">
                  <tr>
                    <th className="p-3 text-slate-300 font-semibold">Employee Name</th>
                    <th className="p-3 text-slate-300 font-semibold">Corporate Email</th>
                    <th className="p-3 text-slate-300 font-semibold">Reporting Manager</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {allEmployees.map((emp: any) => (
                    <tr key={emp.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-semibold text-white">{emp.name}</td>
                      <td className="p-3 text-slate-300">{emp.email}</td>
                      <td className="p-3 text-slate-400">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xxs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                          {emp.manager?.name || 'N/A'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

    {/* Right column: Manager Sidebar Analytics (4 cols) */}
    <div className="lg:col-span-4 space-y-6 print:hidden">
      {/* Appraisal Status Metrics */}
      <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all duration-500" />
        <CardHeader>
          <CardTitle className="text-white font-bold">Team Sheet Status</CardTitle>
          <CardDescription className="text-slate-400">Appraisal statuses of direct reports.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Approved & Locked</span>
              <span className="font-bold text-emerald-400">{approvedCount} Employees</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${totalTeamSize > 0 ? (approvedCount/totalTeamSize)*100 : 0}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Waiting Review</span>
              <span className="font-bold text-amber-400">{pendingReviews} Employees</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500" style={{ width: `${totalTeamSize > 0 ? (pendingReviews/totalTeamSize)*100 : 0}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">In Draft / Not Started</span>
              <span className="font-bold text-slate-400">{(totalTeamSize - approvedCount - pendingReviews)} Employees</span>
            </div>
                <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-white/10" style={{ width: `${totalTeamSize > 0 ? ((totalTeamSize - approvedCount - pendingReviews)/totalTeamSize)*100 : 0}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Review Guidelines Feed */}
      <Card className="glass-panel border-white/10 shadow-xl">
        <CardHeader>
          <CardTitle className="text-white font-bold">Appraisal Policy Guide</CardTitle>
          <CardDescription className="text-slate-400">Key instructions for manager validations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="text-xs space-y-3 text-slate-300 list-disc pl-4">
            <li>Ensure total goal weightage adds up to exactly <span className="text-emerald-400 font-bold">100%</span>.</li>
            <li>Direct reports are capped at a maximum of <span className="text-white font-bold">8 distinct KPIs</span>.</li>
            <li>Review and append executive validation comments to each logged quarterly achievement update.</li>
            <li>Pushed shared organizational goals are mandatory and pre-loaded automatically.</li>
          </ul>
        </CardContent>
      </Card>

      {/* Direct Reports Admin Alerts & Reminders */}
      <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden">
        <CardHeader>
          <CardTitle className="text-white font-bold flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            🔔 Executive Admin Alerts & Directives
          </CardTitle>
          <CardDescription className="text-slate-400 text-xxs">
            Real-time tracking of Admin actions, messages, and directives for your direct reports.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {adminActions.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-xs">
              No recent Admin action logs recorded.
            </div>
          ) : (
            <div className="space-y-3">
              {adminActions.map((action: any) => (
                <div key={action.id} className="p-3 bg-white/5 border border-white/5 rounded-lg space-y-1">
                  <div className="flex justify-between items-center text-xxs">
                    <Badge variant="outline" className={
                      action.type === 'WARNING' ? 'bg-red-500/15 text-red-400 border-red-500/25' :
                      action.type === 'SALARY' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' : 'bg-primary/15 text-primary border-primary/25'
                    }>
                      {action.type} ALERT
                    </Badge>
                    <span className="text-slate-500">{new Date(action.createdAt).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-slate-200 font-medium leading-relaxed">
                    {action.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  </div>
      </>
      )}
    </div>
  )
}
