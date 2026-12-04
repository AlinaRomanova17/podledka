// Supabase Edge Function «tg-webhook»: кнопки статуса заказа в Telegram.
// Мастер нажимает «Принят / В работе / Отправлен / Отменён» — статус меняется в базе и в кабинете покупателя.
// На /start бот отвечает вашим chat id — его нужно вписать в секрет TELEGRAM_CHAT_ID.
// Секреты: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_WEBHOOK_SECRET, (необязательно) RESEND_API_KEY, MAIL_FROM, SITE_URL
// В настройках функции выключите «Verify JWT» — Telegram не присылает токен Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) ?? "";
const STATUS: Record<string, string> = { new: "Новый", accepted: "Принят", in_work: "В работе", ready: "Готов", sent: "Отправлен", done: "Получен", canceled: "Отменён" };

async function tg(method: string, body: unknown) {
  return fetch(`https://api.telegram.org/bot${env("TELEGRAM_BOT_TOKEN")}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }).then((r) => r.json()).catch(() => null);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  if (env("TELEGRAM_WEBHOOK_SECRET") && req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env("TELEGRAM_WEBHOOK_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const u = await req.json().catch(() => ({}));

  // /start — подсказать chat id
  if (u.message?.text?.startsWith("/start")) {
    await tg("sendMessage", { chat_id: u.message.chat.id, text: `Бот «Подлёдка» на связи.\nВаш chat id: ${u.message.chat.id}\nВпишите его в секрет TELEGRAM_CHAT_ID в Supabase.` });
    return new Response("ok");
  }

  const cb = u.callback_query;
  if (!cb?.data?.startsWith("st:")) return new Response("ok");
  if (String(cb.message?.chat?.id) !== env("TELEGRAM_CHAT_ID")) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Нет доступа" });
    return new Response("ok");
  }
  const [, number, status] = cb.data.split(":");
  if (!STATUS[status]) return new Response("ok");

  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: order, error } = await admin.from("orders").update({ status }).eq("number", number).select("email,number").maybeSingle();
  if (error || !order) {
    await tg("answerCallbackQuery", { callback_query_id: cb.id, text: "Заказ не найден" });
    return new Response("ok");
  }

  const text: string = cb.message.text ?? "";
  const newText = text.replace(/Статус: .*$/m, `Статус: ${STATUS[status]}`);
  await tg("editMessageText", {
    chat_id: cb.message.chat.id, message_id: cb.message.message_id, text: newText,
    entities: cb.message.entities, reply_markup: cb.message.reply_markup,
  });
  await tg("answerCallbackQuery", { callback_query_id: cb.id, text: `Статус: ${STATUS[status]}` });

  // письмо покупателю при отправке
  if (status === "sent" && env("RESEND_API_KEY")) {
    const site = env("SITE_URL");
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env("MAIL_FROM") || "Подлёдка <onboarding@resend.dev>", to: order.email,
        subject: `Подлёдка: заказ ${order.number} отправлен`,
        html: `<p>Ваш заказ <b>${order.number}</b> отправлен. Мастер пришлёт трек-номер в мессенджер.</p>${site ? `<p><a href="${site}/account.html">Личный кабинет</a></p>` : ""}<p>— Подлёдка</p>`,
      }),
    }).catch(() => null);
  }
  return new Response("ok");
});
