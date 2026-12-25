// Автопоиск сетки: горизонтальные линии схемы — тонкие тёмные строки пикселей через равный шаг.

/** Пиксели RGBA, как ImageData. */
export type Pixels = { data: Uint8ClampedArray; width: number; height: number }
/** Середины верхней и нижней линий сетки, px, и число строк между ними. */
export type FoundGrid = { top: number; bottom: number; lines: number }

/** Линия темнее пикселей над и под ней (на столько-то px) хотя бы на столько — так видны и бледные сетки, и линии между цветными клетками. */
const REACH = 3
const CONTRAST = 24
/** Меньше пяти линий — не сетка, а случайность. */
const MIN_LINES = 5
/** Найденная цепочка должна покрыть почти все ожидаемые линии, иначе сетку угадали неверно. */
const MIN_COVER = 0.7

export function findGrid({ data, width, height }: Pixels): FoundGrid | null {
  const lum = new Uint8Array(width * height)
  for (let i = 0, o = 0; i < lum.length; i++, o += 4) lum[i] = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) | 0

  // Для каждой строки пикселей — доля пикселей, тёмных по сравнению с соседями сверху и снизу.
  const profile = new Float64Array(height)
  for (let y = REACH; y < height - REACH; y++) {
    let hits = 0
    for (let x = 0, i = y * width; x < width; x++, i++)
      if (lum[i] + CONTRAST < Math.min(lum[i - REACH * width], lum[i + REACH * width])) hits++
    profile[y] = hits / width
  }
  const max = profile.reduce((m, v) => Math.max(m, v), 0)
  if (max < 0.2) return null

  // Кандидаты в линии — полосы строк с долей не меньше половины самой «линейной»: значки внутри клеток короче.
  const runs: { center: number; thick: number }[] = []
  for (let y = 0; y < height; y++) {
    if (profile[y] < max / 2) continue
    const start = y
    while (y + 1 < height && profile[y + 1] >= max / 2) y++
    runs.push({ center: (start + y) / 2, thick: y - start + 1 })
  }
  if (runs.length < MIN_LINES) return null

  // Шаг сетки — самый частый промежуток между соседними кандидатами.
  const gaps = runs.slice(1).map((r, i) => r.center - runs[i].center)
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, b * 0.05)
  let mode = 0
  let best = 0
  for (const g of gaps) {
    const count = gaps.filter((h) => near(h, g)).length
    if (count > best || (count === best && g < mode)) [mode, best] = [g, count]
  }
  if (mode < 3) return null
  // Линия сетки тонкая по сравнению со строкой; толстые полосы — тени и пятна.
  const thin = (r: { thick: number }) => r.thick <= Math.max(2, mode / 4)

  // От каждой тонкой линии — цепочка через шаг: лишние кандидаты между линиями пропускаем, пропавшую линию (до двух подряд) перешагиваем.
  // Шаг уточняется по мере роста цепочки — дробный шаг не накапливает ошибку.
  let found: FoundGrid | null = null
  let foundCount = 0
  for (let i = 0; i < runs.length; i++) {
    if (!thin(runs[i])) continue
    const first = runs[i].center
    let step = mode
    let lastM = 0
    let count = 1
    let last = first
    for (let j = i + 1; j < runs.length; j++) {
      const c = runs[j].center
      const m = Math.round((c - first) / step)
      if (m - lastM > 3) break
      if (m <= lastM || !thin(runs[j]) || Math.abs(c - (first + m * step)) > Math.max(1.5, step * 0.08)) continue
      lastM = m
      last = c
      count++
      if (m >= 2) step = (c - first) / m
    }
    if (count >= MIN_LINES && count >= (lastM + 1) * MIN_COVER && count > foundCount) {
      found = { top: first, bottom: last, lines: lastM }
      foundCount = count
    }
  }
  return found
}

/** Линии горизонтальные: по ширине хватит и тысячи пикселей (заодно меньше памяти на iPad), высоту бережём. */
const MAX_W = 1000
const MAX_H = 8000

/** В браузере: сетка на загруженной картинке, в её собственных пикселях. Ошибка холста (нехватка памяти) — «не найдено». */
export function findGridInImage(img: HTMLImageElement): FoundGrid | null {
  const { naturalWidth: w, naturalHeight: h } = img
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.min(w, MAX_W))
  canvas.height = Math.max(1, Math.min(h, MAX_H))
  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const found = findGrid(ctx.getImageData(0, 0, canvas.width, canvas.height))
    const back = h / canvas.height
    return found && { top: found.top * back, bottom: found.bottom * back, lines: found.lines }
  } catch {
    return null
  } finally {
    canvas.width = canvas.height = 0
  }
}
