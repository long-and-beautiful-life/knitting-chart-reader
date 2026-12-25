// Уборка картинок в IndexedDB: картинки удалённых схем и картинки, которых нет ни у одной схемы.

export type ImageStore = { keys: () => Promise<string[]>; remove: (id: string) => Promise<void> }

/** Картинки удалённых схем. Не удалилась одна — остальные всё равно убираем; сирота не мешает работе. */
export async function removeImages(ids: readonly string[], remove: ImageStore['remove']): Promise<void> {
  await Promise.allSettled(ids.map((id) => remove(id)))
}

/** Всё, что не нужно ни одной схеме (после восстановления из копии). */
export async function pruneImages(keep: ReadonlySet<string>, store: ImageStore): Promise<void> {
  let keys: string[]
  try {
    keys = await store.keys()
  } catch {
    return
  }
  await removeImages(
    keys.filter((k) => !keep.has(k)),
    store.remove,
  )
}
