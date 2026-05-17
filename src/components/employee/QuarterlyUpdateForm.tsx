'use client'

import { useState } from 'react'
import { updateQuarterlyAchievement } from '@/actions/employee'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Activity, Lock } from 'lucide-react'

export function QuarterlyUpdateForm({ 
  goalId, 
  quarter, 
  disabled = false, 
  opens = '' 
}: { 
  goalId: string, 
  quarter: string, 
  disabled?: boolean, 
  opens?: string 
}) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    try {
      await updateQuarterlyAchievement(
        goalId,
        quarter,
        formData.get('status') as string,
        Number(formData.get('actualAchievement'))
      )
      toast.success('Achievement updated successfully')
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to update')
    } finally {
      setLoading(false)
    }
  }

  if (disabled) {
    return (
      <Button 
        variant="outline" 
        size="sm" 
        disabled 
        className="gap-2 text-xs h-8 opacity-50 cursor-not-allowed border-white/10 bg-white/5 text-slate-400"
        title={`Locked. Window opens in ${opens}.`}
      >
        <Lock className="h-3 w-3 text-slate-500" /> {quarter} Locked
      </Button>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="gap-2 text-xs h-8 border-primary/30 hover:border-primary/50 text-white bg-primary/10">
          <Activity className="h-3 w-3 text-primary animate-pulse" /> Update {quarter}
        </Button>
      } />
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Update {quarter} Achievement</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select name="status" defaultValue="ON_TRACK">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="NOT_STARTED">Not Started</SelectItem>
                <SelectItem value="ON_TRACK">On Track</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="actualAchievement">Actual Achievement</Label>
            <Input id="actualAchievement" name="actualAchievement" type="number" step="0.01" required />
          </div>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Update'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
