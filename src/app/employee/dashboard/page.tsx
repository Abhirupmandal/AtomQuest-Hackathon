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
import { PrintButton } from '@/components/employee/PrintButton'
import { SettingsPanel } from '@/components/profile/SettingsPanel'
import { CorporateChatPanel } from '@/components/chat/CorporateChatPanel'
import { GoalWeightageEditor } from '@/components/employee/GoalWeightageEditor'

export default async function EmployeeDashboard(props: { searchParams: Promise<any> }) {
  const params = await props.searchParams
  const activeTab = params.tab || 'dashboard'
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') redirect('/')

  const { redisCache } = require('@/lib/cache')
  const sheet = await redisCache.getOrFetch(`dashboard_employee_${user.id}`, async () => {
    return await prisma.goalSheet.findFirst({
      where: { employeeId: user.id, cycle: '2026-H1' },
      include: { goals: { include: { checkIns: true } } }
    })
  }, 30000)

  const rawGoals = sheet?.goals || []
  const goals = [...rawGoals].sort((a, b) => b.weightage - a.weightage)
  const totalWeightage = goals.reduce((sum: number, g: any) => sum + g.weightage, 0)
  const isDraft = !sheet || sheet.status === 'DRAFT' || sheet.status === 'RETURNED'
  const isApproved = sheet?.status === 'APPROVED' || sheet?.status === 'LOCKED'

  // Calculate Overall Performance Index (OPI) - Capstone Metric
  let totalWeightedProgress = 0
  goals.forEach((goal: any) => {
    if (isApproved && goal.checkIns && goal.checkIns.length > 0) {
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
        // Cap progress at 150% for weighted OPI, min 0%
        const cappedProgress = Math.max(0, Math.min(150, progress))
        totalWeightedProgress += cappedProgress * (goal.weightage / 100)
      }
    }
  })
  const OPI = Math.round(totalWeightedProgress)

  // Calculate Thrust Area Allocations dynamically
  const thrustAllocation: Record<string, number> = {}
  goals.forEach((g: any) => {
    thrustAllocation[g.thrustArea] = (thrustAllocation[g.thrustArea] || 0) + g.weightage
  })

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id }
  })
  const warningsCount = dbUser?.warnings || 0
  const salaryVal = dbUser?.salary || 75000

  // Helper for quarterly window status (Phase 2.3)
  function getQuarterStatus(quarter: string) {
    const now = new Date()
    const currentMonth = now.getMonth() // 0 = Jan, 1 = Feb, ..., 11 = Dec
    if (quarter === 'Q1') {
      const isLocked = currentMonth === 4 || currentMonth === 5 // Locked in May/June
      return { isLocked, opens: 'July' }
    } else if (quarter === 'Q2') {
      const isLocked = currentMonth >= 4 && currentMonth <= 8 // Locked in May to Sept
      return { isLocked, opens: 'October' }
    } else if (quarter === 'Q3') {
      const isLocked = currentMonth >= 4 && currentMonth <= 11 // Locked in May to Dec
      return { isLocked, opens: 'January' }
    } else {
      const isLocked = currentMonth >= 4 || currentMonth <= 1 // Locked in May to Feb
      return { isLocked, opens: 'March / April' }
    }
  }

  // Custom warning description mapping
  const warningNotices = [
    '',
    'Level 1: Verbal notice filed on performance tracking desk.',
    'Level 2: Correction review scheduled with your Reporting Manager.',
    'Level 3: Appraisal cycle rewards frozen pending audit validation.',
    'Level 4: Critical 30-day pre-layoff performance correction program active.',
    'Level 5: Layoff protocol initiated by Executive Board. Term in progress.'
  ]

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
          <h2 className="text-3xl font-bold tracking-tight text-gradient">Employee Appraisal Workspace</h2>
          <p className="text-muted-foreground mt-1">Manage your goals, analyze target distributions, and track real-time achievements.</p>
        </div>
        <div className="flex items-center gap-4 print:hidden">
          <PrintButton />
          <Badge variant={isApproved ? 'default' : 'secondary'} className={`px-3 py-1 text-sm ${isApproved ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-slate-500/20 text-slate-300 border-slate-500/30'}`}>
            Status: {sheet?.status || 'NOT STARTED'}
          </Badge>
          {isDraft && (
            <GoalForm />
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-6 border-b border-white/10 pb-2 print:hidden">
        <a 
          href="/employee/dashboard" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'dashboard' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          🎯 Goal Setting & Check-ins
        </a>
        <a 
          href="/employee/dashboard?tab=chat" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'chat' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          💬 Chat & Doubts
        </a>
        <a 
          href="/employee/dashboard?tab=settings" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'settings' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          ⚙️ Profile & Activity Heatmap
        </a>
      </div>

      {activeTab === 'settings' ? (
        <SettingsPanel user={{ name: user.name, email: user.email, role: 'EMPLOYEE' }} />
      ) : activeTab === 'chat' ? (
        <CorporateChatPanel currentUser={{ id: user.id, name: user.name, role: 'EMPLOYEE' }} />
      ) : (
        <>

      {/* Executive Warnings Banner */}
      {warningsCount > 0 && (
        <div className={`p-4 border rounded-xl flex items-center justify-between gap-4 animate-pulse print:hidden ${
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

      <div className="grid gap-4 md:grid-cols-4 print:grid-cols-4">
        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Total KPIs</CardTitle>
            <Target className="h-4 w-4 text-slate-400 animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-white">{goals.length} <span className="text-sm font-normal text-slate-400">/ 8 max</span></div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-slate-500/10 rounded-full blur-2xl group-hover:bg-slate-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Compensation (Salary)</CardTitle>
            <span className="text-emerald-400 font-bold text-xs">$ Salary</span>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-emerald-400 font-mono">
              ${salaryVal.toLocaleString('en-US')}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Total Weightage</CardTitle>
            <AlertCircle className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-extrabold ${totalWeightage !== 100 && isDraft ? 'text-amber-400 animate-pulse' : 'text-emerald-400'}`}>
              {totalWeightage}% <span className="text-sm font-normal text-slate-400">/ 100% req</span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Performance Index (OPI)</CardTitle>
            <div className="h-2 w-2 rounded-full bg-blue-400 animate-ping" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-blue-400">
                {isApproved ? `${OPI}%` : 'Locked'}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                {isApproved ? 'Weighted average achievement' : 'Awaiting approval'}
              </span>
            </div>
            {isApproved && (
              <div className="w-full bg-white/5 h-2 rounded-full mt-3 overflow-hidden border border-white/5">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
                  style={{ width: `${Math.min(100, OPI)}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left column: Goals List (8 cols) */}
        <div className="lg:col-span-8 space-y-6">

          {/* Core Appraisal Priority Directive Highlight */}
          {goals.length > 0 && (
            <Card className="glass-panel border-amber-500/20 shadow-xl relative overflow-hidden group shadow-amber-950/20">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl group-hover:bg-amber-500/10 transition-all duration-500" />
              <CardHeader className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-4 flex flex-row items-center justify-between">
                <div>
                  <Badge className="bg-amber-500 text-slate-950 font-extrabold text-xxs tracking-wider px-2 py-0.5 animate-pulse">
                    ⭐ PRIMARY APPRAISAL DIRECTIVE
                  </Badge>
                  <CardDescription className="text-amber-400/80 text-xxs font-medium mt-1">
                    Thrust Area: {goals[0].thrustArea}
                  </CardDescription>
                </div>
                <Badge className="bg-slate-950 text-amber-400 border border-amber-500/20 font-bold px-3 py-1 text-xs">
                  Weightage: {goals[0].weightage}%
                </Badge>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {goals[0].title}
                    {goals[0].sharedGoalId && (
                      <Badge variant="outline" className={
                        goals[0].sharedGoalId.startsWith('DELEGATED_') 
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' 
                          : 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                      }>
                        {goals[0].sharedGoalId.startsWith('DELEGATED_') ? 'Delegated Mandate' : 'Corporate Goal'}
                      </Badge>
                    )}
                  </h3>
                  <p className="text-sm text-slate-300 mt-2">{goals[0].description}</p>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between text-xs pt-4 border-t border-white/5">
                  <div className="flex gap-6">
                    <div>
                      <span className="text-slate-400">Target Value</span>
                      <div className="text-white font-bold text-sm mt-0.5">{goals[0].target} ({goals[0].uomType})</div>
                    </div>
                    {isApproved && (
                      <div>
                        <span className="text-slate-400">Current Progress</span>
                        <div className="text-emerald-400 font-extrabold text-sm mt-0.5">
                          {goals[0].checkIns && goals[0].checkIns.length > 0
                            ? goals[0].checkIns[goals[0].checkIns.length - 1].actualAchievement !== null
                              ? (() => {
                                  const latest = goals[0].checkIns[goals[0].checkIns.length - 1]
                                  const uom = goals[0].uomType.toUpperCase()
                                  if (uom === 'MIN' || uom === 'NUMERIC' || uom === 'PERCENT') {
                                    return ((latest.actualAchievement / goals[0].target) * 100).toFixed(0) + '%'
                                  } else if (uom === 'MAX') {
                                    return ((goals[0].target / latest.actualAchievement) * 100).toFixed(0) + '%'
                                  } else if (uom === 'TIMELINE') {
                                    return ((goals[0].target / latest.actualAchievement) * 100).toFixed(0) + '%'
                                  } else if (uom === 'ZERO') {
                                    return latest.actualAchievement === 0 ? '100% (Completed)' : '0% (Pending)'
                                  }
                                  return '0%'
                                })()
                              : '0%'
                            : '0%'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

      <Card className="glass-panel border-white/10 shadow-xl">
        <CardHeader>
          <CardTitle className="text-white font-bold">Appraisal Performance KPIs</CardTitle>
          <CardDescription className="text-slate-400">
            {isDraft ? 'Draft your goals below. Ensure total weightage is exactly 100% before submitting.' : 'Your goals have been submitted for review.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <div className="text-center py-12 text-slate-400 border-2 border-dashed border-white/10 rounded-lg">
              No goals added yet. Click "Add Goal" to get started.
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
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
                  {goals.map((goal: any) => {
                    // Calculate progress score if approved
                    let scoreDisplay = '-'
                    if (isApproved && goal.checkIns.length > 0) {
                      const latestCheckIn = goal.checkIns[goal.checkIns.length - 1]
                      if (latestCheckIn.actualAchievement !== null) {
                        const uom = goal.uomType.toUpperCase()
                        let progress = 0
                        if (uom === 'MIN' || uom === 'NUMERIC' || uom === 'PERCENT') {
                          progress = (latestCheckIn.actualAchievement / goal.target) * 100
                        } else if (uom === 'MAX') {
                          progress = (goal.target / latestCheckIn.actualAchievement) * 100
                        } else if (uom === 'TIMELINE') {
                          progress = (goal.target / latestCheckIn.actualAchievement) * 100
                        } else if (uom === 'ZERO') {
                          progress = latestCheckIn.actualAchievement === 0 ? 100 : 0
                        }
                        scoreDisplay = progress.toFixed(0) + '%'
                      }
                    }

                    return (
                      <TableRow key={goal.id}>
                        <TableCell className="font-semibold text-white">{goal.thrustArea}</TableCell>
                        <TableCell className="text-slate-300">{goal.title}</TableCell>
                        <TableCell className="text-slate-400">{goal.uomType}</TableCell>
                        <TableCell className="text-right text-slate-300 font-medium">{goal.target}</TableCell>
                        <TableCell className="text-right text-slate-300 font-medium">{goal.weightage}%</TableCell>
                        {isApproved && (
                          <TableCell className="text-right font-extrabold text-blue-400">
                            {scoreDisplay}
                          </TableCell>
                        )}
                        {isDraft && (
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <GoalWeightageEditor goal={goal} />
                              <form action={async () => {
                                'use server'
                                await deleteGoal(goal.id)
                              }}>
                                <Button variant="ghost" size="icon" type="submit" className="text-red-500 hover:text-red-700">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </form>
                            </div>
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
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-primary/45"
                >
                  Submit for Approval
                </Button>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>

    {/* Right column: Analytics (4 cols) */}
    <div className="lg:col-span-4 space-y-6 print:hidden">
      {/* Thrust Area Breakdown Chart */}
      <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all duration-500" />
        <CardHeader>
          <CardTitle className="text-white font-bold">Thrust Area Breakdown</CardTitle>
          <CardDescription className="text-slate-400">Distribution of goal weightages across business categories.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {goals.length === 0 ? (
            <div className="text-center py-6 text-slate-500 text-sm">
              No categories mapped yet.
            </div>
          ) : (
            Object.entries(thrustAllocation).map(([area, w]) => (
              <div key={area} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-slate-300">{area}</span>
                  <span className="font-bold text-primary">{w}%</span>
                </div>
                <div className="w-full bg-white/5 h-2.5 rounded-full overflow-hidden border border-white/5">
                  <div 
                    className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-primary to-indigo-500 shadow-[0_0_8px_rgba(var(--primary-rgb),0.4)]"
                    style={{ width: `${w}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Real-time appraisal activity log feed */}
      <Card className="glass-panel border-white/10 shadow-xl">
        <CardHeader>
          <CardTitle className="text-white font-bold">Appraisal Activity Log</CardTitle>
          <CardDescription className="text-slate-400">Live operational events tracked for 2026-H1.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative border-l border-white/10 pl-4 space-y-4">

            <div className="relative">
              <span className="absolute -left-[21px] mt-1 h-2.5 w-2.5 rounded-full bg-blue-500 ring-4 ring-blue-500/20" />
              <div className="text-xs text-slate-400">5 Mins Ago</div>
              <p className="text-sm text-slate-300 mt-0.5">
                <span className="font-bold text-white">Xander Noctis Rothschild</span> completed appraisal review
              </p>
            </div>
            <div className="relative">
              <span className="absolute -left-[21px] mt-1 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-indigo-500/20" />
              <div className="text-xs text-slate-400">1 Hour Ago</div>
              <p className="text-sm text-slate-300 mt-0.5">
                <span className="font-bold text-white">Arthur Russell</span> pushed organization shared safety targets
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>

      {/* Quarterly check-ins section (only if approved) */}
      {isApproved && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold">Quarterly Achievements</CardTitle>
            <CardDescription className="text-slate-400">Update your actual achievements at the end of each quarter.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {goals.map((goal: any) => (
              <div key={goal.id} className="p-5 border border-white/10 rounded-xl bg-white/5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                  <div>
                    <h4 className="font-bold text-white text-lg">{goal.title}</h4>
                    <p className="text-sm text-slate-400 mt-1">Target: {goal.target} {goal.uomType}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                      const qStat = getQuarterStatus(q)
                      return (
                        <QuarterlyUpdateForm 
                          key={q} 
                          goalId={goal.id} 
                          quarter={q} 
                          disabled={qStat.isLocked} 
                          opens={qStat.opens}
                        />
                      )
                    })}
                  </div>
                </div>
                
                {goal.checkIns.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-4">
                    {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                      const checkIn = goal.checkIns.find((c: any) => c.quarter === q)
                      if (!checkIn) return null
                      return (
                        <div key={q} className="text-sm bg-white/5 p-4 rounded-xl border border-white/10">
                          <div className="font-bold text-white">{q} Update</div>
                          <div className="text-slate-300 mt-2 flex justify-between">
                            <span>Status:</span> <Badge variant="outline" className="text-xs border-white/10 text-slate-300">{checkIn.status}</Badge>
                          </div>
                          <div className="text-slate-300 mt-1 flex justify-between">
                            <span>Actual:</span> <span className="font-extrabold text-white">{checkIn.actualAchievement}</span>
                          </div>
                          {checkIn.managerComment && (
                            <div className="mt-3 pt-3 border-t border-white/10 text-xs italic text-blue-300">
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
      </>
      )}
    </div>
  )
}
