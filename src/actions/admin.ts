'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from './auth'
import { revalidatePath } from 'next/cache'

export async function pushSharedGoal(data: {
  thrustArea: string,
  title: string,
  description: string,
  uomType: string,
  target: number
}) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')

  // Create a base shared goal record or just push it directly to all DRAFT sheets
  const draftSheets = await prisma.goalSheet.findMany({
    where: { status: 'DRAFT', cycle: '2026-H1' }
  })

  const sharedGoalId = 'SHARED_' + Date.now().toString()

  for (const sheet of draftSheets) {
    // Check if employee already has 8 goals
    const goalsCount = await prisma.goal.count({ where: { goalSheetId: sheet.id } })
    if (goalsCount < 8) {
      await prisma.goal.create({
        data: {
          goalSheetId: sheet.id,
          thrustArea: data.thrustArea,
          title: data.title,
          description: data.description,
          uomType: data.uomType,
          target: data.target,
          weightage: 10, // Default weightage, employee will need to adjust to reach 100%
          sharedGoalId: sharedGoalId
        }
      })
    }
  }

  revalidatePath('/admin/dashboard')
  return { success: true, pushedTo: draftSheets.length }
}
