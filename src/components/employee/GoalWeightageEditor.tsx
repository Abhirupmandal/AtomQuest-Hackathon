'use client'

import { useState } from 'react'
import { createOrUpdateGoal } from '@/actions/employee'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Edit3, Lock, ShieldAlert } from 'lucide-react'

type Props = {
  goal: {
    id: string
    thrustArea: string
    title: string
    description: string
    uomType: string
    target: number
    weightage: number
    sharedGoalId: string | null
  }
}

export function GoalWeightageEditor({ goal }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [weightage, setWeightage] = useState(goal.weightage)
  const [target, setTarget] = useState(goal.target)
  const [title, setTitle] = useState(goal.title)
  const [description, setDescription] = useState(goal.description)
  const [thrustArea, setThrustArea] = useState(goal.thrustArea)
  const [error, setError] = useState<string | null>(null)

  const isShared = !!goal.sharedGoalId

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await createOrUpdateGoal({
        id: goal.id,
        thrustArea,
        title,
        description,
        uomType: goal.uomType,
        target,
        weightage: Number(weightage)
      })
      toast.success('Goal updated successfully!')
      setOpen(false)
    } catch (err: any) {
      setError(err.message || 'Failed to update goal')
      toast.error(err.message || 'Failed to update goal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="h-8 gap-1.5 border-white/10 hover:border-primary/50 text-slate-300 hover:text-white">
          <Edit3 className="w-3.5 h-3.5" /> Adjust
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-slate-900 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white font-bold flex items-center gap-2">
            {isShared ? (
              <>
                <Lock className="w-5 h-5 text-amber-400 animate-pulse" /> Adjust Shared Weightage
              </>
            ) : (
              'Edit Goal Details'
            )}
          </DialogTitle>
        </DialogHeader>

        {isShared && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-xxs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="font-extrabold uppercase block mb-0.5">Corporate KPI Directive Lock</span>
              This goal was pushed as a global or delegated mandate. Title, Target, and description are locked and read-only. You may customize weightage allocation only.
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="thrustArea" className="text-slate-300 text-xs">Thrust Area</Label>
            <Input
              id="thrustArea"
              value={thrustArea}
              onChange={(e) => setThrustArea(e.target.value)}
              disabled={isShared}
              className="bg-slate-950 border-white/10 text-white text-xs disabled:opacity-50"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="title" className="text-slate-300 text-xs">Goal Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isShared}
              className="bg-slate-950 border-white/10 text-white text-xs disabled:opacity-50"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-slate-300 text-xs">Description</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isShared}
              className="bg-slate-950 border-white/10 text-white text-xs disabled:opacity-50"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300 text-xs">UoM Type</Label>
              <Input
                value={goal.uomType}
                disabled
                className="bg-slate-950 border-white/10 text-slate-400 text-xs disabled:opacity-50 font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="target" className="text-slate-300 text-xs">Target</Label>
              <Input
                id="target"
                type="number"
                step="0.01"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                disabled={isShared}
                className="bg-slate-950 border-white/10 text-white text-xs disabled:opacity-50"
                required
              />
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <Label htmlFor="weightage" className="text-slate-300 text-xs font-bold text-primary">Goal Weightage (%) - Min 10%</Label>
            <Input
              id="weightage"
              type="number"
              min="10"
              max="100"
              value={weightage}
              onChange={(e) => setWeightage(Number(e.target.value))}
              className="bg-slate-950 border-white/10 text-white font-extrabold text-sm"
              required
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/20 text-red-400 text-xs text-center">
              {error}
            </div>
          )}

          <div className="pt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setWeightage(goal.weightage)
                setTarget(goal.target)
                setTitle(goal.title)
                setDescription(goal.description)
                setThrustArea(goal.thrustArea)
                setOpen(false)
              }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/95 text-white text-xs font-bold">
              {loading ? 'Saving...' : 'Save Adjustments'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
