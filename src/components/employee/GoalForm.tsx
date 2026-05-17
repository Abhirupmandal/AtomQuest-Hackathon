'use client'

import { useState } from 'react'
import { createOrUpdateGoal } from '@/actions/employee'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'

export function GoalForm() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    try {
      setError(null)
      await createOrUpdateGoal({
        thrustArea: formData.get('thrustArea') as string,
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        uomType: formData.get('uomType') as string,
        target: Number(formData.get('target')),
        weightage: Number(formData.get('weightage'))
      })
      toast.success('Goal created successfully')
      setOpen(false)
    } catch (err: any) {
      setError(err.message || 'Failed to create goal')
      toast.error(err.message || 'Failed to create goal')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button className="gap-2"><Plus className="h-4 w-4" /> Add Goal</Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Goal</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="thrustArea">Thrust Area</Label>
            <Input id="thrustArea" name="thrustArea" required placeholder="e.g. Revenue, Operations" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="title">Goal Title</Label>
            <Input id="title" name="title" required placeholder="e.g. Increase Q1 Sales" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input id="description" name="description" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="uomType">Unit of Measure</Label>
              <Select name="uomType" defaultValue="MIN">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MIN">Min (Numeric / %)</SelectItem>
                  <SelectItem value="MAX">Max (Numeric / %)</SelectItem>
                  <SelectItem value="TIMELINE">Timeline</SelectItem>
                  <SelectItem value="ZERO">Zero-based</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="target">Target</Label>
              <Input id="target" name="target" type="number" step="0.01" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="weightage">Weightage (%) - Min 10%</Label>
            <Input id="weightage" name="weightage" type="number" min="10" max="100" required />
          </div>
          {error && (
            <div className="p-3 rounded-lg bg-red-950/30 border border-red-500/20 text-red-400 text-sm text-center">
              {error}
            </div>
          )}
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {loading ? 'Saving...' : 'Save Goal'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
