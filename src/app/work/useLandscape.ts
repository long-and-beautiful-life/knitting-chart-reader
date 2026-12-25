// Раскладка рабочего экрана по размеру окна: альбом или портрет; низкий альбом (телефон боком) — компактная колонка.
import { useSyncExternalStore } from 'react'

const landscape = window.matchMedia('(orientation: landscape)')
/** Колонке с овцой нужно ~560 px высоты; iPad в альбоме — от 744 px, телефон боком — 320–430 px. */
const short = window.matchMedia('(orientation: landscape) and (max-height: 620px)')

function watch(mq: MediaQueryList) {
  return (onChange: () => void) => {
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }
}
const onLandscape = watch(landscape)
const onShort = watch(short)

export function useLandscape(): boolean {
  return useSyncExternalStore(onLandscape, () => landscape.matches)
}

/** Альбом, где высоты не хватает: овцу убираем, номер и клубок мельче. */
export function useShortLandscape(): boolean {
  return useSyncExternalStore(onShort, () => short.matches)
}
