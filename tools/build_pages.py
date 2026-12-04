#!/usr/bin/env python3
"""Собирает HTML-страницы сайта «Подлёдка» из общего шаблона.
Запуск: python3 tools/build_pages.py  (из корня проекта)
SITE_URL — адрес сайта после публикации (для sitemap.xml и метатегов)."""
from pathlib import Path
import json

SITE_URL = "https://alinaromanova17.github.io/podledka"
ROOT = Path(__file__).resolve().parent.parent

IMPORTMAP = {
    "imports": {
        "three": "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js",
        "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/",
        "gsap": "https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js",
        "gsap/": "https://cdn.jsdelivr.net/npm/gsap@3.12.5/",
    }
}

ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
ICON_HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4 7.4 4c2 0 3.5 1.1 4.6 2.7C13.1 5.1 14.6 4 16.6 4c3.5 0 5.8 3.6 4.6 7.1-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>'
ICON_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
ICON_BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>'
ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
ICON_MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5 12h14"/></svg>'
ICON_ROTATE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>'
ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'


def head(title, desc, path, extra=""):
    full = f"{title} — Подлёдка" if title != "Подлёдка" else "Подлёдка — вольфрамовые мормышки ручной работы"
    url = f"{SITE_URL}/{path}" if path != "index.html" else f"{SITE_URL}/"
    return f"""<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{full}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#0a0d10">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="Подлёдка">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE_URL}/assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap">
<link rel="stylesheet" href="assets/css/main.css">
<link rel="stylesheet" href="assets/css/pages.css">
<script type="importmap">{json.dumps(IMPORTMAP, ensure_ascii=False)}</script>
<script>if (location.protocol === 'file:') document.addEventListener('DOMContentLoaded', () => {{ document.body.innerHTML = '<main style="max-width:560px;margin:18vh auto;padding:0 24px;font:16px/1.6 system-ui;color:#eaeef0"><h1 style="font:600 28px/1.2 system-ui;margin:0 0 16px">Сайт нужно запустить</h1><p style="color:#9aa6ae">Страница открыта как файл, и браузер блокирует 3D и конструктор. Закройте эту вкладку и дважды щёлкните файл <b style="color:#fff">«Открыть сайт.command»</b> в папке podledka — сайт откроется по адресу http://127.0.0.1:8765</p></main>'; document.body.style.background = '#0a0d10'; }});</script>
{extra}</head>
<body>
"""


def page(path, title, desc, body, script, extra=""):
    html = head(title, desc, path, extra) + body.strip() + f'\n<script type="module" src="assets/js/pages/{script}"></script>\n</body>\n</html>\n'
    (ROOT / path).write_text(html, encoding="utf-8")
    return path


def crumbs(name):
    return f'<nav class="crumbs" aria-label="Навигация"><a href="index.html">Главная</a><span>/</span><span>{name}</span></nav>'


LD_ORG = """<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Подлёдка","description":"Вольфрамовые мормышки ручной работы. Конструктор мормышек онлайн.","url":"%s/","logo":"%s/assets/img/favicon.svg","address":{"@type":"PostalAddress","addressLocality":"Рогачёв","addressCountry":"BY"}}</script>
""" % (SITE_URL, SITE_URL)

pages = []

# ---------- Главная ----------
pages.append(page("index.html", "Подлёдка",
    "Вольфрамовые мормышки ручной работы из Рогачёва. Соберите свою мормышку в 3D-конструкторе: форма, покрытие, бисер, подвеска. Доставка по Беларуси и в Россию.",
    f"""
<main>
  <section class="story" id="story" aria-label="Мормышка в 3D">
    <div class="story-visual" aria-hidden="false">
      <div class="story-canvas" id="storyCanvas"></div>
      <div class="story-hud" aria-hidden="true"><span class="story-count"><b>01</b> / 04</span><span class="story-progress"><i></i></span></div>
    </div>
    <div class="story-text">
      <div class="chapter hero active">
        <span class="eyebrow">Ручная работа · Рогачёв</span>
        <h1 class="h-xl">Мормышка, собранная <em>под ваш лёд</em></h1>
        <p class="lead">Вольфрамовые мормышки ручной работы. Выберите форму, покрытие и бисер — 3D-модель покажет результат ещё до заказа.</p>
        <div class="hero-cta"><a class="btn btn-primary" href="constructor.html">Собрать мормышку {ICON_ARROW}</a><a class="btn" href="gallery.html">Смотреть работы</a></div>
        <dl class="hero-stats"><div><dt>4</dt><dd>формы тела</dd></div><div><dt>W</dt><dd>вольфрам</dd></div><div><dt>1–2</dt><dd>недели на заказ</dd></div></dl>
        <span class="scroll-hint">Листайте вниз</span>
      </div>
      <article class="chapter"><div class="chapter-card">
        <span class="ch-num">01 / 04</span>
        <h2 class="h-lg">Четыре формы</h2>
        <p>Капля, муравей, уралка и гвоздик. У каждой формы своя игра: от плавной амплитуды до мелкой дрожи. Всё, что умеет каждая, мастер проверил на льду.</p>
        <div class="chips" data-chips="shape"></div>
      </div></article>
      <article class="chapter"><div class="chapter-card">
        <span class="ch-num">02 / 04</span>
        <h2 class="h-lg">Вольфрам и покрытие</h2>
        <div class="fact"><b>×1,7</b><span>тяжелее свинца — мормышка меньше при том же весе и быстрее уходит на глубину</span></div>
        <div class="chips" data-chips="coating"></div>
      </div></article>
      <article class="chapter"><div class="chapter-card">
        <span class="ch-num">03 / 04</span>
        <h2 class="h-lg">Бисер и подвеска</h2>
        <p>Чешский и китайский бисер — круглый, гранёный, куб. Прозрачный с чёрной серединкой, «кошачий глаз», флуо, вольфрамовые бусины. Плюс маленькая подвеска — белая или жёлтая.</p>
        <div class="chips" data-chips="bead"></div>
      </div></article>
      <article class="chapter"><div class="chapter-card">
        <span class="ch-num">04 / 04</span>
        <h2 class="h-lg">Крючок под тело</h2>
        <p>Kumho, Gamakatsu, Lucky John. Мастер подбирает крючок под размер тела, чтобы мормышка правильно стояла в воде и надёжно засекала.</p>
        <div class="chips" data-chips="hook"></div>
        <div class="hero-cta"><a class="btn btn-primary" href="constructor.html">Собрать свою {ICON_ARROW}</a></div>
      </div></article>
    </div>
  </section>

  <section class="section" id="stock">
    <div class="wrap">
      <div class="section-head reveal"><div><span class="eyebrow">Готово к отправке</span><h2 class="h-lg" style="margin-top:18px">В наличии</h2></div><a class="link-arrow" href="gallery.html?tab=stock">Всё наличие {ICON_ARROW}</a></div>
      <div class="cards" id="stockGrid"></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="section-head reveal"><div><span class="eyebrow">Галерея</span><h2 class="h-lg" style="margin-top:18px">Работы мастера</h2></div><a class="link-arrow" href="gallery.html">Все работы {ICON_ARROW}</a></div>
      <div class="works" id="worksGrid"></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="section-head reveal"><div><span class="eyebrow">Без регистрации</span><h2 class="h-lg" style="margin-top:18px">Как заказать</h2></div></div>
      <div class="steps">
        <div class="step glass reveal"><h3>Соберите</h3><p>Форма, покрытие, толщина, бисер и подвеска — в 3D-конструкторе.</p></div>
        <div class="step glass reveal" style="--d:.08s"><h3>Оформите</h3><p>Положите в корзину и укажите телефон, email и способ доставки.</p></div>
        <div class="step glass reveal" style="--d:.16s"><h3>Подтверждение</h3><p>Мастер свяжется с вами, уточнит детали и сроки.</p></div>
        <div class="step glass reveal" style="--d:.24s"><h3>Получите</h3><p>Изготовление 1–2 недели. Самовывоз, Белпочта, Европочта или СДЭК.</p></div>
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap split">
      <div class="reveal"><span class="eyebrow">Вопросы</span><h2 class="h-lg" style="margin:18px 0 22px">Коротко о главном</h2><a class="link-arrow" href="faq.html">Все вопросы {ICON_ARROW}</a></div>
      <div class="acc reveal" id="faqList"></div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="cta-band glass reveal">
        <span class="eyebrow">Конструктор</span>
        <h2 class="h-lg" style="margin-top:18px">Соберите свою мормышку</h2>
        <p>Посмотрите её в 3D со всех сторон, сохраните в избранное или отправьте другу ссылкой.</p>
        <a class="btn btn-primary" href="constructor.html">Открыть конструктор {ICON_ARROW}</a>
      </div>
    </div>
  </section>
</main>
""", "home.js", LD_ORG))

# ---------- Конструктор ----------
pages.append(page("constructor.html", "Конструктор мормышки",
    "Соберите вольфрамовую мормышку онлайн: капля, муравей, уралка или гвоздик, покрытие, толщина, бисер и подвеска. Результат — в 3D до заказа.",
    f"""
<main class="cst">
  <div class="cst-stage">
    <div class="cst-canvas" id="cstCanvas"></div>
    <div class="cst-tools">
      <button class="icon-btn" id="zoomIn" type="button" aria-label="Приблизить">{ICON_PLUS}</button>
      <button class="icon-btn" id="zoomOut" type="button" aria-label="Отдалить">{ICON_MINUS}</button>
      <button class="icon-btn" id="resetView" type="button" aria-label="Сбросить вид">{ICON_ROTATE}</button>
    </div>
    <div class="cst-hint">Вращайте мышью или пальцем</div>
  </div>
  <div class="cst-panel">
    <div class="cst-head">
      <span class="eyebrow">Конструктор</span>
      <h1 id="cstTitle">Мормышка</h1>
      <p id="cstLine"></p>
      <div id="cstPrice"></div>
    </div>
    <nav class="cst-steps" id="cstSteps" role="tablist" aria-label="Шаги"></nav>

    <section class="cst-step" data-step="shape"><h2 class="cst-h">Форма тела <span>01</span></h2><div class="opt-grid" id="optShape"></div></section>
    <section class="cst-step" data-step="coating"><h2 class="cst-h">Покрытие <span>02</span></h2><div class="chips" id="optCoating"></div><p class="cst-note">Тело — вольфрам, гладкое, с одним отверстием под леску.</p></section>
    <section class="cst-step" data-step="size"><h2 class="cst-h">Толщина тела, мм <span>03</span></h2><div class="seg" id="optSize" role="group" aria-label="Толщина"></div><p class="cst-note" id="hookInfo"></p></section>
    <section class="cst-step" data-step="bead"><h2 class="cst-h">Бисер <span>04</span></h2>
      <div class="cst-sub"><div class="seg" id="optBeadShape" role="group" aria-label="Форма бусины"></div></div>
      <div class="chips" id="beadFilter" style="margin:18px 0"></div>
      <div class="swatches" id="optBead"></div>
      <p id="beadName"></p>
      <button class="text-btn" id="customToggle" type="button" aria-expanded="false" aria-controls="customWrap">Нужен другой цвет?</button>
      <div class="custom-wrap" id="customWrap" hidden><div class="field"><label for="customColor">Опишите оттенок — у мастера огромная палитра</label><textarea class="textarea" id="customColor" maxlength="200" placeholder="Например: зелёный перламутр, как на фото в Telegram"></textarea></div></div>
    </section>
    <section class="cst-step" data-step="pendant"><h2 class="cst-h">Подвеска <span>05</span></h2><div class="opt-grid" id="optPendant"></div><p class="cst-note">Маленькая бусина на изгибе крючка — делает мормышку заметнее в мутной воде.</p></section>
    <section class="cst-step" data-step="summary"><h2 class="cst-h">Итог <span>06</span></h2>
      <dl class="sum-list" id="sumList"></dl>
      <div class="cst-qty"><span class="muted">Количество</span>
        <div class="qty"><button type="button" id="qtyMinus" aria-label="Меньше">−</button><input id="qtyInput" type="number" min="1" max="999" value="1" aria-label="Количество"><button type="button" id="qtyPlus" aria-label="Больше">+</button></div></div>
      <div class="mob-actions"><button class="btn btn-sm" type="button" data-fav>{ICON_HEART}В избранное</button><button class="btn btn-sm" type="button" data-share>{ICON_SHARE}Поделиться</button></div>
    </section>

    <div class="cst-bar">
      <div class="bar-price" data-bar-price></div>
      <button class="btn btn-sm" id="barBack" type="button">Назад</button>
      <button class="icon-btn bar-desk" type="button" data-fav aria-label="В избранное">{ICON_HEART}</button>
      <button class="icon-btn bar-desk" type="button" data-share aria-label="Поделиться ссылкой">{ICON_SHARE}</button>
      <button class="btn btn-primary btn-sm" id="barNext" type="button">Далее {ICON_ARROW}</button>
      <button class="btn btn-primary" id="barAdd" type="button" data-add-cart>{ICON_BAG}В корзину</button>
    </div>
  </div>
</main>
""", "constructor.js"))

# ---------- Галерея ----------
pages.append(page("gallery.html", "Галерея и наличие",
    "Фото вольфрамовых мормышек ручной работы и мормышки в наличии. Соберите похожую в конструкторе.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Галерея')}<h1 class="h-lg">Галерея и наличие</h1><p class="lead">Работы мастера и то, что можно забрать уже сейчас. Понравилась мормышка — соберите похожую в конструкторе.</p></header>
  <div class="gal-controls"><div class="seg" role="group" aria-label="Раздел"><button data-tab="works" aria-pressed="true">Работы</button><button data-tab="stock" aria-pressed="false">В наличии</button></div><div class="chips" id="shapeFilter"></div></div>
  <div id="galleryGrid"></div>
</main>
""", "gallery.js"))

# ---------- Доставка ----------
pages.append(page("delivery.html", "Доставка и оплата",
    "Доставка мормышек по Беларуси (самовывоз в Рогачёве, Белпочта, Европочта) и в Россию (Белпочта, СДЭК). Оплата при получении, наложенным платежом или переводом.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Доставка и оплата')}<h1 class="h-lg">Доставка и оплата</h1><p class="lead">Онлайн-оплаты на сайте нет: после заказа мастер свяжется с вами, подтвердит состав, стоимость и срок.</p></header>
  <div class="info-grid">
    <section class="info glass reveal"><span class="flag">Беларусь · BYN</span><h3>По Беларуси</h3><ul>
      <li><b>Самовывоз</b><span>г. Рогачёв, место и время — по договорённости</span></li>
      <li><b>Белпочта</b><span>в любое отделение по индексу</span></li>
      <li><b>Европочта</b><span>в пункт выдачи</span></li></ul></section>
    <section class="info glass reveal" style="--d:.08s"><span class="flag">Россия · RUB</span><h3>В Россию</h3><ul>
      <li><b>Белпочта</b><span>международное отправление</span></li>
      <li><b>СДЭК</b><span>до пункта выдачи в вашем городе</span></li>
      <li><b>Цены в рублях</b><span>по официальному курсу Нацбанка РБ, переключатель BYN / RUB вверху сайта</span></li></ul></section>
    <section class="info glass reveal" style="--d:.16s"><span class="flag">Оплата</span><h3>Как оплатить</h3><ul>
      <li><b>При получении</b><span>при самовывозе — наличными или переводом</span></li>
      <li><b>Наложенный платёж</b><span>оплата на почте при получении посылки</span></li>
      <li><b>Переводом</b><span>реквизиты мастер пришлёт после подтверждения</span></li></ul></section>
    <section class="info glass reveal" style="--d:.24s"><span class="flag">Сроки</span><h3>Сколько ждать</h3><ul>
      <li><b>Из наличия</b><span>отправка за 1–2 дня</span></li>
      <li><b>Под заказ</b><span>изготовление 1–2 недели, зависит от объёма</span></li>
      <li><b>Доставка</b><span>по сроку перевозчика, трек-номер пришлём</span></li></ul></section>
  </div>
  <div class="cta-band glass reveal" style="margin-top:64px"><h2 class="h-md">Остались вопросы по доставке?</h2><p>Напишите мастеру — подскажет лучший вариант для вашего города.</p><a class="btn btn-primary" href="contacts.html">Связаться {ICON_ARROW}</a></div>
</main>
""", "simple.js"))

# ---------- FAQ ----------
pages.append(page("faq.html", "Вопросы и ответы",
    "Частые вопросы о вольфрамовых мормышках: размеры, крючки, бисер, сроки изготовления, доставка и оплата.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('FAQ')}<h1 class="h-lg">Вопросы и ответы</h1><p class="lead">Не нашли ответ — напишите мастеру, он ответит лично.</p></header>
  <div class="acc reveal" id="faqAll"></div>
  <div class="cta-band glass reveal" style="margin-top:80px"><h2 class="h-md">Не нашли ответ?</h2><p>Спросите напрямую — в Telegram, Viber или WhatsApp.</p><a class="btn btn-primary" href="contacts.html">Задать вопрос {ICON_ARROW}</a></div>
</main>
""", "simple.js"))

# ---------- Контакты ----------
pages.append(page("contacts.html", "Контакты",
    "Связаться с мастером мормышек «Подлёдка»: телефон, Telegram, Viber, WhatsApp, почта. Рогачёв, Беларусь.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Контакты')}<h1 class="h-lg">Связаться с мастером</h1><p class="lead">Мастерская в г. <span data-city>Рогачёв</span>. Отвечаем в мессенджерах — быстрее всего в Telegram.</p></header>
  <div class="contact-grid" id="contactCards"></div>
</main>
""", "simple.js"))

# ---------- Избранное ----------
pages.append(page("favorites.html", "Избранное", "Сохранённые сборки мормышек.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Избранное')}<h1 class="h-lg">Избранное</h1><p class="lead">Сборки, которые вы сохранили. Хранятся в этом браузере.</p></header>
  <div id="favBox"></div>
</main>
""", "favorites.js", '<meta name="robots" content="noindex">\n'))

# ---------- Корзина ----------
pages.append(page("cart.html", "Корзина", "Корзина заказа мормышек.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Корзина')}<h1 class="h-lg">Корзина</h1></header>
  <div id="cartBox"></div>
</main>
""", "cart.js", '<meta name="robots" content="noindex">\n'))

# ---------- Оформление ----------
pages.append(page("checkout.html", "Оформление заказа", "Оформление заказа мормышек.",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Оформление')}<h1 class="h-lg">Оформление заказа</h1><p class="lead">Регистрация не нужна. По email автоматически создастся личный кабинет со статусами заказов.</p></header>
  <div id="checkoutBox" class="checkout">
    <form id="orderForm" novalidate>
      <div class="form-block glass"><h2><span>01</span>Контакты</h2>
        <div class="field"><label for="fName">Имя <span class="req">*</span></label><input class="input" id="fName" name="name" autocomplete="name" required><span class="err" data-err="name"></span></div>
        <div class="form-row">
          <div class="field"><label for="fPhone">Телефон <span class="req">*</span></label><input class="input" id="fPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+375 29 123-45-67" required><span class="err" data-err="phone"></span></div>
          <div class="field"><label for="fEmail">Email <span class="req">*</span></label><input class="input" id="fEmail" name="email" type="email" autocomplete="email" placeholder="ivan@mail.by" required><span class="err" data-err="email"></span></div>
        </div>
        <input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
      </div>
      <div class="form-block glass"><h2><span>02</span>Доставка</h2>
        <div class="radio-cards" role="radiogroup" aria-label="Страна">
          <label class="radio-card"><input type="radio" name="country" value="BY" checked><b>Беларусь</b><small>Цены в BYN</small></label>
          <label class="radio-card"><input type="radio" name="country" value="RU"><b>Россия</b><small>Цены в RUB по курсу НБРБ</small></label>
        </div>
        <div class="radio-cards" id="deliveryOpts" role="radiogroup" aria-label="Способ доставки"></div>
        <div class="field" id="addressField"><label for="fAddr">Адрес или пункт выдачи <span class="req">*</span></label><input class="input" id="fAddr" name="address" autocomplete="street-address"><span class="err" data-err="address"></span></div>
      </div>
      <div class="form-block glass"><h2><span>03</span>Оплата</h2>
        <div class="radio-cards" id="paymentOpts" role="radiogroup" aria-label="Способ оплаты"></div>
        <div class="field"><label for="fComment">Комментарий</label><textarea class="textarea" id="fComment" name="comment" maxlength="1000" placeholder="Где ловите, пожелания по цвету, удобное время для связи"></textarea></div>
        <label class="check"><input type="checkbox" name="consent"><span>Согласен(на) на обработку персональных данных в соответствии с <a href="privacy.html" target="_blank">политикой конфиденциальности</a></span></label>
        <span class="err" data-err="consent"></span>
        <button class="btn btn-primary" type="submit" style="width:100%">Отправить заказ {ICON_ARROW}</button>
      </div>
    </form>
    <aside class="order-summary glass" id="orderSummary"></aside>
  </div>
</main>
""", "checkout.js", '<meta name="robots" content="noindex">\n'))

# ---------- Спасибо ----------
pages.append(page("thanks.html", "Заказ принят", "Заказ принят.",
    f"""
<main class="wrap section">
  <div class="thanks" id="thanksBox">
    <div class="ok">{ICON_CHECK}</div>
    <span class="eyebrow">Заказ <b id="orderNum" class="mono"></b></span>
    <h1 class="h-lg" style="margin:18px 0 18px">Спасибо за заказ!</h1>
    <p class="lead" style="margin:0 auto">Мастер свяжется с вами по телефону или в мессенджере, подтвердит детали и срок изготовления. Статус заказа — в личном кабинете.</p>
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:32px"><a class="btn" href="account.html">Личный кабинет</a><a class="btn" href="constructor.html">Собрать ещё</a></div>
    <div id="sendBox"></div>
  </div>
</main>
""", "simple.js", '<meta name="robots" content="noindex">\n'))

# ---------- Кабинет ----------
pages.append(page("account.html", "Личный кабинет", "Личный кабинет: заказы и их статусы.",
    f"""
<main class="wrap">
  <header class="page-hero" style="padding-bottom:24px">{crumbs('Личный кабинет')}</header>
  <div id="accountBox"></div>
</main>
""", "account.js", '<meta name="robots" content="noindex">\n'))

# ---------- Политика ----------
pages.append(page("privacy.html", "Политика конфиденциальности", "Политика обработки персональных данных сайта «Подлёдка».",
    f"""
<main class="wrap">
  <header class="page-hero">{crumbs('Конфиденциальность')}<h1 class="h-lg">Политика конфиденциальности</h1></header>
  <article class="prose">
    <p>Настоящая политика разработана в соответствии с Законом Республики Беларусь от 7 мая 2021 г. № 99-З «О защите персональных данных» и определяет порядок обработки персональных данных пользователей сайта «Подлёдка».</p>
    <h2>1. Оператор</h2>
    <p>[ФИО мастера / наименование, УНП], г. Рогачёв, Республика Беларусь. Контакты для обращений по вопросам персональных данных: [email].</p>
    <h2>2. Какие данные мы обрабатываем</h2>
    <p>Имя, номер телефона, адрес электронной почты, адрес доставки или пункт выдачи, состав заказа и комментарий к нему.</p>
    <h2>3. Цели обработки</h2>
    <p>Оформление и исполнение заказа, связь с покупателем, доставка, ведение личного кабинета с историей заказов.</p>
    <h2>4. Правовое основание</h2>
    <p>Согласие субъекта персональных данных, которое даётся при оформлении заказа, а также исполнение договора купли-продажи.</p>
    <h2>5. Срок хранения</h2>
    <p>Данные хранятся в течение срока, необходимого для исполнения заказа и гарантийных обязательств, но не более [3 лет] с момента последнего заказа, если иное не требуется законодательством.</p>
    <h2>6. Передача третьим лицам</h2>
    <p>Данные передаются только перевозчикам (Белпочта, Европочта, СДЭК) в объёме, необходимом для доставки. Для хранения заказов и работы личного кабинета используется облачный сервис [Supabase]; уведомления о заказах мастер получает в Telegram.</p>
    <h2>7. Ваши права</h2>
    <p>Вы вправе отозвать согласие, получить информацию о своих данных, потребовать их изменения или удаления, направив обращение на [email]. Ответ — в течение 15 дней.</p>
    <h2>8. Данные в браузере</h2>
    <p>Корзина, избранное и выбранная валюта хранятся в памяти вашего браузера (localStorage) и не передаются на сервер до оформления заказа.</p>
    <p class="small">Редакция от [дата].</p>
  </article>
</main>
""", "simple.js"))

# ---------- 404 ----------
pages.append(page("404.html", "Страница не найдена", "Такой страницы нет.",
    f"""
<main class="wrap notfound">
  <div class="h-xl">404</div>
  <h1 class="h-md" style="margin:18px 0 14px">Ушла под лёд</h1>
  <p class="lead" style="margin:0 auto 32px">Такой страницы нет. Зато есть конструктор, где можно собрать мормышку.</p>
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="constructor.html">Конструктор</a><a class="btn" href="index.html">На главную</a></div>
</main>
""", "simple.js", '<meta name="robots" content="noindex">\n'))

# ---------- sitemap / robots ----------
public = ["index.html", "constructor.html", "gallery.html", "delivery.html", "faq.html", "contacts.html", "privacy.html"]
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for p in public:
    loc = f"{SITE_URL}/" if p == "index.html" else f"{SITE_URL}/{p}"
    sm.append(f"  <url><loc>{loc}</loc><changefreq>weekly</changefreq><priority>{'1.0' if p == 'index.html' else '0.7'}</priority></url>")
sm.append("</urlset>")
(ROOT / "sitemap.xml").write_text("\n".join(sm) + "\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /account.html\nDisallow: /thanks.html\n\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")

print("Собрано страниц:", len(pages))
