import React from 'react';
import isoBenchImg from '../assets/images/iso_bench_fitter_1796660379722.jpg';
import isoCncImg from '../assets/images/iso_cnc_lathe_1796660381905.jpg';
import isoDirectorOfficeImg from '../assets/images/iso_director_office_1796660687342.jpg';
import isoFurnaceImg from '../assets/images/iso_heat_furnace_1796660382589.jpg';
import isoMillImg from '../assets/images/iso_mill_machine_1796660382029.jpg';
import isoQcImg from '../assets/images/iso_qc_inspector_1796660381879.jpg';
import isoWarehouseImg from '../assets/images/iso_warehouse_fg_1796660396018.jpg';
import type { AreaSnapshot } from '../engine/replayEngine';
import type { OfficeState } from '../types/sim';

export const GAME_IMAGES = {
  cnc: isoCncImg,
  mill: isoMillImg,
  heat: isoFurnaceImg,
  bench: isoBenchImg,
  qc: isoQcImg,
  warehouse: isoWarehouseImg,
  directorOffice: isoDirectorOfficeImg,
} as const;

export interface AreaDioramaVisual {
  image: string;
  objectPosition: string;
  nickName: string;
  accentHex: string;
}

/**
 * Resolves any catalog areaId to its warm isometric miniature diorama illustration & framing.
 */
export function getAreaDioramaVisual(areaId: string, areaName: string): AreaDioramaVisual {
  const id = areaId.toLowerCase();
  const name = areaName.toLowerCase();

  if (id.includes('cnc') || name.includes('чпу') || name.includes('токар')) {
    return {
      image: isoCncImg,
      objectPosition: 'center center',
      nickName: 'Токарный уголок',
      accentHex: '#38bdf8',
    };
  }
  if (id.includes('mill') || name.includes('фрез')) {
    return {
      image: isoMillImg,
      objectPosition: 'center center',
      nickName: 'Фрезерная мастерская',
      accentHex: '#22d3ee',
    };
  }
  if (id.includes('heat') || name.includes('терм') || name.includes('печ')) {
    return {
      image: isoFurnaceImg,
      objectPosition: 'center 52%',
      nickName: 'Сауна для стали',
      accentHex: '#fb923c',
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
