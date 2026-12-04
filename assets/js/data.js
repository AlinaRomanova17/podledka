// Загрузка каталога: Google-таблица (если задана) → иначе локальный catalog.json.
import { CONFIG } from './config.js';

const BASE = new URL('../', import.meta.url); // .../assets/
const CACHE_KEY = 'pd_catalog_v1';
const CACHE_TTL = 5 * 60 * 1000;

let catalogPromise = null;

export function loadCatalog() {
  if (!catalogPromise) catalogPromise = load();
  return catalogPromise;
}

async function load() {
  const local = await fetch(new URL('data/catalog.json', BASE)).then(r => r.json());
  if (!CONFIG.sheetId) return local;
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (c && Date.now() - c.t < CACHE_TTL) return c.data;
  } catch { /* кэш повреждён */ }
  try {
    const data = await fromSheet(local);
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), data }));
    return data;
  } catch (e) {
    console.warn('Google-таблица недоступна, используем локальный каталог', e);
    return local;
  }
}

// ---------- Google Sheets ----------
function sheetUrl(name) {
  return `https://docs.google.com/spreadsheets/d/${CONFIG.sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(name)}`;
}

async function tab(name) {
  const res = await fetch(sheetUrl(name));
  if (!res.ok) throw new Error('sheet ' + name);
  const rows = parseCSV(await res.text());
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  return rows.filter(r => r.some(c => c.trim())).map(r => {
    const o = {};
    head.forEach((h, i) => { o[h] = (r[i] ?? '').trim(); });
    return o;
  });
}

const shown = v => !/^(нет|no|0|false)$/i.test(v || '');
const num = v => {
  const n = parseFloat(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) ? n : null;
};

const TYPE_MAP = {
  'прозрачный': 'glass', 'с серединкой': 'core', 'с чёрной серединкой': 'core', 'непрозрачный': 'opaque',
  'кошачий глаз': 'catseye', 'флуоресцент': 'fluo', 'флуо': 'fluo', 'вольфрам': 'tungsten',
};

function cfgFrom(o) {
  return {
    shape: o['форма'], coating: o['покрытие'], size: num(o['толщина']) || 3,
    beadShape: o['форма бусины'] || 'round', bead: o['бисер'], pendant: o['подвеска'] || 'none',
  };
}

export async function fromSheet(local) {
  const names = ['Настройки', 'Формы', 'Покрытия', 'Размеры', 'Бисер', 'Подвески', 'Цены', 'Наличие', 'Галерея', 'FAQ'];
  const res = await Promise.allSettled(names.map(tab));
  const get = i => (res[i].status === 'fulfilled' ? res[i].value : null);
  const out = structuredClone(local);

  const s = get(0);
  if (s) s.forEach(r => { if (r['ключ']) out.settings[r['ключ']] = r['значение']; });

  const sh = get(1);
  if (sh?.length) out.shapes = sh.filter(r => r.id && shown(r['показывать'])).map(r => ({
    id: r.id, name: r['название'], desc: r['описание'],
    sizes: (r['толщины, мм'] || '').split(/[;\s]+/).map(num).filter(Boolean),
  }));

  const co = get(2);
  if (co?.length) out.coatings = co.filter(r => r.id && shown(r['показывать'])).map(r => ({
    id: r.id, name: r['название'], hex: r['цвет'], roughness: num(r['шероховатость']) ?? 0.3,
  }));

  const sz = get(3);
  if (sz?.length) out.sizes = sz.map(r => ({ mm: num(r['толщина, мм']), hook: r['крючок'], weight: r['вес, г'] })).filter(r => r.mm);

  const bd = get(4);
  if (bd?.length) out.beads = bd.filter(r => r.id && shown(r['показывать'])).map(r => ({
    id: r.id, name: r['название'], hex: r['цвет'], type: TYPE_MAP[(r['тип'] || '').toLowerCase()] || 'glass',
  }));

  const pe = get(5);
  if (pe?.length) out.pendants = pe.map(r => ({ id: r.id, name: r['название'], hex: r['цвет'] || '' })).filter(r => r.id);

  const pr = get(6);
  if (pr) {
    out.prices = {};
    pr.forEach(r => { const v = num(r['цена, byn']); if (r['код'] && v !== null) out.prices[r['код']] = v; });
  }

  const st = get(7);
  if (st) out.stock = st.filter(r => (num(r['количество']) ?? 1) > 0 && r['название']).map((r, i) => ({
    id: r.id || 's' + i, title: r['название'], qty: num(r['количество']), price: num(r['цена, byn']),
    photo: drivePhoto(r['фото']), config: cfgFrom(r),
  }));

  const ga = get(8);
  if (ga?.length) out.gallery = ga.filter(r => r['фото']).map(r => ({ img: drivePhoto(r['фото']), title: r['подпись'], config: r['форма'] ? cfgFrom(r) : null }));

  const fq = get(9);
  if (fq?.length) out.faq = fq.filter(r => r['вопрос']).map(r => ({ q: r['вопрос'], a: r['ответ'] }));

  return out;
}

// Ссылка «Поделиться» из Google Диска → прямая ссылка на картинку
export function drivePhoto(url) {
  if (!url) return '';
  const m = url.match(/\/d\/([\w-]{20,})/) || url.match(/[?&]id=([\w-]{20,})/);
  return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w1600` : url;
}

// Простой CSV-парсер с кавычками
export function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function assetUrl(path) {
  if (!path || /^https?:|^data:/.test(path)) return path;
  return new URL('../' + path.replace(/^\//, ''), BASE).href;
}
