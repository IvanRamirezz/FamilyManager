import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/auth";
import { attachStripeSession, crearCompra, type ItemCompraInput } from "@/lib/compras";
import { stripe } from "@/lib/stripe";
import { calcularComisionStripe } from "@/lib/stripe-fee";

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) {
    return NextResponse.json({ error: "Debes iniciar sesión para pagar." }, { status: 401 });
  }

  const { items } = (await req.json()) as { items: ItemCompraInput[] };
  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "El carrito está vacío." }, { status: 400 });
  }

  const subtotal = items.reduce((sum, i) => sum + i.precio * i.qty, 0);
  // Card payments carry Stripe's processing fee, passed on to the buyer —
  // transferencia/oxxo have no such cost. `compras.total` ends up being the
  // amount actually charged, matching what CheckoutModal shows before
  // redirecting.
  const comisionStripe = calcularComisionStripe(subtotal);
  const total = subtotal + comisionStripe;

  const compra = await crearCompra(
    items,
    "stripe",
    total,
    { nombre: user.name ?? "", telefono: user.telefono ?? "" },
    user.id
  );

  if (!compra) {
    return NextResponse.json({ error: "No se pudo crear la orden." }, { status: 500 });
  }

  const origin = new URL(req.url).origin;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        ...items.map((i) => ({
          price_data: {
            currency: "mxn",
            product_data: { name: i.nombre },
            unit_amount: Math.round(i.precio * 100),
          },
          quantity: i.qty,
        })),
        {
          price_data: {
            currency: "mxn",
            product_data: { name: "Comisión por pago con tarjeta" },
            unit_amount: Math.round(comisionStripe * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${origin}/success?compra=${compra.id}`,
      cancel_url: `${origin}/cancel?compra=${compra.id}`,
      metadata: { compraId: compra.id },
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe no devolvió una URL de pago." },
        { status: 500 }
      );
    }

    await attachStripeSession(compra.id, session.id);

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con Stripe." },
      { status: 500 }
    );
  }
}
