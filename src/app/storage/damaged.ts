// Отложенные при чтении повреждённые данные (rowline-damaged:<время>): выгрузить файлом или удалить.
import { BACKUP_PREFIX } from './store.ts'

export type DamagedStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'removeItem'>
export type DamagedCopy = { key: string; raw: string }

/** Отложенные копии, от старых к новым. Хранилище недоступно — копий нет. */
export function damagedCopies(storage: DamagedStorage): DamagedCopy[] {
  const copies: DamagedCopy[] = []
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      const raw = key?.startsWith(BACKUP_PREFIX) ? storage.getItem(key) : null
      if (key && raw !== null) copies.push({ key, raw })
    }
  } catch {
    return []
  }
  return copies.sort((a, b) => a.key.localeCompare(b.key))
}

/** Все копии одним файлом — как есть, без проверки: разбираться с ними будет человек. */
export function damagedFile(copies: readonly DamagedCopy[]): string {
  return JSON.stringify({ kind: 'rowline-damaged', copies: Object.fromEntries(copies.map((c) => [c.key, c.raw])) }, null, 1)
}

export function dropDamaged(storage: DamagedStorage, copies: readonly DamagedCopy[]): void {
  for (const c of copies) {
    try {
      storage.removeItem(c.key)
    } catch {
      // Не удалилась — останется в списке.
    }
  }
}
