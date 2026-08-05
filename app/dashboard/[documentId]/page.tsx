"use client"

import { use, useState, useEffect } from 'react'
import { Send } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { useRouter } from 'next/navigation'

type Message = {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
}

// 1. THE CHILD COMPONENT
function ChatWindow({ documentId }: { documentId: string }) {
    const [messages, setMessages] = useState<Message[]>([])
    const [text, setText] = useState("")
    const [isLoading, setIsLoading] = useState(false)
    const [isFetchingHistory, setIsFetchingHistory] = useState(true)

    // --- NEW: State to hold the document's real title ---
    const [documentTitle, setDocumentTitle] = useState("Loading document...")
    // ----------------------------------------------------

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const res = await fetch(`/api/chat?documentId=${documentId}`)
                if (res.ok) {
                    const data = await res.json()

                    // --- CHANGED: Unpack the new JSON structure ---
                    setDocumentTitle(data.title)       // Set the title for the header
                    setMessages(data.messages)         // Set the messages for the chat
                    // ----------------------------------------------
                }
            } catch (error) {
                console.error("Failed to load chat history:", error)
            } finally {
                setIsFetchingHistory(false)
            }
        }

        fetchHistory()
    }, [documentId])

    const handleManualSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!text.trim()) return

        const userMessage: Message = { id: Date.now().toString(), role: 'user', content: text }
        const newMessages = [...messages, userMessage]

        setMessages(newMessages)
        setText("")
        setIsLoading(true)

        try {
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ documentId: documentId, messages: newMessages })
            })

            if (!res.ok) throw new Error(`API Error: ${res.status}`)

            const reader = res.body?.getReader()
            const decoder = new TextDecoder()
            if (!reader) return

            setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'assistant', content: '' }])

            let accumulatedText = ""

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                const chunk = decoder.decode(value, { stream: true })
                accumulatedText += chunk

                setMessages(prev => {
                    const updated = [...prev]
                    updated[updated.length - 1].content = accumulatedText
                    return updated
                })
            }
        } catch (error) {
            console.error("Stream connection failed:", error)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="flex flex-col h-[80vh] bg-gray-50 border border-gray-200 rounded-2xl overflow-hidden">
            {/* Header */}
            <header className="w-full bg-white border-b py-4 px-6 shadow-sm">
                {/* --- CHANGED: Render the dynamic title instead of static text --- */}
                <h1 className="text-xl font-semibold text-gray-800">{documentTitle}</h1>
                {/* ---------------------------------------------------------------- */}
                <p className="text-sm text-gray-500">ID: {documentId}</p>
            </header>

            {/* Chat Area */}
            <main className="flex-1 overflow-y-auto p-6 w-full max-w-4xl mx-auto space-y-6">
                {isFetchingHistory ? (
                    <div className="text-center text-gray-500 mt-20 animate-pulse">
                        Loading conversation history...
                    </div>
                ) : messages.length === 0 ? (
                    <div className="text-center text-gray-500 mt-20">
                        Ask a question about your uploaded document to get started.
                    </div>
                ) : (
                    messages.map((m) => (
                        <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div
                                className={`max-w-[80%] rounded-2xl px-6 py-4 shadow-sm ${m.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-br-none'
                                    : 'bg-white text-gray-800 border rounded-bl-none'
                                    }`}
                            >
                                <ReactMarkdown
                                    components={{
                                        p: ({ node, ...props }) => <p className="mb-4 last:mb-0 leading-relaxed" {...props} />,
                                        strong: ({ node, ...props }) => <strong className="font-semibold" {...props} />,
                                        ul: ({ node, ...props }) => <ul className="list-disc pl-6 mb-4" {...props} />,
                                        ol: ({ node, ...props }) => <ol className="list-decimal pl-6 mb-4" {...props} />,
                                        li: ({ node, ...props }) => <li className="mb-1" {...props} />,
                                        h1: ({ node, ...props }) => <h1 className="text-2xl font-bold mb-4" {...props} />,
                                        h2: ({ node, ...props }) => <h2 className="text-xl font-bold mb-3" {...props} />,
                                        h3: ({ node, ...props }) => <h3 className="text-lg font-bold mb-2" {...props} />,
                                    }}
                                >
                                    {m.content}
                                </ReactMarkdown>
                            </div>
                        </div>
                    ))
                )}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="bg-white text-gray-500 border rounded-2xl rounded-bl-none px-6 py-4 shadow-sm animate-pulse">
                            Generating response...
                        </div>
                    </div>
                )}
            </main>

            {/* Input Area */}
            <div className="bg-white border-t p-4">
                <form
                    onSubmit={handleManualSubmit}
                    className="max-w-4xl mx-auto flex items-center gap-4 bg-gray-50 border rounded-full px-4 py-2 focus-within:ring-2 focus-within:ring-blue-500 transition-all"
                >
                    <input
                        className="flex-1 bg-transparent p-2 outline-none text-gray-800"
                        value={text}
                        placeholder="Ask something about this document..."
                        onChange={(e) => setText(e.target.value)}
                        disabled={isLoading || isFetchingHistory}
                    />
                    <button
                        type="submit"
                        disabled={isLoading || isFetchingHistory || !text.trim()}
                        className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    )
}

// 2. THE PARENT COMPONENT
export default function ChatPage({ params }: { params: Promise<{ documentId: string }> }) {
    const resolvedParams = use(params)
    return <ChatWindow documentId={resolvedParams.documentId} />
}