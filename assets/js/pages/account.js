import { initLayout, ICONS, esc, toast } from '../layout.js';
import { getLocalOrders, getProfile, saveProfile, formatPrice, loadRate, getCurrency } from '../store.js';
import { backendReady, supa, myOrders, STATUS } from '../backend.js';

await initLayout();
if (getCurrency() === 'RUB') await loadRate();
const box = document.getElementById('accountBox');

const fmtDate = s => new Date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

function ordersHtml(orders, note) {
  if (!orders.length) return `<div class="empty" style="padding:48px 24px"><h3>Заказов пока нет</h3><p>Соберите первую мормышку — заказ появится здесь со статусом.</p><a class="btn btn-primary" href="constructor.html">Открыть конструктор</a></div>`;
  return `${note ? `<p class="muted small">${note}</p>` : ''}<ul class="orders">${orders.map(o => `
    <li class="order glass">
      <div class="order-head"><div><b class="mono">${esc(o.number)}</b><small>${fmtDate(o.created_at)}</small></div>
      <span class="status st-${esc(o.status || 'new')}">${STATUS[o.status] || 'Новый'}</span></div>
      <ul class="order-items">${(o.items || []).map(i => `<li><span>${esc(i.title)}</span><small>${esc(i.line || '')}</small><b>× ${i.qty}</b></li>`).join('')}</ul>
      <div class="order-foot"><span>${esc(o.delivery || '')}${o.payment ? ' · ' + esc(o.payment) : ''}</span><b>${o.total_byn ? formatPrice(Number(o.total_byn)) : 'сумму подтвердит мастер'}</b></div>
    </li>`).join('')}</ul>`;
}

function profileHtml(p, email) {
  return `<form class="profile glass" id="profileForm">
    <h2 class="h-md">Контакты</h2>
    <div class="field"><label for="pName">Имя</label><input class="input" id="pName" name="name" value="${esc(p.name || '')}" autocomplete="name"></div>
    <div class="field"><label for="pPhone">Телефон</label><input class="input" id="pPhone" name="phone" value="${esc(p.phone || '')}" inputmode="tel" autocomplete="tel"></div>
    <div class="field"><label for="pEmail">Email</label><input class="input" id="pEmail" name="email" value="${esc(email || p.email || '')}" ${email ? 'readonly' : ''} autocomplete="email"></div>
    <div class="field"><label for="pAddr">Адрес доставки</label><input class="input" id="pAddr" name="address" value="${esc(p.address || '')}" autocomplete="street-address"></div>
    <button class="btn" type="submit">Сохранить</button>
  </form>`;
}

function bindProfile(onSave) {
  document.getElementById('profileForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    saveProfile(fd);
    await onSave?.(fd);
    toast('Контакты сохранены');
  });
}

async function renderOffline() {
  const orders = getLocalOrders();
  box.innerHTML = `<div class="acc-grid">
    <section><h2 class="h-md" style="margin-bottom:20px">Мои заказы</h2>${ordersHtml(orders, 'Показаны заказы, оформленные с этого устройства.')}</section>
    <aside>${profileHtml(getProfile())}</aside></div>`;
  bindProfile();
}

async function renderLogin(s) {
  box.innerHTML = `<div class="login glass">
    <span class="eyebrow">Личный кабинет</span>
    <h2 class="h-md">Вход по email</h2>
    <p class="muted">Пароль не нужен — пришлём код на почту. Если вы уже заказывали, все заказы с этим email появятся в кабинете.</p>
    <form id="loginForm" novalidate>
      <div class="field"><label for="lEmail">Email</label><input class="input" id="lEmail" type="email" required autocomplete="email" placeholder="ivan@mail.by" value="${esc(getProfile().email || '')}"></div>
      <div class="field" id="codeField" hidden><label for="lCode">Код из письма</label><input class="input mono" id="lCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>
      <p class="err" id="lErr"></p>
      <button class="btn btn-primary" type="submit" style="width:100%">Получить код ${ICONS.arrow}</button>
    </form>
  </div>`;
  const f = document.getElementById('loginForm');
  let sent = false;
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const email = f.querySelector('#lEmail').value.trim().toLowerCase();
    const err = f.querySelector('#lErr');
    const btn = f.querySelector('button');
    err.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = 'Проверьте email'; return; }
    btn.disabled = true;
    try {
      if (!sent) {
        const { error } = await s.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.href } });
        if (error) throw error;
        sent = true;
        f.querySelector('#codeField').hidden = false;
        f.querySelector('#lCode').focus();
        btn.innerHTML = `Войти ${ICONS.arrow}`;
        toast('Код отправлен на ' + email);
      } else {
        const token = f.querySelector('#lCode').value.trim();
        const { error } = await s.auth.verifyOtp({ email, token, type: 'email' });
        if (error) throw error;
        render();
      }
    } catch (ex) {
      err.textContent = /rate|limit/i.test(ex.message) ? 'Слишком часто. Подождите минуту.' : (sent ? 'Код не подошёл. Проверьте и попробуйте снова.' : 'Не удалось отправить код. Попробуйте позже.');
    } finally { btn.disabled = false; }
  });
}

async function renderCabinet(s, user) {
  box.innerHTML = '<div class="skeleton" style="height:240px;border-radius:22px"></div>';
  let orders = [];
  try { orders = await myOrders(); } catch { toast('Не удалось загрузить заказы'); }
  const { data: prof } = await s.from('profiles').select('name,phone,address').eq('id', user.id).maybeSingle();
  const p = { ...getProfile(), ...(prof || {}) };
  box.innerHTML = `<div class="acc-head"><div><span class="eyebrow">Личный кабинет</span><h2 class="h-lg" style="margin-top:14px">Здравствуйте${p.name ? ', ' + esc(p.name.split(' ')[0]) : ''}</h2></div>
    <button class="btn btn-sm" id="logout">Выйти</button></div>
    <div class="acc-grid"><section><h2 class="h-md" style="margin-bottom:20px">Мои заказы</h2>${ordersHtml(orders)}</section>
    <aside>${profileHtml(p, user.email)}</aside></div>`;
  bindProfile(async fd => { await s.from('profiles').upsert({ id: user.id, name: fd.name, phone: fd.phone, address: fd.address, email: user.email }); });
  document.getElementById('logout').addEventListener('click', async () => { await s.auth.signOut(); render(); });
}

async function render() {
  if (!backendReady()) return renderOffline();
  const s = await supa();
  const { data } = await s.auth.getSession();
  if (data.session) return renderCabinet(s, data.session.user);
  return renderLogin(s);
}
render();
