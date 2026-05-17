'use client'

import { useState } from 'react'
import { X, Award, ShieldAlert, BadgeDollarSign, HeartCrack, Printer, Sparkles, Send } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { assignGoalDirectly, adjustUserSalary, adjustWarningLayer, unlockGoalSheet } from '@/actions/admin'

type Props = {
  user: {
    id: string
    name: string
    email: string
    role: string
    salary: number
    warnings: number
    goalSheets: {
      status: string
      goals: {
        id: string
        thrustArea: string
        title: string
        description: string
        uomType: string
        target: number
        weightage: number
        checkIns: { actualAchievement: number | null; status: string }[]
      }[]
    }[]
  }
  onClose: () => void
}

export function AdminUserControlModal({ user, onClose }: Props) {
  const [salary, setSalary] = useState(user.salary)
  const [warnings, setWarnings] = useState(user.warnings)
  const [loading, setLoading] = useState(false)

  // Goal assignment form state
  const [thrustArea, setThrustArea] = useState('Safety & Compliance')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [uomType, setUomType] = useState('PERCENT')
  const [target, setTarget] = useState(100)
  const [viaManager, setViaManager] = useState(false)

  const handleUpdateSalary = async () => {
    setLoading(true)
    try {
      const res = await adjustUserSalary(user.id, Number(salary))
      if (res.success) {
        toast.success(`Success! Salary updated to $${Number(salary).toLocaleString('en-US')}`)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update salary')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateWarnings = async (level: number) => {
    setLoading(true)
    try {
      const res = await adjustWarningLayer(user.id, level)
      if (res.success) {
        setWarnings(level)
        toast.success(`Success! Warnings set to Level ${level}`)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to set warnings')
    } finally {
      setLoading(false)
    }
  }

  const handleUnlockSheet = async () => {
    setLoading(true)
    try {
      const res = await unlockGoalSheet(user.id)
      if (res.success) {
        toast.success(`Success! Reverted ${user.name}'s Goal Sheet back to DRAFT.`)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to unlock Goal Sheet')
    } finally {
      setLoading(false)
    }
  }

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !description) {
      toast.error('Please fill out all task fields')
      return
    }

    setLoading(true)
    try {
      const res = await assignGoalDirectly(user.id, {
        thrustArea,
        title,
        description,
        uomType,
        target,
        viaManager
      })
      if (res.success) {
        toast.success(`Task dispatched successfully to ${user.name}!`)
        setTitle('')
        setDescription('')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to assign task')
    } finally {
      setLoading(false)
    }
  }

  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const sheet = user.goalSheets[0]
    const goalsList = sheet?.goals || []
    
    // Calculate simulated performance OPI
    let totalWeightedProgress = 0
    goalsList.forEach((goal) => {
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

    printWindow.document.write(`
      <html>
        <head>
          <title>Executive Performance Report: ${user.name}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1e293b; }
            .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
            .title { font-size: 24px; font-weight: bold; margin: 0; color: #0f172a; }
            .meta { font-size: 14px; color: #64748b; margin-top: 5px; }
            .score-card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; margin-bottom: 30px; }
            .score-title { font-size: 14px; color: #64748b; font-weight: bold; text-transform: uppercase; }
            .score-val { font-size: 36px; font-weight: 800; color: #10b981; margin-top: 5px; }
            .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .table th, .table td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
            .table th { background: #f1f5f9; font-weight: bold; }
            .badge { display: inline-block; padding: 3px 8px; border-radius: 9999px; font-size: 12px; font-weight: 600; background: #e0f2fe; color: #0369a1; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">Atomberg Performance Roster Report</h1>
            <div class="meta">Subject Name: ${user.name} | Corporate Email: ${user.email} | Role: ${user.role}</div>
            <div class="meta">Report Generation Cycle: 2026-H1 | Standard Compensation: $${user.salary.toLocaleString('en-US')}</div>
          </div>

          <div class="score-card">
            <div class="score-title">Overall Performance Index (OPI)</div>
            <div class="score-val">${sheet ? `${OPI}%` : 'NO DATA / LOCKED'}</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Weighted target achievement average based on corporate guidelines.</div>
          </div>

          <h2>Key Performance Indicators (KPIs)</h2>
          <table class="table">
            <thead>
              <tr>
                <th>Thrust Area</th>
                <th>Goal Title</th>
                <th>Target</th>
                <th>Weightage</th>
              </tr>
            </thead>
            <tbody>
              ${goalsList.map(g => `
                <tr>
                  <td><b>${g.thrustArea}</b></td>
                  <td>${g.title}</td>
                  <td>${g.target} (${g.uomType})</td>
                  <td>${g.weightage}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div style="margin-top: 50px; font-size: 12px; color: #94a3b8; text-align: center;">
            CONFIDENTIAL - Internal Performance Evaluation Document &copy; 2026 Atomberg Technologies.
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  // 5-Layer warning systems custom styling labels
  const warningLevels = [
    { label: 'Level 0: Clear / Excellent Status', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
    { label: 'Level 1 Warning: Performance correction notice', color: 'bg-amber-500/10 text-amber-300 border-amber-500/20' },
    { label: 'Level 2 Warning: Executive review mandate', color: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
    { label: 'Level 3 Warning: Appraisal privileges frozen', color: 'bg-red-500/10 text-red-400 border-red-500/20' },
    { label: 'Level 4 Warning: Pre-layoff probation period', color: 'bg-rose-600/20 text-rose-300 border-rose-500/30' },
    { label: 'Level 5 Warning: Layoff process initiated', color: 'bg-red-600 text-white border-red-700 animate-pulse font-extrabold shadow-[0_0_12px_rgba(239,68,68,0.5)]' }
  ]

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 border border-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-all z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 md:p-8 space-y-6">
          {/* Modal Header */}
          <div className="border-b border-white/5 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge className="bg-primary/20 text-primary border border-primary/30 font-bold">
                  {user.role}
                </Badge>
                <span className="text-xs text-slate-400 font-medium">Clearance: Level 4 Executive Action</span>
              </div>
              <h2 className="text-2xl font-black text-white mt-1">{user.name}</h2>
              <p className="text-slate-400 text-xs">{user.email}</p>
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={handlePrintReport}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all shadow-md"
              >
                <Printer className="w-3.5 h-3.5" /> Performance Report
              </button>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Left Side: Compensation & Warnings */}
            <div className="space-y-6">
              {/* Compensation Panel */}
              <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white font-bold text-sm flex items-center gap-1.5">
                    <BadgeDollarSign className="w-4 h-4 text-emerald-400 animate-pulse" />
                    Salary / Compensation Tuning
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      value={salary}
                      onChange={(e) => setSalary(Number(e.target.value))}
                      className="flex-1 text-xs bg-slate-950/40 border border-white/10 rounded-lg text-white p-2.5 focus:outline-none focus:border-primary transition-all font-semibold"
                    />
                    <button
                      onClick={handleUpdateSalary}
                      disabled={loading}
                      className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-all"
                    >
                      Update Salary
                    </button>
                  </div>
                  <p className="text-xxs text-slate-400">
                    Adjust base annual salary. Shifts are logged to organization appraisal audit systems.
                  </p>
                </CardContent>
              </Card>

              {/* 5-Layer Warning System */}
              <Card className="glass-panel border-white/10 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white font-bold text-sm flex items-center gap-1.5">
                    <HeartCrack className="w-4 h-4 text-rose-400" />
                    5-Layer Warning & Probation System
                  </CardTitle>
                  <CardDescription className="text-slate-400 text-xxs">
                    Systematic layers before employee termination (Layoff protocols).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Active Warnings indicator */}
                  <div className={`p-3 rounded-lg border text-xs font-bold text-center ${warningLevels[warnings].color}`}>
                    {warningLevels[warnings].label}
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => handleUpdateWarnings(lvl)}
                        disabled={loading}
                        className={`py-2 text-xs font-black rounded-lg border transition-all ${
                          warnings === lvl
                            ? 'bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-950/40'
                            : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        L-{lvl}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Goal Sheet Unlock & Override Panel (Phase 3 Exception Handling) */}
              {user.goalSheets && user.goalSheets.length > 0 && (
                <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/10 rounded-full blur-2xl group-hover:bg-violet-500/20 transition-all duration-500" />
                  <CardHeader className="pb-3">
                    <CardTitle className="text-white font-bold text-sm flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-violet-400 animate-pulse" />
                      Goal Sheet Exception Override
                    </CardTitle>
                    <CardDescription className="text-slate-400 text-xxs">
                      Unlock a submitted or approved sheet, reverting it to DRAFT for revision.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center bg-white/5 border border-white/10 p-3 rounded-lg text-xs">
                      <span className="text-slate-400">Sheet Cycle:</span>
                      <span className="text-white font-bold font-mono">2026-H1</span>
                    </div>
                    <div className="flex justify-between items-center bg-white/5 border border-white/10 p-3 rounded-lg text-xs">
                      <span className="text-slate-400">Current Status:</span>
                      <Badge className="bg-primary/20 text-primary border border-primary/30 font-extrabold uppercase">
                        {user.goalSheets[0]?.status || 'NOT STARTED'}
                      </Badge>
                    </div>

                    <button
                      onClick={handleUnlockSheet}
                      disabled={loading || (user.goalSheets[0]?.status === 'DRAFT')}
                      className="w-full py-2.5 text-xs font-black rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white transition-all shadow-lg shadow-violet-950/40 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      🔓 Unlock & Reset Sheet to Draft
                    </button>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Side: Assign Direct Goals / Tasks */}
            <div className="space-y-6">
              <Card className="glass-panel border-white/10 shadow-lg">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white font-bold text-sm flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400 animate-pulse" />
                    Executive Goal / Task Dispatch
                  </CardTitle>
                  <CardDescription className="text-slate-400 text-xxs">
                    Inject a new appraisal directive directly into the user's active goal sheet.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleAssignTask} className="space-y-4 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-slate-400 text-xxs">Thrust Area</label>
                        <select
                          value={thrustArea}
                          onChange={(e) => setThrustArea(e.target.value)}
                          className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-primary"
                        >
                          <option value="Safety & Compliance">Safety & Compliance</option>
                          <option value="Operational Excellence">Operational Excellence</option>
                          <option value="Innovation & Technology">Innovation & Technology</option>
                          <option value="Customer Satisfaction">Customer Satisfaction</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-400 text-xxs">UoM Type</label>
                        <select
                          value={uomType}
                          onChange={(e) => setUomType(e.target.value)}
                          className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-primary"
                        >
                          <option value="PERCENT">PERCENT (%)</option>
                          <option value="NUMERIC">NUMERIC</option>
                          <option value="ZERO">ZERO-ERROR</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 text-xxs">Goal Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Implement H1 Site Safety Audits"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-primary placeholder-slate-500 font-semibold"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-400 text-xxs">Description</label>
                      <textarea
                        placeholder="Provide details on target expectations..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={2}
                        className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-primary placeholder-slate-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 items-end">
                      <div className="space-y-1">
                        <label className="text-slate-400 text-xxs">Target Value</label>
                        <input
                          type="number"
                          value={target}
                          onChange={(e) => setTarget(Number(e.target.value))}
                          className="w-full bg-slate-950/40 border border-white/10 rounded-lg p-2.5 text-white focus:outline-none focus:border-primary font-bold"
                        />
                      </div>

                      {user.role === 'EMPLOYEE' && (
                        <label className="flex items-center gap-2 p-3 bg-white/5 border border-white/5 rounded-lg cursor-pointer hover:bg-white/10 transition-colors h-10 select-none">
                          <input
                            type="checkbox"
                            checked={viaManager}
                            onChange={(e) => setViaManager(e.target.checked)}
                            className="rounded border-white/10 text-primary focus:ring-primary h-4 w-4 bg-slate-900 cursor-pointer"
                          />
                          <span className="text-xxs font-semibold text-slate-300">Assign via Manager</span>
                        </label>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 text-xs font-black rounded-lg bg-primary hover:bg-primary/95 text-white transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Dispatch Executive Mandate
                    </button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
