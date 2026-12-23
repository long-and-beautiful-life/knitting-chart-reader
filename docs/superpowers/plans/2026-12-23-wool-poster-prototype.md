# Прототип Rowline «Шерстяной плакат» — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Заменить вид прототипа рабочего экрана на стиль «шерстяной плакат», добавить несколько схем с акцентным цветом и фактурой и доску образцов, сохранив всё прежнее поведение.

**Architecture:** Поведение одной схемы (`chart.ts`, жесты и закрепление ряда в `ChartView.tsx`, клавиши, wake lock, диалог перехода) переиспользуется. Состояние становится списком схем в новом `store.ts`. Вид собирается заново из SVG-примитивов (`art.tsx`, `Sheep.tsx`, `textures.ts`) в двух экранах — `WorkScreen.tsx` и `Board.tsx`; старые `variants.tsx` и `prototype.css` удаляются.

**Tech Stack:** React 19, TypeScript, Vite, чистый CSS и inline SVG. Новых зависимостей нет.

**Spec:** `docs/superpowers/specs/2026-12-23-wool-poster-prototype-design.md`. Наброски: `.superpowers/brainstorm/51706-1798035629/content/{wool-poster,swatch-board,swatch-textures}.html` (локальные, не в git) — из них берутся SVG-пути, фильтры и CSS как отправная точка.

## Global Constraints

- Код одноразовый, каждый файл начинается с комментария `// PROTOTYPE — throwaway`. Автотестов нет (так решено в спеке); каждая задача проверяется сборкой, линтером и скриншотом.
- Проверка сборки в каждой задаче: `npm run build && npm run lint` — без ошибок.
- Скриншот: `npm run prototype` в фоне, затем `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --virtual-time-budget=4000 --window-size=W,H --screenshot=/tmp/rl-shots/NAME.png URL`. Планшет — `1180,820`, телефон — `390,844`. Скриншот нужно открыть и посмотреть.
- Никаких новых зависимостей и сетевых шрифтов. Цифры — `Futura, "Avenir Next", sans-serif`; русский текст — `"Avenir Next", Avenir, "Helvetica Neue", sans-serif`.
- Цвета: бумага `#f4ecdc`, лист схемы `#fbf6ea`, тушь `#1b1815`, горчица `#e9a91f`, горчичный текст `#c08407`, кремовый текст на цвете `#fbf6ea`.
- Палитра акцентов: `#e0392b` томат, `#2f5d9e` синий, `#2f6b4f` хвоя, `#c4622d` ржавчина, `#e27a9b` розовый, `#8c3f6e` слива, `#2f8c8c` морская волна, `#3a3836` уголь.
- Неровный край делается только внутри SVG (атрибут `filter` на SVG-элементах), не через CSS `filter: url()` на HTML: в Safari на iPad это ненадёжно. Внутри трансформируемого слоя схемы фильтров нет вообще.
- Серых подложек, рамок-карточек и стандартных скруглённых кнопок быть не должно.
- Тёмной темы нет: `prefers-color-scheme` не используется.
- При `prefers-reduced-motion: reduce` все переходы отключены.
- Коммиты: шаги «Commit» выполняются только с согласия владелицы (её правило — коммит по просьбе). Сообщения на русском, как в истории.

## Review Focus

Автотестов нет, поэтому каждая строка закреплена ручной проверкой в задаче-владельце.

1. **В `localStorage` мусор или состояние старого прототипа** → приложение молча стартует с пятью демо-схемами, а не падает (задача 1).
2. **Активный ряд утащили пальцем за край экрана** → нить уходит за тот же край, кнопка возврата к ряду видна и возвращает (задача 4).
3. **Поворот устройства посреди работы** → раскладка меняется, ряд тот же, нить снова сидит на мазке (задача 4).
4. **Состояние «готово» и самый первый ряд** → клубок неактивен и подписан «Готово», овца целиком одета; на ряду 1 «назад» неактивен, овца голая, «связано 0 из 107 пар» (задачи 2 и 5).
5. **Светлый акцент (розовый) и тёмный (уголь)** → кремовый текст на клубке и номер на бумаге читаются; значки ряда читаются сквозь мазок при любом акценте (задачи 2 и 4).

---

### Task 1: Данные — несколько схем, цвет, фактура, прогресс

**Files:**
- Create: `src/prototype/palette.ts`, `src/prototype/store.ts`
- Modify: `src/prototype/chart.ts`, `src/prototype/shared.tsx` (убрать `useKnit`, `Saved`, `KEY`; типы `Highlight`, `PanelSide` переезжают в `store.ts`), `src/prototype/variants.tsx`, `src/prototype/ChartView.tsx` (импорт типа), `src/App.tsx`

**Interfaces:**
- Produces, `chart.ts`:
  - `pairsDone(a: Active): number` — `DONE` → `ROW_COUNT`, иначе `(a - CHART.firstPrinted) / CHART.step` (ряд 137 → 68).
  - `progress(a: Active): number` — `pairsDone(a) / ROW_COUNT`.
- Produces, `palette.ts`:
  - `ACCENTS: readonly string[]` — восемь значений из Global Constraints в том же порядке.
  - `type Texture = 'stockinette' | 'garter' | 'rib' | 'rice' | 'cable' | 'aran' | 'honeycomb'`; `TEXTURES: readonly Texture[]`.
  - `pickUnused<T>(all: readonly T[], used: readonly T[], rnd?: () => number): T` — случайный из неиспользованных; если все использованы — случайный из всех.
  - `tiltFor(id: string): number` — постоянный для id наклон в градусах в диапазоне −2.5…2.5.
- Produces, `store.ts`:
  - `type Highlight = 'ruler' | 'focus' | 'progress'`; `type PanelSide = 'right' | 'left'`.
  - `type Knitting = { id: string; title: string; accent: string; texture: Texture; active: Active; savedAt: string }`.
  - `useKnit()` возвращает `{ charts: Knitting[]; current: Knitting; highlight; panelSide; saveError: boolean; forward(); back(); jump(n: number); open(id: string); setHighlight(h); setPanelSide(s) }`. `forward/back/jump` меняют `current.active` и его `savedAt`; `open` меняет текущую схему.
  - `type Knit = ReturnType<typeof useKnit>`.
- Ключ хранения: `PROTOTYPE-rowline-wool-v1`. Форма: `{ charts, currentId, highlight, panelSide }`.

- [ ] **Step 1:** Добавить `pairsDone` и `progress` в `chart.ts`.
- [ ] **Step 2:** Написать `palette.ts`.
- [ ] **Step 3:** Написать `store.ts`. Посев при первом запуске — пять схем в этом порядке, цвет и фактура через `pickUnused` без повторов, `currentId: 'back'`:

  | id | title | active |
  |---|---|---|
  | `back` | Свитер с косами · Спинка | 137 |
  | `sleeve` | Свитер с косами · Рукав | 41 |
  | `socks` | Носки «Конфетти» | `DONE` |
  | `hat` | Шапка с аранами | 11 |
  | `house` | Домик, жаккард | 87 |

  Загрузка: если JSON не разбирается, `charts` не непустой массив или `currentId` не найден среди схем — вернуть посев. Значения по умолчанию: `highlight: 'focus'`, `panelSide: 'right'`. Ошибка записи выставляет `saveError`, как в старом `useKnit`.
- [ ] **Step 4:** Перевести `shared.tsx`, `variants.tsx`, `ChartView.tsx`, `App.tsx` на новый `Knit` (`knit.active` → `knit.current.active`, `knit.savedAt` → `knit.current.savedAt`, `CHART.title` → `knit.current.title`). Вид пока старый.
- [ ] **Step 5:** `npm run build && npm run lint` — без ошибок.
- [ ] **Step 6:** Скриншот `http://localhost:5173/` 1180×820: старый экран, ряд 137. В консоли браузера или через временный `console.log` убедиться, что в хранилище пять схем с разными цветами и фактурами.
- [ ] **Step 7 (Review Focus 1):** Записать в `localStorage` под ключом `PROTOTYPE-rowline-wool-v1` строку `{"charts":"oops"}` и затем `not json`, перезагрузить: оба раза приложение открывается на «Спинке», ряд 137.
- [ ] **Step 8: Commit** — `Rowline: несколько схем, акцентный цвет и фактура в состоянии`.

---

### Task 2: Примитивы рисунка и галерея

**Files:**
- Create: `src/prototype/wool.css`, `src/prototype/art.tsx`, `src/prototype/Sheep.tsx`, `src/prototype/textures.ts`, `src/prototype/Gallery.tsx`
- Modify: `src/App.tsx` (при `?gallery` в адресе рендерить `<Gallery />`)

**Interfaces:**
- Produces, `art.tsx`:
  - `ArtDefs()` — один скрытый `<svg>` с фильтрами `#wp-rough` (feTurbulence `fractalNoise` 0.035, 2 октавы → feDisplacementMap scale 3.2) и `#wp-grain` (как в наброске). Рендерится один раз в корне.
  - `Grain()` — слой зерна на весь экран, `pointer-events: none`, умножение, прозрачность 0.55.
  - `YarnBall({ color, size, children }: { color: string; size: number; children?: ReactNode })` — SVG-клубок с витками; `children` — SVG-текст поверх.
  - `BackArrow({ size }: { size: number })` — неровный круг тушью со стрелкой вниз.
  - `BigNumber({ value, color, height }: { value: string; color: string; height: number })` — SVG-текст Futura bold с фильтром `#wp-rough`; ширина по содержимому.
- Produces, `Sheep.tsx`: `Sheep({ progress, color, width }: { progress: number; color: string; width: number })`. Вид сбоку, голова справа; свитер закрывает тело от шеи к хвосту на долю `progress` (0…1), по краю свитера — горчичная кромка. При 0 — голая с завитками, при 1 — одета целиком, кромки нет. Перерисовать аккуратнее наброска: без «воротника», похожего на клюв.
- Produces, `textures.ts`: `textureStyle(t: Texture): CSSProperties` — `backgroundImage` (и при необходимости `backgroundSize`) со светлым узором; сами узоры — из `swatch-textures.html`, ключи: `stockinette`→`.t-v`, `garter`→`.t-g`, `rib`→`.t-r`, `rice`→`.t-rice`, `cable`→`.t-cable`, `aran`→`.t-aran`, `honeycomb`→`.t-honey`. В узоре кос убрать невидимый отладочный путь из наброска.
- Produces, `wool.css`: переменные цветов из Global Constraints на `:root`, `--accent` задаётся инлайном на корне экрана; базовые шрифты; правило `@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }`.

- [ ] **Step 1:** Написать `wool.css`, `art.tsx`, `textures.ts`, `Sheep.tsx`.
- [ ] **Step 2:** Написать `Gallery.tsx` на кремовом фоне с зерном: овца при `progress` 0, 0.25, 0.64, 1; клубок с текстом «ДАЛЬШЕ / к 139-му» во всех восьми цветах; `BigNumber` «137» во всех восьми цветах; `BackArrow`; семь фактур на цветных прямоугольниках 186×150.
- [ ] **Step 3:** `npm run build && npm run lint`.
- [ ] **Step 4:** Скриншот `http://localhost:5173/?gallery` 1180×1600, посмотреть. Критерии: овца узнаётся как овца и растущий свитер читается; все семь фактур различимы между собой; края неровные, но текст на клубке ровный и чёткий.
- [ ] **Step 5 (Review Focus 4, 5):** По скриншоту: при `progress` 0 на овце нет свитера, при 1 нет белого тела; кремовый текст читается на розовом и на угле. Если на розовом не читается — затемнить розовый в `ACCENTS` (спека это разрешает) и переснять.
- [ ] **Step 6: Commit** — `Rowline: примитивы «шерстяного плаката» и галерея`.

---

### Task 3: Схема — мазок, нить, затухание

**Files:**
- Modify: `src/prototype/ChartView.tsx`, `src/prototype/wool.css`

**Interfaces:**
- Consumes: `Highlight` из `store.ts`.
- Produces: новые пропсы `ChartView`:
  - `accent: string`;
  - `onBand?: (b: { y: number } | null) => void` — координата нижнего края активного ряда в пикселях контейнера схемы (`(rowTop(active) + ROW_H) * t.s + t.ty`); `null` в состоянии `DONE`. Вызывается из `useLayoutEffect` при каждом изменении `t` или `active`.
  - остальные пропсы прежние. Классы `p-chart…` переименовать в `wp-chart…` и описать в `wool.css`.

- [ ] **Step 1:** Мазок: вместо прямоугольника и двух линий — один `<path>` горчицей `#e9a91f`, `opacity .85`, `mix-blend-mode: multiply`, от `-FAR` до `FAR*2` по ширине, с чуть волнистыми верхним и нижним краями (отклонение до 1.5 единиц схемы, шаг около 40, детерминированно от номера ряда). Высота мазка — `ROW_H` плюс по 2 единицы сверху и снизу. Без фильтров.
- [ ] **Step 2:** Нить: `<line>` цветом `accent` вдоль нижнего края мазка (`y = bottom + 2`), `vector-effect: non-scaling-stroke`, толщина 2.4, скруглённые концы.
- [ ] **Step 3:** Затухание «Фокус» — в цвет листа `#fbf6ea`: дальние строки с непрозрачностью 0.8, у ряда 0.35 (слабее наброска — так требует спека). «Прогресс» — заливка провязанных строк `accent` с непрозрачностью 0.12. «Линейка» — только мазок и нить. Картинка схемы — `mix-blend-mode: multiply` на подложке `#fbf6ea`. Удалить «след» (`trail`) и его стили.
- [ ] **Step 4:** Кнопка возврата к ряду: текст «к ряду N», тушью по бумаге, без серой пилюли — подчёркнутая надпись на кремовой плашке.
- [ ] **Step 5:** Реализовать `onBand`.
- [ ] **Step 6:** Временно передать `accent={knit.current.accent}` из старых `variants.tsx`; `npm run build && npm run lint`.
- [ ] **Step 7:** Скриншот 1180×820. Критерии: значки ряда 137 и число «137» справа от него читаются сквозь мазок; нить идёт под рядом; строки рядом с активной различимы.
- [ ] **Step 8: Commit** — `Rowline: мазок, нить и затухание на схеме`.

---

### Task 4: Рабочий экран в двух ориентациях

**Files:**
- Create: `src/prototype/WorkScreen.tsx`, `src/prototype/Thread.tsx`
- Modify: `src/App.tsx`, `src/prototype/wool.css`, `src/prototype/shared.tsx` (подписи)
- Delete: `src/prototype/variants.tsx`, `src/prototype/prototype.css`

**Interfaces:**
- Consumes: `Knit`, `ChartView` с `accent`/`onBand`, `ArtDefs`, `Grain`, `YarnBall`, `BackArrow`, `BigNumber`, `Sheep`, `pairsDone`, `progress`, `ROW_COUNT`.
- Produces:
  - `WorkScreen({ knit, wake, landscape, onMenu, onJump }: { knit: Knit; wake: WakeStatus; landscape: boolean; onMenu(): void; onJump(): void })`.
  - `Thread({ from, to, color }: { from: { x: number; y: number }; to: { x: number; y: number }; color: string })` — SVG на весь экран поверх всего, `pointer-events: none`; кривая от клубка с одной петлёй к точке `to`, фильтр `#wp-rough`. Координаты — в пикселях корня экрана.
  - В `shared.tsx`: `stepLabel(a: Active): string` — `к N-му` для следующего ряда, `последний ряд` на 213-м, пусто для `DONE`.

- [ ] **Step 1:** Альбомная раскладка по схеме из спеки: слева `ChartView` (`anchor={0.62}`, `initialZoom="fit"`, `zoomKey="PROTOTYPE-wool-zoom-L"`), справа колонка шириной `clamp(240px, 30vw, 320px)` без фона и границы. Сверху вниз: название схемы прописными горчичным текстом и `☰`; подпись «РЯД»; `BigNumber` (касание → `onJump`); «и N+1-й изнаночный» (на 213-м — «последний ряд»); `Sheep` с `progress(active)`; «связано N из 107 пар»; внизу `YarnBall` 136 px как кнопка «ДАЛЬШЕ» с `stepLabel` и `BackArrow` 56 px с подписью «назад». `panelSide === 'left'` зеркалит раскладку.
- [ ] **Step 2:** Портретная раскладка: сверху название и `☰`, под ними слева «РЯД» и `BigNumber` высотой около 64 px, справа маленькая `Sheep` и «связано N из 107 пар»; посередине `ChartView` (`initialZoom="readable"`, `zoomKey="PROTOTYPE-wool-zoom-P"`); снизу слева `BackArrow`, справа `YarnBall` 96 px. Учесть `env(safe-area-inset-*)`.
- [ ] **Step 3:** `Thread`: `from` — верхняя точка клубка, `to` — край схемы со стороны колонки на высоте из `onBand` (в портрете — правый край схемы). Позиции брать через `getBoundingClientRect` в `useLayoutEffect` и по `ResizeObserver` корня. Если `y` мазка вне видимой части схемы — `to.y` прижимается к ближнему краю схемы плюс 40 px наружу, чтобы нить уходила за край. При `DONE` нить не рисуется.
- [ ] **Step 4:** Состояния кнопок: «назад» неактивен на ряду 1; при `DONE` клубок неактивен, текст «ГОТОВО», вместо номера — слово «Готово» шрифтом русского текста. Номер при смене ряда даёт короткий «оттиск» (масштаб 1.06 → 1 за 200 мс, `key` по номеру). Сообщение об ошибке сохранения — тушью на горчичной плашке сверху.
- [ ] **Step 5:** `App.tsx`: `ArtDefs`, `Grain`, `WorkScreen`; выбор раскладки по `matchMedia('(orientation: landscape)')` и `?layout=A|B`, как раньше (`A` — портрет, `B` — альбом). Удалить `variants.tsx` и `prototype.css`. До задачи 5 меню нет: `onMenu={() => {}}`, а `onJump` открывает существующий `JumpDialog` (его вид правится в задаче 5).
- [ ] **Step 6:** `npm run build && npm run lint`.
- [ ] **Step 7:** Скриншоты 1180×820 и 390×844 (`?layout=A`). Критерии: ни одной серой панели; нить непрерывно идёт от клубка к мазку; номер — самый заметный элемент после схемы; ничего не обрезано.
- [ ] **Step 8 (Review Focus 2, 3, 5):** В обычном браузере: утащить схему так, чтобы ряд ушёл вверх за экран, затем вниз — нить уходит за соответствующий край, «к ряду 137» возвращает. Изменить размер окна из альбомного в портретный и обратно — ряд тот же, нить на мазке. В консоли поменять `accent` текущей схемы на `#e27a9b` и `#3a3836` — номер и текст клубка читаются.
- [ ] **Step 9: Commit** — `Rowline: рабочий экран «шерстяной плакат»`.

---

### Task 5: Меню, переход к ряду, «Деталь готова»

**Files:**
- Create: `src/prototype/Sheets.tsx`
- Modify: `src/prototype/shared.tsx` (`JumpDialog` — только классы), `src/App.tsx`, `src/prototype/wool.css`

**Interfaces:**
- Consumes: `Knit`, `WakeStatus`, `JumpDialog`, `Sheep`.
- Produces:
  - `Menu({ knit, wake, onClose, onJump, onBoard }: { knit: Knit; wake: WakeStatus; onClose(): void; onJump(): void; onBoard(): void })`.
  - `DoneScreen({ knit, onBoard }: { knit: Knit; onBoard(): void })` — показывается поверх рабочего экрана, когда `knit.current.active === DONE`.

- [ ] **Step 1:** Общий вид окон: лист цвета `#fbf6ea` с неровным SVG-краем на затемнённой бумаге (`rgb(27 24 21 / .35)`), без скруглённых серых кнопок. Основная кнопка — заливка `--accent` с кремовым текстом; второстепенная — подчёркнутый текст тушью. Переключатели — слова в ряд, выбранное подчёркнуто мазком горчицы.
- [ ] **Step 2:** `Menu`: название схемы; «Подсветка ряда» — Фокус / Прогресс / Линейка с прежними пояснениями; «Кнопки на планшете» — Слева / Справа; «Перейти к ряду…»; «Мои схемы»; строка «Сохранено на этом устройстве · дата» и текст о гаснущем экране из старого меню дословно.
- [ ] **Step 3:** `JumpDialog`: поведение и тексты подсказок не менять, только вид; рамка поля ввода — цвет `--accent`.
- [ ] **Step 4:** `DoneScreen`: `Sheep` с `progress={1}` шириной около 320 px, «Деталь готова», «Все ряды до 213-го провязаны», кнопки «Вернуться к 213-му» (`knit.back`) и «К моим схемам» (`onBoard`).
- [ ] **Step 5:** `App.tsx`: состояние открытого окна `'menu' | 'jump' | null`; `onBoard` пока закрывает окно.
- [ ] **Step 6:** `npm run build && npm run lint`.
- [ ] **Step 7 (Review Focus 4):** В браузере: открыть меню, переключить все три подсветки и сторону колонки (нить зеркалится); перейти к ряду 152 — подсказка «152-й идёт в паре с 151-м — откроется 151-й»; перейти к 213 и нажать «Дальше» — экран «Деталь готова», овца одета целиком; «Вернуться к 213-му» работает; перейти к 1 — «назад» неактивен, овца голая, «связано 0 из 107 пар». Скриншоты меню и «Деталь готова» 1180×820.
- [ ] **Step 8: Commit** — `Rowline: меню, переход к ряду и «Деталь готова» в новом стиле`.

---

### Task 6: Доска «Мои схемы» и навигация

**Files:**
- Create: `src/prototype/Board.tsx`
- Modify: `src/App.tsx`, `src/prototype/wool.css`, `README.md`

**Interfaces:**
- Consumes: `Knit`, `Knitting`, `progress`, `pairsDone`, `textureStyle`, `tiltFor`, `YarnBall`, `CHART`, `DONE`.
- Produces: `Board({ knit, onOpen }: { knit: Knit; onOpen(id: string): void })`.

- [ ] **Step 1:** Образец `Swatch`: SVG. Пунктирный контур всего образца; цветная часть высотой `progress(active)` от высоты образца, снизу вверх, с неровным краем (`#wp-rough`) и узором фактуры (узор — `<foreignObject>` с `textureStyle` либо SVG-`<pattern>` с теми же путями; выбрать то, что корректно рисуется в Safari); на верхнем крае — ряд петель цветом схемы и деревянная спица (`#b68845`, головка `#8c6530`), выступающая за края. При `DONE` — образец целиком, без пунктира, петель и спицы. При `progress` 0 — только пунктир и спица у нижнего края.
- [ ] **Step 2:** Бирка: кремовая карточка `#fffaf0` с дырочкой и лёгкой тенью, повёрнута на `-tiltFor(id)`, перекрывает нижний правый угол образца. Строки: название полужирным; «ряд **N** из 213» (N цветом схемы) либо «**готово** · 213 рядов». Размеров образцов три (например 232×250, 190×176, 132×150), выбираются по id детерминированно; наклон — `tiltFor(id)`.
- [ ] **Step 3:** Доска: заголовок «Мои схемы» крупно тушью и сводка горчичным текстом «5 схем · 1 готова» (числа считаются); образцы в свободной раскладке с переносом, последним — пустой пунктирный «+ Новая схема» с `aria-disabled`, без действия. У текущей схемы подпись «вяжу сейчас» цветом схемы и нить от образца к маленькому `YarnBall` (60 px) в нижнем левом углу доски. На ширине 1180×820 шесть плиток помещаются без прокрутки; на телефоне доска прокручивается, плитки в две колонки.
- [ ] **Step 4:** Навигация в `App.tsx`: состояние `view: 'work' | 'board'`, при запуске `'work'`. «Мои схемы» в меню и «К моим схемам» на `DoneScreen` → `'board'`. Касание образца → `knit.open(id)` и `'work'`. `useKeys` действует только в `'work'`.
- [ ] **Step 5:** `README.md`: обновить разделы «Статус» и «Что уже решено» под новый вид (стиль «шерстяной плакат», доска образцов, акцентный цвет схемы, тёмной темы нет), упомянуть `?gallery` и `?layout=A|B`.
- [ ] **Step 6:** `npm run build && npm run lint`.
- [ ] **Step 7:** Скриншоты доски 1180×820 и 390×844. Критерии: пять образцов разного цвета и фактуры, у «Носков» нет спицы, у «Спинки» связано около двух третей и стоит «вяжу сейчас», бирки не закрывают чужие образцы, плюс выглядит неактивным.
- [ ] **Step 8:** Сквозная проверка в браузере: доска → «Рукав» → рабочий экран в цвете рукава на ряду 41 → три шага вперёд → меню → «Мои схемы» → на бирке рукава ряд 47, «вяжу сейчас» переехало на рукав → перезагрузка страницы открывает рукав на ряду 47. Затем `npm run build && npm run lint` ещё раз и финальные скриншоты рабочего экрана в обеих ориентациях.
- [ ] **Step 9: Commit** — `Rowline: доска образцов и навигация между схемами`.

---

## После плана

Проверка, которую может сделать только владелица: iPad на подставке и телефон, вязание по тестовой схеме. Вопросы из спеки: осталось ли ощущение «души»; не мешают ли нить и мазок читать ряд; не надоедает ли движение.
