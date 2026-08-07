"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation' // <-- NEW: Import the Next.js router

export default function DashboardPage() {
    const [file, setFile] = useState<File | null>(null)
    const [status, setStatus] = useState<string>('Idle')
    const router = useRouter() // <-- NEW: Initialize the router

    const handleUpload = async () => {
        if (!file) return

        setStatus('Uploading and vectorizing... (this takes a moment)')

        // Package the file exactly how our API expects it
        const formData = new FormData()
        formData.append('file', file)

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                throw new Error(`Server returned ${response.status}`)
            }

            const data = await response.json()
            setStatus(`Success! Redirecting to chat...`)

            // --- NEW: The Auto-Redirect ---
            // This pushes the user to the dynamic chat page using the new document ID
            router.push(`/dashboard/${data.documentId}`)
            // ------------------------------

        } catch (error: any) {
            console.error(error)
            setStatus(`Failed: ${error.message}`)
        }
    }

    return (
        <div className="max-w-xl bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold mb-4">Upload Document</h2>
            <p className="text-xs text-gray-500 mt-3 text-center">
                Max file size: 4.5MB.
            </p>
            <div className="flex flex-col gap-4">
                <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="border p-2 rounded"
                />

                <button
                    onClick={handleUpload}
                    disabled={!file || status.includes('Uploading')} // <-- Optional Polish: Disable button while uploading
                    className="bg-blue-600 text-white font-medium py-2 px-4 rounded hover:bg-blue-700 disabled:opacity-50"
                >
                    Process PDF
                </button>
                <p className="text-xs text-gray-500 mt-3 text-center">
                    Note: This tool currently reads standard PDF text and does not process scanned images or OCR.
                </p>
                <div className="mt-4 p-3 bg-gray-100 rounded text-sm text-gray-700 font-mono">
                    Status: {status}
                </div>
            </div>
        </div>
    )
}