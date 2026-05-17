import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  // Clear existing records
  await prisma.checkIn.deleteMany()
  await prisma.goal.deleteMany()
  await prisma.goalSheet.deleteMany()
  await prisma.user.deleteMany()

  // Create Admin
  const admin = await prisma.user.create({
    data: {
      name: 'System Admin',
      email: 'admin@atomquest.com',
      role: 'ADMIN',
    },
  })

  // Create Manager
  const manager = await prisma.user.create({
    data: {
      name: 'Jane Smith',
      email: 'manager@atomquest.com',
      role: 'MANAGER',
    },
  })

  // Create Employee
  const employee = await prisma.user.create({
    data: {
      name: 'John Doe',
      email: 'employee@atomquest.com',
      role: 'EMPLOYEE',
      managerId: manager.id,
    },
  })

  console.log({ admin, manager, employee })
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
