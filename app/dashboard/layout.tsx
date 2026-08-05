// app/dashboard/layout.tsx
import { auth } from '@clerk/nextjs/server'
import { UserButton } from '@clerk/nextjs' // <-- 1. Import Clerk's UI component
import Sidebar from './Sidebar'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    // This explicitly protects all routes inside the /dashboard folder.
    // If no user is logged in, this throws a server-side redirect to the sign-in page.
    await auth.protect()

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden">
            {/* The static Sidebar on the left */}
            <Sidebar />

            {/* The dynamic content area on the right */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Your existing header */}
                <header className="bg-white shadow p-4 z-10 shrink-0 flex items-center justify-between">
                    <UserButton afterSignOutUrl="/"  />
                    Doc Intel SaaS - Authenticated
                </header>

                {/* The chat interface (children) */}
                <main className="flex-1 overflow-auto p-4 md:p-8">
                    {children}
                </main>
            </div>
        </div>
    )
}