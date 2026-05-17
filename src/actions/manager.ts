'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from './auth'
import { revalidatePath } from 'next/cache'

export async function approveGoalSheet(sheetId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  await prisma.goalSheet.update({
    where: { id: sheetId },
    data: { status: 'APPROVED' }
  })

  revalidatePath('/manager/dashboard')
}

export async function returnGoalSheet(sheetId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  await prisma.goalSheet.update({
    where: { id: sheetId },
    data: { status: 'RETURNED' }
  })

  revalidatePath('/manager/dashboard')
}

export async function addCheckInComment(checkInId: string, comment: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  await prisma.checkIn.update({
    where: { id: checkInId },
    data: { 
      managerComment: comment,
      managerId: user.id
    }
  })

  revalidatePath('/manager/dashboard')
}
