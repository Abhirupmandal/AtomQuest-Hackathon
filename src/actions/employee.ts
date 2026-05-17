'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from './auth'
import { revalidatePath } from 'next/cache'

export async function createOrUpdateGoal(data: {
  id?: string,
  thrustArea: string,
  title: string,
  description: string,
  uomType: string,
  target: number,
  weightage: number
}) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  // Find or create current cycle sheet
  let sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: user.id, cycle: '2026-H1' }
  })

  if (!sheet) {
    sheet = await prisma.goalSheet.create({
      data: {
        employeeId: user.id,
        cycle: '2026-H1',
        status: 'DRAFT'
      }
    })
  }

  if (sheet.status !== 'DRAFT' && sheet.status !== 'RETURNED') {
    throw new Error('Goal sheet is locked')
  }

  // Validations
  if (data.weightage < 10) {
    throw new Error('Minimum weightage per goal is 10%')
  }

  const existingGoals = await prisma.goal.findMany({
    where: { goalSheetId: sheet.id }
  })

  const isNew = !data.id
  if (isNew && existingGoals.length >= 8) {
    throw new Error('Maximum 8 goals allowed')
  }

  const currentTotal = existingGoals.reduce((sum, g) => sum + (g.id === data.id ? 0 : g.weightage), 0)
  if (currentTotal + data.weightage > 100) {
    throw new Error(`Total weightage cannot exceed 100%. Current total: ${currentTotal}%`)
  }

  if (data.id) {
    await prisma.goal.update({
      where: { id: data.id },
      data: {
        thrustArea: data.thrustArea,
        title: data.title,
        description: data.description,
        uomType: data.uomType,
        target: data.target,
        weightage: data.weightage
      }
    })
  } else {
    await prisma.goal.create({
      data: {
        goalSheetId: sheet.id,
        thrustArea: data.thrustArea,
        title: data.title,
        description: data.description,
        uomType: data.uomType,
        target: data.target,
        weightage: data.weightage
      }
    })
  }

  revalidatePath('/employee/dashboard')
}

export async function deleteGoal(goalId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  await prisma.goal.delete({ where: { id: goalId } })
  revalidatePath('/employee/dashboard')
}

export async function submitGoalSheet() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  const sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: user.id, cycle: '2026-H1' },
    include: { goals: true }
  })

  if (!sheet) throw new Error('No goal sheet found')

  const totalWeightage = sheet.goals.reduce((sum, g) => sum + g.weightage, 0)
  if (totalWeightage !== 100) {
    throw new Error(`Total weightage must be exactly 100%. Current is ${totalWeightage}%`)
  }

  await prisma.goalSheet.update({
    where: { id: sheet.id },
    data: { status: 'SUBMITTED' }
  })

  revalidatePath('/employee/dashboard')
}

export async function updateQuarterlyAchievement(goalId: string, quarter: string, status: string, actualAchievement: number) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  const existingCheckIn = await prisma.checkIn.findFirst({
    where: { goalId, quarter }
  })

  if (existingCheckIn) {
    await prisma.checkIn.update({
      where: { id: existingCheckIn.id },
      data: { status, actualAchievement }
    })
  } else {
    await prisma.checkIn.create({
      data: {
        goalId,
        quarter,
        status,
        actualAchievement
      }
    })
  }

  revalidatePath('/employee/dashboard')
}
