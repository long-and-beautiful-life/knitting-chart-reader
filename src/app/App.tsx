import { lazy, Suspense, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Board } from './board/Board.tsx'
import { browserTransitionEnv, withTransition } from './board/transition.ts'
import { type Chart, DONE, isReady, type ReadyChart } from './model/types.ts'
import { boardOf, type NavAction, navigate, startView, type View } from './navigation.ts'
import { SaveError } from './SaveError.tsx'
import { removeImages } from './storage/cleanup.ts'
import { deleteImage, putImage } from './storage/images.ts'
import { randomId } from './storage/store.ts'
import { libraryStore, useLibrary } from './storage/useLibrary.ts'
import { Grain, PaperDefs } from './style/PaperDefs.tsx'
import { DoneScreen } from './work/DoneScreen.tsx'
import { chartTitle } from './work/labels.ts'
import { JumpDialog } from './work/sheets/JumpDialog.tsx'
import { Menu } from './work/sheets/Menu.tsx'
import { useKeys } from './work/useKeys.ts'
import { useWakeLock } from './work/useWakeLock.ts'
import { wakeText } from './work/wakeLock.ts'
import { ChartSheet } from './edit/ChartSheet.tsx'
import { ProjectSheet } from './edit/ProjectSheet.tsx'
import { BackupSheet } from './backup/BackupSheet.tsx'
import { CalibrateScreen } from './upload/CalibrateScreen.tsx'
import { NewChartScreen } from './upload/NewChartScreen.tsx'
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
  const [sheet, setSheet] = useState<'menu' | 'jump' | 'chart' | 'project' | 'backup' | null>(null)
  // Текущая — всегда размеченная: неразмеченная не открывается (store.open).
  const current = library.charts.find((c): c is ReadyChart => c.id === library.settings.lastChartId && isReady(c))
  const project = current && library.projects.find((p) => p.id === current.projectId)
  const go = (action: NavAction) => setView((v) => navigate(v, action))
  // Откуда вернулись на главную доску — туда ставим фокус; где была прокрутка главной доски — туда и вернёмся.
  const [returnTo, setReturnTo] = useState<string | null>(null)
  const mainScroll = useRef(0)
  // Смена вида доски и нырок — с перелётом образцов: React применяет смену синхронно внутри перехода.
  const fly = (update: () => void) => withTransition(browserTransitionEnv(), () => flushSync(update))
  // Изделие пропало (удалили) — доска изделия превращается в главную. С формы и разметки «←» ведёт на их доску.
  const boardView = boardOf(view)
  const boardProject = boardView.screen === 'project' && library.projects.some((p) => p.id === boardView.projectId) ? boardView.projectId : undefined
  const working = view.screen === 'work' && current !== undefined
  // Клавиши — только на рабочем экране без листов и не в «готово»; экран не гаснет, пока открыта схема.
  useKeys(working && current.active !== DONE && sheet === null, libraryStore.forward, libraryStore.back)
  const wake = useWakeLock(working)
  const toBoard = () => {
    setSheet(null)
    go({ type: 'myCharts' })
  }

  const calibrating = view.screen === 'calibrate' ? library.charts.find((c) => c.id === view.chartId) : undefined

  /** Лист «Схема» для схемы; после удаления — на доску (with: куда именно). */
  const chartSheet = (chart: Chart, after: NavAction) =>
    sheet === 'chart' && (
      <ChartSheet
        chart={chart}
        projects={library.projects}
        charts={library.charts}
        onSave={(edit) => libraryStore.editChart(chart.id, edit)}
        onDelete={() => {
          const images = libraryStore.deleteChart(chart.id)
          if (images === null) return false
          void removeImages(images, deleteImage)
          go(after)
          return true
        }}
        onClose={() => setSheet(null)}
      />
    )

  let screen
  if (view.screen === 'new') {
    screen = (
      <NewChartScreen
        projects={library.projects}
        charts={library.charts}
        projectId={view.back.screen === 'project' ? view.back.projectId : undefined}
        onBack={() => go({ type: 'up' })}
        onSave={async ({ name, project, file }) => {
          // Сначала картинка: схема без картинки на доске не нужна.
          const imageId = `img-${randomId()}`
          await putImage(imageId, file)
          const chartId = libraryStore.addChart({ name, project, imageId })
          if (chartId === null) {
            // Схема не записалась — картинка без схемы не нужна; форма покажет ошибку.
            await deleteImage(imageId).catch(() => {})
            throw new Error('chart not saved')
          }
          const projectId = libraryStore.getSnapshot().library.charts.find((c) => c.id === chartId)?.projectId
          go({ type: 'calibrate', chartId, projectId })
        }}
      />
    )
  } else if (calibrating) {
    screen = (
      <CalibrateScreen
        key={calibrating.id}
        chart={calibrating}
        project={library.projects.find((p) => p.id === calibrating.projectId)}
        onBack={() => {
          // Схему перенесли в другое изделие, пока размечали, — «←» ведёт на доску того, где она теперь.
          const back = boardOf(view)
          return back.screen === 'project' && back.projectId !== calibrating.projectId
            ? go({ type: 'openProject', projectId: calibrating.projectId })
            : go({ type: 'up' })
        }}
        onEdit={() => setSheet('chart')}
        onDone={(cal) => {
          libraryStore.calibrate(calibrating.id, cal)
          libraryStore.open(calibrating.id)
          go({ type: 'openChart' })
        }}
      />
    )
    screen = (
      <>
        {screen}
        {chartSheet(calibrating, { type: 'up' })}
      </>
    )
  } else if (view.screen === 'work' && current && current.active === DONE) {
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
          onBoard={toBoard}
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
            onChart={() => setSheet('chart')}
            onRecalibrate={() => {
              setSheet(null)
              go({ type: 'calibrate', chartId: current.id })
            }}
            onBoard={toBoard}
            onClose={() => setSheet(null)}
          />
        )}
        {chartSheet(current, { type: 'myCharts' })}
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
          // Неразмеченную — сначала разметить.
          if (library.charts.find((c) => c.id === id)?.calibration === null) return go({ type: 'calibrate', chartId: id })
          libraryStore.open(id)
          go({ type: 'openChart' })
        }}
        onNew={() => go({ type: 'newChart' })}
        onEditProject={() => setSheet('project')}
        onBackup={() => setSheet('backup')}
      />
    )
    if (sheet === 'backup' && !boardProject) {
      screen = (
        <>
          {screen}
          <BackupSheet
            library={library}
            replace={libraryStore.replaceAll}
            onRestored={() => {
              setSheet(null)
              mainScroll.current = 0
              setReturnTo(null)
              go({ type: 'myCharts' })
            }}
            onClose={() => setSheet(null)}
          />
        </>
      )
    }
    const editing = boardProject && library.projects.find((p) => p.id === boardProject)
    if (sheet === 'project' && editing) {
      const inside = library.charts.filter((c) => c.projectId === editing.id)
      screen = (
        <>
          {screen}
          <ProjectSheet
            project={editing}
            projects={library.projects}
            charts={inside.length}
            // У изделия своего цвета нет: лист — тушью, как «Резервная копия».
            accent="charcoal"
            onRename={(name) => libraryStore.renameProject(editing.id, name)}
            onDelete={() => {
              const images = libraryStore.deleteProject(editing.id)
              if (images === null) return false
              void removeImages(images, deleteImage)
              go({ type: 'up' })
              return true
            }}
            onClose={() => setSheet(null)}
          />
        </>
      )
    }
  }
  return (
    <>
      {screen}
      {saveError && <SaveError />}
    </>
  )
}
