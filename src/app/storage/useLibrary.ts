// Библиотека приложения: одна на всё приложение, сохраняется в localStorage.
import { useSyncExternalStore } from 'react'
import { createLibraryStore, type KeyValue } from './store.ts'

/** localStorage, а если он недоступен (запрет в браузере) — пустышка, которая не сохраняет. */
function deviceStorage(): KeyValue {
  try {
    return window.localStorage
  } catch {
    return {
      getItem: () => null,
      setItem: () => {
        throw new Error('localStorage недоступен')
      },
    }
  }
}

export const libraryStore = createLibraryStore(deviceStorage())

export function useLibrary() {
  return useSyncExternalStore(libraryStore.subscribe, libraryStore.getSnapshot)
}
