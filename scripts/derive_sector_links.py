#!/usr/bin/env python3
"""Derive EcoNet intersectoral links for Bulgaria from official Eurostat statistics.

Replaces the hand-authored "three neighbours per sector" registry with links whose
existence and strength come from measured flows:

* Rule A — monetary linkage (Eurostat ``naio_10_cp16``, use table at basic prices, BG,
  2020–2022, MIO_EUR, total = domestic + imported). For every sub-industry of a focal
  sector we compute
    upstream share   = purchases of counterpart products / sub-industry intermediate consumption
    downstream share = counterpart purchases of sub-industry products / total use of those products
  A link qualifies when, for some sub-industry and direction, the 2020–2022 mean is ≥ 3 %
  and the 2022 value is ≥ 2 % (persistent, not a one-year artefact).
* Rule B — physical energy dependence (Eurostat ``env_ac_pefasu``, BG, 2023): electricity +
  derived heat ≥ 30 % of the focal sector's energy use → grid link; transport diesel +
  heating gas-oil ≥ 50 % → fuel-supply link.
* Documented exclusions — counterparts without an energy / cost / CO₂ burden-transfer
  channel (pharmaceuticals) and NACE artefacts outside the focal definition (pipeline gas
  purchases inside H49 for an urban fleet).

Spill/benefit coefficients for the scenario engine are scaled from the measured link
strength and the counterpart's energy and CO₂ intensity (PEFA 2023, AEA CO₂ 2024, output
from the 2022 use table). The monthly short-term statistics (2025-11…2026-10) are recorded
as a recent-activity check only — 11 monthly points are too few to infer linkage.

Usage (stdlib only, run from the repository root):

    python3 scripts/derive_sector_links.py            # use committed snapshots
    python3 scripts/derive_sector_links.py --fetch    # refresh snapshots from Eurostat first

Writes:
    research_notes/sector-links/linkage_evidence.json
    config/simulation/neighbor_effects.json
    config/simulation/sector_profiles.json   (connected_labels, default_focus only)
    config/relationships/sector_links.json   (generated io_* / phys_* entries only)
"""

from __future__ import annotations

import argparse
import json
import math
import statistics
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "research_notes" / "sector-links" / "raw"
EUROSTAT = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data"

IO_YEARS = ["2020", "2021", "2022"]
PEFA_YEAR = "2023"
AEA_YEAR = "2024"
STS_WINDOW = ("2025-11", "2026-10")

MEAN_THRESHOLD = 0.03
LATEST_THRESHOLD = 0.02
GRID_PHYSICAL_THRESHOLD = 0.30
FUEL_PHYSICAL_THRESHOLD = 0.50

SNAPSHOTS = {
    **{
        f"naio_10_cp16_BG_{y}.json": f"naio_10_cp16?format=JSON&geo=BG&unit=MIO_EUR&stk_flow=TOTAL&time={y}&lang=en"
        for y in IO_YEARS
    },
    "env_ac_pefasu_BG.json": "env_ac_pefasu?format=JSON&geo=BG&unit=TJ&stk_flow=USE&lang=en&sinceTimePeriod=2022",
    "env_ac_ainah_r2_BG_CO2.json": "env_ac_ainah_r2?format=JSON&geo=BG&unit=THS_T&airpol=CO2&lang=en&sinceTimePeriod=2020",
    "sts_inpr_m_BG.json": "sts_inpr_m?format=JSON&geo=BG&s_adj=SCA&unit=I21&lang=en&sinceTimePeriod=2024-01",
    "sts_copr_m_BG.json": "sts_copr_m?format=JSON&geo=BG&s_adj=SCA&unit=I21&lang=en&sinceTimePeriod=2024-01",
    "sts_trtu_m_BG.json": "sts_trtu_m?format=JSON&geo=BG&s_adj=SCA&unit=I21&indic_bt=VOL_SLS&lang=en&sinceTimePeriod=2024-01",
}

# --- Focal (product) sectors -------------------------------------------------------------
# sub-industries: NACE codes as used in naio_10_cp16 ``ind_use``; env: codes as used in
# PEFA / AEA ``nace_r2``; sts: (snapshot, nace) for the recent-activity check.
MANUF = ["C10-12", "C13-15", "C16", "C17", "C18", "C19", "C20", "C21", "C22", "C23",
         "C24", "C25", "C26", "C27", "C28", "C29", "C30", "C31_32", "C33"]
FOCAL: dict[str, dict[str, Any]] = {
    "agri": {"subs": {"A01": ["A01"]}, "env": ["A01"], "sts": None},
    "logistics": {"subs": {"H52": ["H52"]}, "env": ["H52"], "sts": None},
    "buildings": {"subs": {"O": ["O"], "P": ["P"]}, "env": ["O", "P"], "sts": None},
    "construction": {"subs": {"F": ["F"]}, "env": ["F"], "sts": ("sts_copr_m_BG.json", "F")},
    "hospitality": {"subs": {"I55": ["I55"], "Q86": ["Q86"]}, "env": ["I", "Q86"], "sts": None},
    "retail": {"subs": {"G47": ["G47"]}, "env": ["G47"], "sts": ("sts_trtu_m_BG.json", "G47")},
    "transport": {"subs": {"H49": ["H49"], "H53": ["H53"]}, "env": ["H49", "H53"], "sts": None},
    "manufacturing": {"subs": {"C": MANUF}, "env": ["C"], "sts": ("sts_inpr_m_BG.json", "C")},
}

# --- Counterparts -------------------------------------------------------------------------
# io: NACE/CPA codes in the use table; env: PEFA/AEA codes for intensities; focal: the
# EcoNet sector this counterpart corresponds to (display code reuse); code: display code.
COUNTERPARTS: dict[str, dict[str, Any]] = {
    "energy_grid": {"io": ["D"], "env": ["D"], "code": "D35", "activity": "nace_rev2_D35",
                    "label": "Енергийно снабдяване", "label_en": "Electricity, gas, steam supply",
                    "kind": "енергиен сектор"},
    "water": {"io": ["E36"], "env": ["E36"], "code": "E36", "activity": "nace_rev2_E36",
              "label": "ВиК услуги", "label_en": "Water supply", "kind": "воден сектор"},
    "waste": {"io": ["E37-39"], "env": ["E37-E39"], "code": "E37-39", "activity": "nace_rev2_E37_39",
              "label": "Канализация и отпадъци", "label_en": "Sewerage and waste", "kind": "екологичен сектор"},
    "fuels": {"io": ["C19"], "env": ["C19"], "code": "C19", "activity": "nace_rev2_C19",
              "label": "Горива", "label_en": "Coke and refined petroleum", "kind": "горивен сектор"},
    "chemicals": {"io": ["C20"], "env": ["C20"], "code": "C20", "activity": "nace_rev2_C20",
                  "label": "Химическа промишленост", "label_en": "Chemicals", "kind": "индустриален сектор"},
    "food_mfg": {"io": ["C10-12"], "env": ["C10-C12"], "code": "C10-12", "activity": "nace_rev2_C10_12",
                 "label": "Хранителна промишленост", "label_en": "Food and beverages", "kind": "хранителна индустрия"},
    "minerals": {"io": ["C23"], "env": ["C23"], "code": "C23", "activity": "nace_rev2_C23",
                 "label": "Строителни материали", "label_en": "Non-metallic minerals", "kind": "индустриален сектор"},
    "metals": {"io": ["C24", "C25"], "env": ["C24", "C25"], "code": "C24-25", "activity": "nace_rev2_C24_25",
               "label": "Метали и метални изделия", "label_en": "Basic and fabricated metals", "kind": "индустриален сектор"},
    "machinery": {"io": ["C27", "C28"], "env": ["C27", "C28"], "code": "C27-28", "activity": "nace_rev2_C27_28",
                  "label": "Машини и електрооборудване", "label_en": "Machinery and electrical equipment",
                  "kind": "индустриален сектор"},
    "vehicles": {"io": ["C29", "C30"], "env": ["C29", "C30"], "code": "C29-30", "activity": "nace_rev2_C29_30",
                 "label": "Превозни средства", "label_en": "Motor vehicles and transport equipment",
                 "kind": "автомобилна индустрия"},
    "rubber_plastic": {"io": ["C22"], "env": ["C22"], "code": "C22", "activity": "nace_rev2_C22",
                       "label": "Пластмаси и опаковки", "label_en": "Rubber and plastics", "kind": "индустриален сектор"},
    "paper": {"io": ["C17"], "env": ["C17"], "code": "C17", "activity": "nace_rev2_C17",
              "label": "Хартия", "label_en": "Paper products", "kind": "индустриален сектор"},
    "textiles": {"io": ["C13-15"], "env": ["C13-C15"], "code": "C13-15", "activity": "nace_rev2_C13_15",
                 "label": "Текстил", "label_en": "Textiles", "kind": "индустриален сектор"},
    "wood": {"io": ["C16"], "env": ["C16"], "code": "C16", "activity": "nace_rev2_C16",
             "label": "Дървообработване", "label_en": "Wood products", "kind": "индустриален сектор"},
    "agri": {"io": ["A01"], "env": ["A01"], "code": "A01", "activity": "nace_rev2_A", "focal": "agri",
             "label": "Селско стопанство", "label_en": "Agriculture", "kind": "аграрен сектор"},
    "mining": {"io": ["B"], "env": ["B"], "code": "B", "activity": "nace_rev2_B",
               "label": "Добивна промишленост", "label_en": "Mining and quarrying", "kind": "добивен сектор"},
    "construction": {"io": ["F"], "env": ["F"], "code": "F", "activity": "nace_rev2_F", "focal": "construction",
                     "label": "Строителство", "label_en": "Construction", "kind": "строителен сектор"},
    "wholesale": {"io": ["G46"], "env": ["G46"], "code": "G46", "activity": "nace_rev2_G46",
                  "label": "Търговия на едро", "label_en": "Wholesale trade", "kind": "търговски сектор"},
    "retail": {"io": ["G47"], "env": ["G47"], "code": "G47", "activity": "nace_rev2_G47", "focal": "retail",
               "label": "Търговия на дребно", "label_en": "Retail trade", "kind": "търговски сектор"},
    "land_transport": {"io": ["H49"], "env": ["H49"], "code": "H49", "activity": "nace_rev2_H49",
                       "focal": "transport", "label": "Сухопътен транспорт", "label_en": "Land transport",
                       "kind": "транспортен сектор"},
    "warehousing": {"io": ["H52"], "env": ["H52"], "code": "H52", "activity": "nace_rev2_H52",
                    "focal": "logistics", "label": "Складиране", "label_en": "Warehousing",
                    "kind": "складов сектор"},
    "postal": {"io": ["H53"], "env": ["H53"], "code": "H53", "activity": "nace_rev2_H53", "focal": "transport",
               "label": "Пощенски и куриерски услуги", "label_en": "Postal and courier", "kind": "транспортен сектор"},
    "hospitality": {"io": ["I55"], "env": ["I"], "code": "I55", "activity": "nace_rev2_I55", "focal": "hospitality",
                    "label": "Хотелиерство", "label_en": "Accommodation", "kind": "сектор услуги"},
    "food_service": {"io": ["I56"], "env": ["I"], "code": "I56", "activity": "nace_rev2_I56",
                     "label": "Ресторантьорство", "label_en": "Food service", "kind": "сектор услуги"},
    "real_estate": {"io": ["L68B"], "env": ["L"], "code": "L68", "activity": "nace_rev2_L68",
                    "label": "Недвижими имоти и наеми", "label_en": "Real estate", "kind": "сектор недвижими имоти"},
    "building_services": {"io": ["N81"], "env": ["N"], "code": "N81", "activity": "nace_rev2_N81",
                          "label": "Сградни услуги", "label_en": "Services to buildings", "kind": "сектор услуги"},
    "repair_install": {"io": ["C33"], "env": ["C33"], "code": "C33", "activity": "nace_rev2_C33",
                       "label": "Ремонт и монтаж на машини", "label_en": "Repair and installation",
                       "kind": "индустриален сектор"},
    "public_admin": {"io": ["O"], "env": ["O"], "code": "O", "activity": "nace_rev2_O", "focal": "buildings",
                     "label": "Държавно управление", "label_en": "Public administration", "kind": "публичен сектор"},
    "education": {"io": ["P"], "env": ["P"], "code": "P", "activity": "nace_rev2_P", "focal": "buildings",
                  "label": "Образование", "label_en": "Education", "kind": "публичен сектор"},
    "health": {"io": ["Q86"], "env": ["Q86"], "code": "Q86", "activity": "nace_rev2_Q86", "focal": "hospitality",
               "label": "Здравеопазване", "label_en": "Human health", "kind": "сектор услуги"},
    "pharma": {"io": ["C21"], "env": ["C21"], "code": "C21", "activity": "nace_rev2_C21",
               "label": "Фармацевтика", "label_en": "Pharmaceuticals", "kind": "индустриален сектор"},
}

UNIVERSE_EXCLUSIONS = {
    "pharma": "Medicines are a real cost input for hospitals and administration, but there is no "
              "energy, cost or CO₂ burden-transfer channel from the focal sector's efficiency measures.",
}
LINK_EXCLUSIONS = {
    ("transport", "mining"): "H49 includes pipeline transport; its 2022 natural-gas purchases (B06) "
                             "belong to gas transmission, not to the urban electric / courier fleet.",
}

# --- Narrative per link (title, good_footer, bad_footer, formula) --------------------------
TEXT: dict[tuple[str, str], tuple[str, str, str, str]] = {
    ("agri", "chemicals"): ("Торове и препарати за растителна защита", "Прецизно торене без излишни дози",
                            "Компенсиране на добива с повече азотни торове", "ΔChem(E, C, CO₂) ≤ 0 при прецизно торене"),
    ("agri", "food_mfg"): ("Хранително-вкусова преработка", "Равномерни доставки към преработвателите",
                           "Пикови доставки и охлаждане в цеховете", "ΔFood(E, C, CO₂) ≤ 0 при планирана беритба"),
    ("agri", "wholesale"): ("Изкупуване и търговия на едро", "Директни договори без междинно складиране",
                            "Изкупуване на едро с допълнително съхранение", "ΔWholesale(E, C, CO₂) ≤ 0 при директни договори"),
    ("agri", "rubber_plastic"): ("Оранжерийно фолио и поливни тръби", "Дълготрайни поливни системи и фолио",
                                 "Подмяна на фолио и тръби след прегряване", "ΔPlast(E, C, CO₂) ≤ 0 при сезонна подмяна"),
    ("agri", "real_estate"): ("Аренда на земя и наем на постройки", "Стабилни арендни договори",
                              "Наемане на допълнителни площи и помещения", "ΔLand(E, C, CO₂) ≤ 0 без допълнителни площи"),
    ("agri", "fuels"): ("Дизел за селскостопанска техника", "Електрически помпи в сутрешния прозорец",
                        "Дизелови помпи и агрегати на полето", "ΔFuel(E, C, CO₂) ≤ 0 без дизелови агрегати"),
    ("logistics", "wholesale"): ("Търговия на едро и дистрибутори", "Синхронизиран прием на палети",
                                 "Престой на камиони пред рампите", "ΔWholesale(E, C, CO₂) ≤ 0 при слотове за прием"),
    ("logistics", "land_transport"): ("Сухопътен товарен транспорт", "Консолидирани курсове по график",
                                      "Полупразни експресни курсове", "ΔFreight(E, C, CO₂) ≤ 0 при запълване > 85%"),
    ("logistics", "retail"): ("Търговска мрежа и супермаркети", "Запазен срок на годност на рафта",
                              "Брак и загуба на стока в магазините", "ΔRetail(E, C, CO₂) ≤ 0 при ΔT < 1.5°C"),
    ("logistics", "rubber_plastic"): ("Опаковки и стреч фолио", "Многократни опаковки и палети",
                                      "Допълнително фолио и еднократни опаковки", "ΔPack(E, C, CO₂) ≤ 0 при многократни опаковки"),
    ("logistics", "construction"): ("Поддръжка на складови сгради", "Планова поддръжка на изолацията",
                                    "Аварийни ремонти на хладилни камери", "ΔMaint(E, C, CO₂) ≤ 0 при планова поддръжка"),
    ("logistics", "real_estate"): ("Наем на складови площи", "Плътно използване на наетата площ",
                                   "Допълнителни наети площи за буфер", "ΔSpace(E, C, CO₂) ≤ 0 при оборот < 14 д."),
    ("logistics", "metals"): ("Металургия и метални изделия", "Планирано складиране на метални продукти",
                              "Задържане на продукция в складовете", "ΔMetal(E, C, CO₂) ≤ 0 при планирано извозване"),
    ("logistics", "energy_grid"): ("Електроенергийна мрежа", "Висок КПД в нощния прозорец",
                                   "Спад в КПД при наваксване", "ΔGrid(E, C, CO₂) ≤ 0 при нощно охлаждане"),
    ("buildings", "construction"): ("Ремонти и строителни дейности", "Липса на конденз и амортизация",
                                    "Конденз и разходи за ремонти", "ΔMaint(E, C, CO₂) ≤ 0 при T_стени > 14°C"),
    ("buildings", "energy_grid"): ("Електро- и топлопреносна мрежа", "Плавно подгряване без сутрешен пик",
                                   "Пиков удар в понеделник 06:00–09:00", "ΔGrid(E, C, CO₂) ≤ 0 при дежурен режим"),
    ("buildings", "fuels"): ("Горива за котелни и служебен транспорт", "Котелни в оптимален режим",
                             "Догряване с котли на течно гориво", "ΔFuel(E, C, CO₂) ≤ 0 без локални котли"),
    ("buildings", "food_mfg"): ("Храна за училищни столове", "Планирано меню без излишъци",
                                "Излишна храна и допълнително охлаждане", "ΔFood(E, C, CO₂) ≤ 0 при планирани порции"),
    ("buildings", "paper"): ("Хартия и канцеларски материали", "Електронен документооборот",
                             "Ръст на печат при изнесени процеси", "ΔPaper(E, C, CO₂) ≤ 0 при е-документи"),
    ("construction", "minerals"): ("Цимент, бетон и керамика", "Рециклирани добавки без енергиен пик",
                                   "Енергоемък клинкер и допълнителни добавки", "ΔMat(E, C, CO₂) ≤ 0 при локални суровини"),
    ("construction", "metals"): ("Арматура и метални конструкции", "Точно оразмерена арматура",
                                 "Преразход на стомана и отпадъчен метал", "ΔSteel(E, C, CO₂) ≤ 0 при оптимизирано армиране"),
    ("construction", "machinery"): ("Строителна техника и електрооборудване", "Споделено ползване на техниката",
                                    "Допълнителни агрегати на обекта", "ΔEquip(E, C, CO₂) ≤ 0 при споделена техника"),
    ("construction", "public_admin"): ("Публични възложители и инвестиции", "Обекти по график без анекси",
                                       "Удължени срокове и допълнителни разходи", "ΔPublic(E, C, CO₂) ≤ 0 без анекси"),
    ("construction", "land_transport"): ("Сухопътен транспорт и превози", "Регионални доставки в радиус < 45 км",
                                         "Дълги курсове с тежкотоварни камиони", "ΔFreight(E, C, CO₂) ≤ 0 при радиус < 45 км"),
    ("hospitality", "energy_grid"): ("Електро- и топлоснабдяване", "Рекуперация на топлина от прането",
                                     "Електрически бойлери във върховия час", "ΔGrid(E, C, CO₂) ≤ 0 при рекуперация"),
    ("hospitality", "food_mfg"): ("Доставчици на храни", "Поръчки според прогнозната заетост",
                                  "Изхвърлена храна и спешни доставки", "ΔFood(E, C, CO₂) ≤ 0 при прогнозна заетост"),
    ("hospitality", "land_transport"): ("Транспорт на гости и текстил", "Еднократен курс за чисто пране",
                                        "Повторни курсове за неизпрани партиди", "ΔTrans(E, C, CO₂) ≤ 0 при брак < 2%"),
    ("hospitality", "warehousing"): ("Складиране на консумативи", "Запаси според заетостта",
                                     "Свръхзапаси на препарати и бельо", "ΔStock(E, C, CO₂) ≤ 0 при оборот < 30 д."),
    ("hospitality", "construction"): ("Ремонти и поддръжка на сградите", "Планова поддръжка на ВиК и котли",
                                      "Аварийни ремонти от варовик и корозия", "ΔMaint(E, C, CO₂) ≤ 0 при омекотена вода"),
    ("retail", "warehousing"): ("Разпределителни складове", "Ритмично зареждане на магазините",
                                "Спешни доставки от склада", "ΔDC(E, C, CO₂) ≤ 0 при обединени заявки"),
    ("retail", "real_estate"): ("Наем на търговски площи", "Ефективно използвана търговска площ",
                                "Разширени площи за буферни запаси", "ΔSpace(E, C, CO₂) ≤ 0 без допълнителни площи"),
    ("retail", "energy_grid"): ("Сградна климатизация и електромрежа", "Изолирани витрини облекчават ОВК",
                                "Сградната климатизация поема загубите", "ΔHVAC(E, C, CO₂) ≤ 0 при затворени врати"),
    ("retail", "land_transport"): ("Градска логистика и хладилни бусове", "Консолидирани нощни/ранни доставки",
                                   "Ежедневни полупразни бусове в пика", "ΔLogistics(E, C, CO₂) ≤ 0 при обед. заявки"),
    ("transport", "vehicles"): ("Превозни средства и резервни части", "Удължен живот на батериите",
                                "Ускорена подмяна на гуми и батерии", "ΔFleet(E, C, CO₂) ≤ 0 при плавно ускорение"),
    ("transport", "fuels"): ("Горива за смесения автопарк", "Електрически курсове вместо дизел",
                             "Дизелови резервни превозни средства", "ΔFuel(E, C, CO₂) ≤ 0 при ел. покритие > 90%"),
    ("transport", "warehousing"): ("Складове и товарни терминали", "Пристигане в определения слот",
                                   "Престой и повторно претоварване", "ΔTerminal(E, C, CO₂) ≤ 0 при спазен слот"),
    ("transport", "construction"): ("Пътна и зарядна инфраструктура", "Зарядни в съществуващи депа",
                                    "Нови зарядни станции и подсилване на мрежата", "ΔInfra(E, C, CO₂) ≤ 0 при заряд в депото"),
    ("transport", "wholesale"): ("Търговия на едро и дистрибуция", "Доставки в договорения прозорец",
                                 "Извънредни курсове към дистрибуторите", "ΔWholesale(E, C, CO₂) ≤ 0 без извънредни курсове"),
    ("transport", "energy_grid"): ("Градска електроразпределителна мрежа", "Нощен/обеден заряд без вечерен пик",
                                   "Пиково натоварване от 150kW зарядни", "ΔGrid(E, C, CO₂) ≤ 0 извън 18:00–21:00 ч."),
    ("transport", "retail"): ("Търговски и куриерски хъбове", "Навременни доставки без престой",
                              "Опашки на станции и закъснения в хъба", "ΔHubs(E, C, CO₂) ≤ 0 без престой на водачи"),
    ("manufacturing", "mining"): ("Добив на суровини и енергийни ресурси", "Оптимизиран разход на суровини",
                                  "Преразход на суровини при нощни серии", "ΔRaw(E, C, CO₂) ≤ 0 при брак < 1.2%"),
    ("manufacturing", "energy_grid"): ("Енергийна и топлопреносна мрежа", "Дневно ВЕИ потребление + рекуперация",
                                       "Нощно отопление и висок въглероден микс", "ΔGrid(E, C, CO₂) ≤ 0 при дневен ВЕИ прозорец"),
    ("manufacturing", "agri"): ("Селскостопански суровини", "Договорени доставки по сезон",
                                "Спешно изкупуване и съхранение на суровини", "ΔAgri(E, C, CO₂) ≤ 0 при сезонни договори"),
    ("manufacturing", "construction"): ("Строителни обекти (клиенти)", "Доставки по графика на обектите",
                                        "Натрупани запаси от материали", "ΔSite(E, C, CO₂) ≤ 0 при доставка по график"),
}

# Links in the previous registry (three per sector) → counterpart they referred to.
PREVIOUS_LINKS: dict[str, list[tuple[str, str | None]]] = {
    "agri": [("Електроенергийна мрежа", "energy_grid"), ("Хладилни складове", "warehousing"),
             ("Хладилен електротранспорт", "land_transport")],
    "logistics": [("Електроенергийна мрежа", "energy_grid"), ("Търговска мрежа и супермаркети", "retail"),
                  ("Градски дистрибуционен транспорт", "land_transport")],
    "buildings": [("Електро- и топлопреносна мрежа", "energy_grid"), ("Сградна поддръжка и конструкции", "construction"),
                  ("Образователни и общински услуги", "education")],
    "construction": [("Заводи за строителни материали", "minerals"), ("Тежкотоварен транспорт", "land_transport"),
                     ("Рециклиране и строителни депа", "waste")],
    "hospitality": [("ВиК и пречиствателни станции", "water"), ("Химическа индустрия и препарати", "chemicals"),
                    ("Текстилна логистика и повторни цикли", "land_transport")],
    "retail": [("Сградна климатизация и електромрежа", "energy_grid"), ("Градска логистика и хладилни бусове", "land_transport"),
               ("Преработка на биоотпадъци и депа", "waste")],
    "transport": [("Градска електроразпределителна мрежа", "energy_grid"), ("Градска мобилност и трафик", None),
                  ("Търговски и куриерски хъбове", "warehousing")],
    "manufacturing": [("Енергийна и топлопреносна мрежа", "energy_grid"), ("Складова логистика и буфери", "warehousing"),
                      ("Търговска мрежа и дистрибуция", "retail")],
}

SPILL_BUDGET = 0.65   # share of focal base transferable to all neighbours at full coupling
BENEFIT_RATIO = 0.22  # coordinated benefit as share of uncoordinated spill (prior registry mean)
# A link that dominates the energy mix (rule B) must not be rendered negligible only because
# energy is a small share of purchases: its weight is at least 10 % of the physical share.
PHYSICAL_FLOOR = 0.10


# --- JSON-stat helpers ---------------------------------------------------------------------
class Cube:
    def __init__(self, path: Path) -> None:
        data = json.loads(path.read_text(encoding="utf-8"))
        self.ids: list[str] = data["id"]
        sizes: list[int] = data["size"]
        self.index = {k: data["dimension"][k]["category"]["index"] for k in self.ids}
        self.labels = {k: data["dimension"][k]["category"].get("label", {}) for k in self.ids}
        self.strides = [math.prod(sizes[i + 1:]) for i in range(len(self.ids))]
        self.values: dict[str, float] = data.get("value", {})
        self.updated = data.get("updated")

    def get(self, **coords: str) -> float | None:
        offset = 0
        for i, dim in enumerate(self.ids):
            code = coords.get(dim)
            if code is None:
                pos = 0
            else:
                pos = self.index[dim].get(code)
                if pos is None:
                    return None
            offset += pos * self.strides[i]
        return self.values.get(str(offset))

    def series(self, **coords: str) -> dict[str, float]:
        out = {}
        for t in self.index["time"]:
            v = self.get(time=t, **coords)
            if v is not None:
                out[t] = v
        return out


def fetch_snapshots() -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    for name, query in SNAPSHOTS.items():
        url = f"{EUROSTAT}/{query}"
        req = urllib.request.Request(url, headers={"User-Agent": "econet-stat-derivation/1.0"})
        with urllib.request.urlopen(req, timeout=180) as resp:  # noqa: S310 — fixed Eurostat host
            body = resp.read()
        (RAW / name).write_bytes(body)
        print(f"fetched {name} ({len(body)} bytes)")


# --- Measurements --------------------------------------------------------------------------
def io_flow(cube: Cube, prods: list[str], inds: list[str]) -> float:
    return sum(cube.get(prd_ava=f"CPA_{p}", ind_use=i) or 0.0 for p in prods for i in inds)


def io_ic(cube: Cube, inds: list[str]) -> float:
    return sum(cube.get(prd_ava="P2_ADJ", ind_use=i) or 0.0 for i in inds)


def io_total_use(cube: Cube, prods: list[str]) -> float:
    return sum(cube.get(prd_ava=f"CPA_{p}", ind_use="TU") or 0.0 for p in prods)


def io_output(cube: Cube, inds: list[str]) -> float:
    return sum(cube.get(prd_ava="P1", ind_use=i) or 0.0 for i in inds)


def shares(cubes: dict[str, Cube], focal_codes: list[str], cp_codes: list[str]) -> dict[str, Any]:
    up, down, flow_up, flow_down = [], [], [], []
    for y in IO_YEARS:
        c = cubes[y]
        ic, tu = io_ic(c, focal_codes), io_total_use(c, focal_codes)
        fu, fd = io_flow(c, cp_codes, focal_codes), io_flow(c, focal_codes, cp_codes)
        up.append(fu / ic if ic else 0.0)
        down.append(fd / tu if tu else 0.0)
        flow_up.append(fu)
        flow_down.append(fd)
    return {
        "upstream": {"by_year": dict(zip(IO_YEARS, up)), "mean": statistics.fmean(up),
                     "flow_meur_2022": flow_up[-1]},
        "downstream": {"by_year": dict(zip(IO_YEARS, down)), "mean": statistics.fmean(down),
                       "flow_meur_2022": flow_down[-1]},
    }


def qualifies(direction: dict[str, Any]) -> bool:
    return direction["mean"] >= MEAN_THRESHOLD and direction["by_year"][IO_YEARS[-1]] >= LATEST_THRESHOLD


def pefa_mix(pefa: Cube, codes: list[str]) -> dict[str, float]:
    def total(prod: str) -> float:
        return sum(pefa.get(nace_r2=n, prod_nrg=prod, time=PEFA_YEAR) or 0.0 for n in codes)

    p00 = total("P00")
    if not p00:
        return {}
    return {
        "energy_use_tj": round(p00, 1),
        "electricity_heat_share": (total("P26") + total("P27")) / p00,
        "diesel_gasoil_share": (total("P17") + total("P18")) / p00,
    }


def intensities(pefa: Cube, aea: Cube, cube22: Cube, cp: dict[str, Any]) -> dict[str, float | None]:
    out = io_output(cube22, cp["io"])
    tj = sum(pefa.get(nace_r2=n, prod_nrg="P00", time=PEFA_YEAR) or 0.0 for n in cp["env"])
    kt = sum(aea.get(nace_r2=n, time=AEA_YEAR) or 0.0 for n in cp["env"])
    if cp["env"] == ["I"]:  # PEFA/AEA publish I only; apportion by output share of I55/I56
        total_i = io_output(cube22, ["I55", "I56"])
        frac = out / total_i if total_i else 1.0
        tj, kt = tj * frac, kt * frac
    if cp["env"] in (["L"], ["N"]):
        parent = {"L": ["L68A", "L68B"], "N": ["N77", "N78", "N79", "N80-82"]}[cp["env"][0]]
        total_p = io_output(cube22, parent)
        frac = out / total_p if total_p else 1.0
        tj, kt = tj * frac, kt * frac
    return {
        "output_meur_2022": round(out, 1),
        "energy_tj_per_meur": round(tj / out, 3) if out and tj else None,
        "co2_t_per_meur": round(kt * 1000 / out, 2) if out and kt else None,
    }


def recent_activity(name: str | None, nace: str | None) -> dict[str, Any] | None:
    if not name:
        return None
    cube = Cube(RAW / name)
    coords = {"nace_r2": nace}
    series = cube.series(**coords)
    window = {k: v for k, v in series.items() if STS_WINDOW[0] <= k <= STS_WINDOW[1]}
    prior = {k: v for k, v in series.items() if "2024-11" <= k <= "2025-10"}
    if not window:
        return None
    return {
        "dataset": name.split("_BG")[0],
        "nace": nace,
        "unit": "index 2021=100, seasonally and calendar adjusted",
        "window": f"{min(window)}…{max(window)}",
        "months": len(window),
        "mean_index": round(statistics.fmean(window.values()), 1),
        "prior_12m_mean_index": round(statistics.fmean(prior.values()), 1) if prior else None,
        "yoy_change": round(statistics.fmean(window.values()) / statistics.fmean(prior.values()) - 1, 4)
        if prior else None,
        "note": "Activity check only; 11–12 monthly points are too few to infer linkage.",
    }


# --- Coefficients --------------------------------------------------------------------------
def clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def build_coefficients(base: dict[str, float], links: list[dict[str, Any]]) -> None:
    weights = [link["weight"] for link in links]
    total = sum(weights)
    coupling = clamp(0.55 + 0.5 * total, 0.6, 1.25)

    def tilt(key: str) -> list[float]:
        vals = [link["counterpart_intensity"][key] for link in links]
        known = [v for v in vals if v]
        med = statistics.median(known) if known else 1.0
        return [clamp(math.sqrt(v / med), 0.5, 2.0) if v else 1.0 for v in vals]

    tilts = {"energy": tilt("energy_tj_per_meur"), "co2": tilt("co2_t_per_meur"), "cost": [1.0] * len(links)}
    for metric in ("energy", "cost", "co2"):
        budget = base[metric] * SPILL_BUDGET * coupling
        raw = [w * t for w, t in zip(weights, tilts[metric])]
        denom = sum(raw)
        for link, r in zip(links, raw):
            spill = max(3, round(budget * r / denom))
            link.setdefault("spill", {})[metric] = spill
            link.setdefault("benefit", {})[metric] = -max(1, round(spill * BENEFIT_RATIO))
    for link in links:
        link["coupling"] = round(coupling, 3)


# Python port of backend/src/lib/simulation/evaluate.ts — used only to sanity-check presets.
def js_round(x: float) -> int:
    return math.floor(x + 0.5)


def all_clean(base: dict[str, float], links: list[dict[str, Any]], p: dict[str, float]) -> bool:
    e, c, g, s = p["energyCut"] / 50, p["costCut"] / 50, p["co2Cut"] / 50, p["sync"] / 100
    avg = (e + c + g) / 3
    spill_f = (1 - s) ** 1.45 if avg > 0 else 0
    ben_f = (0.45 + 0.55 * avg) * s ** 1.15 if avg > 0 else 0
    vals = [
        (link["spill"]["energy"] * e * spill_f + link["benefit"]["energy"] * ben_f,
         link["spill"]["cost"] * c * spill_f + link["benefit"]["cost"] * ben_f,
         link["spill"]["co2"] * g * spill_f + link["benefit"]["co2"] * ben_f)
        for link in links
    ]
    sums = [js_round(sum(v[i] for v in vals)) for i in range(3)]
    return all(sm <= 0 for sm in sums) and all(js_round(x) <= 0 for v in vals for x in v)


# --- Main ----------------------------------------------------------------------------------
def pct(x: float) -> str:
    return f"{x * 100:.1f}%"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--fetch", action="store_true", help="refresh Eurostat snapshots first")
    args = parser.parse_args()
    if args.fetch:
        fetch_snapshots()

    cubes = {y: Cube(RAW / f"naio_10_cp16_BG_{y}.json") for y in IO_YEARS}
    pefa = Cube(RAW / "env_ac_pefasu_BG.json")
    aea = Cube(RAW / "env_ac_ainah_r2_BG_CO2.json")

    profiles_path = ROOT / "config" / "simulation" / "sector_profiles.json"
    profiles_doc = json.loads(profiles_path.read_text(encoding="utf-8"))
    profiles = {p["id"]: p for p in profiles_doc["profiles"]}
    presets = json.loads((ROOT / "config" / "simulation" / "presets.json").read_text(encoding="utf-8"))["presets"]

    cp_intensity = {k: intensities(pefa, aea, cubes["2022"], cp) for k, cp in COUNTERPARTS.items()}

    evidence_sectors: dict[str, Any] = {}
    all_links: dict[str, list[dict[str, Any]]] = {}
    for fid, focal in FOCAL.items():
        focal_codes = [c for codes in focal["subs"].values() for c in codes]
        mix = pefa_mix(pefa, focal["env"])
        links: list[dict[str, Any]] = []
        excluded: list[dict[str, Any]] = []
        for key, cp in COUNTERPARTS.items():
            if set(cp["io"]) & set(focal_codes):
                continue
            if fid == "manufacturing" and all(c.startswith("C") for c in cp["io"]):
                continue  # intra-manufacturing flows are internal to the focal sector
            agg = shares(cubes, focal_codes, cp["io"])
            reasons: list[dict[str, Any]] = []
            for sub, codes in focal["subs"].items():
                sub_shares = agg if len(focal["subs"]) == 1 else shares(cubes, codes, cp["io"])
                for direction in ("upstream", "downstream"):
                    d = sub_shares[direction]
                    if qualifies(d):
                        reasons.append({
                            "rule": "A_io_monetary", "sub_industry": sub, "direction": direction,
                            "mean_2020_2022": round(d["mean"], 4),
                            "share_2022": round(d["by_year"][IO_YEARS[-1]], 4),
                            "flow_meur_2022": round(d["flow_meur_2022"], 1),
                        })
            if key == "energy_grid" and mix.get("electricity_heat_share", 0) >= GRID_PHYSICAL_THRESHOLD:
                reasons.append({"rule": "B_pefa_physical", "metric": "electricity_heat_share",
                                "value": round(mix["electricity_heat_share"], 4), "year": PEFA_YEAR})
            if key == "fuels" and mix.get("diesel_gasoil_share", 0) >= FUEL_PHYSICAL_THRESHOLD:
                reasons.append({"rule": "B_pefa_physical", "metric": "diesel_gasoil_share",
                                "value": round(mix["diesel_gasoil_share"], 4), "year": PEFA_YEAR})
            if not reasons:
                continue
            why = UNIVERSE_EXCLUSIONS.get(key) or LINK_EXCLUSIONS.get((fid, key))
            if why:
                excluded.append({"counterpart": key, "reason": why, "would_qualify_by": reasons})
                continue
            io_reasons = [r for r in reasons if r["rule"] == "A_io_monetary"]
            if io_reasons:
                best = max(io_reasons, key=lambda r: r["mean_2020_2022"])
                direction = best["direction"]
            else:
                direction = "physical"
            agg_strength = max(agg["upstream"]["mean"], agg["downstream"]["mean"])
            physical = max((r["value"] for r in reasons if r["rule"] == "B_pefa_physical"), default=0.0)
            links.append({
                "counterpart": key,
                "direction": direction,
                "weight": max(agg_strength, PHYSICAL_FLOOR * physical, LATEST_THRESHOLD),
                "aggregate_shares": {
                    d: {"mean_2020_2022": round(agg[d]["mean"], 4),
                        "by_year": {y: round(v, 4) for y, v in agg[d]["by_year"].items()},
                        "flow_meur_2022": round(agg[d]["flow_meur_2022"], 1)}
                    for d in ("upstream", "downstream")
                },
                "qualified_by": reasons,
                "counterpart_intensity": cp_intensity[key],
            })
        links.sort(key=lambda link: -link["weight"])
        build_coefficients(profiles[fid]["base"], links)
        for rank, link in enumerate(links, start=1):
            link["rank"] = rank

        kept = {link["counterpart"] for link in links}
        previous = [
            {"title": title, "counterpart": cp_key,
             "status": "confirmed" if cp_key in kept else "not_confirmed",
             "aggregate_share_max": (
                 round(max(shares(cubes, focal_codes, COUNTERPARTS[cp_key]["io"])[d]["mean"]
                           for d in ("upstream", "downstream")), 4)
                 if cp_key and not set(COUNTERPARTS[cp_key]["io"]) & set(focal_codes) else None),
             "note": None if cp_key else "No statistical counterpart (traffic congestion is not an industry)."}
            for title, cp_key in PREVIOUS_LINKS[fid]
        ]
        for prev in previous:
            if prev["counterpart"] and set(COUNTERPARTS[prev["counterpart"]]["io"]) & set(focal_codes):
                prev["note"] = "Counterpart is part of the focal sector itself (internal flow)."

        preset_checks = []
        for p in presets:
            if p["sector_id"] != fid:
                continue
            clean = all_clean(profiles[fid]["base"], links, p["params"])
            preset_checks.append({"id": p["id"], "status_type": p["status_type"], "all_clean": clean,
                                  "consistent": clean == (p["status_type"] == "good")})

        all_links[fid] = links
        evidence_sectors[fid] = {
            "sub_industries": focal["subs"],
            "intermediate_consumption_meur_2022": round(io_ic(cubes["2022"], focal_codes), 1),
            "energy_mix_pefa": {k: (round(v, 4) if isinstance(v, float) else v) for k, v in mix.items()},
            "recent_activity": recent_activity(*(focal["sts"] or (None, None))),
            "links": [
                {k: v for k, v in link.items() if k not in ("weight",)} | {"weight": round(link["weight"], 4)}
                for link in links
            ],
            "excluded": excluded,
            "previous_registry": previous,
            "preset_checks": preset_checks,
        }

    write_outputs(profiles_doc, profiles_path, all_links, evidence_sectors, cubes)


def link_scope(link: dict[str, Any]) -> str:
    kind = COUNTERPARTS[link["counterpart"]]["kind"]
    if link["direction"] == "upstream":
        return f"Доставчик · {kind}"
    if link["direction"] == "downstream":
        return f"Клиент · {kind}"
    return f"Енергийна зависимост · {kind}"


def display_code(key: str, profiles: dict[str, Any]) -> str:
    cp = COUNTERPARTS[key]
    focal = cp.get("focal")
    if focal and focal in profiles:
        return profiles[focal]["code"]
    return f"NACE {cp['code']}"


def link_summary(link: dict[str, Any]) -> str:
    parts = []
    for r in link["qualified_by"]:
        if r["rule"] == "A_io_monetary":
            what = "покупки" if r["direction"] == "upstream" else "продажби"
            parts.append(f"{r['sub_industry']}: {what} {pct(r['mean_2020_2022'])} (2020–22), {pct(r['share_2022'])} (2022)")
        else:
            label = "ел. + топлоенергия" if r["metric"] == "electricity_heat_share" else "дизел и газьол"
            parts.append(f"{label} {pct(r['value'])} от енергийното потребление ({r['year']})")
    return "; ".join(parts)


def write_outputs(profiles_doc: dict[str, Any], profiles_path: Path, all_links: dict[str, list[dict[str, Any]]],
                  evidence_sectors: dict[str, Any], cubes: dict[str, Cube]) -> None:
    profiles = {p["id"]: p for p in profiles_doc["profiles"]}

    effects = []
    for fid, links in all_links.items():
        for link in links:
            key = link["counterpart"]
            title, good, bad, formula = TEXT[(fid, key)]
            effects.append({
                "id": f"{fid}_{key}",
                "dataset_scope": "LIVE",
                "sector_id": fid,
                "neighbor_id": key,
                "rank": link["rank"],
                "code": display_code(key, profiles),
                "title": title,
                "scope": link_scope(link),
                "direction": link["direction"],
                "spill": link["spill"],
                "benefit": link["benefit"],
                "good_footer": good,
                "bad_footer": bad,
                "formula": formula,
                "linkage": {
                    "weight": round(link["weight"], 4),
                    "basis": sorted({r["rule"] for r in link["qualified_by"]}),
                    "summary_bg": link_summary(link),
                    "reference_period": f"{IO_YEARS[0]}–{IO_YEARS[-1]}",
                    "source_ids": ["eurostat-naio_10_cp16", "eurostat-env_ac_pefasu", "eurostat-env_ac_ainah_r2"],
                },
            })
    (ROOT / "config" / "simulation" / "neighbor_effects.json").write_text(
        json.dumps({"version": 2, "dataset_scope": "LIVE",
                    "derived_by": "scripts/derive_sector_links.py",
                    "evidence": "research_notes/sector-links/linkage_evidence.json",
                    "effects": effects}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    for fid, links in all_links.items():
        profiles[fid]["connected_labels"] = [COUNTERPARTS[link["counterpart"]]["label"] for link in links]
        profiles[fid]["default_focus"] = "edge-1"
    profiles_path.write_text(json.dumps(profiles_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    write_relationships(all_links)

    evidence = {
        "version": 1,
        "generated_by": "scripts/derive_sector_links.py",
        "geo": "BG",
        "method": {
            "rule_A_io_monetary": {
                "dataset": "naio_10_cp16 (use table at basic prices, total = domestic + imports)",
                "years": IO_YEARS,
                "upstream_share": "purchases of counterpart products / sub-industry intermediate consumption (P2_ADJ)",
                "downstream_share": "counterpart purchases of focal products / total use of focal products (TU)",
                "threshold": {"mean": MEAN_THRESHOLD, "latest_year": LATEST_THRESHOLD},
                "dataset_updated": cubes[IO_YEARS[-1]].updated,
                "note": "2022 is the latest year Eurostat publishes for BG; 2023 returns no values.",
            },
            "rule_B_pefa_physical": {
                "dataset": "env_ac_pefasu (physical energy flow accounts, use)",
                "year": PEFA_YEAR,
                "grid_threshold_electricity_heat_share": GRID_PHYSICAL_THRESHOLD,
                "fuel_threshold_diesel_gasoil_share": FUEL_PHYSICAL_THRESHOLD,
            },
            "intensities": {
                "energy": f"PEFA P00 TJ {PEFA_YEAR} / output (P1) 2022",
                "co2": f"AEA CO₂ kt {AEA_YEAR} (env_ac_ainah_r2) / output (P1) 2022",
            },
            "coefficients": {
                "spill_budget_share_of_base": SPILL_BUDGET,
                "coupling": "clamp(0.55 + 0.5 × Σ link weights, 0.6, 1.25)",
                "allocation": "weight × sqrt(counterpart intensity / median intensity of the sector's links)",
                "benefit_ratio": BENEFIT_RATIO,
                "physical_floor": f"link weight ≥ {PHYSICAL_FLOOR} × physical share for rule-B links",
            },
            "recent_activity_window": list(STS_WINDOW),
            "universe_exclusions": UNIVERSE_EXCLUSIONS,
            "link_exclusions": {f"{a}:{b}": why for (a, b), why in LINK_EXCLUSIONS.items()},
        },
        "sectors": evidence_sectors,
    }
    out = ROOT / "research_notes" / "sector-links" / "linkage_evidence.json"
    out.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("sector          links  counterparts")
    for fid, links in all_links.items():
        print(f"{fid:15s} {len(links):5d}  " + ", ".join(
            f"{link['counterpart']}({link['direction'][0]} {pct(link['weight'])})" for link in links))
    bad = [(fid, c["id"]) for fid, s in evidence_sectors.items() for c in s["preset_checks"] if not c["consistent"]]
    print("preset consistency:", "OK" if not bad else f"MISMATCH {bad}")


def write_relationships(all_links: dict[str, list[dict[str, Any]]]) -> None:
    path = ROOT / "config" / "relationships" / "sector_links.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    generated = ("io_", "phys_")
    rels = [r for r in data["relationships"] if not r["id"].startswith(generated)]
    keep_ids = {r["id"] for r in rels}
    evidence = [e for e in data.get("evidence", []) if e["relationship_id"] in keep_ids]
    measurements = [m for m in data.get("measurements", []) if m["relationship_id"] in keep_ids]

    focal_activity = {
        "agri": "nace_rev2_A", "logistics": "nace_rev2_H52", "buildings": "nace_rev2_O",
        "construction": "nace_rev2_F", "hospitality": "nace_rev2_I55", "retail": "nace_rev2_G47",
        "transport": "nace_rev2_H49", "manufacturing": "nace_rev2_C",
    }
    io_url = "https://ec.europa.eu/eurostat/databrowser/view/naio_10_cp16/default/table?lang=en"
    pefa_url = "https://ec.europa.eu/eurostat/databrowser/view/env_ac_pefasu/default/table?lang=en"
    for fid, links in all_links.items():
        for link in links:
            key = link["counterpart"]
            cp = COUNTERPARTS[key]
            related = sorted({fid} | ({cp["focal"]} if cp.get("focal") else set()))
            focal_ep = {"entity_id": focal_activity[fid], "entity_kind": "economic_activity",
                        "indicator_id": "intermediate_use"}
            cp_ep = {"entity_id": cp["activity"], "entity_kind": "economic_activity",
                     "indicator_id": "intermediate_use"}
            if link["direction"] == "physical":
                rid = f"phys_{key}_to_{fid}"
                metric = next(r for r in link["qualified_by"] if r["rule"] == "B_pefa_physical")
                rels.append({
                    "id": rid, "dataset_scope": "LIVE", "type": "RESOURCE_DEPENDENCY", "status": "DOCUMENTED",
                    "scenario_supported": False, "direction": "directed",
                    "weight": metric["value"], "weight_unit": f"{metric['metric']}_of_energy_use",
                    "reference_period": PEFA_YEAR,
                    "source": {**cp_ep, "indicator_id": "energy_final"},
                    "target": {**focal_ep, "indicator_id": "energy_final"},
                    "related_presentation_sector_ids": related,
                    "description_bg": f"Физическа енергийна зависимост: {link_summary(link)}.",
                    "description_en": f"Physical energy dependence of {fid} on {cp['label_en']} (PEFA {PEFA_YEAR}).",
                    "limitations_en": "Share of energy use, not a monetary flow or causal elasticity.",
                })
                evidence.append({
                    "id": f"ev_{rid}", "relationship_id": rid, "dataset_scope": "LIVE", "stance": "supports",
                    "excerpt_en": f"{metric['metric']} = {pct(metric['value'])} of energy use ({PEFA_YEAR}).",
                    "excerpt_bg": link_summary(link),
                    "source_locator": {"url": pefa_url, "label": "Eurostat env_ac_pefasu (BG)"},
                    "published_at": PEFA_YEAR,
                })
                continue
            upstream = link["direction"] == "upstream"
            rid = f"io_{key}_to_{fid}" if upstream else f"io_{fid}_to_{key}"
            share = link["aggregate_shares"][link["direction"]]
            rels.append({
                "id": rid, "dataset_scope": "LIVE",
                "type": "SUPPLY_CHAIN", "status": "DOCUMENTED", "scenario_supported": False,
                "direction": "directed",
                "weight": round(link["weight"], 4),
                "weight_unit": "share_of_buyer_intermediate_consumption" if upstream
                else "share_of_supplier_total_use",
                "reference_period": f"{IO_YEARS[0]}/{IO_YEARS[-1]}",
                "source": cp_ep if upstream else focal_ep,
                "target": focal_ep if upstream else cp_ep,
                "related_presentation_sector_ids": related,
                "description_bg": f"Междуотраслов поток (Евростат, таблица „Ресурси–използване“): {link_summary(link)}.",
                "description_en": (f"{cp['label_en']} supplies {fid}" if upstream else f"{fid} supplies {cp['label_en']}")
                + f"; mean share {pct(link['weight'])} over {IO_YEARS[0]}–{IO_YEARS[-1]},"
                  f" flow {share['flow_meur_2022']} MEUR in 2022.",
                "limitations_en": "Monetary flow at basic prices incl. imports; structural, not a causal elasticity.",
            })
            evidence.append({
                "id": f"ev_{rid}", "relationship_id": rid, "dataset_scope": "LIVE", "stance": "supports",
                "excerpt_en": "; ".join(
                    f"{r['sub_industry']} {r['direction']}: mean {pct(r['mean_2020_2022'])}, "
                    f"2022 {pct(r['share_2022'])}, {r['flow_meur_2022']} MEUR"
                    for r in link["qualified_by"] if r["rule"] == "A_io_monetary"),
                "excerpt_bg": link_summary(link),
                "source_locator": {"url": io_url, "label": "Eurostat naio_10_cp16 (BG)"},
                "published_at": IO_YEARS[-1],
            })

    data["version"] = max(int(data.get("version", 1)), 3)
    data["relationships"] = rels
    data["evidence"] = evidence
    data["measurements"] = measurements
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
