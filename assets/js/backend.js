// Связь с Supabase (кабинет и заказы). Если ключи не заданы — сайт работает в автономном режиме.
import { CONFIG } from './config.js';

export const backendReady = () => !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

let client = null;
export async function supa() {
  if (!backendReady()) return null;
  if (!client) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
    client = createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } });
  }
  return client;
}

export async function currentUser() {
  const s = await supa();
  if (!s) return null;
  const { data } = await s.auth.getSession();
  return data.session?.user || null;
}

export function orderNumber() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `ПД-${p(d.getDate())}${p(d.getMonth() + 1)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

// Отправка заказа: Supabase-функция кладёт заказ в базу, шлёт Telegram мастеру и письма.
export async function sendOrder(order) {
  const s = await supa();
  if (!s) return { ok: false, offline: true };
  const { data: sess } = await s.auth.getSession();
  const res = await fetch(`${CONFIG.supabaseUrl}/functions/v1/order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: CONFIG.supabaseAnonKey,
      Authorization: `Bearer ${sess.session?.access_token || CONFIG.supabaseAnonKey}`,
    },
    body: JSON.stringify(order),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Не удалось отправить заказ');
  return { ok: true, ...(await res.json()) };
}

export async function myOrders() {
  const s = await supa();
  if (!s) return [];
  const { data, error } = await s.from('orders').select('number,created_at,status,items,total_byn,delivery,payment').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export const STATUS = {
  new: 'Новый', accepted: 'Принят', in_work: 'В работе', ready: 'Готов', sent: 'Отправлен', done: 'Получен', canceled: 'Отменён',
};
