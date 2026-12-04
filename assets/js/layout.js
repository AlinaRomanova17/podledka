// Общие элементы всех страниц: шапка, меню, подвал, нижняя панель, туман, тосты, анимации появления.
import { loadCatalog } from './data.js';
import { cartCount, getFavs, getCurrency, setCurrency, loadRate } from './store.js';

export const ICONS = {
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 8h16M4 16h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="15" r="4"/><path d="M12 11V3M8 5l4-2 4 2"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.7 4.3L2.9 11.2c-1.2.5-1.2 1.2-.2 1.5l4.6 1.4 1.7 5.4c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.2-2.1 4.6 3.4c.8.5 1.4.2 1.6-.8l3-14.1c.3-1.3-.5-1.8-1.5-1.4zM8.5 13.7l9.6-6.1c.5-.3.9-.1.5.2l-8 7.3-.3 3.3z"/></svg>',
  viber: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8c-5 0-8.2 1.6-8.2 7.9 0 3.4 1 5.5 3 6.6v3.6l3.1-2.8c.7.1 1.4.1 2.1.1 5 0 8.2-1.6 8.2-7.5S17 2.8 12 2.8z"/><path d="M9 7.5c.4 2.8 2.6 5.3 5.6 6.2l1-1.2-1.8-1.1-.8.7a4 4 0 0 1-2-2l.7-.8L10.6 7.5z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8c.2 3 3.1 6.1 6.5 6.6l.9-1.5-1.9-1-.9.8A4.3 4.3 0 0 1 11.3 10l.8-.8-.9-2z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  rotate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
};

const LURE = '<svg class="logo-lure" viewBox="0 0 10 20" aria-hidden="true"><line x1="5" y1="0" x2="5" y2="8" stroke="currentColor" stroke-width=".9"/><path d="M5 7.6C7.1 9.6 7.5 13.6 5 15.8 2.5 13.6 2.9 9.6 5 7.6z" fill="#7d868d"/><circle cx="5" cy="16.8" r="2.6" fill="#e3192f"/></svg>';
export const LOGO = `<a class="logo" href="index.html" aria-label="Подлёдка — на главную"><span class="logo-word">подлёдка</span>${LURE}</a>`;

const NAV = [
  ['constructor.html', 'Конструктор'],
  ['gallery.html', 'Галерея'],
  ['delivery.html', 'Доставка и оплата'],
  ['faq.html', 'FAQ'],
  ['contacts.html', 'Контакты'],
];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const page = () => (location.pathname.split('/').pop() || 'index.html').replace(/^$/, 'index.html');
const cur = href => (page() === href || (page() === '' && href === 'index.html') ? ' aria-current="page"' : '');

export function contactLinks(s) {
  const tel = (s.phone || '').replace(/[^\d+]/g, '');
  return {
    phone: tel ? `tel:${tel}` : '',
    viber: s.viber ? `viber://chat?number=${encodeURIComponent(s.viber.replace(/[^\d+]/g, '').replace(/^(?!\+)/, '+'))}` : '',
    whatsapp: s.whatsapp ? `https://wa.me/${s.whatsapp.replace(/\D/g, '')}` : '',
    telegram: s.telegram ? `https://t.me/${s.telegram.replace(/^@/, '')}` : '',
    email: s.email ? `mailto:${s.email}` : '',
  };
}

function socials(s) {
  const l = contactLinks(s);
  return [
    l.telegram && `<a href="${l.telegram}" target="_blank" rel="noopener" aria-label="Telegram">${ICONS.telegram}</a>`,
    l.viber && `<a href="${l.viber}" aria-label="Viber">${ICONS.viber}</a>`,
    l.whatsapp && `<a href="${l.whatsapp}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICONS.whatsapp}</a>`,
    l.phone && `<a href="${l.phone}" aria-label="Позвонить">${ICONS.phone}</a>`,
  ].filter(Boolean).join('');
}

function header() {
  const c = getCurrency();
  return `
  <div class="wrap">
    ${LOGO}
    <nav class="nav" aria-label="Основное меню">${NAV.map(([h, t]) => `<a href="${h}"${cur(h)}>${t}</a>`).join('')}</nav>
    <div class="header-actions">
      <div class="cur-toggle" role="group" aria-label="Валюта">
        <button type="button" data-cur="BYN" aria-pressed="${c === 'BYN'}">BYN</button>
        <button type="button" data-cur="RUB" aria-pressed="${c === 'RUB'}">RUB</button>
      </div>
      <a class="icon-btn hide-m" href="favorites.html" aria-label="Избранное">${ICONS.heart}<span class="badge" data-badge="fav"></span></a>
      <a class="icon-btn hide-m" href="account.html" aria-label="Личный кабинет">${ICONS.user}</a>
      <a class="icon-btn" href="cart.html" aria-label="Корзина">${ICONS.bag}<span class="badge" data-badge="cart"></span></a>
      <button class="icon-btn burger" type="button" aria-label="Открыть меню" aria-expanded="false">${ICONS.menu}</button>
    </div>
  </div>`;
}

function footer(s) {
  const l = contactLinks(s);
  return `
  <div class="wrap">
    <div class="footer-grid">
      <div>
        ${LOGO}
        <p style="margin:26px 0 0;max-width:34ch">Вольфрамовые мормышки ручной работы. Каждая собирается и паяется вручную в ${esc(s.city ? 'г. ' + s.city : 'Беларуси')}.</p>
        <div class="socials">${socials(s)}</div>
      </div>
      <div><h4>Магазин</h4><ul>
        <li><a href="constructor.html">Конструктор</a></li>
        <li><a href="gallery.html">Галерея и наличие</a></li>
        <li><a href="favorites.html">Избранное</a></li>
        <li><a href="cart.html">Корзина</a></li>
      </ul></div>
      <div><h4>Покупателям</h4><ul>
        <li><a href="delivery.html">Доставка и оплата</a></li>
        <li><a href="faq.html">Вопросы и ответы</a></li>
        <li><a href="account.html">Личный кабинет</a></li>
        <li><a href="privacy.html">Конфиденциальность</a></li>
      </ul></div>
      <div><h4>Связаться</h4><ul>
        ${l.phone ? `<li><a href="${l.phone}">${esc(s.phone)}</a></li>` : ''}
        ${l.email ? `<li><a href="${l.email}">${esc(s.email)}</a></li>` : ''}
        <li>${esc(s.city || '')}, Беларусь</li>
        <li>Доставка по Беларуси и в Россию</li>
      </ul></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} Подлёдка. Ручная работа.</span><span>Цены в BYN · для России — в RUB по курсу НБРБ</span></div>
  </div>`;
}

function tabbar() {
  return [
    ['index.html', 'Главная', ICONS.home],
    ['constructor.html', 'Собрать', ICONS.spark, 'cta'],
    ['favorites.html', 'Избранное', ICONS.heart, '', 'fav'],
    ['cart.html', 'Корзина', ICONS.bag, '', 'cart'],
    ['account.html', 'Кабинет', ICONS.user],
  ].map(([h, t, i, cls, b]) => `<a href="${h}"${cur(h)} class="${cls || ''}">${i}${b ? `<span class="badge" data-badge="${b}"></span>` : ''}<span>${t}</span></a>`).join('');
}

function mobileNav(s) {
  return `<button class="icon-btn mnav-close" type="button" aria-label="Закрыть меню">${ICONS.close}</button>
    <a href="index.html">Главная</a>
    ${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}
    <a href="account.html">Кабинет</a>
    <div class="mnav-foot socials">${socials(s)}</div>`;
}

export function updateBadges(animate = false) {
  const set = (name, n) => document.querySelectorAll(`[data-badge="${name}"]`).forEach(b => {
    const prev = b.textContent;
    b.textContent = n > 99 ? '99+' : n || '';
    b.classList.toggle('on', n > 0);
    if (animate && prev !== b.textContent && n > 0) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  });
  set('cart', cartCount());
  set('fav', getFavs().length);
}

export function toast(msg, link) {
  let box = document.querySelector('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="t-dot"></span><span>${esc(msg)}</span>${link ? `<a href="${link[0]}">${esc(link[1])}</a>` : ''}`;
  box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
}

export function observeReveal(root = document) {
  const els = root.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach(e => io.observe(e));
}

export function priceHtml(byn, fmt) {
  const s = fmt(byn);
  return s ? `<span class="price">${s}</span>` : '<span class="price tbd">Цена уточняется</span>';
}

// Инициализация страницы
export async function initLayout() {
  if (!document.querySelector('.fog')) {
    const fog = document.createElement('div');
    fog.className = 'fog';
    fog.innerHTML = '<div class="layer"><i></i><i></i><i></i><i></i></div>';
    document.body.prepend(fog);
  }
  const catalog = await loadCatalog();
  const s = catalog.settings || {};

  const h = document.createElement('header');
  h.className = 'site-header';
  h.innerHTML = header();
  document.body.prepend(h);
  document.body.prepend(document.querySelector('.fog'));

  const f = document.createElement('footer');
  f.className = 'site-footer';
  f.innerHTML = footer(s);
  document.body.appendChild(f);

  const tb = document.createElement('nav');
  tb.className = 'tabbar';
  tb.setAttribute('aria-label', 'Быстрое меню');
  tb.innerHTML = tabbar();
  document.body.appendChild(tb);

  const mn = document.createElement('div');
  mn.className = 'mnav';
  mn.setAttribute('aria-hidden', 'true');
  mn.innerHTML = mobileNav(s);
  document.body.appendChild(mn);
  const burger = h.querySelector('.burger');
  const toggleMenu = open => {
    mn.classList.toggle('open', open);
    mn.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    mn.querySelectorAll('a').forEach((a, i) => { a.style.transitionDelay = open ? `${0.04 * i + 0.05}s` : '0s'; });
  };
  burger.addEventListener('click', () => toggleMenu(true));
  mn.querySelector('.mnav-close').addEventListener('click', () => toggleMenu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); });

  h.querySelectorAll('[data-cur]').forEach(b => b.addEventListener('click', async () => {
    if (b.dataset.cur === 'RUB') await loadRate();
    setCurrency(b.dataset.cur);
    h.querySelectorAll('[data-cur]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  if (getCurrency() === 'RUB') loadRate().then(() => window.dispatchEvent(new CustomEvent('pd:currency')));

  const onScroll = () => {
    h.classList.toggle('scrolled', scrollY > 10);
    document.documentElement.style.setProperty('--sy', String(Math.round(scrollY)));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  updateBadges();
  addEventListener('pd:cart', () => updateBadges(true));
  addEventListener('pd:fav', () => updateBadges(true));
  addEventListener('storage', () => updateBadges());

  observeReveal();
  return catalog;
}
