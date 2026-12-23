// PROTOTYPE — рабочий экран «шерстяной плакат». ?layout=A (портрет) | B (альбом) — принудительно; ?gallery — примитивы.
import { useState, useSyncExternalStore } from 'react'
import { ArtDefs, Grain } from './prototype/art'
import { Board } from './prototype/Board'
import { Gallery } from './prototype/Gallery'
import { DONE } from './prototype/chart'
import { JumpDialog, useKeys, useWakeLock } from './prototype/shared'
import { DoneScreen, Menu } from './prototype/Sheets'
import { useKnit } from './prototype/store'
import { WorkScreen } from './prototype/WorkScreen'
import './prototype/wool.css'

const mq = window.matchMedia('(orientation: landscape)')
const subscribe = (f: () => void) => {
  mq.addEventListener('change', f)
  return () => mq.removeEventListener('change', f)
}

export default function App() {
  const gallery = new URLSearchParams(location.search).has('gallery')
  return (
    <>
      <ArtDefs />
      {gallery ? <Gallery /> : <Work />}
      <Grain />
    </>
  )
}

function Work() {
  const landscape = useSyncExternalStore(subscribe, () => mq.matches)
  const forced = new URLSearchParams(location.search).get('layout')
  const knit = useKnit()
  const wake = useWakeLock()
  const [sheet, setSheet] = useState<'menu' | 'jump' | null>(null)
  const [view, setView] = useState<'work' | 'board'>('work')
  const close = () => setSheet(null)
  const toBoard = () => {
    setSheet(null)
    setView('board')
  }
  useKeys(knit, view === 'work' && sheet === null)
  const land = forced ? forced === 'B' : landscape
  if (view === 'board')
    return (
      <Board
        knit={knit}
        onOpen={(id) => {
          knit.open(id)
          setView('work')
        }}
      />
    )
  return (
    <>
      <WorkScreen knit={knit} wake={wake} landscape={land} onMenu={() => setSheet('menu')} onJump={() => setSheet('jump')} />
      {knit.current.active === DONE && <DoneScreen knit={knit} onBoard={toBoard} />}
      {sheet === 'menu' && <Menu knit={knit} wake={wake} onClose={close} onJump={() => setSheet('jump')} onBoard={toBoard} />}
      {sheet === 'jump' && <JumpDialog knit={knit} onClose={close} />}
    </>
  )
}
