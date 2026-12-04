import { initLayout, ICONS, esc, toast } from '../layout.js';
import { renderThumb, webglAvailable } from '../jig3d.js';
import { getCart, clearCart, describe, priceOf, formatPrice, normalizeCfg, getProfile, saveProfile, saveLocalOrder, loadRate, getCurrency } from '../store.js';
import { backendReady, sendOrder, orderNumber, currentUser } from '../backend.js';

const catalog = await initLayout();
if (getCurrency() === 'RUB') await loadRate();
const items = getCart();
const form = document.getElementById('orderForm');
const $ = s => form.querySelector(s);

if (!items.length) {
  document.getElementById('checkoutBox').innerHTML = `<div class="empty"><h3>В корзине ничего нет</h3><p>Сначала соберите мормышку или выберите из наличия.</p><a class="btn btn-primary" href="constructor.html">Открыть конструктор</a></div>`;
  throw new Error('empty cart');
}

const DELIVERY = {
  BY: [
    ['pickup', 'Самовывоз', `${catalog.settings.city || 'Рогачёв'}, по договорённости`],
    ['belpost', 'Белпочта', 'В отделение по индексу'],
    ['europost', 'Европочта', 'В пункт выдачи'],
  ],
  RU: [
    ['belpost_int', 'Белпочта', 'Международное отправление'],
    ['cdek', 'СДЭК', 'До пункта выдачи'],
  ],
};
const PAYMENT = {
  pickup: [['cash', 'При получении', 'Наличными или переводом при встрече']],
  default: [['cod', 'Наложенный платёж', 'Оплата на почте при получении'], ['transfer', 'Переводом', 'Реквизиты пришлёт мастер']],
};

function renderDelivery() {
  const country = $('[name=country]:checked').value;
  const opts = DELIVERY[country];
  const prev = $('[name=delivery]:checked')?.value;
  $('#deliveryOpts').innerHTML = opts.map(([v, n, s], i) => `<label class="radio-card"><input type="radio" name="delivery" value="${v}" ${(prev ? prev === v : i === 0) ? 'checked' : ''}><b>${n}</b><small>${s}</small></label>`).join('');
  if (!$('[name=delivery]:checked')) $('[name=delivery]').checked = true;
  renderPayment();
}
function renderPayment() {
  const del = $('[name=delivery]:checked').value;
  const opts = PAYMENT[del] || PAYMENT.default;
  const prev = $('[name=payment]:checked')?.value;
  $('#paymentOpts').innerHTML = opts.map(([v, n, s], i) => `<label class="radio-card"><input type="radio" name="payment" value="${v}" ${(opts.some(o => o[0] === prev) ? prev === v : i === 0) ? 'checked' : ''}><b>${n}</b><small>${s}</small></label>`).join('');
  const addr = $('#addressField');
  addr.hidden = del === 'pickup';
  const ph = { belpost: 'Индекс, город, улица, дом, квартира', europost: 'Город и номер пункта Европочты', belpost_int: 'Индекс, город, улица, дом, квартира', cdek: 'Город и адрес пункта СДЭК' };
  $('[name=address]').placeholder = ph[del] || '';
}
form.addEventListener('change', e => {
  if (e.target.name === 'country') renderDelivery();
  if (e.target.name === 'delivery') renderPayment();
});

// предзаполнение
const prof = getProfile();
['name', 'phone', 'email', 'address'].forEach(k => { if (prof[k]) $(`[name=${k}]`).value = prof[k]; });
if (prof.country === 'RU') $('[name=country][value=RU]').checked = true;
currentUser().then(u => { if (u?.email && !$('[name=email]').value) $('[name=email]').value = u.email; });
renderDelivery();

// сводка
let sum = 0, unknown = 0;
const lines = items.map(i => {
  const cfg = normalizeCfg(i.cfg, catalog);
  const d = describe(cfg, catalog);
  const p = priceOf(cfg, catalog);
  if (p == null) unknown += i.qty; else sum += p * i.qty;
  return { cfg, d, p, qty: i.qty, title: i.stockId && i.title ? i.title : d.title, stockId: i.stockId || null };
});
document.getElementById('orderSummary').innerHTML = `
  <h2 class="h-md">Ваш заказ</h2>
  <ul class="sum-items">${lines.map(l => `<li><img data-thumb='${esc(JSON.stringify(l.cfg))}' alt="" class="skeleton"><div><b>${esc(l.title)}</b><small>${esc(l.d.line)}</small></div><span>× ${l.qty}</span></li>`).join('')}</ul>
  <dl><div><dt>Сумма</dt><dd>${sum ? formatPrice(sum) + (unknown ? ' + уточняется' : '') : 'подтвердит мастер'}</dd></div><div><dt>Доставка</dt><dd>по тарифу перевозчика</dd></div></dl>
  <a href="cart.html" class="link-arrow small">${ICONS.edit} Изменить корзину</a>`;
const thumbs = [];
if (webglAvailable()) document.querySelectorAll('#orderSummary img[data-thumb]').forEach(async (img, i) => {
  const url = await renderThumb(JSON.parse(img.dataset.thumb), catalog, 360, 260);
  img.src = url; img.classList.remove('skeleton');
  thumbs[i] = url;
});

// валидация
const rules = {
  name: v => v.trim().length >= 2 || 'Укажите имя',
  phone: v => {
    const d = v.replace(/\D/g, '');
    return (/^(375\d{9}|7\d{10}|80\d{9}|8\d{10})$/.test(d)) || 'Телефон в формате +375 XX XXX-XX-XX или +7 XXX XXX-XX-XX';
  },
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Проверьте email',
  address: v => $('[name=delivery]:checked').value === 'pickup' || v.trim().length >= 5 || 'Укажите адрес или пункт выдачи',
};
function check(name) {
  const el = $(`[name=${name}]`);
  const r = rules[name](el.value);
  const err = form.querySelector(`[data-err="${name}"]`);
  el.classList.toggle('invalid', r !== true);
  el.setAttribute('aria-invalid', String(r !== true));
  if (err) err.textContent = r === true ? '' : r;
  return r === true;
}
Object.keys(rules).forEach(n => {
  const el = $(`[name=${n}]`);
  el.addEventListener('blur', () => el.value && check(n));
  el.addEventListener('input', () => el.classList.contains('invalid') && check(n));
});

form.addEventListener('submit', async e => {
  e.preventDefault();
  if ($('[name=company]').value) return; // ловушка для ботов
  const ok = Object.keys(rules).map(check).every(Boolean);
  const consent = $('[name=consent]');
  form.querySelector('[data-err="consent"]').textContent = consent.checked ? '' : 'Нужно согласие на обработку данных';
  if (!ok || !consent.checked) {
    form.querySelector('.invalid, [name=consent]:not(:checked)')?.focus();
    return;
  }
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>Отправляем…';

  const fd = new FormData(form);
  const del = DELIVERY[fd.get('country')].find(d => d[0] === fd.get('delivery'));
  const payAll = [...PAYMENT.pickup, ...PAYMENT.default];
  const order = {
    number: orderNumber(),
    created_at: new Date().toISOString(),
    name: fd.get('name').trim(), phone: fd.get('phone').trim(), email: fd.get('email').trim().toLowerCase(),
    country: fd.get('country'), delivery: `${del[1]}${fd.get('country') === 'RU' ? ' (Россия)' : ''}`,
    address: fd.get('delivery') === 'pickup' ? '' : fd.get('address').trim(),
    payment: payAll.find(p => p[0] === fd.get('payment'))?.[1] || '',
    comment: fd.get('comment').trim(),
    currency: getCurrency(),
    total_byn: unknown ? null : Math.round(sum * 100) / 100,
    items: lines.map(l => ({ title: l.title, line: l.d.line, qty: l.qty, price_byn: l.p, cfg: l.cfg, stock_id: l.stockId })),
    images: thumbs.filter(Boolean).slice(0, 6),
    status: 'new',
  };
  saveProfile({ name: order.name, phone: order.phone, email: order.email, address: order.address, country: order.country });

  try {
    if (backendReady()) {
      const r = await sendOrder(order);
      order.number = r.number || order.number;
      saveLocalOrder({ ...order, images: undefined, synced: true });
      clearCart();
      location.href = `thanks.html?n=${encodeURIComponent(order.number)}`;
    } else {
      saveLocalOrder({ ...order, images: undefined, synced: false });
      clearCart();
      location.href = `thanks.html?n=${encodeURIComponent(order.number)}&send=1`;
    }
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = `Отправить заказ ${ICONS.arrow}`;
    toast(err.message || 'Не получилось отправить. Попробуйте ещё раз.');
  }
});
