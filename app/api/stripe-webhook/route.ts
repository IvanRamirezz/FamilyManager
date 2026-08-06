import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";

import { confirmarCompra } from "@/lib/compras-admin";
import { stripe } from "@/lib/stripe";

// Separate endpoint from app/api/telegram-webhook/route.ts (different
// provider, different verification scheme). Route Handlers never parse the
// body automatically, so req.text() below is already the raw body Stripe's
// signature verification needs — no bodyParser config required, unlike the
// old Pages Router.
export async function POST(req: NextRequest) {
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Falta la firma del webhook." }, { status: 400 });
  }

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Firma inválida." }, { status: 400 });
  }

  // The webhook is the sole source of truth for payment completion — the
  // buyer's browser landing on /success proves nothing by itself.
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const compraId = session.metadata?.compraId;

    if (compraId) {
      await confirmarCompra(compraId);
    }
  }

  return NextResponse.json({ received: true });
}
