'use server'

import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

async function getSessionUser() {
  const cookieStore = await cookies()
  const userId = cookieStore.get('userId')?.value
  if (!userId) {
    throw new Error('Not authenticated')
  }
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) {
    throw new Error('User not found')
  }
  return user
}

export async function getChatUsers() {
  try {
    const user = await getSessionUser()

    if (user.role === 'EMPLOYEE') {
      const chatUsers = []
      // 1. Manager
      if (user.managerId) {
        const mgr = await prisma.user.findUnique({
          where: { id: user.managerId },
          select: { id: true, name: true, role: true, email: true }
        })
        if (mgr) {
          chatUsers.push(mgr)
        }
      }
      // 2. Admin Option
      chatUsers.push({
        id: 'ADMIN',
        name: '👑 Admin HelpDesk & Doubts',
        role: 'ADMIN',
        email: 'admin@atomberg.com'
      })
      return chatUsers
    }

    if (user.role === 'MANAGER') {
      const chatUsers = []
      // 1. Reporting Employees
      const reports = await prisma.user.findMany({
        where: { managerId: user.id },
        select: { id: true, name: true, role: true, email: true }
      })
      chatUsers.push(...reports)
      
      // 2. Admin Option
      chatUsers.push({
        id: 'ADMIN',
        name: '👑 Admin HelpDesk & Doubts',
        role: 'ADMIN',
        email: 'admin@atomberg.com'
      })
      return chatUsers
    }

    if (user.role === 'ADMIN') {
      // Return everyone except Admins themselves
      return await prisma.user.findMany({
        where: { role: { in: ['EMPLOYEE', 'MANAGER'] } },
        select: { id: true, name: true, role: true, email: true }
      })
    }

    return []
  } catch (err) {
    console.error('Error fetching chat users:', err)
    return []
  }
}

export async function getChatMessages(targetId: string) {
  try {
    const user = await getSessionUser()

    // If fetching messages with ADMIN
    if (targetId === 'ADMIN') {
      return await prisma.chatMessage.findMany({
        where: {
          OR: [
            { senderId: user.id, receiverId: 'ADMIN' },
            { senderId: 'ADMIN', receiverId: user.id }
          ]
        },
        orderBy: { createdAt: 'asc' }
      })
    }

    // If the current user is ADMIN and target is a user
    if (user.role === 'ADMIN') {
      return await prisma.chatMessage.findMany({
        where: {
          OR: [
            { senderId: targetId, receiverId: 'ADMIN' },
            { senderId: 'ADMIN', receiverId: targetId },
            { senderId: targetId, receiverId: user.id },
            { senderId: user.id, receiverId: targetId }
          ]
        },
        orderBy: { createdAt: 'asc' }
      })
    }

    // Direct user-to-user chat
    return await prisma.chatMessage.findMany({
      where: {
        OR: [
          { senderId: user.id, receiverId: targetId },
          { senderId: targetId, receiverId: user.id }
        ]
      },
      orderBy: { createdAt: 'asc' }
    })
  } catch (err) {
    console.error('Error fetching chat messages:', err)
    return []
  }
}

export async function sendChatMessage(receiverId: string, content: string, isDoubt = false) {
  try {
    const user = await getSessionUser()
    
    let senderId = user.id
    let senderName = user.name
    let senderRole = user.role

    // If Admin is sending, senderId is "ADMIN" for consistency when user chats with ADMIN Desk
    if (user.role === 'ADMIN') {
      senderId = 'ADMIN'
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderId,
        senderName,
        senderRole,
        receiverId,
        content,
        isDoubt,
        doubtStatus: isDoubt ? 'PENDING' : null
      }
    })

    // Purge cached dashboard state to update notifications if needed
    const { redisCache } = require('@/lib/cache')
    redisCache.invalidatePattern('dashboard_')

    return { success: true, message }
  } catch (err: any) {
    console.error('Error sending chat message:', err)
    return { success: false, error: err.message || 'Failed to send message' }
  }
}

export async function resolveDoubt(messageId: string) {
  try {
    await getSessionUser() // verify authenticated

    const updated = await prisma.chatMessage.update({
      where: { id: messageId },
      data: { doubtStatus: 'RESOLVED' }
    })

    const { redisCache } = require('@/lib/cache')
    redisCache.invalidatePattern('dashboard_')

    return { success: true, message: updated }
  } catch (err: any) {
    console.error('Error resolving doubt:', err)
    return { success: false, error: err.message || 'Failed to resolve doubt' }
  }
}
