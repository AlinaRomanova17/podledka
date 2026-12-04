import { initLayout, ICONS, esc, toast, observeReveal, priceHtml } from '../layout.js';
import { renderThumb, webglAvailable } from '../jig3d.js';
import { normalizeCfg, describe, addToCart, constructorUrl, formatPrice, priceOf, loadRate, getCurrency } from '../store.js';
import { assetUrl } from '../data.js';

const catalog = await initLayout();
if (getCurrency() === 'RUB') await loadRate();
const params = new URLSearchParams(location.search);
let tab = params.get('tab') === 'stock' ? 'stock' : 'works';
let shape = 'all';
const grid = document.getElementById('galleryGrid');

function renderControls() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
  document.getElementById('shapeFilter').innerHTML = [['all', 'Все формы'], ...catalog.shapes.map(s => [s.id, s.name])]
    .map(([id, n]) => `<button class="chip" data-shape="${esc(id)}" aria-pressed="${shape === id}">${esc(n)}</button>`).join('');
}

function render() {
  renderControls();
  if (tab === 'works') {
    const list = (catalog.gallery || []).filter(g => shape === 'all' || g.config?.shape === shape);
    grid.className = 'masonry';
    grid.innerHTML = list.length ? list.map((g, i) => `<figure class="m-item reveal" style="--d:${(i % 6) * 0.05}s">
      <button class="m-photo" data-lightbox="${i}" aria-label="Открыть фото"><img src="${esc(assetUrl(g.img))}" alt="${esc(g.title)}" loading="lazy"></button>
      <figcaption><span>${esc(g.title)}</span>${g.config ? `<a class="link-arrow small" href="${constructorUrl(normalizeCfg(g.config, catalog))}">Собрать похожую ${ICONS.arrow}</a>` : ''}</figcaption></figure>`).join('')
      : `<div class="empty"><h3>Скоро здесь будут фото</h3><p>Мастер добавит работы этой формы. А пока — соберите свою в конструкторе.</p><a class="btn btn-primary" href="constructor.html">Открыть конструктор</a></div>`;
    grid._list = list;
  } else {
    const list = (catalog.stock || []).filter(s => shape === 'all' || s.config?.shape === shape);
    grid.className = 'cards';
    grid.innerHTML = list.length ? list.map(item => {
      const cfg = normalizeCfg(item.config, catalog);
      const d = describe(cfg, catalog);
      return `<article class="card reveal"><div class="card-media">${item.photo ? `<img class="photo" src="${esc(assetUrl(item.photo))}" alt="${esc(item.title)}" loading="lazy">` : `<img data-thumb='${esc(JSON.stringify(cfg))}' alt="${esc(item.title)}" class="skeleton">`}
        <span class="tag">${item.qty ? item.qty + ' шт' : 'В наличии'}</span></div>
        <div class="card-body"><div class="card-title">${esc(item.title)}</div><div class="card-sub">${esc(d.title)} · ${esc(d.line)}</div>
        <div class="card-foot">${priceHtml(item.price ?? priceOf(cfg, catalog), b => formatPrice(b))}
          <button class="btn btn-sm btn-primary" data-add='${esc(JSON.stringify({ cfg, stockId: item.id, title: item.title }))}'>${ICONS.bag}В корзину</button></div></div></article>`;
    }).join('') : `<div class="empty"><h3>Сейчас ничего нет в наличии</h3><p>Любую мормышку можно заказать — мастер изготовит её за 1–2 недели.</p><a class="btn btn-primary" href="constructor.html">Собрать под заказ</a></div>`;
    if (webglAvailable()) grid.querySelectorAll('img[data-thumb]').forEach(async img => { img.src = await renderThumb(JSON.parse(img.dataset.thumb), catalog); img.classList.remove('skeleton'); });
  }
  observeReveal(grid);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]');
  if (t) { tab = t.dataset.tab; history.replaceState(null, '', tab === 'stock' ? '?tab=stock' : location.pathname); render(); }
  const s = e.target.closest('[data-shape]');
  if (s) { shape = s.dataset.shape; render(); }
  const a = e.target.closest('[data-add]');
  if (a) { const { cfg, stockId, title } = JSON.parse(a.dataset.add); addToCart(cfg, 1, { stockId, title }); toast(`«${title}» в корзине`, ['cart.html', 'Открыть']); }
  const l = e.target.closest('[data-lightbox]');
  if (l) openLightbox(Number(l.dataset.lightbox));
});

// лайтбокс
const lb = document.createElement('div');
lb.className = 'lightbox';
lb.setAttribute('role', 'dialog');
lb.setAttribute('aria-modal', 'true');
lb.innerHTML = `<button class="icon-btn close" aria-label="Закрыть">${ICONS.close}</button><figure><img alt=""><figcaption></figcaption></figure>`;
document.body.appendChild(lb);
function openLightbox(i) {
  const g = grid._list[i];
  if (!g) return;
  lb.querySelector('img').src = assetUrl(g.img);
  lb.querySelector('img').alt = g.title;
  lb.querySelector('figcaption').innerHTML = `<span>${esc(g.title)}</span>${g.config ? `<a class="btn btn-sm btn-primary" href="${constructorUrl(normalizeCfg(g.config, catalog))}">Собрать похожую</a>` : ''}`;
  lb.classList.add('open');
  lb.querySelector('.close').focus();
}
const closeLb = () => lb.classList.remove('open');
lb.addEventListener('click', e => { if (e.target === lb || e.target.closest('.close')) closeLb(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLb(); });

addEventListener('pd:currency', () => tab === 'stock' && render());
render();
