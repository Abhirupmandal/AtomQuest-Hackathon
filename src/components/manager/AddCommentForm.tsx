'use client'

import { useState } from 'react'
import { addCheckInComment } from '@/actions/manager'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { MessageSquarePlus } from 'lucide-react'

export function AddCommentForm({ checkInId }: { checkInId: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    
    try {
      await addCheckInComment(checkInId, formData.get('comment') as string)
      toast.success('Comment added successfully')
      setOpen(false)
    } catch (err: any) {
      toast.error(err.message || 'Failed to add comment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={
        <Button variant="outline" size="sm" className="h-7 text-xs">
          <MessageSquarePlus className="h-3 w-3 mr-1" /> Add Comment
        </Button>
      } />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Manager Comment</DialogTitle>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="comment">Check-in Comment</Label>
            <Input id="comment" name="comment" required placeholder="Discussed performance and..." />
          </div>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : 'Save Comment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
