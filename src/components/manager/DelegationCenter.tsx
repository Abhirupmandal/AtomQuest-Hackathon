'use client'

import { useState } from 'react'
import { Award, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { delegateMandateToEmployee } from '@/actions/manager'

type Mandate = {
  id: string
  thrustArea: string
  title: string
  description: string
  uomType: string
  target: number
  sharedGoalId: string | null
}

type Employee = {
  id: string
  name: string
}

type Props = {
  mandates: Mandate[]
  employees: Employee[]
}

export function DelegationCenter({ mandates, employees }: Props) {
  const [selectedEmployees, setSelectedEmployees] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})

  const handleDelegate = async (mandateId: string, mandate: Mandate) => {
    const empId = selectedEmployees[mandateId]
    if (!empId) {
      toast.error('Please select a trustworthy employee first!')
      return
    }

    setLoading(prev => ({ ...prev, [mandateId]: true }))

    try {
      const result = await delegateMandateToEmployee({
        employeeId: empId,
        thrustArea: mandate.thrustArea,
        title: mandate.title,
        description: mandate.description,
        uomType: mandate.uomType,
        target: mandate.target,
        sharedGoalId: mandate.sharedGoalId || 'SHARED'
      })

      if (result.success) {
        toast.success(`Success! Mandate delegated to ${employees.find(e => e.id === empId)?.name}`)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to delegate mandate')
    } finally {
      setLoading(prev => ({ ...prev, [mandateId]: false }))
    }
  }

  return (
    <Card className="glass-panel border-white/10 shadow-xl relative overflow-hidden group">
      {/* Decorative background pulse */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl group-hover:bg-amber-500/10 transition-all duration-500" />
      <CardHeader>
        <CardTitle className="text-white font-bold flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400 animate-pulse" />
          Admin Corporate Mandates & Delegation Desk
        </CardTitle>
        <CardDescription className="text-slate-400">
          Highlight and distribute corporate mandates pushed by the executive board to your most qualified and trustworthy team members.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {mandates.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs italic">
            No corporate mandates pushed by Admin yet.
          </div>
        ) : (
          <div className="space-y-4">
            {mandates.map((mandate) => (
              <div 
                key={mandate.id} 
                className="p-4 bg-slate-950/40 border border-white/10 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 hover:border-amber-500/20"
              >
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xxs font-semibold">
                      ADMIN MANDATE
                    </Badge>
                    <span className="text-xxs text-slate-400 font-medium">Thrust: {mandate.thrustArea}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{mandate.title}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2">{mandate.description}</p>
                </div>

                <div className="flex items-center gap-3 w-full md:w-auto">
                  <select
                    value={selectedEmployees[mandate.id] || ''}
                    onChange={(e) => setSelectedEmployees(prev => ({ ...prev, [mandate.id]: e.target.value }))}
                    className="flex-1 md:flex-none text-xs bg-slate-900 border border-white/10 rounded-lg text-white p-2 focus:outline-none focus:border-amber-500 w-full md:w-48"
                  >
                    <option value="">Select Employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        ⭐ {emp.name} (Trustworthy)
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => handleDelegate(mandate.id, mandate)}
                    disabled={loading[mandate.id]}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 transition-all shadow-md shadow-amber-950/40 disabled:opacity-50"
                  >
                    {loading[mandate.id] ? 'Delegating...' : (
                      <>
                        Delegate <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
