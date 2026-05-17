'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { 
  GitCommit, 
  Users, 
  Award, 
  BookOpen, 
  MessageSquare, 
  CheckCircle, 
  Play, 
  ArrowRight, 
  TrendingUp, 
  Search,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'

type Props = {
  employees: any[]
  managers: any[]
}

export function AdminAuditTracker({ employees, managers }: Props) {
  const [activeTab, setActiveTab] = useState<'delegation' | 'manager_tasks' | 'employee_progress' | 'judgment' | 'guidance' | 'comments'>('delegation')
  const [searchTerm, setSearchTerm] = useState('')

  // 1. Export Achievement Report as CSV (Section 4)
  const handleDownloadCSV = () => {
    const headers = [
      'Employee Name',
      'Employee Email',
      'Manager Name',
      'Salary',
      'Thrust Area',
      'Goal Title',
      'Goal Target',
      'Goal Unit',
      'Weightage',
      'Q1 Achievement',
      'Q1 Status',
      'Q2 Achievement',
      'Q2 Status',
      'Q3 Achievement',
      'Q3 Status',
      'Q4 Achievement',
      'Q4 Status',
      'OPI Score'
    ]

    const rows: any[] = []

    employees.forEach(emp => {
      const sheet = emp.goalSheets[0]
      const goalsList = sheet?.goals || []

      // Calculate simulated performance OPI
      let totalWeightedProgress = 0
      goalsList.forEach((goal: any) => {
        if (goal.checkIns && goal.checkIns.length > 0) {
          const latestCheckIn = goal.checkIns[goal.checkIns.length - 1]
          if (latestCheckIn.actualAchievement !== null) {
            let progress = 0
            if (goal.uomType === 'NUMERIC' || goal.uomType === 'PERCENT') {
              progress = (latestCheckIn.actualAchievement / goal.target) * 100
            } else if (goal.uomType === 'ZERO') {
              progress = latestCheckIn.actualAchievement === 0 ? 100 : 0
            }
            const cappedProgress = Math.max(0, Math.min(150, progress))
            totalWeightedProgress += cappedProgress * (goal.weightage / 100)
          }
        }
      })
      const OPI = Math.round(totalWeightedProgress)

      if (goalsList.length === 0) {
        rows.push([
          emp.name,
          emp.email,
          emp.manager?.name || 'N/A',
          `$${emp.salary.toLocaleString()}`,
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          'N/A',
          '0%'
        ])
      } else {
        goalsList.forEach((goal: any) => {
          const q1 = goal.checkIns.find((c: any) => c.quarter === 'Q1')
          const q2 = goal.checkIns.find((c: any) => c.quarter === 'Q2')
          const q3 = goal.checkIns.find((c: any) => c.quarter === 'Q3')
          const q4 = goal.checkIns.find((c: any) => c.quarter === 'Q4')

          rows.push([
            emp.name,
            emp.email,
            emp.manager?.name || 'N/A',
            `$${emp.salary.toLocaleString()}`,
            goal.thrustArea,
            goal.title.replace(/,/g, ' '),
            goal.target,
            goal.uomType,
            `${goal.weightage}%`,
            q1?.actualAchievement ?? 'N/A',
            q1?.status ?? 'N/A',
            q2?.actualAchievement ?? 'N/A',
            q2?.status ?? 'N/A',
            q3?.actualAchievement ?? 'N/A',
            q3?.status ?? 'N/A',
            q4?.actualAchievement ?? 'N/A',
            q4?.status ?? 'N/A',
            `${OPI}%`
          ])
        })
      }
    })

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `Atomberg_Appraisal_Report_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 1. Task Appointment / Delegation Desk: Goals where sharedGoalId starts with "DELEGATED_"
  const delegatedGoals: any[] = []
  employees.forEach(emp => {
    emp.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        if (goal.sharedGoalId && goal.sharedGoalId.startsWith('DELEGATED_')) {
          delegatedGoals.push({
            id: goal.id,
            employeeName: emp.name,
            managerName: emp.manager?.name || 'Directorate Desk',
            title: goal.title,
            thrustArea: goal.thrustArea,
            target: goal.target,
            uom: goal.uomType,
            weightage: goal.weightage
          })
        }
      })
    })
  })

  // 2. Manager Task Completion: Goals and check-ins owned by Managers themselves
  const managerTasks: any[] = []
  managers.forEach(mgr => {
    mgr.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        const completedCheckins = goal.checkIns.filter((c: any) => c.status === 'COMPLETED').length
        managerTasks.push({
          id: goal.id,
          managerName: mgr.name,
          title: goal.title,
          target: goal.target,
          uom: goal.uomType,
          weightage: goal.weightage,
          totalCheckIns: goal.checkIns.length,
          completedCount: completedCheckins,
          checkIns: goal.checkIns
        })
      })
    })
  })

  // 3. Employee Task Progress: Check-ins made by Employees on their KPIs
  const employeeProgress: any[] = []
  employees.forEach(emp => {
    emp.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        goal.checkIns.forEach((checkIn: any) => {
          employeeProgress.push({
            id: checkIn.id,
            employeeName: emp.name,
            goalTitle: goal.title,
            quarter: checkIn.quarter,
            status: checkIn.status,
            actual: checkIn.actualAchievement,
            target: goal.target,
            uom: goal.uomType,
            date: checkIn.updatedAt
          })
        })
      })
    })
  })

  // 4. Judge the Employee: GoalSheet appraisal cycles & approval state changes
  const employeeJudgments: any[] = []
  employees.forEach(emp => {
    const sheet = emp.goalSheets[0]
    employeeJudgments.push({
      id: emp.id,
      name: emp.name,
      managerName: emp.manager?.name || 'N/A',
      status: sheet?.status || 'NOT STARTED',
      goalsCount: sheet?.goals.length || 0,
      updatedAt: sheet?.updatedAt || null
    })
  })

  // 5. Guide the Employee: Active manager check-in comments & recommendations
  const employeeGuidance: any[] = []
  employees.forEach(emp => {
    emp.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        goal.checkIns.forEach((checkIn: any) => {
          if (checkIn.managerComment) {
            employeeGuidance.push({
              id: checkIn.id,
              employeeName: emp.name,
              managerName: emp.manager?.name || 'Assigned Lead',
              goalTitle: goal.title,
              quarter: checkIn.quarter,
              comment: checkIn.managerComment,
              actual: checkIn.actualAchievement,
              target: goal.target,
              uom: goal.uomType,
              date: checkIn.updatedAt
            })
          }
        })
      })
    })
  })

  // 6. Comment on Employee: Full feed of all comments left on Employee goal sheets
  const finalComments: any[] = []
  employees.forEach(emp => {
    emp.goalSheets.forEach((sheet: any) => {
      sheet.goals.forEach((goal: any) => {
        goal.checkIns.forEach((checkIn: any) => {
          if (checkIn.managerComment) {
            finalComments.push({
              id: checkIn.id,
              employeeName: emp.name,
              managerName: emp.manager?.name || 'Review Committee',
              goalTitle: goal.title,
              quarter: checkIn.quarter,
              comment: checkIn.managerComment,
              date: checkIn.updatedAt
            })
          }
        })
      })
    })
  })

  // Calculate Completion Rates for all Quarters (Section 4 Completion Dashboard)
  const qCompletionStats = ['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
    const totalWithSheets = employees.filter(emp => emp.goalSheets && emp.goalSheets.length > 0).length
    const completed = employees.filter(emp => {
      const sheet = emp.goalSheets[0]
      if (!sheet) return false
      // Completed or On Track check-in count
      return sheet.goals.some((g: any) => 
        g.checkIns.some((c: any) => c.quarter === q && (c.status === 'COMPLETED' || c.status === 'ON_TRACK'))
      )
    }).length
    return {
      quarter: q,
      completed,
      total: totalWithSheets || 1,
      percentage: totalWithSheets > 0 ? Math.round((completed / totalWithSheets) * 100) : 0
    }
  })

  // Filter helper based on search term
  const filterList = (list: any[], keys: string[]) => {
    return list.filter(item => 
      keys.some(key => {
        const val = item[key]
        return val && val.toString().toLowerCase().includes(searchTerm.toLowerCase())
      })
    )
  }

  return (
    <div className="space-y-6">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-md">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            Live Appraisal Audit Trail
          </h3>
          <p className="text-xxs text-slate-400 mt-0.5">Track every activity, delegation, judgment, and guidance event across roles.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto items-center">
          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-4 py-2 w-full sm:w-auto justify-center text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-lg shadow-emerald-950/40"
          >
            📥 Export CSV Report
          </button>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search audit trail logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-full text-xs bg-slate-950/40 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-primary transition-all"
            />
          </div>
        </div>
      </div>

      {/* Section 4 Completion Dashboard */}
      <div className="grid gap-4 sm:grid-cols-4">
        {qCompletionStats.map((stat) => (
          <Card key={stat.quarter} className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold text-slate-300 flex justify-between items-center">
                <span>{stat.quarter} Check-In Roster</span>
                <Badge variant="outline" className="text-xxs border-white/10 text-emerald-400 bg-emerald-400/10 font-bold">
                  {stat.percentage}% Completed
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-lg font-black text-white">{stat.completed} / {stat.total} Employees</div>
              <div className="w-full bg-white/5 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500" 
                  style={{ width: `${stat.percentage}%` }}
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tab Selectors */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2 bg-slate-950/60 p-1.5 border border-white/5 rounded-xl">
        <button
          onClick={() => setActiveTab('delegation')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'delegation' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <GitCommit className="w-4 h-4 mb-1" />
          <span className="text-xxs">1. Delegation</span>
        </button>
        <button
          onClick={() => setActiveTab('manager_tasks')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'manager_tasks' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <CheckCircle className="w-4 h-4 mb-1" />
          <span className="text-xxs">2. Manager Tasks</span>
        </button>
        <button
          onClick={() => setActiveTab('employee_progress')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'employee_progress' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Play className="w-4 h-4 mb-1 animate-pulse" />
          <span className="text-xxs">3. Employee Do</span>
        </button>
        <button
          onClick={() => setActiveTab('judgment')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'judgment' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Award className="w-4 h-4 mb-1" />
          <span className="text-xxs">4. Judge Roster</span>
        </button>
        <button
          onClick={() => setActiveTab('guidance')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'guidance' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <BookOpen className="w-4 h-4 mb-1" />
          <span className="text-xxs">5. Guide Desk</span>
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          className={`flex flex-col items-center justify-center py-2.5 rounded-lg text-center transition-all border ${
            activeTab === 'comments' 
              ? 'bg-primary border-primary text-white font-bold' 
              : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <MessageSquare className="w-4 h-4 mb-1" />
          <span className="text-xxs">6. Comment Logs</span>
        </button>
      </div>

      {/* Render selected workspace */}
      {activeTab === 'delegation' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <GitCommit className="w-5 h-5 text-primary" />
              1. Task Appointments & Delegation Desk
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit how managers appoint organizational tasks directly to reporting employees.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager</TableHead>
                    <TableHead>Target Employee</TableHead>
                    <TableHead>Appointed Task Title</TableHead>
                    <TableHead>Metric Target</TableHead>
                    <TableHead className="text-right">Weightage</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(delegatedGoals, ['managerName', 'employeeName', 'title', 'thrustArea']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.managerName}</TableCell>
                      <TableCell className="text-slate-300">
                        <span className="flex items-center gap-1">
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                          {item.employeeName}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-200">
                        <div>
                          <div className="font-medium">{item.title}</div>
                          <div className="text-xxs text-slate-400">{item.thrustArea}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-300 font-mono">{item.target} {item.uom}</TableCell>
                      <TableCell className="text-right text-emerald-400 font-bold">{item.weightage}%</TableCell>
                    </TableRow>
                  ))}
                  {filterList(delegatedGoals, ['managerName', 'employeeName', 'title']).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-slate-500">No delegation logs found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'manager_tasks' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-indigo-400" />
              2. Manager Task Execution & Progress
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit how managers complete their own leadership appraisal tasks and track check-ins.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Manager Name</TableHead>
                    <TableHead>Leadership Task Title</TableHead>
                    <TableHead>Cycle Target</TableHead>
                    <TableHead>Weightage</TableHead>
                    <TableHead className="text-right">Execution Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(managerTasks, ['managerName', 'title']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.managerName}</TableCell>
                      <TableCell className="text-slate-200 font-medium">{item.title}</TableCell>
                      <TableCell className="text-slate-300 font-mono">{item.target} {item.uom}</TableCell>
                      <TableCell className="text-slate-300 font-medium">{item.weightage}%</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary" className="bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">
                          {item.completedCount} / {item.totalCheckIns} Quarters Complete
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filterList(managerTasks, ['managerName', 'title']).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-slate-500">No leadership tasks mapped.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'employee_progress' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <Play className="w-5 h-5 text-emerald-400" />
              3. Employee Task Execution (Quarterly Check-ins)
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit how employees update their achievements and do their allocated tasks.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee Name</TableHead>
                    <TableHead>Allocated Goal</TableHead>
                    <TableHead>Quarter</TableHead>
                    <TableHead>Actual Accomplished</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(employeeProgress, ['employeeName', 'goalTitle', 'quarter', 'status']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.employeeName}</TableCell>
                      <TableCell className="text-slate-200 font-medium">{item.goalTitle}</TableCell>
                      <TableCell className="text-slate-400 font-bold">{item.quarter}</TableCell>
                      <TableCell className="text-slate-300 font-mono">
                        {item.actual !== null ? `${item.actual} / ${item.target} ${item.uom}` : 'Not Uploaded'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge className={
                          item.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          item.status === 'ON_TRACK' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' : 'bg-slate-500/20 text-slate-400'
                        }>
                          {item.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filterList(employeeProgress, ['employeeName', 'goalTitle']).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-slate-500">No quarterly updates recorded.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'judgment' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              4. Appraisal Judgment & Approval Log
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit how managers judge employee performance sheets and approve/lock them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Assigned Manager</TableHead>
                    <TableHead>Mapped KPIs</TableHead>
                    <TableHead className="text-right">Manager Judgment Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(employeeJudgments, ['name', 'managerName', 'status']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.name}</TableCell>
                      <TableCell className="text-slate-300">{item.managerName}</TableCell>
                      <TableCell className="text-slate-400 font-mono">{item.goalsCount} Active KPIs</TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline" className={
                          item.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-bold' :
                          item.status === 'SUBMITTED' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 font-bold animate-pulse' : 'text-slate-400 border-white/10'
                        }>
                          {item.status === 'APPROVED' ? '⭐ Approved & Judged' :
                           item.status === 'SUBMITTED' ? '⏳ Awaiting Review' : '↩️ Revision Draft'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'guidance' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              5. Lead Feedback & Employee Guidance
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit how managers actively guide their employees with directional feedback on milestones.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee Name</TableHead>
                    <TableHead>Assigned Manager</TableHead>
                    <TableHead>KPI / Goal</TableHead>
                    <TableHead>Quarterly Update</TableHead>
                    <TableHead className="text-right">Guidance Comment Left</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(employeeGuidance, ['employeeName', 'managerName', 'goalTitle', 'comment']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.employeeName}</TableCell>
                      <TableCell className="text-slate-300">{item.managerName}</TableCell>
                      <TableCell className="text-slate-300">
                        <div>
                          <div className="font-medium text-xs text-white">{item.goalTitle}</div>
                          <div className="text-xxs text-slate-400">Actual: {item.actual} / {item.target} {item.uom}</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-400 font-bold">{item.quarter}</TableCell>
                      <TableCell className="text-right">
                        <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xxs text-blue-300 italic text-left max-w-[280px] ml-auto">
                          "{item.comment}"
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filterList(employeeGuidance, ['employeeName', 'comment']).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-6 text-slate-500">No active guidance entries logged.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'comments' && (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader>
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-teal-400" />
              6. Formal Appraisal Roster Comment Logs
            </CardTitle>
            <CardDescription className="text-slate-400">
              Audit the comprehensive historical list of manager comments logged on employee appraisal items.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Comment Originator (Manager)</TableHead>
                    <TableHead>Target Employee</TableHead>
                    <TableHead>Appraisal Scope</TableHead>
                    <TableHead className="text-right">Comment Text</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterList(finalComments, ['employeeName', 'managerName', 'comment', 'goalTitle']).map((item) => (
                    <TableRow key={item.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{item.managerName}</TableCell>
                      <TableCell className="text-slate-300">
                        <span className="flex items-center gap-1">
                          <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                          {item.employeeName}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-400">
                        <span className="text-xxs bg-white/5 border border-white/10 px-2 py-0.5 rounded text-slate-300">
                          {item.goalTitle} ({item.quarter})
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="p-2 bg-slate-900 border border-white/10 rounded-lg text-xxs text-slate-300 italic text-left max-w-[280px] ml-auto">
                          "{item.comment}"
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filterList(finalComments, ['employeeName', 'comment']).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-6 text-slate-500">No comments found.</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
