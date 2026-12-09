# Что изменилось в движке и что нужно сделать в UI

Документ для команды `FactSymUI`. Движок живёт в репозитории `danmas/AviaComponent`,
каталог `SIM`. Наш UI (`FactSymUILocal`) — эталон; при расхождении прав движок и он.

Дата: 2026-12-09. Версия нашего UI: **0.58.0**.

---

## 1. Коротко: три вещи, которые ломали экран

До этих правок их сборка на живом движке **падала в белый экран** сразу после
создания сессии. Проверено прогоном в браузере:

```
Uncaught TypeError: Cannot read properties of null (reading 'onTime')
```

| Что было | Что стало | Симптом до правки |
|---|---|---|
| `outcome` читали как объект | `outcome: FilmOutcome \| null` | Белый экран после `POST /sessions` |
| `{type:'purchase', typeId}` | `{type:'buy', areaId, typeId}` | `400 Решение кабинета: взять, отклонить, купить или запустить` |
| время вёл локальный шаг `advance` | время ведут часы `GET /clock` | `409 Партия идёт: время двигается само` |

---

## 2. `outcome` может быть `null` — обязательно проверять

Сервер отдаёт итог партии только когда партия завершена. Пока играете —
`outcome: null`. Это не ошибка сервера: считать итог заранее значило бы объявить
результат до решений руководителя.

**Правильно:**

```ts
function outcomeOrZero(outcome: FilmOutcome | null | undefined): FilmOutcome {
  return outcome ?? { balance: 0, onTime: 0, missed: 0, penalties: 0 };
}

// при обновлении состояния
setOffice((prev) => ({
  ...prev,
  outcome: {
    ...outcomeOrZero(prev.outcome),
    balance: nextBalance,
    onTime: outcomeOrZero(prev.outcome).onTime + onTimeInc,
  },
}));
```

**Неправильно** (роняет экран):

```ts
outcome: { ...prev.outcome, balance, onTime: prev.outcome.onTime + inc }
if (office.outcome.onTime >= 2) { ... }
```

Правки уже внесены в `src/types/sim.ts`, `src/components/office/DirectorOfficeView.tsx`,
`src/utils/gameAssets.tsx`.

---

## 3. Решения кабинета: точные тела запросов

`POST /v1/sessions/:id/office`

```ts
// взять заказ — term ОБЯЗАТЕЛЕН
{ type: 'take', offerId: string, term: 'short' | 'mid' | 'long', at: number }

// отклонить
{ type: 'reject', offerId: string, at: number }

// купить станок: НЕ purchase! Нужен areaId
{ type: 'buy', areaId: string, typeId: string, at: number }

// запустить в производство
{ type: 'launch', orderId: string, at: number }
```

`areaId` берите из `office.purchases[i].areaId` — он уже приходит в ответе.

`at` — **всегда** `office.minute` из последнего ответа сервера. Не считайте
`shift * 720`: внутри смены эти числа расходятся, и решение уйдёт в прошлое
(сервер его отклонит).

Отказы, которые вы теперь увидите как норму:

- `400 Срок обещания: short, mid или long.` — `take` без `term`
- `400 Решение кабинета: взять, отклонить, купить или запустить.` — `purchase`
- `409 Покупка отклонена: на счёте N, цена M.` — денег не хватает (это ответ
  бизнес-логики, а не поломка контракта)
- `409 Партия идёт: время двигается само.` — попытка `advance` при идущих часах

---

## 4. Главное: время ведут часы, а не кнопка

В живом режиме минуту пишет **только** сервер. Локальный таймер и `GET /clock`
вместе дают двух хозяев у одной минуты: экран дёргается, показания расходятся.

Три ручки:

```ts
POST /v1/sessions/:id/start   → ClockState   // пустить часы
POST /v1/sessions/:id/pause   → ClockState   // остановить, прожитые минуты сохраняются
GET  /v1/sessions/:id/clock   → ClockState   // текущее состояние
```

```ts
interface ClockState {
  running: boolean;          // единственная правда о том, идёт ли время
  minute: number;
  currentShift: number;
  horizonShifts: number;
  minutesPerSecond: number;  // темп: 0.2 мин/с = 720 минут за час
}
```

Порядок при стыковке:

1. `POST /sessions` → `{ id, currentShift, horizonShifts }`
2. `POST /sessions/:id/start` → часы пошли, берём `minute` из ответа
3. Раз в секунду `GET /sessions/:id/clock`, минуту берём оттуда
4. Кнопка «Пауза» → `POST /pause`, «Продолжить» → `POST /start`
5. Состояние кнопки берётся из `running` в ответе, **не** из факта нажатия:
   экран не должен утверждать «идёт», пока сервер это не подтвердил

`advance` в живой партии больше не работает (409). Он остался для оффлайн-режима
на встроенных наборах, где сервера нет вовсе.

Пример из нашего UI:

```ts
useEffect(() => {
  if (!liveSessionId) return;
  let cancelled = false;
  const poll = async () => {
    try {
      const next = await simApi.getClock(liveSessionId);
      if (cancelled) return;
      setClock(next);
      setOffice((prev) => ({ ...prev, minute: next.minute, shift: next.currentShift }));
    } catch {
      // один пропущенный опрос не повод гасить экран
    }
  };
  void poll();
  const timer = window.setInterval(() => void poll(), 1000);
  return () => { cancelled = true; window.clearInterval(timer); };
}, [liveSessionId]);
```

---

## 5. Наш опыт: две ошибки, которые дорого стоили

**Не опрашивайте часы, пока нет `liveSessionId`.** Иначе таймер крутится в
оффлайн-режиме и пишет минуту, которой на сервере нет.

**Не кладите `clock` в зависимости эффекта.** Если эффект подписывается на
`[liveSessionId, clock]`, он перезапускается каждую секунду, и WebSocket-поток
рвётся на каждом тике. Читайте часы через `ref` внутри тикера, а эффект держите
на `[liveSessionId]`.

**Уход из партии ставьте на паузу.** У нас переключение режима вызывает
`POST /pause`: партия не должна идти без наблюдателя — иначе директор
возвращается к смене, в которой всё случилось без него. Возврат время сам не
запускает: остановить безопасно, запустить без спроса — нет.

---

## 6. Что мы сделали в их репозитории

Изменённые файлы (всё собирается, `tsc --noEmit` чист):

- `src/api/client.ts` — `purchase` → `buy` (+`areaId`), добавлены
  `startClock` / `pauseClock` / `getClock`, импорт `ClockState`
- `src/types/sim.ts` — добавлен `ClockState`; `OfficeState.outcome` стал
  `FilmOutcome | null` с комментарием
- `src/components/office/DirectorOfficeView.tsx` — нормализатор `outcomeOrZero`,
  тикер часов раз в секунду, `handleToggleClock`, при создании сессии часы
  пускаются сразу, кнопка шага смены в живом режиме заменена на «Пуск / Пауза
  партии» (`data-testid="party-clock-toggle"`)
- `src/components/office/GameDirectorDeskPresentation.tsx` — те же пропсы часов
  в игровой презентации
- `src/utils/gameAssets.tsx` — чтение `outcome` через `?.` и `?? 0`

---

## 7. Как проверить у себя

```bash
# 1. сборка и типы
npm run lint     # tsc --noEmit
npm run build

# 2. положить сборку на движок
cd C:/ERV/SMK/AviaComponent/SIM
rm -rf ui/dist && cp -r ../../FactSymUI/dist ui/dist
npm run api:dist        # http://127.0.0.1:3477 — API + ваш экран

# 3. открыть http://127.0.0.1:3477/#/office, нажать «Стыковка /v1» → POST /v1/sessions
```

Что должно быть видно в журнале сети после стыковки:

- `POST /v1/sessions` → `POST /v1/sessions/:id/office` → `POST /v1/sessions/:id/start`
- дальше `GET /v1/sessions/:id/clock` **раз в секунду**
- при нажатии «Пауза партии» — `POST /v1/sessions/:id/pause`, и `/clock`
  продолжает опрашиваться, но минута стоит
- ни одного `POST /v1/sessions/:id/advance` в живом режиме

Что должно быть видно на экране: минута растёт сама, без нажатий; белого экрана
после стыковки нет; в консоли нет `Cannot read properties of null`.

---

## 8. Если что-то расходится

Наш UI и спека — эталон. Если поведение движка кажется неверным, сначала
сверьтесь с `openspec/changes/` в `AviaComponent` (в частности
`sim-single-clock`, `sim-record-party-modes`), затем напишите нам: правку
делаем в движке и в нашем UI, после чего отдаём вам дифф. Обратный порядок
(правка в UI под старый движок) уже один раз закончился белым экраном.
