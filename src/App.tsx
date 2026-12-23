// PROTOTYPE — рабочий экран «шерстяной плакат». ?layout=A (портрет) | B (альбом) — принудительно; ?gallery — примитивы.
import { useState, useSyncExternalStore } from 'react'
import { ArtDefs, Grain } from './prototype/art'
import { Gallery } from './prototype/Gallery'
import { JumpDialog, useKeys, useWakeLock } from './prototype/shared'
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
  const [sheet, setSheet] = useState<'jump' | null>(null)
  useKeys(knit)
  const land = forced ? forced === 'B' : landscape
  return (
    <>
      <WorkScreen knit={knit} wake={wake} landscape={land} onMenu={() => {}} onJump={() => setSheet('jump')} />
      {sheet === 'jump' && <JumpDialog knit={knit} onClose={() => setSheet(null)} />}
    </>
  )
}
