// Проверка выбранного файла до сохранения: формат, целостность, размер картинки.

export const IMAGE_TYPES = ['image/png', 'image/jpeg']
/** Строки схемы должны быть различимы. */
const MIN_SIDE = 100
/** Больше iPad не держит в памяти как картинку. */
const MAX_PIXELS = 50_000_000

export type Size = { width: number; height: number }
export type FileCheck = ({ ok: true } & Size) | { ok: false; error: string }

const BROKEN = 'Картинка не открылась — файл повреждён?'

/** Больше — точно больше 50 мегапикселей даже в PNG; такой файл не декодируем, iPad может не выдержать. */
const MAX_BYTES = 60_000_000
const TOO_BIG = 'Картинка слишком большая — до 50 мегапикселей'

/** У файлов из «Файлов» тип бывает пустым — тогда смотрим на расширение. */
function isImage({ type, name }: { type: string; name: string }): boolean {
  return type ? IMAGE_TYPES.includes(type) : /\.(png|jpe?g)$/i.test(name)
}

export async function checkImageFile(file: { type: string; size: number; name: string }, decode: () => Promise<Size>): Promise<FileCheck> {
  if (!isImage(file)) return { ok: false, error: 'Нужна картинка PNG или JPEG' }
  if (file.size === 0) return { ok: false, error: BROKEN }
  if (file.size > MAX_BYTES) return { ok: false, error: TOO_BIG }
  let size: Size
  try {
    size = await decode()
  } catch {
    return { ok: false, error: BROKEN }
  }
  if (Math.min(size.width, size.height) < MIN_SIDE) return { ok: false, error: 'Картинка слишком маленькая для схемы' }
  if (size.width * size.height > MAX_PIXELS) return { ok: false, error: TOO_BIG }
  return { ok: true, ...size }
}

/** Размер картинки в браузере: декодируем, не рисуя. */
export async function decodeImage(blob: Blob): Promise<Size> {
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return { width: img.naturalWidth, height: img.naturalHeight }
  } finally {
    URL.revokeObjectURL(url)
  }
}
