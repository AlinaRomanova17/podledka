// Простые страницы: доставка, FAQ, контакты, «заказ принят», политика, 404.
import { initLayout, ICONS, esc, contactLinks, toast, observeReveal } from '../layout.js';
import { getLocalOrders } from '../store.js';

const catalog = await initLayout();
const s = catalog.settings || {};

// FAQ целиком
const faq = document.getElementById('faqAll');
if (faq) faq.innerHTML = (catalog.faq || []).map(f => `<details><summary>${esc(f.q)}<i></i></summary><div class="acc-body">${esc(f.a)}</div></details>`).join('');

// контакты
const cc = document.getElementById('contactCards');
if (cc) {
  const l = contactLinks(s);
  const items = [
    l.phone && ['Позвонить', s.phone, l.phone, ICONS.phone],
    l.telegram && ['Telegram', '@' + s.telegram.replace(/^@/, ''), l.telegram, ICONS.telegram],
    l.viber && ['Viber', s.phone || s.viber, l.viber, ICONS.viber],
    l.whatsapp && ['WhatsApp', s.phone || s.whatsapp, l.whatsapp, ICONS.whatsapp],
    l.email && ['Почта', s.email, l.email, ICONS.mail],
  ].filter(Boolean);
  cc.innerHTML = items.map(([t, v, h, i], n) => `<a class="contact-card glass reveal" style="--d:${n * 0.06}s" href="${h}" ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>
    <span class="cc-icon">${i}</span><span class="cc-t">${esc(t)}</span><span class="cc-v">${esc(v)}</span><span class="cc-go">${ICONS.arrow}</span></a>`).join('');
  document.querySelectorAll('[data-city]').forEach(e => { e.textContent = s.city || ''; });
  observeReveal(cc);
}

// заказ принят
const th = document.getElementById('thanksBox');
if (th) {
  const p = new URLSearchParams(location.search);
  const num = p.get('n') || '';
  document.getElementById('orderNum').textContent = num;
  if (p.get('send')) {
    const o = getLocalOrders().find(x => x.number === num);
    if (o) {
      const text = [
        `Заказ ${o.number} с сайта «Подлёдка»`,
        ...o.items.map((i, k) => `${k + 1}. ${i.title} — ${i.line} × ${i.qty}`),
        '',
        `Имя: ${o.name}`, `Телефон: ${o.phone}`, `Email: ${o.email}`,
        `Доставка: ${o.delivery}${o.address ? ', ' + o.address : ''}`, `Оплата: ${o.payment}`,
        o.comment ? `Комментарий: ${o.comment}` : '',
      ].filter(x => x !== null).join('\n');
      const l = contactLinks(s);
      const enc = encodeURIComponent(text);
      const btns = [
        l.telegram && `<a class="btn btn-primary" href="https://t.me/share/url?url=${encodeURIComponent(location.origin)}&text=${enc}" target="_blank" rel="noopener">${ICONS.telegram}Telegram</a>`,
        l.whatsapp && `<a class="btn" href="${l.whatsapp}?text=${enc}" target="_blank" rel="noopener">${ICONS.whatsapp}WhatsApp</a>`,
        s.viber && `<a class="btn" href="viber://forward?text=${enc}">${ICONS.viber}Viber</a>`,
        l.email && `<a class="btn" href="${l.email}?subject=${encodeURIComponent('Заказ ' + o.number)}&body=${enc}">${ICONS.mail}Почта</a>`,
      ].filter(Boolean).join('');
      document.getElementById('sendBox').innerHTML = `<div class="send glass">
        <h2 class="h-md">Остался один шаг</h2>
        <p class="muted">Отправьте заказ мастеру в удобный мессенджер — текст уже готов. ${s.telegram ? `В Telegram выберите чат <b>@${esc(s.telegram.replace(/^@/, ''))}</b>.` : ''}</p>
        <pre class="order-text">${esc(text)}</pre>
        <div class="send-btns">${btns}<button class="btn" id="copyOrder">Скопировать текст</button></div></div>`;
      document.getElementById('copyOrder').addEventListener('click', async () => { await navigator.clipboard.writeText(text); toast('Текст заказа скопирован'); });
    }
  }
}
