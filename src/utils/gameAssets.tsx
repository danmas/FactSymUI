import React from 'react';
import isoBenchImg from '../assets/images/iso_bench_fitter_1796660379722.jpg';
import isoCncImg from '../assets/images/iso_cnc_lathe_1796660381905.jpg';
import isoDirectorOfficeImg from '../assets/images/iso_director_office_1796660687342.jpg';
import isoFurnaceLvl1Img from '../assets/images/iso_furnace_lvl1_1796669803215.jpg';
import isoFurnaceLvl2Img from '../assets/images/iso_furnace_lvl2_1796669797251.jpg';
import isoFurnaceLvl4Img from '../assets/images/iso_furnace_lvl4_1796710288884.jpg';
import isoFurnaceLvl5Img from '../assets/images/iso_furnace_lvl5_1796710296866.jpg';
import isoFurnaceImg from '../assets/images/iso_heat_furnace_1796660382589.jpg';
import isoLatheLvl1Img from '../assets/images/iso_lathe_lvl1_1796669796670.jpg';
import isoLatheLvl2Img from '../assets/images/iso_lathe_lvl2_1796669786710.jpg';
import isoLatheLvl4Img from '../assets/images/iso_lathe_lvl4_1796710284325.jpg';
import isoLatheLvl5Img from '../assets/images/iso_lathe_lvl5_1796710286525.jpg';
import isoMillLvl1Img from '../assets/images/iso_mill_lvl1_1796669788805.jpg';
import isoMillLvl2Img from '../assets/images/iso_mill_lvl2_1796669799828.jpg';
import isoMillLvl4Img from '../assets/images/iso_mill_lvl4_1796710287823.jpg';
import isoMillLvl5Img from '../assets/images/iso_mill_lvl5_1796710288970.jpg';
import isoMillImg from '../assets/images/iso_mill_machine_1796660382029.jpg';
import isoQcImg from '../assets/images/iso_qc_inspector_1796660381879.jpg';
import isoWarehouseImg from '../assets/images/iso_warehouse_fg_1796660396018.jpg';
import type { AreaSnapshot } from '../engine/replayEngine';
import type { OfficeState } from '../types/sim';

export type MachineTier = 1 | 2 | 3 | 4 | 5;
export type MachineLineId = 'lathe' | 'mill' | 'furnace';

export const ALL_MACHINE_TIERS: MachineTier[] = [1, 2, 3, 4, 5];

export interface MachineTierPreviewMap {
  lathe: MachineTier;
  mill: MachineTier;
  furnace: MachineTier;
}

export const DEFAULT_MACHINE_TIERS: MachineTierPreviewMap = {
  lathe: 3,
  mill: 3,
  furnace: 3,
};

export interface MachineTierAsset {
  lineId: MachineLineId;
  tier: MachineTier;
  name: string;
  tierLabel: string;
  eraLabel: string;
  description: string;
  humorNote: string;
  image: string;
  fileName: string;
}

export interface MachineTierLine {
  lineId: MachineLineId;
  areaId: string;
  title: string;
  subtitle: string;
  tiers: MachineTierAsset[];
}

export const MACHINE_TIER_CATALOG: MachineTierLine[] = [
  {
    lineId: 'lathe',
    areaId: 'area-cnc-turn',
    title: 'Токарный участок',
    subtitle: 'Эволюция от ременного ручного станка до квантово-лазерной левитации',
    tiers: [
      {
        lineId: 'lathe',
        tier: 1,
        name: 'Токарный «Мастер-1»',
        tierLabel: 'Уровень 1 · Базовый',
        eraLabel: 'Ременной ручной привод',
        description:
          'Чугунный трудяга на деревянном верстаке, маховички вручную, маслёнка всегда под рукой.',
        humorNote: 'Токарь крутит штурвал с душой и иногда разговаривает с ремнём.',
        image: isoLatheLvl1Img,
        fileName: 'iso_lathe_lvl1_1796669796670.jpg',
      },
      {
        lineId: 'lathe',
        tier: 2,
        name: 'Полуавтомат «Токарь-2М»',
        tierLabel: 'Уровень 2 · Цеховой',
        eraLabel: 'Защитный кожух и УЦИ',
        description:
          'Крепкий цеховой станок с экраном координат, оранжевым кожухом патрона и поддоном стружки.',
        humorNote: 'Уже не брызгает маслом в директора, а стружка завивается кудряшками.',
        image: isoLatheLvl2Img,
        fileName: 'iso_lathe_lvl2_1796669786710.jpg',
      },
      {
        lineId: 'lathe',
        tier: 3,
        name: 'ЧПУ Центр «Токарь-Про»',
        tierLabel: 'Уровень 3 · Флагман',
        eraLabel: 'Закрытый высокоскоростной ЧПУ',
        description:
          'Современный высокопроизводительный токарный центр с автоматическим циклом и герметичной кабиной.',
        humorNote: 'Стружка летит веером, а оператор только важно поправляет очки.',
        image: isoCncImg,
        fileName: 'iso_cnc_lathe_1796660381905.jpg',
      },
      {
        lineId: 'lathe',
        tier: 4,
        name: 'Робоячейка «КиберТокарь-4»',
        tierLabel: 'Уровень 4 · Суперсовременный',
        eraLabel: 'Автоподача + роборука',
        description:
          'Белоснежный роботизированный комплекс с панорамным стеклом, автоподатчиком прутков и шустрой оранжевой роборукой.',
        humorNote: 'Обеденный перерыв отменён — роборука не пьёт чай и не курит у ворот.',
        image: isoLatheLvl4Img,
        fileName: 'iso_lathe_lvl4_1796710284325.jpg',
      },
      {
        lineId: 'lathe',
        tier: 5,
        name: 'Лазер-токарка «Люмен-5»',
        tierLabel: 'Уровень 5 · Футуристический',
        eraLabel: 'Магнитная левитация и лазеры',
        description:
          'Вал парит в магнитном поле, а перекрёстные лучи точат его без единой стружки под присмотром голограммы и дрончика.',
        humorNote: 'Стружки нет вообще — уборщица ушла в отпуск на полгода.',
        image: isoLatheLvl5Img,
        fileName: 'iso_lathe_lvl5_1796710286525.jpg',
      },
    ],
  },
  {
    lineId: 'mill',
    areaId: 'area-mill',
    title: 'Фрезерный участок',
    subtitle: 'От классической вертикальной фрезы со штурвалами до голографического фаб-купола',
    tiers: [
      {
        lineId: 'mill',
        tier: 1,
        name: 'Фрезер «Кустарь-1»',
        tierLabel: 'Уровень 1 · Базовый',
        eraLabel: 'Ручная подача по 3 осям',
        description:
          'Компактный чугунный вертикальный фрезер, тиски, коробочка фрез и деревянная щётка-смётка.',
        humorNote: 'Главный датчик точности — прищур мастера и кисточка для стружки.',
        image: isoMillLvl1Img,
        fileName: 'iso_mill_lvl1_1796669788805.jpg',
      },
      {
        lineId: 'mill',
        tier: 2,
        name: 'Фрезер «Контур-2»',
        tierLabel: 'Уровень 2 · Цеховой',
        eraLabel: 'Экран УЦИ и подача СОЖ',
        description:
          'Уверенный промышленный фрезер с прозрачным защитным экраном, гибкой лампой и трубкой СОЖ.',
        humorNote: 'Ловит микроны и аккуратно складывает шестерёнки на деревянный поднос.',
        image: isoMillLvl2Img,
        fileName: 'iso_mill_lvl2_1796669799828.jpg',
      },
      {
        lineId: 'mill',
        tier: 3,
        name: 'ЧПУ Фрезер «Профи-3»',
        tierLabel: 'Уровень 3 · Флагман',
        eraLabel: 'Многоосевой обрабатывающий центр',
        description:
          'Высококлассный фрезерный комплекс с быстрой сменой инструмента и точнейшим позиционированием.',
        humorNote: 'Вырезает пазы так ровно, что ОТК аж грустит — придраться не к чему.',
        image: isoMillImg,
        fileName: 'iso_mill_machine_1796660382029.jpg',
      },
      {
        lineId: 'mill',
        tier: 4,
        name: '5-осевой «АвтоФреза-4»',
        tierLabel: 'Уровень 4 · Суперсовременный',
        eraLabel: 'Палетный сменщик + робот',
        description:
          'Ультрасовременный 5-осевой центр с подъёмным стеклянным колпаком, сменными столами и белым роботом-манипулятором.',
        humorNote: 'Точит корпуса с пяти сторон сразу — даже щёточка рядом скучает без дела.',
        image: isoMillLvl4Img,
        fileName: 'iso_mill_lvl4_1796710287823.jpg',
      },
      {
        lineId: 'mill',
        tier: 5,
        name: 'Фаб-купол «Сфера-5»',
        tierLabel: 'Уровень 5 · Футуристический',
        eraLabel: '4-лучевой голографический синтез',
        description:
          'Геодезический купол с четырьмя энергетическими манипуляторами и парящим голокубом чертежа в реальном времени.',
        humorNote: 'Инженер просто любуется голограммой — деталь сама принимает нужную форму.',
        image: isoMillLvl5Img,
        fileName: 'iso_mill_lvl5_1796710288970.jpg',
      },
    ],
  },
  {
    lineId: 'furnace',
    areaId: 'area-heat',
    title: 'Термообработка (Печь)',
    subtitle: 'От уютного кирпичного горна до карманного плазменного мини-солнца',
    tiers: [
      {
        lineId: 'furnace',
        tier: 1,
        name: 'Горн «Уголёк-1»',
        tierLabel: 'Уровень 1 · Базовый',
        eraLabel: 'Кирпичный очаг и муфель',
        description:
          'Небольшой кирпичный горн с железной трубой, мини-муфельной печкой на столике, щипцами и наковальней.',
        humorNote: 'Калит сталь душевно, а заодно идеально сушит варежки зимой.',
        image: isoFurnaceLvl1Img,
        fileName: 'iso_furnace_lvl1_1796669803215.jpg',
      },
      {
        lineId: 'furnace',
        tier: 2,
        name: 'Электропечь «Жар-2»',
        tierLabel: 'Уровень 2 · Цеховой',
        eraLabel: 'Камерная печь с тележкой',
        description:
          'Клёпаная стальная электропечь с латунным термометром, пультом и откатной тележкой под горячие валы.',
        humorNote: 'Термист катает светящиеся заготовки, как шеф-повар горячие багеты.',
        image: isoFurnaceLvl2Img,
        fileName: 'iso_furnace_lvl2_1796669797251.jpg',
      },
      {
        lineId: 'furnace',
        tier: 3,
        name: 'Печь «Термо-Макс 3»',
        tierLabel: 'Уровень 3 · Флагман',
        eraLabel: 'Промышленная садка до 8 шт.',
        description:
          'Мощная промышленная печь термообработки для полной садки с равномерным прогревом на 1440 минут.',
        humorNote: 'Настоящая сауна для стали — вмещает целую партию за один заход.',
        image: isoFurnaceImg,
        fileName: 'iso_heat_furnace_1796660382589.jpg',
      },
      {
        lineId: 'furnace',
        tier: 4,
        name: 'Индукция «Индуктрон-4»',
        tierLabel: 'Уровень 4 · Суперсовременный',
        eraLabel: 'Вакуумная индукция + шаттл',
        description:
          'Титановая вакуумная цилиндр-печь с медными индукционными витками, рельсовым шаттлом и роботизированной загрузкой.',
        humorNote: 'Греет металл изнутри без дыма — датчики пожарной сигнализации наконец выдохнули.',
        image: isoFurnaceLvl4Img,
        fileName: 'iso_furnace_lvl4_1796710288884.jpg',
      },
      {
        lineId: 'furnace',
        tier: 5,
        name: 'Плазма-ядро «Гелиос-5»',
        tierLabel: 'Уровень 5 · Футуристический',
        eraLabel: 'Магнитное плазменное мини-солнце',
        description:
          'Золотые кольца магнитного удержания с миниатюрной звездой внутри — заготовки закаливаются прямо на орбите ядра.',
        humorNote: 'Загорать рядом с печкой запрещено техникой безопасности (но очень хочется).',
        image: isoFurnaceLvl5Img,
        fileName: 'iso_furnace_lvl5_1796710296866.jpg',
      },
    ],
  },
];

export const EXTRA_WORKSHOP_MINIATURES = [
  {
    id: 'bench',
    title: 'Слесарный участок',
    subtitle: 'Ручная доводка и снятие фасок',
    image: isoBenchImg,
    fileName: 'iso_bench_fitter_1796660379722.jpg',
  },
  {
    id: 'qc',
    title: 'Стенд испытаний и ОТК',
    subtitle: 'Приборы контроля и придирчивая лупа',
    image: isoQcImg,
    fileName: 'iso_qc_inspector_1796660381879.jpg',
  },
  {
    id: 'warehouse',
    title: 'Склад готовой продукции',
    subtitle: 'Ящики, рохля и отгрузка (+360 мин)',
    image: isoWarehouseImg,
    fileName: 'iso_warehouse_fg_1796660396018.jpg',
  },
  {
    id: 'office',
    title: 'Кабинет директора',
    subtitle: 'Сейф, зелёная лампа, кофе и красная печать',
    image: isoDirectorOfficeImg,
    fileName: 'iso_director_office_1796660687342.jpg',
  },
] as const;

export const GAME_IMAGES = {
  cnc: isoCncImg,
  latheLvl1: isoLatheLvl1Img,
  latheLvl2: isoLatheLvl2Img,
  latheLvl3: isoCncImg,
  latheLvl4: isoLatheLvl4Img,
  latheLvl5: isoLatheLvl5Img,
  mill: isoMillImg,
  millLvl1: isoMillLvl1Img,
  millLvl2: isoMillLvl2Img,
  millLvl3: isoMillImg,
  millLvl4: isoMillLvl4Img,
  millLvl5: isoMillLvl5Img,
  heat: isoFurnaceImg,
  furnaceLvl1: isoFurnaceLvl1Img,
  furnaceLvl2: isoFurnaceLvl2Img,
  furnaceLvl3: isoFurnaceImg,
  furnaceLvl4: isoFurnaceLvl4Img,
  furnaceLvl5: isoFurnaceLvl5Img,
  bench: isoBenchImg,
  qc: isoQcImg,
  warehouse: isoWarehouseImg,
  directorOffice: isoDirectorOfficeImg,
} as const;

export function getTieredMachineImage(lineId: MachineLineId, tier: MachineTier): string {
  const line = MACHINE_TIER_CATALOG.find((l) => l.lineId === lineId);
  const found = line?.tiers.find((t) => t.tier === tier);
  return found?.image ?? isoCncImg;
}

export interface AreaDioramaVisual {
  image: string;
  objectPosition: string;
  nickName: string;
  accentHex: string;
  tier?: MachineTier;
}

/**
 * Resolves any catalog areaId to its warm isometric miniature diorama illustration & framing,
 * supporting preview selection of Level 1 / Level 2 / Level 3 machines.
 */
export function getAreaDioramaVisual(
  areaId: string,
  areaName: string,
  tiers: MachineTierPreviewMap = DEFAULT_MACHINE_TIERS
): AreaDioramaVisual {
  const id = areaId.toLowerCase();
  const name = areaName.toLowerCase();

  if (id.includes('cnc') || name.includes('чпу') || name.includes('токар')) {
    return {
      image: getTieredMachineImage('lathe', tiers.lathe),
      objectPosition: 'center center',
      nickName: `Токарка · Ур.${tiers.lathe}`,
      accentHex: '#38bdf8',
      tier: tiers.lathe,
    };
  }
  if (id.includes('mill') || name.includes('фрез')) {
    return {
      image: getTieredMachineImage('mill', tiers.mill),
      objectPosition: 'center center',
      nickName: `Фрезеровка · Ур.${tiers.mill}`,
      accentHex: '#22d3ee',
      tier: tiers.mill,
    };
  }
  if (id.includes('heat') || name.includes('терм') || name.includes('печ')) {
    return {
      image: getTieredMachineImage('furnace', tiers.furnace),
      objectPosition: 'center 52%',
      nickName: `Печь · Ур.${tiers.furnace}`,
      accentHex: '#fb923c',
      tier: tiers.furnace,
    };
  }
  if (id.includes('bench') || name.includes('слесар')) {
    return {
      image: isoBenchImg,
      objectPosition: 'center 45%',
      nickName: 'Золотые напильники',
      accentHex: '#fbbf24',
    };
  }
  if (id.includes('test') || name.includes('испыт') || name.includes('стенд')) {
    return {
      image: isoQcImg,
      objectPosition: '28% 50%',
      nickName: 'Стенд «На прочность»',
      accentHex: '#c084fc',
    };
  }
  if (id.includes('final') || name.includes('отк') || name.includes('приём') || name.includes('контрол')) {
    return {
      image: isoQcImg,
      objectPosition: '76% 45%',
      nickName: 'Придирчивый ОТК',
      accentHex: '#a78bfa',
    };
  }
  return {
    image: isoWarehouseImg,
    objectPosition: 'center 52%',
    nickName: 'Склад-отгрузка',
    accentHex: '#34d399',
  };
}

/**
 * Resolves equipment catalog machine types to their miniature illustration for the Director's Shop.
 */
export function getMachinePurchaseImage(typeId: string, areaId: string): string {
  const key = `${typeId} ${areaId}`.toLowerCase();
  if (key.includes('heat') || key.includes('печ') || key.includes('терм')) return isoFurnaceImg;
  if (key.includes('mill') || key.includes('фрез')) return isoMillImg;
  if (key.includes('cnc') || key.includes('чпу') || key.includes('токар')) return isoCncImg;
  if (key.includes('bench') || key.includes('слесар')) return isoBenchImg;
  return isoQcImg;
}

/**
 * Playful, factory-authentic humor quips driven strictly by real simulation telemetry.
 * Zero fabricated equipment breakdowns!
 */
export function getAreaHumorQuip(
  aSnap: AreaSnapshot,
  minute: number
): {
  text: string;
  mood: 'chill' | 'busy' | 'jam' | 'hot';
} {
  const id = aSnap.area.areaId;
  const q = aSnap.queuedParts.length;
  const p = aSnap.processingParts.length;
  const isWarehouse = aSnap.area.role === 'warehouse';

  if (isWarehouse) {
    if (aSnap.stockParts.length >= 6) {
      return {
        text: 'Ящики до потолка! Когда уже фура заберёт?',
        mood: 'busy',
      };
    }
    if (aSnap.stockParts.length > 0) {
      return {
        text: `На отгрузку ${aSnap.stockParts.length} шт. — пакуем с бантиком!`,
        mood: 'busy',
      };
    }
    return {
      text: 'Склад сияет чистотой. Кладовщик пьёт чай.',
      mood: 'chill',
    };
  }

  if (id === 'area-heat') {
    const cap = aSnap.machines.reduce((acc, m) => acc + (m.resource.chargePieces ?? 8), 0);
    if (p > 0 && q >= 4) {
      return {
        text: `Печь греется 1440 мин, а на пороге уже ${q} мёрзнут!`,
        mood: 'jam',
      };
    }
    if (p > 0) {
      return {
        text: `Запекаем ${p}/${cap} шт. — как пирожки, только из стали!`,
        mood: 'hot',
      };
    }
    if (q > 0) {
      return {
        text: 'Очередь у заслонки — пора разжигать!',
        mood: 'jam',
      };
    }
    return {
      text: 'Печка остыла. Маршмеллоу жарить не на чем.',
      mood: 'chill',
    };
  }

  if (q >= 5) {
    const jamLines = [
      `Пробка на ${q} шт.! Срочно нужен ещё станок или кофе!`,
      `Тележки в три ряда (${q} шт.) — кладовщик в шоке!`,
      `Узкое горлышко! ${q} деталей спорят, кто первый.`,
    ];
    return {
      text: jamLines[Math.floor(minute / 90) % jamLines.length],
      mood: 'jam',
    };
  }

  if (q >= 2) {
    return {
      text: `На входе ${q} шт. — мастера крутят без перекура!`,
      mood: 'busy',
    };
  }

  if (p > 0) {
    if (id === 'area-cnc-turn') {
      return { text: 'Стружка летит веером! ЧПУ поёт как скрипка.', mood: 'busy' };
    }
    if (id === 'area-mill') {
      return { text: 'Фреза снимает ровно до микрона. Красота!', mood: 'busy' };
    }
    if (id === 'area-bench') {
      return { text: 'Напильником «вжик-вжик» — и блестит как зеркало!', mood: 'busy' };
    }
    if (id === 'area-test') {
      return { text: 'Стрелки на приборах в норме! Испытание идёт.', mood: 'busy' };
    }
    if (id === 'area-final') {
      return { text: 'Лупа наведена: ищем хоть одну лишнюю царапину!', mood: 'busy' };
    }
    return { text: 'Работа кипит на полных оборотах!', mood: 'busy' };
  }

  const idleMap: Record<string, string> = {
    'area-cnc-turn': 'Станки свободны — оператор полирует кнопки.',
    'area-mill': 'Тишина у фрезера. Втулки проехали мимо!',
    'area-bench': 'Слесари пьют чай с баранками и ждут тележку.',
    'area-test': 'Стенд дремлет, осциллограф рисует ровную линию.',
    'area-final': 'ОТК скучает со штампом в руке.',
  };

  return {
    text: idleMap[id] ?? 'Участок отдыхает — ждём следующую партию.',
    mood: 'chill',
  };
}

/**
 * Playful Director Office status note strictly based on visible office numbers (no shopfloor leaks!).
 */
export function getDirectorMoodQuip(office: OfficeState): {
  title: string;
  quote: string;
  moodColor: string;
} {
  if (office.money.balance < 0) {
    return {
      title: 'Касса в минусе!',
      quote: 'Кофе стал крепче вдвое. Пора закрывать заказы и пополнять сейф!',
      moodColor: 'text-orange-300',
    };
  }
  if (office.orders.filter((o) => o.phase === 'taken').length > 0) {
    return {
      title: 'Бумаги на подписи!',
      quote: 'Заказ уже взят, но ещё лежит на столе — нажмите «Запустить», пусть цех крутится!',
      moodColor: 'text-amber-300',
    };
  }
  if (office.offers.length === 0) {
    return {
      title: 'Стол расчищен',
      quote: 'Все папки разобраны! Можно закрывать смену (+720 мин) и пить заслуженный эспрессо.',
      moodColor: 'text-emerald-300',
    };
  }
  if (office.outcome.onTime >= 2) {
    return {
      title: 'Завод-красавец!',
      quote: `Уже ${office.outcome.onTime} заказов сдано в срок! Кактус на окне даже зацвёл от гордости.`,
      moodColor: 'text-emerald-300',
    };
  }
  if (office.money.balance >= 180_000) {
    return {
      title: 'Сейф приятно тяжёлый',
      quote: 'Бюджет бодрый! Может, прикупить свежий ЧПУ или вторую печь в каталоге?',
      moodColor: 'text-amber-200',
    };
  }
  return {
    title: 'Рабочее утро директора',
    quote: 'В цех до решения не подглядываем — рулим по срокам, марже и загрузке! Разбор откроем после смены.',
    moodColor: 'text-amber-200',
  };
}

/**
 * Cute miniature vector icon representing the actual mechanical part type:
 * тип-1 (Вал / Shaft), тип-2 (Корпус / Housing), тип-3 (Втулка / Bushing)
 */
export const MiniaturePartIcon: React.FC<{
  typeId: string;
  color: string;
  size?: number;
  className?: string;
}> = ({ typeId, color, size = 18, className = '' }) => {
  const key = typeId.toLowerCase();

  // тип-2: Корпус (blocky cast flange housing)
  if (key.includes('2') || key.includes('корп')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <rect
          x="3"
          y="6"
          width="18"
          height="12"
          rx="2.5"
          fill={color}
          fillOpacity="0.28"
          stroke={color}
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="3.2" fill="#1A1715" stroke={color} strokeWidth="1.8" />
        <circle cx="6.2" cy="9" r="1" fill={color} />
        <circle cx="17.8" cy="9" r="1" fill={color} />
        <circle cx="6.2" cy="15" r="1" fill={color} />
        <circle cx="17.8" cy="15" r="1" fill={color} />
      </svg>
    );
  }

  // тип-3: Втулка (ring bushing)
  if (key.includes('3') || key.includes('втул')) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="12"
          r="8"
          fill={color}
          fillOpacity="0.28"
          stroke={color}
          strokeWidth="2.2"
        />
        <circle cx="12" cy="12" r="3.6" fill="#1A1715" stroke={color} strokeWidth="1.8" />
        <path d="M12 4v2.5M12 17.5V20" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // тип-1 (default): Вал (stepped steel shaft)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2.5 9.5h4v-2h11v2h4v5h-4v2h-11v-2h-4v-5z"
        fill={color}
        fillOpacity="0.3"
        stroke={color}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <line x1="9" y1="8" x2="9" y2="16" stroke={color} strokeWidth="1.4" strokeOpacity="0.7" />
      <line x1="15" y1="8" x2="15" y2="16" stroke={color} strokeWidth="1.4" strokeOpacity="0.7" />
    </svg>
  );
};
