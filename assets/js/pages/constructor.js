import { initLayout, ICONS, esc, toast } from '../layout.js';
import { JigViewer, webglAvailable } from '../jig3d.js';
import { shapeSilhouette } from '../shapes.js';
import {
  DEFAULT_CFG, normalizeCfg, cfgFromQuery, cfgToQuery, describe, priceOf, formatPrice, shapeSizes,
  addToCart, getCart, removeFromCart, toggleFav, isFav, loadRate, getCurrency,
} from '../store.js';

const catalog = await initLayout();
const params = new URLSearchParams(location.search);
const editKey = params.get('edit');
const editItem = editKey ? getCart().find(i => i.key === editKey) : null;

let cfg = normalizeCfg(editItem?.cfg || cfgFromQuery(location.search) || DEFAULT_CFG, catalog);
let qty = editItem?.qty || 1;
let beadFilter = 'all';
let customOpen = !!cfg.customColor;

const $ = s => document.querySelector(s);
const STEPS = ['shape', 'coating', 'size', 'bead', 'pendant', 'summary'];
const STEP_NAMES = { shape: 'Форма', coating: 'Покрытие', size: 'Толщина', bead: 'Бисер', pendant: 'Подвеска', summary: 'Итог' };
let step = 0;

// ---------- 3D ----------
const stage = $('#cstCanvas');
let viewer = null;
if (webglAvailable()) {
  viewer = new JigViewer(stage, { controls: true, autoRotate: true, distance: 8.5, idle: false, fill: 0.82 });
  viewer.setConfig(cfg, catalog, false);
} else {
  stage.innerHTML = '<p class="muted" style="padding:40px;text-align:center">Ваш браузер не поддерживает 3D. Параметры можно выбрать справа — мастер соберёт мормышку так же.</p>';
}
$('#zoomIn')?.addEventListener('click', () => viewer?.zoom(0.82));
$('#zoomOut')?.addEventListener('click', () => viewer?.zoom(1.2));
$('#resetView')?.addEventListener('click', () => viewer?.resetView());

// ---------- опции ----------
const BEAD_TYPES = [
  ['all', 'Все'], ['core', 'С серединкой'], ['glass', 'Прозрачные'], ['opaque', 'Непрозрачные'],
  ['catseye', 'Кошачий глаз'], ['fluo', 'Флуо'], ['tungsten', 'Вольфрам'],
];

function renderOptions() {
  $('#optShape').innerHTML = catalog.shapes.map(s => `<button type="button" class="opt" data-set="shape" data-v="${esc(s.id)}" aria-pressed="${cfg.shape === s.id}">
    ${shapeSilhouette(s.id)}<b>${esc(s.name)}</b><small>${esc(s.desc || '')}</small></button>`).join('');

  $('#optCoating').innerHTML = catalog.coatings.map(c => `<button type="button" class="chip coat-chip" data-set="coating" data-v="${esc(c.id)}" aria-pressed="${cfg.coating === c.id}">
    <span class="dot coat-dot" style="--c:${esc(c.hex)}"></span>${esc(c.name)}</button>`).join('');

  const sizes = shapeSizes(cfg.shape, catalog);
  $('#optSize').innerHTML = sizes.map(mm => `<button type="button" data-set="size" data-v="${mm}" aria-pressed="${Number(cfg.size) === mm}">${String(mm).replace('.', ',')}</button>`).join('');

  $('#optBeadShape').innerHTML = catalog.beadShapes.map(b => `<button type="button" data-set="beadShape" data-v="${esc(b.id)}" aria-pressed="${cfg.beadShape === b.id}">${esc(b.name)}</button>`).join('');

  const types = BEAD_TYPES.filter(([t]) => t === 'all' || catalog.beads.some(b => b.type === t));
  $('#beadFilter').innerHTML = types.map(([t, n]) => `<button type="button" class="chip" data-filter="${t}" aria-pressed="${beadFilter === t}">${n}</button>`).join('');
  const list = catalog.beads.filter(b => beadFilter === 'all' || b.type === beadFilter);
  $('#optBead').innerHTML = list.map(b => `<button type="button" class="sw t-${esc(b.type)}" style="--c:${esc(b.hex)}" data-set="bead" data-v="${esc(b.id)}" aria-pressed="${cfg.bead === b.id && !cfg.customColor}" title="${esc(b.name)}" aria-label="${esc(b.name)}"></button>`).join('');

  $('#optPendant').innerHTML = catalog.pendants.map(p => `<button type="button" class="opt opt-pend" data-set="pendant" data-v="${esc(p.id)}" aria-pressed="${cfg.pendant === p.id}">
    <span class="pend-dot" style="${p.hex ? `--c:${esc(p.hex)}` : ''}"></span><b>${esc(p.name)}</b></button>`).join('');

  $('#customWrap').hidden = !customOpen;
  $('#customToggle').setAttribute('aria-expanded', String(customOpen));
  $('#customColor').value = cfg.customColor || '';
}

function renderSummary() {
  const d = describe(cfg, catalog);
  const price = priceOf(cfg, catalog);
  const fp = formatPrice(price);
  $('#cstTitle').innerHTML = `${esc(d.shape?.name || '')} <span class="muted">·</span> <span class="thin">${esc(String(cfg.size).replace('.', ','))} мм</span>`;
  $('#cstLine').textContent = d.line;
  const priceTxt = fp ? `${fp} <small>за штуку</small>` : '<span class="tbd">Цена уточняется мастером</span>';
  $('#cstPrice').innerHTML = priceTxt;
  document.querySelectorAll('[data-bar-price]').forEach(el => { el.innerHTML = fp ? `${formatPrice(price * qty)}${qty > 1 ? `<small>${qty} шт</small>` : ''}` : `<span class="tbd">${qty} шт · цена уточняется</span>`; });
  $('#beadName').textContent = cfg.customColor ? `Свой цвет: ${cfg.customColor}` : (d.bead?.name || '');
  $('#hookInfo').innerHTML = `Крючок <b>${esc(d.hook || 'по размеру')}</b> · Kumho, Gamakatsu или Lucky John — мастер подберёт под тело${d.weight ? ` · вес ≈ <b>${esc(d.weight)} г</b>` : ''}`;
  $('#sumList').innerHTML = [
    ['Форма', d.shape?.name], ['Покрытие', d.coat?.name], ['Толщина', String(cfg.size).replace('.', ',') + ' мм'], ['Крючок', d.hook],
    ['Бусина', `${d.bs?.name || ''}, ${cfg.customColor ? 'свой цвет: ' + cfg.customColor : (d.bead?.name || '').toLowerCase()}`],
    ['Подвеска', d.pend?.name || 'Без подвески'],
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '—')}</dd></div>`).join('');
  $('#qtyInput').value = qty;
  const fav = isFav(cfg);
  document.querySelectorAll('[data-fav]').forEach(b => { b.classList.toggle('on', fav); b.setAttribute('aria-pressed', String(fav)); b.setAttribute('aria-label', fav ? 'Убрать из избранного' : 'В избранное'); });
  history.replaceState(null, '', '?' + cfgToQuery(cfg) + (editItem ? '&edit=' + encodeURIComponent(editKey) : ''));
}

function update(patch, rebuild = true) {
  const prevShape = cfg.shape;
  cfg = normalizeCfg({ ...cfg, ...patch }, catalog);
  renderOptions();
  renderSummary();
  if (rebuild && viewer) viewer.setConfig(cfg, catalog, patch.shape && patch.shape !== prevShape || patch.size !== undefined || patch.beadShape !== undefined);
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-set]');
  if (b) {
    const k = b.dataset.set;
    let v = b.dataset.v;
    if (k === 'size') v = Number(v);
    const patch = { [k]: v };
    if (k === 'bead') { patch.customColor = ''; customOpen = false; }
    update(patch);
    return;
  }
  const f = e.target.closest('[data-filter]');
  if (f) { beadFilter = f.dataset.filter; renderOptions(); }
});

$('#customToggle').addEventListener('click', () => {
  customOpen = !customOpen;
  if (!customOpen) update({ customColor: '' }, false);
  renderOptions();
  if (customOpen) $('#customColor').focus();
});
$('#customColor').addEventListener('input', e => { cfg.customColor = e.target.value.slice(0, 200); renderSummary(); });

// количество
const setQty = n => { qty = Math.max(1, Math.min(999, n || 1)); renderSummary(); };
$('#qtyMinus').addEventListener('click', () => setQty(qty - 1));
$('#qtyPlus').addEventListener('click', () => setQty(qty + 1));
$('#qtyInput').addEventListener('change', e => setQty(parseInt(e.target.value, 10)));

// действия
function addCart() {
  const d = describe(cfg, catalog);
  if (editItem) {
    removeFromCart(editKey);
    addToCart(cfg, qty, { title: d.title });
    toast('Изменения сохранены', ['cart.html', 'В корзину']);
    setTimeout(() => { location.href = 'cart.html'; }, 600);
    return;
  }
  addToCart(cfg, qty, { title: d.title });
  toast(`${d.title} — ${qty} шт в корзине`, ['cart.html', 'Оформить']);
}
document.querySelectorAll('[data-add-cart]').forEach(b => {
  b.addEventListener('click', addCart);
  if (editItem) b.lastChild.textContent = 'Сохранить';
});
document.querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', () => {
  const on = toggleFav(cfg);
  toast(on ? 'Добавлено в избранное' : 'Убрано из избранного', on ? ['favorites.html', 'Открыть'] : null);
  renderSummary();
}));
document.querySelectorAll('[data-share]').forEach(b => b.addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?' + cfgToQuery(cfg);
  const d = describe(cfg, catalog);
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Моя мормышка — Подлёдка', text: d.title + ' · ' + d.line, url });
    else { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); }
  } catch { /* пользователь закрыл окно */ }
}));

// ---------- шаги (телефон) ----------
const mq = matchMedia('(max-width: 899px)');
function renderSteps() {
  $('#cstSteps').innerHTML = STEPS.map((s, i) => `<button type="button" role="tab" aria-selected="${i === step}" data-step-go="${i}"><span>${String(i + 1).padStart(2, '0')}</span>${STEP_NAMES[s]}</button>`).join('');
  document.querySelectorAll('.cst-step').forEach(sec => sec.classList.toggle('current', sec.dataset.step === STEPS[step]));
  const last = step === STEPS.length - 1;
  $('#barNext').hidden = last;
  $('#barAdd').hidden = !last && mq.matches;
  $('#barBack').hidden = step === 0;
  const bar = $('#cstSteps'), cur = bar.querySelector('[aria-selected="true"]');
  if (cur) bar.scrollTo({ left: cur.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2, behavior: 'smooth' });
}
function go(i) {
  step = Math.max(0, Math.min(STEPS.length - 1, i));
  renderSteps();
  if (mq.matches) $('#cstSteps').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-step-go]'); if (b) go(Number(b.dataset.stepGo)); });
$('#barNext').addEventListener('click', () => go(step + 1));
$('#barBack').addEventListener('click', () => go(step - 1));
mq.addEventListener('change', renderSteps);

if (getCurrency() === 'RUB') await loadRate();
addEventListener('pd:currency', renderSummary);
addEventListener('pd:fav', renderSummary);

renderOptions();
renderSummary();
renderSteps();
