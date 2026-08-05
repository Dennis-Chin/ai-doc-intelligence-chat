import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { prisma } from '@/lib/prisma'

export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ documentId: string }> }
) {
    try {
        const { userId } = await auth()
        if (!userId) return new NextResponse('Unauthorized', { status: 401 })

        const resolvedParams = await params
        const { documentId } = resolvedParams

        await prisma.document.delete({
            where: {
                id: documentId,
                userId: userId
            }
        })

        return new NextResponse('Deleted', { status: 200 })
    } catch (error) {
        console.error("Delete Error:", error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}