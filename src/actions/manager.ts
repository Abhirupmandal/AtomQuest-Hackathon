'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from './auth'
import { revalidatePath } from 'next/cache'

export async function approveGoalSheet(sheetId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { employee: true }
  })

  if (!sheet || sheet.employee.managerId !== user.id) {
    throw new Error('Unauthorized: Not the manager of this employee')
  }

  await prisma.goalSheet.update({
    where: { id: sheetId },
    data: { status: 'APPROVED' }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${sheet.employeeId}`)
  redisCache.invalidate(`dashboard_manager_${user.id}`)

  revalidatePath('/manager/dashboard')
}

export async function returnGoalSheet(sheetId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  const sheet = await prisma.goalSheet.findUnique({
    where: { id: sheetId },
    include: { employee: true }
  })

  if (!sheet || sheet.employee.managerId !== user.id) {
    throw new Error('Unauthorized: Not the manager of this employee')
  }

  await prisma.goalSheet.update({
    where: { id: sheetId },
    data: { status: 'RETURNED' }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${sheet.employeeId}`)
  redisCache.invalidate(`dashboard_manager_${user.id}`)

  revalidatePath('/manager/dashboard')
}

export async function addCheckInComment(checkInId: string, comment: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  const checkIn = await prisma.checkIn.findUnique({
    where: { id: checkInId },
    include: { goal: { include: { goalSheet: { include: { employee: true } } } } }
  })

  if (!checkIn || checkIn.goal.goalSheet.employee.managerId !== user.id) {
    throw new Error('Unauthorized: Not the manager of this employee')
  }

  await prisma.checkIn.update({
    where: { id: checkInId },
    data: { 
      managerComment: comment,
      managerId: user.id
    }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${checkIn.goal.goalSheet.employee.id}`)
  redisCache.invalidate(`dashboard_manager_${user.id}`)

  revalidatePath('/manager/dashboard')
}

export async function delegateMandateToEmployee(data: {
  employeeId: string,
  thrustArea: string,
  title: string,
  description: string,
  uomType: string,
  target: number,
  sharedGoalId: string
}) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  // Verify the employee reports to this manager
  const emp = await prisma.user.findFirst({
    where: { id: data.employeeId, managerId: user.id }
  })
  if (!emp) throw new Error('Unauthorized: Employee does not report to you')

  // Find or automatically initialize a DRAFT sheet for the employee
  let sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: data.employeeId, cycle: '2026-H1' }
  })

  if (!sheet) {
    sheet = await prisma.goalSheet.create({
      data: {
        employeeId: data.employeeId,
        cycle: '2026-H1',
        status: 'DRAFT'
      }
    })
  }

  // Prevent duplicate delegate
  const exists = await prisma.goal.findFirst({
    where: { 
      goalSheetId: sheet.id, 
      title: data.title 
    }
  })

  if (!exists) {
    await prisma.goal.create({
      data: {
        goalSheetId: sheet.id,
        thrustArea: data.thrustArea,
        title: data.title,
        description: data.description,
        uomType: data.uomType,
        target: data.target,
        weightage: 15, // High priority default weightage for delegated tasks
        sharedGoalId: `DELEGATED_${data.sharedGoalId}`
      }
    })
  }

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${data.employeeId}`)
  redisCache.invalidate(`dashboard_manager_${user.id}`)

  revalidatePath('/manager/dashboard')
  revalidatePath('/employee/dashboard')

  return { success: true }
}

export async function updateGoalByManager(goalId: string, target: number, weightage: number) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MANAGER') throw new Error('Unauthorized')

  const goal = await prisma.goal.findUnique({
    where: { id: goalId },
    include: { goalSheet: { include: { employee: true } } }
  })

  if (!goal || goal.goalSheet.employee.managerId !== user.id) {
    throw new Error('Unauthorized: Not the manager of this employee')
  }

  if (goal.goalSheet.status !== 'SUBMITTED') {
    throw new Error('Goal sheet must be in submitted state to edit goals')
  }

  // Weightage checks
  if (weightage < 10) {
    throw new Error('Minimum weightage per goal is 10%')
  }

  // Fetch all other goals in this sheet to ensure total weightage does not exceed 100%
  const otherGoals = await prisma.goal.findMany({
    where: { goalSheetId: goal.goalSheetId, id: { not: goalId } }
  })
  const otherWeightageSum = otherGoals.reduce((sum, g) => sum + g.weightage, 0)
  
  if (otherWeightageSum + weightage > 100) {
    throw new Error(`Total weightage cannot exceed 100%. Total with this goal is ${otherWeightageSum + weightage}%`)
  }

  // Section 4 Audit Trail: Log goal changes with timestamp, who changed what
  await prisma.adminAction.create({
    data: {
      employeeId: goal.goalSheet.employeeId,
      managerId: user.id,
      type: 'AUDIT',
      message: `Manager ${user.name} adjusted goal "${goal.title}" target from ${goal.target} to ${target} and weightage from ${goal.weightage}% to ${weightage}%`
    }
  })

  await prisma.goal.update({
    where: { id: goalId },
    data: { target, weightage }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${goal.goalSheet.employeeId}`)
  redisCache.invalidate(`dashboard_manager_${user.id}`)

  revalidatePath('/manager/dashboard')
  revalidatePath('/employee/dashboard')

  return { success: true }
}
