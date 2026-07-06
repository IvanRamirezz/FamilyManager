import { NextRequest, NextResponse } from "next/server";

import { confirmarCompra, rechazarCompra } from "@/lib/compras-admin";

const API = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

async function tg(method: string, body: object) {
  return fetch(`${API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function POST(req: NextRequest) {
  const update = await req.json();

  const cb = update.callback_query;
  if (cb?.data === "show_payment") {
    const chatId = cb.message.chat.id;
    const name = process.env.TELEGRAM_PAYMENT_NAME!;
    const number = process.env.TELEGRAM_PAYMENT_NUMBER!;
    const fullText = `Banco: NU\nNombre: ${name}\nNúmero: ${number}`;

    await Promise.all([
      // Dismiss the loading spinner on the button
      tg("answerCallbackQuery", { callback_query_id: cb.id }),
      // Send payment info message
      tg("sendMessage", {
        chat_id: chatId,
        text: `💳 <b>Datos de pago</b>\n\n<b>Banco:</b> NU\n<b>Nombre:</b> ${name}\n<b>Número:</b> <code>${number}</code>`,
        parse_mode: "HTML",
        reply_markup: {
          inline_keyboard: [
            [{ text: "📋 Copiar datos completos", copy_text: { text: fullText } }],
          ],
        },
      }),
    ]);
  }

  if (typeof cb?.data === "string" && cb.data.startsWith("compra_pagada:")) {
    const compraId = cb.data.split(":")[1];
    await confirmarCompra(compraId);
    await Promise.all([
      tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Pago confirmado ✅" }),
      tg("sendMessage", {
        chat_id: cb.message.chat.id,
        text: `✅ Orden <code>${compraId}</code> marcada como pagada. Códigos asignados.`,
        parse_mode: "HTML",
      }),
    ]);
  }

  if (typeof cb?.data === "string" && cb.data.startsWith("compra_rechazada:")) {
    const compraId = cb.data.split(":")[1];
    await rechazarCompra(compraId);
    await Promise.all([
      tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Marcado como no confirmado" }),
      tg("sendMessage", {
        chat_id: cb.message.chat.id,
        text: `❌ Orden <code>${compraId}</code> marcada como pago no confirmado.`,
        parse_mode: "HTML",
      }),
    ]);
  }

  return NextResponse.json({ ok: true });
}
