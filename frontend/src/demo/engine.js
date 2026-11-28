/** Auto-extracted demo simulation engine from demo-v1.html — pure data + evaluate. */
function range24() {
  return Array.from({ length: 24 }, (_, h) => h);
}


        const MONTHS_BG = ['Яну', 'Фев', 'Мар', 'Апр', 'Май', 'Юни', 'Юли', 'Авг', 'Сеп', 'Окт', 'Ное', 'Дек'];
        const MONTHS_FULL_BG = [
            'Януари', 'Февруари', 'Март', 'Април', 'Май', 'Юни',
            'Юли', 'Август', 'Септември', 'Октомври', 'Ноември', 'Декември'
        ];

        /**
         * Конфигурация на 8-те сектора с трите независими критерия (Енергия, Финансови разходи, Въглеродни емисии),
         * коефициент на междусекторна координация и сезонна 12-месечна крива.
         */
        const SECTORS = {
            agri: {
                id: 'agri',
                code: 'SEC-01',
                category: 'primary',
                categoryLabel: 'Агро и ресурси',
                shortName: 'Земеделие',
                fullName: 'Земеделие и поливни системи',
                catalogDesc: 'Намаляване на разходите за напояване и предварително охлаждане без прехвърляне на енергиен, воден и транспортен товар.',
                connectedLabels: ['Енергийна мрежа', 'Хладилни складове', 'Електротранспорт'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-9m0 0c0-4.5 3.5-7 7-7 0 4.5-2.5 7-7 7zm0 0c0-3.5-2.5-5.5-5.5-5.5 0 3.5 2 5.5 5.5 5.5z" />',
                subtitle: 'Задайте желаното намаление в земеделието и проследете как то се отразява на мрежата, складовете и транспорта.',
                base: { energy: 620, cost: 480, co2: 340 },
                // Сезонни тегла по месеци (Яну–Дек) — пик на напояването и реколтата Май–Септември
                monthlyWeights: [0.55, 0.58, 0.72, 0.90, 1.15, 1.38, 1.52, 1.48, 1.22, 0.95, 0.80, 0.75],
                syncLabels: {
                    low: 'Обедно поливане (40% изпарение)',
                    high: 'Сутрешен режим (04:00–07:00 ч.)'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-3',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Електроенергийна мрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 140, cost: 110, co2: 105 },
                        benefit: { energy: -32, cost: -28, co2: -26 },
                        goodFooter: 'Равномерно сутрешно потребление',
                        badFooter: 'Вечерен пик на натоварване',
                        formula: 'ΔGrid(E, C, CO₂) ≤ 0 при синхрон ≥ 80%'
                    },
                    {
                        id: 'rel-2', code: 'SEC-02', title: 'Хладилни складове',
                        scope: 'Съседен складов сектор',
                        spill: { energy: 125, cost: 115, co2: 90 },
                        benefit: { energy: -26, cost: -24, co2: -18 },
                        goodFooter: 'Стабилна температура на продукцията',
                        badFooter: 'Топлинно натоварване при прием',
                        formula: 'ΔCold(E, C, CO₂) ≤ 0 при предв. охлаждане'
                    },
                    {
                        id: 'rel-3', code: 'SEC-07', title: 'Хладилен електротранспорт',
                        scope: 'Съседен транспортен сектор',
                        spill: { energy: 170, cost: 160, co2: 130 },
                        benefit: { energy: -34, cost: -30, co2: -24 },
                        goodFooter: 'Консолидирани курсове извън пика',
                        badFooter: 'Извънредни вечерни курсове',
                        formula: 'ΔTrans(E, C, CO₂) ≤ 0 при редовна беритба'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isMidday = h >= 12 && h <= 15;
                        const isEvening = h >= 18 && h <= 21;
                        const isMorning = h >= 4 && h <= 7;
                        const tariff = isMidday ? 28 : (isEvening ? 95 : 50);
                        let load = 42 - e * 12;
                        if (isMidday) load += (1 - s) * 65;
                        if (isMorning) load += s * 36;
                        if (isEvening) load += (1 - s) * 48;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            },

            logistics: {
                id: 'logistics',
                code: 'SEC-02',
                category: 'transport',
                categoryLabel: 'Транспорт и вериги',
                shortName: 'Хладилна логистика',
                fullName: 'Хладилни складове и верига за доставки',
                catalogDesc: 'Оптимизиране на охлаждането без прехвърляне на брак към търговската мрежа или извънредни курсове към транспорта.',
                connectedLabels: ['Енергийна мрежа', 'Търговия на дребно', 'Градски транспорт'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />',
                subtitle: 'Намалете потреблението на енергия, разходите и емисиите в склада и проверете въздействието по веригата.',
                base: { energy: 680, cost: 520, co2: 360 },
                monthlyWeights: [0.78, 0.76, 0.84, 0.92, 1.05, 1.24, 1.36, 1.34, 1.12, 0.94, 0.82, 0.83],
                syncLabels: {
                    low: 'Спиране на агрегати в пиков час',
                    high: 'Нощно акумулиране на студ'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-2',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Електроенергийна мрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 120, cost: 100, co2: 95 },
                        benefit: { energy: -28, cost: -24, co2: -24 },
                        goodFooter: 'Висок КПД в нощния прозорец',
                        badFooter: 'Спад в КПД при наваксване',
                        formula: 'ΔGrid(E, C, CO₂) ≤ 0 при нощно охлаждане'
                    },
                    {
                        id: 'rel-2', code: 'SEC-06', title: 'Търговска мрежа и супермаркети',
                        scope: 'Съседен търговски сектор',
                        spill: { energy: 140, cost: 180, co2: 150 },
                        benefit: { energy: -26, cost: -34, co2: -30 },
                        goodFooter: 'Запазен срок на годност на рафта',
                        badFooter: '+4.2% брак и загуба на стока',
                        formula: 'ΔRetail(E, C, CO₂) ≤ 0 при ΔT < 1.5°C'
                    },
                    {
                        id: 'rel-3', code: 'SEC-07', title: 'Градски дистрибуционен транспорт',
                        scope: 'Съседен транспортен сектор',
                        spill: { energy: 155, cost: 145, co2: 135 },
                        benefit: { energy: -32, cost: -28, co2: -26 },
                        goodFooter: 'Консолидирани курсове по график',
                        badFooter: 'Полупразни експресни бусове',
                        formula: 'ΔFleet(E, C, CO₂) ≤ 0 при запълване > 85%'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isNight = h >= 1 && h <= 5;
                        const isEvening = h >= 18 && h <= 21;
                        const tariff = isNight ? 30 : (isEvening ? 96 : 58);
                        let load = 56 - e * 16;
                        if (isNight) load += s * 30;
                        if (isEvening) load += (1 - s) * 38 - s * 15;
                        return { hour: h, tariff, load: Math.max(14, Math.round(load)) };
                    });
                }
            },

            buildings: {
                id: 'buildings',
                code: 'SEC-03',
                category: 'buildings',
                categoryLabel: 'Сгради и услуги',
                shortName: 'Обществени сгради',
                fullName: 'Обществени сгради, училища и администрация',
                catalogDesc: 'Адаптивно отопление и климатизация без сутрешни пикове в енергийната мрежа и без разходи за ремонти от влага.',
                connectedLabels: ['Електро/Топло мрежа', 'Сградна поддръжка', 'Общински услуги'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01" />',
                subtitle: 'Балансирайте отоплението в общински и учебни сгради без прехвърляне на пиков товар към мрежата.',
                base: { energy: 580, cost: 460, co2: 320 },
                monthlyWeights: [1.45, 1.38, 1.15, 0.85, 0.65, 0.60, 0.62, 0.60, 0.72, 0.98, 1.35, 1.65],
                syncLabels: {
                    low: 'Пълно спиране през уикенда',
                    high: 'Дежурна температура 16.5°C'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-1',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Електро- и топлопреносна мрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 165, cost: 160, co2: 145 },
                        benefit: { energy: -34, cost: -32, co2: -30 },
                        goodFooter: 'Плавно подгряване без сутрешен пик',
                        badFooter: 'Пиков удар в понеделник 06:00–09:00',
                        formula: 'ΔGrid(E, C, CO₂) ≤ 0 при дежурен режим'
                    },
                    {
                        id: 'rel-2', code: 'SEC-04', title: 'Сградна поддръжка и конструкции',
                        scope: 'Съседен строителен сектор',
                        spill: { energy: 110, cost: 140, co2: 90 },
                        benefit: { energy: -22, cost: -28, co2: -20 },
                        goodFooter: 'Липса на конденз и амортизация',
                        badFooter: 'Конденз и разходи за ремонти',
                        formula: 'ΔMaint(E, C, CO₂) ≤ 0 при T_стени > 14°C'
                    },
                    {
                        id: 'rel-3', code: 'SEC-10', title: 'Образователни и общински услуги',
                        scope: 'Съседен обществен сектор',
                        spill: { energy: 90, cost: 105, co2: 75 },
                        benefit: { energy: -18, cost: -22, co2: -16 },
                        goodFooter: 'Нормативна температура 20°C в 08:00',
                        badFooter: 'Включване на локални духалки',
                        formula: 'ΔService(E, C, CO₂) ≤ 0 без доп. уреди'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isMorningPeak = h >= 6 && h <= 9;
                        const isEveningPeak = h >= 18 && h <= 21;
                        const tariff = isMorningPeak ? 94 : (isEveningPeak ? 90 : 42);
                        let load = 44 - e * 14;
                        if (isMorningPeak) load += (1 - s) * 68;
                        if (h >= 10 && h <= 16) load += s * 16;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            },

            construction: {
                id: 'construction',
                code: 'SEC-04',
                category: 'industry',
                categoryLabel: 'Индустрия и строителство',
                shortName: 'Строителство',
                fullName: 'Строителство и строителни материали',
                catalogDesc: 'Намаляване на разходите и емисиите на обекта без удължаване на транспортните маршрути и депониране на отпадъци.',
                connectedLabels: ['Производство материали', 'Тежкотоварен транспорт', 'Рециклиране и депа'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1" />',
                subtitle: 'Оптимизирайте ресурсите на строителния обект без прехвърляне на емисии към транспорта и депата.',
                base: { energy: 640, cost: 540, co2: 390 },
                monthlyWeights: [0.68, 0.72, 0.88, 1.05, 1.18, 1.25, 1.28, 1.26, 1.15, 1.02, 0.82, 0.71],
                syncLabels: {
                    low: 'Далечни доставки (>200 км) + смесени отпадъци',
                    high: 'Регионални суровини (<45 км) + сортиране'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-2',
                neighbors: [
                    {
                        id: 'rel-1', code: 'SEC-08', title: 'Заводи за строителни материали',
                        scope: 'Съседен индустриален сектор',
                        spill: { energy: 130, cost: 110, co2: 115 },
                        benefit: { energy: -28, cost: -24, co2: -26 },
                        goodFooter: 'Рециклирани добавки без енергиен пик',
                        badFooter: 'Енергоемък синтез на добавки',
                        formula: 'ΔMat(E, C, CO₂) ≤ 0 при локални суровини'
                    },
                    {
                        id: 'rel-2', code: 'SEC-07', title: 'Тежкотоварен транспорт',
                        scope: 'Съседен транспортен сектор',
                        spill: { energy: 180, cost: 170, co2: 160 },
                        benefit: { energy: -36, cost: -34, co2: -32 },
                        goodFooter: 'Регионален радиус < 45 км',
                        badFooter: '+240 км курсове с тежки камиони',
                        formula: 'ΔFreight(E, C, CO₂) ≤ 0 при радиус < 45 км'
                    },
                    {
                        id: 'rel-3', code: 'SEC-09', title: 'Рециклиране и строителни депа',
                        scope: 'Съседен екологичен сектор',
                        spill: { energy: 120, cost: 135, co2: 130 },
                        benefit: { energy: -26, cost: -28, co2: -28 },
                        goodFooter: '82% разделно рециклиране на обекта',
                        badFooter: 'Смесени отпадъци за депониране',
                        formula: 'ΔWaste(E, C, CO₂) ≤ 0 при разделно събиране'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isWorkday = h >= 8 && h <= 17;
                        const isRush = (h >= 8 && h <= 10) || (h >= 16 && h <= 18);
                        const tariff = isRush ? 88 : (isWorkday ? 62 : 30);
                        let load = 26;
                        if (isWorkday) load += 44 - e * 14 + s * 12;
                        if (isRush) load += (1 - s) * 48;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            },

            hospitality: {
                id: 'hospitality',
                code: 'SEC-05',
                category: 'buildings',
                categoryLabel: 'Сгради и услуги',
                shortName: 'Хотели / Болници',
                fullName: 'Хотели, болници и индустриални перални',
                catalogDesc: 'Енергоефективно пране и санитарна обработка без прехвърляне на разходи към ВиК, химически препарати и повторни цикли.',
                connectedLabels: ['ВиК и пречистване', 'Химическа индустрия', 'Текстилна логистика'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M19 21V9a2 2 0 00-2-2h-3V5a2 2 0 00-2-2h-2a2 2 0 00-2 2v2H7a2 2 0 00-2 2v12m7-9v4m-2-2h4" />',
                subtitle: 'Намалете разходите за загряване на вода без повторен брак, повече химия и преразход във ВиК.',
                base: { energy: 560, cost: 450, co2: 310 },
                monthlyWeights: [0.85, 0.82, 0.88, 0.95, 1.05, 1.22, 1.32, 1.30, 1.08, 0.90, 0.80, 0.83],
                syncLabels: {
                    low: 'Пране на 30°C с 22% повторни цикли',
                    high: 'Рекуперация на топлина + точна дозировка'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-3',
                neighbors: [
                    {
                        id: 'rel-1', code: 'WATER', title: 'ВиК и пречиствателни станции',
                        scope: 'Съседен воден сектор',
                        spill: { energy: 140, cost: 130, co2: 110 },
                        benefit: { energy: -30, cost: -28, co2: -24 },
                        goodFooter: '-28% разход на вода чрез рециркулация',
                        badFooter: 'Допълнително изплакване и пречистване',
                        formula: 'ΔWater(E, C, CO₂) ≤ 0 при затворен цикъл'
                    },
                    {
                        id: 'rel-2', code: 'SEC-08', title: 'Химическа индустрия и препарати',
                        scope: 'Съседен индустриален сектор',
                        spill: { energy: 115, cost: 125, co2: 130 },
                        benefit: { energy: -24, cost: -26, co2: -28 },
                        goodFooter: 'Стандартна доза биоразградими препарати',
                        badFooter: '+45% агресивна химия за студена вода',
                        formula: 'ΔChem(E, C, CO₂) ≤ 0 при оптимална темп.'
                    },
                    {
                        id: 'rel-3', code: 'SEC-07', title: 'Текстилна логистика и повторни цикли',
                        scope: 'Съседен транспортен сектор',
                        spill: { energy: 150, cost: 145, co2: 125 },
                        benefit: { energy: -32, cost: -30, co2: -26 },
                        goodFooter: '< 2% повторен цикъл при еднократен курс',
                        badFooter: '22% неизпрани партиди и повторни курсове',
                        formula: 'ΔTextile(E, C, CO₂) ≤ 0 при брак < 2%'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isMorning = h >= 8 && h <= 13;
                        const isEvening = h >= 18 && h <= 21;
                        const tariff = isEvening ? 95 : (isMorning ? 62 : 34);
                        let load = 34 - e * 12;
                        if (isMorning) load += 48 - s * 16;
                        if (h >= 14 && h <= 17) load += (1 - s) * 44;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            },

            retail: {
                id: 'retail',
                code: 'SEC-06',
                category: 'buildings',
                categoryLabel: 'Сгради и услуги',
                shortName: 'Търговия на дребно',
                fullName: 'Търговия на дребно и супермаркети',
                catalogDesc: 'Управление на хладилни витрини и стокови запаси без прехвърляне на топлинен разход към сградата или курсове към трафика.',
                connectedLabels: ['Сградна климатизация', 'Градска логистика', 'Биоотпадъци и депа'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />',
                subtitle: 'Оптимизирайте енергията и запасите в магазина без натоварване на ОВК системите и градския трафик.',
                base: { energy: 600, cost: 490, co2: 330 },
                monthlyWeights: [0.86, 0.84, 0.90, 0.95, 1.02, 1.12, 1.18, 1.16, 1.00, 0.94, 0.95, 1.08],
                syncLabels: {
                    low: 'Отворени витрини + полупразни ежедневни бусове',
                    high: 'Затворени витрини + динамични отстъпки на място'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-1',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Сградна климатизация и електромрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 160, cost: 140, co2: 120 },
                        benefit: { energy: -34, cost: -30, co2: -26 },
                        goodFooter: 'Изолирани витрини облекчават ОВК',
                        badFooter: 'Сградната климатизация поема загубите',
                        formula: 'ΔHVAC(E, C, CO₂) ≤ 0 при затворени врати'
                    },
                    {
                        id: 'rel-2', code: 'SEC-07', title: 'Градска логистика и хладилни бусове',
                        scope: 'Съседен транспортен сектор',
                        spill: { energy: 135, cost: 150, co2: 130 },
                        benefit: { energy: -28, cost: -32, co2: -28 },
                        goodFooter: 'Консолидирани нощни/ранни доставки',
                        badFooter: 'Ежедневни полупразни бусове в пика',
                        formula: 'ΔLogistics(E, C, CO₂) ≤ 0 при обед. заявки'
                    },
                    {
                        id: 'rel-3', code: 'SEC-09', title: 'Преработка на биоотпадъци и депа',
                        scope: 'Съседен екологичен сектор',
                        spill: { energy: 105, cost: 115, co2: 140 },
                        benefit: { energy: -22, cost: -24, co2: -30 },
                        goodFooter: 'Реализация на място чрез отстъпки',
                        badFooter: 'Изхвърляне на храна и метанови емисии',
                        formula: 'ΔBio(E, C, CO₂) ≤ 0 при ранно намаление'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isOpen = h >= 8 && h <= 21;
                        const isEvening = h >= 18 && h <= 21;
                        const tariff = isEvening ? 95 : (isOpen ? 60 : 32);
                        let load = 38 - e * 12;
                        if (isOpen) load += 36 - s * 12;
                        if (isEvening) load += (1 - s) * 32;
                        return { hour: h, tariff, load: Math.max(14, Math.round(load)) };
                    });
                }
            },

            transport: {
                id: 'transport',
                code: 'SEC-07',
                category: 'transport',
                categoryLabel: 'Транспорт и вериги',
                shortName: 'Градски транспорт',
                fullName: 'Градски електротранспорт и куриерски автопарк',
                catalogDesc: 'Маршрутизиране и зареждане на електрически автопарк без пикови удари в мрежата и без празни отклонения в трафика.',
                connectedLabels: ['Електромрежа', 'Градски трафик', 'Куриерски хъбове'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 104 0 2 2 0 00-4 0zM4 11V7a2 2 0 012-2h11l3 4v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z" />',
                subtitle: 'Намалете разходите за заряд и емисиите на автопарка без отклонения от маршрута и натоварване на подстанциите.',
                base: { energy: 660, cost: 510, co2: 350 },
                monthlyWeights: [0.96, 0.92, 0.98, 1.00, 1.02, 1.04, 1.00, 0.96, 1.02, 1.04, 1.02, 1.04],
                syncLabels: {
                    low: 'Отклонение +8 км до отдалечена станция',
                    high: 'Депо заряд по маршрут + V2G баланс'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-1',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Градска електроразпределителна мрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 160, cost: 155, co2: 140 },
                        benefit: { energy: -34, cost: -32, co2: -30 },
                        goodFooter: 'Нощен/обеден заряд без вечерен пик',
                        badFooter: 'Пиково натоварване от 150kW зарядни',
                        formula: 'ΔGrid(E, C, CO₂) ≤ 0 извън 18:00–21:00 ч.'
                    },
                    {
                        id: 'rel-2', code: 'SEC-09', title: 'Градска мобилност и трафик',
                        scope: 'Съседен инфраструктурен сектор',
                        spill: { energy: 140, cost: 150, co2: 135 },
                        benefit: { energy: -28, cost: -30, co2: -28 },
                        goodFooter: 'Заряд в депото без празни курсове',
                        badFooter: '+14% празен пробег до евтини станции',
                        formula: 'ΔTraffic(E, C, CO₂) ≤ 0 при отклонение < 1 km'
                    },
                    {
                        id: 'rel-3', code: 'SEC-06', title: 'Търговски и куриерски хъбове',
                        scope: 'Съседен търговски сектор',
                        spill: { energy: 105, cost: 130, co2: 100 },
                        benefit: { energy: -22, cost: -26, co2: -20 },
                        goodFooter: '99.2% навременни доставки без престой',
                        badFooter: 'Опашки на станции и закъснения в хъба',
                        formula: 'ΔHubs(E, C, CO₂) ≤ 0 без престой на водачи'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isMidday = h >= 11 && h <= 15;
                        const isEvening = h >= 18 && h <= 21;
                        const tariff = isMidday ? 32 : (isEvening ? 95 : 55);
                        let load = 36 - e * 12;
                        if (isMidday) load += (1 - s) * 46 + s * 18;
                        if (isEvening) load += (1 - s) * 44 - s * 22;
                        if (h >= 1 && h <= 5) load += s * 28;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            },

            manufacturing: {
                id: 'manufacturing',
                code: 'SEC-08',
                category: 'industry',
                categoryLabel: 'Индустрия и строителство',
                shortName: 'Производство',
                fullName: 'Индустриално производство и цехове',
                catalogDesc: 'Планиране на производствени смени и рекуперация на топлина без прехвърляне на разходи към складове и мрежата.',
                connectedLabels: ['Топло/Електро мрежа', 'Складови буфери', 'Търговска мрежа'],
                iconSvg: '<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />',
                subtitle: 'Намалете производствената енергия, разходите и емисиите без препълване на складовите буфери.',
                base: { energy: 720, cost: 560, co2: 410 },
                monthlyWeights: [0.92, 0.90, 0.98, 1.02, 1.06, 1.08, 1.04, 0.92, 1.04, 1.06, 1.02, 0.96],
                syncLabels: {
                    low: 'Свръхпроизводство в нощни серии',
                    high: 'Дневен ВЕИ цикъл + рекуперация на топлина'
                },
                defaultParams: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                defaultFocus: 'edge-1',
                neighbors: [
                    {
                        id: 'rel-1', code: 'GRID', title: 'Енергийна и топлопреносна мрежа',
                        scope: 'Съседен енергиен сектор',
                        spill: { energy: 170, cost: 150, co2: 165 },
                        benefit: { energy: -36, cost: -32, co2: -34 },
                        goodFooter: 'Дневно ВЕИ потребление + рекуперация',
                        badFooter: 'Нощно отопление и висок въглероден микс',
                        formula: 'ΔGrid(E, C, CO₂) ≤ 0 при дневен ВЕИ прозорец'
                    },
                    {
                        id: 'rel-2', code: 'SEC-02', title: 'Складова логистика и буфери',
                        scope: 'Съседен складов сектор',
                        spill: { energy: 150, cost: 160, co2: 125 },
                        benefit: { energy: -30, cost: -32, co2: -24 },
                        goodFooter: 'Синхронизирани партиди без препълване',
                        badFooter: 'Климатизация на свръхголеми серии',
                        formula: 'ΔWarehouse(E, C, CO₂) ≤ 0 при оборот < 14 д.'
                    },
                    {
                        id: 'rel-3', code: 'SEC-06', title: 'Търговска мрежа и дистрибуция',
                        scope: 'Съседен търговски сектор',
                        spill: { energy: 120, cost: 130, co2: 110 },
                        benefit: { energy: -26, cost: -28, co2: -22 },
                        goodFooter: 'Ритмично зареждане с минимален брак',
                        badFooter: 'Нощен брак и извънредни доставки',
                        formula: 'ΔDist(E, C, CO₂) ≤ 0 при брак < 1.2%'
                    }
                ],
                hourly(p) {
                    const e = p.energyCut / 50, s = p.sync / 100;
                    return range24().map(h => {
                        const isNight = h >= 23 || h <= 6;
                        const isPeak = h >= 18 && h <= 21;
                        const tariff = isNight ? 32 : (isPeak ? 95 : 65);
                        let load = 34 - e * 12;
                        if (isNight) load += (1 - s) * 64;
                        else load += s * 46;
                        return { hour: h, tariff, load: Math.max(12, Math.round(load)) };
                    });
                }
            }
        };

        /**
         * Изчислява преноса по трите критерия (Енергия, Финансови разходи, Въглеродни емисии)
         */
        function evaluateSector(sector, p) {
            const eNorm = p.energyCut / 50;
            const cNorm = p.costCut / 50;
            const gNorm = p.co2Cut / 50;
            const sNorm = p.sync / 100;

            const hasReduction = p.energyCut > 0 || p.costCut > 0 || p.co2Cut > 0;

            const focal = {
                id: 'focal',
                code: sector.code,
                title: sector.fullName,
                scope: 'Целеви сектор',
                footer: `Намаление: -${p.energyCut}% E · -${p.costCut}% € · -${p.co2Cut}% CO₂`,
                energy: -sector.base.energy * eNorm,
                cost: -sector.base.cost * cNorm,
                co2: -sector.base.co2 * gNorm
            };

            const avgCut = (eNorm + cNorm + gNorm) / 3;
            const spillFactor = avgCut > 0 ? Math.pow(1 - sNorm, 1.45) : 0;
            const benefitFactor = avgCut > 0 ? (0.45 + 0.55 * avgCut) * Math.pow(sNorm, 1.15) : 0;

            const related = sector.neighbors.map(nb => {
                const energyVal = (nb.spill.energy * eNorm * spillFactor) + (nb.benefit.energy * benefitFactor);
                const costVal = (nb.spill.cost * cNorm * spillFactor) + (nb.benefit.cost * benefitFactor);
                const co2Val = (nb.spill.co2 * gNorm * spillFactor) + (nb.benefit.co2 * benefitFactor);

                const isClean = Math.round(energyVal) <= 0 && Math.round(costVal) <= 0 && Math.round(co2Val) <= 0;

                return {
                    id: nb.id,
                    code: nb.code,
                    title: nb.title,
                    scope: nb.scope,
                    footer: isClean ? nb.goodFooter : nb.badFooter,
                    energy: energyVal,
                    cost: costVal,
                    co2: co2Val,
                    formula: nb.formula
                };
            });

            const edges = related.map((rel, idx) => {
                const eR = Math.round(rel.energy);
                const cR = Math.round(rel.cost);
                const gR = Math.round(rel.co2);
                const transferredCount = [eR > 0, cR > 0, gR > 0].filter(Boolean).length;

                return {
                    id: `edge-${idx + 1}`,
                    from: 'focal',
                    to: rel.id,
                    energy: eR,
                    cost: cR,
                    co2: gR,
                    transferredCount,
                    label: `${formatSigned(eR, 'kWh')} · ${formatSigned(cR, '€')} · ${formatSigned(gR, 'kg')}`,
                    formula: rel.formula,
                    title: `${sector.shortName} → ${rel.title}`,
                    desc: transferredCount === 0
                        ? `Без прехвърляне: енергията (${formatSigned(eR, 'kWh')}), разходите (${formatSigned(cR, '€')}) и емисиите (${formatSigned(gR, 'kg CO₂')}) не нарастват в ${rel.title}.`
                        : `Открито прехвърляне по ${transferredCount} от 3 показателя към ${rel.title}.`
                };
            });

            const neighborsEnergy = Math.round(related.reduce((a, r) => a + r.energy, 0));
            const neighborsCost = Math.round(related.reduce((a, r) => a + r.cost, 0));
            const neighborsCo2 = Math.round(related.reduce((a, r) => a + r.co2, 0));

            const energyClean = neighborsEnergy <= 0 && related.every(r => Math.round(r.energy) <= 0);
            const costClean = neighborsCost <= 0 && related.every(r => Math.round(r.cost) <= 0);
            const co2Clean = neighborsCo2 <= 0 && related.every(r => Math.round(r.co2) <= 0);

            const allClean = energyClean && costClean && co2Clean;

            return {
                focal,
                related,
                edges,
                hasReduction,
                energyClean,
                costClean,
                co2Clean,
                allClean,
                neighborsEnergy,
                neighborsCost,
                neighborsCo2,
                totalEnergy: Math.round(focal.energy + neighborsEnergy),
                totalCost: Math.round(focal.cost + neighborsCost),
                totalCo2: Math.round(focal.co2 + neighborsCo2)
            };
        }

        /**
         * Изчислява годишната (12 месеца) и помесечната (Януари – Декември) динамика
         * по трите критерия (Енергия, Финансови разходи, Въглеродни емисии)
         */
        function evaluateAnnualAndMonthly(sector, p) {
            const baseSim = evaluateSector(sector, p);
            const weights = sector.monthlyWeights || [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

            // Мащабиращ множител за месечен обем (в хиляди / десетки единици за реалистичен месечен мащаб)
            const monthlyScale = 12.5;

            const months = MONTHS_BG.map((mShort, idx) => {
                const w = weights[idx];
                const focalEnergy = Math.round(baseSim.focal.energy * monthlyScale * w);
                const focalCost = Math.round(baseSim.focal.cost * monthlyScale * w);
                const focalCo2 = Math.round(baseSim.focal.co2 * monthlyScale * w);

                const neighborsBreakdown = baseSim.related.map(rel => ({
                    id: rel.id,
                    code: rel.code,
                    title: rel.title,
                    energy: Math.round(rel.energy * monthlyScale * w),
                    cost: Math.round(rel.cost * monthlyScale * w),
                    co2: Math.round(rel.co2 * monthlyScale * w)
                }));

                const neighborsEnergy = neighborsBreakdown.reduce((a, r) => a + r.energy, 0);
                const neighborsCost = neighborsBreakdown.reduce((a, r) => a + r.cost, 0);
                const neighborsCo2 = neighborsBreakdown.reduce((a, r) => a + r.co2, 0);

                const isClean = neighborsEnergy <= 0 && neighborsCost <= 0 && neighborsCo2 <= 0 &&
                    neighborsBreakdown.every(r => r.energy <= 0 && r.cost <= 0 && r.co2 <= 0);

                return {
                    index: idx,
                    shortName: mShort,
                    fullName: MONTHS_FULL_BG[idx],
                    weight: w,
                    focal: { energy: focalEnergy, cost: focalCost, co2: focalCo2 },
                    neighbors: { energy: neighborsEnergy, cost: neighborsCost, co2: neighborsCo2 },
                    total: {
                        energy: focalEnergy + neighborsEnergy,
                        cost: focalCost + neighborsCost,
                        co2: focalCo2 + neighborsCo2
                    },
                    neighborsBreakdown,
                    isClean
                };
            });

            // Годишни суми (12 месеца)
            const annualFocal = {
                energy: months.reduce((a, m) => a + m.focal.energy, 0),
                cost: months.reduce((a, m) => a + m.focal.cost, 0),
                co2: months.reduce((a, m) => a + m.focal.co2, 0)
            };

            const annualNeighbors = {
                energy: months.reduce((a, m) => a + m.neighbors.energy, 0),
                cost: months.reduce((a, m) => a + m.neighbors.cost, 0),
                co2: months.reduce((a, m) => a + m.neighbors.co2, 0)
            };

            const annualNeighborsList = baseSim.related.map((rel, rIdx) => {
                const eSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx].energy, 0);
                const cSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx].cost, 0);
                const gSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx].co2, 0);
                return {
                    code: rel.code,
                    title: rel.title,
                    energy: eSum,
                    cost: cSum,
                    co2: gSum,
                    isClean: eSum <= 0 && cSum <= 0 && gSum <= 0
                };
            });

            return {
                months,
                annualFocal,
                annualNeighbors,
                annualTotal: {
                    energy: annualFocal.energy + annualNeighbors.energy,
                    cost: annualFocal.cost + annualNeighbors.cost,
                    co2: annualFocal.co2 + annualNeighbors.co2
                },
                annualNeighborsList,
                allClean: annualNeighbors.energy <= 0 && annualNeighbors.cost <= 0 && annualNeighbors.co2 <= 0
            };
        }

const PRESETS = [
            {
                id: 'agri-trap',
                sectorId: 'agri',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Изолирано обедно поливане (12:00–15:00)',
                summary: 'Спестява ток и разходи в земеделието, но 40% изпарение прехвърля енергия, разходи и емисии към транспорта.',
                params: { energyCut: 30, costCut: 30, co2Cut: 25, sync: 15 },
                tags: ['Енергия: -30%', 'Разходи: -30%', 'Синхрон: 15%']
            },
            {
                id: 'agri-opt',
                sectorId: 'agri',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Сутрешен режим (04:00) + депо зареждане',
                summary: 'Намалява едновременно енергията, разходите и емисиите в земеделието при ΔСъседни ≤ 0 по всички 3 показателя.',
                params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                tags: ['Енергия: -25%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'log-trap',
                sectorId: 'logistics',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Изключване на хладилни агрегати в пика',
                summary: 'Сваля разходите в склада, но покачва температурата и прехвърля +4.2% брак и разходи към супермаркетите.',
                params: { energyCut: 35, costCut: 35, co2Cut: 30, sync: 15 },
                tags: ['Енергия: -35%', 'Разходи: -35%', 'Синхрон: 15%']
            },
            {
                id: 'log-opt',
                sectorId: 'logistics',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Нощно акумулиране на студ + консолидация',
                summary: 'Постига намаление по трите критерия в склада без загуба на срок на годност и без извънредни курсове.',
                params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                tags: ['Енергия: -25%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'bld-trap',
                sectorId: 'buildings',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Пълно спиране на отоплението през уикенда',
                summary: 'Изстива сградата и прехвърля остро пиково натоварване, висока цена и емисии към мрежата в понеделник сутрин.',
                params: { energyCut: 30, costCut: 30, co2Cut: 25, sync: 15 },
                tags: ['Енергия: -30%', 'Разходи: -30%', 'Синхрон: 15%']
            },
            {
                id: 'bld-opt',
                sectorId: 'buildings',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Дежурна температура 16.5°C + плавен старт',
                summary: 'Намалява разходите за отопление без сутрешен пик в мрежата и без конденз по строителните конструкции.',
                params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                tags: ['Енергия: -25%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'const-trap',
                sectorId: 'construction',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Внос на еко-бетон от 260 км разстояние',
                summary: 'Сваля показателите на площадката, но дизеловите камиони прехвърлят разходи и емисии към транспорта.',
                params: { energyCut: 25, costCut: 20, co2Cut: 35, sync: 15 },
                tags: ['Емисии: -35%', 'Разходи: -20%', 'Синхрон: 15%']
            },
            {
                id: 'const-opt',
                sectorId: 'construction',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Регионални материали (<45 км) + сортиране',
                summary: 'Намалява енергията, бюджета и емисиите на обекта без транспортно и депо претоварване.',
                params: { energyCut: 25, costCut: 25, co2Cut: 30, sync: 90 },
                tags: ['Емисии: -30%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'hosp-trap',
                sectorId: 'hospitality',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Пране на 30°C без топлообменник',
                summary: 'Спестява ток за бойлерите, но 22% неизпрани партиди прехвърлят разходи към ВиК, химия и повторен транспорт.',
                params: { energyCut: 35, costCut: 30, co2Cut: 30, sync: 15 },
                tags: ['Енергия: -35%', 'Разходи: -30%', 'Синхрон: 15%']
            },
            {
                id: 'hosp-opt',
                sectorId: 'hospitality',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Рекуперация на отпадна вода + точна доза',
                summary: 'Запазва температурата на изпиране чрез топлообменник и намалява и трите показателя без повторен брак.',
                params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                tags: ['Енергия: -25%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'ret-trap',
                sectorId: 'retail',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Изключване на локални витрини + чести бусове',
                summary: 'Прехвърля топлинния товар към общата сградна климатизация и увеличава емисиите в градската логистика.',
                params: { energyCut: 30, costCut: 25, co2Cut: 25, sync: 15 },
                tags: ['Енергия: -30%', 'Разходи: -25%', 'Синхрон: 15%']
            },
            {
                id: 'ret-opt',
                sectorId: 'retail',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Затворени витрини + ранни динамични отстъпки',
                summary: 'Понижава енергията, разходите и емисиите в магазина без натоварване на ОВК, трафика и депата.',
                params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
                tags: ['Енергия: -25%', 'Разходи: -25%', 'Синхрон: 90%']
            },

            {
                id: 'trans-trap',
                sectorId: 'transport',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Отклонение +8 км до евтина зарядна станция',
                summary: 'Сваля цената на kWh в автопарка, но празният пробег и пиковият заряд натоварват мрежата и трафика.',
                params: { energyCut: 20, costCut: 35, co2Cut: 25, sync: 15 },
                tags: ['Разходи: -35%', 'Енергия: -20%', 'Синхрон: 15%']
            },
            {
                id: 'trans-opt',
                sectorId: 'transport',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Нощен депо заряд по маршрут + V2G баланс',
                summary: 'Спестява енергия, пари и емисии в автопарка, като същевременно облекчава градската електромрежа.',
                params: { energyCut: 25, costCut: 30, co2Cut: 25, sync: 90 },
                tags: ['Разходи: -30%', 'Енергия: -25%', 'Синхрон: 90%']
            },

            {
                id: 'mfg-trap',
                sectorId: 'manufacturing',
                badge: 'Прехвърлена тежест',
                statusType: 'danger',
                title: 'Свръхпроизводство в нощни серии',
                summary: 'Намалява единичния разход в цеха, но прехвърля енергия и разходи към складовите буфери и логистиката.',
                params: { energyCut: 30, costCut: 35, co2Cut: 25, sync: 15 },
                tags: ['Разходи: -35%', 'Енергия: -30%', 'Синхрон: 15%']
            },
            {
                id: 'mfg-opt',
                sectorId: 'manufacturing',
                badge: 'Доказано непрехвърляне',
                statusType: 'good',
                title: 'Дневен ВЕИ цикъл + рекуперация на топлина',
                summary: 'Намалява и трите показателя в цеха при синхронизирани партиди без натрупване в складовете.',
                params: { energyCut: 25, costCut: 25, co2Cut: 30, sync: 90 },
                tags: ['Емисии: -30%', 'Енергия: -25%', 'Синхрон: 90%']
            }
        ];

function formatSigned(val, unit) {
            const sign = val > 0 ? '+' : '';
            return `${sign}${val} ${unit}`;
        }


export {
  MONTHS_BG,
  MONTHS_FULL_BG,
  SECTORS,
  PRESETS,
  evaluateSector,
  evaluateAnnualAndMonthly,
  formatSigned,
};
