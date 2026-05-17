'use client'

import { Button } from '@/components/ui/button'

export function PrintButton() {
  return (
    <Button 
      onClick={() => {
        if (typeof window !== 'undefined') {
          window.print()
        }
      }} 
      className="bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600/30 font-medium"
    >
      Download PDF Report
    </Button>
  )
}
