import { initLayout, ICONS, esc, observeReveal, toast, priceHtml } from '../layout.js';
import { JigViewer, renderThumb, webglAvailable } from '../jig3d.js';
import { DEFAULT_CFG, normalizeCfg, describe, addToCart, constructorUrl, formatPrice, priceOf } from '../store.js';
import { assetUrl } from '../data.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger.js';

gsap.registerPlugin(ScrollTrigger);

const catalog = await initLayout();
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- 3D-история ----------
const holder = document.getElementById('storyCanvas');
let viewer = null;
let curKey = '';
const setCfg = (patch) => {
  const cfg = normalizeCfg({ ...DEFAULT_CFG, ...patch }, catalog);
  const key = JSON.stringify(cfg);
  if (key === curKey || !viewer) return;
  curKey = key;
  viewer.setConfig(cfg, catalog);
};

if (webglAvailable()) {
  viewer = new JigViewer(holder, { distance: 9.5, fill: 0.9 });
  setCfg({});
  holder.classList.add('ready');
} else {
  holder.innerHTML = `<img src="${assetUrl('assets/img/gallery/uralka-red-1.jpg')}" alt="Мормышка-уралка с красным бисером" class="story-fallback">`;
}

// подписи-чипы в главах
const fill = (sel, items) => {
  const box = document.querySelector(sel);
  if (box) box.innerHTML = items.map((t, i) => `<span class="chip" data-i="${i}">${t}</span>`).join('');
};
fill('[data-chips="shape"]', catalog.shapes.map(s => esc(s.name)));
fill('[data-chips="coating"]', catalog.coatings.map(c => `<span class="dot" style="background:${esc(c.hex)}"></span>${esc(c.name)}`));
const beadShow = [
  { label: 'С чёрной серединкой', cfg: { bead: 'red-core', beadShape: 'round', pendant: 'none' } },
  { label: 'Кошачий глаз', cfg: { bead: 'ce-green', beadShape: 'round', pendant: 'none' } },
  { label: 'Гранёный', cfg: { bead: 'amber', beadShape: 'faceted', pendant: 'none' } },
  { label: 'Куб + подвеска', cfg: { bead: 'fl-orange', beadShape: 'cube', pendant: 'white' } },
];
fill('[data-chips="bead"]', beadShow.map(b => b.label));
fill('[data-chips="hook"]', catalog.sizes.map(s => `${String(s.mm).replace('.', ',')} мм → ${esc(s.hook)}`));

const mark = (sel, i) => document.querySelectorAll(`${sel} .chip`).forEach(c => c.classList.toggle('active', Number(c.dataset.i) === i));

const mqDesk = matchMedia('(min-width: 900px)');

if (viewer) {
  // позы модели по главам
  const P = mqDesk.matches ? [
    { ry: -0.45, rx: 0.12, rz: 0.06, x: 0, y: 0, s: 1 },
    { ry: 0.35, rx: 0.05, rz: -0.04, x: 0, y: 0, s: 1.05 },
    { ry: -0.9, rx: -0.12, rz: 0.08, x: 0, y: -0.05, s: 1.12 },
    { ry: 0.25, rx: 0.1, rz: -0.06, x: 1.0, y: -0.2, s: 1.75 },
    { ry: -0.35, rx: 0.15, rz: 0.18, x: 1.2, y: 0.2, s: 1.45 },
  ] : [
    { ry: -0.45, rx: 0.12, rz: 0.06, x: 0, y: 0, s: 1 },
    { ry: 0.35, rx: 0.05, rz: -0.04, x: 0, y: 0, s: 1 },
    { ry: -0.9, rx: -0.12, rz: 0.08, x: 0, y: 0, s: 1.05 },
    { ry: 0.25, rx: 0.1, rz: -0.06, x: 0.8, y: -0.15, s: 1.45 },
    { ry: -0.35, rx: 0.15, rz: 0.18, x: 0.9, y: 0.15, s: 1.3 },
  ];
  const state = { ...P[0] };
  const apply = () => {
    viewer.pivot.rotation.set(state.rx, state.ry, state.rz);
    viewer.pivot.position.set(state.x, state.y, 0);
    viewer.pivot.scale.setScalar(state.s);
  };
  apply();

  if (!reduce) {
    const tl = gsap.timeline({
      defaults: { ease: 'power1.inOut', duration: 1 },
      scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 1.1 },
      onUpdate: apply,
    });
    P.slice(1).forEach(p => tl.to(state, { ...p }));
  }

  const chapters = [...document.querySelectorAll('.chapter')];
  const progress = document.querySelector('.story-progress i');
  const counter = document.querySelector('.story-count b');
  const setChapter = n => {
    chapters.forEach((c, i) => c.classList.toggle('active', i === n));
    if (counter) counter.textContent = String(Math.max(1, n)).padStart(2, '0');
    document.querySelector('.story-hud')?.classList.toggle('show', n > 0);
  };
  chapters.forEach((el, n) => {
    ScrollTrigger.create({
      trigger: el, start: 'top 55%', end: 'bottom 45%',
      onToggle: self => { if (self.isActive) setChapter(n); },
      onUpdate: self => {
        if (n === 0) { setCfg({}); return; }
        if (n === 1) { const i = Math.min(catalog.shapes.length - 1, Math.floor(self.progress * catalog.shapes.length)); setCfg({ shape: catalog.shapes[i].id }); mark('[data-chips="shape"]', i); }
        if (n === 2) { const i = Math.min(catalog.coatings.length - 1, Math.floor(self.progress * catalog.coatings.length)); setCfg({ shape: 'uralka', coating: catalog.coatings[i].id }); mark('[data-chips="coating"]', i); }
        if (n === 3) { const i = Math.min(beadShow.length - 1, Math.floor(self.progress * beadShow.length)); setCfg({ shape: 'kaplya', coating: 'silver', ...beadShow[i].cfg }); mark('[data-chips="bead"]', i); }
        if (n === 4) { const i = Math.min(catalog.sizes.length - 1, Math.floor(self.progress * catalog.sizes.length)); setCfg({ size: catalog.sizes[i].mm, pendant: 'white' }); mark('[data-chips="hook"]', i); }
      },
    });
  });
  ScrollTrigger.create({
    trigger: '#story', start: 'top top', end: 'bottom bottom',
    onUpdate: self => { if (progress) progress.style.transform = `scaleX(${self.progress})`; },
  });
  setChapter(0);
}

// ---------- в наличии ----------
const stockBox = document.getElementById('stockGrid');
const fmt = b => formatPrice(b);
function stockCard(item) {
  const cfg = normalizeCfg(item.config, catalog);
  const d = describe(cfg, catalog);
  const price = item.price ?? priceOf(cfg, catalog);
  return `<article class="card reveal">
    <div class="card-media">${item.photo ? `<img class="photo" src="${esc(assetUrl(item.photo))}" alt="${esc(item.title)}" loading="lazy">` : `<img data-thumb='${esc(JSON.stringify(cfg))}' alt="${esc(item.title)}" class="skeleton">`}
      <span class="tag">В наличии${item.qty ? ' · ' + item.qty + ' шт' : ''}</span></div>
    <div class="card-body">
      <div class="card-title">${esc(item.title)}</div>
      <div class="card-sub">${esc(d.title)} · ${esc(d.line)}</div>
      <div class="card-foot">${priceHtml(price, fmt)}
        <div style="display:flex;gap:6px">
          <a class="btn btn-sm btn-icon" href="${constructorUrl(cfg)}" aria-label="Открыть в конструкторе">${ICONS.edit}</a>
          <button class="btn btn-sm btn-primary" data-add='${esc(JSON.stringify({ cfg, stockId: item.id, title: item.title }))}'>${ICONS.bag}В корзину</button>
        </div></div>
    </div></article>`;
}
async function hydrateThumbs(root) {
  for (const img of root.querySelectorAll('img[data-thumb]')) {
    const cfg = JSON.parse(img.dataset.thumb);
    img.src = await renderThumb(cfg, catalog);
    img.classList.remove('skeleton');
    img.removeAttribute('data-thumb');
  }
}
function renderStock() {
  if (!stockBox) return;
  const items = (catalog.stock || []).slice(0, 4);
  if (!items.length) { document.getElementById('stock')?.remove(); return; }
  stockBox.innerHTML = items.map(stockCard).join('');
  observeReveal(stockBox);
  if (webglAvailable()) hydrateThumbs(stockBox);
}
renderStock();
addEventListener('pd:currency', renderStock);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-add]');
  if (!b) return;
  const { cfg, stockId, title } = JSON.parse(b.dataset.add);
  addToCart(cfg, 1, { stockId, title });
  toast(`«${title}» в корзине`, ['cart.html', 'Открыть']);
});

// ---------- работы ----------
const works = document.getElementById('worksGrid');
if (works) {
  const g = (catalog.gallery || []).slice(0, 6);
  works.innerHTML = g.map((w, i) => `<a class="work reveal" style="--d:${i * 0.06}s" href="gallery.html">
    <img src="${esc(assetUrl(w.img))}" alt="${esc(w.title)}" loading="lazy"><span>${esc(w.title)}</span></a>`).join('');
  observeReveal(works);
}

// ---------- FAQ ----------
const faq = document.getElementById('faqList');
if (faq) {
  faq.innerHTML = (catalog.faq || []).slice(0, 5).map(f => `<details><summary>${esc(f.q)}<i></i></summary><div class="acc-body">${esc(f.a)}</div></details>`).join('');
}
