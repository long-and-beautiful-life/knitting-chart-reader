// Установка на экран «Домой»: постоянное хранилище и подсказка во вкладке Safari.

/** navigator.storage: persist() защищает и localStorage, и IndexedDB от очистки Safari через 7 дней без визитов. */
export type StorageEnv = { persisted: () => Promise<boolean>; persist: () => Promise<boolean> }
export type Persistence = 'persisted' | 'granted' | 'denied' | 'unsupported'

export async function requestPersistence(env: StorageEnv | undefined): Promise<Persistence> {
  if (!env) return 'unsupported'
  try {
    if (await env.persisted()) return 'persisted'
    return (await env.persist()) ? 'granted' : 'denied'
  } catch {
    return 'unsupported'
  }
}

export function browserStorageEnv(): StorageEnv | undefined {
  const s = navigator.storage
  return s && typeof s.persist === 'function' && typeof s.persisted === 'function' ? { persisted: () => s.persisted(), persist: () => s.persist() } : undefined
}

/** Подсказка «добавьте на экран Домой» — только во вкладке Safari на iPad/iPhone, пока её не закрыли. */
export function showInstallHint({ standalone, appleTouch, dismissed }: { standalone: boolean; appleTouch: boolean; dismissed: boolean }): boolean {
  return !standalone && appleTouch && !dismissed
}

export const HINT_KEY = 'rowline-install-hint-closed'

/** Сам Safari на iPad/iPhone: только он умеет «На экран „Домой“» так, как написано в подсказке.
 *  iPadOS представляется Маком — отличаем по сенсору; другие браузеры и встроенные (без «Safari/») — мимо. */
export function isAppleSafari(ua: string, touchPoints: number): boolean {
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)
  return apple && /Version\/[\d.]+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\//.test(ua)
}

/** Признаки из браузера. */
export function browserHintEnv(): { standalone: boolean; appleTouch: boolean; dismissed: boolean } {
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  const appleTouch = isAppleSafari(navigator.userAgent, navigator.maxTouchPoints)
  let dismissed = false
  try {
    dismissed = localStorage.getItem(HINT_KEY) === '1'
  } catch {
    // Без localStorage подсказку просто показываем.
  }
  return { standalone, appleTouch, dismissed }
}
