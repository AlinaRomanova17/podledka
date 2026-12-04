import { initLayout, ICONS, esc } from '../layout.js';
import { renderThumb, webglAvailable } from '../jig3d.js';
import { getCart, setCartQty, removeFromCart, describe, priceOf, formatPrice, normalizeCfg, loadRate, getCurrency } from '../store.js';

const catalog = await initLayout();
if (getCurrency() === 'RUB') await loadRate();
const box = document.getElementById('cartBox');

export function cartTotals(items) {
  let sum = 0, unknown = 0, count = 0;
  for (const i of items) {
    const p = priceOf(normalizeCfg(i.cfg, catalog), catalog);
    count += i.qty;
    if (p == null) unknown += i.qty; else sum += p * i.qty;
  }
  return { sum, unknown, count };
}

function render() {
  const items = getCart();
  if (!items.length) {
    box.innerHTML = `<div class="empty reveal in"><h3>Корзина пока пустая</h3><p>Соберите мормышку в конструкторе или выберите готовую из наличия.</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="constructor.html">Собрать мормышку</a><a class="btn" href="gallery.html">Смотреть наличие</a></div></div>`;
    return;
  }
  const t = cartTotals(items);
  box.innerHTML = `<div class="cart-layout">
    <ul class="cart-list">${items.map(i => {
      const cfg = normalizeCfg(i.cfg, catalog);
      const d = describe(cfg, catalog);
      const p = priceOf(cfg, catalog);
      return `<li class="cart-item" data-key="${esc(i.key)}">
        <div class="ci-thumb"><img data-thumb='${esc(JSON.stringify(cfg))}' alt="" class="skeleton"></div>
        <div class="ci-info">
          <div class="card-title">${esc(i.title && i.stockId ? i.title : d.title)}</div>
          <div class="card-sub">${esc(d.line)}${i.stockId ? ' · из наличия' : ''}</div>
          <div class="ci-actions">
            <a class="btn btn-sm" href="constructor.html?edit=${encodeURIComponent(i.key)}">${ICONS.edit}Изменить</a>
            <button class="btn btn-sm btn-icon" data-remove aria-label="Удалить">${ICONS.trash}</button>
          </div>
        </div>
        <div class="ci-right">
          <div class="qty"><button data-q="-1" aria-label="Меньше">−</button><input type="number" min="1" max="999" value="${i.qty}" aria-label="Количество"><button data-q="1" aria-label="Больше">+</button></div>
          <div class="ci-price">${p == null ? '<span class="price tbd">Цена уточняется</span>' : `<span class="price">${formatPrice(p * i.qty)}</span><small>${formatPrice(p)} / шт</small>`}</div>
        </div>
      </li>`;
    }).join('')}</ul>
    <aside class="cart-sum glass">
      <h2 class="h-md">Итого</h2>
      <dl><div><dt>Мормышек</dt><dd>${t.count} шт</dd></div>
      ${t.sum ? `<div><dt>Сумма</dt><dd>${formatPrice(t.sum)}${t.unknown ? ' + уточняется' : ''}</dd></div>` : `<div><dt>Сумма</dt><dd>подтвердит мастер</dd></div>`}
      <div><dt>Доставка</dt><dd>по тарифам почты / СДЭК</dd></div></dl>
      <a class="btn btn-primary" href="checkout.html" style="width:100%">Оформить заказ ${ICONS.arrow}</a>
      <p class="muted small">Онлайн-оплаты нет: мастер свяжется с вами, подтвердит заказ и сроки. Оплата при получении, наложенным платежом или переводом.</p>
    </aside></div>`;
  if (webglAvailable()) box.querySelectorAll('img[data-thumb]').forEach(async img => {
    img.src = await renderThumb(JSON.parse(img.dataset.thumb), catalog, 300, 220);
    img.classList.remove('skeleton');
  });
}

box.addEventListener('click', e => {
  const li = e.target.closest('.cart-item');
  if (!li) return;
  const key = li.dataset.key;
  if (e.target.closest('[data-remove]')) {
    li.classList.add('leaving');
    setTimeout(() => removeFromCart(key), 280);
  }
  const q = e.target.closest('[data-q]');
  if (q) setCartQty(key, Number(li.querySelector('input').value) + Number(q.dataset.q));
});
box.addEventListener('change', e => {
  const li = e.target.closest('.cart-item');
  if (li && e.target.matches('input')) setCartQty(li.dataset.key, parseInt(e.target.value, 10) || 1);
});
addEventListener('pd:cart', render);
addEventListener('pd:currency', render);
render();
