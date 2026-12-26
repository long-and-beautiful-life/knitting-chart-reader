// Доска «Мои схемы»: по изделиям (стопки под булавкой и одиночные образцы) или плоско — каждая схема образцом с биркой.
import { type CSSProperties, useLayoutEffect, useRef } from 'react'
import { type BoardView, type Chart, DONE, type Project } from '../model/types.ts'
import type { Library } from '../storage/library.ts'
import { ACCENTS, accentVars, INK } from '../style/palette.ts'
import { ROUGH } from '../style/PaperDefs.tsx'
import { chartTitle } from '../work/labels.ts'
import { BigNumber } from '../work/art/BigNumber.tsx'
import { type BoardItem, boardItems, projectBoard, shortTitle, stackTag } from './groups.ts'
import { InstallHint } from '../install/InstallHint.tsx'
import { Pin } from './Pin.tsx'
import { knitSeed, swatchLayout } from './swatch.ts'
import { Swatch } from './Swatch.tsx'
import { boardSummary, swatchTag } from './text.ts'
import { flightName } from './transition.ts'
import './board.css'

type Props = {
  library: Library
  /** Доска одного изделия (нырок в стопку); без него — главная доска. */
  projectId?: string
  onOpen: (chartId: string) => void
  onView: (view: BoardView) => void
  onOpenProject: (projectId: string) => void
  onUp: () => void
  onNew: () => void
  /** Лист «Изделие» на доске изделия. */
  onEditProject: () => void
  /** Лист «Резервная копия» с главной доски. */
  onBackup: () => void
  /** Изделие, с доски которого вернулись, — на его стопку ставим фокус. */
  returnTo?: string | null
  /** Прокрутка главной доски между визитами (доска перемонтируется при каждой смене). */
  mainScroll?: { current: number }
}

export function Board({ library, projectId, onOpen, onView, onOpenProject, onUp, onNew, onEditProject, onBackup, returnTo, mainScroll }: Props) {
  const { charts, projects, settings } = library
  // Изделие пропало (удалили) — показываем главную доску.
  const inProject = projectId === undefined ? null : projectBoard(charts, projects, projectId)
  const current = charts.find((c) => c.id === settings.lastChartId)
  const knitting = !!current?.calibration && current.active !== DONE
  const root = useRef<HTMLElement>(null)
  const slot = useRef<HTMLDivElement>(null)

  // При входе: доска изделия — фокус на «← Мои схемы»; главная — прежняя прокрутка и фокус на стопке, откуда вернулись.
  useLayoutEffect(() => {
    const el = root.current!
    if (inProject) {
      el.querySelector<HTMLElement>('.board-up')?.focus()
      return
    }
    if (mainScroll) el.scrollTop = mainScroll.current
    if (returnTo) el.querySelector<HTMLElement>(`[data-project="${CSS.escape(returnTo)}"]`)?.focus()
    const remember = () => {
      if (mainScroll) mainScroll.current = el.scrollTop
    }
    el.addEventListener('scroll', remember, { passive: true })
    return () => el.removeEventListener('scroll', remember)
    // Только при монтировании: доска перемонтируется ключом при каждой смене.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Липкая шапка: при прокрутке сжимается в бумажную полосу. Место под полную шапку (slot) держим постоянным —
  // иначе сжатие сдвигало бы образцы под пальцем. Высоту и признак ставим прямо в DOM: React этих атрибутов не знает.
  useLayoutEffect(() => {
    const el = root.current!
    const s = slot.current!
    const head = s.firstElementChild as HTMLElement
    const onScroll = () => s.toggleAttribute('data-stuck', el.scrollTop > 10)
    // Полную высоту меряем в развёрнутом виде и без переходов (при повороте и смене ширины — заново).
    const remeasure = () => {
      s.classList.add('measuring')
      s.removeAttribute('data-stuck')
      s.style.height = ''
      s.style.height = `${head.offsetHeight}px`
      onScroll()
      void head.offsetHeight
      s.classList.remove('measuring')
    }
    const ro = new ResizeObserver(remeasure)
    ro.observe(el)
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', onScroll)
    }
  }, [])

  const items = inProject
    ? inProject.charts.map((chart): BoardItem => ({ kind: 'swatch', chart }))
    : boardItems(charts, projects, settings.boardView, current?.id ?? null)
  // Порядок листов в стопке при перелёте: текущая — сверху (иначе — порядок старого вида).
  const flightOrder = items
    .flatMap((i) => (i.kind === 'stack' ? i.charts.map((c, n) => `::view-transition-group(${flightName(c.id)}){z-index:${n + 1}}`) : []))
    .join('')
  return (
    <main ref={root} className="board" aria-label={inProject?.project.name ?? 'Мои схемы'}>
      {flightOrder && <style>{flightOrder}</style>}
      <div ref={slot} className="board-head-slot">
      <header className="board-head">
        {/* Бумажная полоса с рваным нижним краем — видна, только когда шапка прилипла. */}
        <div className="board-head-paper" aria-hidden>
          <svg preserveAspectRatio="none">
            <rect width="100%" height="100%" fill={STRIP} filter={ROUGH} />
          </svg>
        </div>
        {inProject ? (
          <div className="board-title">
            <div className="head-links">
              <button type="button" className="btn-up board-up" onClick={onUp}>
                ← Мои схемы
              </button>
              <button type="button" className="btn-link" onClick={onEditProject} aria-label={`Изменить изделие «${inProject.project.name}»`}>
                Изменить
              </button>
            </div>
            <h1 aria-label={inProject.project.name}>
              <BigNumber value={inProject.project.name} color={INK} height={44} />
            </h1>
          </div>
        ) : (
          <h1 aria-label="Мои схемы">
            <BigNumber value="Мои схемы" color={INK} height={44} />
          </h1>
        )}
        <div className="board-side">
          <div className="board-tools">
            {!inProject && (
              <div className="board-toggle" role="group" aria-label="Вид доски">
                {VIEWS.map((v) => (
                  <button key={v.key} type="button" className={settings.boardView === v.key ? 'on' : ''} aria-pressed={settings.boardView === v.key} onClick={() => onView(v.key)}>
                    {v.label}
                  </button>
                ))}
              </div>
            )}
            {/* Постоянная кнопка: новая схема — всегда с доски, где бы ни стояла прокрутка. */}
            <button type="button" className="btn-pill board-add" onClick={onNew}>
              + Новая схема
            </button>
          </div>
          <div className="board-meta">
            {items.length > 0 && <span className="board-sum">{inProject ? inProject.summary : boardSummary(charts)}</span>}
            {!inProject && (
              <button type="button" className="btn-link" onClick={onBackup}>
                Резервная копия
              </button>
            )}
          </div>
        </div>
      </header>
      </div>

      <div className="board-grid">
        {items.map((item) =>
          item.kind === 'stack' ? (
            <Stack
              key={`p:${item.project.id}`}
              item={item}
              knitting={item.current && knitting}
              onOpen={onOpenProject}
            />
          ) : (
            <SwatchCard
              key={`c:${item.chart.id}`}
              chart={item.chart}
              // На главной доске имя изделия — отдельной мелкой строкой бирки: длинное «Изделие · Схема» в бирку не влезает.
              project={inProject ? undefined : projects.find((p) => p.id === item.chart.projectId)}
              current={item.chart.id === current?.id}
              onOpen={onOpen}
            />
          ),
        )}
        {/* Пустая доска: приглашение и плитка. Когда схемы есть, новая заводится кнопкой в шапке. */}
        {items.length === 0 && (
          <div className="board-empty">
            <p>{inProject ? 'В этом изделии пока нет схем.' : 'Здесь будут висеть ваши схемы — вязаными образцами.'}</p>
            <button type="button" className="board-new" onClick={onNew}>
              <span aria-hidden>+</span>
              {inProject ? 'Новая схема' : 'Добавить первую'}
            </button>
            <p className="board-empty-hint">Нужна картинка схемы — PNG или JPEG. Строки приложение найдёт само.</p>
          </div>
        )}
      </div>

      <InstallHint />
    </main>
  )
}

/** Полоса прилипшей шапки: чуть светлее бумаги, как бирки. */
const STRIP = '#f9f2e4'

const VIEWS: { key: BoardView; label: string }[] = [
  { key: 'byProject', label: 'По изделиям' },
  { key: 'flat', label: 'Плоско' },
]

/** Сдвиг каждого следующего образца в стопке, px. */
const STACK_STEP = 9

type StackProps = {
  item: Extract<BoardItem, { kind: 'stack' }>
  knitting: boolean
  onOpen: (projectId: string) => void
}

/** Стопка схем одного изделия под булавкой. Образцы целые, текущая сверху. Касание — доска изделия. */
function Stack({ item, knitting, onOpen }: StackProps) {
  const top = item.charts.at(-1)!
  const base = swatchLayout(top, false)
  const whole = { ...base, knitH: base.h, done: true, needle: false, knitting: false }
  const n = item.charts.length
  const tag = stackTag(item.project, n)
  const flip = base.tilt < 0 ? -1 : 1
  return (
    <button
      type="button"
      className="stack"
      data-project={item.project.id}
      onClick={() => onOpen(item.project.id)}
      aria-label={`${tag.title}, ${tag.text}${knitting ? ', вяжу сейчас' : ''}`}
      // Размеры — числами в CSS-переменных: на телефоне стопка ужимается целиком (--k в board.css).
      style={{ ...accentVars(top.accent), '--w': base.w, '--h': base.h, '--n': n, '--step': STACK_STEP } as CSSProperties}
    >
      {item.charts.map((chart, i) => (
        <span
          key={chart.id}
          className="stack-sheet"
          style={{ '--off': n - 1 - i, transform: `rotate(${((i === n - 1 ? -2 : 2.5) * flip).toFixed(1)}deg)`, viewTransitionName: flightName(chart.id) } as CSSProperties}
        >
          <Swatch layout={whole} color={ACCENTS[chart.accent].hex} texture={chart.texture} seed={knitSeed(chart.id)} />
        </span>
      ))}
      <span className="stack-pin">
        <Pin />
      </span>
      <span className="swatch-tag stack-tag" aria-hidden style={{ transform: `rotate(${(-2 * flip).toFixed(1)}deg)` }}>
        {knitting && <small className="swatch-now">вяжу сейчас</small>}
        <b>{tag.title}</b>
        <i>{tag.text}</i>
      </span>
    </button>
  )
}

type CardProps = {
  chart: Chart
  /** Изделие — мелкой строкой бирки (главная доска); на доске изделия его нет, оно в заголовке. */
  project?: Project
  current: boolean
  onOpen: (id: string) => void
}

function SwatchCard({ chart, project, current, onOpen }: CardProps) {
  const layout = swatchLayout(chart, current)
  const title = project ? chartTitle(chart, project) : shortTitle(chart)
  // Схема, названная как изделие, — одно слово, без повтора (как в chartTitle).
  const over = project && project.name !== chart.name ? project.name : null
  const tag = swatchTag(chart.calibration, chart.active)
  return (
    <button
      type="button"
      className="swatch"
      data-start={layout.knitH < 48 || undefined}
      style={{ ...accentVars(chart.accent), width: layout.w, transform: `rotate(${layout.tilt.toFixed(2)}deg)`, viewTransitionName: flightName(chart.id) } as CSSProperties}
      onClick={() => onOpen(chart.id)}
      aria-label={`${title}, ${tag.text}${layout.knitting ? ', вяжу сейчас' : ''}`}
    >
      <Swatch layout={layout} color={ACCENTS[chart.accent].hex} texture={chart.texture} seed={knitSeed(chart.id)} />
      <span className="swatch-tag" style={{ transform: `rotate(${(-layout.tilt * 1.4).toFixed(2)}deg)` }}>
        {layout.knitting && <small className="swatch-now">вяжу сейчас</small>}
        {over && <small className="swatch-over">{over}</small>}
        <b>{chart.name}</b>
        <i>
          {tag.before}
          <em>{tag.status}</em>
          {tag.after}
        </i>
      </span>
    </button>
  )
}
