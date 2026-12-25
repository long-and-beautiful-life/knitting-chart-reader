import { lazy, Suspense, useState } from 'react'
import { Board } from './board/Board.tsx'
import { DONE } from './model/types.ts'
import { startView, type View } from './navigation.ts'
import { SaveError } from './SaveError.tsx'
import { libraryStore, useLibrary } from './storage/useLibrary.ts'
import { Grain, PaperDefs } from './style/PaperDefs.tsx'
import { DoneScreen } from './work/DoneScreen.tsx'
import { chartTitle } from './work/labels.ts'
import { JumpDialog } from './work/sheets/JumpDialog.tsx'
import { Menu } from './work/sheets/Menu.tsx'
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
  const toBoard = () => {
    setSheet(null)
    setView('board')
  }

  let screen
  if (view === 'work' && current && current.active === DONE) {
    screen = <DoneScreen chart={current} project={project} onBack={libraryStore.back} onBoard={toBoard} />
  } else if (view === 'work' && current) {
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
        library={library}
        onOpen={(id) => {
          libraryStore.open(id)
          setView('work')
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
