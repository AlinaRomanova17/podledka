// Состояние в браузере: конфигурации, корзина, избранное, валюта, история заказов.
import { CONFIG } from './config.js';

export const DEFAULT_CFG = { shape: 'uralka', coating: 'black', size: 3, beadShape: 'round', bead: 'red-core', pendant: 'none' };
const KEYS = { shape: 's', coating: 'c', size: 't', beadShape: 'bs', bead: 'b', pendant: 'p' };

// ---------- конфигурация ----------
export function normalizeCfg(cfg, catalog) {
  const c = { ...DEFAULT_CFG, ...(cfg || {}) };
  const has = (list, id) => (catalog?.[list] || []).some(x => x.id === id);
  if (catalog) {
    if (!has('shapes', c.shape)) c.shape = catalog.shapes[0]?.id;
    if (!has('coatings', c.coating)) c.coating = catalog.coatings[0]?.id;
    if (!has('beadShapes', c.beadShape)) c.beadShape = catalog.beadShapes[0]?.id;
    if (!has('beads', c.bead)) c.bead = catalog.beads[0]?.id;
    if (!has('pendants', c.pendant)) c.pendant = 'none';
    const sizes = shapeSizes(c.shape, catalog);
    c.size = Number(c.size);
    if (!sizes.includes(c.size)) c.size = sizes.includes(3) ? 3 : sizes[0];
  }
  if (c.customColor) c.customColor = String(c.customColor).slice(0, 200);
  return c;
}

export function shapeSizes(shapeId, catalog) {
  const sh = catalog.shapes.find(s => s.id === shapeId);
  const s = sh?.sizes?.length ? sh.sizes : catalog.sizes.map(x => x.mm);
  return s.map(Number);
}

export function cfgToQuery(cfg) {
  const p = new URLSearchParams();
  for (const [k, short] of Object.entries(KEYS)) if (cfg[k] != null) p.set(short, cfg[k]);
  if (cfg.customColor) p.set('cc', cfg.customColor);
  return p.toString();
}

export function cfgFromQuery(search) {
  const p = new URLSearchParams(search);
  const c = {};
  for (const [k, short] of Object.entries(KEYS)) if (p.has(short)) c[k] = p.get(short);
  if (p.has('cc')) c.customColor = p.get('cc');
  return Object.keys(c).length ? c : null;
}

export const cfgKey = cfg => cfgToQuery(cfg);

export function describe(cfg, catalog) {
  const f = (list, id) => (catalog[list] || []).find(x => x.id === id);
  const shape = f('shapes', cfg.shape), coat = f('coatings', cfg.coating), bs = f('beadShapes', cfg.beadShape);
  const bead = f('beads', cfg.bead), pend = f('pendants', cfg.pendant);
  const size = catalog.sizes.find(s => Number(s.mm) === Number(cfg.size));
  const sizeTxt = String(cfg.size).replace('.', ',');
  return {
    title: `${shape?.name || 'Мормышка'} · ${sizeTxt} мм`,
    line: [coat?.name, `бисер ${(bs?.name || '').toLowerCase()}`, cfg.customColor ? `свой цвет: ${cfg.customColor}` : bead?.name?.toLowerCase(), pend && pend.id !== 'none' ? `подвеска ${pend.name.toLowerCase()}` : null].filter(Boolean).join(' · '),
    shape, coat, bs, bead, pend, size,
    hook: size?.hook || '',
    weight: size?.weight || '',
  };
}

// ---------- цены ----------
export function priceOf(cfg, catalog) {
  const p = catalog.prices || {};
  const base = p['shape:' + cfg.shape] ?? p['base'];
  if (base == null) return null;
  let sum = Number(base);
  const add = k => { if (p[k] != null) sum += Number(p[k]); };
  add('size:' + cfg.size);
  add('coating:' + cfg.coating);
  add('beadshape:' + cfg.beadShape);
  const bead = catalog.beads.find(b => b.id === cfg.bead);
  if (bead) add('bead:' + bead.type);
  if (cfg.pendant && cfg.pendant !== 'none') add('pendant');
  if (cfg.customColor) add('custom');
  return Math.round(sum * 100) / 100;
}

// ---------- валюта ----------
const CUR_KEY = 'pd_currency';
export const getCurrency = () => localStorage.getItem(CUR_KEY) || 'BYN';
export function setCurrency(c) {
  localStorage.setItem(CUR_KEY, c);
  window.dispatchEvent(new CustomEvent('pd:currency', { detail: c }));
}

let rubRate = null; // RUB за 1 BYN
export async function loadRate() {
  if (rubRate) return rubRate;
  try {
    const c = JSON.parse(localStorage.getItem('pd_rate') || 'null');
    if (c && Date.now() - c.t < 12 * 3600e3) return (rubRate = c.v);
  } catch { /* ignore */ }
  try {
    // Официальный курс НБРБ: сколько BYN за 100 RUB
    const r = await fetch('https://api.nbrb.by/exrates/rates/RUB?parammode=2').then(x => x.json());
    const v = r.Cur_Scale / r.Cur_OfficialRate;
    localStorage.setItem('pd_rate', JSON.stringify({ t: Date.now(), v }));
    return (rubRate = v);
  } catch {
    return (rubRate = CONFIG.rubPerBynFallback);
  }
}

export function formatPrice(byn, cur = getCurrency()) {
  if (byn == null) return null;
  if (cur === 'RUB') {
    const v = Math.ceil((byn * (rubRate || CONFIG.rubPerBynFallback)) / 5) * 5;
    return new Intl.NumberFormat('ru-RU').format(v) + ' ₽';
  }
  return new Intl.NumberFormat('ru-RU', { minimumFractionDigits: byn % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(byn) + ' BYN';
}

// ---------- корзина и избранное ----------
function read(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } }
function write(key, v, ev) {
  localStorage.setItem(key, JSON.stringify(v));
  window.dispatchEvent(new CustomEvent(ev));
}

export const getCart = () => read('pd_cart');
export function addToCart(cfg, qty = 1, extra = {}) {
  const cart = getCart();
  const key = cfgKey(cfg) + (extra.stockId ? '&stock=' + extra.stockId : '');
  const ex = cart.find(i => i.key === key);
  if (ex) ex.qty = Math.min(999, ex.qty + qty);
  else cart.push({ key, cfg, qty, ...extra, added: Date.now() });
  write('pd_cart', cart, 'pd:cart');
}
export function setCartQty(key, qty) {
  const cart = getCart().map(i => (i.key === key ? { ...i, qty: Math.max(1, Math.min(999, qty)) } : i));
  write('pd_cart', cart, 'pd:cart');
}
export function removeFromCart(key) { write('pd_cart', getCart().filter(i => i.key !== key), 'pd:cart'); }
export function clearCart() { write('pd_cart', [], 'pd:cart'); }
export const cartCount = () => getCart().reduce((s, i) => s + i.qty, 0);

export const getFavs = () => read('pd_fav');
export const isFav = cfg => getFavs().some(f => f.key === cfgKey(cfg));
export function toggleFav(cfg) {
  const key = cfgKey(cfg);
  const favs = getFavs();
  const on = !favs.some(f => f.key === key);
  write('pd_fav', on ? [{ key, cfg, added: Date.now() }, ...favs] : favs.filter(f => f.key !== key), 'pd:fav');
  return on;
}

export const getLocalOrders = () => read('pd_orders');
export function saveLocalOrder(o) { write('pd_orders', [o, ...getLocalOrders()].slice(0, 50), 'pd:orders'); }

export function getProfile() { try { return JSON.parse(localStorage.getItem('pd_profile') || '{}'); } catch { return {}; } }
export function saveProfile(p) { localStorage.setItem('pd_profile', JSON.stringify({ ...getProfile(), ...p })); }

export function constructorUrl(cfg) {
  return 'constructor.html?' + cfgToQuery(cfg);
}
