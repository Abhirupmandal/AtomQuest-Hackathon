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

  // Find all non-admin users (both Employees and Managers) in the organization
  const targetUsers = await prisma.user.findMany({
    where: {
      role: {
        in: ['EMPLOYEE', 'MANAGER']
      }
    }
  })

  const sharedGoalId = 'SHARED_' + Date.now().toString()
  let count = 0

  for (const emp of targetUsers) {
    // Find or automatically initialize a DRAFT sheet for the employee
    let sheet = await prisma.goalSheet.findFirst({
      where: { employeeId: emp.id, cycle: '2026-H1' }
    })

    if (!sheet) {
      sheet = await prisma.goalSheet.create({
        data: {
          employeeId: emp.id,
          cycle: '2026-H1',
          status: 'DRAFT'
        }
      })
    }

    // Inject shared goals to ALL sheets (Draft, Submitted, Approved, Locked etc.) as requested!
    const goalsCount = await prisma.goal.count({ where: { goalSheetId: sheet.id } })
    if (goalsCount < 8) {
      // Prevent duplicate pushes of the same shared goal title
      const exists = await prisma.goal.findFirst({
        where: { goalSheetId: sheet.id, title: data.title }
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
            weightage: 10,
            sharedGoalId: sharedGoalId
          }
        })
        count++
      }
    }
  }

  // Invalidate cache for all employee dashboards
  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate('dashboard')

  revalidatePath('/admin/dashboard')
  revalidatePath('/employee/dashboard')
  revalidatePath('/manager/dashboard')
  return { success: true, pushedTo: count }
}

export async function assignGoalDirectly(userId: string, data: {
  thrustArea: string,
  title: string,
  description: string,
  uomType: string,
  target: number,
  viaManager?: boolean
}) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')

  const targetUser = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!targetUser) throw new Error('User not found')

  let sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: userId, cycle: '2026-H1' }
  })

  if (!sheet) {
    sheet = await prisma.goalSheet.create({
      data: {
        employeeId: userId,
        cycle: '2026-H1',
        status: 'DRAFT'
      }
    })
  }

  const sharedGoalId = data.viaManager ? `DELEGATED_ADMIN_${Date.now()}` : `ADMIN_DIRECT_${Date.now()}`

  await prisma.goal.create({
    data: {
      goalSheetId: sheet.id,
      thrustArea: data.thrustArea,
      title: data.viaManager ? `[Admin via Manager] ${data.title}` : data.title,
      description: data.description,
      uomType: data.uomType,
      target: data.target,
      weightage: 15, // Standard weightage for executive assigned goals
      sharedGoalId: sharedGoalId
    }
  })

  // If this user is an employee, log warning/task alerts for manager
  if (targetUser.role === 'EMPLOYEE' && targetUser.managerId) {
    await prisma.adminAction.create({
      data: {
        employeeId: userId,
        managerId: targetUser.managerId,
        type: 'TASK',
        message: `Admin assigned task "${data.title}" ${data.viaManager ? 'via Manager' : 'directly'} to Employee ${targetUser.name}`
      }
    })
  }

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${userId}`)
  if (targetUser.managerId) {
    redisCache.invalidate(`dashboard_manager_${targetUser.managerId}`)
  }

  revalidatePath('/admin/dashboard')
  revalidatePath('/employee/dashboard')
  revalidatePath('/manager/dashboard')

  return { success: true }
}

export async function adjustUserSalary(userId: string, newSalary: number) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')

  const targetUser = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!targetUser) throw new Error('User not found')

  await prisma.user.update({
    where: { id: userId },
    data: { salary: newSalary }
  })

  // Log in AdminAction feed
  await prisma.adminAction.create({
    data: {
      employeeId: targetUser.role === 'EMPLOYEE' ? userId : null,
      managerId: targetUser.role === 'MANAGER' ? userId : targetUser.managerId,
      type: 'SALARY',
      message: `Admin adjusted salary for ${targetUser.name} (${targetUser.role}) to $${newSalary.toLocaleString()}`
    }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${userId}`)
  if (targetUser.managerId) {
    redisCache.invalidate(`dashboard_manager_${targetUser.managerId}`)
  }

  revalidatePath('/admin/dashboard')
  revalidatePath('/employee/dashboard')
  revalidatePath('/manager/dashboard')

  return { success: true }
}

export async function adjustWarningLayer(userId: string, layer: number) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')

  const targetUser = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!targetUser) throw new Error('User not found')

  await prisma.user.update({
    where: { id: userId },
    data: { warnings: layer }
  })

  const warningMessages = [
    'Cleared all warnings',
    'Level 1 Warning: Performance correction notice',
    'Level 2 Warning: Executive review mandate',
    'Level 3 Warning: Appraisal privileges frozen',
    'Level 4 Warning: Pre-layoff probation period',
    'Level 5 Warning: Layoff process initiated'
  ]

  await prisma.adminAction.create({
    data: {
      employeeId: targetUser.role === 'EMPLOYEE' ? userId : null,
      managerId: targetUser.role === 'MANAGER' ? userId : targetUser.managerId,
      type: 'WARNING',
      message: `Admin issued ${warningMessages[layer]} to ${targetUser.name}`
    }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${userId}`)
  if (targetUser.managerId) {
    redisCache.invalidate(`dashboard_manager_${targetUser.managerId}`)
  }

  revalidatePath('/admin/dashboard')
  revalidatePath('/employee/dashboard')
  revalidatePath('/manager/dashboard')

  return { success: true }
}

export async function unlockGoalSheet(userId: string) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')

  const targetUser = await prisma.user.findUnique({
    where: { id: userId }
  })
  if (!targetUser) throw new Error('User not found')

  const sheet = await prisma.goalSheet.findFirst({
    where: { employeeId: userId, cycle: '2026-H1' }
  })

  if (!sheet) throw new Error('Goal sheet not found')

  await prisma.goalSheet.update({
    where: { id: sheet.id },
    data: { status: 'DRAFT' } // Reset back to DRAFT
  })

  await prisma.adminAction.create({
    data: {
      employeeId: targetUser.role === 'EMPLOYEE' ? userId : null,
      managerId: targetUser.role === 'MANAGER' ? userId : targetUser.managerId,
      type: 'DIRECTIVE',
      message: `Admin unlocked Goal Sheet for ${targetUser.name} (${targetUser.role})`
    }
  })

  // Log post-lock modifications audit trail entry (Section 4)
  await prisma.adminAction.create({
    data: {
      employeeId: targetUser.role === 'EMPLOYEE' ? userId : null,
      managerId: targetUser.role === 'MANAGER' ? userId : targetUser.managerId,
      type: 'AUDIT',
      message: `Admin ${user.name} unlocked Goal Sheet for ${targetUser.name} (${targetUser.role}) - Lock Reverted to DRAFT`
    }
  })

  const { redisCache } = require('@/lib/cache')
  redisCache.invalidate(`dashboard_employee_${userId}`)
  if (targetUser.managerId) {
    redisCache.invalidate(`dashboard_manager_${targetUser.managerId}`)
  }

  revalidatePath('/admin/dashboard')
  revalidatePath('/employee/dashboard')
  revalidatePath('/manager/dashboard')

  return { success: true }
}
