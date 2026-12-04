// Настройки сайта. Заполняются один раз — инструкция в README.md.
export const CONFIG = {
  // ID Google-таблицы (часть ссылки между /d/ и /edit). Пусто — сайт берёт данные из assets/data/catalog.json
  sheetId: '',

  // Supabase: личный кабинет, приём заказов, Telegram и почта. Пусто — заказ отправляется мастеру через мессенджер.
  supabaseUrl: '',
  supabaseAnonKey: '',

  // Если курс Нацбанка РБ недоступен — сколько российских рублей за 1 BYN
  rubPerBynFallback: 28,
};
