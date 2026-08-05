import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { prisma } from '@/lib/prisma'
import { GoogleGenAI } from '@google/genai'
import { streamText } from 'ai'
import { google } from '@ai-sdk/google'

export async function POST(req: Request) {
    try {
        // 1. Security Check
        const { userId } = await auth()
        if (!userId) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        // 2. Extract Data from Frontend
        const { messages, documentId } = await req.json()
        const latestMessage = messages[messages.length - 1]?.content || messages[messages.length - 1]?.text

        if (!latestMessage || !documentId) {
            return new NextResponse('Missing message or document ID', { status: 400 })
        }

        // --- NEW: Save the User's Message ---
        await prisma.message.create({
            data: {
                documentId: documentId,
                userId: userId,
                role: 'user',
                content: latestMessage
            }
        })
        // ------------------------------------

        // 3. Generate Embedding for the User's Question
        const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })
        const embeddingResponse = await ai.models.embedContent({
            model: 'gemini-embedding-001',
            contents: latestMessage,
            config: {
                outputDimensionality: 768, // Must match our database schema
            }
        })

        const embeddingArray = embeddingResponse.embeddings?.[0]?.values
        if (!embeddingArray) throw new Error("Failed to generate embedding")

        const vectorString = `[${embeddingArray.join(',')}]`

        // 4. Vector Search (Retrieval)
        // We use pgvector's Cosine Distance operator (<=>) to find the 3 most relevant chunks
        const relevantChunks = await prisma.$queryRaw`
      SELECT content
      FROM "DocumentChunk"
      WHERE "documentId" = ${documentId}
      ORDER BY embedding <=> ${vectorString}::vector
      LIMIT 3;
    ` as { content: string }[]

        const contextText = relevantChunks.map(chunk => chunk.content).join('\n\n---\n\n')

        // 5. Build the System Prompt
        const systemPrompt = `You are a helpful AI assistant. Answer the user's question based ONLY on the following context extracted from their uploaded document. 
    
    If the answer is not contained within the context, you must explicitly state: "I cannot find the answer to that in the uploaded document." Do not guess or use outside knowledge.
    
    Context:
    ${contextText}`

        // 6. Stream the Response to the UI
        const result = streamText({
            model: google('gemini-3.1-flash-lite'),
            system: systemPrompt,
            messages: messages,
            // --- NEW: Save the AI's Response Asynchronously ---
            onFinish: async ({ text }) => {
                try {
                    await prisma.message.create({
                        data: {
                            documentId: documentId,
                            userId: userId,
                            role: 'assistant',
                            content: text // 'text' contains the full string after the stream finishes
                        }
                    })
                } catch (dbError) {
                    console.error("Failed to save AI response to DB:", dbError)
                }
            }
            // --------------------------------------------------
        })

        return result.toTextStreamResponse()

    } catch (error) {
        console.error('Chat Error:', error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}

export async function GET(req: Request) {
    try {
        // 1. Security Check
        const { userId } = await auth()
        if (!userId) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        // 2. Extract Document ID from the URL
        const { searchParams } = new URL(req.url)
        const documentId = searchParams.get('documentId')

        if (!documentId) {
            return new NextResponse('Missing document ID', { status: 400 })
        }

        // --- NEW: Query Prisma for the Document Title ---
        const document = await prisma.document.findUnique({
            where: {
                id: documentId,
                userId: userId // Ensure users can only query their own documents
            },
            select: { title: true } // We only need the title, so we don't pull the whole document
        })

        if (!document) {
            return new NextResponse('Document not found', { status: 404 })
        }
        // ------------------------------------------------

        // 3. Query Prisma for the Chat History
        const messages = await prisma.message.findMany({
            where: {
                documentId: documentId,
                userId: userId // Ensure users can only see their own chats
            },
            orderBy: {
                createdAt: 'asc' // Order from oldest to newest
            }
        })

        // 4. Send BOTH the title and the messages back to the UI
        // We package them together into a single JSON object instead of just an array
        return NextResponse.json({
            title: document.title,
            messages: messages
        })

    } catch (error) {
        console.error('Fetch Error:', error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}