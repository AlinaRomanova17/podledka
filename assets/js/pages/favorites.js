import { initLayout, ICONS, esc, toast, priceHtml } from '../layout.js';
import { renderThumb, webglAvailable } from '../jig3d.js';
import { getFavs, toggleFav, addToCart, describe, priceOf, formatPrice, normalizeCfg, constructorUrl, loadRate, getCurrency } from '../store.js';

const catalog = await initLayout();
if (getCurrency() === 'RUB') await loadRate();
const box = document.getElementById('favBox');

function render() {
  const favs = getFavs();
  if (!favs.length) {
    box.innerHTML = `<div class="empty"><h3>В избранном пусто</h3><p>Нажмите на сердечко в конструкторе, чтобы сохранить понравившуюся сборку.</p><a class="btn btn-primary" href="constructor.html">Открыть конструктор</a></div>`;
    return;
  }
  box.innerHTML = `<div class="cards">${favs.map(f => {
    const cfg = normalizeCfg(f.cfg, catalog);
    const d = describe(cfg, catalog);
    return `<article class="card" data-key="${esc(f.key)}">
      <button class="icon-btn fav-btn on" data-unfav aria-label="Убрать из избранного">${ICONS.heart}</button>
      <div class="card-media"><img data-thumb='${esc(JSON.stringify(cfg))}' alt="${esc(d.title)}" class="skeleton"></div>
      <div class="card-body"><div class="card-title">${esc(d.title)}</div><div class="card-sub">${esc(d.line)}</div>
        <div class="card-foot">${priceHtml(priceOf(cfg, catalog), b => formatPrice(b))}
          <div style="display:flex;gap:6px"><a class="btn btn-sm btn-icon" href="${constructorUrl(cfg)}" aria-label="Открыть в конструкторе">${ICONS.edit}</a>
          <button class="btn btn-sm btn-primary" data-cart>${ICONS.bag}В корзину</button></div></div></div></article>`;
  }).join('')}</div>`;
  if (webglAvailable()) box.querySelectorAll('img[data-thumb]').forEach(async img => {
    img.src = await renderThumb(JSON.parse(img.dataset.thumb), catalog);
    img.classList.remove('skeleton');
  });
}

box.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  const f = getFavs().find(x => x.key === card.dataset.key);
  if (!f) return;
  if (e.target.closest('[data-unfav]')) { toggleFav(f.cfg); toast('Убрано из избранного'); }
  if (e.target.closest('[data-cart]')) { addToCart(f.cfg, 1, { title: describe(f.cfg, catalog).title }); toast('Добавлено в корзину', ['cart.html', 'Открыть']); }
});
addEventListener('pd:fav', render);
addEventListener('pd:currency', render);
render();
