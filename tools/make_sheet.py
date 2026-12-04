#!/usr/bin/env python3
"""Создаёт шаблон Google-таблицы sheet/podledka-catalog.xlsx из assets/data/catalog.json.
Запуск: python3 tools/make_sheet.py"""
import json
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.comments import Comment

ROOT = Path(__file__).resolve().parent.parent
cat = json.loads((ROOT / "assets/data/catalog.json").read_text(encoding="utf-8"))

TYPE_RU = {"glass": "прозрачный", "core": "с серединкой", "opaque": "непрозрачный", "catseye": "кошачий глаз", "fluo": "флуоресцент", "tungsten": "вольфрам"}
SETTINGS_HELP = {
    "brand": "Название бренда", "city": "Город мастерской", "phone": "Телефон, как показывать на сайте",
    "viber": "Номер для Viber, только цифры с +", "whatsapp": "Номер для WhatsApp, только цифры без +",
    "telegram": "Ник в Telegram без @", "email": "Почта для связи", "lead_time": "Срок изготовления",
}

wb = Workbook()
wb.remove(wb.active)
HEAD = Font(bold=True, color="FFFFFF")
FILL = PatternFill("solid", fgColor="1B2228")


def sheet(name, headers, rows, widths, note=None):
    ws = wb.create_sheet(name)
    ws.append(headers)
    for c in ws[1]:
        c.font = HEAD
        c.fill = FILL
        c.alignment = Alignment(vertical="center")
    for r in rows:
        ws.append(r)
    for i, w in enumerate(widths):
        ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = "A2"
    ws.row_dimensions[1].height = 22
    if note:
        ws["A1"].comment = Comment(note, "Подлёдка")
    return ws


def yesno(ws, col, last=300):
    dv = DataValidation(type="list", formula1='"да,нет"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f"{col}2:{col}{last}")


def ref(ws, col, src, last=300):
    dv = DataValidation(type="list", formula1=f"={src}", allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f"{col}2:{col}{last}")


s = cat["settings"]
sheet("Настройки", ["Ключ", "Значение", "Пояснение"], [[k, s[k], SETTINGS_HELP.get(k, "")] for k in s], [16, 34, 44],
      "Ключи в первой колонке не меняйте — меняйте только значения.")

ws = sheet("Формы", ["id", "Название", "Описание", "Толщины, мм", "Показывать"],
           [[x["id"], x["name"], x["desc"], "; ".join(str(v).replace(".", ",") for v in x["sizes"]), "да"] for x in cat["shapes"]],
           [12, 16, 70, 22, 12], "id — латиницей, не меняйте у существующих форм. Толщины — через точку с запятой. Новая форма появится в конструкторе только после того, как для неё нарисуют 3D-модель.")
yesno(ws, "E")

ws = sheet("Покрытия", ["id", "Название", "Цвет", "Шероховатость", "Показывать"],
           [[x["id"], x["name"], x["hex"], x["roughness"], "да"] for x in cat["coatings"]], [12, 18, 12, 16, 12],
           "Цвет — HEX-код (#RRGGBB). Шероховатость: 0 — зеркало, 1 — мат. Обычно 0,2–0,35.")
yesno(ws, "E")

sheet("Размеры", ["Толщина, мм", "Крючок", "Вес, г"], [[x["mm"], x["hook"], x["weight"]] for x in cat["sizes"]], [14, 12, 10],
      "Какой крючок ставится на тело такой толщины. Вес — по желанию, покажется в конструкторе.")

ws = sheet("Бисер", ["id", "Название", "Цвет", "Тип", "Показывать"],
           [[x["id"], x["name"], x["hex"], TYPE_RU[x["type"]], "да"] for x in cat["beads"]], [14, 32, 12, 18, 12],
           "Новый цвет: придумайте id латиницей, укажите HEX-цвет и тип. «нет» в последней колонке — скрыть цвет.")
dv = DataValidation(type="list", formula1='"' + ",".join(TYPE_RU.values()) + '"', allow_blank=False)
ws.add_data_validation(dv)
dv.add("D2:D500")
yesno(ws, "E", 500)

sheet("Подвески", ["id", "Название", "Цвет"], [[x["id"], x["name"], x["hex"]] for x in cat["pendants"]], [12, 18, 12],
      "Строка none — «без подвески», оставьте её первой.")

price_rows = [["base", "Базовая цена мормышки (если не задана цена формы)", ""]]
price_rows += [[f"shape:{x['id']}", f"Цена формы «{x['name']}»", ""] for x in cat["shapes"]]
price_rows += [[f"size:{str(x['mm'])}", f"Доплата за толщину {str(x['mm']).replace('.', ',')} мм", ""] for x in cat["sizes"]]
price_rows += [[f"coating:{x['id']}", f"Доплата за покрытие «{x['name']}»", ""] for x in cat["coatings"]]
price_rows += [[f"beadshape:{x['id']}", f"Доплата за форму бусины «{x['name']}»", ""] for x in cat["beadShapes"]]
price_rows += [[f"bead:{k}", f"Доплата за бисер «{v}»", ""] for k, v in TYPE_RU.items()]
price_rows += [["pendant", "Доплата за подвеску", ""], ["custom", "Доплата за свой цвет бисера", ""]]
sheet("Цены", ["Код", "Описание", "Цена, BYN"], price_rows, [20, 52, 12],
      "Пока цены пустые, на сайте пишется «Цена уточняется». Итог = цена формы (или base) + доплаты. Пустая доплата = 0.")

opts = ["Форма", "Покрытие", "Толщина", "Форма бусины", "Бисер", "Подвеска"]
def cfgrow(c):
    return [c["shape"], c["coating"], c["size"], c["beadShape"], c["bead"], c["pendant"]]

ws = sheet("Наличие", ["id", "Название", *opts, "Количество", "Цена, BYN", "Фото"],
           [[x["id"], x["title"], *cfgrow(x["config"]), x["qty"], x["price"] or "", x["photo"]] for x in cat["stock"]],
           [8, 24, 12, 12, 10, 14, 14, 12, 12, 12, 40],
           "Что есть в наличии. Количество 0 — карточка скрывается. Фото — ссылка «Поделиться» из Google Диска (доступ «все, у кого есть ссылка»). Без фото покажется 3D-превью.")
for col, src in zip("CDFGH", ["Формы!$A$2:$A$50", "Покрытия!$A$2:$A$50", None, "Бисер!$A$2:$A$500", "Подвески!$A$2:$A$20"]):
    if src:
        ref(ws, col, src)
dv = DataValidation(type="list", formula1='"round,faceted,cube"', allow_blank=True)
ws.add_data_validation(dv)
dv.add("F2:F300")

ws = sheet("Галерея", ["Фото", "Подпись", *opts],
           [[x["img"], x["title"], *cfgrow(x["config"])] for x in cat["gallery"]],
           [44, 40, 12, 12, 10, 14, 14, 12],
           "Фото — ссылка «Поделиться» из Google Диска. Параметры справа — по желанию: тогда под фото появится кнопка «Собрать похожую».")
for col, src in zip("CDGH", ["Формы!$A$2:$A$50", "Покрытия!$A$2:$A$50", "Бисер!$A$2:$A$500", "Подвески!$A$2:$A$20"]):
    ref(ws, col, src)

sheet("FAQ", ["Вопрос", "Ответ"], [[x["q"], x["a"]] for x in cat["faq"]], [44, 110])

out = ROOT / "sheet/podledka-catalog.xlsx"
out.parent.mkdir(exist_ok=True)
wb.save(out)
print("Готово:", out)
