'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'

export async function login(userId: string) {
  const cookieStore = await cookies()
  cookieStore.set('userId', userId, { path: '/' })
  
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return

  if (user.role === 'EMPLOYEE') redirect('/employee/dashboard')
  if (user.role === 'MANAGER') redirect('/manager/dashboard')
  if (user.role === 'ADMIN') redirect('/admin/dashboard')
}

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.delete('userId')
  redirect('/')
}

export async function getCurrentUser() {
  const cookieStore = await cookies()
  const userId = cookieStore.get('userId')?.value
  
  if (!userId) return null
  
  const user = await prisma.user.findUnique({
    where: { id: userId }
  })
  
  return user
}
