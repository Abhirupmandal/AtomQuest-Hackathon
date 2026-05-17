'use client'

import { useState } from 'react'
import { updateGoalByManager } from '@/actions/manager'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Check, Edit3, Settings } from 'lucide-react'

type Props = {
  goalId: string
  initialTarget: number
  initialWeightage: number
  uomType: string
}

export function InlineGoalEditor({ goalId, initialTarget, initialWeightage, uomType }: Props) {
  const [editing, setEditing] = useState(false)
  const [target, setTarget] = useState(initialTarget)
  const [weightage, setWeightage] = useState(initialWeightage)
  const [loading, setLoading] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await updateGoalByManager(goalId, Number(target), Number(weightage))
      if (res.success) {
        toast.success('Goal target and weightage updated successfully!')
        setEditing(false)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update goal')
    } finally {
      setLoading(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex items-center justify-between p-3.5 bg-slate-900/60 rounded-xl border border-white/5 text-xs text-slate-300">
        <div className="flex gap-4">
          <div>
            <span className="text-slate-500 font-medium block">Review Target ({uomType})</span>
            <span className="text-white font-extrabold text-sm">{target}</span>
          </div>
          <div>
            <span className="text-slate-500 font-medium block">Weightage</span>
            <span className="text-primary font-extrabold text-sm">{weightage}%</span>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setEditing(true)}
          className="text-xs gap-1 border-white/10 hover:border-primary/50 text-slate-300 hover:text-white"
        >
          <Edit3 className="w-3.5 h-3.5" /> Adjust Inline
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="p-4 bg-slate-900/80 rounded-xl border border-primary/30 space-y-3.5 animate-fadeIn">
      <div className="flex items-center gap-1.5 text-xxs font-black text-primary uppercase tracking-wider mb-1">
        <Settings className="w-3.5 h-3.5 animate-spin-slow" /> Inline Adjustment Console
      </div>
      
      <div className="grid grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <Label className="text-xxs text-slate-400 font-bold">Target Value ({uomType})</Label>
          <Input
            type="number"
            step="0.01"
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="h-8 bg-slate-950 border-white/10 text-white text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xxs text-slate-400 font-bold">Weightage (%)</Label>
          <Input
            type="number"
            min="10"
            max="100"
            value={weightage}
            onChange={(e) => setWeightage(Number(e.target.value))}
            className="h-8 bg-slate-950 border-white/10 text-white text-xs"
            required
          />
        </div>
      </div>

      <div className="flex gap-2 justify-end">
        <Button
          size="sm"
          variant="ghost"
          type="button"
          onClick={() => {
            setTarget(initialTarget)
            setWeightage(initialWeightage)
            setEditing(false)
          }}
          className="text-xxs text-slate-400 hover:text-white"
        >
          Cancel
        </Button>
        <Button
          size="sm"
          type="submit"
          disabled={loading}
          className="bg-primary hover:bg-primary/90 text-white text-xxs gap-1"
        >
          {loading ? 'Saving...' : (
            <>
              <Check className="w-3 h-3" /> Save Changes
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
