# Подлёдка — сайт-конфигуратор мормышек

Статический сайт без сборки: HTML, CSS и JS-модули. Three.js и GSAP грузятся с CDN.
Работает на GitHub Pages. Контент берётся из Google-таблицы, заказы и кабинет идут через Supabase (бесплатный тариф).

## Что где лежит

| Путь | Что это |
|---|---|
| `index.html`, `constructor.html`, … | страницы (собираются скриптом `tools/build_pages.py`) |
| `assets/css/main.css`, `pages.css` | стили: тёмный туман, стекло, адаптив |
| `assets/js/jig3d.js` | 3D-мормышка: тело, бисер, крючок, подвеска, миниатюры |
| `assets/js/shapes.js` | профили форм тела (капля, муравей, уралка, гвоздик) |
| `assets/js/pages/*.js` | логика страниц |
| `assets/js/config.js` | **настройки: ID таблицы, ключи Supabase** |
| `assets/data/catalog.json` | запасной каталог, пока таблица не подключена |
| `sheet/podledka-catalog.xlsx` | шаблон Google-таблицы |
| `supabase/` | база данных и серверные функции (заказы, Telegram, почта) |

## Посмотреть локально

```bash
python3 tools/serve.py
```
Откройте http://127.0.0.1:8765

---

## 1. Google-таблица (каталог, наличие, цены, FAQ)

1. Откройте [Google Диск](https://drive.google.com) → «Создать» → «Загрузить файл» → выберите `sheet/podledka-catalog.xlsx`.
2. Откройте файл → «Файл» → «Сохранить как Google Таблицу».
3. «Настройки доступа»:
   - «Все, у кого есть ссылка» → **Читатель** (иначе сайт не сможет читать таблицу).
   - Добавьте почту Алексея → **Редактор**.
4. Скопируйте ID из адреса: `docs.google.com/spreadsheets/d/`**`ВОТ_ЭТОТ_ID`**`/edit`.
5. Вставьте его в `assets/js/config.js` → `sheetId: '...'`.

Как пользоваться (подсказки есть в первой ячейке каждого листа):
- **Настройки** — телефон, Telegram, Viber, WhatsApp, почта. Сейчас там заглушки, их нужно заменить.
- **Бисер** — новый цвет добавляется строкой: id латиницей, название, HEX-цвет, тип. «нет» в колонке «Показывать» скрывает цвет.
- **Наличие** — количество 0 скрывает карточку. Фото — ссылка «Поделиться» из Google Диска; без фото покажется 3D-превью.
- **Галерея** — ссылки на фото работ.
- **Цены** — пока пустые, на сайте пишется «Цена уточняется». Итог считается так: цена формы (или `base`) плюс доплаты.
- Сайт подхватывает изменения в течение ~5 минут.

## 2. Публикация на GitHub Pages

1. Создайте репозиторий `podledka` на GitHub (Public).
2. Загрузите в него всё содержимое папки: «Add file» → «Upload files» или через git.
3. «Settings» → «Pages» → «Deploy from a branch» → `main` / `(root)` → Save.
4. Через минуту сайт откроется по адресу `https://ВАШ_ЛОГИН.github.io/podledka/`.
5. Впишите этот адрес в `tools/build_pages.py` (`SITE_URL`), выполните `python3 tools/build_pages.py` и загрузите обновлённые файлы. Это нужно для SEO и превью ссылок.
6. Подключите сайт к [Яндекс.Вебмастеру](https://webmaster.yandex.ru) и [Google Search Console](https://search.google.com/search-console) и отправьте туда `sitemap.xml`.

## 3. Telegram-бот

1. В Telegram откройте @BotFather → `/newbot` → придумайте имя → получите **токен**.
2. Токен понадобится в шаге 4.

## 4. Supabase: кабинет, заказы, уведомления

1. Зарегистрируйтесь на [supabase.com](https://supabase.com) → «New project» (регион — Frankfurt).
2. **SQL Editor** → вставьте `supabase/schema.sql` → Run.
3. **Authentication → Providers → Email** — включено. **Email Templates → Magic Link**: добавьте в текст письма строку `Ваш код: {{ .Token }}` (вход в кабинет идёт по коду).
4. **Authentication → URL Configuration** → Site URL = адрес сайта.
5. **Edge Functions → Deploy a new function → Via Editor**:
   - функция `order`: вставьте код из `supabase/functions/order/index.ts`;
   - функция `tg-webhook`: код из `supabase/functions/tg-webhook/index.ts`, в её настройках **выключите «Verify JWT»**.
6. **Edge Functions → Secrets** — добавьте:
   - `TELEGRAM_BOT_TOKEN` — токен из шага 3;
   - `TELEGRAM_WEBHOOK_SECRET` — любая длинная строка из латиницы и цифр;
   - `SITE_URL` — адрес сайта;
   - `MASTER_EMAIL` — почта Алексея для копий заказов.
7. Подключите бота к функции: откройте в браузере ссылку (подставьте свои значения)
   ```
   https://api.telegram.org/botТОКЕН/setWebhook?url=https://ПРОЕКТ.supabase.co/functions/v1/tg-webhook&secret_token=СЕКРЕТ
   ```
8. Напишите боту `/start`. Он ответит **chat id**: добавьте его в секрет `TELEGRAM_CHAT_ID`.
9. **Project Settings → API**: скопируйте `Project URL` и `anon public` ключ в `assets/js/config.js` (`supabaseUrl`, `supabaseAnonKey`). Anon-ключ публичный, хранить его в коде безопасно: доступ к данным ограничен правилами в `schema.sql`.

После этого заказы приходят Алексею в Telegram с картинками сборок и кнопками «Принят / В работе / Отправлен / Отменён». Статус сразу виден покупателю в кабинете.

Пока Supabase не подключён, сайт тоже принимает заказы: после оформления покупатель отправляет готовый текст заказа мастеру в Telegram, WhatsApp, Viber или на почту.

## 5. Почта (необязательно)

1. Зарегистрируйтесь на [resend.com](https://resend.com) → API Keys → создайте ключ → секрет `RESEND_API_KEY`.
2. **Важно:** без своего домена Resend отправляет письма только на почту владельца аккаунта. Копии заказов мастеру работать будут, а подтверждения покупателям — только после того, как вы подключите домен в Resend и укажете `MAIL_FROM`, например `Подлёдка <orders@podledka.by>`.

## Перед запуском

- [ ] Контакты в листе «Настройки».
- [ ] Реквизиты, email и сроки в `privacy.html`: квадратные скобки в `tools/build_pages.py` → пересобрать.
- [ ] Цены в листе «Цены».
- [ ] Фото работ в листе «Галерея».

## Как менять

- **Тексты страниц** — `tools/build_pages.py`, затем `python3 tools/build_pages.py`.
- **Шаблон таблицы** после правки `catalog.json` — `python3 tools/make_sheet.py`.
- **Новая форма тела** — добавить профиль в `assets/js/shapes.js` и строку в лист «Формы» (id должен совпадать).
- **Грузики для летней рыбалки** — заготовка: новый тип изделия в конструкторе по тому же принципу (свои профили форм и параметры).
