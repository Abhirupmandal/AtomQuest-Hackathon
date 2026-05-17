import { SignupForm } from '@/components/auth/SignupForm'
import { prisma } from '@/lib/prisma'

export default async function SignupPage() {
  const managers = await prisma.user.findMany({
    where: { role: 'MANAGER' },
    select: { id: true, name: true }
  })

  return <SignupForm managers={managers} />
}
