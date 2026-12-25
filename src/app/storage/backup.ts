// Резервная копия одним файлом: изделия, схемы, настройки и картинки (data URL). Загрузка заменяет всё.
import { type ImageStore, pruneImages, removeImages } from './cleanup.ts'
import { FORMAT_VERSION, type Library, parseLibrary } from './library.ts'

export const BACKUP_KIND = 'rowline-backup'
/** Версия формата файла копии; библиотека внутри несёт свою (FORMAT_VERSION). */
export const BACKUP_VERSION = 1

export type BackupRead = { ok: true; library: Library; images: Map<string, Blob> } | { ok: false; error: string }

/** Библиотека + картинки → текст файла. Картинки, которой нет на устройстве, нет и в файле. */
export async function makeBackup(library: Library, getImage: (id: string) => Promise<Blob | undefined>, now: () => Date = () => new Date()): Promise<string> {
  const images: Record<string, string> = {}
  for (const id of new Set(library.charts.map((c) => c.imageId))) {
    const blob = await getImage(id)
    if (blob) images[id] = await toDataUrl(blob)
  }
  return JSON.stringify({
    kind: BACKUP_KIND,
    backupVersion: BACKUP_VERSION,
    createdAt: now().toISOString(),
    library: { version: FORMAT_VERSION, ...library },
    images,
  })
}

/** Текст файла → библиотека и картинки. Всё или ничего: любая порча — ошибка, ничего не заменяется. */
export function readBackup(text: string): BackupRead {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return NOT_OURS
  }
  if (!isRecord(data) || data.kind !== BACKUP_KIND || typeof data.backupVersion !== 'number') return NOT_OURS
  if (data.backupVersion > BACKUP_VERSION) return { ok: false, error: 'Копия из более новой версии Rowline — обновите приложение' }
  if (data.backupVersion !== BACKUP_VERSION || !isRecord(data.images)) return DAMAGED

  const { library, damaged } = parseLibrary(JSON.stringify(data.library ?? null))
  if (damaged || data.library === undefined) return DAMAGED

  const needed = new Set(library.charts.map((c) => c.imageId))
  const images = new Map<string, Blob>()
  for (const [id, url] of Object.entries(data.images)) {
    const blob = typeof url === 'string' ? fromDataUrl(url) : null
    if (!blob) return DAMAGED
    if (needed.has(id)) images.set(id, blob)
  }
  return { ok: true, library, images }
}

type RestoreDeps = {
  put: (id: string, image: Blob) => Promise<void>
  /** Записать библиотеку на место прежней; false — не записалась. */
  replace: (library: Library) => boolean
  images: ImageStore
  /** Картинки прежней библиотеки: при неудаче их не трогаем. */
  inUse: ReadonlySet<string>
}

/** Восстановление: сначала картинки, потом библиотека, потом уборка картинок, которых нет в копии.
 *  Не вышло (картинка не записалась — бросает, библиотека не записалась — false) — прежняя библиотека
 *  остаётся, а уже записанные картинки из копии, ненужные прежней, убираем: иначе они зря занимают место. */
export async function restoreBackup({ library, images }: { library: Library; images: Map<string, Blob> }, deps: RestoreDeps): Promise<boolean> {
  const written: string[] = []
  const undo = () => removeImages(written.filter((id) => !deps.inUse.has(id)), deps.images.remove)
  try {
    for (const [id, blob] of images) {
      written.push(id)
      await deps.put(id, blob)
    }
  } catch (e) {
    await undo()
    throw e
  }
  if (!deps.replace(library)) {
    await undo()
    return false
  }
  await pruneImages(new Set(library.charts.map((c) => c.imageId)), deps.images)
  return true
}

/** Схемы копии, чьих картинок в файле нет (на устройстве, где копию делали, их уже не было). */
export function missingImages({ library, images }: { library: Library; images: Map<string, Blob> }): number {
  return library.charts.filter((c) => !images.has(c.imageId)).length
}

/** rowline-2026-12-25.json — по местной дате. */
export function backupFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `rowline-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

const NOT_OURS = { ok: false, error: 'Это не резервная копия Rowline' } as const
const DAMAGED = { ok: false, error: 'Файл копии повреждён' } as const

const DATA_URL = /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/]*={0,2})$/

async function toDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  // Кусками: String.fromCharCode(...огромный массив) переполняет стек.
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  const type = blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'
  return `data:${type};base64,${btoa(binary)}`
}

function fromDataUrl(url: string): Blob | null {
  const m = DATA_URL.exec(url)
  if (!m) return null
  let binary: string
  try {
    binary = atob(m[2])
  } catch {
    return null
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: m[1] })
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x)
}
