"use client"

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation' // <-- CHANGED: Added useRouter
import { Plus, MessageSquare, ChevronLeft, ChevronRight, X } from 'lucide-react' // <-- CHANGED: Added X icon

type Document = {
    id: string
    title: string
}

export default function Sidebar() {
    const [documents, setDocuments] = useState<Document[]>([])
    const [isCollapsed, setIsCollapsed] = useState(false)
    const pathname = usePathname()

    // --- NEW: Initialize the router ---
    const router = useRouter()
    // ----------------------------------

    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                const res = await fetch('/api/documents')
                if (res.ok) {
                    const data = await res.json()
                    setDocuments(data)
                }
            } catch (error) {
                console.error("Error fetching documents:", error)
            }
        }
        fetchDocuments()
    }, [])

    // --- NEW: The Delete Function ---
    const handleDelete = async (e: React.MouseEvent, docId: string) => {
        e.preventDefault() // Prevents the browser from following the Link URL
        e.stopPropagation() // Stops the click from bubbling up

        if (!confirm('Are you sure you want to delete this document and its chat history?')) return

        try {
            const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' })
            if (res.ok) {
                // 1. Remove it from the UI immediately
                setDocuments(prev => prev.filter(d => d.id !== docId))

                // 2. If they deleted the document they are currently looking at, boot them back to the upload page
                if (pathname === `/dashboard/${docId}`) {
                    router.push('/dashboard')
                }
            }
        } catch (error) {
            console.error("Failed to delete document:", error)
        }
    }
    // --------------------------------

    return (
        <div
            className={`bg-gray-900 h-screen flex flex-col text-gray-300 border-r border-gray-800 transition-all duration-300 ease-in-out ${isCollapsed ? 'w-16' : 'w-64'
                }`}
        >
            {/* Sidebar Header & Toggle */}
            <div className="p-4 flex items-center justify-between">
                {!isCollapsed && <span className="font-bold text-white tracking-wide">Doc Intel</span>}
                <button
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    className="p-1.5 hover:bg-gray-800 rounded-lg transition-colors mx-auto"
                >
                    {isCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                </button>
            </div>

            {/* New Document Button */}
            <div className="px-3 pb-4 border-b border-gray-800">
                <Link
                    href="/dashboard"
                    className="flex items-center justify-center gap-2 bg-blue-600 text-white p-2.5 rounded-lg hover:bg-blue-700 transition-colors"
                >
                    <Plus className="w-5 h-5 shrink-0" />
                    {!isCollapsed && <span className="font-medium">New Document</span>}
                </Link>
            </div>

            {/* Chat History List */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {!isCollapsed && (
                    <p className="text-xs font-semibold text-gray-500 mb-4 px-2 uppercase tracking-wider">
                        Your Chats
                    </p>
                )}

                {documents.map((doc) => {
                    const isActive = pathname === `/dashboard/${doc.id}`

                    return (
                        <Link
                            key={doc.id}
                            href={`/dashboard/${doc.id}`}
                            // --- CHANGED: Added "group" class and "justify-between" to position the X button ---
                            className={`group flex items-center justify-between p-2.5 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-white' : 'hover:bg-gray-800 hover:text-white'
                                } ${isCollapsed ? 'justify-center' : ''}`}
                            title={isCollapsed ? doc.title : undefined}
                        >
                            {/* Document Icon & Title */}
                            <div className="flex items-center gap-3 overflow-hidden">
                                <MessageSquare className="w-4 h-4 shrink-0 text-gray-400" />
                                {!isCollapsed && <span className="truncate text-sm font-medium">{doc.title}</span>}
                            </div>

                            {/* --- NEW: The hidden X Button --- */}
                            {!isCollapsed && (
                                <button
                                    onClick={(e) => handleDelete(e, doc.id)}
                                    // group-hover:opacity-100 makes it visible only when hovering over the link
                                    className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-1 transition-opacity shrink-0"
                                    aria-label="Delete chat"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                            {/* -------------------------------- */}
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}