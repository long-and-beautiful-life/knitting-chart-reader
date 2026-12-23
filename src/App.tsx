// PROTOTYPE — рабочий экран: альбом → B (боковой пульт), портрет → A (классика).
// ?layout=A|B принудительно выбирает компоновку для проверки.
import { useSyncExternalStore } from 'react'
import { useKeys, useWakeLock } from './prototype/shared'
import { useKnit } from './prototype/store'
import { VariantA, VariantB } from './prototype/variants'
import './prototype/prototype.css'
import './prototype/wool.css'
import { ArtDefs, Grain } from './prototype/art'
import { Gallery } from './prototype/Gallery'

const mq = window.matchMedia('(orientation: landscape)')
const subscribe = (f: () => void) => {
  mq.addEventListener('change', f)
  return () => mq.removeEventListener('change', f)
}

export default function App() {
  if (new URLSearchParams(location.search).has('gallery'))
    return (
      <>
        <ArtDefs />
        <Gallery />
        <Grain />
      </>
    )
  return <Work />
}

function Work() {
  const landscape = useSyncExternalStore(subscribe, () => mq.matches)
  const forced = new URLSearchParams(location.search).get('layout')
  const knit = useKnit()
  const wake = useWakeLock()
  useKeys(knit)
  const useB = forced ? forced === 'B' : landscape
  return useB ? <VariantB knit={knit} wake={wake} /> : <VariantA knit={knit} wake={wake} />
}
