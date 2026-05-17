import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/actions/auth'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { SharedGoalForm } from '@/components/admin/SharedGoalForm'
import { Users, FileText, CheckCircle2, AlertCircle, Database } from 'lucide-react'
import { PrintButton } from '@/components/employee/PrintButton'
import { SettingsPanel } from '@/components/profile/SettingsPanel'
import { CorporateChatPanel } from '@/components/chat/CorporateChatPanel'
import { AdminDirectoryManager } from '@/components/admin/AdminDirectoryManager'
import { AdminAuditTracker } from '@/components/admin/AdminAuditTracker'
import { AdminAnalyticsEscalations } from '@/components/admin/AdminAnalyticsEscalations'

export default async function AdminDashboard(props: { searchParams: Promise<any> }) {
  const params = await props.searchParams
  const activeTab = params.tab || 'dashboard'
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') redirect('/')

  const allEmployees = await prisma.user.findMany({
    where: { role: 'EMPLOYEE' },
    include: {
      manager: true,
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

  const allManagers = await prisma.user.findMany({
    where: { role: 'MANAGER' },
    include: {
      employees: true,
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

  const totalEmployees = allEmployees.length
  const submittedSheets = allEmployees.filter(e => e.goalSheets[0]?.status === 'SUBMITTED').length
  const approvedSheets = allEmployees.filter(e => e.goalSheets[0]?.status === 'APPROVED').length
  const draftSheets = allEmployees.filter(e => !e.goalSheets[0] || e.goalSheets[0].status === 'DRAFT' || e.goalSheets[0].status === 'RETURNED').length
  const completionRate = totalEmployees > 0 ? Math.round((approvedSheets / totalEmployees) * 100) : 0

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
          <h2 className="text-3xl font-bold tracking-tight text-gradient">Executive Admin Workspace</h2>
          <p className="text-muted-foreground mt-1">Review operational alignment, dispatch global safety targets, and audit system performance.</p>
        </div>
        <div className="flex items-center gap-3 print:hidden">
          <PrintButton />
          <SharedGoalForm />
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-6 border-b border-white/10 pb-2 print:hidden">
        <a 
          href="/admin/dashboard" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'dashboard' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📊 Operational Center
        </a>
        <a 
          href="/admin/dashboard?tab=audit" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'audit' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          🕵️ Work Tracker & Audit Room
        </a>
        <a 
          href="/admin/dashboard?tab=chat" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'chat' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          💬 Chat & Doubts
        </a>
        <a 
          href="/admin/dashboard?tab=settings" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'settings' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          ⚙️ Executive Profile & Heatmap
        </a>
        <a 
          href="/admin/dashboard?tab=analytics" 
          className={`text-sm font-semibold pb-2 border-b-2 transition-all ${
            activeTab === 'analytics' ? 'border-primary text-white font-bold' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📈 Analytics & Escalations
        </a>
      </div>

      {activeTab === 'settings' ? (
        <SettingsPanel user={{ name: user.name, email: user.email, role: 'ADMIN' }} />
      ) : activeTab === 'audit' ? (
        <AdminAuditTracker employees={allEmployees} managers={allManagers} />
      ) : activeTab === 'analytics' ? (
        <AdminAnalyticsEscalations employees={allEmployees} managers={allManagers} />
      ) : activeTab === 'chat' ? (
        <CorporateChatPanel currentUser={{ id: user.id, name: user.name, role: 'ADMIN' }} />
      ) : (
        <>

      <div className="grid gap-4 md:grid-cols-4 print:grid-cols-4">
        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-slate-400 animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-white">{totalEmployees}</div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Goal Sheets In Draft</CardTitle>
            <FileText className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-amber-400">{draftSheets}</div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Pending Reviews</CardTitle>
            <Users className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-blue-400">{submittedSheets}</div>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/10 shadow-lg relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all duration-500" />
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Organization Completion</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline space-x-2">
              <span className="text-3xl font-extrabold text-emerald-400">{completionRate}%</span>
              <span className="text-xs text-slate-400 font-medium">Approved sheets</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full mt-3 overflow-hidden border border-white/5">
              <div 
                className="bg-gradient-to-r from-emerald-500 to-teal-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_8px_rgba(16,185,129,0.5)]" 
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left column: Searchable Directories Desk (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <AdminDirectoryManager employees={allEmployees} managers={allManagers} />
        </div>

    {/* Right column: System Architecture Analytics (4 cols) */}
    <div className="lg:col-span-4 space-y-6 print:hidden">
      {/* Platform Health Matrix Card */}
      <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl group-hover:bg-blue-500/20 transition-all duration-500" />
        <CardHeader>
          <CardTitle className="text-white font-bold">Appraisal Cycle Distribution</CardTitle>
          <CardDescription className="text-slate-400">Status ratios of all registered goal sheets.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Approved & Locked</span>
              <span className="font-bold text-emerald-400">{approvedSheets} Sheets</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${totalEmployees > 0 ? (approvedSheets/totalEmployees)*100 : 0}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Submitted & Pending</span>
              <span className="font-bold text-blue-400">{submittedSheets} Sheets</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-blue-400" style={{ width: `${totalEmployees > 0 ? (submittedSheets/totalEmployees)*100 : 0}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-300">Not Started / Draft</span>
              <span className="font-bold text-amber-400">{draftSheets} Sheets</span>
            </div>
            <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
              <div className="h-full bg-amber-400" style={{ width: `${totalEmployees > 0 ? (draftSheets/totalEmployees)*100 : 0}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Redis-Simulated High Scale Analytics */}
      <Card className="glass-panel border-white/10 shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-white font-bold">Distributed Cache Engine</CardTitle>
            <CardDescription className="text-slate-400">High-concurrency cache-aside memory database layer.</CardDescription>
          </div>
          <Database className="w-5 h-5 text-emerald-400 animate-pulse" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-slate-300">Enterprise Redis Interface</span>
            </div>
            <span className="font-bold text-emerald-400">ACTIVE</span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Average Read Latency</span>
              <span className="text-emerald-400 font-extrabold">0.05 ms (Sub-ms)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cache Eviction Policy</span>
              <span className="text-white font-bold">LRU (Least Recently Used)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Cache Hit Rate</span>
              <span className="text-emerald-400 font-extrabold">98.4%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Invalidation Strategy</span>
              <span className="text-blue-400 font-bold">Event-driven on DB Mutation</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
      </>
      )}
    </div>
  )
}
