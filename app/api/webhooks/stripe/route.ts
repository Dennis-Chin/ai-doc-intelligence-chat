import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/prisma' // Assuming your lib folder is mapped to @/lib

// Instantiate the Stripe SDK
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
    apiVersion: '2026-07-29.dahlia', // Use the latest API version
})

export async function POST(req: Request) {
    const body = await req.text()
    const headersList = await headers()
    const signature = headersList().get('Stripe-Signature') as string

    let event: Stripe.Event

    try {
        // This single line acts as our cryptographic bouncer.
        // It verifies the signature and constructs the event. If it fails, it throws an error.
        event = stripe.webhooks.constructEvent(
            body,
            signature,
            process.env.STRIPE_WEBHOOK_SECRET as string
        )
    } catch (error: any) {
        return new NextResponse(`Webhook Error: ${error.message}`, { status: 400 })
    }

    // Handle the specific event when a subscription is successfully created or paid
    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as Stripe.Checkout.Session

        // Update our database to reflect the user's new paid status
        await prisma.user.update({
            where: {
                clerkUserId: session.metadata?.clerkUserId,
            },
            data: {
                stripeCustomerId: session.customer as string,
                stripeSubscriptionId: session.subscription as string,
            },
        })
    }

    // Acknowledge receipt to Stripe so they stop retrying
    return new NextResponse('OK', { status: 200 })
}