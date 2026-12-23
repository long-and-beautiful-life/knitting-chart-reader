// PROTOTYPE — throwaway. Нить от клубка с одной петлёй к краю схемы на высоте активного ряда.

type Pt = { x: number; y: number }

/** Кривая из наброска: петля у клубка, затем плавный ход к цели. dir — куда лежит схема: −1 влево, 1 вправо. */
export function threadPath(from: Pt, to: Pt, dir: number, up = false): string {
  const { x: fx, y: fy } = from
  const { x: tx, y: ty } = to
  const s = dir
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
  if (up) {
    // Портрет: петля у клубка, затем вверх по полю справа от схемы.
    const gx = tx + 8
    return (
      `M${p(fx, fy)} ` +
      `C${p(fx + 20, fy - 50)}, ${p(fx - 30, fy - 70)}, ${p(fx - 6, fy - 36)} ` +
      `C${p(fx + 10, fy - 10)}, ${p(gx, fy - 40)}, ${p(gx, Math.max(ty + 30, Math.min(fy - 60, ty + 120)))} ` +
      `L${p(gx, ty + 20)} Q${p(gx, ty)}, ${p(tx, ty)}`
    )
  }
  return (
    `M${p(fx, fy)} ` +
    `C${p(fx - s * 30, fy - 54)}, ${p(fx + s * 36, fy - 74)}, ${p(fx + s * 12, fy - 36)} ` +
    `C${p(fx - s * 4, fy - 10)}, ${p(tx - s * 68, ty + 6)}, ${p(tx, ty)}`
  )
}

export function Thread({ from, to, dir, up, color }: { from: Pt; to: Pt; dir: number; up?: boolean; color: string }) {
  return (
    <svg className="wp-thread" aria-hidden>
      <path d={threadPath(from, to, dir, up)} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" filter="url(#wp-rough)" />
    </svg>
  )
}
