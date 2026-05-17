'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function loginWithCredentials(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    throw new Error('Email and password are required')
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.password) {
    throw new Error('Invalid email or password')
  }

  const isValid = await bcrypt.compare(password, user.password)
  if (!isValid) {
    throw new Error('Invalid email or password')
  }

  const cookieStore = await cookies()
  cookieStore.set('userId', user.id, { path: '/' })
  
  return { role: user.role }
}

export async function signup(formData: FormData) {
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const role = formData.get('role') as string
  const managerId = formData.get('managerId') as string

  if (!name || !email || !password || !role) {
    throw new Error('All fields are required')
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    throw new Error('Email already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      managerId: role === 'EMPLOYEE' && managerId ? managerId : null
    }
  })

  const cookieStore = await cookies()
  cookieStore.set('userId', user.id, { path: '/' })

  return { role: user.role }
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
