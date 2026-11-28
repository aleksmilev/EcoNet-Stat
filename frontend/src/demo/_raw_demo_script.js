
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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
                    return d3.range(0, 24).map(h => {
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

        /**
         * 16 Готови конфигурирани сценарии по сектори (по 2 за всеки от 8-те сектора)
         */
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

        const appState = {
            currentView: 'catalog',
            currentSectorId: 'agri',
            params: { energyCut: 25, costCut: 25, co2Cut: 25, sync: 90 },
            selectedElementId: 'edge-3',
            activePresetId: 'agri-opt',
            barMetric: 'energy',
            // Състояние на новия панел за 1-годишна и месечна разлика по 3-те критерия
            isAnnualPanelOpen: false,
            timeHorizon: 'annual', // 'annual' (За 1 година) | 'monthly' (По месеци)
            amMetric: 'energy',    // 'energy' | 'cost' | 'co2'
            selectedMonthIdx: 6,   // Юли по подразбиране при избор на месец
            // Филтри и пагинация
            presetFilter: 'all',
            presetPage: 1,
            catalogPresetFilter: 'all',
            catalogPresetPage: 1,
            presetPageSize: 2,
            catalogCategory: 'all',
            catalogSearch: ''
        };

        /**
         * Отваря/затваря панела за 1-годишна и месечна разлика по трите критерия
         */
        function toggleAnnualMonthlyPanel(forceOpen = null) {
            appState.isAnnualPanelOpen = forceOpen !== null ? forceOpen : !appState.isAnnualPanelOpen;
            const panel = document.getElementById('annual-monthly-panel');
            const label = document.getElementById('btn-annual-label');
            const btn = document.getElementById('btn-toggle-annual-modal');

            if (!panel) return;

            if (appState.isAnnualPanelOpen) {
                panel.classList.remove('hidden');
                if (label) label.textContent = 'Скрий годишна / месечна разлика';
                if (btn) btn.classList.add('ring-2', 'ring-emerald-500/50');
                renderAnnualMonthlySection();
                panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                panel.classList.add('hidden');
                if (label) label.textContent = 'Разлика за 1 година / По месеци (3 критерия)';
                if (btn) btn.classList.remove('ring-2', 'ring-emerald-500/50');
            }
        }

        /**
         * Рендира съдържанието на панела „Промяна по трите критерия за 1 година и по месеци“
         */
        function renderAnnualMonthlySection() {
            const sector = SECTORS[appState.currentSectorId];
            if (!sector) return;

            const amData = evaluateAnnualAndMonthly(sector, appState.params);
            const isMonthly = appState.timeHorizon === 'monthly';
            const activeMonth = amData.months[appState.selectedMonthIdx] || amData.months[0];

            const tagEl = document.getElementById('am-sector-tag');
            const titleEl = document.getElementById('am-panel-title');
            const descEl = document.getElementById('am-panel-desc');
            const legendFocal = document.getElementById('am-legend-focal');

            if (tagEl) tagEl.textContent = `${sector.categoryLabel} · ${sector.shortName}`;
            if (legendFocal) legendFocal.textContent = `${sector.shortName} (целеви сектор)`;

            if (titleEl) {
                titleEl.textContent = isMonthly
                    ? `Помесечна разлика по трите критерия — ${activeMonth.fullName} (Януари – Декември)`
                    : `Годишна разлика по трите критерия за 1 година — ${sector.shortName}`;
            }

            if (descEl) {
                descEl.textContent = isMonthly
                    ? `Детайлни месечни данни за ${sector.shortName.toLowerCase()} и съседните сектори: изберете произволен месец от годината, за да проверите как намалението в ${sector.shortName.toLowerCase()} се отразява месец по месец.`
                    : `Кумулативно изменение за 1 година (12 месеца): доказва, че спадът на енергията, разходите и емисиите в ${sector.shortName.toLowerCase()} не преминава към съседните сектори в нито един сезон.`;
            }

            // Превключватели на хоризонт (За 1 година / По месеци)
            document.querySelectorAll('.am-horizon-btn').forEach(btn => {
                const active = btn.dataset.horizon === appState.timeHorizon;
                btn.className = active
                    ? 'am-horizon-btn px-3 py-1.5 rounded-md text-xs font-semibold bg-zinc-900 text-white transition'
                    : 'am-horizon-btn px-3 py-1.5 rounded-md text-xs font-semibold text-zinc-600 hover:text-zinc-900 transition';
            });

            // Превключватели на критерий за графиката
            document.querySelectorAll('.am-metric-btn').forEach(btn => {
                const active = btn.dataset.amMetric === appState.amMetric;
                btn.className = active
                    ? 'am-metric-btn px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-900 text-white transition'
                    : 'am-metric-btn px-2.5 py-1 rounded-md text-xs font-medium text-zinc-600 hover:text-zinc-900 transition';
            });

            // Лента за избор на месец (активна в режим „По месеци“)
            const monthBar = document.getElementById('am-month-selector-bar');
            if (monthBar) {
                if (isMonthly) {
                    monthBar.classList.remove('hidden');
                    monthBar.classList.add('flex');
                    monthBar.innerHTML = amData.months.map(m => {
                        const isSel = m.index === appState.selectedMonthIdx;
                        const cls = isSel
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400';
                        return `
                            <button type="button" data-month-idx="${m.index}" class="am-month-pill px-2.5 py-1 rounded-md border font-code text-xs font-medium transition ${cls}">
                                ${m.shortName}
                            </button>
                        `;
                    }).join('');

                    monthBar.querySelectorAll('.am-month-pill').forEach(btn => {
                        btn.addEventListener('click', () => {
                            appState.selectedMonthIdx = Number(btn.dataset.monthIdx);
                            renderAnnualMonthlySection();
                        });
                    });
                } else {
                    monthBar.classList.add('hidden');
                    monthBar.classList.remove('flex');
                }
            }

            // 3 обобщаващи карти (по 1 за всеки от трите критерия)
            const cardsContainer = document.getElementById('am-summary-cards');
            if (cardsContainer) {
                const periodLabel = isMonthly ? `за ${activeMonth.fullName}` : 'за 1 година (12 мес.)';
                const focalSource = isMonthly ? activeMonth.focal : amData.annualFocal;
                const neighborsSource = isMonthly ? activeMonth.neighbors : amData.annualNeighbors;

                const criteriaCards = [
                    {
                        title: `1. Потребление на енергия (${periodLabel})`,
                        unit: 'kWh',
                        focalVal: focalSource.energy,
                        neighborsVal: neighborsSource.energy,
                        pct: `-${appState.params.energyCut}%`
                    },
                    {
                        title: `2. Финансови разходи (${periodLabel})`,
                        unit: '€',
                        focalVal: focalSource.cost,
                        neighborsVal: neighborsSource.cost,
                        pct: `-${appState.params.costCut}%`
                    },
                    {
                        title: `3. Въглеродни емисии (${periodLabel})`,
                        unit: 'kg',
                        focalVal: focalSource.co2,
                        neighborsVal: neighborsSource.co2,
                        pct: `-${appState.params.co2Cut}%`
                    }
                ];

                cardsContainer.innerHTML = criteriaCards.map(c => {
                    const isClean = c.neighborsVal <= 0;
                    const cardCls = isClean
                        ? 'border-emerald-200/90 bg-emerald-50/35'
                        : 'border-red-200/90 bg-red-50/35';
                    const badgeCls = isClean
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800';
                    const badgeText = isClean
                        ? (isMonthly ? '✓ Без трансфер през месеца' : '✓ Доказано за 1 год.')
                        : '⚠ Прехвърлена тежест';
                    const nbColor = isClean ? 'text-emerald-700' : 'text-red-600';

                    return `
                        <div class="rounded-xl border p-4 space-y-2.5 ${cardCls}">
                            <div class="flex items-center justify-between gap-2">
                                <span class="text-xs font-bold text-zinc-900">${c.title}</span>
                                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${badgeCls}">${badgeText}</span>
                            </div>
                            <div class="grid grid-cols-2 gap-2 pt-1 border-t border-zinc-200/60 font-mono-num">
                                <div>
                                    <div class="text-[11px] text-zinc-500">${sector.shortName} (${c.pct})</div>
                                    <div class="text-sm sm:text-base font-bold text-zinc-950 mt-0.5">${formatSigned(c.focalVal, c.unit)}</div>
                                </div>
                                <div>
                                    <div class="text-[11px] text-zinc-500">Съседни сектори</div>
                                    <div class="text-sm sm:text-base font-bold ${nbColor} mt-0.5">${formatSigned(c.neighborsVal, c.unit)}</div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            // Рендиране на 12-месечната графика и таблицата
            renderAnnualMonthlyChart(sector, amData);
            renderAnnualMonthlyTable(sector, amData);
        }

        /**
         * Рендира D3 графиката за 12-месечната динамика (Яну – Дек)
         */
        function renderAnnualMonthlyChart(sector, amData) {
            const container = document.getElementById('am-trend-chart-container');
            if (!container) return;
            container.innerHTML = '';

            const metricKey = appState.amMetric;
            const unitMap = { energy: 'kWh', cost: '€', co2: 'kg CO₂' };
            const unit = unitMap[metricKey] || 'kWh';

            const data = amData.months.map(m => ({
                index: m.index,
                month: m.shortName,
                fullName: m.fullName,
                focal: m.focal[metricKey],
                neighbors: m.neighbors[metricKey]
            }));

            const width = container.clientWidth || 860;
            const height = 240;
            const margin = { top: 18, right: 24, bottom: 28, left: 64 };
            const innerW = Math.max(220, width - margin.left - margin.right);
            const innerH = height - margin.top - margin.bottom;

            const allVals = data.flatMap(d => [d.focal, d.neighbors, 0]);
            const minVal = Math.min(-200, (d3.min(allVals) || -200) * 1.15);
            const maxVal = Math.max(150, (d3.max(allVals) || 150) * 1.2);

            const svg = d3.select(container)
                .append('svg')
                .attr('viewBox', `0 0 ${width} ${height}`)
                .attr('class', 'w-full h-auto block select-none');

            const g = svg.append('g')
                .attr('transform', `translate(${margin.left}, ${margin.top})`);

            const x = d3.scalePoint()
                .domain(data.map(d => d.month))
                .range([0, innerW])
                .padding(0.25);

            const y = d3.scaleLinear()
                .domain([minVal, maxVal])
                .range([innerH, 0]);

            // Зона над 0 (зона на прехвърляне)
            if (maxVal > 0) {
                g.append('rect')
                    .attr('x', 0)
                    .attr('y', 0)
                    .attr('width', innerW)
                    .attr('height', y(0))
                    .attr('fill', '#fef2f2')
                    .attr('opacity', 0.55);
            }

            // Хоризонтална мрежа
            g.append('g')
                .call(d3.axisLeft(y).ticks(5).tickSize(-innerW).tickFormat(d => `${d}`))
                .call(ax => ax.select('.domain').remove())
                .call(ax => ax.selectAll('line').attr('stroke', '#f4f4f5'))
                .call(ax => ax.selectAll('text').attr('font-family', 'JetBrains Mono, monospace').attr('font-size', '10px').attr('fill', '#71717a'));

            // Нулева референтна линия (граница на непрехвърляне = 0)
            g.append('line')
                .attr('x1', 0)
                .attr('x2', innerW)
                .attr('y1', y(0))
                .attr('y2', y(0))
                .attr('stroke', '#71717a')
                .attr('stroke-width', 1.2);

            // Вертикален маркер за избрания месец (в режим „По месеци“)
            if (appState.timeHorizon === 'monthly') {
                const selM = data[appState.selectedMonthIdx];
                if (selM) {
                    g.append('line')
                        .attr('x1', x(selM.month))
                        .attr('x2', x(selM.month))
                        .attr('y1', 0)
                        .attr('y2', innerH)
                        .attr('stroke', '#18181b')
                        .attr('stroke-width', 1.5)
                        .attr('stroke-dasharray', '3,3');
                }
            }

            // Оста X (Яну – Дек)
            g.append('g')
                .attr('transform', `translate(0, ${innerH})`)
                .call(d3.axisBottom(x))
                .call(ax => ax.select('.domain').attr('stroke', '#e4e4e7'))
                .call(ax => ax.selectAll('line').remove())
                .call(ax => ax.selectAll('text').attr('font-family', 'JetBrains Mono, monospace').attr('font-size', '10.5px').attr('fill', '#52525b'));

            const lineFocal = d3.line()
                .x(d => x(d.month))
                .y(d => y(d.focal))
                .curve(d3.curveMonotoneX);

            const lineNeighbors = d3.line()
                .x(d => x(d.month))
                .y(d => y(d.neighbors))
                .curve(d3.curveMonotoneX);

            // Линия на целевия сектор (изумрудено зелено)
            g.append('path')
                .datum(data)
                .attr('fill', 'none')
                .attr('stroke', '#059669')
                .attr('stroke-width', 2.4)
                .attr('d', lineFocal);

            // Линия на съседните сектори (пунктирана)
            g.append('path')
                .datum(data)
                .attr('fill', 'none')
                .attr('stroke', amData.allClean ? '#18181b' : '#dc2626')
                .attr('stroke-width', 2)
                .attr('stroke-dasharray', '5,4')
                .attr('d', lineNeighbors);

            // Интерактивни точки по месеци
            data.forEach(d => {
                const isSelectedMonth = appState.timeHorizon === 'monthly' && d.index === appState.selectedMonthIdx;

                g.append('circle')
                    .attr('cx', x(d.month))
                    .attr('cy', y(d.focal))
                    .attr('r', isSelectedMonth ? 5.5 : 3.5)
                    .attr('fill', '#059669')
                    .attr('stroke', '#ffffff')
                    .attr('stroke-width', 1.5);

                g.append('circle')
                    .attr('cx', x(d.month))
                    .attr('cy', y(d.neighbors))
                    .attr('r', isSelectedMonth ? 5.5 : 3.5)
                    .attr('fill', d.neighbors <= 0 ? '#18181b' : '#dc2626')
                    .attr('stroke', '#ffffff')
                    .attr('stroke-width', 1.5);

                // Невидима зона за клик и hover върху всеки месец
                const colW = innerW / 12;
                g.append('rect')
                    .attr('x', x(d.month) - colW / 2)
                    .attr('y', 0)
                    .attr('width', colW)
                    .attr('height', innerH)
                    .attr('fill', 'transparent')
                    .attr('class', 'cursor-pointer')
                    .on('click', () => {
                        appState.timeHorizon = 'monthly';
                        appState.selectedMonthIdx = d.index;
                        renderAnnualMonthlySection();
                    })
                    .on('mouseenter', () => {
                        tooltip
                            .style('opacity', 1)
                            .text(`${d.fullName}: ${sector.shortName} ${formatSigned(d.focal, unit)} | Съседни ${formatSigned(d.neighbors, unit)}`);
                    })
                    .on('mouseleave', () => {
                        tooltip.style('opacity', 0);
                    });
            });

            const tooltip = d3.select(container)
                .append('div')
                .attr('class', 'pointer-events-none absolute top-2 right-3 bg-zinc-900 text-white text-[11px] font-code px-2.5 py-1 rounded shadow-xs opacity-0 transition-opacity');
        }

        /**
         * Рендира таблицата за 1-годишно сравнение или за 12-те месеца (Яну – Дек)
         */
        function renderAnnualMonthlyTable(sector, amData) {
            const titleEl = document.getElementById('am-table-title');
            const badgeEl = document.getElementById('am-table-badge');
            const thead = document.getElementById('am-table-head');
            const tbody = document.getElementById('am-table-body');
            if (!thead || !tbody) return;

            if (appState.timeHorizon === 'annual') {
                if (titleEl) titleEl.textContent = `Годишна разлика по трите критерия за 1 година — ${sector.shortName} срещу съседните сектори`;
                if (badgeEl) badgeEl.textContent = 'Хоризонт: 12 месеца (Годишно натрупване)';

                thead.innerHTML = `
                    <tr>
                        <th class="py-2.5 px-4">Сектор / Звено</th>
                        <th class="py-2.5 px-4 text-right">Δ Енергия (1 год.)</th>
                        <th class="py-2.5 px-4 text-right">Δ Разходи (1 год.)</th>
                        <th class="py-2.5 px-4 text-right">Δ Емисии (1 год.)</th>
                        <th class="py-2.5 px-4 text-right">Годишен извод</th>
                    </tr>
                `;

                const valCls = (v) => v > 0 ? 'text-red-600 font-semibold' : (v < 0 ? 'text-emerald-700 font-semibold' : 'text-zinc-700');

                const focalRow = `
                    <tr class="bg-zinc-50/60 font-semibold">
                        <td class="py-2.5 px-4 font-sans text-zinc-950">
                            ${sector.fullName} (Целеви)
                        </td>
                        <td class="py-2.5 px-4 text-right ${valCls(amData.annualFocal.energy)}">${formatSigned(amData.annualFocal.energy, 'kWh')}</td>
                        <td class="py-2.5 px-4 text-right ${valCls(amData.annualFocal.cost)}">${formatSigned(amData.annualFocal.cost, '€')}</td>
                        <td class="py-2.5 px-4 text-right ${valCls(amData.annualFocal.co2)}">${formatSigned(amData.annualFocal.co2, 'kg')}</td>
                        <td class="py-2.5 px-4 text-right font-sans text-xs text-zinc-600">Намаление в сектора</td>
                    </tr>
                `;

                const neighborRows = amData.annualNeighborsList.map(nb => {
                    const badge = nb.isClean
                        ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-emerald-50 text-emerald-700">✓ Не отива тук (≤ 0)</span>'
                        : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-red-50 text-red-700">⚠ Прехвърлено за 1 г.</span>';
                    return `
                        <tr class="hover:bg-zinc-50/60 transition">
                            <td class="py-2.5 px-4 font-sans text-zinc-700">
                                ${nb.title}
                            </td>
                            <td class="py-2.5 px-4 text-right ${valCls(nb.energy)}">${formatSigned(nb.energy, 'kWh')}</td>
                            <td class="py-2.5 px-4 text-right ${valCls(nb.cost)}">${formatSigned(nb.cost, '€')}</td>
                            <td class="py-2.5 px-4 text-right ${valCls(nb.co2)}">${formatSigned(nb.co2, 'kg')}</td>
                            <td class="py-2.5 px-4 text-right">${badge}</td>
                        </tr>
                    `;
                }).join('');

                const sumBadge = amData.allClean
                    ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-emerald-100 text-emerald-800">✓ Доказано за 1 година</span>'
                    : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-red-100 text-red-800">⚠ Прехвърлена тежест</span>';

                const summaryRow = `
                    <tr class="bg-zinc-100/80 font-bold border-t border-zinc-200">
                        <td class="py-3 px-4 font-sans text-zinc-950">Общо съседни сектори за 1 година (12 мес.)</td>
                        <td class="py-3 px-4 text-right ${valCls(amData.annualNeighbors.energy)}">${formatSigned(amData.annualNeighbors.energy, 'kWh')}</td>
                        <td class="py-3 px-4 text-right ${valCls(amData.annualNeighbors.cost)}">${formatSigned(amData.annualNeighbors.cost, '€')}</td>
                        <td class="py-3 px-4 text-right ${valCls(amData.annualNeighbors.co2)}">${formatSigned(amData.annualNeighbors.co2, 'kg')}</td>
                        <td class="py-3 px-4 text-right">${sumBadge}</td>
                    </tr>
                `;

                tbody.innerHTML = focalRow + neighborRows + summaryRow;
            } else {
                // Помесечна таблица (Януари – Декември)
                if (titleEl) titleEl.textContent = `Помесечна разбивка по трите критерия (Януари – Декември) — ${sector.shortName}`;
                if (badgeEl) badgeEl.textContent = 'Кликнете на месец за фокус';

                thead.innerHTML = `
                    <tr>
                        <th class="py-2.5 px-4">Месец</th>
                        <th class="py-2.5 px-3 text-right">${sector.shortName} (E / € / CO₂)</th>
                        <th class="py-2.5 px-3 text-right">Съседни (E / € / CO₂)</th>
                        <th class="py-2.5 px-4 text-right">Проверка за месеца</th>
                    </tr>
                `;

                tbody.innerHTML = amData.months.map(m => {
                    const isSel = m.index === appState.selectedMonthIdx;
                    const rowCls = isSel ? 'bg-zinc-100/90 font-semibold' : 'hover:bg-zinc-50/70';
                    const nbColor = m.isClean ? 'text-emerald-700' : 'text-red-600';
                    const badge = m.isClean
                        ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-emerald-50 text-emerald-700">✓ Без прехвърляне</span>'
                        : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-red-50 text-red-700">⚠ Прехвърляне</span>';

                    return `
                        <tr data-row-month="${m.index}" class="am-month-row cursor-pointer transition ${rowCls}">
                            <td class="py-2.5 px-4 font-sans text-zinc-900">
                                <span class="font-code text-[11px] text-zinc-400 mr-1.5">${String(m.index + 1).padStart(2, '0')}</span>
                                ${m.fullName}
                            </td>
                            <td class="py-2.5 px-3 text-right text-emerald-700">
                                ${formatSigned(m.focal.energy, 'kWh')} · ${formatSigned(m.focal.cost, '€')} · ${formatSigned(m.focal.co2, 'kg')}
                            </td>
                            <td class="py-2.5 px-3 text-right ${nbColor}">
                                ${formatSigned(m.neighbors.energy, 'kWh')} · ${formatSigned(m.neighbors.cost, '€')} · ${formatSigned(m.neighbors.co2, 'kg')}
                            </td>
                            <td class="py-2.5 px-4 text-right">${badge}</td>
                        </tr>
                    `;
                }).join('');

                tbody.querySelectorAll('.am-month-row').forEach(row => {
                    row.addEventListener('click', () => {
                        appState.selectedMonthIdx = Number(row.dataset.rowMonth);
                        renderAnnualMonthlySection();
                    });
                });
            }
        }

        /**
         * Превключва към главната страница „Сектори“
         */
        function openCatalogPage(scrollToTop = false) {
            appState.currentView = 'catalog';

            const catalogView = document.getElementById('view-catalog');
            const workspaceView = document.getElementById('view-workspace');
            const catalogLinks = document.getElementById('nav-catalog-links');
            const workspaceBreadcrumb = document.getElementById('nav-workspace-breadcrumb');
            const switchSectorBtn = document.getElementById('btn-header-switch-sector');

            if (catalogView) catalogView.classList.remove('hidden');
            if (workspaceView) workspaceView.classList.add('hidden');
            if (catalogLinks) {
                catalogLinks.classList.remove('hidden');
                catalogLinks.classList.add('flex');
            }
            if (workspaceBreadcrumb) {
                workspaceBreadcrumb.classList.add('hidden');
                workspaceBreadcrumb.classList.remove('flex');
            }
            if (switchSectorBtn) {
                switchSectorBtn.classList.add('hidden');
                switchSectorBtn.classList.remove('inline-flex');
            }

            renderCatalogPage();

            if (scrollToTop) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }

        /**
         * Рендира каталога с всички 8 сектора и копието на готовите сценарии на началната страница
         */
        function renderCatalogPage() {
            const filtersEl = document.getElementById('catalog-category-filters');
            const gridEl = document.getElementById('sectors-catalog-grid');
            if (!filtersEl || !gridEl) return;

            const allSectors = Object.values(SECTORS);
            const categories = [
                { id: 'all', label: `Всички (${allSectors.length})` },
                { id: 'primary', label: 'Агро и ресурси' },
                { id: 'transport', label: 'Транспорт и вериги' },
                { id: 'buildings', label: 'Сгради и услуги' },
                { id: 'industry', label: 'Индустрия и строителство' }
            ];

            filtersEl.innerHTML = categories.map(cat => {
                const isSelected = appState.catalogCategory === cat.id;
                const cls = isSelected
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400 hover:text-zinc-900';
                return `
                    <button type="button" data-cat="${cat.id}" class="catalog-cat-btn px-2.5 py-1 rounded-md border text-xs font-medium transition ${cls}">
                        ${cat.label}
                    </button>
                `;
            }).join('');

            filtersEl.querySelectorAll('.catalog-cat-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    appState.catalogCategory = btn.dataset.cat;
                    renderCatalogPage();
                });
            });

            const query = appState.catalogSearch.trim().toLowerCase();
            const filteredSectors = allSectors.filter(sec => {
                const matchesCat = appState.catalogCategory === 'all' || sec.category === appState.catalogCategory;
                if (!matchesCat) return false;
                if (!query) return true;
                return (
                    sec.shortName.toLowerCase().includes(query) ||
                    sec.fullName.toLowerCase().includes(query) ||
                    sec.categoryLabel.toLowerCase().includes(query) ||
                    sec.catalogDesc.toLowerCase().includes(query) ||
                    sec.connectedLabels.some(lbl => lbl.toLowerCase().includes(query))
                );
            });

            if (filteredSectors.length === 0) {
                gridEl.innerHTML = `
                    <div class="col-span-full bg-white rounded-xl border border-zinc-200 p-8 text-center space-y-2">
                        <div class="text-sm font-semibold text-zinc-900">Няма намерени сектори по зададения критерий</div>
                        <p class="text-xs text-zinc-500">Опитайте с друга ключова дума или изчистете филтъра.</p>
                    </div>
                `;
            } else {
                gridEl.innerHTML = filteredSectors.map(sec => {
                    return `
                        <article data-sector-id="${sec.id}" class="sector-catalog-card cursor-pointer bg-white rounded-xl border border-zinc-200 p-5 flex flex-col justify-between space-y-4">
                            <div class="space-y-3">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200/80">
                                        ${sec.categoryLabel}
                                    </span>
                                    <span class="text-[11px] font-mono-num text-zinc-400">
                                        ${sec.neighbors.length} връзки
                                    </span>
                                </div>

                                <div class="flex items-start gap-3">
                                    <div class="w-9 h-9 rounded-lg bg-zinc-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                                        <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                            ${sec.iconSvg}
                                        </svg>
                                    </div>
                                    <div class="min-w-0">
                                        <h2 class="text-base font-bold text-zinc-950 leading-snug">
                                            ${sec.shortName}
                                        </h2>
                                        <p class="text-[11px] text-zinc-400 truncate mt-0.5">
                                            ${sec.fullName}
                                        </p>
                                    </div>
                                </div>

                                <p class="text-xs text-zinc-600 leading-relaxed">
                                    ${sec.catalogDesc}
                                </p>
                            </div>

                            <div class="space-y-3 pt-3 border-t border-zinc-100">
                                <div class="space-y-1.5">
                                    <div class="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                                        Свързани сектори (${sec.connectedLabels.length})
                                    </div>
                                    <div class="flex flex-wrap gap-1">
                                        ${sec.connectedLabels.map(lbl => `
                                            <span class="text-[11px] px-2 py-0.5 rounded bg-zinc-50 text-zinc-700 border border-zinc-200/80">
                                                ${lbl}
                                            </span>
                                        `).join('')}
                                    </div>
                                </div>

                                <div class="flex items-center justify-between text-xs font-semibold text-zinc-900 pt-1">
                                    <span>Отвори топология и 1-год. данни</span>
                                    <span class="text-zinc-400">→</span>
                                </div>
                            </div>
                        </article>
                    `;
                }).join('');

                gridEl.querySelectorAll('.sector-catalog-card').forEach(card => {
                    card.addEventListener('click', () => {
                        openSectorPage(card.dataset.sectorId, null, null, true);
                    });
                });
            }

            renderCatalogPresetsSection();
        }

        /**
         * Отваря работната страница за конкретен сектор
         */
        function openSectorPage(sectorId, customParams = null, presetId = null, scrollToTop = false) {
            const sector = SECTORS[sectorId];
            if (!sector) return;

            appState.currentView = 'workspace';
            appState.currentSectorId = sectorId;

            if (customParams) {
                appState.params = { ...customParams };
            } else {
                appState.params = { ...sector.defaultParams };
            }

            if (presetId) {
                appState.activePresetId = presetId;
            } else {
                const matchingPreset = PRESETS.find(
                    pr => pr.sectorId === sectorId &&
                    pr.params.energyCut === appState.params.energyCut &&
                    pr.params.costCut === appState.params.costCut &&
                    pr.params.co2Cut === appState.params.co2Cut &&
                    pr.params.sync === appState.params.sync
                );
                appState.activePresetId = matchingPreset ? matchingPreset.id : null;
            }

            appState.selectedElementId = sector.defaultFocus || 'edge-1';

            if (appState.presetFilter === 'all') {
                const sectorKeys = Object.keys(SECTORS);
                const idx = sectorKeys.indexOf(sectorId);
                if (idx >= 0) {
                    appState.presetPage = Math.floor(idx / appState.presetPageSize) + 1;
                }
            } else {
                appState.presetPage = 1;
            }

            const catalogView = document.getElementById('view-catalog');
            const workspaceView = document.getElementById('view-workspace');
            const catalogLinks = document.getElementById('nav-catalog-links');
            const workspaceBreadcrumb = document.getElementById('nav-workspace-breadcrumb');
            const navName = document.getElementById('nav-sector-name');
            const switchSectorBtn = document.getElementById('btn-header-switch-sector');

            if (catalogView) catalogView.classList.add('hidden');
            if (workspaceView) workspaceView.classList.remove('hidden');
            if (catalogLinks) {
                catalogLinks.classList.add('hidden');
                catalogLinks.classList.remove('flex');
            }
            if (workspaceBreadcrumb) {
                workspaceBreadcrumb.classList.remove('hidden');
                workspaceBreadcrumb.classList.add('flex');
            }
            if (navName) navName.textContent = sector.fullName;
            if (switchSectorBtn) {
                switchSectorBtn.classList.remove('hidden');
                switchSectorBtn.classList.add('inline-flex');
            }

            renderControlsPanel();
            updateSimulation();
            renderPresetsSection();

            if (scrollToTop) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }

        function applyPreset(presetId, scrollToTop = false) {
            const preset = PRESETS.find(p => p.id === presetId);
            if (!preset) return;
            openSectorPage(preset.sectorId, preset.params, preset.id, scrollToTop);
        }

        function renderControlsPanel() {
            const sector = SECTORS[appState.currentSectorId];
            if (!sector) return;

            const codeBadge = document.getElementById('control-sector-code');
            const subtitleEl = document.getElementById('control-sector-subtitle');
            const container = document.getElementById('sector-sliders-container');

            if (codeBadge) codeBadge.textContent = sector.categoryLabel;
            if (subtitleEl) subtitleEl.textContent = sector.subtitle;
            if (!container) return;

            const controls = [
                {
                    key: 'energyCut',
                    label: '1. Намаление на енергията',
                    min: 0,
                    max: 50,
                    step: 5,
                    prefix: '-',
                    unit: '%',
                    leftMeta: (v) => `Спестени: -${Math.round(sector.base.energy * (v / 50))} kWh`,
                    rightMeta: () => `База: ${sector.base.energy} kWh`
                },
                {
                    key: 'costCut',
                    label: '2. Намаление на финансовите разходи',
                    min: 0,
                    max: 50,
                    step: 5,
                    prefix: '-',
                    unit: '%',
                    leftMeta: (v) => `Спестени: -${Math.round(sector.base.cost * (v / 50))} €`,
                    rightMeta: () => `База: ${sector.base.cost} €`
                },
                {
                    key: 'co2Cut',
                    label: '3. Намаление на въглеродните емисии',
                    min: 0,
                    max: 50,
                    step: 5,
                    prefix: '-',
                    unit: '%',
                    leftMeta: (v) => `Спестени: -${Math.round(sector.base.co2 * (v / 50))} kg CO₂`,
                    rightMeta: () => `База: ${sector.base.co2} kg`
                },
                {
                    key: 'sync',
                    label: 'Междусекторна координация и буфери',
                    min: 0,
                    max: 100,
                    step: 5,
                    prefix: '',
                    unit: '%',
                    leftMeta: (v) => v >= 75 ? sector.syncLabels.high : sector.syncLabels.low,
                    rightMeta: (v) => v >= 75 ? 'Без прехвърляне' : 'Риск от трансфер'
                }
            ];

            container.innerHTML = controls.map(ctrl => {
                const val = appState.params[ctrl.key];
                const displayVal = val === 0 && ctrl.prefix === '-' ? '0%' : `${ctrl.prefix}${val}${ctrl.unit}`;
                return `
                    <div class="py-3.5 space-y-2">
                        <div class="flex items-start justify-between gap-3">
                            <label for="slider-${ctrl.key}" class="text-xs font-medium text-zinc-800 leading-snug">
                                ${ctrl.label}
                            </label>
                            <span id="val-${ctrl.key}" class="font-code text-xs font-semibold px-2 py-0.5 rounded bg-zinc-100 text-zinc-900 shrink-0">
                                ${displayVal}
                            </span>
                        </div>
                        <input
                            id="slider-${ctrl.key}"
                            type="range"
                            min="${ctrl.min}"
                            max="${ctrl.max}"
                            step="${ctrl.step}"
                            value="${val}"
                            class="w-full"
                        />
                        <div class="flex items-center justify-between gap-2 text-[11px] text-zinc-500 font-mono-num">
                            <span id="left-meta-${ctrl.key}" class="truncate">${ctrl.leftMeta(val)}</span>
                            <span id="right-meta-${ctrl.key}" class="shrink-0">${ctrl.rightMeta(val)}</span>
                        </div>
                    </div>
                `;
            }).join('');

            controls.forEach(ctrl => {
                const input = document.getElementById(`slider-${ctrl.key}`);
                if (!input) return;

                input.addEventListener('input', (e) => {
                    const newVal = Number(e.target.value);
                    appState.params[ctrl.key] = newVal;
                    appState.activePresetId = null;

                    const valBadge = document.getElementById(`val-${ctrl.key}`);
                    const leftMeta = document.getElementById(`left-meta-${ctrl.key}`);
                    const rightMeta = document.getElementById(`right-meta-${ctrl.key}`);

                    const displayVal = newVal === 0 && ctrl.prefix === '-' ? '0%' : `${ctrl.prefix}${newVal}${ctrl.unit}`;
                    if (valBadge) valBadge.textContent = displayVal;
                    if (leftMeta) leftMeta.textContent = ctrl.leftMeta(newVal);
                    if (rightMeta) rightMeta.textContent = ctrl.rightMeta(newVal);

                    updateSimulation();
                    renderPresetsSection();
                });
            });
        }

        function updateSimulation() {
            const sector = SECTORS[appState.currentSectorId];
            if (!sector) return;

            const sim = evaluateSector(sector, appState.params);

            const titleEl = document.getElementById('header-sector-title');
            const metaEl = document.getElementById('header-sector-meta');
            const statusPill = document.getElementById('status-pill');
            const statusDot = document.getElementById('status-dot');
            const statusBadge = document.getElementById('status-badge');
            const statusDesc = document.getElementById('status-desc');

            if (titleEl) titleEl.textContent = sector.fullName;
            if (metaEl) metaEl.textContent = `${sector.categoryLabel} · ${sector.neighbors.length} свързани сектора`;

            if (!sim.hasReduction) {
                statusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700 border border-zinc-200';
                statusDot.className = 'w-1.5 h-1.5 rounded-full bg-zinc-500';
                statusBadge.textContent = 'Базово състояние (без промяна)';
                statusDesc.textContent = 'Задайте намаление на енергията, разходите или емисиите в левия панел, за да проверите дали те се прехвърлят.';
            } else if (sim.allClean) {
                statusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80';
                statusDot.className = 'w-1.5 h-1.5 rounded-full bg-emerald-500';
                statusBadge.textContent = 'Доказано: Няма прехвърляне към съседни сектори';
                statusDesc.textContent = `Намаляването на енергията (${formatSigned(Math.round(sim.focal.energy), 'kWh')}), разходите (${formatSigned(Math.round(sim.focal.cost), '€')}) и емисиите (${formatSigned(Math.round(sim.focal.co2), 'kg')}) в ${sector.shortName.toLowerCase()} не води до нарастване в нито един съседен сектор.`;
            } else {
                statusPill.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200/80';
                statusDot.className = 'w-1.5 h-1.5 rounded-full bg-red-500';
                statusBadge.textContent = 'Предупреждение: Открито прехвърляне на тежест';
                statusDesc.textContent = `Намаленията в ${sector.shortName.toLowerCase()} се прехвърлят към съседните сектори (${formatSigned(sim.neighborsEnergy, 'kWh')}, ${formatSigned(sim.neighborsCost, '€')}, ${formatSigned(sim.neighborsCo2, 'kg CO₂')}). Увеличете междусекторната координация.`;
            }

            updateKpiElement('kpi-energy', sim.totalEnergy, 'kWh');
            updateKpiElement('kpi-cost', sim.totalCost, '€');
            updateKpiElement('kpi-co2', sim.totalCo2, 'kg');

            updatePillarCard('energy', Math.round(sim.focal.energy), sim.neighborsEnergy, sim.energyClean, 'kWh', 'Не е прехвърлена', 'Прехвърлена енергия');
            updatePillarCard('cost', Math.round(sim.focal.cost), sim.neighborsCost, sim.costClean, '€', 'Не са прехвърлени', 'Прехвърлени разходи');
            updatePillarCard('co2', Math.round(sim.focal.co2), sim.neighborsCo2, sim.co2Clean, 'kg', 'Не са прехвърлени', 'Прехвърлени емисии');

            renderTopologyDiagram(sector, sim);
            updateInspector(sim);
            renderImpactBarChart(sim);
            renderHourlyChart(sector, sim);
            renderMetricsTable(sim);

            if (appState.isAnnualPanelOpen) {
                renderAnnualMonthlySection();
            }
        }

        function updatePillarCard(key, localVal, neighborsVal, isClean, unit, okText, badText) {
            const card = document.getElementById(`pillar-${key}-card`);
            const badge = document.getElementById(`pillar-${key}-badge`);
            const localEl = document.getElementById(`pillar-${key}-local`);
            const neighborsEl = document.getElementById(`pillar-${key}-neighbors`);
            if (!card || !badge || !localEl || !neighborsEl) return;

            localEl.textContent = formatSigned(localVal, unit);
            neighborsEl.textContent = formatSigned(neighborsVal, unit);

            if (isClean) {
                card.className = 'rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3.5 space-y-1.5 transition';
                badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800';
                badge.textContent = `✓ ${okText}`;
                neighborsEl.className = 'text-emerald-700 font-semibold';
            } else {
                card.className = 'rounded-lg border border-red-200/80 bg-red-50/40 p-3.5 space-y-1.5 transition';
                badge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800';
                badge.textContent = `✗ ${badText}`;
                neighborsEl.className = 'text-red-600 font-semibold';
            }
        }

        function updateKpiElement(elementId, value, unit) {
            const el = document.getElementById(elementId);
            if (!el) return;
            el.textContent = formatSigned(value, unit);
            if (value < 0) {
                el.className = 'text-base sm:text-lg font-bold font-mono-num text-emerald-700 mt-0.5';
            } else if (value > 0) {
                el.className = 'text-base sm:text-lg font-bold font-mono-num text-red-600 mt-0.5';
            } else {
                el.className = 'text-base sm:text-lg font-bold font-mono-num text-zinc-900 mt-0.5';
            }
        }

        function renderTopologyDiagram(sector, sim) {
            const svgEl = document.getElementById('dependency-diagram');
            if (!svgEl) return;

            const svg = d3.select(svgEl);
            svg.selectAll('*').remove();

            const defs = svg.append('defs');
            const pattern = defs.append('pattern')
                .attr('id', 'dot-grid')
                .attr('width', 20)
                .attr('height', 20)
                .attr('patternUnits', 'userSpaceOnUse');

            pattern.append('circle')
                .attr('cx', 2)
                .attr('cy', 2)
                .attr('r', 1)
                .attr('fill', '#e4e4e7');

            svg.append('rect')
                .attr('width', 820)
                .attr('height', 420)
                .attr('fill', 'url(#dot-grid)');

            const nodePositions = {
                focal: { x: 28, y: 120, w: 268, h: 180 },
                'rel-1': { x: 522, y: 20, w: 272, h: 112 },
                'rel-2': { x: 522, y: 154, w: 272, h: 112 },
                'rel-3': { x: 522, y: 288, w: 272, h: 112 }
            };

            const getEdgeStyle = (edge) => {
                if (edge.transferredCount >= 2) {
                    return { stroke: '#ef4444', bg: '#fef2f2', border: '#fecaca', text: '#b91c1c', fast: true };
                }
                if (edge.transferredCount === 1) {
                    return { stroke: '#f59e0b', bg: '#fffbeb', border: '#fde68a', text: '#b45309', fast: false };
                }
                return { stroke: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', text: '#047857', fast: false };
            };

            const edgesGroup = svg.append('g');

            sim.edges.forEach((edge, idx) => {
                const src = nodePositions[edge.from];
                const dst = nodePositions[edge.to];
                const st = getEdgeStyle(edge);
                const isSelected = appState.selectedElementId === edge.id;

                const x1 = src.x + src.w;
                const y1 = src.y + 56 + idx * 34;
                const x2 = dst.x;
                const y2 = dst.y + dst.h / 2;
                const cx = (x1 + x2) / 2;

                const pathData = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;

                const g = edgesGroup.append('g')
                    .attr('class', 'edge-interactive cursor-pointer')
                    .on('click', () => {
                        appState.selectedElementId = edge.id;
                        updateInspector(sim);
                        renderTopologyDiagram(sector, sim);
                    });

                g.append('path')
                    .attr('d', pathData)
                    .attr('fill', 'none')
                    .attr('stroke', 'transparent')
                    .attr('stroke-width', 18);

                g.append('path')
                    .attr('d', pathData)
                    .attr('fill', 'none')
                    .attr('stroke', st.stroke)
                    .attr('stroke-opacity', isSelected ? 0.45 : 0.25)
                    .attr('stroke-width', isSelected ? 5 : 3.5);

                g.append('path')
                    .attr('d', pathData)
                    .attr('fill', 'none')
                    .attr('stroke', st.stroke)
                    .attr('stroke-width', isSelected ? 2.5 : 2)
                    .attr('class', st.fast ? 'flow-line-fast' : 'flow-line-animated');

                g.append('circle')
                    .attr('cx', x1)
                    .attr('cy', y1)
                    .attr('r', 4)
                    .attr('fill', '#ffffff')
                    .attr('stroke', st.stroke)
                    .attr('stroke-width', 2);

                g.append('circle')
                    .attr('cx', x2)
                    .attr('cy', y2)
                    .attr('r', 4)
                    .attr('fill', st.stroke);

                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                const pillW = 196;

                const labelGroup = g.append('g')
                    .attr('transform', `translate(${midX - pillW / 2}, ${midY - 12})`);

                labelGroup.append('rect')
                    .attr('class', 'edge-pill-bg')
                    .attr('width', pillW)
                    .attr('height', 24)
                    .attr('rx', 12)
                    .attr('fill', st.bg)
                    .attr('stroke', isSelected ? '#18181b' : st.border)
                    .attr('stroke-width', isSelected ? 1.5 : 1);

                labelGroup.append('text')
                    .attr('x', pillW / 2)
                    .attr('y', 15.5)
                    .attr('text-anchor', 'middle')
                    .attr('font-family', 'JetBrains Mono, monospace')
                    .attr('font-size', '10px')
                    .attr('font-weight', '600')
                    .attr('fill', st.text)
                    .text(edge.label);
            });

            drawNodeCard(svg, sim.focal, nodePositions.focal, true, sector, sim);
            sim.related.forEach(rel => {
                drawNodeCard(svg, rel, nodePositions[rel.id], false, sector, sim);
            });
        }

        function drawNodeCard(svg, node, pos, isFocal, sector, sim) {
            const isSelected = appState.selectedElementId === node.id;
            const eR = Math.round(node.energy);
            const cR = Math.round(node.cost);
            const gR = Math.round(node.co2);

            const badCount = [eR > 0, cR > 0, gR > 0].filter(Boolean).length;
            const accentColor = isFocal
                ? '#10b981'
                : (badCount >= 2 ? '#ef4444' : (badCount === 1 ? '#f59e0b' : '#10b981'));

            const metricColor = isFocal
                ? '#047857'
                : (badCount >= 2 ? '#dc2626' : (badCount === 1 ? '#b45309' : '#047857'));

            const g = svg.append('g')
                .attr('class', 'topology-node')
                .attr('transform', `translate(${pos.x}, ${pos.y})`)
                .on('click', () => {
                    appState.selectedElementId = node.id;
                    updateInspector(sim);
                    renderTopologyDiagram(sector, sim);
                });

            g.append('rect')
                .attr('class', 'node-card')
                .attr('width', pos.w)
                .attr('height', pos.h)
                .attr('rx', 10)
                .attr('fill', '#ffffff')
                .attr('stroke', isSelected ? '#18181b' : '#d4d4d8')
                .attr('stroke-width', isSelected ? 1.8 : 1);

            g.append('rect')
                .attr('x', 0)
                .attr('y', 10)
                .attr('width', 4)
                .attr('height', pos.h - 20)
                .attr('rx', 2)
                .attr('fill', accentColor);

            g.append('text')
                .attr('x', 15)
                .attr('y', 22)
                .attr('font-family', 'Inter, sans-serif')
                .attr('font-size', '10.5px')
                .attr('font-weight', '600')
                .attr('fill', '#71717a')
                .text(node.scope);

            g.append('text')
                .attr('x', 15)
                .attr('y', 42)
                .attr('font-family', 'Plus Jakarta Sans, Inter, sans-serif')
                .attr('font-size', isFocal ? '13.5px' : '12.5px')
                .attr('font-weight', '700')
                .attr('fill', '#09090b')
                .text(node.title.length > 29 ? `${node.title.slice(0, 28)}…` : node.title);

            if (isFocal) {
                const rows = [
                    { lbl: 'Енергия:', val: formatSigned(eR, 'kWh') },
                    { lbl: 'Разходи:', val: formatSigned(cR, '€') },
                    { lbl: 'Емисии:', val: formatSigned(gR, 'kg CO₂') }
                ];

                rows.forEach((r, i) => {
                    const yPos = 68 + i * 21;
                    g.append('text')
                        .attr('x', 15)
                        .attr('y', yPos)
                        .attr('font-family', 'Inter, sans-serif')
                        .attr('font-size', '11px')
                        .attr('fill', '#52525b')
                        .text(r.lbl);

                    g.append('text')
                        .attr('x', pos.w - 15)
                        .attr('y', yPos)
                        .attr('text-anchor', 'end')
                        .attr('font-family', 'JetBrains Mono, monospace')
                        .attr('font-size', '12px')
                        .attr('font-weight', '700')
                        .attr('fill', metricColor)
                        .text(r.val);
                });

                g.append('line')
                    .attr('x1', 15)
                    .attr('y1', 138)
                    .attr('x2', pos.w - 15)
                    .attr('y2', 138)
                    .attr('stroke', '#f4f4f5');

                g.append('text')
                    .attr('x', 15)
                    .attr('y', 158)
                    .attr('font-family', 'Inter, sans-serif')
                    .attr('font-size', '10.5px')
                    .attr('fill', '#71717a')
                    .text(node.footer.length > 36 ? `${node.footer.slice(0, 35)}…` : node.footer);
            } else {
                g.append('text')
                    .attr('x', 15)
                    .attr('y', 66)
                    .attr('font-family', 'JetBrains Mono, monospace')
                    .attr('font-size', '11.5px')
                    .attr('font-weight', '700')
                    .attr('fill', metricColor)
                    .text(`${formatSigned(eR, 'kWh')} · ${formatSigned(cR, '€')} · ${formatSigned(gR, 'kg')}`);

                const statusText = badCount === 0
                    ? '✓ Без прехвърляне (всички ≤ 0)'
                    : `✗ Прехвърлени ${badCount}/3 показателя`;

                g.append('text')
                    .attr('x', 15)
                    .attr('y', 85)
                    .attr('font-family', 'Inter, sans-serif')
                    .attr('font-size', '10.5px')
                    .attr('font-weight', '600')
                    .attr('fill', metricColor)
                    .text(statusText);

                g.append('text')
                    .attr('x', 15)
                    .attr('y', 101)
                    .attr('font-family', 'Inter, sans-serif')
                    .attr('font-size', '10px')
                    .attr('fill', '#71717a')
                    .text(node.footer.length > 36 ? `${node.footer.slice(0, 35)}…` : node.footer);
            }
        }

        function updateInspector(sim) {
            const tagEl = document.getElementById('inspector-tag');
            const titleEl = document.getElementById('inspector-title');
            const descEl = document.getElementById('inspector-desc');
            const formulaEl = document.getElementById('inspector-formula');
            if (!tagEl || !titleEl || !descEl || !formulaEl) return;

            const selectedEdge = sim.edges.find(e => e.id === appState.selectedElementId);
            if (selectedEdge) {
                tagEl.textContent = 'Поток';
                titleEl.textContent = selectedEdge.title;
                descEl.textContent = selectedEdge.desc;
                formulaEl.textContent = selectedEdge.formula;
                return;
            }

            const allNodes = [sim.focal, ...sim.related];
            const selectedNode = allNodes.find(n => n.id === appState.selectedElementId) || sim.edges[0];
            if (selectedNode && selectedNode.code) {
                tagEl.textContent = selectedNode.code;
                titleEl.textContent = selectedNode.title;
                descEl.textContent = `${selectedNode.footer}. Енергия: ${formatSigned(Math.round(selectedNode.energy), 'kWh')}, Разходи: ${formatSigned(Math.round(selectedNode.cost), '€')}, Емисии: ${formatSigned(Math.round(selectedNode.co2), 'kg CO₂')}.`;
                formulaEl.textContent = selectedNode.formula || `ΔE=${formatSigned(Math.round(selectedNode.energy), 'kWh')} | ΔC=${formatSigned(Math.round(selectedNode.cost), '€')} | ΔCO₂=${formatSigned(Math.round(selectedNode.co2), 'kg')}`;
            }
        }

        function renderImpactBarChart(sim) {
            const container = document.getElementById('impact-bar-container');
            const localValEl = document.getElementById('chart-local-val');
            const shiftedValEl = document.getElementById('chart-shifted-val');

            const metricMap = {
                energy: { key: 'energy', unit: 'kWh', local: Math.round(sim.focal.energy), neighbors: sim.neighborsEnergy },
                cost: { key: 'cost', unit: '€', local: Math.round(sim.focal.cost), neighbors: sim.neighborsCost },
                co2: { key: 'co2', unit: 'kg', local: Math.round(sim.focal.co2), neighbors: sim.neighborsCo2 }
            };
            const activeM = metricMap[appState.barMetric] || metricMap.energy;

            if (localValEl) {
                localValEl.textContent = formatSigned(activeM.local, activeM.unit);
                localValEl.className = `font-mono-num font-semibold ${activeM.local <= 0 ? 'text-emerald-700' : 'text-red-600'}`;
            }
            if (shiftedValEl) {
                shiftedValEl.textContent = formatSigned(activeM.neighbors, activeM.unit);
                shiftedValEl.className = `font-mono-num font-semibold ${activeM.neighbors <= 0 ? 'text-emerald-700' : 'text-red-600'}`;
            }

            if (!container) return;
            container.innerHTML = '';

            const items = [sim.focal, ...sim.related].map(item => ({
                label: item.title.length > 22 ? `${item.title.slice(0, 21)}…` : item.title,
                value: Math.round(item[activeM.key])
            }));

            const width = container.clientWidth || 500;
            const height = 220;
            const margin = { top: 14, right: 62, bottom: 24, left: 165 };
            const innerW = Math.max(150, width - margin.left - margin.right);
            const innerH = height - margin.top - margin.bottom;

            const maxAbs = Math.max(110, d3.max(items, d => Math.abs(d.value)) * 1.18);

            const svg = d3.select(container)
                .append('svg')
                .attr('viewBox', `0 0 ${width} ${height}`)
                .attr('class', 'w-full h-auto block');

            const g = svg.append('g')
                .attr('transform', `translate(${margin.left}, ${margin.top})`);

            const x = d3.scaleLinear().domain([-maxAbs, maxAbs]).range([0, innerW]);
            const y = d3.scaleBand().domain(items.map(d => d.label)).range([0, innerH]).padding(0.36);

            g.append('line')
                .attr('x1', x(0))
                .attr('x2', x(0))
                .attr('y1', 0)
                .attr('y2', innerH)
                .attr('stroke', '#a1a1aa')
                .attr('stroke-width', 1);

            g.selectAll('.bar-label')
                .data(items)
                .enter()
                .append('text')
                .attr('x', -10)
                .attr('y', d => y(d.label) + y.bandwidth() / 2 + 4)
                .attr('text-anchor', 'end')
                .attr('font-family', 'Inter, sans-serif')
                .attr('font-size', '11px')
                .attr('font-weight', (d, i) => i === 0 ? '600' : '400')
                .attr('fill', (d, i) => i === 0 ? '#09090b' : '#52525b')
                .text(d => d.label);

            g.selectAll('.impact-bar')
                .data(items)
                .enter()
                .append('rect')
                .attr('x', d => d.value >= 0 ? x(0) : x(d.value))
                .attr('y', d => y(d.label))
                .attr('width', d => Math.max(2, Math.abs(x(d.value) - x(0))))
                .attr('height', y.bandwidth())
                .attr('rx', 4)
                .attr('fill', d => d.value > 0 ? '#ef4444' : (d.value < 0 ? '#10b981' : '#a1a1aa'));

            g.selectAll('.bar-val')
                .data(items)
                .enter()
                .append('text')
                .attr('x', d => d.value >= 0 ? x(d.value) + 6 : x(d.value) - 6)
                .attr('y', d => y(d.label) + y.bandwidth() / 2 + 4)
                .attr('text-anchor', d => d.value >= 0 ? 'start' : 'end')
                .attr('font-family', 'JetBrains Mono, monospace')
                .attr('font-size', '10.5px')
                .attr('font-weight', '600')
                .attr('fill', d => d.value > 0 ? '#dc2626' : (d.value < 0 ? '#047857' : '#52525b'))
                .text(d => formatSigned(d.value, activeM.unit));
        }

        function renderHourlyChart(sector, sim) {
            const container = document.getElementById('hourly-chart-container');
            const titleEl = document.getElementById('hourly-chart-title');
            const peakEl = document.getElementById('peak-load-val');
            const coordEl = document.getElementById('coord-efficiency-val');

            if (titleEl) titleEl.textContent = `24-часов товаров профил — ${sector.shortName}`;
            if (!container) return;
            container.innerHTML = '';

            const series = sector.hourly(appState.params);
            const peakLoad = d3.max(series, d => d.load) || 0;

            if (peakEl) peakEl.textContent = `${peakLoad} kW`;
            if (coordEl) {
                const isOk = sim.allClean;
                coordEl.textContent = isOk ? 'Синхронизиран без трансфер' : 'Скрито прехвърляне';
                coordEl.className = isOk ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold';
            }

            const width = container.clientWidth || 500;
            const height = 220;
            const margin = { top: 14, right: 18, bottom: 26, left: 42 };
            const innerW = Math.max(180, width - margin.left - margin.right);
            const innerH = height - margin.top - margin.bottom;

            const svg = d3.select(container)
                .append('svg')
                .attr('viewBox', `0 0 ${width} ${height}`)
                .attr('class', 'w-full h-auto block');

            const g = svg.append('g')
                .attr('transform', `translate(${margin.left}, ${margin.top})`);

            const x = d3.scaleLinear().domain([0, 23]).range([0, innerW]);
            const y = d3.scaleLinear().domain([0, Math.max(120, peakLoad * 1.15)]).range([innerH, 0]);

            series.forEach(d => {
                if (d.tariff >= 85) {
                    const slotW = innerW / 23;
                    g.append('rect')
                        .attr('x', Math.max(0, x(d.hour) - slotW / 2))
                        .attr('y', 0)
                        .attr('width', slotW)
                        .attr('height', innerH)
                        .attr('fill', '#fef3c7')
                        .attr('opacity', 0.65);
                }
            });

            g.append('g')
                .call(d3.axisLeft(y).ticks(4).tickSize(-innerW).tickFormat(d => `${d}`))
                .call(ax => ax.select('.domain').remove())
                .call(ax => ax.selectAll('line').attr('stroke', '#f4f4f5'))
                .call(ax => ax.selectAll('text').attr('font-family', 'JetBrains Mono, monospace').attr('font-size', '10px').attr('fill', '#71717a'));

            g.append('g')
                .attr('transform', `translate(0, ${innerH})`)
                .call(d3.axisBottom(x).tickValues([0, 4, 8, 12, 16, 20, 23]).tickFormat(d => `${String(d).padStart(2, '0')}:00`))
                .call(ax => ax.select('.domain').attr('stroke', '#e4e4e7'))
                .call(ax => ax.selectAll('line').remove())
                .call(ax => ax.selectAll('text').attr('font-family', 'JetBrains Mono, monospace').attr('font-size', '10px').attr('fill', '#71717a'));

            const area = d3.area()
                .x(d => x(d.hour))
                .y0(innerH)
                .y1(d => y(d.load))
                .curve(d3.curveMonotoneX);

            const line = d3.line()
                .x(d => x(d.hour))
                .y(d => y(d.load))
                .curve(d3.curveMonotoneX);

            g.append('path')
                .datum(series)
                .attr('fill', '#18181b')
                .attr('fill-opacity', 0.06)
                .attr('d', area);

            g.append('path')
                .datum(series)
                .attr('fill', 'none')
                .attr('stroke', '#18181b')
                .attr('stroke-width', 2)
                .attr('d', line);

            const focusLine = g.append('line')
                .attr('y1', 0)
                .attr('y2', innerH)
                .attr('stroke', '#71717a')
                .attr('stroke-dasharray', '3,3')
                .style('opacity', 0);

            const focusDot = g.append('circle')
                .attr('r', 4)
                .attr('fill', '#18181b')
                .attr('stroke', '#ffffff')
                .attr('stroke-width', 2)
                .style('opacity', 0);

            const tooltip = d3.select(container)
                .append('div')
                .attr('class', 'pointer-events-none absolute top-2 right-3 bg-zinc-900 text-white text-[11px] font-code px-2.5 py-1 rounded shadow-sm opacity-0 transition-opacity');

            g.append('rect')
                .attr('width', innerW)
                .attr('height', innerH)
                .attr('fill', 'transparent')
                .on('mousemove', function(event) {
                    const [mx] = d3.pointer(event);
                    const hour = Math.max(0, Math.min(23, Math.round(x.invert(mx))));
                    const pt = series[hour];
                    if (!pt) return;
                    focusLine.attr('x1', x(pt.hour)).attr('x2', x(pt.hour)).style('opacity', 1);
                    focusDot.attr('cx', x(pt.hour)).attr('cy', y(pt.load)).style('opacity', 1);
                    tooltip
                        .style('opacity', 1)
                        .text(`${String(pt.hour).padStart(2, '0')}:00 ч. · ${pt.load} kW · Тарифа ${pt.tariff}`);
                })
                .on('mouseleave', () => {
                    focusLine.style('opacity', 0);
                    focusDot.style('opacity', 0);
                    tooltip.style('opacity', 0);
                });
        }

        function renderMetricsTable(sim) {
            const tbody = document.getElementById('metrics-table-body');
            if (!tbody) return;

            const allNodes = [sim.focal, ...sim.related];

            const rowsHtml = allNodes.map((n, idx) => {
                const e = Math.round(n.energy);
                const c = Math.round(n.cost);
                const g = Math.round(n.co2);
                const isFocal = idx === 0;
                const badCount = [e > 0, c > 0, g > 0].filter(Boolean).length;

                let badgeHtml = '';
                if (isFocal) {
                    badgeHtml = '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-zinc-900 text-white">Целеви сектор</span>';
                } else if (badCount === 0) {
                    badgeHtml = '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-emerald-50 text-emerald-700">✓ Не е прехвърлено</span>';
                } else {
                    badgeHtml = `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-medium bg-red-50 text-red-700">✗ Прехвърлени ${badCount}/3</span>`;
                }

                const valClass = (v) => v > 0 ? 'text-red-600 font-semibold' : (v < 0 ? 'text-emerald-700 font-semibold' : 'text-zinc-700');

                return `
                    <tr class="hover:bg-zinc-50/70 transition">
                        <td class="py-3 px-5 font-sans">
                            <span class="${isFocal ? 'font-semibold text-zinc-950' : 'text-zinc-700'}">${n.title}</span>
                        </td>
                        <td class="py-3 px-4 font-sans text-xs text-zinc-500">${n.scope}</td>
                        <td class="py-3 px-4 text-right ${valClass(e)}">${formatSigned(e, 'kWh')}</td>
                        <td class="py-3 px-4 text-right ${valClass(c)}">${formatSigned(c, '€')}</td>
                        <td class="py-3 px-4 text-right ${valClass(g)}">${formatSigned(g, 'kg')}</td>
                        <td class="py-3 px-5 text-right">${badgeHtml}</td>
                    </tr>
                `;
            }).join('');

            const neighborsBadge = sim.allClean
                ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-emerald-100 text-emerald-800">✓ Без прехвърляне</span>'
                : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold bg-red-100 text-red-800">✗ Прехвърляне</span>';

            const neighborsRow = `
                <tr class="bg-zinc-50/90 font-semibold border-t border-zinc-200">
                    <td class="py-3 px-5 font-sans text-zinc-900">Сума съседни сектори (Проверка за трансфер)</td>
                    <td class="py-3 px-4 font-sans text-xs text-zinc-500">Контролен ред</td>
                    <td class="py-3 px-4 text-right ${sim.neighborsEnergy <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.neighborsEnergy, 'kWh')}</td>
                    <td class="py-3 px-4 text-right ${sim.neighborsCost <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.neighborsCost, '€')}</td>
                    <td class="py-3 px-4 text-right ${sim.neighborsCo2 <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.neighborsCo2, 'kg')}</td>
                    <td class="py-3 px-5 text-right">${neighborsBadge}</td>
                </tr>
            `;

            const totalRow = `
                <tr class="bg-zinc-100/70 font-bold border-t border-zinc-200">
                    <td class="py-3.5 px-5 font-sans text-zinc-950">Общ системен баланс (Целеви + Съседни)</td>
                    <td class="py-3.5 px-4 font-sans text-xs text-zinc-500">Всички звена</td>
                    <td class="py-3.5 px-4 text-right ${sim.totalEnergy <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.totalEnergy, 'kWh')}</td>
                    <td class="py-3.5 px-4 text-right ${sim.totalCost <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.totalCost, '€')}</td>
                    <td class="py-3.5 px-4 text-right ${sim.totalCo2 <= 0 ? 'text-emerald-700' : 'text-red-600'}">${formatSigned(sim.totalCo2, 'kg')}</td>
                    <td class="py-3.5 px-5 text-right font-sans text-xs text-zinc-600">Нетен ефект</td>
                </tr>
            `;

            tbody.innerHTML = rowsHtml + neighborsRow + totalRow;
        }

        function renderPresetsView(config) {
            const {
                filterBarId,
                gridId,
                paginationId,
                filterKey,
                pageKey,
                prevBtnId,
                nextBtnId
            } = config;

            const filterBar = document.getElementById(filterBarId);
            const grid = document.getElementById(gridId);
            const paginationEl = document.getElementById(paginationId);
            if (!filterBar || !grid || !paginationEl) return;

            const filterOptions = [
                { id: 'all', label: `Всички (${PRESETS.length})` },
                ...Object.values(SECTORS).map(s => ({ id: s.id, label: s.shortName }))
            ];

            filterBar.innerHTML = filterOptions.map(opt => {
                const isSelected = appState[filterKey] === opt.id;
                const cls = isSelected
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400 hover:text-zinc-900';
                return `
                    <button type="button" data-filter="${opt.id}" class="preset-filter-btn px-2.5 py-1 rounded-md border text-xs font-medium transition ${cls}">
                        ${opt.label}
                    </button>
                `;
            }).join('');

            filterBar.querySelectorAll('.preset-filter-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    appState[filterKey] = btn.dataset.filter;
                    appState[pageKey] = 1;
                    renderPresetsView(config);
                });
            });

            const allFilteredSectors = appState[filterKey] === 'all'
                ? Object.values(SECTORS)
                : [SECTORS[appState[filterKey]]].filter(Boolean);

            const totalSectors = allFilteredSectors.length;
            const totalPresets = allFilteredSectors.reduce(
                (acc, sec) => acc + PRESETS.filter(p => p.sectorId === sec.id).length,
                0
            );
            const totalPages = Math.max(1, Math.ceil(totalSectors / appState.presetPageSize));
            appState[pageKey] = Math.max(1, Math.min(appState[pageKey], totalPages));

            const startIdx = (appState[pageKey] - 1) * appState.presetPageSize;
            const sectorsToRender = allFilteredSectors.slice(startIdx, startIdx + appState.presetPageSize);
            const shownPresets = sectorsToRender.reduce(
                (acc, sec) => acc + PRESETS.filter(p => p.sectorId === sec.id).length,
                0
            );

            grid.innerHTML = sectorsToRender.map(sec => {
                const sectorPresets = PRESETS.filter(p => p.sectorId === sec.id);

                const cardsHtml = sectorPresets.map(preset => {
                    const sim = evaluateSector(sec, preset.params);
                    const isActive = appState.activePresetId === preset.id;
                    const isDanger = preset.statusType === 'danger';

                    const cardBorder = isActive
                        ? 'border-zinc-900 ring-1 ring-zinc-900 bg-zinc-50/70'
                        : 'border-zinc-200 hover:border-zinc-400 bg-white';

                    const dotColor = isDanger ? 'bg-red-500' : 'bg-emerald-500';
                    const badgeText = isDanger ? 'text-red-700 bg-red-50' : 'text-emerald-700 bg-emerald-50';
                    const neighborsColor = sim.allClean ? 'text-emerald-700' : 'text-red-600';

                    return `
                        <article data-preset="${preset.id}"
                            class="preset-card cursor-pointer rounded-xl border p-4 transition flex flex-col justify-between space-y-3.5 ${cardBorder}">
                            <div class="space-y-2">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="text-[11px] font-code font-medium text-zinc-400">
                                        Целеви: -${preset.params.energyCut}% E · -${preset.params.costCut}% € · -${preset.params.co2Cut}% CO₂
                                    </span>
                                    <span class="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0 ${badgeText}">
                                        <span class="w-1.5 h-1.5 rounded-full ${dotColor}"></span>
                                        ${preset.badge}
                                    </span>
                                </div>

                                <h4 class="text-sm font-bold text-zinc-950 leading-snug">
                                    ${preset.title}
                                </h4>

                                <p class="text-xs text-zinc-600 leading-relaxed">
                                    ${preset.summary}
                                </p>
                            </div>

                            <div class="space-y-2.5 pt-2.5 border-t border-zinc-100">
                                <div class="flex items-center justify-between text-xs bg-zinc-50 px-2.5 py-1.5 rounded-md border border-zinc-200/70">
                                    <span class="text-zinc-500">Съседни сектори:</span>
                                    <span class="font-code font-semibold ${neighborsColor}">
                                        ${formatSigned(sim.neighborsEnergy, 'kWh')} · ${formatSigned(sim.neighborsCost, '€')} · ${formatSigned(sim.neighborsCo2, 'kg')}
                                    </span>
                                </div>

                                <div class="flex flex-wrap gap-1">
                                    ${preset.tags.map(t => `<span class="text-[10px] font-code px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">${t}</span>`).join('')}
                                </div>

                                <div class="flex items-center justify-between text-xs font-medium pt-0.5 ${isActive ? 'text-zinc-950 font-semibold' : 'text-zinc-600'}">
                                    <span>${isActive ? 'Активен сценарий' : 'Зареди конфигурация'}</span>
                                    <span>→</span>
                                </div>
                            </div>
                        </article>
                    `;
                }).join('');

                return `
                    <div class="space-y-3">
                        <div class="flex items-center justify-between gap-2 bg-zinc-50/80 border border-zinc-200/80 rounded-lg px-3.5 py-2">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="text-[11px] font-medium px-2 py-0.5 rounded bg-zinc-900 text-white shrink-0">
                                    ${sec.categoryLabel}
                                </span>
                                <h3 class="text-xs sm:text-sm font-bold text-zinc-900 truncate">
                                    ${sec.fullName}
                                </h3>
                            </div>
                            <span class="text-[11px] text-zinc-400 shrink-0">${sectorPresets.length} сценария</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            ${cardsHtml}
                        </div>
                    </div>
                `;
            }).join('');

            grid.querySelectorAll('.preset-card').forEach(card => {
                card.addEventListener('click', () => {
                    applyPreset(card.dataset.preset, true);
                });
            });

            const pageNumbersHtml = Array.from({ length: totalPages }, (_, idx) => {
                const pageNum = idx + 1;
                const isCurrent = pageNum === appState[pageKey];
                const btnCls = isCurrent
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950';
                return `
                    <button
                        type="button"
                        data-page="${pageNum}"
                        ${isCurrent ? 'aria-current="page"' : ''}
                        class="preset-page-num w-8 h-8 rounded-md border font-code text-xs font-medium transition ${btnCls}"
                    >
                        ${pageNum}
                    </button>
                `;
            }).join('');

            paginationEl.innerHTML = `
                <div class="text-xs text-zinc-500 font-mono-num">
                    Показани <strong class="text-zinc-900 font-semibold">${shownPresets}</strong> от <strong class="text-zinc-900 font-semibold">${totalPresets}</strong> сценария
                    <span class="text-zinc-400 ml-1">(Страница ${appState[pageKey]} от ${totalPages})</span>
                </div>

                <div class="flex items-center gap-1.5">
                    <button
                        type="button"
                        id="${prevBtnId}"
                        ${appState[pageKey] <= 1 ? 'disabled' : ''}
                        class="px-3 h-8 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 disabled:opacity-40 disabled:pointer-events-none transition"
                    >
                        ← Предишна
                    </button>

                    <div class="flex items-center gap-1">
                        ${pageNumbersHtml}
                    </div>

                    <button
                        type="button"
                        id="${nextBtnId}"
                        ${appState[pageKey] >= totalPages ? 'disabled' : ''}
                        class="px-3 h-8 rounded-md border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 disabled:opacity-40 disabled:pointer-events-none transition"
                    >
                        Следваща →
                    </button>
                </div>
            `;

            const prevBtn = document.getElementById(prevBtnId);
            const nextBtn = document.getElementById(nextBtnId);

            if (prevBtn) {
                prevBtn.addEventListener('click', () => {
                    if (appState[pageKey] > 1) {
                        appState[pageKey] -= 1;
                        renderPresetsView(config);
                    }
                });
            }

            if (nextBtn) {
                nextBtn.addEventListener('click', () => {
                    if (appState[pageKey] < totalPages) {
                        appState[pageKey] += 1;
                        renderPresetsView(config);
                    }
                });
            }

            paginationEl.querySelectorAll('.preset-page-num').forEach(btn => {
                btn.addEventListener('click', () => {
                    appState[pageKey] = Number(btn.dataset.page);
                    renderPresetsView(config);
                });
            });
        }

        function renderPresetsSection() {
            renderPresetsView({
                filterBarId: 'preset-filter-bar',
                gridId: 'presets-grid',
                paginationId: 'presets-pagination',
                filterKey: 'presetFilter',
                pageKey: 'presetPage',
                prevBtnId: 'btn-preset-prev',
                nextBtnId: 'btn-preset-next'
            });
        }

        function renderCatalogPresetsSection() {
            renderPresetsView({
                filterBarId: 'catalog-preset-filter-bar',
                gridId: 'catalog-presets-grid',
                paginationId: 'catalog-presets-pagination',
                filterKey: 'catalogPresetFilter',
                pageKey: 'catalogPresetPage',
                prevBtnId: 'btn-catalog-preset-prev',
                nextBtnId: 'btn-catalog-preset-next'
            });
        }

        function formatSigned(val, unit) {
            const sign = val > 0 ? '+' : '';
            return `${sign}${val} ${unit}`;
        }

        window.addEventListener('DOMContentLoaded', () => {
            const brandBtn = document.getElementById('btn-brand-home');
            const backBtn = document.getElementById('btn-back-catalog');
            const breadcrumbSectorsBtn = document.getElementById('btn-breadcrumb-sectors');
            const switchSectorBtn = document.getElementById('btn-header-switch-sector');
            const scrollPresetsBtn = document.getElementById('nav-scroll-presets');
            const searchInput = document.getElementById('catalog-search-input');
            const resetBtn = document.getElementById('btn-reset');
            const toggleAnnualBtn = document.getElementById('btn-toggle-annual-modal');
            const closeAnnualBtn = document.getElementById('btn-close-annual-panel');
            const metricBtns = document.querySelectorAll('.bar-metric-btn');

            if (brandBtn) {
                brandBtn.addEventListener('click', () => openCatalogPage(true));
            }
            if (backBtn) {
                backBtn.addEventListener('click', () => openCatalogPage(true));
            }
            if (breadcrumbSectorsBtn) {
                breadcrumbSectorsBtn.addEventListener('click', () => openCatalogPage(true));
            }
            if (switchSectorBtn) {
                switchSectorBtn.addEventListener('click', () => openCatalogPage(true));
            }
            if (scrollPresetsBtn) {
                scrollPresetsBtn.addEventListener('click', () => {
                    const presetsSection = document.getElementById('catalog-presets-section');
                    if (presetsSection) {
                        presetsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });
            }
            if (searchInput) {
                searchInput.addEventListener('input', (e) => {
                    appState.catalogSearch = e.target.value;
                    renderCatalogPage();
                });
            }

            // Бутон за отваряне/затваряне на панела за 1-годишна и месечна разлика по 3-те критерия
            if (toggleAnnualBtn) {
                toggleAnnualBtn.addEventListener('click', () => toggleAnnualMonthlyPanel());
            }
            if (closeAnnualBtn) {
                closeAnnualBtn.addEventListener('click', () => toggleAnnualMonthlyPanel(false));
            }

            // Превключватели в панела за 1 година / По месеци
            document.querySelectorAll('.am-horizon-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    appState.timeHorizon = btn.dataset.horizon;
                    renderAnnualMonthlySection();
                });
            });

            // Превключватели на критерий в 12-месечната графика
            document.querySelectorAll('.am-metric-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    appState.amMetric = btn.dataset.amMetric;
                    renderAnnualMonthlySection();
                });
            });

            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    const sector = SECTORS[appState.currentSectorId];
                    if (!sector) return;
                    appState.params = { ...sector.defaultParams };
                    appState.activePresetId = null;
                    renderControlsPanel();
                    updateSimulation();
                    renderPresetsSection();
                });
            }

            metricBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    appState.barMetric = btn.dataset.metric;
                    metricBtns.forEach(b => {
                        const active = b.dataset.metric === appState.barMetric;
                        b.className = active
                            ? 'bar-metric-btn px-2 py-1 rounded-md text-[11px] font-medium bg-zinc-900 text-white transition'
                            : 'bar-metric-btn px-2 py-1 rounded-md text-[11px] font-medium text-zinc-600 hover:text-zinc-900 transition';
                    });
                    updateSimulation();
                });
            });

            window.addEventListener('resize', () => {
                if (appState.currentView === 'workspace') {
                    updateSimulation();
                }
            });

            openCatalogPage(false);
        });
    