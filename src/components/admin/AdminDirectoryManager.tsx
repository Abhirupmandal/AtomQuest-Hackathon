'use client'

import { useState } from 'react'
import { Search, Users, Shield, Award, Sparkles, Settings } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { AdminUserControlModal } from '@/components/admin/AdminUserControlModal'

type Employee = {
  id: string
  name: string
  email: string
  salary: number
  warnings: number
  manager: { name: string } | null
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

type Manager = {
  id: string
  name: string
  email: string
  salary: number
  warnings: number
  employees: { id: string }[]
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

type Props = {
  employees: Employee[]
  managers: Manager[]
}

export function AdminDirectoryManager({ employees, managers }: Props) {
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState<'employees' | 'managers'>('employees')
  const [selectedUser, setSelectedUser] = useState<any>(null)

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (emp.manager?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredManagers = managers.filter(mgr => 
    mgr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    mgr.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Directory Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white/5 border border-white/10 p-4 rounded-xl backdrop-blur-md">
        <div className="flex gap-2 p-1 bg-slate-950/60 rounded-lg border border-white/5 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              activeTab === 'employees' 
                ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            Employees ({employees.length})
          </button>
          <button
            onClick={() => setActiveTab('managers')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-all ${
              activeTab === 'managers' 
                ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            Leadership ({managers.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={`Instant search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-2 w-full text-xs bg-slate-950/40 border border-white/10 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-primary transition-all"
          />
        </div>
      </div>

      {activeTab === 'employees' ? (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Registered Employee Appraisal Desk
            </CardTitle>
            <CardDescription className="text-slate-400">Manage, validate, and inspect live employee goals.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee Name</TableHead>
                    <TableHead>Manager</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>Warnings</TableHead>
                    <TableHead>Goal Sheet Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.map((employee) => {
                    const sheet = employee.goalSheets[0]
                    return (
                      <TableRow key={employee.id} className="hover:bg-white/5 transition-colors">
                        <TableCell className="font-semibold text-white">{employee.name}</TableCell>
                        <TableCell className="text-slate-300">{employee.manager?.name || 'N/A'}</TableCell>
                        <TableCell className="text-emerald-400 font-bold font-mono">${employee.salary.toLocaleString('en-US')}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={employee.warnings > 0 ? 'bg-red-500/20 text-red-300 border-red-500/30 font-bold' : 'text-slate-400 border-white/10'}>
                            {employee.warnings > 0 ? `${employee.warnings} Warning(s)` : 'Clear'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant="outline"
                            className={
                              sheet?.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                              sheet?.status === 'SUBMITTED' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'text-slate-400 border-white/10'
                            }
                          >
                            {sheet?.status || 'NOT STARTED'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <button
                            onClick={() => setSelectedUser({ ...employee, role: 'EMPLOYEE' })}
                            className="flex items-center gap-1 px-3 py-1.5 text-xxs font-extrabold rounded-lg bg-primary hover:bg-primary/95 text-white transition-all shadow-md ml-auto"
                          >
                            <Settings className="w-3.5 h-3.5" /> Tune Desk
                          </button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filteredEmployees.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-slate-500">
                        No employees found matching "{searchTerm}"
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass-panel border-white/10 shadow-xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-white font-bold flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              Corporate Leadership Directory
            </CardTitle>
            <CardDescription className="text-slate-400">Overview of active organizational managers and report counts.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-xl border border-white/10 overflow-hidden bg-white/5 max-h-[400px] overflow-y-auto custom-scrollbar">
              <Table>
                <TableHeader className="sticky top-0 bg-slate-950/80 backdrop-blur-md z-10">
                  <TableRow>
                    <TableHead>Manager Name</TableHead>
                    <TableHead>Corporate Email</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead>Warnings</TableHead>
                    <TableHead>Managed Reports</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredManagers.map((mgr) => (
                    <TableRow key={mgr.id} className="hover:bg-white/5 transition-colors">
                      <TableCell className="font-semibold text-white">{mgr.name}</TableCell>
                      <TableCell className="text-slate-300">{mgr.email}</TableCell>
                      <TableCell className="text-emerald-400 font-bold font-mono">${mgr.salary.toLocaleString('en-US')}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={mgr.warnings > 0 ? 'bg-red-500/20 text-red-300 border-red-500/30 font-bold' : 'text-slate-400 border-white/10'}>
                          {mgr.warnings > 0 ? `${mgr.warnings} Warning(s)` : 'Clear'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-primary/20 text-primary border border-primary/30 font-medium">
                          {mgr.employees.length} Reports
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <button
                          onClick={() => setSelectedUser({ ...mgr, role: 'MANAGER' })}
                          className="flex items-center gap-1 px-3 py-1.5 text-xxs font-extrabold rounded-lg bg-primary hover:bg-primary/95 text-white transition-all shadow-md ml-auto"
                        >
                          <Settings className="w-3.5 h-3.5" /> Tune Desk
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredManagers.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-slate-500">
                        No managers found matching "{searchTerm}"
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedUser && (
        <AdminUserControlModal 
          user={selectedUser} 
          onClose={() => {
            setSelectedUser(null)
            window.location.reload()
          }} 
        />
      )}
    </div>
  )
}
