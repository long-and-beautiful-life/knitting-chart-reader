import { describe, expect, it } from 'vitest'
import { findGrid, type Pixels } from './grid.ts'
import { readPng } from './png.testutil.ts'

// Схемы в репозитории нет (авторские права): без файла, например в CI, её проверка пропускается.
const MOTIF5 = Object.values(import.meta.glob<string>('../../../public/charts/motif5.png', { query: '?inline', import: 'default', eager: true }))[0]

/** Белая картинка; paint(x, y) → серость 0…255 или undefined (белое). */
function picture(width: number, height: number, paint: (x: number, y: number) => number | undefined): Pixels {
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const v = paint(x, y)
      if (v === undefined) continue
      const o = (y * width + x) * 4
      data[o] = data[o + 1] = data[o + 2] = v
    }
  return { data, width, height }
}

/** Синтетическая схема: rows строк по step px от top; линии line(i) → {gray, thick, from, to} или null; cell(row, x) — заливка клетки. */
function chart(o: {
  rows: number
  step: number
  top?: number
  width?: number
  line?: (i: number) => { gray: number; thick: number; cover?: number } | null
  cell?: (row: number, x: number) => number | undefined
}): Pixels {
  const { rows, step, top = 30, width = 400 } = o
  const height = top * 2 + rows * step
  const line = o.line ?? ((): { gray: number; thick: number; cover?: number } => ({ gray: 0, thick: 1 }))
  return picture(width, height, (x, y) => {
    const k = Math.floor((y - top) / step)
    const off = y - top - k * step
    if (y >= top && k <= rows) {
      const l = line(k)
      if (l && off < l.thick && x < width * (l.cover ?? 1)) return l.gray
    }
    if (y >= top && k < rows) return o.cell?.(k, x)
    return undefined
  })
}

describe('findGrid', () => {
  it('жирная линия через 10 строк и бледные тонкие — шаг по тонким', () => {
    const g = findGrid(chart({ rows: 40, step: 20, line: (i) => (i % 10 === 0 ? { gray: 0, thick: 3 } : { gray: 170, thick: 1 }) }))
    expect(g).toMatchObject({ lines: 40 })
  })

  it('цветные и тёмные клетки внутри сетки не рвут её', () => {
    const g = findGrid(chart({ rows: 40, step: 20, cell: (row, x) => (row === 12 && x < 270 ? 40 : row >= 25 && row < 30 && x > 50 ? 90 : undefined) }))
    expect(g).toMatchObject({ top: 30, lines: 40 })
  })

  it('линия, прорисованная не на всю ширину, — сетка цела', () => {
    const g = findGrid(chart({ rows: 40, step: 20, line: (i) => ({ gray: 0, thick: 1, cover: i === 17 ? 0.4 : 1 }) }))
    expect(g).toMatchObject({ top: 30, bottom: 830, lines: 40 })
  })

  it('дробный шаг после уменьшения: 13,7 px на 100 строк', () => {
    const real = picture(300, 1450, (_x, y) => (Math.abs(((y - 20) / 13.7) - Math.round((y - 20) / 13.7)) * 13.7 < 0.5 && y >= 20 && y <= 20 + 1370 + 0.5 ? 0 : undefined))
    const g = findGrid(real)
    expect(g?.lines).toBe(100)
  })

  it.skipIf(!MOTIF5)('motif5: линии 27…2595, строка 24 px, 107 строк', async () => {
    const g = findGrid(await readPng(MOTIF5))
    expect(g).not.toBeNull()
    expect(Math.abs(g!.top - 27)).toBeLessThanOrEqual(1)
    expect(Math.abs(g!.bottom - 2595)).toBeLessThanOrEqual(1)
    expect(g!.lines).toBe(107)
    expect(Math.abs((g!.bottom - g!.top) / g!.lines - 24)).toBeLessThanOrEqual(1)
  })

  it('толстые линии и поля вокруг сетки', () => {
    // Линии по 2 px через 30 px, с 40 по 340: 10 строк; подписи ниже сетки линией не считаются.
    const g = findGrid(picture(300, 420, (x, y) => ((y - 40) % 30 < 2 && y >= 40 && y < 342 && x > 10 && x < 290 ? 0 : y > 380 && x % 7 < 3 ? 60 : undefined)))
    expect(g).toEqual({ top: 40.5, bottom: 340.5, lines: 10 })
  })

  it('пустая картинка — не найдено', () => {
    expect(findGrid(picture(200, 300, () => undefined))).toBeNull()
  })

  it('фото без сетки — не найдено', () => {
    // Плавный градиент с пятнами: тёмные строки есть, но не через равный шаг.
    const g = findGrid(picture(200, 300, (x, y) => Math.round(80 + 120 * Math.sin(y / 23) ** 2 + ((x * 7 + y * 13) % 30))))
    expect(g).toBeNull()
  })

  it('две-три линии — ещё не сетка', () => {
    expect(findGrid(picture(200, 300, (_x, y) => (y === 50 || y === 100 || y === 150 ? 0 : undefined)))).toBeNull()
  })
})
