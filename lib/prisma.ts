import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

// The singleton pattern to prevent exhausting Supabase connections during hot-reloads
const globalForPrisma = global as unknown as { prisma: PrismaClient }

const createPrismaClient = () => {
    // 1. Initialize the specific Postgres driver with our pooler URL
    const adapter = new PrismaPg({
        connectionString: process.env.DATABASE_URL as string
    })

    // 2. Inject the adapter into the Prisma instance
    return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma