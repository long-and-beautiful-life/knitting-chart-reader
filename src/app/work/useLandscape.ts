// Ориентация экрана: альбом (iPad на подставке) или портрет (телефон).
import { useSyncExternalStore } from 'react'

const landscape = window.matchMedia('(orientation: landscape)')

function subscribe(onChange: () => void) {
  landscape.addEventListener('change', onChange)
  return () => landscape.removeEventListener('change', onChange)
}

export function useLandscape(): boolean {
  return useSyncExternalStore(subscribe, () => landscape.matches)
}
