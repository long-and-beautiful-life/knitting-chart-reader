import { lazy, Suspense, useState } from 'react'
import { Board } from './board/Board.tsx'
import { startView, type View } from './navigation.ts'
import { SaveError } from './SaveError.tsx'
import { libraryStore, useLibrary } from './storage/useLibrary.ts'
import { Grain, PaperDefs } from './style/PaperDefs.tsx'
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
  const { library, saveError } = useLibrary()
  const [view, setView] = useState<View>(() => startView(library.settings.lastChartId))
  const current = library.charts.find((c) => c.id === library.settings.lastChartId)
  return (
    <>
      {view === 'work' && current ? (
        <WorkScreen
          chart={current}
          project={library.projects.find((p) => p.id === current.projectId)}
          highlight={library.settings.highlight}
          columnSide={library.settings.columnSide}
          onForward={libraryStore.forward}
          onBack={libraryStore.back}
          onMenu={() => setView('board')}
        />
      ) : (
        <Board
          library={library}
          onOpen={(id) => {
            libraryStore.open(id)
            setView('work')
          }}
        />
      )}
      {saveError && <SaveError />}
    </>
  )
}
