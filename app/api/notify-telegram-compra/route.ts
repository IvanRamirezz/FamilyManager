import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { compraId, items, total, metodoPago } = await req.json();

  const lineas = (items as { nombre: string; qty: number; precio: number }[])
    .map((i) => `• ${i.nombre} x${i.qty} — $${(i.precio * i.qty).toFixed(2)} MXN`)
    .join("\n");

  const text =
    `🛒 <b>Nueva orden en la tienda</b>\n\n` +
    `${lineas}\n\n` +
    `<b>Total:</b> $${Number(total).toFixed(2)} MXN\n` +
    `<b>Método:</b> ${metodoPago}\n` +
    `<b>Orden:</b> <code>${compraId}</code>`;

  const body = {
    chat_id: process.env.TELEGRAM_CHAT_ID,
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Pago exitoso", callback_data: `compra_pagada:${compraId}` },
          { text: "❌ Pago erróneo", callback_data: `compra_rechazada:${compraId}` },
        ],
      ],
    },
  };

  const res = await fetch(
    `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.text();
    return NextResponse.json({ error: err }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
