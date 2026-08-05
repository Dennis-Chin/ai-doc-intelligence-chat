// proxy.ts
import { clerkMiddleware } from '@clerk/nextjs/server'

// Pass-through proxy. It attaches the user's session data to the request 
// but leaves route protection up to the individual layouts and pages.
export default clerkMiddleware()

export const config = {
    matcher: [
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        '/(api|trpc)(.*)',
    ],
}