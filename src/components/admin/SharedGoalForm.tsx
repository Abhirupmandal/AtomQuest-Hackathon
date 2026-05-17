'use client'

import { useState } from 'react'
import { pushSharedGoal } from '@/actions/admin'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Share2 } from 'lucide-react'

export function SharedGoalForm() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    try {
      const result = await pushSharedGoal({
        thrustArea: formData.get('thrustArea') as string,
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        uomType: formData.get('uomType') as string,
        target: Number(formData.get('target'))
      })
      toast.success(`Shared goal pushed to ${result.pushedTo} employees`)
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to push shared goal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-950/40">
          <Share2 className="h-4 w-4" /> Push Shared Goal
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px] bg-slate-900 border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-white font-bold">Push Shared KPI to Organization</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="thrustArea" className="text-slate-300">Thrust Area</Label>
            <Input id="thrustArea" name="thrustArea" required placeholder="e.g. Org Compliance" className="bg-slate-950 border-white/10 text-white" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="title" className="text-slate-300">Goal Title</Label>
            <Input id="title" name="title" required placeholder="e.g. Mandatory Security Training" className="bg-slate-950 border-white/10 text-white" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description" className="text-slate-300">Description</Label>
            <Input id="description" name="description" required className="bg-slate-950 border-white/10 text-white" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="uomType" className="text-slate-300">Unit of Measure</Label>
              <Select name="uomType" defaultValue="MIN">
                <SelectTrigger className="bg-slate-950 border-white/10 text-white"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-slate-950 border-white/10 text-white">
                  <SelectItem value="MIN">Min (Numeric / %)</SelectItem>
                  <SelectItem value="MAX">Max (Numeric / %)</SelectItem>
                  <SelectItem value="TIMELINE">Timeline</SelectItem>
                  <SelectItem value="ZERO">Zero-based</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target" className="text-slate-300">Target (value)</Label>
              <Input id="target" name="target" type="number" step="0.01" required className="bg-slate-950 border-white/10 text-white" />
            </div>
          </div>
          <p className="text-xs text-slate-400 pt-2">
            This will be pushed to all employees currently in DRAFT status with a default 10% weightage.
          </p>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium shadow-md shadow-indigo-950/40">
              {loading ? 'Pushing...' : 'Push to Employees'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
