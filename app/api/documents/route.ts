import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        const { userId } = await auth()
        if (!userId) return new NextResponse('Unauthorized', { status: 401 })

        // Fetch all documents for this user, ordered by newest first
        const documents = await prisma.document.findMany({
            where: {
                userId: userId // Assuming you save Clerk's userId directly into the Document model
            },
            select: {
                id: true,
                title: true,
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return NextResponse.json(documents)
    } catch (error) {
        console.error("Failed to fetch documents", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}