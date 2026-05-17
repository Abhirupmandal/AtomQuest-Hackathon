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
    const goalToUpdate = await prisma.goal.findUnique({ where: { id: data.id } })
    if (!goalToUpdate || goalToUpdate.goalSheetId !== sheet.id) {
      throw new Error('Unauthorized to edit this goal')
    }

    if (goalToUpdate.sharedGoalId) {
      // Shared goals allow adjusting weightage only; other values are read-only
      await prisma.goal.update({
        where: { id: data.id },
        data: {
          weightage: data.weightage
        }
      })
    } else {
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
    }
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

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${user.id}`)
  redisCache.invalidate('dashboard_manager')

  revalidatePath('/employee/dashboard')
}

export async function deleteGoal(goalId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: true }
  })
  
  if (!goal || goal.goalSheet.employeeId !== user.id) {
    throw new Error('Unauthorized or goal not found')
  }

  if (goal.goalSheet.status !== 'DRAFT' && goal.goalSheet.status !== 'RETURNED') {
    throw new Error('Goal sheet is locked')
  }

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${user.id}`)
  redisCache.invalidate('dashboard_manager')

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

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${user.id}`)
  redisCache.invalidate('dashboard_manager')

  revalidatePath('/employee/dashboard')
}

export async function updateQuarterlyAchievement(goalId: string, quarter: string, status: string, actualAchievement: number) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'EMPLOYEE') throw new Error('Unauthorized')

  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: true }
  })
  
  if (!goal || goal.goalSheet.employeeId !== user.id) {
    throw new Error('Unauthorized or goal not found')
  }

  if (goal.goalSheet.status !== 'APPROVED' && goal.goalSheet.status !== 'LOCKED') {
    throw new Error('Goal sheet must be approved before updating achievements')
  }

  // Enforce quarterly windows for achievement capture according to corporate schedule (Phase 2.3)
  const now = new Date()
  const currentMonth = now.getMonth() // 0 = Jan, 1 = Feb, ..., 11 = Dec
  
  if (quarter === 'Q1') {
    // Q1 window opens in July (index 6). Block in May (4) and June (5).
    if (currentMonth === 4 || currentMonth === 5) {
      throw new Error('Q1 Check-in window is locked. It opens in July.')
    }
  } else if (quarter === 'Q2') {
    // Q2 window opens in October (index 9). Block in May to September (4 to 8).
    if (currentMonth >= 4 && currentMonth <= 8) {
      throw new Error('Q2 Check-in window is locked. It opens in October.')
    }
  } else if (quarter === 'Q3') {
    // Q3 window opens in January (index 0). Block in May to December (4 to 11).
    if (currentMonth >= 4 && currentMonth <= 11) {
      throw new Error('Q3 Check-in window is locked. It opens in January.')
    }
  } else if (quarter === 'Q4') {
    // Q4 window opens in March (index 2). Block in May to February (4 to 11, or 0 to 1).
    if (currentMonth >= 4 || currentMonth <= 1) {
      throw new Error('Q4 / Annual Check-in window is locked. It opens in March/April.')
    }
  }

  // Find all goals sharing this same sharedGoalId (including the current goal)
  let goalsToUpdate: { id: string }[] = [{ id: goal.id }]
  if (goal.sharedGoalId) {
    const linked = await prisma.goal.findMany({
      where: { sharedGoalId: goal.sharedGoalId },
      select: { id: true }
    })
    goalsToUpdate = linked
  }

  for (const g of goalsToUpdate) {
    const existingCheckIn = await prisma.checkIn.findFirst({
      where: { goalId: g.id, quarter }
    })

    if (existingCheckIn) {
      await prisma.checkIn.update({
        where: { id: existingCheckIn.id },
        data: { status, actualAchievement }
      })
    } else {
      await prisma.checkIn.create({
        data: {
          goalId: g.id,
          quarter,
          status,
          actualAchievement
        }
      })
    }
  }

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${user.id}`)
  redisCache.invalidate('dashboard_manager')

  revalidatePath('/employee/dashboard')
}
