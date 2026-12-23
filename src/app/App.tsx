import { useState } from 'react'
import { Board } from './board/Board.tsx'
import { startView, type View } from './navigation.ts'
import { WorkScreen } from './work/WorkScreen.tsx'

export function App() {
  // Последняя открытая схема придёт из хранилища (ROW-5); пока схем нет.
  const [view, setView] = useState<View>(() => startView(null))
  return view === 'work' ? <WorkScreen onBoard={() => setView('board')} /> : <Board onOpen={() => setView('work')} />
}
