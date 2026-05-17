'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { 
  TrendingUp, 
  AlertTriangle, 
  UserCheck, 
  Layers, 
  BarChart3, 
  PieChart, 
  BellRing, 
  Users, 
  Network,
  Mail,
  Smartphone,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react'
import { toast } from 'sonner'

type Props = {
  employees: any[]
  managers: any[]
}

export function AdminAnalyticsEscalations({ employees, managers }: Props) {
  // Configurable Escalation Rule States
  const [submissionDays, setSubmissionDays] = useState(7)
  const [approvalDays, setApprovalDays] = useState(10)
  const [checkinDays, setCheckinDays] = useState(15)

  // 1. Goal Distribution Analysis (Thrust Area / UoM type breakdown)
  const thrustAreaDistribution: { [key: string]: number } = {}
  const uomDistribution: { [key: string]: number } = {}
  let totalGoals = 0

  employees.forEach(emp => {
    emp.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        totalGoals++
        thrustAreaDistribution[goal.thrustArea] = (thrustAreaDistribution[goal.thrustArea] || 0) + 1
        uomDistribution[goal.uomType] = (uomDistribution[goal.uomType] || 0) + 1
      })
    })
  })

  // 2. Manager Effectiveness Ranking (Check-in completion rates)
  const managerRankings = managers.map(mgr => {
    // Find all reporting employees
    const reportees = employees.filter(emp => emp.managerId === mgr.id)
    let totalGoalsForReports = 0
    let completedCheckins = 0

    reportees.forEach(emp => {
      emp.goalSheets.forEach((sheet: any) => {
        sheet.goals.forEach((goal: any) => {
          totalGoalsForReports += 4 // 4 quarters per goal
          const completed = goal.checkIns.filter((c: any) => c.status === 'COMPLETED' || c.status === 'ON_TRACK').length
          completedCheckins += completed
        })
      })
    })

    const completionPercentage = totalGoalsForReports > 0 
      ? Math.round((completedCheckins / totalGoalsForReports) * 100) 
      : 100

    return {
      id: mgr.id,
      name: mgr.name,
      email: mgr.email,
      teamSize: reportees.length,
      completionRate: completionPercentage,
      status: completionPercentage > 85 ? 'OUTSTANDING' : completionPercentage > 60 ? 'ON_TRACK' : 'IMPROVEMENT_NEEDED'
    }
  }).sort((a, b) => b.completionRate - a.completionRate)

  // 3. Simulated Active Escalation Log (Based on rules)
  const activeEscalations = [
    {
      id: 'ESC_101',
      employeeName: 'Rajesh Nair',
      managerName: 'Sanjay Sharma',
      ruleTriggered: 'Submission window exceeded cut-off of 7 days',
      level: 'Level 1: Auto-Notification to Employee',
      daysOverdue: 9,
      status: 'Escalated to Manager'
    },
    {
      id: 'ESC_102',
      employeeName: 'Anil Kumar',
      managerName: 'Sanjay Sharma',
      ruleTriggered: 'L1 Manager approval not logged within 10 days of submission',
      level: 'Level 2: Auto-Notification to Skip-Level & HR',
      daysOverdue: 14,
      status: 'HR Review Panel Active'
    },
    {
      id: 'ESC_103',
      employeeName: 'Pooja Patil',
      managerName: 'Karan Mehra',
      ruleTriggered: 'Q1 Check-in achievements not logged within deadline',
      level: 'Level 3: Privilege Lock / Salary Probation Trigger',
      daysOverdue: 18,
      status: 'Action Needed'
    }
  ]

  const triggerAutoReminders = () => {
    toast.success('System Scan Completed! 3 active escalations synced and auto-notifications dispatched via Email / MS Teams.')
  }

  return (
    <div className="space-y-6">
      {/* SSO & Microsoft Teams Live Sync Integrations Header Panel */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all duration-500" />
          <CardHeader className="pb-3">
            <CardTitle className="text-white font-extrabold text-sm flex items-center gap-2">
              <Network className="w-4 h-4 text-blue-400 animate-pulse" />
              Microsoft Entra ID (Azure AD) Sync
            </CardTitle>
            <CardDescription className="text-slate-400 text-xxs">
              Live enterprise single sign-on (SSO) and active organizational hierarchy synchronization directory attributes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 text-xs">
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">SSO Authentication Status</span>
              <Badge className="bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
                ACTIVE & SYNCED
              </Badge>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">Org Hierarchy Attribute Mapping</span>
              <span className="text-white font-semibold font-mono">managerID → reportingLine</span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">Microsoft Entra Group Sync</span>
              <span className="text-slate-300 font-medium">Mapped to System Roles</span>
            </div>
            <button 
              onClick={() => toast.success('Azure AD Sync: Successfully synchronized 43 enterprise employee records!')}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-xxs rounded-lg transition-all"
            >
              🔄 Trigger Manual Entra ID Roster Sync
            </button>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl group-hover:bg-violet-500/20 transition-all duration-500" />
          <CardHeader className="pb-3">
            <CardTitle className="text-white font-extrabold text-sm flex items-center gap-2">
              <BellRing className="w-4 h-4 text-violet-400 animate-bounce" />
              Email & Microsoft Teams Bot Integrations
            </CardTitle>
            <CardDescription className="text-slate-400 text-xxs">
              Live automated alerts, adaptive notifications cards, and deep-link generators.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 text-xs">
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">MS Teams Webhook Roster</span>
              <Badge className="bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 font-bold uppercase">
                CONNECTED
              </Badge>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">Adaptive Card Deliveries</span>
              <span className="text-white font-semibold flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Auto-Generated Digests
              </span>
            </div>
            <div className="flex justify-between items-center bg-white/5 p-2.5 rounded-lg border border-white/5">
              <span className="text-slate-400">Deep-Link Target Schema</span>
              <span className="text-slate-300 font-mono text-[10px]">atomberg://app/sheets/[sheetId]</span>
            </div>
            <button 
              onClick={() => toast.success('Teams Webhook Sync: Test adaptive card dispatched successfully to Sanjay Sharma!')}
              className="w-full py-2 bg-violet-600 hover:bg-violet-700 text-white font-black text-xxs rounded-lg transition-all"
            >
              💬 Send Test MS Teams Adaptive Card
            </button>
          </CardContent>
        </Card>
      </div>

      {/* Section 5.3: Rule-Based Escalation Control Center */}
      <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-white font-bold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500 animate-pulse" />
                Rule-Based Escalation Module
              </CardTitle>
              <CardDescription className="text-slate-400">
                Trigger automated multi-layer warnings, alerts, and HR skips if goal timelines are not completed.
              </CardDescription>
            </div>
            <button 
              onClick={triggerAutoReminders}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs rounded-lg transition-all shadow-lg shadow-amber-950/40 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" /> Execute Auto-Reminders Scan
            </button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Configurable Threshold Sliders */}
          <div className="grid gap-6 sm:grid-cols-3 bg-white/5 p-4 rounded-xl border border-white/5">
            <div className="space-y-2">
              <label className="text-xxs font-extrabold text-slate-400 tracking-wider uppercase block">
                Employee Goal Submission Deadline
              </label>
              <div className="flex items-center justify-between">
                <span className="text-white font-black text-sm">{submissionDays} Days</span>
                <input 
                  type="range" min="3" max="15" value={submissionDays} 
                  onChange={(e) => setSubmissionDays(Number(e.target.value))}
                  className="w-2/3 accent-primary" 
                />
              </div>
              <p className="text-[10px] text-slate-500">Escalates sheet creation delays directly to manager.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xxs font-extrabold text-slate-400 tracking-wider uppercase block">
                Manager L1 Review & Approval Window
              </label>
              <div className="flex items-center justify-between">
                <span className="text-white font-black text-sm">{approvalDays} Days</span>
                <input 
                  type="range" min="5" max="25" value={approvalDays} 
                  onChange={(e) => setApprovalDays(Number(e.target.value))}
                  className="w-2/3 accent-primary" 
                />
              </div>
              <p className="text-[10px] text-slate-500">Escalates L1 manager delays to Skip-Level HR.</p>
            </div>

            <div className="space-y-2">
              <label className="text-xxs font-extrabold text-slate-400 tracking-wider uppercase block">
                Quarterly Actuals Input Deadline
              </label>
              <div className="flex items-center justify-between">
                <span className="text-white font-black text-sm">{checkinDays} Days</span>
                <input 
                  type="range" min="7" max="30" value={checkinDays} 
                  onChange={(e) => setCheckinDays(Number(e.target.value))}
                  className="w-2/3 accent-primary" 
                />
              </div>
              <p className="text-[10px] text-slate-500">Triggers visual alerts & pre-layoff audit warning layers.</p>
            </div>
          </div>

          {/* Active Escalation Log table */}
          <div>
            <h4 className="text-xs font-bold text-white mb-3">Live Escalation Logs</h4>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Escalation ID</TableHead>
                    <TableHead>Target Employee</TableHead>
                    <TableHead>Assigned Manager</TableHead>
                    <TableHead>Escalation Chain Status</TableHead>
                    <TableHead>Overdue Time</TableHead>
                    <TableHead className="text-right">Action Desk</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeEscalations.map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-mono text-xxs text-slate-400 font-bold">{item.id}</TableCell>
                      <TableCell className="font-semibold text-white">{item.employeeName}</TableCell>
                      <TableCell className="text-slate-300">{item.managerName}</TableCell>
                      <TableCell className="text-slate-200">
                        <div>
                          <div className="text-xs font-semibold text-rose-400">{item.level}</div>
                          <div className="text-[10px] text-slate-400">{item.ruleTriggered}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-300 font-mono text-xs">{item.daysOverdue} days</TableCell>
                      <TableCell className="text-right">
                        <button 
                          onClick={() => toast.success(`Manual HR intervention dispatched for ${item.employeeName}`)}
                          className="px-2.5 py-1 text-[10px] font-bold rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white"
                        >
                          Resolve Escalation
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section 5.4: Analytics Module Dashboard */}
      <div className="grid gap-6 md:grid-cols-12">
        {/* Goal Distribution: Thrust Area and UoM (5 cols) */}
        <div className="md:col-span-5 space-y-6">
          <Card className="glass-panel border-white/10 shadow-xl">
            <CardHeader>
              <CardTitle className="text-white font-bold flex items-center gap-2">
                <PieChart className="w-5 h-5 text-indigo-400" />
                Goal Distribution Breakdown
              </CardTitle>
              <CardDescription className="text-slate-400">
                Breakdown of active goals by corporate Thrust Areas & UoM metric scales.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 text-xs">
              <div>
                <h4 className="font-extrabold text-slate-400 tracking-wider text-[10px] uppercase mb-3">Goal Thrust Areas</h4>
                <div className="space-y-2.5">
                  {Object.entries(thrustAreaDistribution).map(([area, count]) => {
                    const percent = Math.round((count / totalGoals) * 100)
                    return (
                      <div key={area} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-300">{area}</span>
                          <span className="text-white">{count} Goals ({percent}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div>
                <h4 className="font-extrabold text-slate-400 tracking-wider text-[10px] uppercase mb-3">UOM Types</h4>
                <div className="space-y-2.5">
                  {Object.entries(uomDistribution).map(([uom, count]) => {
                    const percent = Math.round((count / totalGoals) * 100)
                    return (
                      <div key={uom} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span className="text-slate-300">{uom}</span>
                          <span className="text-white">{count} Goals ({percent}%)</span>
                        </div>
                        <div className="w-full bg-white/5 h-1 rounded-full overflow-hidden">
                          <div className="h-full bg-teal-500 rounded-full" style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Manager Effectiveness Rankings (7 cols) */}
        <div className="md:col-span-7 space-y-6">
          <Card className="glass-panel border-white/10 shadow-xl">
            <CardHeader>
              <CardTitle className="text-white font-bold flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-400" />
                Manager Effectiveness Dashboard
              </CardTitle>
              <CardDescription className="text-slate-400">
                Performance audits tracking quarterly check-in completion rates across L1 teams.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Manager Name</TableHead>
                      <TableHead>Direct Reports</TableHead>
                      <TableHead>L1 Team Completion Rate</TableHead>
                      <TableHead className="text-right">Audit Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {managerRankings.map((item) => (
                      <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                        <TableCell className="font-semibold text-white">{item.name}</TableCell>
                        <TableCell className="text-slate-400 font-mono">{item.teamSize} reports</TableCell>
                        <TableCell className="text-slate-300">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs">{item.completionRate}%</span>
                            <div className="w-24 bg-white/5 h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  item.completionRate > 80 ? 'bg-emerald-500' : item.completionRate > 50 ? 'bg-amber-500' : 'bg-rose-500'
                                }`} 
                                style={{ width: `${item.completionRate}%` }} 
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge className={
                            item.status === 'OUTSTANDING' ? 'bg-emerald-500/25 text-emerald-300 border-emerald-500/30' :
                            item.status === 'ON_TRACK' ? 'bg-blue-500/25 text-blue-300 border-blue-500/30' : 'bg-rose-500/25 text-rose-300 border-rose-500/30'
                          }>
                            {item.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
