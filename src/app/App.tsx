import { lazy, Suspense, useState } from 'react'
import { Board } from './board/Board.tsx'
import { startView, type View } from './navigation.ts'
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
  // Последняя открытая схема придёт из хранилища (ROW-5); пока схем нет.
  const [view, setView] = useState<View>(() => startView(null))
  return view === 'work' ? <WorkScreen onBoard={() => setView('board')} /> : <Board onOpen={() => setView('work')} />
}
