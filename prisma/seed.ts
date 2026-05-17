import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Clear existing records
  await prisma.checkIn.deleteMany()
  await prisma.goal.deleteMany()
  await prisma.goalSheet.deleteMany()
  await prisma.user.deleteMany()

  const defaultPassword = await bcrypt.hash('password123', 10)

  // Create Admin
  const admin = await prisma.user.create({
    data: {
      name: 'Arthur Russell',
      email: 'admin@atomquest.com',
      password: defaultPassword,
      role: 'ADMIN',
    },
  })

  // Create Managers (37 premium seeded managers)
  const managers = [
    { name: 'Xander Noctis Rothschild', email: 'manager@atomquest.com' },
    { name: 'Magnus Draven', email: 'magnus@atomquest.com' },
    { name: 'Lucian Crowe', email: 'lucian@atomquest.com' },
    { name: 'Orion Blackwood', email: 'orion@atomquest.com' },
    { name: 'Xander Noctis', email: 'xander@atomquest.com' },
    { name: 'Dante Ravencroft', email: 'dante@atomquest.com' },
    { name: 'Alaric Vance', email: 'alaric@atomquest.com' },
    { name: 'Silas Sterling', email: 'silas@atomquest.com' },
    { name: 'Valerie Thorne', email: 'valerie@atomquest.com' },
    { name: 'Damien Vex', email: 'damien@atomquest.com' },
    { name: 'Lysander Thorne', email: 'lysander@atomquest.com' },
    { name: 'Cassian Drake', email: 'cassian@atomquest.com' },
    { name: 'Viktor Sterling', email: 'viktor@atomquest.com' },
    { name: 'Zephyr Black', email: 'zephyr@atomquest.com' },
    { name: 'Evander Kane', email: 'evander@atomquest.com' },
    { name: 'Gideon Cross', email: 'gideon@atomquest.com' },
    { name: 'Julian Mercer', email: 'julian@atomquest.com' },
    { name: 'Octavia Vance', email: 'octavia@atomquest.com' },
    { name: 'Raymond Croft', email: 'raymond@atomquest.com' },
    { name: 'Seraphina Blackwood', email: 'seraphina@atomquest.com' },
    { name: 'Thaddeus Vance', email: 'thaddeus@atomquest.com' },
    { name: 'Nikolai Dragov', email: 'nikolai@atomquest.com' },
    { name: 'Ronald Rothschild', email: 'ronald@atomquest.com' },
    { name: 'Sebastian Vane', email: 'sebastian@atomquest.com' },
    { name: 'Christian Grey', email: 'christian@atomquest.com' },
    { name: 'Elijah Mikaelson', email: 'elijah@atomquest.com' },
    { name: 'Damon Salvatore', email: 'damon@atomquest.com' },
    { name: 'Klaus Mikaelson', email: 'klaus@atomquest.com' },
    { name: 'Arthur Pendragon', email: 'arthurp@atomquest.com' },
    { name: 'Merlin Wyllt', email: 'merlin@atomquest.com' },
    { name: 'Morgana Pendragon', email: 'morgana@atomquest.com' },
    { name: 'Bruce Wayne', email: 'bruce@atomquest.com' },
    { name: 'Clark Kent', email: 'clark@atomquest.com' },
    { name: 'Tony Stark', email: 'tony@atomquest.com' },
    { name: 'Steve Rogers', email: 'steve@atomquest.com' },
    { name: 'Natasha Romanoff', email: 'natasha@atomquest.com' },
    { name: 'Wanda Maximoff', email: 'wanda@atomquest.com' }
  ]

  const seededManagers = []
  for (const m of managers) {
    const mgr = await prisma.user.create({
      data: {
        name: m.name,
        email: m.email,
        password: defaultPassword,
        role: 'MANAGER',
      }
    })
    seededManagers.push(mgr)
  }

  // Create Employee under Xander Noctis Rothschild (seededManagers[0])
  const employee = await prisma.user.create({
    data: {
      name: 'Abhirup Mandal',
      email: 'employee@atomquest.com',
      password: defaultPassword,
      role: 'EMPLOYEE',
      managerId: seededManagers[0].id,
    },
  })

  console.log({ admin, managers: seededManagers, employee })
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
