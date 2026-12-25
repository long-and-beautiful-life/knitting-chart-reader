// Масштаб схемы запоминается на устройстве отдельно для каждой схемы и ориентации. Это удобство, не данные:
// не записалось или не прочиталось — схема просто откроется в масштабе по умолчанию.

const key = (chartId: string, landscape: boolean) => `rowline-zoom:${chartId}:${landscape ? 'L' : 'P'}`

export function readZoom(chartId: string, landscape: boolean): number | null {
  try {
    const s = Number(localStorage.getItem(key(chartId, landscape)))
    return Number.isFinite(s) && s > 0 ? s : null
  } catch {
    return null
  }
}

export function writeZoom(chartId: string, landscape: boolean, s: number) {
  try {
    localStorage.setItem(key(chartId, landscape), String(s))
  } catch {
    // Не страшно: в следующий раз откроется масштаб по умолчанию.
  }
}
