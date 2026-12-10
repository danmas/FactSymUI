import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Coins,
  FastForward,
  FileCode2,
  History,
  Package,
  Pause,
  Play,
  RotateCcw,
  Server,
  ShoppingCart,
  Trash2,
  XCircle,
} from 'lucide-react';
import { simApi } from '../../api/client';
import type {
  ClockState,
  FilmOutcome,
  LoadedDataset,
  OfficeOffer,
  OfficeOrder,
  OfficePurchaseItem,
  OfficeState,
  PresentationMode,
  ScenarioSummary,
} from '../../types/sim';
import type { MachineTier } from '../../utils/gameAssets';
import { formatRubles } from '../../utils/visualTokens';
import { GameDirectorDeskPresentation } from './GameDirectorDeskPresentation';

/**
 * Итог партии с нулями вместо null.
 *
 * Сервер отдаёт `outcome: null`, пока партия не завершена, и в живом ответе
 * его может не быть вовсе. Плясать от null в каждом setOffice — способ
 * уронить экран на первом же решении, поэтому нормализуем в одном месте.
 */
function outcomeOrZero(outcome: FilmOutcome | null | undefined): FilmOutcome {
  return outcome ?? { balance: 0, onTime: 0, missed: 0, penalties: 0 };
}

interface DirectorOfficeViewProps {
  dataset: LoadedDataset;
  presentationMode?: PresentationMode;
  officeTier?: MachineTier;
  onChangeOfficeTier?: (tier: MachineTier) => void;
  onOpenShopReview: (atMinute?: number) => void;
  onLiveDatasetLoaded: (dataset: LoadedDataset) => void;
  onOpenGallery?: () => void;
}

function buildInitialOfflineOffice(dataset: LoadedDataset): OfficeState {
  const priceMap = new Map(dataset.prices.map((p) => [p.typeId, p]));
  const types = dataset.partTypes;

  // Generate authentic incoming batch of 10 offers derived strictly from real catalog prices & routes
  const offerBlueprints: Array<{
    id: string;
    lines: Array<{ typeId: string; pieces: number }>;
  }> = [
    { id: 'offer-1', lines: [{ typeId: types[0]?.id ?? 'тип-1', pieces: 2 }] },
    { id: 'offer-2', lines: [{ typeId: types[1]?.id ?? 'тип-2', pieces: 3 }] },
    { id: 'offer-3', lines: [{ typeId: types[2]?.id ?? 'тип-3', pieces: 2 }] },
    {
      id: 'offer-4',
      lines: [
        { typeId: types[0]?.id ?? 'тип-1', pieces: 2 },
        { typeId: types[1]?.id ?? 'тип-2', pieces: 2 },
      ],
    },
    { id: 'offer-5', lines: [{ typeId: types[2]?.id ?? 'тип-3', pieces: 4 }] },
    { id: 'offer-6', lines: [{ typeId: types[1]?.id ?? 'тип-2', pieces: 5 }] },
    { id: 'offer-7', lines: [{ typeId: types[0]?.id ?? 'тип-1', pieces: 3 }] },
    {
      id: 'offer-8',
      lines: [
        { typeId: types[1]?.id ?? 'тип-2', pieces: 2 },
        { typeId: types[2]?.id ?? 'тип-3', pieces: 2 },
      ],
    },
    { id: 'offer-9', lines: [{ typeId: types[0]?.id ?? 'тип-1', pieces: 1 }] },
    { id: 'offer-10', lines: [{ typeId: types[2]?.id ?? 'тип-3', pieces: 3 }] },
  ];

  const offers: OfficeOffer[] = offerBlueprints.map((bp) => {
    let basePay = 0;
    let material = 0;
    let needsFurnace = false;

    for (const line of bp.lines) {
      const pr = priceMap.get(line.typeId);
      basePay += (pr?.pricePerPiece ?? 2500) * line.pieces;
      material += (pr?.materialPerPiece ?? 1300) * line.pieces;
      const pt = types.find((t) => t.id === line.typeId);
      if (pt?.route.some((r) => r.areaId === 'area-heat')) {
        needsFurnace = true;
      }
    }

    const shortPay = Math.round(basePay * 1.2);
    const midPay = Math.round(basePay);
    const longPay = Math.round(basePay * 0.85);
    const shortShifts = needsFurnace ? 2 : 1;
    const midShifts = needsFurnace ? 4 : 2;
    const longShifts = needsFurnace ? 6 : 4;

    return {
      id: bp.id,
      lines: bp.lines,
      material,
      blockedArea: null,
      terms: [
        {
          kind: 'short',
          label: 'короткий',
          shifts: shortShifts,
          payment: shortPay,
          profit: shortPay - material,
          risky: needsFurnace,
        },
        {
          kind: 'mid',
          label: 'обычный',
          shifts: midShifts,
          payment: midPay,
          profit: midPay - material,
          risky: false,
        },
        {
          kind: 'long',
          label: 'длинный',
          shifts: longShifts,
          payment: longPay,
          profit: longPay - material,
          risky: false,
        },
      ],
    };
  });

  const purchases: OfficePurchaseItem[] = [
    {
      typeId: 'type-turn-a',
      name: 'Токарный ЧПУ А',
      areaId: 'area-cnc-turn',
      areaName: 'Токарная ЧПУ',
      machineClass: 'discrete',
      price: 20000,
      owned: dataset.resources.filter((r) => r.typeId === 'type-turn-a').length,
    },
    {
      typeId: 'type-turn-b',
      name: 'Токарный ЧПУ Б',
      areaId: 'area-cnc-turn',
      areaName: 'Токарная ЧПУ',
      machineClass: 'discrete',
      price: 20000,
      owned: dataset.resources.filter((r) => r.typeId === 'type-turn-b').length,
    },
    {
      typeId: 'type-mill',
      name: 'Фрезерный станок',
      areaId: 'area-mill',
      areaName: 'Фрезерная',
      machineClass: 'discrete',
      price: 20000,
      owned: dataset.resources.filter((r) => r.typeId === 'type-mill').length,
    },
    {
      typeId: 'type-heat',
      name: 'Печь термообработки (садка до 8)',
      areaId: 'area-heat',
      areaName: 'Термообработка',
      machineClass: 'charge',
      price: 45000,
      owned: dataset.resources.filter((r) => r.typeId === 'type-heat').length,
    },
  ];

  const areas = dataset.areas
    .filter((a) => a.role === 'processing')
    .map((a) => ({
      areaId: a.areaId,
      areaName: a.areaName,
      loadPct: 0,
      machinesCount: dataset.resources.filter((r) => r.areaId === a.areaId).length,
    }));

  return {
    apiVersion: 'v1',
    layer: 'office',
    shift: 0,
    minute: 0,
    horizonShifts: dataset.horizonShifts || 12,
    warehouse: { capacity: 2000, stored: 0, filled: 0, orders: [] },
    money: { balance: 15000, income: 0, expense: 0 },
    offers,
    purchases,
    orders: [],
    areas,
    outcome: { balance: 15000, onTime: 0, missed: 0, penalties: 0 },
    journal: [],
  };
}

export const DirectorOfficeView: React.FC<DirectorOfficeViewProps> = ({
  dataset,
  presentationMode = 'simulator',
  officeTier = 3,
  onChangeOfficeTier,
  onOpenShopReview,
  onLiveDatasetLoaded,
  onOpenGallery,
}) => {
  const [office, setOffice] = useState<OfficeState>(() => buildInitialOfflineOffice(dataset));
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  // Часы партии. Минуту в живом режиме пишет только сервер: локальный таймер
  // и GET /clock вместе дают двух хозяев у одной минуты.
  const [clock, setClock] = useState<ClockState | null>(null);
  const [clockBusy, setClockBusy] = useState(false);
  /**
   * Смена темпа. Отдельный флаг занятости: темп меняется на живой партии, и
   * блокировать заодно паузу значило бы мешать остановить время именно тогда,
   * когда оно понеслось слишком быстро.
   */
  const [paceBusy, setPaceBusy] = useState(false);
  const [paceNotice, setPaceNotice] = useState<string | null>(null);
  // Реф, чтобы ставить партию на паузу при уходе без добавления clock в зависимости эффекта.
  const clockRunningRef = useRef(false);
  clockRunningRef.current = Boolean(clock?.running);
  const [apiBusy, setApiBusy] = useState(false);
  const [apiStatusMsg, setApiStatusMsg] = useState<string | null>(null);
  const [openApiInfo, setOpenApiInfo] = useState<{
    version: string;
    pathCount: number;
    paths: string[];
  } | null>(null);
  const [showIntegrationPanel, setShowIntegrationPanel] = useState(false);
  const [decisionMadeThisShift, setDecisionMadeThisShift] = useState(false);

  const partTypeNames = useMemo(
    () => new Map(dataset.partTypes.map((pt) => [pt.id, pt.name])),
    [dataset.partTypes]
  );

  // Live API (Variant A: relative /v1) handlers

  /** Минута из ответа часов: shift*720 внутри смены уже неверен. */
  const setMinuteFromClock = (next: ClockState) => {
    setOffice((prev) => ({ ...prev, minute: next.minute, shift: next.currentShift }));
  };

  // Опрос часов: единственный источник минуты в живом режиме. Работает только
  // при живой сессии — без неё времени не существует. При уходе с экрана
  // ставим живую партию на паузу (ENGINE-CHANGES.md §5).
  useEffect(() => {
    if (!liveSessionId) return;
    let cancelled = false;
    // Каждый второй опрос тянем и офис: часы двигают минуту, но склад, касса и
    // ожидание оплаты живут в теле офиса. Одни часы оставляли склад на старой
    // картинке — партии уезжали и оплачивались, а экран показывал ноль.
    let tick = 0;
    const poll = async () => {
      tick += 1;
      try {
        const next = await simApi.getClock(liveSessionId);
        if (cancelled) return;
        clockRunningRef.current = next.running;
        setClock(next);
        setMinuteFromClock(next);
      } catch {
        // Один пропущенный опрос не повод гасить экран: часы просто не
        // обновятся, следующий тик попробует снова.
      }
      if (tick % 2 !== 0) {
        return;
      }
      try {
        const fresh = await simApi.getOffice(liveSessionId);
        if (cancelled) return;
        // Горизонт партии — свойство сессии на экране, в теле офиса его нет:
        // заменяя состояние целиком, экран терял бы выбранную длину партии.
        setOffice((prev) => ({ ...fresh, horizonShifts: prev.horizonShifts }));
      } catch {
        // Тело офиса не пришло: минуту всё равно ведут часы, повторим на
        // следующем тике.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (clockRunningRef.current) {
        clockRunningRef.current = false;
        void simApi.pauseClock(liveSessionId).catch(() => {
          // Безопасная остановка при уходе с экрана; сбой сети не блокирует навигацию.
        });
      }
    };
  }, [liveSessionId]);

  /** Пуск и пауза: состояние берём из ответа сервера, а не из нажатия. */
  const handleToggleClock = async () => {
    if (!liveSessionId) return;
    setClockBusy(true);
    try {
      const next = clock?.running
        ? await simApi.pauseClock(liveSessionId)
        : await simApi.startClock(liveSessionId);
      clockRunningRef.current = next.running;
      setClock(next);
      setMinuteFromClock(next);
      setApiStatusMsg(next.running ? 'Часы партии идут.' : 'Часы партии стоят.');
    } catch (err) {
      setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка часов партии');
    } finally {
      setClockBusy(false);
    }
  };

  /**
   * Сменить темп живой партии.
   *
   * Темп применяем по ответу сервера, а не по нажатию: если запрос не дошёл,
   * подсветка не должна показывать ускорение, которого нет.
   */
  const handleSetPace = async (scale: number) => {
    if (!liveSessionId || paceBusy) return;
    setPaceBusy(true);
    setPaceNotice(null);
    try {
      let next = await simApi.setPace(liveSessionId, scale);
      // Нажатие темпа означает «хочу, чтобы время шло быстрее». Если часы стоят
      // — после паузы, после просмотра записи или на старте партии, — одного
      // множителя мало: минута остаётся на месте, и кнопка выглядит сломанной.
      // Поэтому темп сам пускает время. Остановить его по-прежнему можно
      // паузой: она рядом и остаётся единственным способом встать.
      if (!next.running) {
        next = await simApi.startClock(liveSessionId);
        if (next.timeScale !== scale) {
          next = await simApi.setPace(liveSessionId, scale);
        }
      }
      clockRunningRef.current = next.running;
      setClock(next);
      setMinuteFromClock(next);
      setApiStatusMsg(`Темп партии: ${next.timeScale}×.`);
    } catch (err) {
      setPaceNotice(err instanceof Error ? err.message : 'Темп не сменился');
    } finally {
      setPaceBusy(false);
    }
  };

  /** Уход в разбор цеха ставит живые часы на паузу, чтобы партия не убегала без наблюдателя. */
  const handleOpenShopReviewSafe = (atMinute?: number) => {
    if (liveSessionId && clockRunningRef.current) {
      clockRunningRef.current = false;
      void simApi.pauseClock(liveSessionId).catch(() => {});
    }
    onOpenShopReview(atMinute);
  };

  const handleInspectOpenApi = async () => {
    setApiBusy(true);
    setApiStatusMsg(null);
    try {
      const schema = await simApi.getOpenApiSchema();
      const paths = Object.keys(schema.paths ?? {});
      setOpenApiInfo({
        version: schema.info?.version ?? schema.openapi ?? 'v1',
        pathCount: paths.length,
        paths,
      });
      setApiStatusMsg(`Подключено к /v1/openapi.json (${paths.length} путей).`);
    } catch (err) {
      setApiStatusMsg(
        err instanceof Error
          ? `Сервер /v1 недоступен в локальном превью (${err.message}). Работает автономный кабинет директора.`
          : 'Сервер /v1 недоступен. Работает автономный кабинет директора.'
      );
    } finally {
      setApiBusy(false);
    }
  };

  const handleConnectLiveSession = async () => {
    setApiBusy(true);
    setApiStatusMsg(null);
    try {
      const created = await simApi.createSession({
        seed: 42,
        level: 'clean',
        overlay: 'incoming',
        endless: true,
        // Уровни участков, накладные и цена от уровня кабинета. Без флага
        // партия играла без прогрессии, хотя механика в движке есть.
        progressionMode: true,
      });
      const liveOffice = await simApi.getOffice(created.id);
      setLiveSessionId(created.id);
      setOffice({ ...liveOffice, horizonShifts: created.horizonShifts });
      // Время ведёт сервер: пускаем часы и берём минуту из их ответа, а не
      // считаем shift * 720 — внутри смены эти числа расходятся.
      try {
        const started = await simApi.startClock(created.id);
        setClock(started);
        setMinuteFromClock(started);
      } catch (clockErr) {
        setClock(null);
        setApiStatusMsg(
          clockErr instanceof Error
            ? `Сессия создана, но часы не пустились: ${clockErr.message}`
            : 'Сессия создана, но часы не пустились.'
        );
        return;
      }
      setApiStatusMsg(`Живая сессия ${created.id} создана, часы партии идут.`);
    } catch (err) {
      setApiStatusMsg(
        err instanceof Error
          ? `Не удалось создать сессию на /v1: ${err.message}`
          : 'Не удалось создать сессию на /v1.'
      );
    } finally {
      setApiBusy(false);
    }
  };

  const syncLiveTraceToShop = async (sessionId: string) => {
    try {
      const [catalog, trace] = await Promise.all([
        simApi.getCatalog(),
        simApi.getTrace(sessionId),
      ]);
      onLiveDatasetLoaded({
        sourceKind: 'live-api',
        label: `Живая сессия ${sessionId}`,
        areas: catalog.areas,
        resources: catalog.resources,
        machineTypes: catalog.machineTypes,
        partTypes: catalog.partTypes,
        prices: dataset.prices,
        orders: [],
        commands: [],
        events: trace.events,
        traceFrames: trace.frames ?? [],
        hasValidTraceFrames: Array.isArray(trace.frames) && trace.frames.length > 0,
        shiftMinutes: trace.meta?.shiftMinutes ?? 720,
        horizonShifts: trace.meta?.horizonShifts ?? 12,
        // Текущая минута живой сессии: разбор открывается на ней, а не на
        // выдуманной 360, иначе цех пуст при живых партиях.
        startMinute: office.minute,
      });
    } catch {
      // Fall back to current dataset if live trace fetch fails
    }
  };

  // Director Decision Handlers (Live /v1 when connected, otherwise deterministic local simulation)
  const handleTakeOffer = async (offer: OfficeOffer, termKind: 'short' | 'mid' | 'long') => {
    const term = offer.terms.find((t) => t.kind === termKind);
    if (!term) return;

    if (liveSessionId) {
      setApiBusy(true);
      try {
        const nextOffice = await simApi.postOfficeDecision(liveSessionId, {
          type: 'take',
          offerId: offer.id,
          term: termKind,
          at: office.minute,
        });
        setOffice({ ...nextOffice, horizonShifts: office.horizonShifts });
        setDecisionMadeThisShift(true);
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка принятия заказа');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    const dueMinute = office.minute + term.shifts * 720;
    const newOrder: OfficeOrder = {
      id: offer.id,
      phase: 'taken',
      phaseLabel: 'готова к запуску',
      term: term.kind,
      termLabel: term.label,
      risky: term.risky,
      payment: term.payment,
      due: dueMinute,
      paid: 0,
      result: 0,
      material: offer.material,
      launchBlocked:
        office.money.balance < offer.material ? 'Недостаточно средств на сырьё' : null,
      lines: offer.lines,
    };

    setOffice((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== offer.id),
      orders: [newOrder, ...prev.orders],
      journal: [
        {
          at: prev.minute,
          shift: prev.shift,
          type: 'take',
          summary: `Принят ${offer.id} (${term.label}, срок мин. ${dueMinute}, выручка ${formatRubles(term.payment)})`,
        },
        ...prev.journal,
      ],
    }));
    setDecisionMadeThisShift(true);
  };

  const handleRejectOffer = async (offer: OfficeOffer) => {
    if (liveSessionId) {
      setApiBusy(true);
      try {
        const nextOffice = await simApi.postOfficeDecision(liveSessionId, {
          type: 'reject',
          offerId: offer.id,
          at: office.minute,
        });
        setOffice({ ...nextOffice, horizonShifts: office.horizonShifts });
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка отклонения');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    setOffice((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== offer.id),
      journal: [
        {
          at: prev.minute,
          shift: prev.shift,
          type: 'reject',
          summary: `Отклонён входящий заказ ${offer.id}`,
        },
        ...prev.journal,
      ],
    }));
  };

  const handleLaunchOrder = async (order: OfficeOrder) => {
    if (liveSessionId) {
      setApiBusy(true);
      try {
        const nextOffice = await simApi.postOfficeDecision(liveSessionId, {
          type: 'launch',
          orderId: order.id,
          at: office.minute,
        });
        setOffice({ ...nextOffice, horizonShifts: office.horizonShifts });
        setDecisionMadeThisShift(true);
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка запуска');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    if (office.money.balance < order.material) {
      setApiStatusMsg(
        `Недостаточно средств для запуска ${order.id}: требуется ${formatRubles(order.material)} на сырьё.`
      );
      return;
    }

    setOffice((prev) => {
      const nextBalance = prev.money.balance - order.material;
      const nextExpense = prev.money.expense + order.material;
      const nextOrders = prev.orders.map((o) =>
        o.id === order.id
          ? { ...o, phase: 'launched' as const, phaseLabel: 'в производстве' }
          : o
      );

      // Update numeric area load based on launched pieces (no shopfloor queues exposed!)
      const addedLoadByArea = new Map<string, number>();
      for (const line of order.lines ?? []) {
        const pt = dataset.partTypes.find((t) => t.id === line.typeId);
        if (!pt) continue;
        for (const step of pt.route) {
          if (step.machineClass === null) continue;
          addedLoadByArea.set(
            step.areaId,
            (addedLoadByArea.get(step.areaId) ?? 0) + line.pieces * (step.baseMinutes >= 1440 ? 22 : 11)
          );
        }
      }

      const nextAreas = prev.areas.map((a) => ({
        ...a,
        loadPct: Math.min(100, a.loadPct + Math.round((addedLoadByArea.get(a.areaId) ?? 0) / Math.max(1, a.machinesCount))),
      }));

      return {
        ...prev,
        money: { ...prev.money, balance: nextBalance, expense: nextExpense },
        orders: nextOrders,
        areas: nextAreas,
        outcome: { ...outcomeOrZero(prev.outcome), balance: nextBalance },
        journal: [
          {
            at: prev.minute,
            shift: prev.shift,
            type: 'launch',
            summary: `Запущен в цех ${order.id} (сырьё −${formatRubles(order.material)})`,
          },
          ...prev.journal,
        ],
      };
    });
    setDecisionMadeThisShift(true);
  };

  const handlePurchaseMachine = async (item: OfficePurchaseItem) => {
    if (liveSessionId) {
      setApiBusy(true);
      try {
        const nextOffice = await simApi.postOfficeDecision(liveSessionId, {
          // Контракт сервера: покупка станка — `buy` с участком, а не
          // `purchase` с типом. На `purchase` сервер отвечает 400.
          type: 'buy',
          areaId: item.areaId,
          typeId: item.typeId,
          at: office.minute,
        });
        setOffice({ ...nextOffice, horizonShifts: office.horizonShifts });
        setDecisionMadeThisShift(true);
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка покупки оборудования');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    if (office.money.balance < item.price) {
      setApiStatusMsg(
        `Недостаточно средств для покупки «${item.name}»: требуется ${formatRubles(item.price)}.`
      );
      return;
    }

    setOffice((prev) => {
      const nextBalance = prev.money.balance - item.price;
      return {
        ...prev,
        money: {
          ...prev.money,
          balance: nextBalance,
          expense: prev.money.expense + item.price,
        },
        purchases: prev.purchases.map((p) =>
          p.typeId === item.typeId ? { ...p, owned: (p.owned ?? 0) + 1 } : p
        ),
        areas: prev.areas.map((a) =>
          a.areaId === item.areaId
            ? { ...a, machinesCount: a.machinesCount + 1, loadPct: Math.round(a.loadPct * 0.72) }
            : a
        ),
        outcome: { ...outcomeOrZero(prev.outcome), balance: nextBalance },
        journal: [
          {
            at: prev.minute,
            shift: prev.shift,
            type: 'purchase',
            summary: `Куплено оборудование «${item.name}» (−${formatRubles(item.price)})`,
          },
          ...prev.journal,
        ],
      };
    });
    setDecisionMadeThisShift(true);
  };

  const handleAdvanceShift = async () => {
    if (liveSessionId) {
      setApiBusy(true);
      try {
        await simApi.advanceShift(liveSessionId);
        const nextOffice = await simApi.getOffice(liveSessionId);
        // Минуту берём из ответа, а не считаем shift * 720: сервер знает
        // точную минуту, на которую посчитан кабинет. Своя арифметика
        // расходится, когда партия шагнула внутрь смены.
        setOffice({
          ...nextOffice,
          horizonShifts: office.horizonShifts,
        });
        await syncLiveTraceToShop(liveSessionId);
        setDecisionMadeThisShift(true);
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка шага смены');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    if (office.shift >= (office.horizonShifts ?? 12)) {
      setApiStatusMsg(`Сессия дошла до последней смены горизонта (${office.horizonShifts ?? 12} смен).`);
      return;
    }

    setOffice((prev) => {
      const nextShift = prev.shift + 1;
      const nextMinute = nextShift * 720;
      let addedIncome = 0;
      let onTimeInc = 0;
      let storedInc = 0;

      const nextOrders = prev.orders.map((ord) => {
        if (ord.phase === 'launched' && ord.due !== null && nextMinute >= ord.due - 360) {
          addedIncome += ord.payment;
          onTimeInc += 1;
          storedInc += (ord.lines ?? []).reduce((s, l) => s + l.pieces, 0);
          return {
            ...ord,
            phase: 'done' as const,
            phaseLabel: 'выполнен',
            paid: ord.payment,
            result: ord.payment - ord.material,
          };
        }
        return ord;
      });

      const nextBalance = prev.money.balance + addedIncome;
      const nextStored = Math.min(prev.warehouse.capacity, prev.warehouse.stored + storedInc);

      return {
        ...prev,
        shift: nextShift,
        minute: nextMinute,
        money: {
          ...prev.money,
          balance: nextBalance,
          income: prev.money.income + addedIncome,
        },
        warehouse: {
          ...prev.warehouse,
          stored: nextStored,
          filled: Math.round((nextStored / prev.warehouse.capacity) * 100),
        },
        orders: nextOrders,
        areas: prev.areas.map((a) => ({ ...a, loadPct: Math.max(0, a.loadPct - 18) })),
        outcome: {
          ...outcomeOrZero(prev.outcome),
          balance: nextBalance,
          onTime: outcomeOrZero(prev.outcome).onTime + onTimeInc,
        },
        journal: [
          {
            at: nextMinute,
            shift: nextShift,
            type: 'advance',
            summary: `Смена ${nextShift} завершена (+720 мин)${addedIncome > 0 ? `, поступления +${formatRubles(addedIncome)}` : ''}`,
          },
          ...prev.journal,
        ],
      };
    });
    setDecisionMadeThisShift(true);
  };

  const handleRewind = async () => {
    if (office.journal.length === 0) {
      setApiStatusMsg('Переигрывать нечего: решений ещё нет.');
      return;
    }

    if (liveSessionId) {
      setApiBusy(true);
      try {
        const res = await simApi.rewindSession(liveSessionId, 0);
        setOffice({ ...res.office, minute: res.cutoff, horizonShifts: office.horizonShifts });
        setScenarios(res.scenarios);
        setApiStatusMsg(`Откат к мин. ${res.cutoff}: сохранено сценариев ${res.scenarios.length}.`);
      } catch (err) {
        setApiStatusMsg(err instanceof Error ? err.message : 'Ошибка отката');
      } finally {
        setApiBusy(false);
      }
      return;
    }

    const sc: ScenarioSummary = {
      id: `sc-${scenarios.length + 1}-${office.minute}`,
      name: `до отката, смена ${office.shift + 1}`,
      createdAt: new Date().toISOString(),
      cutoff: office.minute,
      dropped: office.journal.length,
      kept: 0,
      orders: office.orders.length,
      outcome: { ...outcomeOrZero(office.outcome) },
    };
    setScenarios((prev) => [sc, ...prev].slice(0, 20));
    setOffice(buildInitialOfflineOffice(dataset));
    setDecisionMadeThisShift(false);
    setApiStatusMsg(`Сценарий «${sc.name}» сохранён автоматически. Партия сброшена к смене 1.`);
  };

  const allTypeIds = useMemo(
    () => dataset.partTypes.map((pt) => pt.id),
    [dataset.partTypes]
  );

  if (presentationMode === 'game') {
    return (
      <GameDirectorDeskPresentation
        office={office}
        officeTier={officeTier}
        onChangeOfficeTier={onChangeOfficeTier}
        scenarios={scenarios}
        partTypeNames={partTypeNames}
        allTypeIds={allTypeIds}
        liveSessionId={liveSessionId}
        clock={clock}
        clockBusy={clockBusy}
        onToggleClock={handleToggleClock}
        onSetPace={handleSetPace}
        paceBusy={paceBusy}
        paceNotice={paceNotice}
        apiBusy={apiBusy}
        apiStatusMsg={apiStatusMsg}
        openApiInfo={openApiInfo}
        showIntegrationPanel={showIntegrationPanel}
        decisionMadeThisShift={decisionMadeThisShift}
        onToggleIntegrationPanel={() => setShowIntegrationPanel((v) => !v)}
        onInspectOpenApi={handleInspectOpenApi}
        onConnectLiveSession={handleConnectLiveSession}
        onTakeOffer={handleTakeOffer}
        onRejectOffer={handleRejectOffer}
        onLaunchOrder={handleLaunchOrder}
        onPurchaseMachine={handlePurchaseMachine}
        onAdvanceShift={handleAdvanceShift}
        onRewind={handleRewind}
        onDeleteScenario={(id) => setScenarios((prev) => prev.filter((x) => x.id !== id))}
        onOpenShopReview={handleOpenShopReviewSafe}
        onOpenGallery={onOpenGallery}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Executive KPI Strip (Strictly Director's Asymmetry: NO shopfloor queues/machines) */}
      <div className="grid grid-cols-1 md:grid-cols-4 border border-slate-800 bg-[#0B101B]">
        <div className="p-4 border-b md:border-b-0 md:border-r border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>Счёт предприятия</span>
            <Coins className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-mono font-bold tabular-nums text-white mt-1.5">
            {formatRubles(office.money.balance)}
          </div>
          <div className="flex items-center gap-3 mt-1 text-[11px] font-mono tabular-nums text-slate-400">
            <span>Приход: {formatRubles(office.money.income)}</span>
            <span>Расход: {formatRubles(office.money.expense)}</span>
          </div>
        </div>

        <div className="p-4 border-b md:border-b-0 md:border-r border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>Текущая смена</span>
            <Briefcase className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-100 mt-1.5">
            Смена {office.shift + 1}{' '}
            <span className="text-sm font-normal text-slate-500">/ {office.horizonShifts ?? 12}</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-1">
            Минута {office.minute} · шаг вперёд +720 мин
          </div>
        </div>

        <div className="p-4 border-b md:border-b-0 md:border-r border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>Склад готовой продукции</span>
            <Package className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-100 mt-1.5">
            {office.warehouse.stored}{' '}
            <span className="text-sm font-normal text-slate-500">/ {office.warehouse.capacity}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Заполнено {office.warehouse.filled}% · отгрузка через 360 мин
          </div>
        </div>

        <div className="p-4 flex flex-col justify-between bg-[#0E1525]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Управление ходом
            </span>
            <button
              type="button"
              onClick={() => setShowIntegrationPanel((v) => !v)}
              className="text-[11px] font-mono text-cyan-400 hover:text-cyan-200 flex items-center gap-1"
            >
              <Server className="w-3.5 h-3.5" /> {liveSessionId ? 'API /v1' : 'Стыковка /v1'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {/* В живой партии время двигают часы, а не кнопка: на advance
                сервер отвечает 409 «Партия идёт: время двигается само». */}
            {liveSessionId ? (
              <button
                type="button"
                data-testid="party-clock-toggle"
                disabled={apiBusy || clockBusy}
                onClick={handleToggleClock}
                className="flex-1 px-3 py-2 text-xs font-mono font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {clock?.running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {clock?.running ? 'Пауза партии' : 'Пуск часов'}
              </button>
            ) : (
            <button
              type="button"
              disabled={apiBusy}
              onClick={handleAdvanceShift}
              className="flex-1 px-3 py-2 text-xs font-mono font-semibold bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <FastForward className="w-3.5 h-3.5" /> Следующая смена (+720м)
            </button>
            )}
            <button
              type="button"
              disabled={apiBusy}
              onClick={handleRewind}
              title="Откат к началу с сохранением сценария"
              className="px-2.5 py-2 text-xs font-mono border border-slate-700 text-slate-300 hover:border-amber-400 hover:text-amber-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Post-Decision Shopfloor Review Banner (Preserving Strict Asymmetry Workflow) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border border-cyan-500/35 bg-cyan-500/8">
        <div className="text-xs text-slate-200">
          <strong className="text-cyan-300 font-semibold">Принцип кабинета директора:</strong>{' '}
          очереди и состояние станков скрыты до принятия решения. После шага смены откройте разбор,
          чтобы сравнить показатели кабинета с реальным движением деталей в цехе.
        </div>
        <button
          type="button"
          onClick={() => handleOpenShopReviewSafe(office.minute > 0 ? office.minute : undefined)}
          className="px-3.5 py-1.5 text-xs font-mono font-semibold border border-cyan-400 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30 transition-colors inline-flex items-center gap-1.5 shrink-0"
        >
          {decisionMadeThisShift ? 'Открыть разбор смены в цехе' : 'Перейти к разбору цеха'}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Optional Variant A API & OpenAPI Connection Panel */}
      {(showIntegrationPanel || apiStatusMsg) && (
        <div className="border border-slate-800 bg-[#0D1321] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-200">
              <FileCode2 className="w-4 h-4 text-cyan-400" />
              <span>
                Вариант A (один адрес <code className="text-cyan-300">/v1</code>, hash-маршруты,
                без CORS)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={apiBusy}
                onClick={handleInspectOpenApi}
                className="px-3 py-1 text-xs font-mono border border-slate-700 bg-[#07090F] text-slate-200 hover:border-cyan-400"
              >
                GET /v1/openapi.json
              </button>
              <button
                type="button"
                disabled={apiBusy}
                onClick={handleConnectLiveSession}
                className="px-3 py-1 text-xs font-mono border border-cyan-500/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
              >
                POST /v1/sessions
              </button>
            </div>
          </div>

          {apiStatusMsg && (
            <div className="text-xs font-mono text-amber-200 bg-amber-500/10 border border-amber-500/35 px-3 py-2">
              {apiStatusMsg}
            </div>
          )}

          {openApiInfo && (
            <div className="text-[11px] font-mono text-slate-400 border-t border-slate-800 pt-2">
              Схема OpenAPI ({openApiInfo.version}), маршрутов: {openApiInfo.pathCount} —{' '}
              <span className="text-slate-300">{openApiInfo.paths.slice(0, 6).join(', ')}…</span>
            </div>
          )}
        </div>
      )}

      {/* Main Split: Incoming Offers (Left) + Active Orders, Area Numeric Load, Purchases (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Incoming Orders Queue (Batch of 10 with short/mid/long terms) */}
        <div className="xl:col-span-7 border border-slate-800 bg-[#0B101B]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#101726]">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Входящие предложения заказов ({office.offers.length})
              </h2>
              <p className="text-xs text-slate-400">
                Выберите срок (короткий / обычный / длинный) или отклоните предложение
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800/80 max-h-[640px] overflow-y-auto">
            {office.offers.length === 0 ? (
              <div className="p-8 text-center text-xs font-mono text-slate-500">
                Все предложения текущего пакета обработаны. Перейдите к следующей смене.
              </div>
            ) : (
              office.offers.map((offer) => (
                <div key={offer.id} className="p-4 space-y-3 hover:bg-[#0E1422] transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-100">{offer.id}</span>
                      <span className="text-xs font-mono text-cyan-300">
                        {offer.lines
                          .map(
                            (l) =>
                              `${l.typeId} (${partTypeNames.get(l.typeId) ?? l.typeId}) × ${l.pieces} шт.`
                          )
                          .join(' + ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        Сырьё: <strong className="text-slate-200">{formatRubles(offer.material)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRejectOffer(offer)}
                        className="text-xs font-mono text-slate-500 hover:text-slate-200 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Отклонить
                      </button>
                    </div>
                  </div>

                  {/* Three Term Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {offer.terms.map((t) => (
                      <button
                        key={t.kind}
                        type="button"
                        disabled={apiBusy || Boolean(offer.blockedArea)}
                        onClick={() => handleTakeOffer(offer, t.kind)}
                        className={`text-left p-2.5 border transition-colors ${
                          t.risky
                            ? 'border-purple-500/45 bg-purple-500/8 hover:border-purple-400'
                            : 'border-slate-800 bg-[#070A11] hover:border-cyan-400/70'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="font-semibold text-slate-100 uppercase">{t.label}</span>
                          <span className="text-slate-400 tabular-nums">{t.shifts} см.</span>
                        </div>
                        <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                          <span className="text-sm font-bold text-cyan-300">
                            {formatRubles(t.payment)}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            маржа {formatRubles(t.profit)}
                          </span>
                        </div>
                        {t.risky && (
                          <div className="mt-1 text-[10px] font-mono text-purple-300">
                            ▲ плотный срок (печь 1440м)
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Active Orders, Numeric Area Load, Machine Showcase, Journal */}
        <div className="xl:col-span-5 space-y-5">
          {/* Active Orders & Launch */}
          <div className="border border-slate-800 bg-[#0B101B]">
            <div className="px-4 py-3 border-b border-slate-800 bg-[#101726]">
              <h2 className="text-sm font-semibold text-slate-100">
                Портфель принятых заказов ({office.orders.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-800/80 max-h-[240px] overflow-y-auto">
              {office.orders.length === 0 ? (
                <div className="p-5 text-xs font-mono text-slate-500 text-center">
                  Примите заказ из списка слева, затем запустите его в производство.
                </div>
              ) : (
                office.orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-mono">
                        <span className="font-bold text-slate-100">{ord.id}</span>
                        <span className="text-slate-400">({ord.termLabel})</span>
                        <span
                          className={
                            ord.phase === 'done'
                              ? 'text-sky-300'
                              : ord.phase === 'launched'
                                ? 'text-cyan-300'
                                : 'text-amber-300'
                          }
                        >
                          · {ord.phaseLabel}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-400 tabular-nums mt-0.5">
                        Выручка {formatRubles(ord.payment)} · Сырьё {formatRubles(ord.material)}
                        {ord.due !== null ? ` · Срок мин. ${ord.due}` : ''}
                      </div>
                    </div>

                    {ord.phase === 'taken' && (
                      <button
                        type="button"
                        disabled={apiBusy}
                        onClick={() => handleLaunchOrder(ord)}
                        className="px-3 py-1.5 text-xs font-mono font-semibold bg-cyan-500/20 border border-cyan-400 text-cyan-200 hover:bg-cyan-500/30 shrink-0 inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" /> Запустить
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Numeric Area Load ONLY (No shop floor queues!) */}
          <div className="border border-slate-800 bg-[#0B101B]">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-[#101726] flex items-center justify-between">
              <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                Сводная загрузка участков (числом)
              </h2>
              <span className="text-[10px] font-mono text-slate-500">без очередей</span>
            </div>
            <div className="p-3.5 grid grid-cols-2 gap-2">
              {office.areas.map((a) => (
                <div
                  key={a.areaId}
                  className="border border-slate-800 bg-[#070A12] px-3 py-2 font-mono"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 truncate">{a.areaName}</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{a.loadPct}%</span>
                  </div>
                  <div className="h-1 bg-slate-800 mt-1.5 overflow-hidden">
                    <div
                      className="h-full bg-cyan-400"
                      style={{ width: `${Math.min(100, a.loadPct)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 tabular-nums">
                    единиц: {a.machinesCount}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Equipment Purchase Showcase */}
          <div className="border border-slate-800 bg-[#0B101B]">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-[#101726] flex items-center gap-2">
              <ShoppingCart className="w-3.5 h-3.5 text-cyan-400" />
              <h2 className="text-xs font-mono uppercase tracking-wider text-slate-300">
                Витрина оборудования
              </h2>
            </div>
            <div className="divide-y divide-slate-800/70">
              {office.purchases.map((item) => {
                const canAfford = office.money.balance >= item.price;
                return (
                  <div
                    key={item.typeId}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-200">{item.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {item.areaName} · в парке: {item.owned ?? 0}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={apiBusy || !canAfford}
                      onClick={() => handlePurchaseMachine(item)}
                      className={`px-2.5 py-1.5 text-xs font-mono tabular-nums border transition-colors shrink-0 ${
                        canAfford
                          ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                          : 'border-slate-800 bg-[#07090F] text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Купить · {formatRubles(item.price)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scenarios & Journal */}
          <div className="border border-slate-800 bg-[#0B101B]">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-[#101726] flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-slate-400" />
                Журнал решений ({office.journal.length}) и сценарии ({scenarios.length})
              </span>
            </div>
            <div className="p-3 space-y-2 max-h-[190px] overflow-y-auto text-[11px] font-mono">
              {scenarios.map((sc) => (
                <div
                  key={sc.id}
                  className="flex items-center justify-between px-2.5 py-1.5 border border-purple-500/35 bg-purple-500/8 text-purple-200"
                >
                  <span className="truncate">
                    Сценарий: {sc.name} (баланс {formatRubles(sc.outcome.balance)})
                  </span>
                  <button
                    type="button"
                    onClick={() => setScenarios((prev) => prev.filter((x) => x.id !== sc.id))}
                    className="text-purple-300 hover:text-white ml-2"
                    title="Удалить сценарий"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {office.journal.length === 0 ? (
                <div className="text-slate-500 text-center py-2">Решений пока не зафиксировано</div>
              ) : (
                office.journal.map((j, idx) => (
                  <div
                    key={`${j.at}-${idx}`}
                    className="flex items-start justify-between gap-2 text-slate-300 border-b border-slate-800/50 pb-1.5"
                  >
                    <span>{j.summary ?? j.type ?? 'Решение кабинета'}</span>
                    <span className="text-slate-500 tabular-nums shrink-0">м.{j.at}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
