// Supabase Edge Function «order»: принимает заказ с сайта, сохраняет в базу,
// отправляет мастеру в Telegram (с картинками сборок и кнопками статуса) и письма на почту.
// Секреты (Supabase → Edge Functions → Secrets):
//   TELEGRAM_BOT_TOKEN  — токен бота от @BotFather
//   TELEGRAM_CHAT_ID    — ваш chat id (бот пришлёт его в ответ на /start, см. функцию tg-webhook)
//   RESEND_API_KEY      — ключ resend.com (необязательно, для писем)
//   MASTER_EMAIL        — куда слать копии заказов
//   MAIL_FROM           — от кого письма, например "Подлёдка <orders@ваш-домен>" (без домена: onboarding@resend.dev)
//   SITE_URL            — адрес сайта, например https://username.github.io/podledka
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const env = (k: string) => Deno.env.get(k) ?? "";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

const STATUS_BUTTONS = [
  [{ text: "✅ Принят", callback_data: "accepted" }, { text: "🔨 В работе", callback_data: "in_work" }],
  [{ text: "📦 Отправлен", callback_data: "sent" }, { text: "✖ Отменён", callback_data: "canceled" }],
];

function makeNumber() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const rnd = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");
  return `ПД-${p(d.getDate())}${p(d.getMonth() + 1)}-${rnd}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let o: Record<string, any>;
  try { o = await req.json(); } catch { return json({ error: "Некорректный запрос" }, 400); }

  // --- проверка ---
  const phoneDigits = String(o.phone ?? "").replace(/\D/g, "");
  if (clip(o.name, 80).length < 2) return json({ error: "Укажите имя" }, 400);
  if (!/^(375\d{9}|7\d{10}|80\d{9}|8\d{10})$/.test(phoneDigits)) return json({ error: "Проверьте телефон" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(o.email ?? ""))) return json({ error: "Проверьте email" }, 400);
  if (!Array.isArray(o.items) || !o.items.length || o.items.length > 50) return json({ error: "Пустой заказ" }, 400);

  const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

  // пользователь, если вошёл в кабинет
  let userId: string | null = null;
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  if (token && token !== env("SUPABASE_ANON_KEY")) {
    const { data } = await admin.auth.getUser(token);
    userId = data.user?.id ?? null;
  }

  const items = o.items.map((i: any) => ({
    title: clip(i.title, 120), line: clip(i.line, 300), qty: Math.max(1, Math.min(999, Number(i.qty) || 1)),
    price_byn: i.price_byn == null ? null : Number(i.price_byn), cfg: i.cfg ?? null, stock_id: i.stock_id ?? null,
  }));
  let num = makeNumber();
  const row = {
    number: num, user_id: userId,
    name: clip(o.name, 80), phone: clip(o.phone, 32), email: clip(o.email, 120).toLowerCase(),
    country: o.country === "RU" ? "RU" : "BY", delivery: clip(o.delivery, 80), address: clip(o.address, 300),
    payment: clip(o.payment, 60), comment: clip(o.comment, 1000), items,
    total_byn: o.total_byn == null ? null : Number(o.total_byn), currency: o.currency === "RUB" ? "RUB" : "BYN",
  };

  let { error } = await admin.from("orders").insert(row);
  if (error?.code === "23505") { // совпал номер — пробуем ещё раз
    num = row.number = makeNumber();
    ({ error } = await admin.from("orders").insert(row));
  }
  if (error) {
    console.error(error);
    return json({ error: "Не удалось сохранить заказ. Попробуйте ещё раз." }, 500);
  }
  // создать профиль, если покупатель вошёл
  if (userId) await admin.from("profiles").upsert({ id: userId, email: row.email, name: row.name, phone: row.phone, address: row.address });

  // --- Telegram ---
  const text = [
    `🧊 <b>Новый заказ ${esc(num)}</b>`,
    "",
    ...items.map((i: any, k: number) => `${k + 1}. <b>${esc(i.title)}</b> × ${i.qty}\n<i>${esc(i.line)}</i>`),
    "",
    `👤 ${esc(row.name)}`,
    `📞 ${esc(row.phone)}`,
    `✉️ ${esc(row.email)}`,
    `🚚 ${esc(row.delivery)}${row.address ? ", " + esc(row.address) : ""}`,
    `💳 ${esc(row.payment)}`,
    row.total_byn ? `💰 ${row.total_byn} BYN` : "💰 сумму нужно подтвердить",
    row.comment ? `💬 ${esc(row.comment)}` : "",
    "",
    "Статус: Новый",
  ].filter((x) => x !== "").join("\n");

  const bot = env("TELEGRAM_BOT_TOKEN"), chat = env("TELEGRAM_CHAT_ID");
  if (bot && chat) {
    try {
      const images: string[] = (Array.isArray(o.images) ? o.images : []).filter((s: string) => typeof s === "string" && s.startsWith("data:image/png;base64,")).slice(0, 6);
      if (images.length) {
        const fd = new FormData();
        fd.append("chat_id", chat);
        fd.append("media", JSON.stringify(images.map((_, k) => ({ type: "photo", media: `attach://p${k}` }))));
        images.forEach((src, k) => {
          const bin = Uint8Array.from(atob(src.split(",")[1]), (c) => c.charCodeAt(0));
          fd.append(`p${k}`, new Blob([bin], { type: "image/png" }), `p${k}.png`);
        });
        await fetch(`https://api.telegram.org/bot${bot}/sendMediaGroup`, { method: "POST", body: fd });
      }
      const r = await fetch(`https://api.telegram.org/bot${bot}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML", reply_markup: { inline_keyboard: STATUS_BUTTONS.map((row) => row.map((b) => ({ ...b, callback_data: `st:${num}:${b.callback_data}` }))) } }),
      }).then((x) => x.json());
      if (r.ok) await admin.from("orders").update({ tg_chat_id: r.result.chat.id, tg_message_id: r.result.message_id }).eq("number", num);
    } catch (e) { console.error("telegram", e); }
  }

  // --- почта (Resend) ---
  const key = env("RESEND_API_KEY");
  if (key) {
    const from = env("MAIL_FROM") || "Подлёдка <onboarding@resend.dev>";
    const list = items.map((i: any) => `<li><b>${esc(i.title)}</b> × ${i.qty}<br><span style="color:#666">${esc(i.line)}</span></li>`).join("");
    const send = (to: string, subject: string, html: string) =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to, subject, html }),
      }).catch((e) => console.error("mail", e));
    const site = env("SITE_URL");
    const tasks = [];
    if (env("MASTER_EMAIL")) tasks.push(send(env("MASTER_EMAIL"), `Новый заказ ${num}`,
      `<h2>Заказ ${esc(num)}</h2><ul>${list}</ul><p>${esc(row.name)}, ${esc(row.phone)}, ${esc(row.email)}<br>${esc(row.delivery)} ${esc(row.address)}<br>Оплата: ${esc(row.payment)}</p><p>${esc(row.comment)}</p>`));
    tasks.push(send(row.email, `Подлёдка: заказ ${num} принят`,
      `<h2>Спасибо за заказ!</h2><p>Номер заказа: <b>${esc(num)}</b></p><ul>${list}</ul><p>Мастер свяжется с вами, подтвердит детали и срок изготовления (1–2 недели).</p>${site ? `<p>Статус заказа — в <a href="${site}/account.html">личном кабинете</a> (вход по этому email).</p>` : ""}<p>— Подлёдка</p>`));
    await Promise.all(tasks);
  }

  return json({ ok: true, number: num });
});
