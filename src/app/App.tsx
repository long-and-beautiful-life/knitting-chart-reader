import { lazy, Suspense, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Board } from './board/Board.tsx'
import { browserTransitionEnv, withTransition } from './board/transition.ts'
import { DONE } from './model/types.ts'
import { type NavAction, navigate, startView, type View } from './navigation.ts'
import { SaveError } from './SaveError.tsx'
import { libraryStore, useLibrary } from './storage/useLibrary.ts'
import { Grain, PaperDefs } from './style/PaperDefs.tsx'
import { DoneScreen } from './work/DoneScreen.tsx'
import { chartTitle } from './work/labels.ts'
import { JumpDialog } from './work/sheets/JumpDialog.tsx'
import { Menu } from './work/sheets/Menu.tsx'
import { useKeys } from './work/useKeys.ts'
import { useWakeLock } from './work/useWakeLock.ts'
import { wakeText } from './work/wakeLock.ts'
import { WorkScreen } from './work/WorkScreen.tsx'

// Страница сверки стиля, в основной бандл не входит.
const Gallery = lazy(() => import('./gallery/Gallery.tsx').then((m) => ({ default: m.Gallery })))

export function App() {
  const gallery = new URLSearchParams(location.search).has('gallery')
  return (
    <>
      <PaperDefs />
      {gallery ? (
        <Suspense>
          <Gallery />
        </Suspense>
      ) : (
        <Screens />
      )}
      <Grain />
    </>
  )
}

function Screens() {
  const { library, saveError, savedAt } = useLibrary()
  const [view, setView] = useState<View>(() => startView(library.settings.lastChartId))
  const [sheet, setSheet] = useState<'menu' | 'jump' | null>(null)
  const current = library.charts.find((c) => c.id === library.settings.lastChartId)
  const project = current && library.projects.find((p) => p.id === current.projectId)
  const go = (action: NavAction) => setView((v) => navigate(v, action))
  // Откуда вернулись на главную доску — туда ставим фокус; где была прокрутка главной доски — туда и вернёмся.
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const mainScroll = useRef(0)
  // Смена вида доски и нырок — с перелётом образцов: React применяет смену синхронно внутри перехода.
  const fly = (update: () => void) => withTransition(browserTransitionEnv(), () => flushSync(update))
  // Изделие пропало (удалили) — доска изделия превращается в главную.
  const boardProject = view.screen === 'project' && library.projects.some((p) => p.id === view.projectId) ? view.projectId : undefined
  const working = view.screen === 'work' && current !== undefined
  // Клавиши — только на рабочем экране без листов и не в «готово»; экран не гаснет, пока открыта схема.
  useKeys(working && current.active !== DONE && sheet === null, libraryStore.forward, libraryStore.back)
  const wake = useWakeLock(working)
  const toBoard = () => {
    setSheet(null)
    go({ type: 'myCharts' })
  }

  let screen
  if (view.screen === 'work' && current && current.active === DONE) {
    screen = <DoneScreen chart={current} project={project} onBack={libraryStore.back} onBoard={toBoard} />
  } else if (view.screen === 'work' && current) {
    screen = (
      <>
        <WorkScreen
          chart={current}
          project={project}
          highlight={library.settings.highlight}
          columnSide={library.settings.columnSide}
          onForward={libraryStore.forward}
          onBack={libraryStore.back}
          onJump={() => setSheet('jump')}
          onMenu={() => setSheet('menu')}
        />
        {sheet === 'menu' && (
          <Menu
            title={chartTitle(current, project)}
            accent={current.accent}
            highlight={library.settings.highlight}
            columnSide={library.settings.columnSide}
            savedAt={savedAt}
            saveError={saveError}
            wake={wakeText(wake)}
            onHighlight={libraryStore.setHighlight}
            onColumnSide={libraryStore.setColumnSide}
            onJump={() => setSheet('jump')}
            onBoard={toBoard}
            onClose={() => setSheet(null)}
          />
        )}
        {sheet === 'jump' && (
          <JumpDialog
            cal={current.calibration}
            active={current.active}
            accent={current.accent}
            onJump={libraryStore.jump}
            onClose={() => setSheet(null)}
          />
        )}
      </>
    )
  } else {
    screen = (
      <Board
        key={boardProject ?? 'main'}
        library={library}
        projectId={boardProject}
        returnTo={returnTo}
        mainScroll={mainScroll}
        onView={(v) => fly(() => libraryStore.setBoardView(v))}
        onOpenProject={(projectId) =>
          fly(() => {
            setReturnTo(null)
            go({ type: 'openProject', projectId })
          })
        }
        onUp={() =>
          fly(() => {
            setReturnTo(boardProject ?? null)
            go({ type: 'up' })
          })
        }
        onOpen={(id) => {
          libraryStore.open(id)
          go({ type: 'openChart' })
        }}
      />
    )
  }
  return (
    <>
      {screen}
      {saveError && <SaveError />}
    </>
  )
}
