import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { prisma } from '@/lib/prisma'
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters"
import { GoogleGenAI } from '@google/genai'
import { extractText } from 'unpdf'

export async function POST(req: Request) {
    try {
        // 1. Security Check
        const { userId } = await auth()
        if (!userId) {
            return new NextResponse('Unauthorized', { status: 401 })
        }

        // 1.5 Just-In-Time Database Sync
        // Ensure the Clerk user physically exists in our Supabase database before attaching documents to them.
        try {
            await prisma.user.upsert({
                where: { id: userId },
                update: {}, // If they exist, do nothing
                create: {
                    id: userId,
                    clerkUserId: userId // Satisfying Prisma's strict schema requirement
                },
            })
        } catch (syncError) {
            console.warn("User sync warning (might need more schema fields):", syncError)
        }

        // 2. Intake
        const formData = await req.formData()
        const file = formData.get('file') as File

        if (!file || file.type !== 'application/pdf') {
            return new NextResponse('Invalid file type. Please upload a PDF.', { status: 400 })
        }

        // 3. Extraction (Modern Serverless engine)
        const buffer = new Uint8Array(await file.arrayBuffer())
        const extracted = await extractText(buffer)

        // Normalize the output: If it's an array of pages, join them. Otherwise, force it to a string.
        const rawText = Array.isArray(extracted.text)
            ? extracted.text.join('\n')
            : String(extracted.text || "")

        // Safety check: Did we actually get any text?
        if (rawText.trim().length === 0) {
            return new NextResponse('No readable text found in this PDF. It might be an image scan.', { status: 400 })
        }

        // 4. Milling (Semantic Chunking)
        const textSplitter = new RecursiveCharacterTextSplitter({
            chunkSize: 1000,
            chunkOverlap: 200,
        })
        const rawChunks = await textSplitter.splitText(rawText)

        // 5. State Persistence
        const document = await prisma.document.create({
            data: {
                userId: userId,
                title: file.name,
            }
        })

        // 6. Concurrency Control & Embedding
        const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })
        const BATCH_SIZE = 10;

        for (let i = 0; i < rawChunks.length; i += BATCH_SIZE) {
            const batch = rawChunks.slice(i, i + BATCH_SIZE);

            await Promise.all(batch.map(async (chunk) => {
                const response = await ai.models.embedContent({
                    model: 'gemini-embedding-001',
                    contents: chunk,
                    config: {
                        outputDimensionality: 768,
                    }
                });

                const embeddingArray = response.embeddings?.[0]?.values;
                if (!embeddingArray) return;

                const chunkRecord = await prisma.documentChunk.create({
                    data: {
                        documentId: document.id,
                        content: chunk,
                    }
                });

                const vectorString = `[${embeddingArray.join(',')}]`;

                await prisma.$executeRaw`
          UPDATE "DocumentChunk" 
          SET embedding = ${vectorString}::vector 
          WHERE id = ${chunkRecord.id}
        `;
            }));
        }

        return NextResponse.json({
            message: 'PDF processed & vectorized successfully',
            documentId: document.id,
            chunksGenerated: rawChunks.length
        })

    } catch (error: any) {
        console.error('Upload Error:', error)
        return new NextResponse('Internal Server Error', { status: 500 })
    }
}